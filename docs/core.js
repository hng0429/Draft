'use strict';
/* 여행메이트 core: 유틸 · 상태 · 장소 검색(OpenStreetMap) · 가져오기/공유 로직. UI는 app.js */

/* =========================================================
   여행메이트 — 여행 일정 + 위치 기반 추천 (PWA)
   데이터는 기기(localStorage)에만 저장됩니다.
   장소 데이터: OpenStreetMap (Overpass API, Nominatim)
   ========================================================= */

/* ---------- utils ---------- */
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = (n) => String(n).padStart(2, '0');
const WD = ['일', '월', '화', '수', '목', '금', '토'];

function parseDate(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
function isoDate(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
function addDays(s, n) { const d = parseDate(s); d.setDate(d.getDate() + n); return isoDate(d); }
function fmtDate(s) { const d = parseDate(s); return `${d.getMonth() + 1}/${d.getDate()} (${WD[d.getDay()]})`; }
function tripDays(t) {
  const out = [];
  let s = t.start;
  for (let i = 0; i < 60 && s <= t.end; i++) { out.push(s); s = addDays(s, 1); }
  return out;
}
function distM(a, b) {
  const R = 6371000, toR = Math.PI / 180;
  const dLat = (b.lat - a.lat) * toR, dLon = (b.lon - a.lon) * toR;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * toR) * Math.cos(b.lat * toR) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}
const fmtDist = (m) => (m < 1000 ? `${Math.round(m / 10) * 10}m` : `${(m / 1000).toFixed(1)}km`);
const walkMin = (m) => Math.max(1, Math.round(m / 75));
// 다음 장소까지의 이동 표기와 예상 시간(분): 2km 이하는 걸음(분당 75m), 그보다 멀면 대중교통·택시 대략치(시속 20km + 대기 10분)
const legText = (m) => (m < 30 ? '같은 곳' : `${m < 3000 ? `도보 ${walkMin(m)}분` : '이동'} · ${fmtDist(m)}`);
const moveMin = (m) => (m < 30 ? 0 : m <= 2000 ? walkMin(m) : Math.round(10 + (m / 1000) * 3));

/* ---------- 동선 최적화 ----------
   장소를 한 번씩 들르는 가장 짧은 순서 (직선 거리 기준).
   13곳까지는 Held–Karp(비트마스크 동적 계획법)로 정확한 답, 그보다 많으면 가까운 곳 먼저 + 2-opt 로 다듬는다.
   opts.start: 첫 장소로 고정할 인덱스 · opts.from: 출발점 좌표(현재 위치 등, 순서에 안 들어감) · opts.loop: 출발점으로 돌아오기 */
function routeMatrix(pts, from) {
  return { D: pts.map((a) => pts.map((b) => distM(a, b))), d0: from ? pts.map((p) => distM(from, p)) : null };
}
function routeCost(order, D, d0, loop) {
  if (!order.length) return 0;
  let s = d0 ? d0[order[0]] : 0;
  for (let k = 1; k < order.length; k++) s += D[order[k - 1]][order[k]];
  if (loop) s += d0 ? d0[order[order.length - 1]] : D[order[order.length - 1]][order[0]];
  return s;
}
function routeDistance(pts, order, { from = null, loop = false } = {}) {
  const { D, d0 } = routeMatrix(pts, from);
  return routeCost(order, D, d0, loop);
}
function heldKarp(n, D, d0, start, loop) {
  const N = 1 << n, INF = Infinity;
  const dp = new Float64Array(N * n).fill(INF), par = new Int8Array(N * n).fill(-1);
  for (let j = 0; j < n; j++) if (start == null || j === start) dp[(1 << j) * n + j] = d0 ? d0[j] : 0;
  for (let m = 1; m < N; m++) {
    for (let j = 0; j < n; j++) {
      const v = dp[m * n + j];
      if (v === INF) continue;
      for (let k = 0; k < n; k++) {
        if (m & (1 << k)) continue;
        const i = (m | (1 << k)) * n + k, c = v + D[j][k];
        if (c < dp[i]) { dp[i] = c; par[i] = j; }
      }
    }
  }
  const full = N - 1;
  let best = INF, last = -1;
  for (let j = 0; j < n; j++) {
    let c = dp[full * n + j];
    if (c === INF) continue;
    if (loop) c += d0 ? d0[j] : D[j][start];
    if (c < best) { best = c; last = j; }
  }
  const order = [];
  for (let m = full, j = last; j >= 0;) { order.push(j); const p = par[m * n + j]; m &= ~(1 << j); j = p; }
  return order.reverse();
}
function nearestRoute(n, D, d0, start, loop) {
  const from = (s) => {
    const seen = new Array(n).fill(false), o = [s]; seen[s] = true;
    for (let k = 1; k < n; k++) {
      const j = o[k - 1]; let b = -1;
      for (let i = 0; i < n; i++) if (!seen[i] && (b < 0 || D[j][i] < D[j][b])) b = i;
      seen[b] = true; o.push(b);
    }
    return o;
  };
  if (start != null) return from(start);
  let best = null, bc = Infinity;
  for (let s = 0; s < n; s++) { const o = from(s), c = routeCost(o, D, d0, loop); if (c < bc) { bc = c; best = o; } }
  return best;
}
function twoOpt(order, D, d0, fixedFirst, loop) {
  let o = order.slice(), cur = routeCost(o, D, d0, loop);
  for (let pass = 0, better = true; better && pass < 100; pass++) {
    better = false;
    for (let i = fixedFirst ? 1 : 0; i < o.length - 1; i++) {
      for (let k = i + 1; k < o.length; k++) {
        const c = o.slice(0, i).concat(o.slice(i, k + 1).reverse(), o.slice(k + 1));
        const cc = routeCost(c, D, d0, loop);
        if (cc < cur - 0.01) { o = c; cur = cc; better = true; }
      }
    }
  }
  return o;
}
function planRoute(pts, { start = null, from = null, loop = false } = {}) {
  const n = pts.length;
  const { D, d0 } = routeMatrix(pts, from);
  if (from) start = null;
  else if (loop && start == null) start = 0;   // 한 바퀴 도는 길은 어디서 시작해도 같다 → 지금 첫 장소부터
  const keep = [...Array(n).keys()];
  if (n <= 2 && !from && !loop) return { order: keep, dist: routeCost(keep, D, d0, loop) };
  const order = n <= 13 ? heldKarp(n, D, d0, start, loop) : twoOpt(nearestRoute(n, D, d0, start, loop), D, d0, start != null, loop);
  const dist = routeCost(order, D, d0, loop);
  // 지금 순서가 같은 거리라면 굳이 바꾸지 않는다
  const keepOk = start == null || keep[0] === start;
  if (keepOk && routeCost(keep, D, d0, loop) <= dist + 1) return { order: keep, dist: routeCost(keep, D, d0, loop) };
  return { order, dist };
}

const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

/* ---------- state ---------- */
const KEY = 'tripmate.v1';
let state = loadState();
function loadState() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.trips)) return s;
  } catch { /* ignore */ }
  return { trips: [], cur: null };
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { toast('저장하지 못했어요. 저장 공간이 부족해요', 'err'); }
  window.dispatchEvent(new Event('tm-change'));   // 구글 캘린더·드라이브 자동 반영
}
function trip() { return state.trips.find((t) => t.id === state.cur) || state.trips[0] || null; }
function findItem(id) { const t = trip(); return t ? t.items.find((i) => i.id === id) : null; }
function dayIndex(t, date) { return tripDays(t).indexOf(date); }
function sortItems(a, b) { return (a.date + (a.time || '99:99')).localeCompare(b.date + (b.time || '99:99')); }

/* ---------- place categories (labels) ---------- */
const TYPE_KO = {
  restaurant: '음식점', fast_food: '패스트푸드', food_court: '푸드코트', cafe: '카페', bakery: '베이커리',
  pastry: '제과점', confectionery: '과자점', chocolate: '초콜릿', ice_cream: '아이스크림', bar: '바', pub: '펍',
  biergarten: '비어가든', mall: '쇼핑몰', department_store: '백화점', clothes: '의류', shoes: '신발',
  cosmetics: '화장품', beauty: '뷰티', jewelry: '주얼리', bag: '가방', boutique: '부티크', books: '서점',
  toys: '장난감', electronics: '전자제품', outdoor: '아웃도어', sports: '스포츠', gift: '선물가게',
  souvenir: '기념품', art: '아트숍', craft: '공예품', tea: '차', wine: '와인', alcohol: '주류', deli: '델리',
  farm: '특산품', supermarket: '마트', convenience: '편의점', marketplace: '시장', attraction: '명소',
  museum: '박물관', gallery: '갤러리', viewpoint: '전망대', zoo: '동물원', aquarium: '아쿠아리움',
  theme_park: '테마파크', monument: '기념물', castle: '성', palace: '궁', memorial: '기념비', ruins: '유적',
  archaeological_site: '유적지',
};
const CUISINE_KO = {
  korean: '한식', japanese: '일식', chinese: '중식', italian: '이탈리안', pizza: '피자', burger: '버거',
  ramen: '라멘', sushi: '스시', coffee_shop: '커피', chicken: '치킨', thai: '태국', vietnamese: '베트남',
  indian: '인도', mexican: '멕시칸', french: '프렌치', seafood: '해산물', noodle: '면요리', barbecue: '바비큐',
  steak_house: '스테이크', american: '양식', sandwich: '샌드위치', local: '현지식', regional: '향토음식',
  udon: '우동', soba: '소바', tempura: '덴푸라', curry: '카레', kebab: '케밥', spanish: '스페인',
  greek: '그리스', turkish: '터키', german: '독일', asian: '아시안', international: '다국적', bakery: '베이커리',
  dessert: '디저트', ice_cream: '아이스크림', breakfast: '브런치', brunch: '브런치', fish: '생선',
  donut: '도넛', tea: '차', bubble_tea: '버블티', hot_pot: '훠궈', dumpling: '만두', yakiniku: '야키니쿠',
  izakaya: '이자카야', tapas: '타파스', vegetarian: '채식', vegan: '비건', fish_and_chips: '피시앤칩스',
};
const typeOf = (t) => { const v = t.amenity || t.shop || t.tourism || t.historic; return TYPE_KO[v] || v || ''; };
const cuisineOf = (t) => (t.cuisine || '').split(';').map((c) => CUISINE_KO[c.trim()] || c.trim().replace(/_/g, ' ')).filter(Boolean).slice(0, 3).join(', ');

function suggestCat(hour) {
  if (hour < 10) return 'cafe';
  if (hour < 14) return 'food';
  if (hour < 17) return 'dessert';
  if (hour < 21) return 'food';
  return 'bar';
}

/* ---------- network ---------- */
async function fetchJSON(url, opts = {}, ms = 25000) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, { ...opts, signal: ac.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(timer); }
}
// 공개 Overpass 서버들. 서버마다 자주 멈추거나(504·연결 끊김) 고장 난 채 HTTP 200 + 오류 페이지를 주기도 한다.
const OVERPASS = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
async function overpassAt(ep, query, signal) {
  const r = await fetch(ep, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'data=' + encodeURIComponent(query),
    signal,
  });
  if (!r.ok) throw Object.assign(new Error('HTTP ' + r.status), { status: r.status });
  let d;
  try { d = JSON.parse(await r.text()); } catch { throw new Error('bad response'); }   // 고장 난 서버의 XHTML 오류 페이지
  if (!d || !Array.isArray(d.elements)) throw new Error('bad response');
  if (d.remark && /error/i.test(d.remark) && !d.elements.length) throw new Error(d.remark);   // 시간 초과·메모리 부족
  return d;
}
// 한 서버가 느리거나 고장 나도 오래 기다리지 않게: 하나 보내고, 실패하면 바로, 늦으면 몇 초 뒤 다음 서버에도 보낸다.
// 먼저 온 정상 응답을 쓰고 나머지 요청은 끊는다. onSlow: 다음 서버로 넘어갈 때 (안내 문구용)
function overpass(query, { onSlow, total = 20000 } = {}) {
  return new Promise((resolve, reject) => {
    const ctrls = [];
    let next = 0, live = 0, done = false, hedge = 0, lastErr = new Error('overpass');
    const finish = (data, err) => {
      if (done) return;
      done = true; clearTimeout(hedge); clearTimeout(deadline);
      ctrls.forEach((c) => c.abort());
      if (data) resolve(data); else reject(err);
    };
    const deadline = setTimeout(() => finish(null, Object.assign(new Error('timeout'), { timeout: true })), total);
    const launch = () => {
      if (done || next >= OVERPASS.length) return;
      if (next > 0 && onSlow) onSlow();
      const ep = OVERPASS[next++], ac = new AbortController();
      ctrls.push(ac); live++;
      clearTimeout(hedge);
      hedge = setTimeout(launch, next === 1 ? 2500 : 4000);   // 건강한 서버는 보통 1~2초 안에 답한다
      overpassAt(ep, query, ac.signal).then((d) => finish(d), (e) => {
        live--;
        if (done) return;
        lastErr = e;
        if (next < OVERPASS.length) launch();
        else if (!live) finish(null, lastErr);
      });
    };
    launch();
  });
}
const NOMI = 'https://nominatim.openstreetmap.org';
async function geocode(q) {
  const lang = navigator.language || 'ko';
  return fetchJSON(`${NOMI}/search?format=jsonv2&limit=6&accept-language=${encodeURIComponent(lang)},ko,en&q=${encodeURIComponent(q)}`);
}
async function reverseGeocode(lat, lon) {
  try {
    const r = await fetchJSON(`${NOMI}/reverse?format=jsonv2&zoom=18&accept-language=ko,en&lat=${lat}&lon=${lon}`, {}, 10000);
    return { name: r.name || (r.display_name || '').split(',')[0] || '현재 위치', address: r.display_name || '' };
  } catch { return { name: '현재 위치', address: '' }; }
}
// 현재 위치: 정확한 위치를 먼저 잠깐 기다리고, 실내 등에서 안 잡히면 대략적인 위치(와이파이·기지국)로 다시 받는다
async function getGPS() {
  if (!navigator.geolocation) throw new Error('이 브라우저는 위치 기능을 지원하지 않아요');
  const once = (high, ms, age) => new Promise((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { enableHighAccuracy: high, timeout: ms, maximumAge: age }));
  let p;
  try { p = await once(true, 9000, 60000); } catch (e) {
    if (e.code === 1) throw new Error('위치 권한이 거부되었어요. 설정에서 이 앱(또는 Safari)의 위치 접근을 허용하거나, 기준 위치를 일정 장소로 바꿔 보세요.');
    try { p = await once(false, 10000, 600000); } catch (e2) {
      throw new Error(e2.code === 1 ? '위치 권한이 거부되었어요. 설정에서 위치 접근을 허용해 주세요.' : '현재 위치를 가져오지 못했어요. 기준 위치를 일정 장소로 바꿔 보세요.');
    }
  }
  ui.gps = { lat: p.coords.latitude, lon: p.coords.longitude };
  return ui.gps;
}

/* ---------- map links ---------- */
function navOptions(p, name) {
  const n = encodeURIComponent(name || '');
  const inKorea = p.lat > 33 && p.lat < 39 && p.lon > 124 && p.lon < 132;
  const opts = [];
  if (inKorea) {
    opts.push({ label: '카카오맵 길찾기', url: `https://map.kakao.com/link/to/${n || '목적지'},${p.lat},${p.lon}` });
    opts.push({ label: '네이버지도에서 보기', url: `https://map.naver.com/p/search/${n}?c=${p.lon},${p.lat},17,0,0,0,dh` });
  }
  const apple = { label: 'Apple 지도 길찾기', url: `https://maps.apple.com/?daddr=${p.lat},${p.lon}&q=${n}` };
  const google = { label: 'Google 지도 길찾기', url: `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}` };
  if (isIOS) opts.push(apple, google); else opts.push(google, apple);
  return opts;
}
function reviewUrl(r) {
  const t = r.tags;
  const q = [t.name, t['addr:city'] || t['addr:district'] || ''].filter(Boolean).join(' ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}


/* ---------- share / backup ---------- */
function tripText(t) {
  const days = tripDays(t);
  let s = `✈️ ${t.name} (${fmtDate(t.start)} ~ ${fmtDate(t.end)})\n`;
  days.forEach((d, i) => {
    const items = t.items.filter((x) => x.date === d).sort(sortItems);
    s += `\n[Day ${i + 1} · ${fmtDate(d)}]\n`;
    if (!items.length) s += '- (일정 없음)\n';
    items.forEach((x) => {
      if (x.flight) {
        const f = x.flight, dt = depTerm(f), at = arrTerm(f);
        s += `${x.time || '--:--'} ✈️ ${f.no} ${apName(f.from)}${dt ? `(${dt})` : ''} → ${apName(f.to)}${at ? `(${at})` : ''}${f.arr ? ` · ${f.arr} 도착` : ''}${f.gate ? ` · 게이트 ${f.gate}` : ''}\n`;
      } else s += `${x.time || '--:--'} ${x.title}${x.place ? ` — ${x.place.name}` : ''}\n`;
      if (x.memo) s += `   ${x.memo.replace(/\n/g, '\n   ')}\n`;
    });
  });
  return s;
}
async function shareTrip(t) {
  const text = tripText(t);
  if (navigator.share) {
    try { await navigator.share({ title: t.name, text }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  try { await navigator.clipboard.writeText(text); toast('일정을 복사했어요'); }
  catch { toast('이 브라우저는 공유를 지원하지 않아요', 'err'); }
}
// 백업 파일: 일정 + 이 기기에 보관한 티켓 파일(base64)
async function exportData() {
  let tickets = [];
  try { tickets = await TK.exportAll(); } catch { /* 티켓 없이 저장 */ }
  const blob = new Blob([JSON.stringify(tickets.length ? { ...state, tickets } : state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `tripmate-backup-${isoDate(new Date())}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  return tickets.length;
}
$('#import-file').addEventListener('change', async (e) => {
  const f = e.target.files[0]; e.target.value = '';
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    if (!data || !Array.isArray(data.trips)) throw new Error('bad');
    const valid = data.trips.filter((t) => t && t.id && t.name && /^\d{4}-\d{2}-\d{2}$/.test(t.start) && /^\d{4}-\d{2}-\d{2}$/.test(t.end) && Array.isArray(t.items));
    let added = 0;
    valid.forEach((t) => {
      const i = state.trips.findIndex((x) => x.id === t.id);
      if (i >= 0) state.trips[i] = t; else { state.trips.push(t); added++; }
    });
    if (!state.cur && valid[0]) state.cur = valid[0].id;
    if (Array.isArray(data.saved) && data.saved.length) SAVED.merge(data.saved);   // 구글 저장 장소
    let tk = 0;
    if (Array.isArray(data.tickets)) {
      try { tk = await TK.importAll(data.tickets, new Set(valid.map((t) => t.id))); } catch { /* 일정만 복원 */ }
    }
    save(); renderAll();
    toast(`여행 ${valid.length}개를 불러왔어요${added ? ` (새 여행 ${added}개)` : ''}${tk ? ` · 티켓 ${tk}장` : ''}`);
  } catch { toast('올바른 백업 파일이 아니에요', 'err'); }
});

/* ---------- recommendation search ---------- */
function score(r) {
  const t = r.tags;
  let s = 0;
  if (t.cuisine) s += 1;
  if (t.opening_hours) s += 1;
  if (t.website || t['contact:website']) s += 1;
  if (t.phone || t['contact:phone']) s += 0.5;
  if (t.wikidata || t.wikipedia) s += 2.5;
  if (t['name:en'] || t['name:ko'] || t['name:ja']) s += 0.5;
  if (t.brand || t['brand:wikidata']) s -= 1.5; // 체인점은 여행 추천에서 우선순위 낮춤
  if (t.amenity === 'fast_food') s -= 0.5;
  s -= (r.dist / ui.radius) * 2.5;
  return s;
}
function sortResults() {
  if (ui.sort === 'dist') ui.results.sort((a, b) => a.dist - b.dist);
  else ui.results.sort((a, b) => b.score - a.score);
}

// Overpass 가 모두 안 될 때: Nominatim 의 장소 종류 검색(영어 특수 문구)으로 대신 찾는다. 요청은 1초에 한 번까지(이용 규칙).
const NOMI_PHRASES = {
  food: ['restaurant', 'fast food'], cafe: ['cafe'], dessert: ['bakery', 'ice cream'], bar: ['bar', 'pub'],
  shop: ['department store', 'mall', 'clothes shop'], gift: ['gift shop'], market: ['supermarket', 'convenience store'],
  sight: ['attraction', 'museum', 'viewpoint'],
};
// 카테고리의 Overpass 조건(["key"="v"] / ["key"~"^(a|b)$"])으로 결과 종류를 확인
function catMatch(cat, key, val) {
  return CATS[cat].q.some((q) => [...q.matchAll(/\["([^"]+)"(=|~)"([^"]+)"\]/g)].some(([, k, op, v]) => k === key && (op === '=' ? v === val : new RegExp(v).test(val))));
}
let nomiLast = 0;
async function nominatimNearby(pt, R, cat, seq) {
  const dLat = R / 111320, dLon = R / (111320 * Math.cos((pt.lat * Math.PI) / 180));
  const box = [pt.lon - dLon, pt.lat + dLat, pt.lon + dLon, pt.lat - dLat].map((v) => v.toFixed(5)).join(',');
  const out = new Map();
  for (const phrase of NOMI_PHRASES[cat] || []) {
    if (seq !== searchSeq) return [];
    const wait = nomiLast + 1100 - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    nomiLast = Date.now();
    let list;
    try {
      list = await fetchJSON(`${NOMI}/search?format=jsonv2&q=${encodeURIComponent(phrase)}&viewbox=${box}&bounded=1&limit=40&extratags=1&namedetails=1&accept-language=ko,en`, {}, 12000);
    } catch { continue; }
    (list || []).forEach((x) => {
      if (!catMatch(cat, x.category, x.type)) return;
      const nd = x.namedetails || {};
      const tags = { ...(x.extratags || {}), ...nd, [x.category]: x.type };
      tags.name = nd.name || x.name;
      if (!tags.name) return;
      out.set(x.osm_type + x.osm_id, { id: x.osm_type + x.osm_id, lat: +x.lat, lon: +x.lon, tags });
    });
  }
  return [...out.values()];
}

// 같은 조건을 다시 누르면 서버에 또 묻지 않는다 (10분). 새로 고침은 fresh 로 건너뛴다
const searchCache = new Map();
let searchSeq = 0;
async function runSearch({ fresh = false } = {}) {
  const seq = ++searchSeq;
  renderHint();
  ui.status = 'loading'; ui.slow = false; ui.via = ''; ui.savedAll = false; renderResults();
  let pt;
  try {
    if (ui.origin === 'gps') pt = await getGPS();
    else {
      const it = findItem(ui.origin);
      if (!it || !it.place) throw new Error('기준 일정의 장소를 찾을 수 없어요');
      pt = it.place;
    }
  } catch (e) {
    if (seq !== searchSeq) return;
    ui.status = e.message; ui.results = []; renderResults(); return;
  }
  if (seq !== searchSeq) return;
  ui.originPt = { lat: pt.lat, lon: pt.lon };
  const R = ui.radius, cat = ui.cat;
  const key = `${cat}|${R}|${pt.lat.toFixed(4)},${pt.lon.toFixed(4)}`;
  const hit = !fresh && searchCache.get(key);
  let raw, via = '';
  if (hit && Date.now() - hit.at < 600000) ({ raw, via } = hit);
  else {
    const q = `[out:json][timeout:25];(${CATS[cat].q.map((x) => `${x}["name"](around:${R},${pt.lat},${pt.lon});`).join('')});out center tags qt 400;`;
    try {
      const data = await overpass(q, { onSlow: () => { if (seq === searchSeq && !ui.slow) { ui.slow = true; renderResults(); } } });
      raw = (data.elements || []).map((e) => ({ id: e.type + e.id, lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon, tags: e.tags || {} }));
    } catch {
      if (seq !== searchSeq) return;
      if (navigator.onLine === false) { ui.results = []; ui.status = '인터넷에 연결되어 있지 않아요. 연결을 확인한 뒤 다시 시도해 주세요.'; renderResults(); return; }
      ui.slow = true; renderResults();
      raw = await nominatimNearby(pt, R, cat, seq);
      if (seq !== searchSeq) return;
      via = 'nominatim';
      if (!raw.length) {
        ui.results = [];
        ui.status = '장소 정보 서버가 지금 응답하지 않아요. 잠시 후 다시 시도해 주세요.';
        renderResults(); return;
      }
    }
    if (seq !== searchSeq) return;
    searchCache.set(key, { raw, via, at: Date.now() });
  }
  const seen = new Set();
  ui.results = raw.filter((r) => {
    if (r.lat == null || !r.tags.name) return false;
    const k = r.tags.name + '|' + r.lat.toFixed(3) + r.lon.toFixed(3);
    if (seen.has(k)) return false;
    seen.add(k); return true;
  }).map((r) => ({ ...r, dist: distM(pt, r) })).filter((r) => r.dist <= R * 1.05);
  ui.results.forEach((r) => { r.score = score(r); });
  sortResults();
  ui.results = ui.results.slice(0, 60);
  ui.via = via;
  ui.status = ui.results.length ? '' : `${fmtRadius(R)} 안에서 ${CATS[cat].label}을 찾지 못했어요. 반경을 넓혀 보세요.`;
  renderResults();
}

/* ---------- Claude 연동 ---------- */
const FORMAT_GUIDE = `'여행메이트' 앱에 가져올 수 있도록, 일정을 아래 형식의 JSON 코드 블록 하나로 출력해줘.
- date는 YYYY-MM-DD, time은 24시간제 HH:MM
- place는 지도에서 검색되는 정확한 장소명(현지 공식 명칭), address는 가능한 한 구체적인 주소
- lat/lon은 알고 있으면 넣고, 확실하지 않으면 생략
- 식사·카페 일정도 포함하고, memo에는 추천 메뉴·예약·이동 팁을 짧게 적어줘
- 비행기 이동은 flight 객체로: no(편명, 예 KE703), from/to(IATA 공항 코드), arr(도착 현지 시각 HH:MM), arrDate(도착 날짜가 출발일과 다를 때만). 이때 time은 출발 시각이야
- 내가 알려 준 항공편만 flight로 넣고, 편명을 모르면 지어내지 말고 flight 없이 일반 일정으로 적어줘

\`\`\`json
{"tripmate":1,"name":"여행 제목","start":"YYYY-MM-DD","end":"YYYY-MM-DD","items":[{"date":"YYYY-MM-DD","time":"09:05","title":"인천 → 나리타","flight":{"no":"KE703","from":"ICN","to":"NRT","arr":"11:30"}},{"date":"YYYY-MM-DD","time":"13:00","title":"일정 이름","place":"장소명","address":"주소","lat":0,"lon":0,"memo":"메모"}]}
\`\`\``;

function buildPrompt({ dest, start, end, people, style, flights }) {
  const lines = [`${dest ? `${dest} ` : ''}여행 일정을 짜줘.`];
  if (start && end) lines.push(`기간: ${start} ~ ${end}`);
  if (people) lines.push(`인원/동행: ${people}`);
  if (flights) lines.push(`항공편: ${flights} (공항 도착·출국 수속 시간을 고려해 앞뒤 일정을 잡아줘)`);
  if (style) lines.push(`원하는 스타일: ${style}`);
  lines.push('', '먼저 일정을 보기 좋게 설명해 주고, 마지막에 ' + FORMAT_GUIDE);
  return lines.join('\n');
}
const CONVERT_PROMPT = '지금까지 이야기한 여행 일정을 ' + FORMAT_GUIDE;

async function copyText(text, msg) {
  try { await navigator.clipboard.writeText(text); toast(msg || '복사했어요'); return true; }
  catch {
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy'); ta.remove();
    toast(ok ? (msg || '복사했어요') : '복사하지 못했어요', ok ? 'ok' : 'err');
    return ok;
  }
}

/** Claude 답변/링크/백업 텍스트 → 정규화된 여행 목록 */
function parseImport(text) {
  if (!text || !text.trim()) throw new Error('붙여넣은 내용이 없어요');
  let obj = null;
  const candidates = [];
  const fence = /```(?:json)?\s*([\s\S]*?)```/g;
  let m;
  while ((m = fence.exec(text))) candidates.push(m[1]);
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a >= 0 && b > a) candidates.push(text.slice(a, b + 1));
  for (const c of candidates.reverse()) {
    try { obj = JSON.parse(c.trim()); break; } catch { /* next */ }
  }
  if (!obj) throw new Error('일정 JSON을 찾지 못했어요. Claude 답변의 코드 블록을 복사해 주세요');
  const list = Array.isArray(obj) ? obj : Array.isArray(obj.trips) ? obj.trips : [obj];
  const trips = list.map(normalizeTrip).filter(Boolean);
  if (!trips.length) throw new Error('가져올 일정이 없어요');
  return trips;
}
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(parseDate(s));
const num = (v) => (v === '' || v == null || isNaN(+v) ? null : +v);
function normalizeTrip(t) {
  if (!t || typeof t !== 'object') return null;
  const raw = Array.isArray(t.items) ? t.items : Array.isArray(t.schedule) ? t.schedule : [];
  const items = raw.filter((x) => x && typeof x === 'object').map((x) => {
    const p = x.place;
    const placeName = typeof p === 'string' ? p : p && typeof p === 'object' ? p.name : x.location || '';
    const address = String((p && typeof p === 'object' ? p.address : x.address) || '');
    const lat = num(p && typeof p === 'object' ? p.lat : x.lat), lon = num(p && typeof p === 'object' ? p.lon : (x.lon ?? x.lng));
    const time = String(x.time || x.dep || '').trim().replace(/^(\d):/, '0$1:');
    const fl = normFlight(x.flight);
    // 일정 업데이트용: 답변에 남아 있는 지금 일정의 id
    const ref = typeof x.id === 'string' || typeof x.id === 'number' ? String(x.id).slice(0, 40) : '';
    if (fl) {
      // 항공편: 장소는 출발 공항(인천은 터미널) 좌표를 그대로 쓰고 검색하지 않는다
      const pl = flightPlace(fl);
      return {
        date: isDate(x.date) ? x.date : '', time: /^\d{2}:\d{2}$/.test(time) ? time : '',
        title: flightTitle(fl), memo: String(x.memo || x.note || '').slice(0, 1000), done: !!x.done,
        flight: fl, q: pl ? { ...pl, exact: true } : null, ref,
      };
    }
    return {
      date: isDate(x.date) ? x.date : '',
      time: /^\d{2}:\d{2}$/.test(time) ? time : '',
      title: String(x.title || x.name || placeName || '').slice(0, 80),
      memo: String(x.memo || x.note || x.notes || '').slice(0, 1000),
      done: !!x.done, ref,
      q: placeName ? { name: String(placeName).slice(0, 80), address,
        lat: lat != null && Math.abs(lat) <= 90 && lat !== 0 ? lat : null,
        lon: lon != null && Math.abs(lon) <= 180 && lon !== 0 ? lon : null } : null,
    };
  }).filter((x) => x.title);
  const dates = items.map((x) => x.date).filter(Boolean).sort();
  const today = isoDate(new Date());
  let start = isDate(t.start) ? t.start : dates[0] || today;
  let end = isDate(t.end) ? t.end : dates[dates.length - 1] || start;
  if (end < start) [start, end] = [end, start];
  items.forEach((x) => { if (!x.date) x.date = start; });
  return { name: String(t.name || t.title || '새 여행').slice(0, 40), start, end, items, update: typeof t.update === 'string' ? t.update : '' };
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function resolvePlaces(items, onProgress) {
  const todo = items.filter((x) => x.q && !x.q.exact);
  const cache = new Map();
  let i = 0, lastCall = 0;
  const geo = async (q) => {
    if (!q) return null;
    if (cache.has(q)) return cache.get(q);
    const wait = 1100 - (Date.now() - lastCall); // Nominatim: 초당 1회
    if (wait > 0) await sleep(wait);
    lastCall = Date.now();
    let r = null;
    try { const rs = await geocode(q); if (rs[0]) r = { lat: +rs[0].lat, lon: +rs[0].lon, address: rs[0].display_name }; } catch { /* ignore */ }
    cache.set(q, r);
    return r;
  };
  const out = [];
  for (const x of items) {
    const { q, ...rest } = x;
    if (!q) { out.push({ ...rest, place: null }); continue; }
    if (q.exact) { out.push({ ...rest, place: { name: q.name, address: q.address || '', lat: q.lat, lon: q.lon } }); continue; }
    onProgress(++i, todo.length);
    const hint = q.lat != null && q.lon != null ? { lat: q.lat, lon: q.lon } : null;
    let g = await geo(q.address ? `${q.name} ${q.address}` : q.name);
    if (!g && q.address) g = await geo(q.address);
    if (!g && q.address) g = await geo(q.name);
    // 검색 결과가 Claude가 준 좌표와 50km 이상 떨어지면 동명이소로 보고 Claude 좌표 사용
    if (g && hint && distM(g, hint) > 50000) g = null;
    const pt = g || hint;
    if (pt) out.push({ ...rest, place: { name: q.name, address: q.address || g?.address || '', lat: pt.lat, lon: pt.lon } });
    else out.push({ ...rest, place: null, memo: [`📍 ${q.name}${q.address ? ` (${q.address})` : ''}`, rest.memo].filter(Boolean).join('\n'), _missed: true });
  }
  return out;
}

/* 링크 공유: #import=<base64url(JSON)> */
function b64urlEncode(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function b64urlDecode(s) {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}
function tripLink(t) {
  const data = { tripmate: 1, name: t.name, start: t.start, end: t.end,
    items: t.items.map((x) => ({ date: x.date, time: x.time, title: x.title, memo: x.memo || undefined,
      ...(x.flight ? { flight: Object.fromEntries(['no', 'from', 'to', 'arr', 'arrDate', 'term', 'arrTerm', 'seat'].filter((k) => x.flight[k]).map((k) => [k, x.flight[k]])) }
        : x.place ? { place: x.place.name, address: x.place.address || undefined, lat: +x.place.lat.toFixed(6), lon: +x.place.lon.toFixed(6) } : {}) })) };
  return location.origin + location.pathname + '#import=' + b64urlEncode(JSON.stringify(data));
}
async function shareLink(t) {
  const url = tripLink(t);
  if (navigator.share) {
    try { await navigator.share({ title: t.name, text: `✈️ ${t.name} 일정`, url }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  copyText(url, '공유 링크를 복사했어요');
}
function checkImportHash() {
  const h = location.hash;
  if (!h.startsWith('#import=')) return;
  history.replaceState(history.state, '', location.pathname + location.search);
  const v = h.slice(8);
  try {
    let text;
    try { text = decodeURIComponent(v); } catch { text = v; }
    if (!text.trim().startsWith('{') && !text.trim().startsWith('[')) text = b64urlDecode(v);
    previewImport(parseImport(text));
  } catch { toast('링크의 일정 정보를 읽지 못했어요', 'err'); }
}
