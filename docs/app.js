'use strict';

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

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 2600);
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
  catch { toast('저장에 실패했어요 (저장 공간 부족)'); }
}
function trip() { return state.trips.find((t) => t.id === state.cur) || state.trips[0] || null; }
function findItem(id) { const t = trip(); return t ? t.items.find((i) => i.id === id) : null; }
function dayIndex(t, date) { return tripDays(t).indexOf(date); }
function sortItems(a, b) { return (a.date + (a.time || '99:99')).localeCompare(b.date + (b.time || '99:99')); }

const ui = {
  tab: 'plan', day: null,
  origin: 'gps', cat: null, radius: 1000, sort: 'rec',
  results: [], originPt: null, gps: null, status: '', focus: null,
};

/* ---------- categories ---------- */
const CATS = {
  food: { label: '음식점', icon: '🍽', q: ['nwr["amenity"~"^(restaurant|fast_food|food_court)$"]'] },
  cafe: { label: '카페', icon: '☕', q: ['nwr["amenity"="cafe"]'] },
  dessert: { label: '디저트·빵', icon: '🍰', q: ['nwr["shop"~"^(bakery|pastry|confectionery|chocolate)$"]', 'nwr["amenity"="ice_cream"]'] },
  bar: { label: '술집', icon: '🍺', q: ['nwr["amenity"~"^(bar|pub|biergarten)$"]'] },
  shop: { label: '쇼핑', icon: '🛍', q: ['nwr["shop"~"^(mall|department_store|clothes|shoes|cosmetics|beauty|jewelry|bag|boutique|books|toys|electronics|outdoor|sports)$"]'] },
  gift: { label: '기념품·특산품', icon: '🎁', q: ['nwr["shop"~"^(gift|souvenir|art|craft|tea|wine|alcohol|deli|farm)$"]'] },
  market: { label: '마트·시장', icon: '🏪', q: ['nwr["shop"~"^(supermarket|convenience)$"]', 'nwr["amenity"="marketplace"]'] },
  sight: { label: '관광지', icon: '🏛', q: ['nwr["tourism"~"^(attraction|museum|gallery|viewpoint|zoo|aquarium|theme_park)$"]', 'nwr["historic"~"^(monument|castle|palace|memorial|ruins|archaeological_site)$"]'] },
};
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
const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://overpass.private.coffee/api/interpreter'];
async function overpass(query) {
  let lastErr;
  for (const ep of OVERPASS) {
    try {
      return await fetchJSON(ep, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: 'data=' + encodeURIComponent(query),
      }, 30000);
    } catch (e) { lastErr = e; }
  }
  throw lastErr;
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
function getGPS() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('이 브라우저는 위치 기능을 지원하지 않아요'));
    navigator.geolocation.getCurrentPosition(
      (p) => { ui.gps = { lat: p.coords.latitude, lon: p.coords.longitude }; resolve(ui.gps); },
      (e) => reject(new Error(e.code === 1 ? '위치 권한이 거부되었어요. 브라우저 설정에서 위치 접근을 허용해 주세요.' : '현재 위치를 가져오지 못했어요')),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  });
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
function openNav(p, name) {
  const opts = navOptions(p, name);
  openSheet(`<h2>🧭 ${esc(name || '길찾기')}</h2>
    <div class="menu-list">${opts.map((o) => `<a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.label)}</a>`).join('')}</div>
    <div class="sheet-actions"><button class="ghost" data-close>닫기</button></div>`);
}
function reviewUrl(r) {
  const t = r.tags;
  const q = [t.name, t['addr:city'] || t['addr:district'] || ''].filter(Boolean).join(' ');
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
}

/* ---------- sheet ---------- */
function openSheet(html, onMount) {
  const ov = $('#sheet');
  $('#sheet-body').innerHTML = html;
  ov.hidden = false;
  requestAnimationFrame(() => ov.classList.add('open'));
  if (onMount) onMount($('#sheet-body'));
}
function closeSheet() {
  const ov = $('#sheet');
  ov.classList.remove('open');
  setTimeout(() => { ov.hidden = true; $('#sheet-body').innerHTML = ''; }, 200);
}
$('#sheet').addEventListener('click', (e) => {
  if (e.target.id === 'sheet' || e.target.closest('[data-close]')) closeSheet();
});

/* ---------- header / trips ---------- */
function renderHeader() {
  const t = trip();
  $('#trip-name').textContent = t ? t.name : '여행메이트';
  $('#trip-dates').textContent = t ? `${fmtDate(t.start)} ~ ${fmtDate(t.end)} · ${tripDays(t).length}일` : '여행 일정 & 주변 추천';
}

function tripSwitcher() {
  const cur = trip();
  openSheet(`<h2>내 여행</h2>
    <div class="menu-list">
      ${state.trips.map((t) => `<button data-trip="${t.id}" class="${cur && t.id === cur.id ? 'cur' : ''}">✈️ ${esc(t.name)}<small>${fmtDate(t.start)} ~ ${fmtDate(t.end)}</small></button>`).join('')}
      <button id="sw-new">＋ 새 여행 만들기</button>
    </div>`, (body) => {
    body.querySelectorAll('[data-trip]').forEach((b) => b.addEventListener('click', () => {
      state.cur = b.dataset.trip; ui.day = null; ui.origin = 'gps'; ui.results = []; save(); closeSheet(); renderAll();
    }));
    $('#sw-new').onclick = () => editTrip(null);
  });
}

function editTrip(t) {
  const isNew = !t;
  const today = isoDate(new Date());
  const d = t || { name: '', start: today, end: addDays(today, 2) };
  openSheet(`<h2>${isNew ? '새 여행' : '여행 수정'}</h2>
    <label>여행 이름<input id="f-name" value="${esc(d.name)}" placeholder="예: 도쿄 3박 4일" maxlength="40"></label>
    <div class="row2">
      <label>시작일<input type="date" id="f-start" value="${d.start}"></label>
      <label>종료일<input type="date" id="f-end" value="${d.end}"></label>
    </div>
    <div class="sheet-actions">
      ${isNew ? '' : '<button class="danger" id="f-del">여행 삭제</button>'}
      <button class="ghost" data-close>취소</button>
      <button class="primary" id="f-save">저장</button>
    </div>`, () => {
    $('#f-save').onclick = () => {
      const name = $('#f-name').value.trim();
      let start = $('#f-start').value, end = $('#f-end').value;
      if (!name) return toast('여행 이름을 입력해 주세요');
      if (!start || !end) return toast('날짜를 선택해 주세요');
      if (end < start) [start, end] = [end, start];
      if (isNew) {
        const nt = { id: uid(), name, start, end, items: [] };
        state.trips.push(nt); state.cur = nt.id;
      } else Object.assign(t, { name, start, end });
      ui.day = null; save(); closeSheet(); renderAll();
    };
    if (!isNew) $('#f-del').onclick = () => {
      if (!confirm(`'${t.name}' 여행과 모든 일정을 삭제할까요?`)) return;
      state.trips = state.trips.filter((x) => x.id !== t.id);
      state.cur = state.trips[0]?.id || null; ui.day = null; ui.results = [];
      save(); closeSheet(); renderAll();
    };
  });
}

function mainMenu() {
  const t = trip();
  openSheet(`<h2>메뉴</h2>
    <div class="menu-list">
      <button id="m-claude">🤖 Claude로 일정 만들기</button>
      <button id="m-paste">📥 Claude 일정 붙여넣기</button>
      ${t ? '<button id="m-edit">✏️ 여행 이름·날짜 수정</button><button id="m-link">🔗 링크로 공유 (상대방 앱에 바로 추가)</button><button id="m-share">📤 일정 텍스트로 공유</button>' : ''}
      <button id="m-new">✈️ 새 여행 만들기</button>
      <button id="m-export">💾 백업 파일 저장</button>
      <button id="m-import">📂 백업 파일 불러오기</button>
      <button id="m-about">ℹ️ 사용 방법 · 홈 화면에 추가</button>
    </div>`, () => {
    if (t) {
      $('#m-edit').onclick = () => editTrip(t);
      $('#m-share').onclick = () => { closeSheet(); shareTrip(t); };
      $('#m-link').onclick = () => { closeSheet(); shareLink(t); };
    }
    $('#m-claude').onclick = claudeSheet;
    $('#m-paste').onclick = pasteSheet;
    $('#m-new').onclick = () => editTrip(null);
    $('#m-export').onclick = () => { exportData(); closeSheet(); };
    $('#m-import').onclick = () => { closeSheet(); $('#import-file').click(); };
    $('#m-about').onclick = about;
  });
}

function tripText(t) {
  const days = tripDays(t);
  let s = `✈️ ${t.name} (${fmtDate(t.start)} ~ ${fmtDate(t.end)})\n`;
  days.forEach((d, i) => {
    const items = t.items.filter((x) => x.date === d).sort(sortItems);
    s += `\n[Day ${i + 1} · ${fmtDate(d)}]\n`;
    if (!items.length) s += '- (일정 없음)\n';
    items.forEach((x) => {
      s += `${x.time || '--:--'} ${x.title}${x.place ? ` — ${x.place.name}` : ''}\n`;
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
  try { await navigator.clipboard.writeText(text); toast('일정이 클립보드에 복사되었어요'); }
  catch { toast('공유를 지원하지 않는 브라우저예요'); }
}
function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `tripmate-backup-${isoDate(new Date())}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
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
    save(); renderAll();
    toast(`여행 ${valid.length}개를 불러왔어요${added ? ` (새 여행 ${added}개)` : ''}`);
  } catch { toast('올바른 백업 파일이 아니에요'); }
});

function about() {
  openSheet(`<h2>사용 방법</h2>
    <div style="font-size:15px">
      <p>🗓 <b>일정</b>: 여행을 만들고 날짜별로 일정과 장소를 추가하세요. 장소를 지정하면 지도와 길찾기, 주변 추천에 사용돼요.</p>
      <p>🍽 <b>주변 추천</b>: 현재 위치나 일정 장소를 기준으로 음식점·카페·쇼핑·기념품 가게 등을 찾아드려요. 일정 시간대에 맞는 카테고리를 자동으로 골라 줘요.</p>
      <p>🤖 <b>Claude 연동</b>: 메뉴 ⋯ → <b>Claude로 일정 만들기</b>로 Claude에게 일정을 부탁하고, 답변 끝의 코드 블록을 복사해 <b>Claude 일정 붙여넣기</b>로 가져오세요. 장소 위치는 자동으로 찾아 지도에 표시돼요.</p>
      <p>🗺 <b>지도</b>: 선택한 날의 동선과 추천 결과를 지도에서 확인하세요.</p>
      <p>📱 <b>앱처럼 쓰기</b><br>
        · iPhone/iPad (Safari): 공유 버튼 <b>⎋</b> → <b>홈 화면에 추가</b><br>
        · Android (Chrome): 메뉴 <b>⋮</b> → <b>앱 설치</b> 또는 <b>홈 화면에 추가</b></p>
      <p>🔒 일정은 이 기기의 브라우저에만 저장돼요. 다른 기기로 옮기려면 <b>백업 파일 저장/불러오기</b>를 이용하세요.</p>
      <p style="color:var(--muted);font-size:13px">장소 정보: © OpenStreetMap contributors (Overpass API, Nominatim). 영업시간 등은 실제와 다를 수 있어요.</p>
    </div>
    <div class="sheet-actions"><button class="primary" data-close>확인</button></div>`);
}

/* ---------- plan tab ---------- */
function renderPlan() {
  const t = trip();
  const el = $('#plan');
  $('#add-item').hidden = !t;
  if (!t) {
    el.innerHTML = `<div class="empty"><div class="big">✈️</div><h2>여행을 시작해 볼까요?</h2>
      <p>여행 일정을 만들고, 일정 장소나 현재 위치 주변의 음식점·카페·쇼핑 장소를 추천받으세요.</p>
      <div style="display:grid;gap:8px;max-width:280px;margin:0 auto">
        <button class="primary" id="new-trip">새 여행 만들기</button>
        <button class="ghost" id="new-claude">🤖 Claude로 일정 만들기</button>
        <button class="ghost" id="new-paste">📥 Claude 일정 붙여넣기</button>
      </div></div>`;
    $('#new-trip').onclick = () => editTrip(null);
    $('#new-claude').onclick = claudeSheet;
    $('#new-paste').onclick = pasteSheet;
    return;
  }
  const days = tripDays(t);
  const orphans = t.items.filter((x) => !days.includes(x.date));
  const keys = orphans.length ? [...days, 'other'] : days;
  if (!keys.includes(ui.day)) {
    const today = isoDate(new Date());
    ui.day = days.includes(today) ? today : days[0];
  }
  const daybar = keys.map((d, i) => {
    const cnt = d === 'other' ? orphans.length : t.items.filter((x) => x.date === d).length;
    const label = d === 'other' ? '<b>기간 외</b>미정' : `<b>Day ${i + 1}</b>${fmtDate(d)}`;
    return `<button data-day="${d}" class="${d === ui.day ? 'active' : ''}">${label}${cnt ? ` <span class="cnt">·${cnt}</span>` : ''}</button>`;
  }).join('');

  const items = (ui.day === 'other' ? orphans : t.items.filter((x) => x.date === ui.day)).sort(sortItems);
  let list = '';
  let prev = null;
  items.forEach((x) => {
    if (prev && prev.place && x.place) {
      const m = distM(prev.place, x.place);
      list += `<div class="gap">${m < 30 ? '↓ 같은 장소' : `↓ ${fmtDist(m)}${m < 3000 ? ` · 도보 약 ${walkMin(m)}분` : ''}`}</div>`;
    }
    list += `<article class="card item ${x.done ? 'done' : ''}">
      <div class="time">${esc(x.time || '—')}</div>
      <div class="body">
        <h3>${esc(x.title)}</h3>
        ${x.place ? `<p class="place">📍 ${esc(x.place.name)}</p>` : ''}
        ${x.memo ? `<p class="memo">${esc(x.memo)}</p>` : ''}
        <div class="actions">
          ${x.place ? `<button class="hl" data-act="near" data-id="${x.id}">🍽 주변 추천</button><button data-act="nav" data-id="${x.id}">🧭 길찾기</button><button data-act="map" data-id="${x.id}">🗺 지도</button>` : ''}
          <button data-act="done" data-id="${x.id}">${x.done ? '↩︎ 되돌리기' : '✓ 완료'}</button>
          <button data-act="edit" data-id="${x.id}">수정</button>
        </div>
      </div>
    </article>`;
    if (x.place) prev = x;
  });
  if (!items.length) list = `<div class="day-empty">아직 일정이 없어요.<br>아래 <b>＋ 일정 추가</b>를 눌러 보세요.</div>`;
  el.innerHTML = `<div class="daybar">${daybar}</div><div class="plan-list" style="display:grid;gap:8px">${list}</div>`;
  const active = el.querySelector('.daybar .active');
  if (active) active.scrollIntoView({ inline: 'center', block: 'nearest' });
}

$('#plan').addEventListener('click', (e) => {
  const day = e.target.closest('[data-day]');
  if (day) { ui.day = day.dataset.day; renderPlan(); return; }
  const b = e.target.closest('[data-act]');
  if (!b) return;
  const it = findItem(b.dataset.id);
  if (!it) return;
  switch (b.dataset.act) {
    case 'edit': editItem(it); break;
    case 'nav': openNav(it.place, it.place.name); break;
    case 'done': it.done = !it.done; save(); renderPlan(); break;
    case 'map': ui.focus = { lat: it.place.lat, lon: it.place.lon }; switchTab('map'); break;
    case 'near': {
      ui.origin = it.id;
      const h = it.time ? (parseInt(it.time, 10) + 1) % 24 : new Date().getHours();
      ui.cat = suggestCat(h);
      switchTab('near');
      runSearch();
      break;
    }
  }
});
$('#add-item').addEventListener('click', () => editItem(null));

function editItem(item, preset = {}) {
  const t = trip();
  if (!t) return;
  const isNew = !item;
  const days = tripDays(t);
  const d = item ? { ...item } : {
    date: days.includes(ui.day) ? ui.day : days[0], time: '', title: '', place: null, memo: '', ...preset,
  };
  let place = d.place ? { ...d.place } : null;
  const dateOpts = days.map((x, i) => `<option value="${x}" ${x === d.date ? 'selected' : ''}>Day ${i + 1} · ${fmtDate(x)}</option>`).join('')
    + (days.includes(d.date) ? '' : `<option value="${esc(d.date)}" selected>기간 외 (${esc(d.date)})</option>`);

  openSheet(`<h2>${isNew ? '일정 추가' : '일정 수정'}</h2>
    <div class="row2">
      <label>날짜<select id="i-date">${dateOpts}</select></label>
      <label>시간<input type="time" id="i-time" value="${esc(d.time)}"></label>
    </div>
    <label>일정 이름<input id="i-title" value="${esc(d.title)}" placeholder="예: 경복궁 관람, 점심" maxlength="60"></label>
    <label>장소</label>
    <div class="search-row">
      <input id="i-q" placeholder="장소·주소 검색 (예: 시부야역)" enterkeyhint="search">
      <button id="i-search">검색</button>
      <button id="i-here" aria-label="현재 위치">📍</button>
    </div>
    <div id="i-results" class="mini-results"></div>
    <div id="i-place"></div>
    <label>메모<textarea id="i-memo" rows="3" placeholder="예약번호, 준비물 등">${esc(d.memo)}</textarea></label>
    <div class="sheet-actions">
      ${isNew ? '' : '<button class="danger" id="i-del">삭제</button>'}
      <button class="ghost" data-close>취소</button>
      <button class="primary" id="i-save">저장</button>
    </div>`, () => {
    const renderPick = () => {
      $('#i-place').innerHTML = place ? `<div class="place-pick"><span>📍</span><div><b>${esc(place.name)}</b><small>${esc(place.address || `${place.lat.toFixed(5)}, ${place.lon.toFixed(5)}`)}</small></div><button id="i-clear" aria-label="장소 지우기">✕</button></div>` : '';
      if (place) $('#i-clear').onclick = () => { place = null; renderPick(); };
    };
    renderPick();
    const pick = (p) => {
      place = p;
      $('#i-results').innerHTML = '';
      if (!$('#i-title').value.trim()) $('#i-title').value = p.name;
      renderPick();
    };
    const doSearch = async () => {
      const q = $('#i-q').value.trim();
      if (!q) return;
      const box = $('#i-results');
      box.innerHTML = '<div class="status" style="padding:10px"><div class="spinner"></div>검색 중…</div>';
      try {
        const rs = await geocode(q);
        if (!rs.length) { box.innerHTML = '<div class="status" style="padding:10px">검색 결과가 없어요. 다른 이름이나 주소로 검색해 보세요.</div>'; return; }
        box.innerHTML = rs.map((r, i) => `<button data-i="${i}"><b>${esc(r.name || r.display_name.split(',')[0])}</b><small>${esc(r.display_name)}</small></button>`).join('');
        box.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
          const r = rs[+b.dataset.i];
          pick({ name: r.name || r.display_name.split(',')[0], address: r.display_name, lat: +r.lat, lon: +r.lon });
        }));
      } catch { box.innerHTML = '<div class="status" style="padding:10px">검색에 실패했어요. 잠시 후 다시 시도해 주세요.</div>'; }
    };
    $('#i-search').onclick = doSearch;
    $('#i-q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doSearch(); } });
    $('#i-here').onclick = async () => {
      try {
        toast('현재 위치 확인 중…');
        const g = await getGPS();
        const r = await reverseGeocode(g.lat, g.lon);
        pick({ ...r, lat: g.lat, lon: g.lon });
      } catch (e) { toast(e.message); }
    };
    $('#i-save').onclick = () => {
      const title = $('#i-title').value.trim() || place?.name || '';
      if (!title) return toast('일정 이름을 입력해 주세요');
      const data = { date: $('#i-date').value, time: $('#i-time').value, title, place, memo: $('#i-memo').value.trim() };
      if (isNew) t.items.push({ id: uid(), done: false, ...data });
      else Object.assign(item, data);
      ui.day = data.date;
      save(); closeSheet(); renderPlan(); renderOrigin();
      toast(isNew ? '일정을 추가했어요' : '일정을 수정했어요');
    };
    if (!isNew) $('#i-del').onclick = () => {
      if (!confirm('이 일정을 삭제할까요?')) return;
      t.items = t.items.filter((x) => x.id !== item.id);
      if (ui.origin === item.id) ui.origin = 'gps';
      save(); closeSheet(); renderPlan(); renderOrigin();
    };
  });
}

/* ---------- nearby tab ---------- */
function renderOrigin() {
  const t = trip();
  const sel = $('#origin');
  const items = t ? t.items.filter((x) => x.place).sort(sortItems) : [];
  if (ui.origin !== 'gps' && !items.some((x) => x.id === ui.origin)) ui.origin = 'gps';
  sel.innerHTML = '<option value="gps">📡 현재 위치</option>' + items.map((x) => {
    const di = dayIndex(t, x.date);
    return `<option value="${x.id}">${di >= 0 ? `D${di + 1}` : '기간 외'} ${esc(x.time || '')} · ${esc(x.title)}</option>`;
  }).join('');
  sel.value = ui.origin;
}
function renderCats() {
  if (!ui.cat) ui.cat = suggestCat(new Date().getHours());
  $('#cats').innerHTML = Object.entries(CATS).map(([k, c]) => `<button data-cat="${k}" class="${k === ui.cat ? 'active' : ''}">${c.icon} ${c.label}</button>`).join('');
}
function renderHint() {
  const c = CATS[ui.cat];
  let h;
  if (ui.origin === 'gps') {
    const hr = new Date().getHours();
    h = `지금 <b>${hr}시</b> 기준, 내 주변 <b>${c.icon} ${c.label}</b>을(를) 찾아요.`;
  } else {
    const it = findItem(ui.origin);
    h = it ? `<b>${esc(it.time || '')} ${esc(it.title)}</b> 일정 장소 주변 <b>${c.icon} ${c.label}</b>을(를) 찾아요.` : '';
  }
  $('#hint').innerHTML = h;
}

$('#cats').addEventListener('click', (e) => {
  const b = e.target.closest('[data-cat]');
  if (!b) return;
  ui.cat = b.dataset.cat; renderCats(); renderHint(); runSearch();
});
$('#origin').addEventListener('change', (e) => {
  ui.origin = e.target.value;
  if (ui.origin !== 'gps') {
    const it = findItem(ui.origin);
    if (it && it.time) ui.cat = suggestCat((parseInt(it.time, 10) + 1) % 24);
    renderCats();
  }
  renderHint();
});
$('#radius').addEventListener('change', (e) => { ui.radius = +e.target.value; });
$('#sort').addEventListener('change', (e) => { ui.sort = e.target.value; sortResults(); renderResults(); });
$('#search').addEventListener('click', runSearch);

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

let searchSeq = 0;
async function runSearch() {
  const seq = ++searchSeq;
  renderHint();
  ui.status = 'loading'; renderResults();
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
  ui.originPt = { lat: pt.lat, lon: pt.lon };
  const R = ui.radius;
  const q = `[out:json][timeout:25];(${CATS[ui.cat].q.map((x) => `${x}["name"](around:${R},${pt.lat},${pt.lon});`).join('')});out center tags 400;`;
  try {
    const data = await overpass(q);
    if (seq !== searchSeq) return;
    const seen = new Set();
    ui.results = (data.elements || []).map((e) => ({
      id: e.type + e.id,
      lat: e.lat ?? e.center?.lat,
      lon: e.lon ?? e.center?.lon,
      tags: e.tags || {},
    })).filter((r) => {
      if (r.lat == null || !r.tags.name) return false;
      const k = r.tags.name + '|' + r.lat.toFixed(3) + r.lon.toFixed(3);
      if (seen.has(k)) return false;
      seen.add(k); return true;
    });
    ui.results.forEach((r) => { r.dist = distM(pt, r); r.score = score(r); });
    sortResults();
    ui.results = ui.results.slice(0, 60);
    ui.status = ui.results.length ? '' : '주변에서 결과를 찾지 못했어요. 반경을 넓혀 보세요.';
  } catch {
    if (seq !== searchSeq) return;
    ui.results = [];
    ui.status = '장소 정보를 불러오지 못했어요. 네트워크를 확인하거나 잠시 후 다시 시도해 주세요.';
  }
  renderResults();
}

function renderResults() {
  const el = $('#results');
  if (ui.status === 'loading') { el.innerHTML = '<div class="status"><div class="spinner"></div>주변 장소를 찾는 중…</div>'; return; }
  if (ui.status) { el.innerHTML = `<div class="status">${esc(ui.status)}</div>`; return; }
  if (!ui.results.length) {
    el.innerHTML = '<div class="status">카테고리를 고르고 <b>찾기</b>를 눌러 보세요.<br>일정 카드의 <b>🍽 주변 추천</b>을 누르면 그 장소 기준으로 찾아줘요.</div>';
    return;
  }
  el.innerHTML = `<div class="hint" style="margin:0 4px">${ui.results.length}곳 · ${ui.sort === 'rec' ? '추천순 (정보가 풍부하고 가까운 곳 우선)' : '거리순'}</div>` + ui.results.map((r) => {
    const t = r.tags;
    const name = t['name:ko'] || t.name;
    const orig = name !== t.name ? t.name : '';
    const cuisine = cuisineOf(t);
    const badges = [
      t.wikidata || t.wikipedia ? '<span class="badge star">⭐ 유명</span>' : '',
      t.brand ? '<span class="badge">체인</span>' : '',
      t['diet:vegetarian'] === 'yes' || t['diet:vegan'] === 'yes' ? '<span class="badge">🥗 채식</span>' : '',
      t.outdoor_seating === 'yes' ? '<span class="badge">야외석</span>' : '',
    ].join('');
    const web = t.website || t['contact:website'];
    const phone = t.phone || t['contact:phone'];
    return `<article class="card res">
      <div class="head">
        <div><h3>${esc(name)}</h3>${orig ? `<div class="orig">${esc(orig)}</div>` : ''}</div>
        <div class="d">${fmtDist(r.dist)}<small>도보 ${walkMin(r.dist)}분</small></div>
      </div>
      <p class="meta">${badges}${esc(typeOf(t))}${cuisine ? ` · ${esc(cuisine)}` : ''}</p>
      ${t.opening_hours ? `<p class="meta">🕘 ${esc(t.opening_hours)}</p>` : ''}
      <div class="actions">
        <button class="hl" data-r="nav" data-id="${r.id}">🧭 길찾기</button>
        <button data-r="map" data-id="${r.id}">🗺 지도</button>
        <a href="${esc(reviewUrl(r))}" target="_blank" rel="noopener">⭐ 리뷰 보기</a>
        ${trip() ? `<button data-r="add" data-id="${r.id}">＋ 일정에 추가</button>` : ''}
        ${phone ? `<a href="tel:${esc(String(phone).split(';')[0].replace(/[^+\d]/g, ''))}">📞 전화</a>` : ''}
        ${web && /^https?:\/\//i.test(web) ? `<a href="${esc(web)}" target="_blank" rel="noopener">🔗 웹사이트</a>` : ''}
      </div>
    </article>`;
  }).join('');
}
$('#results').addEventListener('click', (e) => {
  const b = e.target.closest('[data-r]');
  if (!b) return;
  const r = ui.results.find((x) => x.id === b.dataset.id);
  if (!r) return;
  const name = r.tags['name:ko'] || r.tags.name;
  if (b.dataset.r === 'nav') openNav(r, name);
  else if (b.dataset.r === 'map') { ui.focus = { lat: r.lat, lon: r.lon, id: r.id }; switchTab('map'); }
  else if (b.dataset.r === 'add') {
    const base = ui.origin !== 'gps' ? findItem(ui.origin) : null;
    let time = '';
    if (base && base.time) { const h = (parseInt(base.time, 10) + 1) % 24; time = `${pad(h)}:${base.time.slice(3, 5)}`; }
    const addr = [r.tags['addr:city'], r.tags['addr:street'], r.tags['addr:housenumber']].filter(Boolean).join(' ');
    const preset = { time, title: name, place: { name, address: addr, lat: r.lat, lon: r.lon } };
    if (base) preset.date = base.date;
    editItem(null, preset);
  }
});

/* ---------- map tab ---------- */
let map, layers;
function ensureMap() {
  if (map) return;
  map = L.map('map').setView([37.5665, 126.978], 12);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  layers = { plan: L.layerGroup().addTo(map), res: L.layerGroup().addTo(map), me: L.layerGroup().addTo(map) };
}
const icon = (html, cls, size = 28) => L.divIcon({ html: `<div class="mk ${cls}">${html}</div>`, className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2] });
function popupHtml(p, name, sub) {
  const o = navOptions(p, name)[0];
  return `<b>${esc(name)}</b>${sub ? `<br><span style="color:#64748b">${esc(sub)}</span>` : ''}<br><a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.label)} →</a>`;
}
function renderMap() {
  ensureMap();
  setTimeout(() => map.invalidateSize(), 60);
  Object.values(layers).forEach((l) => l.clearLayers());
  const t = trip();
  const bounds = [];
  const markers = {};
  let dayLabel = '';
  if (t && ui.day) {
    const items = t.items.filter((x) => x.date === ui.day && x.place).sort(sortItems);
    const di = dayIndex(t, ui.day);
    dayLabel = di >= 0 ? `Day ${di + 1} · ${fmtDate(ui.day)} 동선` : '기간 외 일정';
    const line = [];
    items.forEach((x, i) => {
      const ll = [x.place.lat, x.place.lon];
      line.push(ll); bounds.push(ll);
      L.marker(ll, { icon: icon(i + 1, '') }).bindPopup(popupHtml(x.place, x.title, `${x.time || ''} ${x.place.name}`)).addTo(layers.plan);
    });
    if (line.length > 1) L.polyline(line, { color: '#0f766e', weight: 4, opacity: 0.7, dashArray: '6 8' }).addTo(layers.plan);
  }
  ui.results.forEach((r) => {
    const name = r.tags['name:ko'] || r.tags.name;
    const m = L.marker([r.lat, r.lon], { icon: icon(CATS[ui.cat].icon, 'res') })
      .bindPopup(popupHtml(r, name, [typeOf(r.tags), cuisineOf(r.tags), fmtDist(r.dist)].filter(Boolean).join(' · ')))
      .addTo(layers.res);
    markers[r.id] = m;
    bounds.push([r.lat, r.lon]);
  });
  if (ui.gps) L.marker([ui.gps.lat, ui.gps.lon], { icon: icon('', 'me', 18) }).bindPopup('현재 위치').addTo(layers.me);
  $('#map-day').textContent = dayLabel || '지도';
  $('#map-day').hidden = !dayLabel;

  if (ui.focus) {
    map.setView([ui.focus.lat, ui.focus.lon], 17);
    if (ui.focus.id && markers[ui.focus.id]) setTimeout(() => markers[ui.focus.id].openPopup(), 120);
    ui.focus = null;
  } else if (bounds.length === 1) map.setView(bounds[0], 16);
  else if (bounds.length > 1) map.fitBounds(bounds, { padding: [40, 40], maxZoom: 17 });
  else if (ui.gps) map.setView([ui.gps.lat, ui.gps.lon], 15);
}
$('#map-me').addEventListener('click', async () => {
  try {
    const g = await getGPS();
    ensureMap();
    layers.me.clearLayers();
    L.marker([g.lat, g.lon], { icon: icon('', 'me', 18) }).bindPopup('현재 위치').addTo(layers.me);
    map.setView([g.lat, g.lon], 16);
  } catch (e) { toast(e.message); }
});

/* ---------- tabs ---------- */
function switchTab(tab) {
  ui.tab = tab;
  document.querySelectorAll('.tab').forEach((s) => s.classList.toggle('active', s.id === 'tab-' + tab));
  document.querySelectorAll('.tabbar button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
  if (tab === 'plan') renderPlan();
  if (tab === 'near') { renderOrigin(); renderCats(); renderHint(); renderResults(); }
  if (tab === 'map') renderMap();
  window.scrollTo(0, 0);
}
document.querySelector('.tabbar').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]');
  if (b) switchTab(b.dataset.tab);
});
$('#trip-btn').addEventListener('click', () => (state.trips.length ? tripSwitcher() : editTrip(null)));
$('#menu-btn').addEventListener('click', mainMenu);

function renderAll() {
  renderHeader();
  switchTab(ui.tab);
}

/* ---------- Claude 연동: 프롬프트 → 붙여넣기 / 링크 가져오기 ---------- */
const FORMAT_GUIDE = `'여행메이트' 앱에 가져올 수 있도록, 일정을 아래 형식의 JSON 코드 블록 하나로 출력해줘.
- date는 YYYY-MM-DD, time은 24시간제 HH:MM
- place는 지도에서 검색되는 정확한 장소명(현지 공식 명칭), address는 가능한 한 구체적인 주소
- lat/lon은 알고 있으면 넣고, 확실하지 않으면 생략
- 식사·카페 일정도 포함하고, memo에는 추천 메뉴·예약·이동 팁을 짧게 적어줘

\`\`\`json
{"tripmate":1,"name":"여행 제목","start":"YYYY-MM-DD","end":"YYYY-MM-DD","items":[{"date":"YYYY-MM-DD","time":"09:00","title":"일정 이름","place":"장소명","address":"주소","lat":0,"lon":0,"memo":"메모"}]}
\`\`\``;

function buildPrompt({ dest, start, end, people, style }) {
  const lines = [`${dest ? `${dest} ` : ''}여행 일정을 짜줘.`];
  if (start && end) lines.push(`기간: ${start} ~ ${end}`);
  if (people) lines.push(`인원/동행: ${people}`);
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
    toast(ok ? (msg || '복사했어요') : '복사에 실패했어요');
    return ok;
  }
}

function claudeSheet() {
  const today = isoDate(new Date());
  openSheet(`<h2>🤖 Claude로 일정 만들기</h2>
    <p class="hint" style="margin-top:0">조건을 적고 <b>Claude에서 열기</b>를 누르세요. Claude가 일정을 짜 주면 마지막 코드 블록을 복사해 <b>붙여넣기</b>로 가져오면 돼요.</p>
    <label>여행지<input id="c-dest" placeholder="예: 오사카, 제주도" maxlength="40"></label>
    <div class="row2">
      <label>시작일<input type="date" id="c-start" value="${today}"></label>
      <label>종료일<input type="date" id="c-end" value="${addDays(today, 2)}"></label>
    </div>
    <label>인원·동행<input id="c-people" placeholder="예: 부모님과 3명, 아이 1명" maxlength="60"></label>
    <label>원하는 스타일<textarea id="c-style" rows="2" placeholder="예: 맛집 위주, 많이 걷지 않게, 쇼핑 시간 포함"></textarea></label>
    <div class="menu-list" style="margin-top:14px">
      <button id="c-open" class="primary" style="justify-content:center">Claude에서 열기 ↗</button>
      <button id="c-copy">📋 프롬프트만 복사 (Claude 앱에 직접 붙여넣기)</button>
      <button id="c-convert">🔁 Claude와 이미 짠 일정이 있어요 → 변환 요청 복사</button>
      <button id="c-paste">📥 Claude 답변 붙여넣어 가져오기</button>
    </div>
    <div class="sheet-actions"><button class="ghost" data-close>닫기</button></div>`, () => {
    const prompt = () => buildPrompt({
      dest: $('#c-dest').value.trim(), start: $('#c-start').value, end: $('#c-end').value,
      people: $('#c-people').value.trim(), style: $('#c-style').value.trim(),
    });
    $('#c-open').onclick = async () => {
      const p = prompt();
      await copyText(p, '프롬프트도 복사해 두었어요');
      window.open('https://claude.ai/new?q=' + encodeURIComponent(p), '_blank', 'noopener');
    };
    $('#c-copy').onclick = () => copyText(prompt(), '프롬프트를 복사했어요. Claude에 붙여넣으세요');
    $('#c-convert').onclick = () => copyText(CONVERT_PROMPT, '복사했어요. 일정을 짠 Claude 대화에 붙여넣으세요');
    $('#c-paste').onclick = pasteSheet;
  });
}

function pasteSheet() {
  openSheet(`<h2>📥 Claude 일정 가져오기</h2>
    <p class="hint" style="margin-top:0">Claude 답변의 JSON 코드 블록(또는 답변 전체)을 복사해서 붙여넣으세요.</p>
    <button id="p-clip" class="ghost" style="width:100%;margin-bottom:8px">📋 클립보드에서 붙여넣기</button>
    <textarea id="p-text" rows="8" placeholder='{"tripmate":1,"name":"...","items":[...]}'></textarea>
    <div class="sheet-actions">
      <button class="ghost" data-close>취소</button>
      <button class="primary" id="p-go">가져오기</button>
    </div>`, () => {
    $('#p-clip').onclick = async () => {
      try { $('#p-text').value = await navigator.clipboard.readText(); }
      catch { toast('입력란을 길게 눌러 붙여넣어 주세요'); $('#p-text').focus(); }
    };
    $('#p-go').onclick = () => {
      try { previewImport(parseImport($('#p-text').value)); }
      catch (e) { toast(e.message); }
    };
  });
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
    const time = String(x.time || '').trim().replace(/^(\d):/, '0$1:');
    return {
      date: isDate(x.date) ? x.date : '',
      time: /^\d{2}:\d{2}$/.test(time) ? time : '',
      title: String(x.title || x.name || placeName || '').slice(0, 80),
      memo: String(x.memo || x.note || x.notes || '').slice(0, 1000),
      done: !!x.done,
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
  return { name: String(t.name || t.title || '새 여행').slice(0, 40), start, end, items };
}

function previewImport(trips) {
  const total = trips.reduce((n, t) => n + t.items.length, 0);
  const places = trips.reduce((n, t) => n + t.items.filter((x) => x.q).length, 0);
  openSheet(`<h2>이 일정을 가져올까요?</h2>
    <div class="menu-list">${trips.map((t) => `<div class="card" style="padding:12px">
      <b>✈️ ${esc(t.name)}</b><br><small style="color:var(--muted)">${fmtDate(t.start)} ~ ${fmtDate(t.end)} · 일정 ${t.items.length}개</small>
      <div style="font-size:13px;margin-top:6px;color:var(--muted)">${t.items.slice(0, 5).map((x) => `${esc(x.time || '--:--')} ${esc(x.title)}`).join('<br>')}${t.items.length > 5 ? '<br>…' : ''}</div>
    </div>`).join('')}</div>
    <p class="hint">장소 ${places}곳의 위치를 지도에서 확인해요${places > 3 ? ` (약 ${Math.ceil(places * 1.2)}초)` : ''}.</p>
    <p id="imp-prog" class="hint"></p>
    <div class="sheet-actions">
      <button class="ghost" data-close>취소</button>
      <button class="primary" id="imp-go">가져오기 (${total}개)</button>
    </div>`, () => {
    $('#imp-go').onclick = async () => {
      $('#imp-go').disabled = true;
      let lastId = null, missed = 0;
      for (const t of trips) {
        const items = await resolvePlaces(t.items, (i, n) => {
          const el = $('#imp-prog');
          if (el) el.innerHTML = `<b>📍 장소 위치 확인 중… ${i}/${n}</b>`;
        });
        missed += items.filter((x) => x._missed).length;
        const nt = { id: uid(), name: t.name, start: t.start, end: t.end,
          items: items.map(({ _missed, ...x }) => ({ id: uid(), ...x })) };
        state.trips.push(nt); lastId = nt.id;
      }
      state.cur = lastId; ui.day = null; ui.results = []; ui.origin = 'gps';
      save(); closeSheet(); ui.tab = 'plan'; renderAll();
      toast(missed ? `가져왔어요. 위치를 못 찾은 장소 ${missed}곳은 '수정'에서 지정해 주세요` : '일정을 가져왔어요 🎉');
    };
  });
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function resolvePlaces(items, onProgress) {
  const todo = items.filter((x) => x.q);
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
      ...(x.place ? { place: x.place.name, address: x.place.address || undefined, lat: +x.place.lat.toFixed(6), lon: +x.place.lon.toFixed(6) } : {}) })) };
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
  history.replaceState(null, '', location.pathname + location.search);
  const v = h.slice(8);
  try {
    let text;
    try { text = decodeURIComponent(v); } catch { text = v; }
    if (!text.trim().startsWith('{') && !text.trim().startsWith('[')) text = b64urlDecode(v);
    previewImport(parseImport(text));
  } catch { toast('링크의 일정 정보를 읽지 못했어요'); }
}

/* ---------- install (PWA) ---------- */
let deferredPrompt = null;
function showBanner(html, onGo) {
  if (isStandalone() || localStorage.getItem('tripmate.hideInstall')) return;
  const b = $('#install-banner');
  b.innerHTML = `<p>${html}</p>${onGo ? '<button class="go">설치</button>' : ''}<button class="x" aria-label="닫기">✕</button>`;
  b.hidden = false;
  b.querySelector('.x').onclick = () => { b.hidden = true; localStorage.setItem('tripmate.hideInstall', '1'); };
  if (onGo) b.querySelector('.go').onclick = onGo;
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  showBanner('📱 홈 화면에 설치하면 앱처럼 쓸 수 있어요.', async () => {
    $('#install-banner').hidden = true;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
  });
});
if (isIOS && !isStandalone()) {
  setTimeout(() => showBanner('📱 Safari 하단의 <b>공유 버튼</b> → <b>홈 화면에 추가</b>를 누르면 앱처럼 쓸 수 있어요.'), 1500);
}

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

renderAll();
checkImportHash();
window.addEventListener('hashchange', checkImportHash);
