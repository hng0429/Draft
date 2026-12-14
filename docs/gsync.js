/* 여행메이트 — 구글 계정 연동: 캘린더 동기화 · 드라이브 백업
   - 로그인: 서버가 없는 앱이라 구글 OAuth '클라이언트 측 웹 앱' 방식을 쓴다. 구글 로그인 화면에 다녀오면
     주소 끝(#access_token=…)으로 한 시간짜리 토큰이 돌아온다. 비밀번호·토큰은 이 기기에만 남는다.
   - 캘린더(calendar.app.created): 앱이 직접 만든 '여행메이트' 캘린더만 만들고 고칠 수 있다. 다른 일정은 보지 못한다.
     일정마다 숨은 표시(trip·key·h)를 달아 두고, 다시 반영할 때 바뀐 것만 고치고 없어진 것은 지운다.
   - 드라이브(drive.appdata): 드라이브의 앱 전용 숨은 공간에만 백업을 둔다. 내 드라이브의 다른 파일은 보지 못한다.
     일정 파일 하나 + 티켓마다 파일 하나(새 티켓만 올린다). 다른 기기가 더 최근에 올렸으면 덮어쓰지 않고 묻는다. */
const GOOG = (() => {
  const KEY = 'tripmate.google', AUTH = 'tripmate.gauth';
  // 구글 클라우드 콘솔에서 만든 OAuth 클라이언트 ID (README '구글 계정 연동'). 앱의 구글 계정 연동 화면에서 넣어도 된다.
  const CLIENT_ID = '';
  const S_CAL = 'https://www.googleapis.com/auth/calendar.app.created';
  const S_DRIVE = 'https://www.googleapis.com/auth/drive.appdata';
  const SCOPES = ['openid', 'email', 'profile', S_CAL, S_DRIVE];
  const API = 'https://www.googleapis.com';
  const STATE_FILE = 'tripmate-backup.json';
  const MAX_FILE = 5 * 1024 * 1024;   // 한 번에 올리는(multipart) 파일 한도

  const rand = () => Math.random().toString(36).slice(2, 12);
  function deviceLabel() {
    const u = navigator.userAgent;
    return /iPhone/.test(u) ? 'iPhone' : /iPad|Macintosh.*Mobile/.test(u) ? 'iPad' : /Android/.test(u) ? 'Android' : /Mac/.test(u) ? 'Mac' : /Windows/.test(u) ? 'Windows PC' : '이 기기';
  }
  let g = {};
  try { g = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { g = {}; }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(g)); } catch { /* 저장 공간 부족 */ } };
  if (!g.device) { g.device = { id: rand(), label: deviceLabel() }; store(); }
  if (!g.cal) g.cal = {};

  // 화면이 구독하는 상태
  const st = { busy: '', err: '', pending: false, remote: null, last: '' };
  const subs = new Set();
  const emit = () => subs.forEach((f) => { try { f(); } catch { /* 화면 오류는 무시 */ } });

  const clientId = () => String(g.clientId || CLIENT_ID || '').trim();
  const configured = () => /\.apps\.googleusercontent\.com$/.test(clientId());
  const connected = () => !!g.email;
  const tokenOk = () => !!g.token && g.exp - 60000 > Date.now();
  const has = (s) => (g.scope || '').split(/\s+/).includes(s);
  const redirectUri = () => location.origin + location.pathname;

  /* ---------- 로그인 (리디렉션) ---------- */
  function signIn(ret = '') {
    if (!configured()) return false;
    const nonce = rand() + rand();
    try { localStorage.setItem(AUTH, JSON.stringify({ state: nonce, ret, at: Date.now() })); } catch { /* 없음 */ }
    const q = new URLSearchParams({
      client_id: clientId(), redirect_uri: redirectUri(), response_type: 'token', scope: SCOPES.join(' '),
      include_granted_scopes: 'true', state: nonce, ...(g.email ? { login_hint: g.email } : { prompt: 'select_account' }),
    });
    location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${q}`);
    return true;
  }
  // 구글에서 돌아온 주소의 토큰을 걷어 낸다 (app.js 의 첫 화면 처리보다 먼저)
  function takeRedirect() {
    const h = location.hash;
    if (!/(^#|&)(access_token|error)=/.test(h)) return null;
    const p = new URLSearchParams(h.slice(1));
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(AUTH)); localStorage.removeItem(AUTH); } catch { /* 없음 */ }
    history.replaceState(history.state, '', location.pathname + location.search);
    if (!saved || p.get('state') !== saved.state) return { error: 'state' };
    if (p.get('error')) return { error: p.get('error'), ret: saved.ret };
    if (!p.get('access_token')) return { error: 'token', ret: saved.ret };
    g.token = p.get('access_token');
    g.exp = Date.now() + (Number(p.get('expires_in')) || 3600) * 1000;
    g.scope = p.get('scope') || '';
    store();
    return { ok: true, ret: saved.ret, first: !g.email };
  }
  const redirect = takeRedirect();

  function signOut() {
    const tok = g.token;
    if (tok) fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(tok)}`, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }).catch(() => {});
    // 같은 계정으로 다시 연결하면 이어 쓰도록 캘린더·백업 기록은 남겨 둔다 (다른 계정이면 버린다)
    const prev = g.email ? { email: g.email, calId: g.calId, cal: g.cal, seen: g.seen, bHash: g.bHash, lastBackup: g.lastBackup, hasRemote: g.hasRemote } : g.prev;
    g = { clientId: g.clientId, device: g.device, cal: {}, auto: g.auto, prev };
    Object.assign(st, { busy: '', err: '', pending: false, remote: null });
    store(); emit();
  }

  /* ---------- API ---------- */
  const authErr = () => Object.assign(new Error('구글 연결이 끊겼어요. 다시 연결해 주세요'), { auth: true });
  async function api(path, { method = 'GET', body, headers = {}, ms = 25000 } = {}) {
    if (!tokenOk()) throw authErr();
    const json = body != null && !(body instanceof Blob) && typeof body !== 'string';
    const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), ms);
    let res;
    try {
      res = await fetch(path.startsWith('http') ? path : API + path, {
        method, signal: ctl.signal,
        headers: { Authorization: `Bearer ${g.token}`, ...(json ? { 'Content-Type': 'application/json' } : {}), ...headers },
        body: json ? JSON.stringify(body) : body,
      });
    } catch (e) {
      throw Object.assign(new Error(navigator.onLine === false ? '인터넷에 연결되어 있지 않아요' : '구글 서버에 연결하지 못했어요'), { net: true });
    } finally { clearTimeout(timer); }
    if (res.status === 401) { g.token = ''; store(); throw authErr(); }
    if (res.status === 204) return null;
    if (!res.ok) {
      let detail = null;
      try { detail = await res.json(); } catch { /* 본문 없음 */ }
      const reason = detail && detail.error && (detail.error.errors?.[0]?.reason || detail.error.status);
      const msg = res.status === 403 && /insufficient|PERMISSION/i.test(String(reason)) ? '구글에서 이 권한을 허락하지 않았어요. 다시 연결할 때 캘린더·드라이브 항목을 모두 체크해 주세요'
        : res.status === 403 && /rateLimit|quota/i.test(String(reason)) ? '구글 요청이 잠시 많았어요. 조금 뒤에 다시 시도해 주세요'
          : `구글에서 오류가 났어요 (${res.status})`;
      throw Object.assign(new Error(msg), { status: res.status, reason });
    }
    const t = res.headers.get('content-type') || '';
    return /json/.test(t) ? res.json() : res.text();
  }
  async function loadAccount() {
    const u = await api('/oauth2/v3/userinfo');
    if (g.email && u.email && u.email !== g.email) Object.assign(g, { calId: '', cal: {}, seen: '', bHash: '', lastBackup: '', hasRemote: false });
    if (!g.email && g.prev) { if (g.prev.email === u.email) Object.assign(g, g.prev, { cal: g.prev.cal || {} }); delete g.prev; }
    Object.assign(g, { email: u.email || g.email || '', name: u.name || '', picture: u.picture || '' });
    store();
  }

  /* ---------- 공통 ---------- */
  // 문자열 해시 (FNV-1a) — 바뀌었는지 비교만 한다
  function hashOf(v) {
    const s = typeof v === 'string' ? v : JSON.stringify(v);
    let h = 0x811c9dc5;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
    return (h >>> 0).toString(36);
  }
  const appUrl = () => location.origin + location.pathname;
  const deviceTz = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Seoul'; } catch { return 'Asia/Seoul'; } };
  // 장소의 시간대: 가장 가까운 공항(800km 안)의 시간대
  function tzNear(pt) {
    if (!pt || pt.lat == null || typeof AIRPORTS === 'undefined') return '';
    let best = '', bd = Infinity;
    for (const k in AIRPORTS) {
      const a = AIRPORTS[k], d = distM(pt, { lat: a[1], lon: a[2] });
      if (d < bd) { bd = d; best = a[3]; }
    }
    return bd < 800000 ? best : '';
  }
  // 여행의 시간대: 장소들이 가장 많이 속한 시간대 → 첫 비행의 도착지 → 이 기기
  function tripTz(t) {
    const n = new Map();
    t.items.forEach((x) => { if (x.place && !x.flight) { const z = tzNear(x.place); if (z) n.set(z, (n.get(z) || 0) + 1); } });
    if (n.size) return [...n.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const f = t.items.find((x) => x.flight && airport(x.flight.to));
    return f ? airport(f.flight.to).tz : deviceTz();
  }
  const toMin = (s) => { const [h, m] = String(s).split(':').map(Number); return h * 60 + m; };
  function plusMin(date, time, m) {
    const d = new Date(`${date}T${time}:00Z`);
    d.setUTCMinutes(d.getUTCMinutes() + m);
    return d.toISOString().slice(0, 16).replace('T', ' ').split(' ');
  }
  const mapLink = (p) => (p && p.lat != null ? `https://www.google.com/maps/search/?api=1&query=${(+p.lat).toFixed(6)},${(+p.lon).toFixed(6)}` : '');
  const where = (p) => (p ? [p.name, p.address].filter(Boolean).join(', ') : '');

  /* ---------- 일정 → 캘린더 일정 ---------- */
  // 시간 있는 일정은 그 시각에, 시간 없는 장소들은 날마다 종일 일정 하나로 묶고, 여행 기간 전체도 종일 일정 하나
  function tripEvents(t) {
    const tz = tripTz(t), out = [];
    const foot = `\n\n— 여행메이트에서 만든 일정이에요. 앱에서 고치면 여기도 바뀌어요.\n${appUrl()}`;
    const add = (key, body) => {
      body.source = { title: '여행메이트', url: appUrl() };
      body.extendedProperties = { private: { tm: '1', trip: t.id, key, h: hashOf(body) } };
      out.push({ key, body });
    };
    const days = tripDays(t);
    add('trip', { summary: `🧳 ${t.name}`, start: { date: t.start }, end: { date: addDays(t.end, 1) }, transparency: 'transparent',
      description: `${t.name} · ${days.length}일${foot}` });
    const items = [...t.items].sort(sortItems);
    items.forEach((x, i) => {
      if (!x.time) return;
      if (x.flight) {
        const f = x.flight, a = airport(f.from), b = airport(f.to);
        const start = { dateTime: `${x.date}T${x.time}:00`, timeZone: (a && a.tz) || tz };
        let end;
        if (f.arr) {
          let ad = f.arrDate || x.date;
          const btz = (b && b.tz) || start.timeZone;
          // 도착 날짜가 없고 도착이 출발보다 이르면 다음 날 도착
          if (!f.arrDate && zonedUtc(ad, f.arr, btz) <= zonedUtc(x.date, x.time, start.timeZone)) ad = addDays(ad, 1);
          end = { dateTime: `${ad}T${f.arr}:00`, timeZone: btz };
        } else { const [d, m] = plusMin(x.date, x.time, 120); end = { dateTime: `${d}T${m}:00`, timeZone: start.timeZone }; }
        const info = [`${apName(f.from)}(${f.from}) → ${apName(f.to)}(${f.to})`, depTerm(f) ? `출발 터미널 ${depTerm(f)}` : '', f.gate ? `게이트 ${f.gate}` : '',
          f.seat ? `좌석 ${f.seat}` : '', f.pnr ? `예약번호 ${f.pnr}` : '', x.memo || ''].filter(Boolean).join('\n');
        add(x.id, { summary: `✈ ${f.no} ${apName(f.from)} → ${apName(f.to)}`, location: where(x.place) || `${apName(f.from)}공항`, start, end,
          description: info + foot, reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 180 }] } });
        return;
      }
      const ptz = tzNear(x.place) || tz;
      const next = items.slice(i + 1).find((y) => y.date === x.date && y.time && !y.flight);
      const gap = next ? toMin(next.time) - toMin(x.time) : 60;
      const [d, m] = plusMin(x.date, x.time, Math.max(30, Math.min(gap, 120)));
      add(x.id, { summary: x.title, location: where(x.place), start: { dateTime: `${x.date}T${x.time}:00`, timeZone: ptz }, end: { dateTime: `${d}T${m}:00`, timeZone: ptz },
        description: [x.memo, mapLink(x.place)].filter(Boolean).join('\n') + foot });
    });
    days.forEach((d, di) => {
      const list = items.filter((x) => x.date === d && !x.time && !x.flight);
      if (!list.length) return;
      add(`day:${d}`, {
        summary: `📍 Day ${di + 1} · ${list[0].title}${list.length > 1 ? ` 외 ${list.length - 1}곳` : ''}`, start: { date: d }, end: { date: addDays(d, 1) }, transparency: 'transparent',
        description: `${t.name} Day ${di + 1} · 시간 미정 일정 (방문 순서)\n\n${list.map((x, k) => `${k + 1}. ${x.title}${x.place && x.place.name && x.place.name !== x.title ? ` — ${x.place.name}` : ''}${x.memo ? `\n   ${x.memo}` : ''}${x.place ? `\n   ${mapLink(x.place)}` : ''}`).join('\n')}${foot}`,
      });
    });
    return out;
  }

  /* ---------- 캘린더 ---------- */
  const cal = (p = '') => `/calendar/v3/calendars/${encodeURIComponent(g.calId)}${p}`;
  async function createCal() {
    const c = await api('/calendar/v3/calendars', { method: 'POST', body: { summary: '여행메이트', description: '여행메이트 앱이 만든 여행 일정 캘린더예요. 앱에서 일정을 고치면 여기도 바뀌어요.', timeZone: deviceTz() } });
    g.calId = c.id; g.cal = {}; store();
  }
  async function listEvents(tripId) {
    const out = [];
    let page = '';
    do {
      const r = await api(cal(`/events?${new URLSearchParams({ privateExtendedProperty: `trip=${tripId}`, maxResults: '2500', showDeleted: 'false', ...(page ? { pageToken: page } : {}) })}`));
      out.push(...(r.items || []));
      page = r.nextPageToken || '';
    } while (page);
    return out;
  }
  const gone = (e) => e && (e.status === 404 || e.status === 410);
  // 한 여행을 캘린더와 맞춘다 (want 가 null 이면 그 여행의 일정을 모두 지운다)
  async function syncOne(tripId, want) {
    let have;
    try { have = await listEvents(tripId); } catch (e) {
      if (!gone(e)) throw e;
      await createCal(); have = [];   // 캘린더를 지웠으면 새로 만든다
    }
    const byKey = new Map(), extra = [];
    have.forEach((e) => { const k = e.extendedProperties?.private?.key; if (!k || byKey.has(k)) extra.push(e); else byKey.set(k, e); });
    const n = { add: 0, upd: 0, del: 0 };
    for (const w of want || []) {
      const e = byKey.get(w.key);
      byKey.delete(w.key);
      if (!e) { await api(cal('/events'), { method: 'POST', body: w.body }); n.add++; }
      else if (e.extendedProperties.private.h !== w.body.extendedProperties.private.h) { await api(cal(`/events/${encodeURIComponent(e.id)}`), { method: 'PUT', body: w.body }); n.upd++; }
    }
    for (const e of [...byKey.values(), ...extra]) {
      await api(cal(`/events/${encodeURIComponent(e.id)}`), { method: 'DELETE' }).catch((x) => { if (!gone(x)) throw x; });
      n.del++;
    }
    if (want) g.cal[tripId] = hashOf(want.map((w) => w.body)); else delete g.cal[tripId];
    store();
    return n;
  }
  // 캘린더에 넣기로 한 여행(t.gcal)을 모두 맞추고, 빼거나 지운 여행의 일정은 지운다
  async function syncCalendar({ force = false, only = null } = {}) {
    if (!has(S_CAL)) return null;
    const on = state.trips.filter((t) => t.gcal && (!only || t.id === only));
    const offIds = only ? (state.trips.some((t) => t.id === only && t.gcal) ? [] : [only].filter((id) => id in g.cal)) : Object.keys(g.cal).filter((id) => !on.some((t) => t.id === id));
    if (!on.length && !offIds.length) return null;
    if (!g.calId) await createCal();
    const tot = { add: 0, upd: 0, del: 0, trips: 0 };
    for (const t of on) {
      const want = tripEvents(t);
      if (!force && g.cal[t.id] === hashOf(want.map((w) => w.body))) continue;
      const n = await syncOne(t.id, want);
      tot.add += n.add; tot.upd += n.upd; tot.del += n.del; tot.trips++;
    }
    for (const id of offIds) { const n = await syncOne(id, null); tot.del += n.del; }
    return tot;
  }
  const calUrl = () => (g.calId ? `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(g.calId)}` : 'https://calendar.google.com/');

  /* ---------- 드라이브 백업 ---------- */
  function snapshot() {
    const tickets = (typeof TK !== 'undefined' ? TK.all() : []).filter((m) => state.trips.some((t) => t.id === m.tripId));
    return { v: 1, at: new Date().toISOString(), device: g.device, cal: g.calId || '', trips: state.trips, saved: state.saved || [], tickets };
  }
  const dataHash = (s) => hashOf({ cal: s.cal, trips: s.trips, saved: s.saved, tickets: s.tickets });
  // 다른 기기가 이미 만든 '여행메이트' 캘린더가 있으면 그것을 같이 쓴다 (캘린더가 둘로 생기지 않게)
  const adoptCal = (id) => { if (id && !g.calId) { g.calId = id; g.cal = {}; } };
  async function driveFiles() {
    const out = [];
    let page = '';
    do {
      const r = await api(`/drive/v3/files?${new URLSearchParams({ spaces: 'appDataFolder', fields: 'nextPageToken,files(id,name,modifiedTime,size,appProperties)', pageSize: '1000', ...(page ? { pageToken: page } : {}) })}`);
      out.push(...(r.files || []));
      page = r.nextPageToken || '';
    } while (page);
    return out;
  }
  async function putFile(id, meta, text) {
    const b = `tm${rand()}`;
    const body = new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(id ? meta : { ...meta, parents: ['appDataFolder'] })}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n`, text, `\r\n--${b}--`]);
    const q = 'uploadType=multipart&fields=id,name,modifiedTime,size,appProperties';
    return api(id ? `/upload/drive/v3/files/${id}?${q}` : `/upload/drive/v3/files?${q}`, { method: id ? 'PATCH' : 'POST', body, headers: { 'Content-Type': `multipart/related; boundary=${b}` }, ms: 60000 });
  }
  const remoteOf = (f) => ({ at: f.modifiedTime, label: f.appProperties?.label || '다른 기기', trips: +(f.appProperties?.trips || 0), mine: f.appProperties?.device === g.device.id });
  // 다른 기기가 더 최근에 올린 백업이 있는지 (내가 마지막으로 보거나 올린 것과 다르면)
  const newer = (f) => f && f.modifiedTime !== g.seen && f.appProperties?.device !== g.device.id;
  async function check() {
    if (!has(S_DRIVE)) return null;
    const f = (await driveFiles()).find((x) => x.name === STATE_FILE);
    adoptCal(f?.appProperties?.cal);
    st.remote = newer(f) ? remoteOf(f) : null;
    if (f && !st.remote) g.seen = f.modifiedTime;
    g.hasRemote = !!f; store(); emit();
    return f ? remoteOf(f) : null;
  }
  async function backup({ force = false } = {}) {
    if (!has(S_DRIVE)) throw Object.assign(new Error('드라이브 권한이 없어요. 다시 연결할 때 드라이브 항목을 체크해 주세요'), { scope: true });
    const snap = snapshot(), h = dataHash(snap);
    if (!force && h === g.bHash) return { up: 0, big: 0 };
    const files = await driveFiles();
    const sf = files.find((x) => x.name === STATE_FILE);
    if (!force && newer(sf)) { st.remote = remoteOf(sf); emit(); return { conflict: true }; }
    const text = JSON.stringify(snap);
    let up = 0, big = 0;
    // 티켓 먼저 (일정 파일이 가리키는 티켓이 드라이브에 다 있도록)
    const remoteTk = new Map(files.filter((x) => x.appProperties?.tk).map((x) => [x.appProperties.tk, x]));
    for (const m of snap.tickets) {
      if (remoteTk.has(m.id)) continue;
      const one = await TK.exportOne(m.id);
      if (!one) continue;
      const body = JSON.stringify(one);
      if (body.length > MAX_FILE) { big++; continue; }
      await putFile(null, { name: `ticket-${m.id}.json`, mimeType: 'application/json', appProperties: { tk: m.id, trip: m.tripId } }, body);
      up++;
    }
    if (text.length > MAX_FILE) throw new Error('일정 데이터가 너무 커서 백업하지 못했어요');
    const r = await putFile(sf && sf.id, { name: STATE_FILE, mimeType: 'application/json', appProperties: { device: g.device.id, label: g.device.label, trips: String(snap.trips.length), ...(g.calId ? { cal: g.calId } : {}) } }, text);
    up++;
    const keep = new Set(snap.tickets.map((m) => m.id));
    for (const [id, f] of remoteTk) if (!keep.has(id)) await api(`/drive/v3/files/${f.id}`, { method: 'DELETE' }).catch(() => {});
    Object.assign(g, { seen: r.modifiedTime, bHash: h, lastBackup: r.modifiedTime || new Date().toISOString(), hasRemote: true, bigTickets: big });
    st.remote = null;
    store(); emit();
    return { up, big };
  }
  // 드라이브 백업으로 이 기기의 일정을 바꾼다 (티켓은 이 기기에 없는 것만 받는다)
  async function restore() {
    const files = await driveFiles();
    const sf = files.find((x) => x.name === STATE_FILE);
    if (!sf) throw new Error('드라이브에 백업이 없어요');
    const data = await api(`/drive/v3/files/${sf.id}?alt=media`, { ms: 60000 });
    adoptCal(data && data.cal);
    const trips = (data && Array.isArray(data.trips) ? data.trips : []).filter((t) => t && t.id && t.name && /^\d{4}-\d{2}-\d{2}$/.test(t.start) && /^\d{4}-\d{2}-\d{2}$/.test(t.end) && Array.isArray(t.items));
    const tripIds = new Set(trips.map((t) => t.id));
    const metas = (Array.isArray(data.tickets) ? data.tickets : []).filter((m) => m && m.id && tripIds.has(m.tripId));
    const have = new Set(TK.all().map((m) => m.id));
    const byTk = new Map(files.filter((x) => x.appProperties?.tk).map((x) => [x.appProperties.tk, x]));
    const fetched = [];
    for (const m of metas) {
      if (have.has(m.id) || !byTk.has(m.id)) continue;
      try { const one = await api(`/drive/v3/files/${byTk.get(m.id).id}?alt=media`, { ms: 60000 }); fetched.push({ ...one, ...m, data: one.data }); } catch { /* 이 티켓만 건너뜀 */ }
    }
    // 이 기기의 일정을 백업 내용으로
    const removed = state.trips.filter((t) => !tripIds.has(t.id)).map((t) => t.id);
    state.trips = trips;
    state.saved = Array.isArray(data.saved) ? data.saved : [];
    if (!state.trips.some((t) => t.id === state.cur)) state.cur = state.trips[0] ? state.trips[0].id : null;
    for (const id of removed) await TK.removeTrip(id).catch(() => {});
    if (fetched.length) await TK.importAll(fetched, tripIds);
    for (const m of metas) if (have.has(m.id)) { const l = TK.get(m.id); if (l && (l.itemId !== m.itemId || l.name !== m.name)) await TK.update(m.id, { itemId: m.itemId || null, name: m.name }); }
    Object.assign(g, { seen: sf.modifiedTime, bHash: dataHash(snapshot()), hasRemote: true });
    st.remote = null;
    store();
    return { trips: trips.length, tickets: fetched.length };
  }

  // 화면에서 쓰는 이름: 한 일을 하는 동안 '…하는 중' 표시
  const busy = (label, fn) => async (...a) => {
    st.busy = label; st.err = ''; emit();
    try { return await fn(...a); } catch (e) { st.err = e.message || '구글에 반영하지 못했어요'; throw e; } finally { st.busy = ''; emit(); }
  };
  // 여행 하나의 캘린더 상태: off(넣지 않음) · ok(반영됨) · wait(반영 대기)
  const calState = (t) => (!t.gcal ? 'off' : g.cal[t.id] === hashOf(tripEvents(t).map((w) => w.body)) ? 'ok' : 'wait');

  /* ---------- 자동 반영 ---------- */
  let timer = 0, running = false, again = false;
  function changed() {
    if (!connected()) return;
    const calDirty = has(S_CAL) && (state.trips.some((t) => t.gcal && g.cal[t.id] !== hashOf(tripEvents(t).map((w) => w.body))) || Object.keys(g.cal).some((id) => !state.trips.some((t) => t.id === id && t.gcal)));
    const driveDirty = has(S_DRIVE) && g.auto !== false && dataHash(snapshot()) !== g.bHash;
    if (!calDirty && !driveDirty) return;
    st.pending = true; emit();
    clearTimeout(timer);
    timer = setTimeout(run, 3000);
  }
  async function run({ force = false } = {}) {
    if (!connected()) return null;
    if (running) { again = true; return null; }
    if (!tokenOk()) { st.pending = true; emit(); return null; }
    running = true; st.busy = '구글에 반영하는 중…'; st.err = ''; emit();
    let out = null;
    try {
      const c = await syncCalendar({ force });
      const d = has(S_DRIVE) && (g.auto !== false || force) && !st.remote ? await backup({ force: false }) : null;
      out = { cal: c, drive: d };
      st.pending = !!(d && d.conflict);
      st.last = new Date().toISOString();
    } catch (e) {
      st.err = e.message || '구글에 반영하지 못했어요';
      st.pending = true;
    }
    running = false; st.busy = ''; emit();
    if (again) { again = false; setTimeout(run, 500); }
    return out;
  }
  // 앱을 시작할 때 (구글에서 막 돌아왔으면 계정 정보 · 드라이브 확인부터)
  async function boot() {
    window.addEventListener('tm-change', changed);
    document.addEventListener('visibilitychange', () => { if (!document.hidden && connected() && tokenOk()) { if (st.pending) run(); else if (has(S_DRIVE)) check().catch(() => {}); } });
    if (!connected() && !(redirect && redirect.ok)) return redirect;
    if (tokenOk()) {
      st.busy = '구글 계정 확인 중…'; emit();
      try {
        if (!g.email || (redirect && redirect.ok)) await loadAccount();
        if (has(S_DRIVE)) await check();
      } catch (e) { st.err = e.message; }
      st.busy = ''; emit();
      changed();
    } else if (connected()) {
      // 토큰이 끝났으면 반영할 것이 있는지만 표시
      const calDirty = state.trips.some((t) => t.gcal && g.cal[t.id] !== hashOf(tripEvents(t).map((w) => w.body)));
      const driveDirty = has(S_DRIVE) && g.auto !== false && dataHash(snapshot()) !== g.bHash;
      st.pending = calDirty || driveDirty; emit();
    }
    return redirect;
  }

  /* ---------- 캘린더 파일(.ics) — 로그인 없이 ---------- */
  function ics(t) {
    const esc = (s) => String(s || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
    const utc = (x) => new Date(zonedUtc(x.dateTime.slice(0, 10), x.dateTime.slice(11, 16), x.timeZone)).toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const day = (d) => d.replace(/-/g, '');
    const enc = new TextEncoder();
    // 한 줄 75바이트 넘으면 접는다 (RFC 5545)
    const fold = (line) => {
      const out = [];
      let cur = '', n = 0;
      for (const ch of line) {
        const b = enc.encode(ch).length;
        if (n + b > (out.length ? 74 : 75)) { out.push(cur); cur = ''; n = 0; }
        cur += ch; n += b;
      }
      out.push(cur);
      return out.join('\r\n ');
    };
    const stamp = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tripmate//Tripmate//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${esc(t.name)}`];
    tripEvents(t).forEach(({ key, body }) => {
      L.push('BEGIN:VEVENT', `UID:${key.replace(/[^\w-]/g, '-')}.${t.id}@tripmate`, `DTSTAMP:${stamp}`);
      if (body.start.date) L.push(`DTSTART;VALUE=DATE:${day(body.start.date)}`, `DTEND;VALUE=DATE:${day(body.end.date)}`);
      else L.push(`DTSTART:${utc(body.start)}`, `DTEND:${utc(body.end)}`);
      L.push(`SUMMARY:${esc(body.summary)}`);
      if (body.location) L.push(`LOCATION:${esc(body.location)}`);
      if (body.description) L.push(`DESCRIPTION:${esc(body.description)}`);
      if (body.transparency === 'transparent') L.push('TRANSP:TRANSPARENT');
      const alarm = body.reminders?.overrides?.[0];
      if (alarm) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(body.summary)}`, `TRIGGER:-PT${alarm.minutes}M`, 'END:VALARM');
      L.push('END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n') + '\r\n';
  }

  return {
    S_CAL, S_DRIVE, redirect, redirectUri, appOrigin: () => location.origin,
    clientId, configured, connected, tokenOk, has, signIn, signOut, boot, run, tripEvents, tripTz, ics, calUrl, calState,
    check: busy('드라이브 확인 중…', check), backup: busy('드라이브에 백업하는 중…', backup), restore: busy('드라이브에서 불러오는 중…', restore),
    setClientId: (v) => { g.clientId = String(v || '').trim(); store(); emit(); },
    setAuto: (on) => { g.auto = !!on; store(); emit(); if (on) changed(); },
    account: () => ({ email: g.email || '', name: g.name || '', picture: g.picture || '' }),
    info: () => ({ auto: g.auto !== false, lastBackup: g.lastBackup || '', hasRemote: !!g.hasRemote, calId: g.calId || '', synced: { ...g.cal }, device: g.device, exp: g.exp || 0, bigTickets: g.bigTickets || 0 }),
    status: () => st,
    on: (f) => { subs.add(f); return () => subs.delete(f); },
    changed,
  };
})();
