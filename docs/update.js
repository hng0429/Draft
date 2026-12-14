/* 여행메이트 — 일정 업데이트
   일정이 바뀌면: 지금 여행을 (일정마다 id 를 붙여) Claude 에게 보내 바뀐 전체 일정을 받고,
   그 답변을 지금 여행과 비교해 바뀐 일정 · 새 일정 · 빠지는 일정 · 그대로인 일정으로 나눈다.
   완료 표시 · 메모 · 연결한 티켓은 일정 id 를 그대로 두는 방식으로 지킨다. */
const UPD = (() => {
  const norm = (s) => String(s || '').normalize('NFKC').toLowerCase().replace(/[\s·・,.()[\]'"‘’“”\-_/]+/g, '');
  const isFlight = (x) => !!x.flight;
  const placeOf = (x) => (x.place ? x.place.name : x.q ? x.q.name : '');
  const FL_KEYS = ['no', 'from', 'to', 'arr', 'arrDate'];
  const untimed = (x) => !x.flight && !x.time;

  // Claude 에게 보낼 지금 일정: 짧게 (주소·좌표·메모는 빼고, 항공편은 핵심만)
  function compact(t) {
    return {
      tripmate: 1, update: t.id, name: t.name, start: t.start, end: t.end,
      items: [...t.items].sort(sortItems).map((x) => ({
        id: x.id, date: x.date, ...(x.time ? { time: x.time } : {}), title: x.title,
        ...(x.flight ? { flight: Object.fromEntries(FL_KEYS.filter((k) => x.flight[k]).map((k) => [k, x.flight[k]])) }
          : x.place ? { place: x.place.name } : {}),
      })),
    };
  }
  function prompt(t, what) {
    const w = String(what || '').trim();
    return [
      `'여행메이트' 앱에 저장된 내 여행 '${t.name}'의 일정이 바뀌었어.`,
      w ? `바뀐 내용: ${w}` : '무엇이 바뀌었는지는 이어서 말할게. 먼저 무엇이 바뀌었는지 물어봐 줘.',
      '',
      '바뀐 내용을 반영해서 전체 일정을 다시 정리해 줘. 무엇이 어떻게 바뀌는지 짧게 설명한 뒤, 마지막에 아래 규칙대로 전체 일정을 JSON 코드 블록 하나로 출력해 줘.',
      `- 맨 위의 "update":"${t.id}"는 그대로 둬`,
      '- 그대로이거나 고친 일정은 "id"를 그대로 두고, 새로 생긴 일정은 id 없이 넣고, 빠지는 일정은 목록에서 지워',
      '- 같은 날 안에서 time이 없는 일정은 목록에 적힌 순서가 방문 순서야. 순서를 바꾸거나 사이에 넣을 땐 목록도 그 순서대로 써',
      '- date는 YYYY-MM-DD, time은 24시간제 HH:MM. 새 장소는 place(지도에서 검색되는 현지 공식 명칭)와 address를 넣고, lat/lon은 확실할 때만',
      '- 비행기는 flight 객체(no 편명, from/to IATA 공항 코드, arr 도착 현지 시각, 도착 날짜가 다르면 arrDate)로 쓰고 time은 출발 시각. 편명을 모르면 지어내지 마',
      '- memo는 새 일정에만, 필요할 때 짧게',
      '',
      '지금 일정:',
      '```json',
      JSON.stringify(compact(t)),
      '```',
    ].join('\n');
  }

  // 두 일정의 차이 (o: 지금 일정, n: 받은 일정 — normalizeTrip 결과)
  function changes(o, n) {
    const c = [];
    if (o.date !== n.date) c.push({ k: 'date', a: o.date, b: n.date });
    if ((o.time || '') !== (n.time || '')) c.push({ k: 'time', a: o.time || '', b: n.time || '' });
    if (isFlight(o)) {
      // 답변에 빠진 값은 그대로 둔다 (예: 도착 시각을 안 적었으면 지우지 않음)
      FL_KEYS.forEach((k) => { if (n.flight[k] && n.flight[k] !== (o.flight[k] || '')) c.push({ k: `f.${k}`, a: o.flight[k] || '', b: n.flight[k] }); });
    } else {
      if (n.title && norm(o.title) !== norm(n.title)) c.push({ k: 'title', a: o.title, b: n.title });
      const pa = placeOf(o), pb = placeOf(n);
      if (pb && norm(pa) !== norm(pb)) c.push({ k: 'place', a: pa, b: pb });
    }
    return c;
  }

  // 받은 일정(u)과 지금 여행(t) 비교. 짝 찾기: id → 편명 → 일정 이름 → 장소 이름 (같은 날짜 우선)
  function diff(t, u) {
    const used = new Set(), pairs = [];
    const byId = new Map(t.items.map((x) => [x.id, x]));
    let left = [];
    u.items.forEach((n) => {
      const o = n.ref && byId.get(n.ref);
      if (o && !used.has(o.id) && isFlight(o) === isFlight(n)) { used.add(o.id); pairs.push([o, n]); } else left.push(n);
    });
    const keys = [
      (x) => (isFlight(x) ? `f:${x.flight.no}` : null),
      (x) => (isFlight(x) ? null : `t:${norm(x.title)}`),
      (x) => (isFlight(x) || !placeOf(x) ? null : `p:${norm(placeOf(x))}`),
    ];
    for (const key of keys) {
      const next = [];
      left.forEach((n) => {
        const k = key(n);
        const cands = k ? t.items.filter((o) => !used.has(o.id) && key(o) === k) : [];
        if (!cands.length) { next.push(n); return; }
        const o = cands.find((c) => c.date === n.date) || cands[0];
        used.add(o.id); pairs.push([o, n]);
      });
      left = next;
    }
    const changed = [], same = [];
    pairs.forEach(([o, n]) => { const c = changes(o, n); (c.length ? changed : same).push({ o, n, c }); });
    changed.sort((a, b) => sortItems(a.n, b.n));
    const trip = {};
    if (u.start !== t.start || u.end !== t.end) Object.assign(trip, { start: u.start, end: u.end });
    // 같은 날 안의 방문 순서: 시간 없는 일정은 목록 순서가 곧 순서라, 지금도 그날 시간 없이 있는 일정끼리의 순서가 바뀐 날을 찾는다
    const oldOf = new Map(pairs.map(([o, n]) => [n, o]));
    const order = [];
    [...new Set(u.items.filter(untimed).map((n) => n.date))].sort().forEach((day) => {
      const seq = u.items.filter((n) => n.date === day && untimed(n));
      const common = new Set(seq.map((n) => oldOf.get(n)).filter((o) => o && o.date === day && untimed(o)));
      const now = t.items.filter((o) => common.has(o));
      const next = seq.map((n) => oldOf.get(n)).filter((o) => common.has(o));
      if (now.some((o, i) => o !== next[i])) order.push({ date: day, from: now.map((o) => o.title), to: seq.map((n) => n.title || (oldOf.get(n) || {}).title || '') });
    });
    return {
      trip, changed, same, order, answer: u.items,
      added: left.sort(sortItems),
      removed: t.items.filter((o) => !used.has(o.id)).sort(sortItems),
      // 답변에 지금 일정의 절반도 안 나오면, 전체가 아니라 바뀐 것만 보낸 답으로 본다 (빠지는 일정은 기본으로 고르지 않음)
      partial: pairs.length < t.items.length * 0.5,
    };
  }

  // 짝지은 일정에 바뀐 값 넣기 (place: 새로 찾은 장소, 없으면 그대로)
  function applyPair(o, n, place) {
    const shift = o.date !== n.date ? Math.round((parseDate(n.date) - parseDate(o.date)) / 864e5) : 0;
    o.date = n.date;
    o.time = n.time || '';
    if (isFlight(o)) {
      const f = o.flight, newNo = n.flight.no && n.flight.no !== f.no, newFrom = n.flight.from && n.flight.from !== f.from;
      FL_KEYS.forEach((k) => { if (n.flight[k]) f[k] = n.flight[k]; });
      if (shift && !n.flight.arrDate && f.arrDate) f.arrDate = addDays(f.arrDate, shift);
      if (newNo) Object.assign(f, { gate: '', gateAt: 0, status: '', seat: '', term: n.flight.term || '', arrTerm: n.flight.arrTerm || '' });
      o.title = flightTitle(f);
      if (newNo || newFrom) o.place = flightPlace(f) || o.place;   // 출발 공항(인천은 항공사별 터미널)이 바뀔 때만
    } else {
      if (n.title) o.title = n.title;
      if (place) o.place = place;
      if (!o.memo && n.memo) o.memo = n.memo;
    }
  }

  // 시간 없는 일정을 답변 목록 순서대로 (일정 배열 안의 그 일정들 자리만 바꾼다). applied: 답변 일정 → 반영된 일정, skip: 순서를 그대로 둘 날
  function applyOrder(t, answer, applied, skip) {
    [...new Set(answer.filter(untimed).map((n) => n.date))].forEach((day) => {
      if (skip.has(day)) return;
      const want = [...new Set(answer.filter((n) => n.date === day && untimed(n)).map((n) => applied.get(n)))]
        .filter((x) => x && x.date === day && untimed(x) && t.items.includes(x));
      if (want.length < 2) return;
      const set = new Set(want), slots = [];
      t.items.forEach((x, i) => { if (set.has(x)) slots.push(i); });
      want.forEach((x, k) => { t.items[slots[k]] = x; });
    });
  }

  return { compact, prompt, diff, changes, applyPair, applyOrder, norm };
})();
