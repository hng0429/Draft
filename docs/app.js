'use strict';
/* =========================================================
   여행메이트 UI — Apple Human Interface Guidelines 기반
   (규칙: .claude/skills/apple-hig-web/SKILL.md, 로직: core.js)
   ========================================================= */

const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const haptic = () => { try { navigator.vibrate && navigator.vibrate(8); } catch { /* iOS: 없음 */ } };

/* ---------- 날짜/시간 표기 ---------- */
function fmtTime(t) {
  if (!t) return null;
  const [h, m] = t.split(':').map(Number);
  return { ap: h < 12 ? '오전' : '오후', hm: `${h % 12 || 12}:${pad(m)}` };
}
function fmtLongDate(s) { const d = parseDate(s); return `${d.getMonth() + 1}월 ${d.getDate()}일 ${WD[d.getDay()]}요일`; }
// year=true 이면 올해가 아닌 날짜에 연도를 붙인다 (여행 목록의 지난·먼 여행)
function fmtRange(t, year = false) {
  const a = parseDate(t.start), b = parseDate(t.end), now = new Date().getFullYear();
  const yA = year && a.getFullYear() !== now ? `${a.getFullYear()}년 ` : '';
  const left = `${yA}${a.getMonth() + 1}월 ${a.getDate()}일`;
  const right = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear() ? `${b.getDate()}일`
    : `${year && b.getFullYear() !== a.getFullYear() ? `${b.getFullYear()}년 ` : ''}${b.getMonth() + 1}월 ${b.getDate()}일`;
  return t.start === t.end ? left : `${left} – ${right}`;
}
const fmtRadius = (r) => (r >= 1000 ? `${r / 1000}km` : `${r}m`);

/* ---------- 아이콘 (SF Symbols 풍의 자체 제작 라인 아이콘) ---------- */
const F = (d) => `<path d="${d}" fill="currentColor" stroke="none"/>`;
const P = {
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  'calendar.fill': '<rect x="3.5" y="5" width="17" height="15.5" rx="3" fill="currentColor"/><path d="M8 3v4M16 3v4"/><path d="M7.5 13.5h2M11 13.5h2M14.5 13.5h2M7.5 17h2M11 17h2" stroke="#fff" stroke-width="2"/>',
  'calendar.plus': '<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M12 12.5v5M9.5 15h5"/>',
  'fork.knife': '<path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 21V3c-2 1.5-3 4-3 7v3h3"/>',
  'fork.knife.fill': '<g stroke-width="2.5"><path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10"/><path d="M17 21V3c-2 1.5-3 4-3 7v3h3z" fill="currentColor"/></g>',
  map: '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6zM9 4v14M15 6v14"/>',
  'map.fill': '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6z" fill="currentColor"/><path d="M9 4.5v13M15 6.5v13" stroke="#fff" stroke-width="1.5"/>',
  location: '<path d="M20 4 3.5 11.2l7.3 2 2 7.3z"/>',
  'location.fill': F('M20 4 3.5 11.2l7.3 2 2 7.3z'),
  'ellipsis.circle': '<circle cx="12" cy="12" r="9"/>' + F('M7 12a1.2 1.2 0 1 0 2.4 0 1.2 1.2 0 1 0-2.4 0M10.8 12a1.2 1.2 0 1 0 2.4 0 1.2 1.2 0 1 0-2.4 0M14.6 12a1.2 1.2 0 1 0 2.4 0 1.2 1.2 0 1 0-2.4 0'),
  plus: '<path d="M12 4.5v15M4.5 12h15"/>',
  'plus.circle.fill': '<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path d="M12 7.5v9M7.5 12h9" stroke="#fff" stroke-width="2"/>',
  'plus.square': '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>',
  'chevron.right': '<path d="m9.5 5.5 6.5 6.5-6.5 6.5"/>',
  'chevron.left': '<path d="M14.5 5.5 8 12l6.5 6.5"/>',
  route: '<circle cx="6" cy="5.5" r="2.3"/><circle cx="18" cy="18.5" r="2.3"/><path d="M8.3 5.5H16a3.5 3.5 0 0 1 0 7H8a3.5 3.5 0 0 0 0 7h7.7"/>',
  flag: '<path d="M5.5 21V4.5M5.5 4.5h11l-2.2 4 2.2 4h-11"/>',
  'square.stack': '<rect x="3.5" y="8" width="17" height="12.5" rx="3"/><path d="M6 5h12M8.5 2.5h7"/>',
  'chevron.down': '<path d="m5.5 9 6.5 6.5L18.5 9"/>',
  'chevron.updown': '<path d="m7.5 9.5 4.5-4.5 4.5 4.5M7.5 14.5l4.5 4.5 4.5-4.5"/>',
  magnifyingglass: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  'xmark.circle.fill': '<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path d="m8.5 8.5 7 7M15.5 8.5l-7 7" style="stroke:var(--cell,#fff)" stroke-width="2"/>',
  directions: '<path d="M12 2.5 21.5 12 12 21.5 2.5 12z"/><path d="M9 15v-3a1.5 1.5 0 0 1 1.5-1.5H15M13 8.5l2 2-2 2"/>',
  'figure.walk': '<circle cx="13.5" cy="4.5" r="1.7"/><path d="m9.5 21 2.2-6.5 2.8 2.7V21M7.5 12.5l2.2-4.5 3.4 1.2 1.9 3.3 2.5 1.1M10.5 8.3 9.6 13"/>',
  star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>',
  'star.fill': F('m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z'),
  phone: '<path d="M5.2 3.8h3.3l1.6 4.1-2 1.4a11 11 0 0 0 6.6 6.6l1.4-2 4.1 1.6v3.3a1.6 1.6 0 0 1-1.7 1.6A16.5 16.5 0 0 1 3.6 5.5a1.6 1.6 0 0 1 1.6-1.7z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.4 2.5 3.6 5.5 3.6 9s-1.2 6.5-3.6 9c-2.4-2.5-3.6-5.5-3.6-9S9.6 5.5 12 3z"/>',
  share: '<path d="M12 3.5v11.5M8 7.5l4-4 4 4M8.5 10H6v10.5h12V10h-2.5"/>',
  trash: '<path d="M4 6.5h16M9.5 6.5V4h5v2.5M6 6.5l1 14h10l1-14M10 10.5v6M14 10.5v6"/>',
  pencil: '<path d="M4 20h4L19.5 8.5l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/>',
  'checkmark': '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  'checkmark.circle': '<circle cx="12" cy="12" r="9"/><path d="m8 12.3 2.8 2.8L16.3 9.3"/>',
  'checkmark.circle.fill': '<circle cx="12" cy="12" r="10" fill="currentColor" stroke="none"/><path d="m7.8 12.3 2.9 2.9 5.6-5.8" stroke="#fff" stroke-width="2"/>',
  'arrow.uturn': '<path d="M9 14 4.5 9.5 9 5"/><path d="M4.5 9.5H14a5.5 5.5 0 0 1 0 11h-3"/>',
  'exclamation.circle': '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V13M12 16.4v.1"/>',
  cup: '<path d="M4 9h13v4.5A5.5 5.5 0 0 1 11.5 19h-2A5.5 5.5 0 0 1 4 13.5zM17 10.5h1.2a2.5 2.5 0 0 1 0 5H16.6M8 3.5c-.8 1 .8 2-.2 3M12 3.5c-.8 1 .8 2-.2 3"/>',
  cake: '<path d="M4 20.5h16M5 20.5V13h14v7.5M5 16c2 1.2 3.5 1.2 4.7 0 1.3-1.2 3.3-1.2 4.6 0 1.2 1.2 2.7 1.2 4.7 0M12 13V9.5M12 5.2c-1 1-1 2.3 0 3.2 1-.9 1-2.2 0-3.2z"/>',
  wineglass: '<path d="M7 3h10l-.4 5a4.6 4.6 0 0 1-9.2 0zM12 12.6V20.5M8.5 20.5h7"/>',
  bag: '<path d="M5 8h14l-1 12.5H6zM9 8V6.5a3 3 0 0 1 6 0V8"/>',
  gift: '<path d="M4 9h16v3.5H4zM5.5 12.5v8h13v-8M12 9v11.5M12 9C11 6 7.5 5 7.5 7.2 7.5 9 12 9 12 9zm0 0c1-3 4.5-4 4.5-1.8C16.5 9 12 9 12 9z"/>',
  cart: '<path d="M3 4h2.5l2 11h10.5l2-8H6.4"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>',
  building: '<path d="M3.5 9 12 4l8.5 5zM4.5 20.5h15M6.5 11.5v6.5M10 11.5v6.5M14 11.5v6.5M17.5 11.5v6.5"/>',
  sparkles: '<path d="M10 3.5l1.7 4.6 4.6 1.7-4.6 1.7L10 16.1l-1.7-4.6-4.6-1.7 4.6-1.7zM17.5 14l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  'doc.on.clipboard': '<path d="M9 4.5H7A1.5 1.5 0 0 0 5.5 6v13.5A1.5 1.5 0 0 0 7 21h10a1.5 1.5 0 0 0 1.5-1.5V6A1.5 1.5 0 0 0 17 4.5h-2"/><rect x="9" y="3" width="6" height="3" rx="1"/>',
  'doc.on.doc': '<rect x="8.5" y="8.5" width="12" height="12" rx="2"/><path d="M15.5 8.5V5A1.5 1.5 0 0 0 14 3.5H5A1.5 1.5 0 0 0 3.5 5v9A1.5 1.5 0 0 0 5 15.5h3.5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  'tray.up': '<path d="M4 14v4.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V14M12 15V4M8 8l4-4 4 4"/>',
  'tray.down': '<path d="M4 14v4.5A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V14M12 4v11M8 11l4 4 4-4"/>',
  'info.circle': '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.6v.1"/>',
  mappin: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  'mappin.fill': '<path d="M12 21.5s-7-6.3-7-11.5a7 7 0 0 1 14 0c0 5.2-7 11.5-7 11.5z" fill="currentColor" stroke="none"/><circle cx="12" cy="10" r="2.5" fill="#fff" stroke="none"/>',
  airplane: '<path d="M21 4.5c-.8-.8-2.2-.7-3 .1L14.5 8 6 5.5 4 7.5l7 4-3.5 3.5-3-.5-1.5 1.5 3.5 2 2 3.5 1.5-1.5-.5-3L13 13l4 7 2-2-2.5-8.5 3.4-3.5c.8-.8.9-2.2.1-3z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/>',
  'arrow.counterclockwise': '<path d="M4.5 12a7.5 7.5 0 1 0 7.5-7.5 7.8 7.8 0 0 0-5.4 2.2L4.5 8.8"/><path d="M4.5 4.5v4.3h4.3"/>',
  'arrow.right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
  refresh: '<path d="M4.5 12a7.5 7.5 0 0 1 13-5.1L19.5 9M19.5 4v5h-5M19.5 12a7.5 7.5 0 0 1-13 5.1L4.5 15M4.5 20v-5h5"/>',
  scope: '<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  text: '<path d="M5 6h14M5 10.5h14M5 15h9"/>',
  ticket: '<path d="M3 9.2V7.5A1.5 1.5 0 0 1 4.5 6h15A1.5 1.5 0 0 1 21 7.5v1.7a2.8 2.8 0 0 0 0 5.6v1.7a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5v-1.7a2.8 2.8 0 0 0 0-5.6z"/><path d="M15 7.5v1.5M15 11.25v1.5M15 15v1.5"/>',
  'ticket.fill': '<path d="M3 9.2V7.5A1.5 1.5 0 0 1 4.5 6h15A1.5 1.5 0 0 1 21 7.5v1.7a2.8 2.8 0 0 0 0 5.6v1.7a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 16.5v-1.7a2.8 2.8 0 0 0 0-5.6z" fill="currentColor"/>',
  car: '<path d="M4 15.5v-3.3L6.1 7.6A2 2 0 0 1 7.9 6.4h8.2a2 2 0 0 1 1.8 1.2l2.1 4.6v3.3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4.4 12.2h15.2M6.5 16.5v2M17.5 16.5v2M7 14h1.5M15.5 14H17"/>',
  doc: '<path d="M6.5 3.5h7l4 4v12a1 1 0 0 1-1 1h-10a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1z"/><path d="M13.5 3.5v4h4"/>',
  'doc.viewfinder': '<path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16"/><path d="M8.5 9.5h7M8.5 12h7M8.5 14.5h4.5"/>',
  photo: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17.5 4.6-4.6 3 3 3.2-3.6 5.2 5.2"/>',
  circle: '<circle cx="12" cy="12" r="9"/>',
  qrcode: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><path d="M14 14h2.5v2.5H14zM17.5 17.5H20V20h-2.5zM14 19.8v.2M19.8 14h.2"/>',
  'exclamation.triangle': '<path d="M12 4.2 2.8 19.5h18.4z"/><path d="M12 10v4.3M12 17.1v.1"/>',
  'arrow.up.right': '<path d="M7 17 17 7M9 7h8v8"/>',
  'sun.max': '<circle cx="12" cy="12" r="3.8"/><path d="M12 2.8v2M12 19.2v2M2.8 12h2M19.2 12h2M5.5 5.5l1.4 1.4M17.1 17.1l1.4 1.4M5.5 18.5l1.4-1.4M17.1 6.9l1.4-1.4"/>',
  camera: '<path d="M4 8.6A1.6 1.6 0 0 1 5.6 7h2.2l1.5-2h5.4l1.5 2h2.2A1.6 1.6 0 0 1 20 8.6v8.8a1.6 1.6 0 0 1-1.6 1.6H5.6A1.6 1.6 0 0 1 4 17.4z"/><circle cx="12" cy="12.6" r="3.3"/>',
  translate: '<path d="M3.5 6h9M8 4v2M10.6 6c-.9 3.6-3.4 6.4-6.6 7.9M5.8 9.2c1.2 1.9 2.8 3.3 4.7 4.2"/><path d="m12.4 20 3.9-9 3.9 9M13.8 17h5.1"/>',
  'person.crop.circle': '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3.2"/><path d="M6.3 18.3c1.3-2 3.3-3.1 5.7-3.1s4.4 1.1 5.7 3.1"/>',
  cloud: '<path d="M7.2 18.5h10a3.9 3.9 0 0 0 .6-7.7 5.6 5.6 0 0 0-10.7-1.3A4.5 4.5 0 0 0 7.2 18.5z"/>',
  'ellipsis': F('M5.3 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0M10.5 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0M15.7 12a1.5 1.5 0 1 0 3 0 1.5 1.5 0 1 0-3 0'),
};
const icon = (name, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[name] || ''}</svg>`;
const spinner = (cls = '') => `<span class="spinner ${cls}" role="progressbar" aria-label="불러오는 중">${[...Array(8)].map((_, i) => `<i style="transform:rotate(${i * 45}deg);opacity:${(1 - ((8 - i) % 8) * 0.11).toFixed(2)}"></i>`).join('')}</span>`;

/* ---------- 카테고리 (Apple 지도 풍 색상 글리프) ---------- */
const CATS = {
  food: { label: '음식점', icon: 'fork.knife', color: '#FF9500', q: ['nwr["amenity"~"^(restaurant|fast_food|food_court)$"]'] },
  cafe: { label: '카페', icon: 'cup', color: '#A2845E', q: ['nwr["amenity"="cafe"]'] },
  dessert: { label: '디저트·빵', icon: 'cake', color: '#FF2D55', q: ['nwr["shop"~"^(bakery|pastry|confectionery|chocolate)$"]', 'nwr["amenity"="ice_cream"]'] },
  bar: { label: '술집', icon: 'wineglass', color: '#5856D6', q: ['nwr["amenity"~"^(bar|pub|biergarten)$"]'] },
  shop: { label: '쇼핑', icon: 'bag', color: '#32ADE6', q: ['nwr["shop"~"^(mall|department_store|clothes|shoes|cosmetics|beauty|jewelry|bag|boutique|books|toys|electronics|outdoor|sports)$"]'] },
  gift: { label: '기념품·특산품', icon: 'gift', color: '#AF52DE', q: ['nwr["shop"~"^(gift|souvenir|art|craft|tea|wine|alcohol|deli|farm)$"]'] },
  market: { label: '마트·시장', icon: 'cart', color: '#00C7BE', q: ['nwr["shop"~"^(supermarket|convenience)$"]', 'nwr["amenity"="marketplace"]'] },
  sight: { label: '관광지', icon: 'building', color: '#34C759', q: ['nwr["tourism"~"^(attraction|museum|gallery|viewpoint|zoo|aquarium|theme_park)$"]', 'nwr["historic"~"^(monument|castle|palace|memorial|ruins|archaeological_site)$"]'] },
};

const ui = {
  view: 'home', tab: 'plan', day: null, mapAll: false, mapSel: null, routeUndo: null,
  origin: 'gps', cat: null, radius: 1000, sort: 'rec',
  results: [], originPt: null, gps: null, status: '', searched: false, focus: null,
};

/* ---------- HUD (상단 알림) ---------- */
let hudTimer;
function toast(msg, kind = 'ok') {
  const h = $('#hud');
  h.classList.toggle('err', kind === 'err');
  h.innerHTML = `${icon(kind === 'err' ? 'exclamation.circle' : 'checkmark.circle.fill')}<span>${esc(msg)}</span>`;
  h.hidden = false;
  requestAnimationFrame(() => requestAnimationFrame(() => h.classList.add('show')));
  clearTimeout(hudTimer);
  hudTimer = setTimeout(() => { h.classList.remove('show'); setTimeout(() => { if (!h.classList.contains('show')) h.hidden = true; }, 500); }, 2400);
}

/* ---------- 움직임: 스프링 (Apple 감쇠비·응답 시간, .claude/skills/apple-design §4–9) ---------- */
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
// 현재 화면 값(st.x)에서 출발하고 속도를 이어받으므로 언제든 끊고 되돌릴 수 있다.
function spring(st, to, { response = 0.4, damping = 1, velocity = 0 } = {}, apply, done) {
  cancelAnimationFrame(st.raf);
  const w = (2 * Math.PI) / response;
  let x = st.x - to, v = velocity, last = performance.now();
  const step = (now) => {
    const dt = Math.min(0.05, Math.max(0, now - last) / 1000); last = now;
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (let k = 0; k < n; k++) { v += (-w * w * x - 2 * damping * w * v) * h; x += v * h; }
    st.x = to + x;
    if (Math.abs(x) < 0.4 && Math.abs(v) < 10) { st.x = to; st.raf = 0; apply(to); if (done) done(); return; }
    apply(st.x);
    st.raf = requestAnimationFrame(step);
  };
  st.raf = requestAnimationFrame(step);
}
// 손을 뗀 속도로 멈출 위치를 예측 (Designing Fluid Interfaces 의 투영 함수, px/s → px)
const project = (v, d = 0.998) => ((v / 1000) * d) / (1 - d);
// 경계를 넘으면 점점 덜 따라온다
const rubberband = (o, dim, c = 0.55) => (o * dim * c) / (dim + c * Math.abs(o));
// 터치 속도: 손 떼기 직전 100ms 동안의 이동
function releaseVelocity(hist, tEnd) {
  const recent = hist.filter(([t]) => tEnd - t <= 100);
  if (recent.length < 2) return 0;
  const [t0, y0] = recent[0], [t1, y1] = recent[recent.length - 1];
  return t1 > t0 ? ((y1 - y0) / (t1 - t0)) * 1000 : 0;
}
// iOS Safari 는 터치 리스너가 있어야 :active(누르는 순간 피드백)가 즉시 그려진다
document.addEventListener('touchstart', () => {}, { passive: true });

/* ---------- 시트 ---------- */
let sheetToken = 0;
const sheetMotion = { x: 0, h: 1, raf: 0 };
function sheetApply(y) {
  $('.sheet-panel').style.transform = `translateY(${y.toFixed(2)}px)`;
  const p = Math.max(0, Math.min(1, 1 - y / sheetMotion.h));
  $('#sheet').style.backgroundColor = `rgba(0,0,0,${(0.35 * p).toFixed(3)})`;
}
function openSheet({ title = '', left = '', right = '', body = '', large = false, onMount } = {}) {
  sheetToken++;
  const ov = $('#sheet'), panel = $('.sheet-panel', ov);
  const wasHidden = ov.hidden;
  panel.classList.toggle('large', large);
  $('#sheet-title').textContent = title;
  $('#sheet-left').innerHTML = left;
  $('#sheet-right').innerHTML = right;
  $('#sheet-nav').hidden = !(title || left || right);
  $('#sheet-body').innerHTML = body;
  ov.hidden = false;
  // 숨김 상태에서는 스크롤 위치를 바꿀 수 없어서, 보이게 한 뒤에 맨 위로
  $('#sheet-body').scrollTop = 0;
  ov.classList.add('open'); ov.classList.remove('closing');
  document.body.classList.add('sheet-open');
  if (onMount) onMount($('#sheet-body'));
  sheetMotion.h = panel.offsetHeight || 1;
  if (reduceMotion.matches) {
    // 동작 줄이기: 미끄러지지 않고 제자리에서 나타난다
    cancelAnimationFrame(sheetMotion.raf); sheetMotion.raf = 0; sheetMotion.x = 0;
    panel.style.transition = ov.style.transition = 'opacity .2s ease, background-color .2s ease';
    if (wasHidden) { panel.style.opacity = '0'; ov.style.backgroundColor = 'rgba(0,0,0,0)'; }
    panel.style.transform = 'translateY(0)';
    requestAnimationFrame(() => requestAnimationFrame(() => { panel.style.opacity = '1'; sheetApply(0); }));
    return;
  }
  panel.style.transition = ov.style.transition = '';
  if (wasHidden && !sheetMotion.raf) sheetMotion.x = sheetMotion.h;
  spring(sheetMotion, 0, { response: 0.42, damping: 1 }, sheetApply);
}
function closeSheet(velocity = 0) {
  const ov = $('#sheet'), panel = $('.sheet-panel');
  if (ov.hidden) return;
  const tok = ++sheetToken;
  ov.classList.remove('open'); ov.classList.add('closing');
  document.body.classList.remove('sheet-open');
  const finish = () => {
    if (tok !== sheetToken) return;
    ov.hidden = true; ov.classList.remove('closing'); $('#sheet-body').innerHTML = '';
    panel.style.transform = panel.style.opacity = panel.style.transition = '';
    ov.style.backgroundColor = ov.style.transition = '';
    sheetMotion.x = sheetMotion.h;
  };
  if (reduceMotion.matches) {
    panel.style.transition = ov.style.transition = 'opacity .2s ease, background-color .2s ease';
    panel.style.opacity = '0'; ov.style.backgroundColor = 'rgba(0,0,0,0)';
    setTimeout(finish, 220);
    return;
  }
  sheetMotion.h = panel.offsetHeight || 1;
  spring(sheetMotion, sheetMotion.h + 24, { response: 0.36, damping: 1, velocity }, sheetApply, finish);
}
const cancelBtn = (label = '취소') => `<button class="nav-btn" data-close>${label}</button>`;
$('#sheet').addEventListener('click', (e) => {
  if ($('#sheet').classList.contains('closing')) return;
  if (e.target.id === 'sheet' || e.target.closest('[data-close]')) closeSheet();
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (!$('#menu-layer').hidden) closeMenu();
  else if (!$('#sheet').hidden) closeSheet();
  else if (viewer) closeViewer();
});
// 헤더를 끌어서 닫기: 손가락과 1:1, 위로는 고무줄 저항, 놓으면 속도를 이어받아 닫히거나 제자리로.
// 닫히는 도중에 다시 잡으면 그 자리에서 이어서 끌 수 있다.
(() => {
  const head = $('#sheet-head'), panel = $('.sheet-panel'), ov = $('#sheet');
  let drag = null;
  head.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button, a') || ov.hidden) return;
    cancelAnimationFrame(sheetMotion.raf); sheetMotion.raf = 0;
    sheetMotion.h = panel.offsetHeight || 1;
    drag = { y0: e.clientY, from: sheetMotion.x, hist: [[e.timeStamp, e.clientY]] };
    head.setPointerCapture(e.pointerId);
  });
  head.addEventListener('pointermove', (e) => {
    if (!drag) return;
    let y = drag.from + (e.clientY - drag.y0);
    if (y < 0) y = -rubberband(-y, sheetMotion.h);
    sheetMotion.x = y;
    sheetApply(y);
    drag.hist.push([e.timeStamp, e.clientY]);
    if (drag.hist.length > 8) drag.hist.shift();
  });
  const end = (e) => {
    if (!drag) return;
    const v = releaseVelocity(drag.hist, e.timeStamp);
    drag = null;
    const target = sheetMotion.x + project(v);
    if (target > Math.min(sheetMotion.h * 0.4, 240) && sheetMotion.x > 4) { closeSheet(v); return; }
    // 되돌아가기: 제스처에 운동량이 있었으므로 약간의 바운스 (서랍·시트 값: 감쇠 0.8, 응답 0.3)
    sheetToken++;
    ov.classList.add('open'); ov.classList.remove('closing');
    document.body.classList.add('sheet-open');
    if (reduceMotion.matches) { sheetMotion.x = 0; sheetApply(0); return; }
    spring(sheetMotion, 0, { response: 0.3, damping: 0.8, velocity: v }, sheetApply);
  };
  head.addEventListener('pointerup', end);
  head.addEventListener('pointercancel', end);
})();

/* ---------- 액션 시트 (선택·삭제 확인) ---------- */
function actionSheet({ title = '', message = '', actions = [] }) {
  return new Promise((resolve) => {
    const layer = document.createElement('div');
    layer.className = 'as-layer';
    layer.innerHTML = `<div class="as" role="dialog" aria-modal="true">
      <div class="as-group">
        ${title || message ? `<div class="as-head">${title ? `<b>${esc(title)}</b>` : ''}${message ? esc(message) : ''}</div>` : ''}
        ${actions.map((a, i) => (a.href
          ? `<a class="as-btn ${a.role || ''}" href="${esc(a.href)}" target="_blank" rel="noopener" data-i="${i}">${esc(a.label)}</a>`
          : `<button class="as-btn ${a.role || ''}" data-i="${i}">${esc(a.label)}</button>`)).join('')}
      </div>
      <button class="as-btn cancel" data-i="-1">취소</button>
    </div>`;
    document.body.appendChild(layer);
    requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('open')));
    const close = (v) => {
      layer.classList.remove('open');
      setTimeout(() => layer.remove(), 400);
      resolve(v);
    };
    layer.addEventListener('click', (e) => {
      if (e.target === layer) return close(null);
      const b = e.target.closest('[data-i]');
      if (!b) return;
      const i = +b.dataset.i;
      close(i >= 0 ? actions[i] : null);
    });
  });
}
async function confirmDestructive(message, label) {
  return !!(await actionSheet({ message, actions: [{ label, role: 'destructive' }] }));
}

/* ---------- 풀다운 메뉴 ---------- */
let menuActions = [];
function showMenu(anchor, groups, align = 'right') {
  const layer = $('#menu-layer'), m = $('#menu');
  menuActions = [];
  const hasCheck = groups.some((g) => g.some((a) => 'checked' in a));
  m.innerHTML = groups.filter((g) => g.length).map((g) => `<div class="menu-group">${g.map((a) => {
    menuActions.push(a);
    const k = menuActions.length - 1;
    return `<button role="menuitem" class="menu-item ${a.role || ''}" data-k="${k}">
      ${hasCheck ? (a.checked ? icon('checkmark', 'chk') : '<span class="chk"></span>') : ''}
      <span class="lbl">${esc(a.label)}${a.sub ? `<small>${esc(a.sub)}</small>` : ''}</span>
      ${a.icon ? icon(a.icon) : ''}
    </button>`;
  }).join('')}</div>`).join('');
  const r = anchor.getBoundingClientRect();
  layer.hidden = false;
  // 아래 공간이 모자라면 버튼 위쪽으로 펼친다
  const h = m.offsetHeight, up = r.bottom + 6 + h > innerHeight - 8 && r.top - 6 - h >= 8;
  m.style.top = `${up ? r.top - 6 - h : Math.max(8, Math.min(r.bottom + 6, innerHeight - 8 - h))}px`;
  const v = up ? 'bottom' : 'top';
  if (align === 'left') {
    m.style.left = `${Math.max(8, r.left)}px`; m.style.right = 'auto'; m.style.transformOrigin = `${v} left`;
  } else {
    m.style.right = `${Math.max(8, innerWidth - r.right)}px`; m.style.left = 'auto'; m.style.transformOrigin = `${v} right`;
  }
  requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('open')));
}
function closeMenu() {
  const layer = $('#menu-layer');
  layer.classList.remove('open');
  setTimeout(() => { if (!layer.classList.contains('open')) layer.hidden = true; }, 250);
}
$('#menu-layer').addEventListener('click', (e) => {
  const b = e.target.closest('[data-k]');
  closeMenu();
  if (b) { const a = menuActions[+b.dataset.k]; if (a && a.run) setTimeout(a.run, 60); }
});

/* ---------- 내비게이션 바 · 탭 ---------- */
const TABS = [['plan', '일정', 'calendar'], ['near', '주변 추천', 'fork.knife'], ['map', '지도', 'map'], ['tickets', '티켓', 'ticket']];
function renderTabbar() {
  const bar = $('#tabbar');
  bar.innerHTML = TABS.map(([k, l, ic]) => `<button role="tab" data-tab="${k}" aria-selected="${k === ui.tab}">
    ${icon(ic, 'off')}${icon(ic + '.fill', 'on')}<span>${l}</span></button>`).join('');
  bar.style.setProperty('--n', TABS.length);
  bar.style.setProperty('--i', TABS.findIndex(([k]) => k === ui.tab));
}
$('#tabbar').addEventListener('click', (e) => {
  const b = e.target.closest('[data-tab]');
  if (!b) return;
  if (b.dataset.tab === ui.tab) { window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
  switchTab(b.dataset.tab);
});

function renderNav() {
  const t = trip();
  const home = ui.view === 'home';
  document.body.classList.toggle('map-mode', !home && ui.tab === 'map');
  $('#navbar').hidden = !home && ui.tab === 'map';
  const T = $('#nav-title'), R = $('#nav-right'), L = $('#nav-left');
  // 바 버튼은 유리 캡슐 하나에 모은다 (기능 레이어)
  const group = (html) => (html ? `<div class="nav-glass">${html}</div>` : '');
  // 여행 안에서는 왼쪽에 '모든 여행'으로 돌아가는 뒤로 버튼 (iOS 26: 유리 원 안의 셰브론)
  L.innerHTML = home ? '' : group(`<button class="nav-icon" data-a="home" aria-label="모든 여행">${icon('chevron.left')}</button>`);
  if (home) {
    T.textContent = '내 여행';
    R.innerHTML = group(`<button class="nav-icon" data-a="more" aria-label="더 보기" aria-haspopup="menu">${icon('ellipsis.circle')}</button>`
      + `<button class="nav-icon" data-a="new-trip" aria-label="새 여행">${icon('plus')}</button>`);
  } else if (ui.tab === 'plan') {
    T.textContent = t ? t.name : '여행메이트';
    R.innerHTML = group(`<button class="nav-icon" data-a="more" aria-label="더 보기" aria-haspopup="menu">${icon('ellipsis.circle')}</button>`
      + (t ? `<button class="nav-icon" data-a="add" aria-label="일정 추가">${icon('plus')}</button>` : ''));
  } else if (ui.tab === 'near') {
    T.textContent = '주변 추천';
    R.innerHTML = group(ui.searched ? `<button class="nav-icon" data-a="refresh" aria-label="다시 찾기">${icon('refresh')}</button>` : '');
  } else if (ui.tab === 'tickets') {
    T.textContent = '티켓';
    R.innerHTML = group(t ? `<button class="nav-icon" data-a="add-ticket" aria-label="티켓 추가">${icon('plus')}</button>` : '');
  }
  onScroll();
}
$('#navbar').addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  if (b.dataset.a === 'more') (ui.view === 'home' ? homeMenu : mainMenu)(b);
  if (b.dataset.a === 'home') goHome();
  if (b.dataset.a === 'new-trip') editTrip(null);
  if (b.dataset.a === 'add') addMenu(b);
  if (b.dataset.a === 'add-ticket') addTicket();
  if (b.dataset.a === 'refresh') search({ fresh: true });
});

function onScroll() {
  const y = window.scrollY;
  const nb = $('#navbar');
  nb.classList.toggle('scrolled', y > 2);
  nb.classList.toggle('show-title', y > 42);
  const strip = ui.tab === 'plan' ? $('#strip-wrap') : null;
  let stuck = false;
  if (strip) {
    stuck = y > 2 && strip.getBoundingClientRect().top <= nb.offsetHeight + 0.5;
    strip.classList.toggle('stuck', stuck);
  }
  nb.classList.toggle('merge', stuck);
}
window.addEventListener('scroll', onScroll, { passive: true });

function switchTab(tab) {
  ui.tab = tab;
  if (tab !== 'map' || !$('#tab-map').classList.contains('active')) mapEnter = true;
  $$('.tab').forEach((s) => s.classList.toggle('active', s.id === 'tab-' + tab));
  $$('#tabbar [data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
  $('#tabbar').style.setProperty('--i', TABS.findIndex(([k]) => k === tab));
  // 지도 탭은 내비 바를 숨긴다: 그리기 전에 레이아웃부터 바꿔야 지도의 화면 맞춤이 어긋나지 않는다
  document.body.classList.toggle('map-mode', tab === 'map');
  $('#navbar').hidden = tab === 'map';
  window.scrollTo(0, 0);
  if (tab === 'plan') renderPlan();
  if (tab === 'near') renderNear();
  if (tab === 'map') renderMap();
  if (tab === 'tickets') {
    renderTickets();
    // 여행 중이면 오늘 쓸 티켓이 바로 보이게
    const td = $('#tk-today');
    if (td && td.previousElementSibling && td.previousElementSibling.classList.contains('list')) {
      window.scrollTo(0, td.getBoundingClientRect().top + window.scrollY - $('#navbar').offsetHeight - 6);
    }
  }
  renderNav();
}
// 지금 보이는 화면 전체를 다시 그린다: 여행 목록(홈) 또는 여행 안의 현재 탭
function renderAll() {
  if (ui.view === 'trip' && !trip()) ui.view = 'home';
  const home = ui.view === 'home';
  document.body.classList.toggle('home-mode', home);
  if (!home) { switchTab(ui.tab); return; }
  $$('.tab').forEach((s) => s.classList.toggle('active', s.id === 'tab-home'));
  window.scrollTo(0, 0);
  renderHome();
  renderNav();
}
// 스크롤 위치를 유지한 채 현재 탭만 다시 그린다 (티켓 저장소가 늦게 열렸을 때 등)
function refreshView() {
  if (ui.view === 'home') { renderHome(); return; }
  if (ui.tab === 'plan') renderPlan();
  if (ui.tab === 'tickets') renderTickets();
  if (ui.tab === 'map') renderMap();
  if (ui.tab === 'near') renderResults();
}

/* ---------- 메뉴 ---------- */
// 여행 안의 ⋯ 메뉴: 이 여행에 대한 일만
function mainMenu(anchor) {
  const t = trip();
  if (!t) return;
  showMenu(anchor, [
    [
      { label: '여행 정보 편집', icon: 'pencil', run: () => editTrip(t) },
      { label: '링크로 공유', icon: 'link', run: () => shareLink(t) },
      { label: '텍스트로 공유', icon: 'share', run: () => shareTrip(t) },
    ],
    [
      { label: '일정 업데이트', sub: '바뀐 내용을 Claude와 반영 · 날짜 옮기기', icon: 'refresh', run: () => updateSheet(t) },
      { label: 'Claude 일정 붙여넣기', sub: '항공편 시각·게이트 업데이트도', icon: 'doc.on.clipboard', run: pasteSheet },
    ],
    [{ label: '사진 번역', sub: '메뉴판·안내문 · 영어·중국어·일본어·한국어', icon: 'translate', run: translateSheet }],
    [
      GOOG.connected() && GOOG.has(GOOG.S_CAL)
        ? { label: '구글 캘린더에 넣기', sub: t.gcal ? '켜짐 · 바뀌면 캘린더도 바뀌어요' : '‘여행메이트’ 캘린더', icon: 'calendar', checked: !!t.gcal, run: () => setGcal(t, !t.gcal) }
        : { label: '구글 캘린더 연동', sub: '구글 계정 연결', icon: 'calendar', run: googleSheet },
      { label: '캘린더 파일로 내보내기', sub: '.ics · 구글·iPhone 캘린더에 추가', icon: 'calendar.plus', run: () => exportIcs(t) },
    ],
    [{ label: '모든 여행', icon: 'square.stack', run: goHome }],
    [{ label: '여행 삭제', icon: 'trash', role: 'destructive', run: () => deleteTrip(t) }],
  ]);
}
// 여행 목록(홈)의 ⋯ 메뉴: 앱 전체에 대한 일
function homeMenu(anchor) {
  showMenu(anchor, [
    [
      { label: 'Claude로 일정 만들기', icon: 'sparkles', run: claudeSheet },
      { label: 'Claude 일정 붙여넣기', icon: 'doc.on.clipboard', run: pasteSheet },
    ],
    [{ label: '사진 번역', sub: '메뉴판·안내문 · 영어·중국어·일본어·한국어', icon: 'translate', run: translateSheet }],
    [
      { label: '백업 파일 저장', icon: 'tray.up', run: async () => { const n = await exportData(); toast(n ? `백업 파일을 저장했어요 (티켓 ${n}장 포함)` : '백업 파일을 저장했어요'); } },
      { label: '백업 파일 불러오기', icon: 'tray.down', run: () => $('#import-file').click() },
    ],
    [
      { label: '구글 계정 연동', sub: GOOG.connected() ? GOOG.account().email : '캘린더 동기화 · 드라이브 백업', icon: 'person.crop.circle', run: googleSheet },
      { label: '구글 지도 저장 장소', sub: '테이크아웃 파일로 가져오기', icon: 'star', run: savedSheet },
    ],
    [{ label: '도움말', icon: 'info.circle', run: about }],
  ]);
}
function addMenu(anchor) {
  showMenu(anchor, [[
    { label: '일정 추가', icon: 'calendar.plus', run: () => editItem(null) },
    { label: '항공편 추가', icon: 'airplane', run: () => editFlight(null) },
    { label: '항공권으로 추가', sub: '사진 · 캡처 · PDF · 예약 메일', icon: 'doc.viewfinder', run: scanFlight },
    { label: '티켓 추가', sub: 'QR 이미지 · PDF', icon: 'ticket', run: () => addTicket() },
  ]]);
}
// 여행 이름을 누르면: 다른 여행으로 바로 바꾸기
function tripMenu(anchor) {
  const cur = trip();
  showMenu(anchor, [
    sortedTrips().map((t) => ({
      label: t.name, sub: fmtRange(t, true), checked: !!cur && t.id === cur.id,
      run: () => openTrip(t.id),
    })),
    [
      { label: '모든 여행', icon: 'square.stack', run: goHome },
      { label: '새 여행', icon: 'plus', run: () => editTrip(null) },
    ],
  ], 'left');
}

/* ---------- 여행 ---------- */
function editTrip(t) {
  const isNew = !t;
  const today = isoDate(new Date());
  const d = t || { name: '', start: today, end: addDays(today, 2) };
  openSheet({
    title: isNew ? '새로운 여행' : '여행 정보',
    left: cancelBtn(),
    right: `<button class="nav-btn strong" id="f-save" ${d.name ? '' : 'disabled'}>${isNew ? '추가' : '완료'}</button>`,
    body: `
      <div class="list"><div class="row field"><input id="f-name" value="${esc(d.name)}" placeholder="여행 이름 (예: 도쿄 3박 4일)" maxlength="40" autocomplete="off"></div></div>
      <div class="list">
        <label class="row kv"><span>시작</span><input type="date" class="pill-input" id="f-start" value="${d.start}"></label>
        <label class="row kv"><span>종료</span><input type="date" class="pill-input" id="f-end" value="${d.end}"></label>
      </div>
      ${!isNew && t.items.length ? `<div class="list" id="f-shift-wrap" hidden><label class="row kv"><span class="c"><span>일정도 함께 옮기기</span><small id="f-shift-sub"></small></span><span class="switch"><input type="checkbox" id="f-shift" checked><i aria-hidden="true"></i></span></label></div>` : ''}
      ${isNew ? '' : '<div class="list"><button class="row destructive" id="f-del">여행 삭제</button></div>'}`,
    onMount: () => {
      const nameEl = $('#f-name');
      nameEl.addEventListener('input', () => { $('#f-save').disabled = !nameEl.value.trim(); });
      if (isNew) setTimeout(() => nameEl.focus(), 350);
      // 출발일을 바꾸면 종료일도 같은 길이로 따라가고(종료일을 직접 고치지 않았다면), 일정도 함께 옮길지 고른다
      let endTouched = false;
      const sEl = $('#f-start'), eEl = $('#f-end');
      const shiftDays = () => (!isNew && sEl.value ? daysBetween(t.start, sEl.value) : 0);
      const syncShift = () => {
        const w = $('#f-shift-wrap'), k = shiftDays();
        if (!w) return;
        w.hidden = !k;
        if (k) $('#f-shift-sub').textContent = `일정 ${t.items.length}개를 ${Math.abs(k)}일 ${k > 0 ? '뒤로' : '앞으로'} 옮겨요`;
      };
      eEl.addEventListener('input', () => { endTouched = true; });
      sEl.addEventListener('change', () => {
        if (!isNew && !endTouched && sEl.value) eEl.value = addDays(t.end, shiftDays());
        syncShift();
      });
      $('#f-save').onclick = () => {
        const name = nameEl.value.trim();
        let start = $('#f-start').value, end = $('#f-end').value;
        if (!name) return;
        if (!start || !end) return toast('날짜를 선택해 주세요', 'err');
        if (end < start) [start, end] = [end, start];
        closeSheet();
        if (isNew) {
          const nt = { id: uid(), name, start, end, items: [] };
          state.trips.push(nt); save();
          openTrip(nt.id, { animate: false });
        } else {
          const k = daysBetween(t.start, start), move = !!k && !!$('#f-shift') && $('#f-shift').checked;
          if (move) {
            ui.updUndo = { tripId: t.id, start: t.start, end: t.end, items: JSON.parse(JSON.stringify(t.items)), links: [] };
            t.items.forEach((x) => { x.date = addDays(x.date, k); if (x.flight && x.flight.arrDate) x.flight.arrDate = addDays(x.flight.arrDate, k); });
          }
          Object.assign(t, { name, start, end });
          ui.day = null; save(); renderAll();
          if (move) { toast(`일정 ${t.items.length}개를 ${Math.abs(k)}일 ${k > 0 ? '뒤로' : '앞으로'} 옮겼어요`); return; }
        }
        toast(isNew ? '여행을 만들었어요' : '저장했어요');
      };
      if (!isNew) $('#f-del').onclick = () => deleteTrip(t);
    },
  });
}
async function deleteTrip(t) {
  const n = TK.forTrip(t.id).length;
  if (!(await confirmDestructive(`'${t.name}' 여행과 모든 일정${n ? `, 티켓 ${n}장이` : '이'} 삭제됩니다.`, '여행 삭제'))) return;
  TK.removeTrip(t.id).catch(() => {});
  state.trips = state.trips.filter((x) => x.id !== t.id);
  const inside = ui.view === 'trip' && state.cur === t.id;
  if (state.cur === t.id) { state.cur = null; resetTripUI(); }
  save(); closeSheet();
  // 보고 있던 여행을 지웠으면 여행 목록으로 (그 여행의 방문 기록도 함께 걷어 낸다)
  if (inside) goHome({ animate: false }); else renderAll();
  toast('여행을 삭제했어요');
}

/* ---------- 여행 목록 (홈) ----------
   앱의 첫 화면. 여행 중 → 다가오는 여행(가까운 순) → 지난 여행(최근 순).
   카드를 누르면 그 여행으로 들어가고(밀어 넣기), 길게 누르면 편집·공유·삭제 메뉴. */
const daysBetween = (a, b) => Math.round((parseDate(b) - parseDate(a)) / 864e5);
function tripPhase(t, today = isoDate(new Date())) { return t.end < today ? 'past' : t.start > today ? 'soon' : 'now'; }
function sortedTrips() {
  const today = isoDate(new Date()), rank = { now: 0, soon: 1, past: 2 };
  return [...state.trips].sort((a, b) => {
    const pa = tripPhase(a, today), pb = tripPhase(b, today);
    if (pa !== pb) return rank[pa] - rank[pb];
    return pa === 'past' ? b.end.localeCompare(a.end) || b.start.localeCompare(a.start) : a.start.localeCompare(b.start) || a.end.localeCompare(b.end);
  });
}
// 여행마다 고정된 색 (id 해시) — 접근성 대비 색 8가지, 다크 모드 값은 CSS 에서
function hueOf(id) { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % 8; }
function tripMeta(t) {
  const fl = t.items.filter((x) => x.flight).length, n = t.items.length - fl, tk = TK.forTrip(t.id).length;
  return [n ? `일정 ${n}` : '', fl ? `항공편 ${fl}` : '', tk ? `티켓 ${tk}` : ''].filter(Boolean).join(' · ') || '아직 일정이 없어요';
}
const calTile = (t) => { const d = parseDate(t.start); return `<span class="cal" aria-hidden="true"><small>${d.getMonth() + 1}월</small><b>${d.getDate()}</b></span>`; };
// 여행 중인 날: 지금 이후 첫 일정 (시간 없는 일정은 그다음)
function nextToday(t, today) {
  const n = new Date(), hm = `${pad(n.getHours())}:${pad(n.getMinutes())}`;
  const list = t.items.filter((x) => x.date === today && !x.flight).sort(sortItems);
  const left = list.filter((x) => !x.done);
  return { total: list.length, next: left.find((x) => x.time && x.time >= hm) || left.find((x) => !x.time) || null };
}
function whenLabel(date, today) {
  if (date === today) return '오늘';
  if (date === addDays(today, 1)) return '내일';
  return fmtDate(date);
}
function tripCard(t, phase, today) {
  const n = daysBetween(t.start, t.end) + 1;
  let pill = '', now = '';
  if (phase === 'soon') {
    const d = daysBetween(today, t.start);
    pill = `<span class="dd${d <= 7 ? ' near' : ''}">${d === 1 ? '내일' : `D-${d}`}</span>`;
  } else {
    const k = daysBetween(t.start, today) + 1;
    const { total, next } = nextToday(t, today);
    const tm = next && fmtTime(next.time);
    pill = '<span class="dd now">여행 중</span>';
    now = `<span class="tc-now">
      <span class="tc-line"><span><b>Day ${k}</b> / ${n}일</span><span>${total ? `오늘 일정 ${total}개` : ''}</span></span>
      <span class="tc-prog" role="img" aria-label="${n}일 중 ${k}일째"><i style="width:${((k / n) * 100).toFixed(1)}%"></i></span>
      <span class="tc-row">${icon('clock')}<span>${next ? `<b>다음</b> ${tm ? `${tm.ap} ${tm.hm} · ` : ''}${esc(next.title)}` : total ? '오늘 남은 일정이 없어요' : '오늘은 일정이 없어요'}</span></span>
    </span>`;
  }
  // 가장 가까운 비행: 여행 중이면 오늘·내일 것만, 다가오는 여행이면 첫 비행
  const x = upcomingFlights(t, phase === 'now' ? 1 : 3660)[0];
  let fl = '';
  if (x) {
    const f = x.flight, tm = fmtTime(x.time);
    fl = `<span class="tc-row fl">${icon('airplane')}<span>${whenLabel(x.date, today)}${tm ? ` ${tm.ap} ${tm.hm}` : ''} · ${esc(f.no)} ${esc(apName(f.from))} → ${esc(apName(f.to))}${f.gate ? ` · 게이트 ${esc(f.gate)}` : ''}</span></span>`;
  }
  return `<button class="tcard h${hueOf(t.id)}" data-trip="${esc(t.id)}">
    <span class="tc-top">
      ${calTile(t)}
      <span class="c"><span class="t">${esc(t.name)}</span><small>${fmtRange(t, true)} · ${n}일</small><span class="m">${tripMeta(t)}</span></span>
      ${pill}
    </span>
    ${now || fl ? `<span class="tc-more">${now}${fl}</span>` : ''}
  </button>`;
}
function pastRow(t) {
  const n = daysBetween(t.start, t.end) + 1, meta = t.items.length || TK.forTrip(t.id).length ? ` · ${tripMeta(t)}` : '';
  return `<button class="row trip" data-trip="${esc(t.id)}">
    ${calTile(t)}
    <span class="c"><span class="t">${esc(t.name)}</span><small>${fmtRange(t, true)} · ${n}일${meta}</small></span>
    ${icon('chevron.right', 'chev')}
  </button>`;
}
function renderHome() {
  const el = $('#tab-home');
  if (!state.trips.length) {
    el.innerHTML = `<div class="lt"><h1>내 여행</h1></div>${installCard()}${gNote()}
      <div class="empty">
        ${icon('airplane', 'big')}
        <h2>여행을 시작해 볼까요?</h2>
        <p>여행 일정을 만들고, 일정 장소나 현재 위치 주변의 음식점·카페·쇼핑 장소를 추천받으세요.</p>
        <div class="btns">
          <button class="btn filled" data-a="new-trip">새 여행 만들기</button>
          <button class="btn tinted" data-a="claude">${icon('sparkles')}Claude로 일정 만들기</button>
          <button class="btn plain" data-a="paste">Claude 일정 붙여넣기</button>
        </div>
      </div>`;
    return;
  }
  const today = isoDate(new Date());
  const g = { now: [], soon: [], past: [] };
  sortedTrips().forEach((t) => g[tripPhase(t, today)].push(t));
  const head = (h, s = '') => `<div class="section-head prominent"><span class="h">${h}</span>${s ? `<span class="s">${s}</span>` : ''}</div>`;
  el.innerHTML = `
    <div class="lt"><h1>내 여행</h1><p class="lt-sub">여행 ${state.trips.length}개</p></div>
    ${installCard()}${gNote()}
    ${g.now.length ? head('여행 중') + g.now.map((t) => tripCard(t, 'now', today)).join('') : ''}
    ${g.soon.length ? head('다가오는 여행', `${g.soon.length}개`) + g.soon.map((t) => tripCard(t, 'soon', today)).join('') : ''}
    ${g.past.length ? head('지난 여행', `${g.past.length}개`) + `<div class="list past">${g.past.map(pastRow).join('')}</div>` : ''}
    <div class="list home-add">
      <button class="row tint" data-a="new-trip">${icon('plus.circle.fill', 'lead')}새 여행 만들기</button>
      <button class="row tint" data-a="claude">${icon('sparkles', 'lead')}Claude로 일정 만들기</button>
      <button class="row tint" data-a="paste">${icon('doc.on.clipboard', 'lead')}Claude 일정 붙여넣기</button>
    </div>
    <p class="section-foot">여행을 길게 누르면 편집·공유·삭제할 수 있어요.</p>`;
}
function tripContext(card) {
  const t = state.trips.find((x) => x.id === card.dataset.trip);
  if (!t) return;
  showMenu(card, [
    [{ label: '열기', icon: 'chevron.right', run: () => openTrip(t.id) }],
    [
      { label: '여행 정보 편집', icon: 'pencil', run: () => editTrip(t) },
      { label: '링크로 공유', icon: 'link', run: () => shareLink(t) },
      { label: '텍스트로 공유', icon: 'share', run: () => shareTrip(t) },
    ],
    [{ label: '여행 삭제', icon: 'trash', role: 'destructive', run: () => deleteTrip(t) }],
  ]);
}
// 길게 누르기: 0.5초 동안 거의 움직이지 않으면 메뉴. 손을 뗄 때 따라오는 click 은 삼킨다
// (그대로 두면 방금 뜬 메뉴 바깥을 누른 것으로 처리돼 메뉴가 바로 닫힌다).
const lp = { timer: 0, fired: false, armed: false, x: 0, y: 0, up: 0 };
// 손 뗀 직후(0.15초 안) 따라오는 click 만 삼킨다 — 메뉴 항목을 누르는 다음 탭은 건드리지 않는다
const swallowClick = (e) => { if (performance.now() - lp.up < 150) { e.stopPropagation(); e.preventDefault(); } };
$('#tab-home').addEventListener('pointerdown', (e) => {
  clearTimeout(lp.timer); lp.fired = lp.armed = false;
  const c = e.target.closest('[data-trip]');
  if (!c || e.button > 0) return;
  lp.x = e.clientX; lp.y = e.clientY;
  c.classList.add('hold');
  lp.timer = setTimeout(() => { lp.fired = lp.armed = true; c.classList.remove('hold'); haptic(); tripContext(c); }, 500);
});
$('#tab-home').addEventListener('pointermove', (e) => {
  if (Math.hypot(e.clientX - lp.x, e.clientY - lp.y) > 10) { clearTimeout(lp.timer); $$('.hold').forEach((x) => x.classList.remove('hold')); }
});
const lpEnd = () => {
  clearTimeout(lp.timer); $$('.hold').forEach((x) => x.classList.remove('hold'));
  if (!lp.armed) return;   // 이번 길게 누르기를 끝내는 손 떼기에서만
  lp.armed = false;
  lp.up = performance.now();
  document.addEventListener('click', swallowClick, { capture: true, once: true });
  setTimeout(() => document.removeEventListener('click', swallowClick, true), 200);
};
document.addEventListener('pointerup', lpEnd);
document.addEventListener('pointercancel', lpEnd);
$('#tab-home').addEventListener('contextmenu', (e) => {
  const c = e.target.closest('[data-trip]');
  if (!c) return;
  e.preventDefault();
  if (lp.fired) return;   // Android: 길게 누르기로 이미 열었다
  clearTimeout(lp.timer); lp.fired = true; tripContext(c);
});
$('#tab-home').addEventListener('click', (e) => {
  const c = e.target.closest('[data-trip]');
  if (c) { if (!lp.fired) openTrip(c.dataset.trip); return; }
  const b = e.target.closest('[data-a]');
  if (!b) return;
  switch (b.dataset.a) {
    case 'new-trip': editTrip(null); break;
    case 'claude': claudeSheet(); break;
    case 'paste': pasteSheet(); break;
    case 'hide-install': localStorage.setItem('tripmate.hideInstall', '1'); renderHome(); break;
    case 'install':
      if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt.userChoice.finally(() => { deferredPrompt = null; renderHome(); }); }
      break;
  }
});

/* ---------- 화면 이동: 여행 목록 ↔ 여행 ----------
   브라우저 방문 기록과 맞춰 Android 뒤로 버튼·Safari 가장자리 스와이프로도 목록에 돌아온다.
   전환은 View Transitions(지원 브라우저)로 iOS 내비게이션처럼 밀어 넣고 되돌린다. */
function resetTripUI() { ui.day = null; ui.origin = 'gps'; ui.results = []; ui.searched = false; ui.status = ''; ui.focus = null; ui.mapAll = false; ui.mapSel = null; ui.routeUndo = null; ui.updUndo = null; }
function selectTrip(id) { if (state.cur !== id) { state.cur = id; resetTripUI(); save(); } }
function remember() { try { sessionStorage.setItem('tripmate.view', ui.view === 'trip' ? state.cur || '' : ''); } catch { /* 사생활 보호 모드 */ } }
function go(view, dir, animate = true) {
  const from = ui.view;
  const run = () => {
    ui.view = view; remember(); renderAll();
    if (view === 'home' && from === 'trip') window.scrollTo(0, ui.homeY || 0);
  };
  if (!animate || from === view || reduceMotion.matches || !document.startViewTransition || document.visibilityState !== 'visible') { run(); return; }
  const root = document.documentElement;
  root.dataset.nav = dir;
  const vt = document.startViewTransition(run);
  vt.finished.finally(() => { if (root.dataset.nav === dir) delete root.dataset.nav; });
}
function openTrip(id, { animate = true } = {}) {
  if (!state.trips.some((t) => t.id === id)) return;
  selectTrip(id);
  ui.tab = 'plan';
  const st = { tm: 'trip', id };
  if (ui.view === 'trip') { history.replaceState(st, ''); go('trip', 'push', false); return; }
  ui.homeY = window.scrollY;
  history.pushState(st, '');
  go('trip', 'push', animate);
}
let navAnim = null;   // 우리가 부른 history.back() 이면 애니메이션 여부, 아니면 null
function goHome({ animate = true } = {}) {
  if (ui.view === 'home') return;
  if (history.state && history.state.tm === 'trip') { navAnim = animate; history.back(); return; }
  history.replaceState({ tm: 'home' }, '');
  go('home', 'pop', animate);
}
function overlayOpen() {
  return (!$('#sheet').hidden && !$('#sheet').classList.contains('closing')) || !$('#menu-layer').hidden || !!viewer || !!$('.as-layer.open');
}
function closeOverlays() {
  if (!$('#menu-layer').hidden) closeMenu();
  const as = $('.as-layer.open'); if (as) as.click();
  if (viewer) closeViewer();
  if (!$('#sheet').hidden && !$('#sheet').classList.contains('closing')) closeSheet();
}
window.addEventListener('popstate', (e) => {
  const s = e.state || {};
  const ours = navAnim !== null;
  // iOS Safari 는 가장자리 스와이프 때 자체 전환을 그리므로 우리 전환은 생략 (hasUAVisualTransition 미지원이면 iOS 에선 생략)
  const anim = ours ? navAnim : (e.hasUAVisualTransition === undefined ? !isIOS : !e.hasUAVisualTransition);
  navAnim = null;
  const toTrip = s.tm === 'trip' && state.trips.some((t) => t.id === s.id);
  // Android 뒤로 버튼: 시트·메뉴·티켓 보기가 떠 있으면 그것만 닫고 여행에 머문다
  if (!ours && ui.view === 'trip' && !toTrip && overlayOpen()) {
    closeOverlays();
    history.pushState({ tm: 'trip', id: state.cur }, '');
    return;
  }
  closeOverlays();
  if (toTrip) {
    if (ui.view !== 'trip') { ui.homeY = window.scrollY; ui.tab = 'plan'; }
    selectTrip(s.id);
    go('trip', 'push', anim);
  } else go('home', 'pop', anim);
});
// 첫 화면은 여행 목록. 같은 탭에서 새로 고침하면 보던 여행으로 돌아간다.
function startNav() {
  const hs = history.state;
  let id = null;
  if (!location.hash.startsWith('#import=')) {
    if (hs && hs.tm === 'trip') id = hs.id;
    else { try { id = sessionStorage.getItem('tripmate.view'); } catch { /* 없음 */ } }
  }
  if (id && state.trips.some((t) => t.id === id)) {
    state.cur = id; ui.view = 'trip';
    if (hs && hs.tm === 'trip') history.replaceState({ tm: 'trip', id }, '');
    else { history.replaceState({ tm: 'home' }, ''); history.pushState({ tm: 'trip', id }, ''); }
  } else {
    ui.view = 'home';
    history.replaceState({ tm: 'home' }, '');
  }
  remember();
  renderAll();
}

/* ---------- 일정 탭 ---------- */
let deferredPrompt = null;
function installKind() {
  if (isStandalone() || localStorage.getItem('tripmate.hideInstall')) return null;
  if (deferredPrompt) return 'android';
  if (isIOS) return 'ios';
  return null;
}
function installCard() {
  const k = installKind();
  if (!k) return '';
  return `<div class="list install"><div class="row">
    <img class="app-ic" src="icons/icon-192.png" alt="">
    <span class="c"><b>홈 화면에 추가</b><small>${k === 'ios' ? 'Safari의 공유 버튼에서 ‘홈 화면에 추가’를 선택하면 앱처럼 쓸 수 있어요.' : '설치하면 앱처럼 바로 열 수 있어요.'}</small></span>
    ${k === 'android' ? '<button class="btn filled capsule" data-a="install" style="min-height:32px;padding:0 14px">설치</button>' : ''}
    <button class="x" data-a="hide-install" aria-label="닫기">${icon('xmark.circle.fill')}</button>
  </div></div>`;
}

function renderPlan() {
  const t = trip();
  const el = $('#tab-plan');
  if (!t) { el.innerHTML = ''; return; }
  const days = tripDays(t);
  const orphans = t.items.filter((x) => !days.includes(x.date));
  const keys = orphans.length ? [...days, 'other'] : days;
  const today = isoDate(new Date());
  if (!keys.includes(ui.day)) ui.day = days.includes(today) ? today : days[0];

  const strip = keys.map((d, i) => {
    const cnt = d === 'other' ? orphans.length : t.items.filter((x) => x.date === d).length;
    const sel = d === ui.day;
    if (d === 'other') {
      return `<button class="day ${sel ? 'sel' : ''}" data-day="other" aria-pressed="${sel}" aria-label="기간 외 일정 ${cnt}개">
        <span class="dw">기타</span><span class="dn">${icon('calendar', '')}</span><span class="dot on"></span></button>`;
    }
    const dt = parseDate(d);
    return `<button class="day ${sel ? 'sel' : ''} ${d === today ? 'today' : ''}" data-day="${d}" aria-pressed="${sel}" aria-label="Day ${i + 1}, ${fmtLongDate(d)}, 일정 ${cnt}개">
      <span class="dw">${WD[dt.getDay()]}</span><span class="dn">${dt.getDate()}</span><span class="dot ${cnt ? 'on' : ''}"></span></button>`;
  }).join('');

  const items = (ui.day === 'other' ? orphans : t.items.filter((x) => x.date === ui.day)).sort(sortItems);
  // 밤 비행처럼 다른 날 도착하는 편은 도착일에도 '도착' 줄로 보여 준다
  const arrivals = ui.day === 'other' ? [] : t.items.filter((x) => x.flight && x.flight.arrDate === ui.day && x.date !== ui.day);
  const entries = [...items.map((x) => ({ x, time: x.time })), ...arrivals.map((x) => ({ x, time: x.flight.arr, arr: true }))]
    .sort((a, b) => (a.time || '99:99').localeCompare(b.time || '99:99'));
  // 번호 = 지도 핀 번호 (dayStops)
  const stops = dayStops(t, ui.day), color = dayColor(t, ui.day);
  const nums = new Map(stops.filter((s) => s.n).map((s) => [s.x.id, s.n]));
  let prev = null;
  const rows = entries.map(({ x, arr }) => {
    if (x.flight) {
      const html = flightRow(x, arr);
      prev = arrivalPoint(x.flight) || prev;
      return html;
    }
    let walk = '';
    if (prev && x.place) {
      const m = distM(prev, x.place);
      walk = m < 30 ? '이전 장소와 같은 곳' : `${m < 3000 ? `도보 ${walkMin(m)}분` : '이동'} · ${fmtDist(m)}`;
    }
    if (x.place) prev = x.place;
    const tm = fmtTime(x.time);
    return `<button class="row item${x.done ? ' done' : ''}" data-item="${esc(x.id)}">
      <span class="tm">${tm ? `<small>${tm.ap}</small><b>${tm.hm}</b>` : '<small>시간</small><b>미정</b>'}</span>
      <span class="c">
        <span class="t">${nums.has(x.id) ? `<span class="no" style="--c:${color}" aria-label="${nums.get(x.id)}번">${nums.get(x.id)}</span>` : x.done ? icon('checkmark.circle.fill', 'ok') : ''}${esc(x.title)}${x.done && nums.has(x.id) ? icon('checkmark.circle.fill', 'ok') : ''}${tkBadge(x)}</span>
        ${x.place ? `<span class="s">${icon('mappin')}<span>${esc(x.place.name)}</span></span>` : ''}
        ${x.memo ? `<span class="m">${esc(x.memo.split('\n')[0])}</span>` : ''}
        ${walk ? `<span class="w">${icon('figure.walk')}${walk}</span>` : ''}
      </span>
      ${icon('chevron.right', 'chev')}
    </button>`;
  }).join('');

  const di = days.indexOf(ui.day);
  // 동선 요약: 장소 수 · 총 이동 거리 · 지도 · 동선 추천 · 되돌리기
  const places = stops.filter((s) => s.n).length, total = stopsDist(stops);
  const undo = ui.routeUndo && ui.routeUndo.tripId === t.id && ui.routeUndo.day === ui.day;
  const routeBar = places >= 2 || undo ? `<div class="list route">
      <div class="row route-bar">
        <span class="rb-ic" style="--c:${color}">${icon('route')}</span>
        <span class="c"><b>장소 ${places}곳${total >= 30 ? ` · 이동 ${fmtDist(total)}` : ''}</b><small>번호는 지도에 찍히는 방문 순서예요</small></span>
        <button class="btn tinted sm" data-a="route-map">${icon('map')}지도</button>
      </div>
      ${canOptimize(t, ui.day) ? `<button class="row tint" data-a="optimize">${icon('sparkles', 'lead')}<span class="c"><span>동선 추천</span><small>이동 거리가 가장 짧은 순서로 정리해요</small></span>${icon('chevron.right', 'chev')}</button>` : ''}
      ${undo ? `<button class="row tint" data-a="route-undo">${icon('arrow.uturn', 'lead')}동선 추천 전 순서로 되돌리기</button>` : ''}
    </div>` : '';
  el.innerHTML = `
    <div class="lt">
      <button class="lt-btn" data-a="trip-menu" aria-haspopup="menu"><span>${esc(t.name)}</span>${icon('chevron.down')}</button>
      <p class="lt-sub">${fmtRange(t, true)} · ${days.length}일</p>
    </div>
    ${departCards(t)}
    ${gNote()}
    ${ui.updUndo && ui.updUndo.tripId === t.id ? `<div class="list"><button class="row tint" data-a="upd-undo">${icon('arrow.uturn', 'lead')}<span class="c"><span>업데이트 전 일정으로 되돌리기</span><small>방금 반영한 일정 변경을 취소해요</small></span></button></div>` : ''}
    <div class="strip-wrap" id="strip-wrap"><div class="daystrip" id="daystrip" role="group" aria-label="날짜 선택">${strip}</div></div>
    <div class="section-head prominent">
      <span class="h">${ui.day === 'other' ? '기간 외 일정' : `Day ${di + 1}`}</span>
      <span class="s">${ui.day === 'other' ? '여행 기간 밖의 날짜' : fmtLongDate(ui.day)}</span>
    </div>
    ${routeBar}
    <div class="list">${rows}<button class="row add" data-a="add">${icon('plus.circle.fill')}일정 추가</button><button class="row add" data-a="add-flight">${icon('airplane')}항공편 추가</button></div>
    ${entries.length ? '' : '<p class="section-foot">이 날은 아직 일정이 없어요. 일정이나 항공편을 추가하거나 Claude로 일정을 채워 보세요.</p>'}`;
  const sel = el.querySelector('.day.sel');
  if (sel) sel.scrollIntoView({ inline: 'center', block: 'nearest' });
}

$('#tab-plan').addEventListener('click', (e) => {
  const day = e.target.closest('[data-day]');
  if (day) { ui.day = day.dataset.day; haptic(); renderPlan(); onScroll(); return; }
  const it = e.target.closest('[data-item]');
  if (it) { const x = findItem(it.dataset.item); if (x) openItemDetail(x); return; }
  const b = e.target.closest('[data-a]');
  if (!b) return;
  switch (b.dataset.a) {
    case 'add': editItem(null); break;
    case 'add-flight': editFlight(null); break;
    case 'gate': { const x = findItem(b.dataset.id); if (x) gateSheet(x); break; }
    case 'boarding': { const tk = TK.forItem(b.dataset.id)[0]; if (tk) openViewer(tk.id); break; }
    case 'trip-menu': tripMenu(b); break;
    case 'optimize': optimizeSheet(ui.day); break;
    case 'route-undo': undoRoute(); break;
    case 'upd-undo': undoUpdate(); break;
    case 'route-map': ui.mapAll = false; ui.mapSel = null; switchTab('map'); break;
  }
});

/* ---------- 일정 상세 (캘린더 이벤트 / 지도 장소 카드 스타일) ---------- */
function openItemDetail(it) {
  if (it.flight) { openFlightDetail(it); return; }
  const t = trip();
  const di = dayIndex(t, it.date);
  const tm = fmtTime(it.time);
  const meta = [di >= 0 ? `Day ${di + 1}` : '기간 외', fmtLongDate(it.date), tm ? `${tm.ap} ${tm.hm}` : ''].filter(Boolean).join(' · ');
  openSheet({
    left: cancelBtn('닫기'),
    right: '<button class="nav-btn" id="d-edit">편집</button>',
    body: `
      <div class="detail-head"><h2>${esc(it.title)}</h2><p>${esc(meta)}</p></div>
      <div class="tiles">
        ${it.place ? `<button class="tile primary" id="d-nav">${icon('directions')}길찾기</button>
          <button class="tile" id="d-near">${icon('fork.knife')}주변 추천</button>
          <button class="tile" id="d-map">${icon('map')}지도</button>` : ''}
        <button class="tile" id="d-done">${icon(it.done ? 'arrow.uturn' : 'checkmark.circle')}${it.done ? '완료 취소' : '완료'}</button>
      </div>
      ${it.place || it.memo ? `<div class="list">
        ${it.place ? `<div class="row info"><span class="k">장소</span><span class="v">${esc(it.place.name)}${it.place.address ? `<small>${esc(it.place.address)}</small>` : ''}</span></div>` : ''}
        ${it.memo ? `<div class="row info"><span class="k">메모</span><span class="v">${esc(it.memo)}</span></div>` : ''}
      </div>` : ''}
      ${ticketSection(it)}
      <div class="list"><button class="row destructive" id="d-del">일정 삭제</button></div>`,
    onMount: (body) => {
      $('#d-edit').onclick = () => editItem(it);
      $('[data-a="add-tk"]', body).onclick = () => addTicket({ itemId: it.id });
      $('#d-done').onclick = () => {
        it.done = !it.done; save(); haptic(); renderPlan(); openItemDetail(it);
        toast(it.done ? '완료로 표시했어요' : '완료를 취소했어요');
      };
      $('#d-del').onclick = () => deleteItem(it, '이 일정을 삭제할까요?', '일정 삭제');
      if (!it.place) return;
      $('#d-nav').onclick = () => openNav(it.place, it.place.name);
      $('#d-map').onclick = () => { closeSheet(); ui.focus = { lat: it.place.lat, lon: it.place.lon }; ui.day = it.date; ui.mapAll = false; ui.mapSel = it.id; switchTab('map'); };
      $('#d-near').onclick = () => {
        closeSheet();
        ui.origin = it.id;
        ui.cat = suggestCat(it.time ? (parseInt(it.time, 10) + 1) % 24 : new Date().getHours());
        switchTab('near');
        search();
      };
    },
  });
}

function openNav(p, name) {
  actionSheet({
    title: name || '길찾기',
    message: '사용할 지도 앱을 선택하세요',
    actions: navOptions(p, name).map((o) => ({ label: o.label, href: o.url })),
  });
}

/* ---------- 항공편 ---------- */
const toMin = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const fromMin = (m) => `${pad(Math.floor((((m % 1440) + 1440) % 1440) / 60))}:${pad((((m % 1440) + 1440) % 1440) % 60)}`;
function fmtStamp(ms) {
  const d = new Date(ms), tm = fmtTime(`${pad(d.getHours())}:${pad(d.getMinutes())}`);
  return `${isoDate(d) === isoDate(new Date()) ? '오늘' : fmtDate(isoDate(d))} ${tm.ap} ${tm.hm}`;
}
const shiftLabel = (n) => (n ? ` (${n > 0 ? '+' : '−'}${Math.abs(n)}일)` : '');
function tkBadge(x) {
  const n = TK.forItem(x.id).length;
  return n ? `<span class="tkb" role="img" aria-label="티켓 ${n}장">${icon('ticket')}</span>` : '';
}
// 일정 목록의 항공편 줄. arr=true 이면 도착일에 보이는 '도착' 줄
function flightRow(x, arr = false) {
  const f = x.flight;
  const tm = fmtTime(arr ? f.arr : x.time), ta = fmtTime(f.arr);
  const dt = depTerm(f), at = arrTerm(f);
  const dur = flightMinutes(x), sh = dayShift(x);
  const air = airlineOf(f.no);
  const sub = arr
    ? [f.no, `${apName(f.to)}${at ? ` ${at}` : ''} 도착`].join(' · ')
    : [f.no, air, dt ? `${apName(f.from)} ${dt}` : '', f.gate ? `게이트 ${f.gate}` : ''].filter(Boolean).join(' · ');
  const third = arr ? `${fmtDate(x.date)} 출발한 편`
    : ta ? `도착 ${ta.ap} ${ta.hm}${shiftLabel(sh)}${dur ? ` · ${fmtDur(dur)}` : ''}` : '도착 시각 미정';
  return `<button class="row item flight${x.done ? ' done' : ''}" data-item="${esc(x.id)}">
    <span class="tm">${tm ? `<small>${tm.ap}</small><b>${tm.hm}</b>` : '<small>시간</small><b>미정</b>'}</span>
    <span class="c">
      <span class="t">${x.done ? icon('checkmark.circle.fill', 'ok') : icon('airplane', 'fl')}${arr ? '도착 · ' : ''}${esc(apName(f.from))} → ${esc(apName(f.to))}${tkBadge(x)}</span>
      <span class="s"><span>${esc(sub)}</span></span>
      <span class="w">${icon('clock')}${esc(third)}</span>
    </span>
    ${icon('chevron.right', 'chev')}
  </button>`;
}

// 오늘·내일 출발하는 항공편 카드: 게이트 · 탑승권 · 주차대행을 한 번에
function departCards(t) {
  const today = isoDate(new Date());
  return upcomingFlights(t, 1).slice(0, 2).map((x) => {
    const f = x.flight, isToday = x.date === today;
    const dt = depTerm(f), tm = fmtTime(x.time);
    const valet = f.from === 'ICN' ? VALET[dt] : null;
    const hasTk = TK.forItem(x.id).length > 0;
    const msg = f.gate
      ? (f.gateAt ? `게이트 정보 ${fmtStamp(f.gateAt)} 업데이트 · 바뀔 수 있으니 공항 안내도 확인하세요` : '게이트는 바뀔 수 있으니 공항 안내도 확인하세요')
      : (isToday ? '탑승 게이트가 아직 없어요. ‘게이트 확인’으로 찾아 입력해 두세요.' : '게이트는 보통 출발 당일에 정해져요. 내일 다시 확인하세요.');
    return `<div class="list depart${isToday ? ' today' : ''}">
      <button class="row dep-head" data-item="${esc(x.id)}">
        <span class="sq" style="--c:var(--accent-fill)">${icon('airplane')}</span>
        <span class="c"><b>${isToday ? '오늘' : '내일'} 출발 · ${esc(f.no)}</b>
          <small>${esc(apName(f.from))}${dt ? ` ${esc(dt)}` : ''} → ${esc(apName(f.to))}<br>${tm ? `${tm.ap} ${tm.hm} 출발` : '출발 시각 미정'}${airlineOf(f.no) ? ` · ${esc(airlineOf(f.no))}` : ''}</small></span>
        <span class="gate${f.gate ? ' on' : ''}"><small>게이트</small><b>${esc(f.gate || '미정')}</b></span>
      </button>
      <div class="row dep-acts">
        <span class="dep-msg">${esc(msg)}</span>
        <span class="dep-btns">
          <button class="btn tinted capsule sm" data-a="gate" data-id="${esc(x.id)}">${icon('refresh')}게이트 확인</button>
          ${hasTk ? `<button class="btn tinted capsule sm" data-a="boarding" data-id="${esc(x.id)}">${icon('ticket')}탑승권</button>` : ''}
          ${valet ? `<a class="btn tinted capsule sm" href="${esc(valet.url)}" target="_blank" rel="noopener">${icon('car')}주차대행</a>` : ''}
        </span>
      </div>
    </div>`;
  }).join('');
}

function ticketSection(it) {
  const tks = TK.forItem(it.id);
  return `<div class="section-head">티켓</div>
    <div class="list">${tks.map((m) => ticketRow(m)).join('')}
      <button class="row tint" data-a="add-tk">${icon('plus.circle.fill', 'lead')}<span class="c"><span>티켓 추가</span></span><small class="aside">QR 이미지 · PDF</small></button></div>`;
}

// 항공편 상세: 탑승권 모양 요약 + 게이트 확인 + 인천공항 주차대행
function openFlightDetail(it) {
  const t = trip();
  const f = it.flight;
  const di = dayIndex(t, it.date);
  const dt = depTerm(f), at = arrTerm(f);
  const td = fmtTime(it.time), ta = fmtTime(f.arr);
  const dur = flightMinutes(it), sh = dayShift(it);
  const tks = TK.forItem(it.id);
  const meta = [airlineOf(f.no), f.no, di >= 0 ? `Day ${di + 1}` : '기간 외', fmtLongDate(it.date)].filter(Boolean).join(' · ');
  const end = (code, time, term, right) => `<div class="bp-end${right ? ' r' : ''}">
      <span class="code">${esc(code || '———')}</span><span class="nm">${esc(apName(code))}</span>
      <b class="tm">${time ? `${time.ap} ${time.hm}` : '시간 미정'}${right && sh ? `<sup>${sh > 0 ? '+' : '−'}${Math.abs(sh)}</sup>` : ''}</b>
      <small>${term ? `터미널 ${esc(term)}` : '&nbsp;'}</small></div>`;

  let valet = '';
  if (f.from === 'ICN') {
    const v = VALET[dt];
    const ret = returnToICN(t, it);
    const rt = ret ? arrTerm(ret.flight) : '';
    let by = '';
    if (it.time) { const m = toMin(it.time) - 180; const bt = fmtTime(fromMin(m)); by = `${m < 0 ? '전날 ' : ''}${bt.ap} ${bt.hm}`; }
    valet = `<div class="section-head"><span>인천공항 주차대행 · ${dt === 'T2' ? '제2' : '제1'}여객터미널</span></div>
      <div class="list">
        <a class="row link" href="${esc(v.url)}" target="_blank" rel="noopener" id="d-valet">${icon('car', 'lead tint')}<span class="c"><span>공식 주차대행 예약</span><small>접수: ${esc(v.where)}</small></span>${icon('arrow.up.right', 'chev')}</a>
        ${ret && rt !== dt ? `<div class="row note">${icon('exclamation.triangle', 'lead warn')}<span class="c"><span>귀국편 ${esc(ret.flight.no)}은 ${rt} 도착이에요</span><small>주차대행 차량은 맡긴 ${dt}에서만 찾을 수 있어요. 도착 후 터미널 간 무료 셔틀버스로 ${dt}까지 이동하세요.</small></span></div>` : ''}
      </div>
      <p class="section-foot">예약 필수이며 현장 접수는 안 돼요.${by ? ` 출발 3시간 전(${by})쯤 맡기도록 예약하면 여유 있어요.` : ''} 요금·운영 시간은 공식 페이지에서 확인하세요.</p>`;
  } else if (f.to === 'ICN') {
    const out = t.items.filter((x) => x.flight && x.flight.from === 'ICN' && sortItems(x, it) < 0).sort(sortItems).pop();
    if (out) {
      const ot = depTerm(out.flight);
      valet = `<div class="section-head">주차대행 차량 찾기</div>
        <div class="list"><a class="row link" href="${esc(VALET[ot].url)}" target="_blank" rel="noopener">${icon('car', 'lead tint')}<span class="c"><span>${ot} 주차대행에서 차량 인수</span>
          <small>${at !== ot ? `이 편은 ${at}에 도착해요. 출국 때 ${ot}에 차를 맡겼다면 터미널 간 셔틀버스로 이동하세요.` : `출국 때 ${ot}에 맡긴 차량은 같은 터미널에서 찾아요.`}</small></span>${icon('arrow.up.right', 'chev')}</a></div>`;
    }
  }

  openSheet({
    left: cancelBtn('닫기'),
    right: '<button class="nav-btn" id="d-edit">편집</button>',
    large: true,
    body: `
      <div class="detail-head"><h2>${esc(apName(f.from))} → ${esc(apName(f.to))}</h2><p>${esc(meta)}</p></div>
      <div class="list board">
        <div class="bp">${end(f.from, td, dt, false)}
          <div class="bp-mid">${icon('airplane')}<small>${dur ? fmtDur(dur) : ''}</small></div>
          ${end(f.to, ta, at, true)}</div>
        <div class="bp-row">
          <div><small>게이트</small><b class="${f.gate ? '' : 'dim'}">${esc(f.gate || '미정')}</b></div>
          <div><small>좌석</small><b class="${f.seat ? '' : 'dim'}">${esc(f.seat || '—')}</b></div>
          <div><small>예약번호</small><b class="${f.pnr ? '' : 'dim'}">${esc(f.pnr || '—')}</b></div>
        </div>
      </div>
      <p class="section-foot">${f.gateAt ? `게이트 ${fmtStamp(f.gateAt)} 업데이트. ` : ''}${f.status ? `운항 상태: ${esc(f.status)}. ` : ''}시각은 각 공항의 현지 시각이에요.${f.from === 'ICN' || f.to === 'ICN' ? ' 공동운항편은 실제 운항 항공사의 터미널을 이용해요.' : ''}</p>
      <div class="tiles">
        <button class="tile primary" id="d-gate">${icon('refresh')}게이트 확인</button>
        ${it.place ? `<button class="tile" id="d-nav">${icon('directions')}공항 길찾기</button>` : ''}
        <button class="tile" id="d-tk">${icon('ticket')}${tks.length ? '탑승권' : '티켓 추가'}</button>
        <button class="tile" id="d-done">${icon(it.done ? 'arrow.uturn' : 'checkmark.circle')}${it.done ? '완료 취소' : '완료'}</button>
      </div>
      ${valet}
      ${ticketSection(it)}
      ${it.memo ? `<div class="list"><div class="row info"><span class="k">메모</span><span class="v">${esc(it.memo)}</span></div></div>` : ''}
      <div class="list"><button class="row destructive" id="d-del">항공편 삭제</button></div>`,
    onMount: (body) => {
      $('#d-edit').onclick = () => editFlight(it);
      $('#d-gate').onclick = () => gateSheet(it);
      if (it.place) $('#d-nav').onclick = () => openNav(it.place, it.place.name);
      $('#d-tk').onclick = () => (tks.length ? openViewer(tks[0].id) : addTicket({ itemId: it.id }));
      $('[data-a="add-tk"]', body).onclick = () => addTicket({ itemId: it.id });
      $('#d-done').onclick = () => {
        it.done = !it.done; save(); haptic(); renderPlan(); openFlightDetail(it);
        toast(it.done ? '완료로 표시했어요' : '완료를 취소했어요');
      };
      $('#d-del').onclick = () => deleteItem(it, '이 항공편을 삭제할까요?', '항공편 삭제');
    },
  });
}

async function deleteItem(it, message, label) {
  const t = trip();
  if (!(await confirmDestructive(message, label))) return;
  t.items = t.items.filter((x) => x.id !== it.id);
  if (ui.origin === it.id) ui.origin = 'gps';
  TK.unlinkItem(it.id).catch(() => {});
  save(); closeSheet(); refreshView();
  toast(label === '항공편 삭제' ? '항공편을 삭제했어요' : '일정을 삭제했어요');
}

const segHTML = (opts, v) => {
  const i = Math.max(0, opts.findIndex(([val]) => val === v));
  return `<div class="seg wide" role="radiogroup" style="--n:${opts.length};--i:${i}">${opts.map(([val, l]) => `<button type="button" role="radio" data-v="${val}" aria-checked="${val === v}">${l}</button>`).join('')}</div>`;
};
const iata = (v) => { const s = String(v || '').trim().toUpperCase(); return /^[A-Z]{3}$/.test(s) ? s : ''; };

// opts.flight: 항공권에서 읽은 값(확인용으로 미리 채움) · opts.prep: 함께 보관할 항공권 파일
function editFlight(item, preset = {}, opts = {}) {
  const t = trip();
  if (!t) return;
  const isNew = !item;
  const days = tripDays(t);
  const f0 = item ? { ...item.flight } : { no: '', from: 'ICN', to: '', arr: '', arrDate: '', term: '', arrTerm: '', gate: '', gateAt: 0, status: '', seat: '', pnr: '', ...(opts.flight || {}) };
  const d = { date: item ? item.date : (days.includes(ui.day) ? ui.day : days[0]), time: item ? item.time : '', memo: item ? item.memo : '', ...preset };
  const shift0 = f0.arrDate ? Math.round((parseDate(f0.arrDate) - parseDate(d.date)) / 86400000) : 0;
  const dateOpts = days.map((x, i) => `<option value="${x}" ${x === d.date ? 'selected' : ''}>Day ${i + 1} · ${fmtDate(x)}</option>`).join('')
    + (days.includes(d.date) ? '' : `<option value="${esc(d.date)}" selected>기간 외 (${esc(d.date)})</option>`);
  const side0 = f0.from === 'ICN' ? 'dep' : f0.to === 'ICN' ? 'arr' : '';
  const t0 = side0 === 'dep' ? f0.term : side0 === 'arr' ? f0.arrTerm : '';
  let term = t0 === 'T1' || t0 === 'T2' ? t0 : 'auto';
  const codeIn = (id, v, ph) => `<input class="pill-input code" id="${id}" value="${esc(v)}" maxlength="3" placeholder="${ph}" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="next">`;

  openSheet({
    title: isNew ? '항공편 추가' : '항공편 편집',
    left: cancelBtn(),
    right: `<button class="nav-btn strong" id="f-save" ${parseFlightNo(f0.no) ? '' : 'disabled'}>${isNew ? '추가' : '완료'}</button>`,
    large: true,
    body: `
      ${isNew && opts.flight ? `<p class="scan-note">${icon('doc.viewfinder')}<span>항공권에서 읽은 내용이에요. 맞는지 확인하고 추가해 주세요.${opts.prep ? ' 항공권 파일은 이 항공편의 티켓으로 함께 보관돼요.' : ''}</span></p>` : ''}
      ${isNew && !opts.flight ? `<div class="list"><button class="row tint" data-a="scan">${icon('doc.viewfinder', 'lead')}<span class="c"><span>항공권 사진·PDF로 채우기</span><small>e티켓·탑승권 캡처, 예약 확인 메일</small></span></button></div>` : ''}
      <div class="list"><div class="row field"><input id="f-no" class="upper" value="${esc(f0.no)}" placeholder="편명 (예: KE703, 7C1101)" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="편명"></div></div>
      <p class="section-foot" id="f-air"></p>
      <div class="list">
        <label class="row kv"><span>출발 공항</span><span class="ap"><small id="f-from-n"></small>${codeIn('f-from', f0.from, 'ICN')}</span></label>
        <label class="row kv"><span>도착 공항</span><span class="ap"><small id="f-to-n"></small>${codeIn('f-to', f0.to, 'NRT')}</span></label>
      </div>
      <p class="section-foot">공항은 영문 3자리 코드로 입력해요 (인천 ICN, 김포 GMP, 나리타 NRT, 간사이 KIX).</p>
      <div class="list">
        <label class="row kv"><span>출발 날짜</span><select class="pill-input" id="f-date">${dateOpts}</select></label>
        <label class="row kv"><span>출발 시각</span><input type="time" class="pill-input" id="f-dep" value="${esc(d.time)}"></label>
        <label class="row kv"><span>도착 시각</span><input type="time" class="pill-input" id="f-arr" value="${esc(f0.arr)}"></label>
        <label class="row kv"><span>도착 날짜</span><select class="pill-input" id="f-shift">${[[0, '출발일과 같은 날'], [1, '다음 날 (+1)'], [2, '이틀 뒤 (+2)'], [-1, '전날 (−1)']].map(([v, l]) => `<option value="${v}" ${v === shift0 ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      </div>
      <div id="f-term-box"></div>
      <div class="list">
        <label class="row kv"><span>게이트</span><input class="pill-input upper" id="f-gate" value="${esc(f0.gate)}" placeholder="미정" maxlength="8" autocomplete="off" autocapitalize="characters"></label>
        <label class="row kv"><span>좌석</span><input class="pill-input upper" id="f-seat" value="${esc(f0.seat)}" placeholder="선택" maxlength="8" autocomplete="off" autocapitalize="characters"></label>
        <label class="row kv"><span>예약번호</span><input class="pill-input upper" id="f-pnr" value="${esc(f0.pnr)}" placeholder="선택" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>
      </div>
      <div class="list"><div class="row field"><textarea id="f-memo" rows="3" placeholder="메모 (수하물, 체크인 마감, 라운지 등)">${esc(d.memo)}</textarea></div></div>
      ${isNew ? '<p class="section-foot" style="margin-top:-12px">시각을 모르면 비워 두고 저장한 뒤, 항공편의 ‘게이트 확인’에서 Claude로 찾아 채울 수 있어요.</p>'
        : '<div class="list"><button class="row destructive" id="f-del">항공편 삭제</button></div>'}`,
    onMount: () => {
      const noEl = $('#f-no'), fromEl = $('#f-from'), toEl = $('#f-to'), box = $('#f-term-box');
      let lastSide = null, lastAuto = null;
      const sync = () => {
        const p = parseFlightNo(noEl.value);
        const from = iata(fromEl.value), to = iata(toEl.value);
        const side = from === 'ICN' ? 'dep' : to === 'ICN' ? 'arr' : '';
        const auto = icnAutoTerm(noEl.value);
        const air = p ? AIRLINES[p.code] : '';
        $('#f-air').textContent = p
          ? `${air || `항공사 코드 ${p.code}`} ${p.no}${side ? ` · 인천 ${auto === 'T2' ? '제2' : '제1'}여객터미널 (운항 항공사 기준)` : ''}`
          : noEl.value.trim() ? '편명은 항공사 코드 2자리와 숫자예요 (예: KE703, OZ102, 7C1101).' : '탑승권이나 예약 확인 메일에 있는 편명을 입력하세요.';
        $('#f-from-n').textContent = from ? (airport(from) ? airport(from).name : '목록에 없는 공항') : '';
        $('#f-to-n').textContent = to ? (airport(to) ? airport(to).name : '목록에 없는 공항') : '';
        $('#f-save').disabled = !p;
        if (side !== lastSide || auto !== lastAuto) {
          lastSide = side; lastAuto = auto;
          box.innerHTML = side ? `<div class="section-head">인천공항 ${side === 'dep' ? '출발' : '도착'} 터미널</div>
            <div class="list"><div class="row seg-cell">${segHTML([['auto', `자동 (${auto})`], ['T1', 'T1'], ['T2', 'T2']], term)}</div></div>
            <p class="section-foot">대한항공·아시아나·진에어·에어부산·에어서울과 델타·에어프랑스·KLM 등 14개 항공사는 제2터미널, 그 밖의 항공사는 제1터미널이에요. 탑승권에 적힌 터미널이 다르면 직접 골라 주세요.</p>` : '';
        }
      };
      sync();
      [noEl, fromEl, toEl].forEach((el) => el.addEventListener('input', sync));
      box.addEventListener('click', (e) => {
        const b = e.target.closest('[data-v]');
        if (!b) return;
        term = b.dataset.v; haptic();
        const seg = b.parentElement;
        seg.style.setProperty('--i', [...seg.children].indexOf(b));
        [...seg.children].forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      });
      if (isNew && !opts.flight) setTimeout(() => noEl.focus(), 350);
      const sc = $('#sheet-body [data-a="scan"]');
      if (sc) sc.onclick = scanFlight;
      $('#f-save').onclick = async () => {
        const p = parseFlightNo(noEl.value);
        if (!p) return;
        const from = iata(fromEl.value), to = iata(toEl.value);
        if (!from || !to) { toast('출발·도착 공항 코드를 3자리로 입력해 주세요', 'err'); return; }
        if (from === to) { toast('출발 공항과 도착 공항이 같아요', 'err'); return; }
        const date = $('#f-date').value, shift = +$('#f-shift').value;
        const side = from === 'ICN' ? 'dep' : to === 'ICN' ? 'arr' : '';
        const pick = term === 'auto' ? '' : term;
        const gate = $('#f-gate').value.trim().toUpperCase();
        const f = normFlight({
          no: p.no, from, to, arr: $('#f-arr').value, arrDate: shift ? addDays(date, shift) : '',
          term: side === 'dep' ? pick : from === f0.from ? f0.term : '',
          arrTerm: side === 'arr' ? pick : to === f0.to ? f0.arrTerm : '',
          gate, seat: $('#f-seat').value, pnr: $('#f-pnr').value,
          status: p.no === f0.no && date === d.date ? f0.status : '',
        });
        f.gateAt = !gate ? 0 : gate !== f0.gate ? Date.now() : f0.gateAt;
        const data = { date, time: $('#f-dep').value, title: flightTitle(f), memo: $('#f-memo').value.trim(), place: flightPlace(f), flight: f };
        const id = isNew ? uid() : item.id;
        if (isNew) t.items.push({ id, done: false, ...data });
        else Object.assign(item, data);
        ui.day = date;
        save(); closeSheet();
        let kept = true;
        if (isNew && opts.prep) kept = await TK.save(opts.prep, { tripId: t.id, itemId: id, name: `${f.no} ${opts.kind || '항공권'}` }).then(() => true, () => false);
        if (ui.tab !== 'plan') switchTab('plan'); else renderPlan();
        toast(!kept ? '항공편은 추가했지만 항공권 파일은 저장하지 못했어요' : isNew ? '항공편을 추가했어요' : '저장했어요', kept ? 'ok' : 'err');
      };
      if (!isNew) $('#f-del').onclick = () => deleteItem(item, '이 항공편을 삭제할까요?', '항공편 삭제');
    },
  });
}

/* ---------- 항공권으로 추가: 사진·캡처·PDF·예약 메일에서 항공편 읽기 ----------
   탑승권 바코드 + 글자 인식은 모두 기기 안에서(scan.js). 찾은 항공편을 고르고 한 번에 추가하거나, 눌러서 확인·수정 후 추가 */
let scanCtx = null;
function scanFlight() {
  const t = trip();
  if (!t) { toast('먼저 여행을 만들어 주세요', 'err'); return; }
  const st = { tripId: t.id, ref: t.start || isoDate(new Date()), mode: 'idle', prep: null, flights: [], on: [], keep: true, how: '', step: '', pct: null, url: '', text: '' };
  scanCtx = st;
  openSheet({
    title: '항공권으로 추가',
    left: cancelBtn(),
    right: '<button class="nav-btn strong" id="s-save" disabled>추가</button>',
    large: true,
    body: '<div id="s-body"></div>',
    onMount: () => {
      st.tok = sheetToken;
      renderScan(st);
      const body = $('#s-body');
      body.addEventListener('click', (e) => {
        const b = e.target.closest('[data-a]');
        if (!b || b.disabled) return;
        const k = +(b.closest('[data-k]') || {}).dataset?.k;
        switch (b.dataset.a) {
          case 'pick': $('#flight-file').click(); break;
          case 'paste': st.run = (st.run || 0) + 1; st.mode = 'text'; st.flights = []; st.on = []; st.prep = null; renderScan(st); setTimeout(() => $('#s-text') && $('#s-text').focus(), 50); break;
          case 'toggle': st.on[k] = !st.on[k]; haptic(); renderScanResults(st); break;
          case 'edit': {
            const f = st.flights[k];
            const t2 = trip();
            const days = t2 ? tripDays(t2) : [];
            const date = f.date || (days.includes(ui.day) ? ui.day : days[0]);
            editFlight(null, { date, time: f.dep || '' }, {
              flight: { no: f.no, from: f.from || (f.to === 'ICN' ? '' : 'ICN'), to: f.to, arr: f.arr, arrDate: f.arrDate, term: f.term, gate: f.gate, seat: f.seat, pnr: f.pnr },
              prep: st.keep && st.flights.length === 1 ? st.prep : null, kind: /barcode/.test(st.how) ? '탑승권' : '항공권',
            });
            break;
          }
          case 'manual': editFlight(null); break;
          default:
        }
      });
      body.addEventListener('change', (e) => { if (e.target.id === 's-keep') st.keep = e.target.checked; });
      body.addEventListener('input', (e) => {
        if (e.target.id !== 's-text') return;
        st.text = e.target.value;
        clearTimeout(st.tm);
        st.tm = setTimeout(() => {
          st.flights = SCAN.fromText(st.text, st.ref);
          st.on = st.flights.map((f) => !!(f.from && f.to));
          st.how = 'text';
          renderScanResults(st);
        }, 250);
      });
      $('#s-save').onclick = () => addScanned(st);
    },
  });
}
$('#flight-file').addEventListener('change', (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f && scanCtx && scanCtx.tok === sheetToken) runScan(scanCtx, f);
});
async function runScan(st, file) {
  if (st.url) URL.revokeObjectURL(st.url);
  const isImg = /^image\//.test(file.type) || /\.(jpe?g|png|gif|webp|heic|heif)$/i.test(file.name || '');
  const run = (st.run || 0) + 1;   // 읽는 도중 다른 파일을 고르면 앞의 결과는 버린다
  const live = () => st.tok === sheetToken && st.run === run;
  Object.assign(st, { run, mode: 'reading', prep: null, flights: [], on: [], how: '', step: '파일을 여는 중', pct: null, url: isImg ? URL.createObjectURL(file) : '', err: '' });
  renderScan(st);
  try {
    const r = await SCAN.read(file, {
      ref: st.ref,
      onStep: (txt, p) => { if (!live()) return; st.step = txt; st.pct = p; scanStep(st); },
    });
    if (!live()) return;
    Object.assign(st, { mode: 'done', prep: r.prep, flights: r.flights, how: r.how, on: r.flights.map((f) => !!(f.from && f.to)) });
    if (r.flights.length) haptic();
  } catch (e) {
    if (!live()) return;
    Object.assign(st, { mode: 'error', err: (e && e.message) || '파일을 읽지 못했어요' });
  }
  renderScan(st);
}
function scanStep(st) {
  const el = $('#s-step');
  if (!el) return;
  el.textContent = st.step + (st.pct != null ? ` ${Math.round(st.pct * 100)}%` : '…');
  const bar = $('#s-bar');
  if (bar) { bar.hidden = st.pct == null; bar.style.setProperty('--p', `${Math.round((st.pct || 0) * 100)}%`); }
}
function renderScan(st) {
  const el = $('#s-body');
  if (!el) return;
  const t = trip();
  const preview = st.mode === 'reading' || st.mode === 'done' || st.mode === 'error'
    ? `<div class="scan-prev">
        ${st.url ? `<img class="th" src="${esc(st.url)}" alt="고른 항공권">` : st.prep && st.prep.thumb ? `<img class="th" src="${esc(st.prep.thumb)}" alt="고른 항공권">` : `<span class="th">${icon('doc')}</span>`}
        <div class="st">${st.mode === 'reading'
          ? `<span class="row-ln">${spinner()}<span id="s-step" aria-live="polite"></span></span><span class="bar" id="s-bar" hidden><i></i></span>`
          : st.mode === 'error' ? `<span class="err">${icon('exclamation.circle')}${esc(st.err)}</span>`
          : `<b>${st.flights.length ? `항공편 ${st.flights.length}개를 찾았어요` : '항공편을 찾지 못했어요'}</b><span>${esc({ barcode: '탑승권 바코드로 읽었어요', 'barcode+ocr': '탑승권 바코드와 글자로 읽었어요', 'barcode+pdf': '탑승권 바코드와 PDF 글자로 읽었어요', pdf: 'PDF의 글자로 읽었어요', ocr: '사진 속 글자로 읽었어요' }[st.how] || '')}</span>`}
        </div>
      </div>` : '';
  const sources = `<div class="list scan-src">
      <button class="row" data-a="pick"><span class="sq" style="--c:#0071EC">${icon('photo')}</span><span class="c"><span>${st.mode === 'idle' || st.mode === 'text' ? '사진·캡처·PDF 고르기' : '다른 파일 고르기'}</span><small>e티켓 확인서, 탑승권(바코드), 예약 화면 캡처</small></span>${icon('chevron.right', 'chev')}</button>
      ${st.mode === 'text' ? '' : `<button class="row" data-a="paste"><span class="sq" style="--c:#5856D6">${icon('doc.on.clipboard')}</span><span class="c"><span>예약 메일·문자 붙여넣기</span><small>복사한 글에서 편명·공항·날짜·시각을 찾아요</small></span>${icon('chevron.right', 'chev')}</button>`}
    </div>`;
  const textBox = st.mode === 'text'
    ? `<div class="list"><div class="row field"><textarea id="s-text" rows="6" placeholder="예약 확인 메일이나 문자의 내용을 붙여넣으세요.&#10;예) KE703 인천(ICN) → 나리타(NRT) 2026.12.14 09:05 11:30" aria-label="예약 내용">${esc(st.text)}</textarea></div></div>` : '';
  el.innerHTML = `${preview}${textBox}<div id="s-res"></div>
    ${st.mode === 'idle' ? `<p class="scan-intro">항공권 사진이나 PDF를 고르면 편명·출발/도착 공항·날짜·시각·좌석을 읽어서 일정에 넣어 줘요. 왕복 항공권은 두 편을 한 번에 넣을 수 있어요.</p>` : ''}
    ${sources}
    <p class="section-foot">사진과 PDF는 이 기기 안에서만 읽고 어디에도 보내지 않아요. 사진 글자 인식은 처음 한 번 도구(약 8MB)를 내려받아요.</p>`;
  if (st.mode === 'reading') scanStep(st);
  renderScanResults(st);
  if (!t) $('#s-save').disabled = true;
}
function renderScanResults(st) {
  const box = $('#s-res'), t = trip();
  if (!box || !t) return;
  const days = tripDays(t);
  const fallbackDay = days.includes(ui.day) ? ui.day : days[0];
  let html = '';
  if (st.flights.length) {
    const rows = st.flights.map((f, k) => {
      const ok = !!(f.from && f.to);
      const on = ok && st.on[k];
      const date = f.date || fallbackDay;
      const dup = t.items.find((x) => x.flight && x.flight.no === f.no && x.date === date);
      const shift = f.arrDate && f.date ? Math.round((parseDate(f.arrDate) - parseDate(f.date)) / 86400000) : 0;
      const when = [f.date ? fmtDate(f.date) : '', f.dep ? `${f.dep}${f.arr ? ` → ${f.arr}${shift > 0 ? ` (+${shift})` : ''}` : ''}` : ''].filter(Boolean).join(' · ');
      const extra = [f.seat ? `좌석 ${f.seat}` : '', f.gate ? `게이트 ${f.gate}` : '', f.pnr ? `예약 ${f.pnr}` : ''].filter(Boolean).join(' · ');
      const warn = [];
      if (!ok) warn.push('공항을 읽지 못했어요 · 눌러서 입력');
      else if (!airport(f.from) || !airport(f.to)) warn.push('지도에 없는 공항 코드예요 · 맞는지 확인');
      if (!f.date) warn.push(`날짜를 읽지 못해 ${fmtDate(date)}로 넣어요`);
      else if (!days.includes(f.date)) warn.push('여행 기간 밖의 날짜예요');
      if (!f.dep) warn.push('출발 시각이 없어요 · 나중에 게이트 확인에서 채울 수 있어요');
      return `<div class="row scan-f${on ? ' on' : ''}" data-k="${k}">
        <button class="ck" data-a="toggle" role="checkbox" aria-checked="${on}" ${ok ? '' : 'disabled'} aria-label="${esc(f.no)} 추가">${icon(on ? 'checkmark.circle.fill' : 'circle')}</button>
        <button class="c" data-a="edit">
          <span class="t">${esc(f.no)} · ${esc(f.from ? apName(f.from) : '?')} → ${esc(f.to ? apName(f.to) : '?')}</span>
          ${when ? `<small>${esc(when)}</small>` : ''}${extra ? `<small>${esc(extra)}</small>` : ''}
          ${dup ? `<small class="note">${icon('arrow.uturn')}이미 있는 항공편이라 읽은 정보로 채워요</small>` : ''}
          ${warn.map((w) => `<small class="warn">${icon('exclamation.triangle')}${esc(w)}</small>`).join('')}
        </button>
        ${icon('chevron.right', 'chev')}
      </div>`;
    }).join('');
    html = `<div class="section-head">찾은 항공편 · 눌러서 확인·수정</div><div class="list">${rows}</div>
      ${st.prep ? `<div class="list"><label class="row kv"><span>이 파일을 티켓으로 보관</span><span class="switch"><input type="checkbox" id="s-keep" ${st.keep ? 'checked' : ''}><i aria-hidden="true"></i></span></label></div>
      <p class="section-foot">티켓 탭과 항공편 일정에서 바로 열 수 있어요${st.flights.length > 1 ? ' (첫 항공편에 연결)' : ''}.</p>` : ''}`;
  } else if (st.mode === 'done' || (st.mode === 'text' && st.text.trim())) {
    html = `<div class="scan-empty">${icon('exclamation.circle')}<span>${st.mode === 'text' ? '붙여넣은 글에서 편명(예: KE703)을 찾지 못했어요.' : '편명(예: KE703)이 또렷하게 보이는 캡처나 PDF로 다시 해 보세요. 탑승권은 바코드가 화면에 다 나오게 찍으면 더 잘 읽혀요.'}</span></div>
      <div class="list"><button class="row tint" data-a="manual">${icon('airplane', 'lead')}직접 입력하기</button></div>`;
  }
  box.innerHTML = html;
  const n = st.flights.filter((f, k) => st.on[k] && f.from && f.to).length;
  const sv = $('#s-save');
  if (sv) { sv.disabled = !n; sv.textContent = n > 1 ? `${n}개 추가` : '추가'; }
}
// 고른 항공편 추가 (같은 편명·날짜가 있으면 그 일정을 읽은 값으로 채운다) + 파일은 첫 항공편의 티켓으로
async function addScanned(st) {
  const t = state.trips.find((x) => x.id === st.tripId);
  if (!t) return;
  const days = tripDays(t);
  const fallbackDay = days.includes(ui.day) ? ui.day : days[0];
  const chosen = st.flights.filter((f, k) => st.on[k] && f.from && f.to);
  if (!chosen.length) return;
  $('#s-save').disabled = true;
  const ids = [];
  let added = 0, updated = 0;
  chosen.forEach((sf) => {
    const date = sf.date || fallbackDay;
    const f = normFlight({ no: sf.no, from: sf.from, to: sf.to, arr: sf.arr, arrDate: sf.arrDate, term: sf.term, gate: sf.gate, seat: sf.seat, pnr: sf.pnr });
    if (!f) return;
    const dup = t.items.find((x) => x.flight && x.flight.no === f.no && x.date === date);
    if (dup) {
      const g = dup.flight;
      if (f.gate && f.gate !== g.gate) g.gateAt = Date.now();
      Object.assign(g, { from: f.from, to: f.to, arr: f.arr || g.arr, arrDate: f.arr ? f.arrDate : g.arrDate,
        term: f.term || g.term, gate: f.gate || g.gate, seat: f.seat || g.seat, pnr: f.pnr || g.pnr });
      if (sf.dep) dup.time = sf.dep;
      dup.title = flightTitle(g); dup.place = flightPlace(g);
      ids.push(dup.id); updated++;
    } else {
      f.gateAt = f.gate ? Date.now() : 0;
      const it = { id: uid(), done: false, date, time: sf.dep || '', title: flightTitle(f), memo: '', place: flightPlace(f), flight: f };
      t.items.push(it); ids.push(it.id); added++;
    }
  });
  save();
  let kept = true;
  if (st.keep && st.prep && ids.length) {
    const kind = /barcode/.test(st.how) ? '탑승권' : '항공권';
    const name = chosen.length > 1 ? `${kind} (${chosen.map((f) => f.no).join(' · ')})` : `${chosen[0].no} ${kind}`;
    kept = await TK.save(st.prep, { tripId: t.id, itemId: ids[0], name }).then(() => true, () => false);
  }
  ui.day = chosen[0].date || fallbackDay;
  scanCtx = null;
  closeSheet();
  if (ui.tab !== 'plan') switchTab('plan'); else renderPlan();
  const msg = [added ? `항공편 ${added}개를 추가했어요` : '', updated ? `${added ? '' : '항공편 '}${updated}개를 업데이트했어요` : ''].filter(Boolean).join(' · ');
  toast(kept ? msg : `${msg} · 파일은 저장하지 못했어요`, kept ? 'ok' : 'err');
}

// 게이트·시각 확인: 공식/검색 링크 · Claude 조회 · 직접 입력
function gateSheet(it) {
  const f = it.flight;
  openSheet({
    title: '운항 정보 확인',
    left: cancelBtn(),
    right: '<button class="nav-btn strong" id="g-save">저장</button>',
    large: true,
    body: `
      <div class="detail-head"><h2>${esc(f.no)}</h2><p>${esc(apName(f.from))} → ${esc(apName(f.to))} · ${esc(fmtLongDate(it.date))}</p></div>
      <p class="sheet-intro">${icon('info.circle')}<span>탑승 게이트는 보통 출발 당일에 정해지고, 출발 직전에 바뀌기도 해요. 아래에서 확인해 입력하거나 Claude에게 찾아 달라고 하세요.</span></p>
      <div class="section-head">바로 확인</div>
      <div class="list">${flightLinks(it).map((l) => `<a class="row link" href="${esc(l.url)}" target="_blank" rel="noopener">${icon(l.url.includes('airport.kr') ? 'airplane' : 'globe', 'lead tint')}<span class="c"><span>${esc(l.label)}</span></span>${icon('arrow.up.right', 'chev')}</a>`).join('')}</div>
      <div class="section-head">Claude로 찾아서 채우기</div>
      <div class="list">
        <button class="row tint" id="g-claude">${icon('sparkles', 'lead')}Claude에서 조회하기</button>
        <button class="row tint" id="g-paste">${icon('doc.on.clipboard', 'lead')}Claude 답변 붙여넣기</button>
      </div>
      <p class="section-foot">Claude가 웹에서 시각·터미널·게이트를 찾아 코드 블록으로 답해요. 답변을 복사해 붙여넣으면 이 항공편에 바로 반영돼요.</p>
      <div class="section-head">직접 입력</div>
      <div class="list">
        <label class="row kv"><span>게이트</span><input class="pill-input upper" id="g-gate" value="${esc(f.gate)}" placeholder="예: 248" maxlength="8" autocomplete="off" autocapitalize="characters"></label>
        <label class="row kv"><span>출발 시각</span><input type="time" class="pill-input" id="g-dep" value="${esc(it.time)}"></label>
        <label class="row kv"><span>도착 시각</span><input type="time" class="pill-input" id="g-arr" value="${esc(f.arr)}"></label>
      </div>`,
    onMount: () => {
      $('#g-claude').onclick = async () => {
        const p = flightPrompt(it);
        await copyText(p, '조회 요청도 복사해 두었어요');
        window.open('https://claude.ai/new?q=' + encodeURIComponent(p), '_blank', 'noopener');
      };
      $('#g-paste').onclick = pasteSheet;
      $('#g-save').onclick = () => {
        const gate = $('#g-gate').value.trim().toUpperCase().slice(0, 8);
        if (gate !== f.gate) { f.gate = gate; f.gateAt = gate ? Date.now() : 0; }
        it.time = $('#g-dep').value;
        f.arr = $('#g-arr').value;
        save(); closeSheet(); refreshView();
        toast(gate ? `게이트 ${gate}로 저장했어요` : '저장했어요');
      };
    },
  });
}

// Claude 답변({"tripmate_flight":1,…})을 해당 항공편에 반영
async function applyFlightUpdate(u) {
  let hit = findFlightItem(u.no, u.date);
  if (!hit) {
    const t = trip();
    if (!t) { toast(`${u.no} 항공편이 일정에 없어요`, 'err'); return; }
    const ok = await actionSheet({ title: `${u.no} 항공편이 일정에 없어요`, message: `${u.date ? fmtDate(u.date) : '날짜 미상'} · ${u.from || '?'} → ${u.to || '?'}`, actions: [{ label: `'${t.name}'에 새 항공편으로 추가` }] });
    if (!ok) return;
    const date = u.date || ui.day || t.start;
    const f = normFlight({ ...u, gateAt: u.gate ? Date.now() : 0 });
    const x = { id: uid(), done: false, date, time: u.dep, title: flightTitle(f), memo: '', place: flightPlace(f), flight: f };
    t.items.push(x);
    hit = { t, x };
  } else {
    const { x } = hit, f = x.flight;
    if (u.dep) x.time = u.dep;
    ['from', 'to', 'arr', 'arrDate', 'status', 'term', 'arrTerm'].forEach((k) => { if (u[k]) f[k] = u[k]; });
    if (u.gate && u.gate !== f.gate) { f.gate = u.gate; f.gateAt = Date.now(); }
    x.title = flightTitle(f);
    x.place = flightPlace(f) || x.place;
  }
  selectTrip(hit.t.id); ui.day = hit.x.date;
  save(); closeSheet();
  openTrip(hit.t.id, { animate: false });
  const f = hit.x.flight;
  toast(`${f.no} 정보를 업데이트했어요${f.gate ? ` · 게이트 ${f.gate}` : ''}`);
}

/* ---------- 일정 편집 ---------- */
function editItem(item, preset = {}) {
  if (item && item.flight) { editFlight(item); return; }
  const t = trip();
  if (!t) return;
  const isNew = !item;
  const days = tripDays(t);
  const d = item ? { ...item } : {
    date: days.includes(ui.day) ? ui.day : days[0], time: '', title: '', place: null, memo: '', ...preset,
  };
  let place = d.place ? { ...d.place } : null;
  let results = [], loading = false, error = '';
  const dateOpts = days.map((x, i) => `<option value="${x}" ${x === d.date ? 'selected' : ''}>Day ${i + 1} · ${fmtDate(x)}</option>`).join('')
    + (days.includes(d.date) ? '' : `<option value="${esc(d.date)}" selected>기간 외 (${esc(d.date)})</option>`);

  openSheet({
    title: isNew ? '새로운 일정' : '일정 편집',
    left: cancelBtn(),
    right: `<button class="nav-btn strong" id="i-save" ${d.title || place ? '' : 'disabled'}>${isNew ? '추가' : '완료'}</button>`,
    large: true,
    body: `
      <div class="list"><div class="row field"><input id="i-title" value="${esc(d.title)}" placeholder="제목 (예: 경복궁 관람, 점심)" maxlength="80" autocomplete="off"></div></div>
      <div class="section-head">위치</div>
      <div class="list" id="loc">
        <div class="row searchrow"><label class="searchfield">${icon('magnifyingglass')}<input id="i-q" type="search" placeholder="장소 또는 주소 검색" enterkeyhint="search" autocomplete="off" aria-label="장소 검색"></label></div>
        <div class="contents" id="loc-dyn"></div>
      </div>
      <div class="list">
        <label class="row kv"><span>날짜</span><select class="pill-input" id="i-date">${dateOpts}</select></label>
        <label class="row kv"><span>시간</span><input type="time" class="pill-input" id="i-time" value="${esc(d.time)}"></label>
      </div>
      <div class="list"><div class="row field"><textarea id="i-memo" rows="4" placeholder="메모 (예약번호, 추천 메뉴, 준비물)">${esc(d.memo)}</textarea></div></div>
      ${isNew ? '' : '<div class="list"><button class="row destructive" id="i-del">일정 삭제</button></div>'}`,
    onMount: () => {
      const titleEl = $('#i-title');
      const validate = () => { $('#i-save').disabled = !(titleEl.value.trim() || place); };
      const renderLoc = () => {
        let h = '';
        if (loading) h = `<div class="row muted">${spinner()}검색 중…</div>`;
        else if (error) h = `<div class="row muted">${esc(error)}</div>`;
        else if (results.length) {
          h = results.map((r, i) => `<button class="row pick" data-pick="${i}">${icon('mappin', 'lead tint')}<span class="c"><span>${esc(r.name || r.display_name.split(',')[0])}</span><small>${esc(r.display_name)}</small></span></button>`).join('');
        } else if (place) {
          h = `<div class="row pick">${icon('mappin.fill', 'lead red')}<span class="c"><span>${esc(place.name)}</span><small>${esc(place.address || `${place.lat.toFixed(5)}, ${place.lon.toFixed(5)}`)}</small></span>
            <button class="clear" data-a="clear" aria-label="위치 지우기">${icon('xmark.circle.fill')}</button></div>`;
        }
        h += `<button class="row tint" data-a="here">${icon('location', 'lead')}현재 위치 사용</button>`;
        $('#loc-dyn').innerHTML = h;
        validate();
      };
      renderLoc();
      titleEl.addEventListener('input', validate);
      const doSearch = async () => {
        const q = $('#i-q').value.trim();
        if (!q) return;
        $('#i-q').blur();
        loading = true; error = ''; results = []; renderLoc();
        try {
          results = await geocode(q);
          if (!results.length) error = '검색 결과가 없어요. 다른 이름이나 주소로 검색해 보세요.';
        } catch { error = '검색하지 못했어요. 잠시 후 다시 시도해 주세요.'; }
        loading = false; renderLoc();
      };
      $('#i-q').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doSearch(); } });
      $('#i-q').addEventListener('search', doSearch);
      $('#loc').addEventListener('click', async (e) => {
        const pk = e.target.closest('[data-pick]');
        if (pk) {
          const r = results[+pk.dataset.pick];
          place = { name: r.name || r.display_name.split(',')[0], address: r.display_name, lat: +r.lat, lon: +r.lon };
          results = []; $('#i-q').value = '';
          if (!titleEl.value.trim()) titleEl.value = place.name;
          renderLoc(); return;
        }
        const b = e.target.closest('[data-a]');
        if (!b) return;
        if (b.dataset.a === 'clear') { place = null; renderLoc(); }
        if (b.dataset.a === 'here') {
          loading = true; error = ''; results = []; renderLoc();
          try {
            const g = await getGPS();
            const r = await reverseGeocode(g.lat, g.lon);
            place = { ...r, lat: g.lat, lon: g.lon };
            if (!titleEl.value.trim()) titleEl.value = place.name;
          } catch (err) { error = err.message; }
          loading = false; renderLoc();
        }
      });
      $('#i-save').onclick = () => {
        const title = titleEl.value.trim() || place?.name || '';
        if (!title) return;
        const data = { date: $('#i-date').value, time: $('#i-time').value, title, place, memo: $('#i-memo').value.trim() };
        if (isNew) t.items.push({ id: uid(), done: false, ...data });
        else Object.assign(item, data);
        ui.day = data.date;
        save(); closeSheet();
        if (ui.tab !== 'plan') switchTab('plan'); else renderPlan();
        toast(isNew ? '일정을 추가했어요' : '저장했어요');
      };
      if (!isNew) {
        $('#i-del').onclick = () => deleteItem(item, '이 일정을 삭제할까요?', '일정 삭제');
      }
    },
  });
}

/* ---------- 주변 추천 탭 ---------- */
function renderNear() {
  const el = $('#tab-near');
  if (!el.dataset.init) {
    el.dataset.init = '1';
    el.innerHTML = `
      <div class="lt"><h1>주변 추천</h1></div>
      <div class="list tight"><label class="row kv"><span>기준 위치</span><span class="popup"><select id="origin" aria-label="기준 위치"></select>${icon('chevron.updown')}</span></label></div>
      <div class="chips" id="cats" role="radiogroup" aria-label="카테고리"></div>
      <div class="seg-row">
        <div class="seg" id="seg-radius" role="radiogroup" aria-label="반경"></div>
        <div class="seg" id="seg-sort" role="radiogroup" aria-label="정렬"></div>
      </div>
      <p class="hint" id="hint"></p>
      <div id="results"></div>`;
    $('#origin').addEventListener('change', (e) => {
      ui.origin = e.target.value;
      if (ui.origin !== 'gps') {
        const it = findItem(ui.origin);
        if (it && it.time) ui.cat = suggestCat((parseInt(it.time, 10) + 1) % 24);
      }
      renderCats(); renderHint();
      if (ui.searched) search();
    });
    $('#cats').addEventListener('click', (e) => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      ui.cat = b.dataset.cat; haptic(); renderCats(); search();
    });
    $('#seg-radius').addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]');
      if (!b) return;
      ui.radius = +b.dataset.v; renderSegs(); renderHint(); if (ui.searched) search();
    });
    $('#seg-sort').addEventListener('click', (e) => {
      const b = e.target.closest('[data-v]');
      if (!b) return;
      ui.sort = b.dataset.v; renderSegs(); sortResults(); renderResults();
    });
    $('#results').addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]');
      if (b && b.dataset.a === 'search') { search({ fresh: !!ui.status }); return; }
      if (b && b.dataset.a === 'saved') { savedSheet(); return; }
      if (b && b.dataset.a === 'saved-more') { ui.savedAll = true; renderResults(); return; }
      const sv = e.target.closest('[data-saved]');
      if (sv) { const p = SAVED.all().find((x) => x.id === sv.dataset.saved); if (p) openSaved(p); return; }
      if (b && b.dataset.a === 'far') { ui.origin = b.dataset.id; renderOrigin(); renderCats(); renderHint(); search(); return; }
      const r = e.target.closest('[data-place]');
      if (r) { const p = ui.results.find((x) => x.id === r.dataset.place); if (p) openPlace(p); }
    });
  }
  renderOrigin(); renderCats(); renderSegs(); renderHint(); renderResults();
}
function renderOrigin() {
  const t = trip();
  const sel = $('#origin');
  if (!sel) return;
  const items = t ? t.items.filter((x) => x.place).sort(sortItems) : [];
  if (ui.origin !== 'gps' && !items.some((x) => x.id === ui.origin)) ui.origin = 'gps';
  const groups = {};
  items.forEach((x) => {
    const di = dayIndex(t, x.date);
    const g = di >= 0 ? `Day ${di + 1} · ${fmtDate(x.date)}` : '기간 외';
    (groups[g] = groups[g] || []).push(x);
  });
  sel.innerHTML = '<option value="gps">현재 위치</option>' + Object.entries(groups).map(([g, xs]) => `<optgroup label="${esc(g)}">${xs.map((x) => `<option value="${esc(x.id)}">${esc(x.time ? `${x.time} ` : '')}${esc(x.title)}</option>`).join('')}</optgroup>`).join('');
  sel.value = ui.origin;
}
function renderCats() {
  if (!ui.cat) ui.cat = suggestCat(new Date().getHours());
  $('#cats').innerHTML = Object.entries(CATS).map(([k, c]) => `<button class="chip" role="radio" data-cat="${k}" aria-checked="${k === ui.cat}">
    <span class="glyph" style="--c:${c.color}">${icon(c.icon)}</span>${c.label}</button>`).join('');
  const sel = $('#cats [aria-checked="true"]');
  if (sel) sel.scrollIntoView({ inline: 'nearest', block: 'nearest' });
}
function renderSegs() {
  // 선택 막대(::before)는 컨테이너에 하나 — --i 가 바뀌면 현재 자리에서 미끄러져 간다
  const seg = (el, opts, v) => {
    el.innerHTML = opts.map(([val, l]) => `<button role="radio" data-v="${val}" aria-checked="${String(val) === String(v)}">${l}</button>`).join('');
    el.style.setProperty('--n', opts.length);
    el.style.setProperty('--i', Math.max(0, opts.findIndex(([val]) => String(val) === String(v))));
  };
  seg($('#seg-radius'), [[500, '500m'], [1000, '1km'], [2000, '2km'], [5000, '5km']], ui.radius);
  seg($('#seg-sort'), [['rec', '추천순'], ['dist', '거리순']], ui.sort);
}
function renderHint() {
  const el = $('#hint');
  if (!el) return;
  const c = CATS[ui.cat];
  if (ui.origin === 'gps') el.textContent = `현재 위치에서 ${fmtRadius(ui.radius)} 이내의 ${c.label}을 찾아요. 시간대에 맞는 카테고리가 먼저 선택돼요.`;
  else {
    const it = findItem(ui.origin);
    el.textContent = it ? `‘${it.title}’${it.time ? `(${it.time})` : ''} 일정 장소에서 ${fmtRadius(ui.radius)} 이내의 ${c.label}을 찾아요.` : '';
  }
}
function search(opts) { ui.searched = true; renderNav(); return runSearch(opts); }
// 현재 위치가 여행지에서 멀면(여행 전·후) 그 근처 대신 일정 장소 기준으로 찾자고 권한다
function farTripPlace() {
  const t = trip();
  if (!t || ui.origin !== 'gps' || !ui.originPt) return null;
  const items = t.items.filter((x) => x.place && !x.flight).sort(sortItems);
  if (!items.length || Math.min(...items.map((x) => distM(ui.originPt, x.place))) < 50000) return null;
  const today = isoDate(new Date());
  return items.find((x) => x.date >= today) || items[0];
}
function farHint() {
  const x = farTripPlace();
  return x ? `<div class="list"><button class="row place far" data-a="far" data-id="${esc(x.id)}">
      <span class="glyph" style="--c:#0071EC">${icon('airplane')}</span>
      <span class="c"><span class="title">지금 위치가 여행지에서 멀어요</span><span class="sub">‘${esc(x.title)}’ 주변으로 찾아볼까요?</span></span>
      ${icon('chevron.right', 'chev')}</button></div>` : '';
}

function renderResults() {
  const el = $('#results');
  if (!el) return;
  if (ui.tab === 'near') renderNav();
  if (ui.status === 'loading') {
    el.innerHTML = `<div class="loading" role="status">${spinner('lg')}<span>${ui.slow ? '장소 서버가 붐벼서 다른 서버에서 찾는 중…' : '주변 장소를 찾는 중…'}</span></div>`;
    return;
  }
  if (ui.status) {
    el.innerHTML = `${farHint()}${savedSection()}<div class="empty">${icon('exclamation.circle', 'big')}<h2>결과를 표시할 수 없어요</h2><p>${esc(ui.status)}</p>
      <div class="btns"><button class="btn tinted" data-a="search">다시 시도</button></div></div>${savedLink()}`;
    return;
  }
  if (!ui.searched || !ui.results.length) {
    const it = ui.origin !== 'gps' ? findItem(ui.origin) : null;
    el.innerHTML = `<div class="empty">${icon('location', 'big')}<h2>주변 장소 찾기</h2>
      <p>현재 위치나 일정 장소를 기준으로 음식점, 카페, 쇼핑 장소를 추천해 드려요.</p>
      <div class="btns"><button class="btn filled" data-a="search">${icon('location.fill')}${it ? `‘${esc(it.title)}’ 주변 찾기` : '현재 위치에서 찾기'}</button></div></div>${savedLink()}`;
    return;
  }
  const c = CATS[ui.cat];
  const hasSaved = SAVED.all().length > 0;
  el.innerHTML = `${farHint()}${savedSection()}<div class="section-head"><span>${esc(c.label)} ${ui.results.length}곳</span><span>${ui.sort === 'rec' ? '정보가 풍부하고 가까운 순' : '가까운 순'}</span></div>
    <div class="list">${ui.results.map((r) => {
      const t = r.tags;
      const name = t['name:ko'] || t.name;
      const sub = [typeOf(t), cuisineOf(t)].filter(Boolean).join(' · ');
      const badges = [
        t.wikidata || t.wikipedia ? `<span class="badge star">${icon('star.fill')}유명</span>` : '',
        t.brand ? '<span class="badge">체인</span>' : '',
        t['diet:vegetarian'] === 'yes' || t['diet:vegan'] === 'yes' ? '<span class="badge">채식</span>' : '',
      ].join('') + (hasSaved && SAVED.match(r) ? `<span class="badge saved">${icon('star.fill')}저장함</span>` : '');
      return `<button class="row place" data-place="${r.id}">
        <span class="glyph" style="--c:${c.color}">${icon(c.icon)}</span>
        <span class="c"><span class="title">${esc(name)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}
          ${badges || t.opening_hours ? `<span class="sub2">${badges}${t.opening_hours ? `<span>${esc(t.opening_hours)}</span>` : ''}</span>` : ''}</span>
        <span class="trail"><b>${fmtDist(r.dist)}</b><small>도보 ${walkMin(r.dist)}분</small></span>
      </button>`;
    }).join('')}</div>
    ${savedLink()}
    <p class="section-foot">${ui.via === 'nominatim' ? '기본 장소 서버가 응답하지 않아 다른 경로(Nominatim)로 찾았어요. 평소보다 결과가 적을 수 있어요. ' : ''}장소 정보: © OpenStreetMap contributors. 영업시간 등은 실제와 다를 수 있어요.</p>`;
}

/* ---------- 구글 지도 저장 장소 ----------
   구글 테이크아웃 파일(zip · json · csv · kml)을 이 기기에서 읽어 저장해 두고, 주변 추천과 지도에 ★로 함께 보여 준다. */
const SAVED_C = '#FF9F0A';
// 이름만 있는 장소를 찾을 때 먼저 볼 지역: 지금 여행의 장소 범위 (+ 약 50km)
function tripBias() {
  const t = trip();
  const pts = t ? t.items.filter((x) => x.place && !x.flight).map((x) => x.place) : [];
  if (!pts.length) return null;
  const la = pts.map((p) => p.lat), lo = pts.map((p) => p.lon);
  return [Math.min(...lo) - 0.5, Math.max(...la) + 0.5, Math.max(...lo) + 0.5, Math.min(...la) - 0.5].map((v) => v.toFixed(4));
}
function savedSheet() {
  const st = { busy: false, msg: '', pct: 0, done: '' };
  const render = () => {
    const box = $('#sv-body');
    if (!box) return;
    const ls = SAVED.lists(), n = SAVED.all().length;
    box.innerHTML = `
      <p class="sheet-intro">${icon('star.fill')}<span>구글 지도에 저장한 장소(별표·저장 목록)를 가져오면 주변 추천과 지도에 ★로 함께 보여 줘요. 구글은 다른 앱이 저장 장소를 바로 읽어 갈 방법을 열어 두지 않아서, 구글 테이크아웃으로 내려받은 파일을 이 기기 안에서 읽어요.</span></p>
      ${st.busy ? `<div class="sv-status" role="status">${spinner()}<span>${esc(st.msg)}</span></div>${st.pct ? `<div class="progress"><div style="width:${Math.round(st.pct * 100)}%"></div></div>` : ''}` : ''}
      ${st.done ? `<p class="sv-done">${icon('checkmark.circle.fill')}<span>${esc(st.done)}</span></p>` : ''}
      <div class="pad"><button class="btn filled wide" id="sv-pick" ${st.busy ? 'disabled' : ''}>${icon('tray.down')}파일 고르기</button></div>
      ${n ? `<div class="section-head"><span>가져온 장소 ${n}곳</span></div>
        <div class="list">${ls.map((l) => `<div class="row kv"><span class="c"><span>${esc(l.name)}</span><small>${l.n}곳</small></span><button class="btn tinted sm destructive" data-del="${esc(l.name)}">지우기</button></div>`).join('')}</div>` : ''}
      <div class="section-head">내려받는 방법</div>
      <div class="list sv-steps">
        <a class="row tint" href="https://takeout.google.com/" target="_blank" rel="noopener"><span class="sv-no">1</span><span class="c"><span>구글 테이크아웃 열기</span><small>takeout.google.com</small></span>${icon('arrow.up.right', 'chev')}</a>
        <div class="row"><span class="sv-no">2</span><span class="c"><span>‘모두 선택 해제’ 후 두 가지만 선택</span><small>‘저장됨’(저장 목록)과 ‘지도(내 장소)’(별표한 장소)</small></span></div>
        <div class="row"><span class="sv-no">3</span><span class="c"><span>내보내기 만들기 → 메일로 온 zip 받기</span><small>보통 몇 분 걸려요</small></span></div>
        <div class="row"><span class="sv-no">4</span><span class="c"><span>위 ‘파일 고르기’로 zip을 그대로 고르기</span><small>zip 안의 .json · .csv 파일만 골라도 돼요</small></span></div>
      </div>
      <p class="section-foot">별표한 장소는 위치가 함께 들어 있어요. 저장 목록(CSV)에는 위치가 없어 장소 이름으로 찾기 때문에 몇 곳은 못 찾거나 다른 곳을 찾을 수 있어요(여행 중인 지역을 먼저 찾아요). 구글 ‘내 지도’는 KML로 내보내 고를 수 있어요. 파일은 어디에도 올리지 않아요.</p>`;
  };
  openSheet({
    title: '구글 지도 저장 장소',
    left: cancelBtn('닫기'),
    large: true,
    body: '<input type="file" id="sv-file" accept=".zip,.json,.geojson,.csv,.kml,application/zip,application/json,text/csv" multiple hidden><div id="sv-body"></div>',
    onMount: () => {
      render();
      const tok = sheetToken;
      $('#sv-body').addEventListener('click', async (e) => {
        if (e.target.closest('#sv-pick')) { $('#sv-file').click(); return; }
        const del = e.target.closest('[data-del]');
        if (del) {
          const name = del.dataset.del, n = SAVED.lists().find((l) => l.name === name)?.n || 0;
          if (!(await confirmDestructive(`‘${name}’ 장소 ${n}곳을 이 앱에서 지워요. 구글 지도에는 그대로 남아요.`, '지우기'))) return;
          state.saved = SAVED.all().filter((p) => p.list !== name);
          save(); st.done = ''; render(); refreshView();
        }
      });
      $('#sv-file').addEventListener('change', async (e) => {
        const files = [...e.target.files];
        e.target.value = '';
        if (!files.length) return;
        const alive = () => sheetToken === tok;
        Object.assign(st, { busy: true, msg: '파일 읽는 중…', pct: 0, done: '' }); render();
        let r;
        try { r = await SAVED.read(files); } catch { r = null; }
        if (!r || !r.places.length) {
          Object.assign(st, { busy: false }); if (alive()) render();
          toast(r ? '파일에서 장소를 찾지 못했어요. 테이크아웃 zip이나 안의 .json · .csv 파일을 골라 주세요' : '파일을 읽지 못했어요', 'err');
          return;
        }
        const need = r.places.filter((p) => p.lat == null).length;
        const missed = need ? await SAVED.locate(r.places, { bias: tripBias(), alive, onProgress: (i, n) => { Object.assign(st, { msg: `이름으로 위치 찾는 중… ${i}/${n}`, pct: i / n }); if (alive()) render(); } }) : 0;
        SAVED.merge(r.places); save();
        const got = r.places.filter((p) => p.lat != null).length;
        Object.assign(st, { busy: false, pct: 0, done: `장소 ${got}곳을 가져왔어요${missed ? ` · 위치를 못 찾은 ${missed}곳은 빼었어요` : ''}` });
        if (alive()) render();
        toast(`구글 저장 장소 ${got}곳을 가져왔어요`);
        refreshView();
      });
    },
  });
}
function savedRow(p) {
  return `<button class="row place" data-saved="${esc(p.id)}">
    <span class="glyph" style="--c:${SAVED_C}">${icon('star.fill')}</span>
    <span class="c"><span class="title">${esc(p.name)}</span><span class="sub">${esc([p.list, p.note].filter(Boolean).join(' · '))}</span></span>
    <span class="trail"><b>${fmtDist(p.dist)}</b><small>도보 ${walkMin(p.dist)}분</small></span>
  </button>`;
}
// 주변 추천: 기준 위치 반경 안의 저장 장소 (카테고리와 상관없이 위에)
function savedSection() {
  if (!SAVED.all().length || !ui.originPt) return '';
  const list = SAVED.near(ui.originPt, ui.radius);
  if (!list.length) return '';
  const more = list.length > 8 && !ui.savedAll;
  return `<div class="section-head"><span class="sv-h">${icon('star.fill')}내가 저장한 곳 ${list.length}</span><span>구글 지도 · 가까운 순</span></div>
    <div class="list">${list.slice(0, more ? 5 : 40).map(savedRow).join('')}${more ? `<button class="row tint" data-a="saved-more">${list.length - 5}곳 더 보기</button>` : ''}</div>`;
}
function savedLink() {
  const n = SAVED.all().length;
  return `<div class="list"><button class="row tint" data-a="saved">${icon('star', 'lead')}<span class="c"><span>구글 지도 저장 장소</span><small>${n ? `${n}곳을 함께 보여 줘요 · 가져오기·관리` : '구글 지도에 저장한 장소를 가져와 함께 보기'}</small></span>${icon('chevron.right', 'chev')}</button></div>`;
}
function openSaved(p) {
  const d = ui.originPt ? distM(ui.originPt, p) : null;
  const url = /^https?:\/\//i.test(p.url || '') ? p.url : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${p.lat},${p.lon}`)}`;
  openSheet({
    left: cancelBtn('닫기'),
    body: `
      <div class="detail-head with-glyph">
        <span class="glyph lg" style="--c:${SAVED_C}">${icon('star.fill')}</span>
        <div><h2>${esc(p.name)}</h2><p>구글 지도 · ${esc(p.list)}</p>${d != null ? `<p>${fmtDist(d)} · 도보 ${walkMin(d)}분</p>` : ''}</div>
      </div>
      <div class="tiles">
        <button class="tile primary" id="sv-nav">${icon('directions')}길찾기</button>
        ${trip() ? `<button class="tile" id="sv-add">${icon('calendar.plus')}일정 추가</button>` : ''}
        <a class="tile" href="${esc(url)}" target="_blank" rel="noopener">${icon('map')}구글 지도</a>
      </div>
      <div class="list">
        ${p.note ? `<div class="row info"><span class="k">메모</span><span class="v">${esc(p.note)}</span></div>` : ''}
        ${p.address ? `<div class="row info"><span class="k">주소</span><span class="v">${esc(p.address)}</span></div>` : ''}
        <div class="row info"><span class="k">좌표</span><span class="v">${(+p.lat).toFixed(5)}, ${(+p.lon).toFixed(5)}</span></div>
      </div>
      <p class="section-foot">구글 테이크아웃에서 가져온 장소예요.${p.found === 'name' ? ' 위치는 장소 이름으로 찾은 것이라 실제와 다를 수 있어요.' : ''}</p>`,
    onMount: () => {
      $('#sv-nav').onclick = () => openNav(p, p.name);
      const add = $('#sv-add');
      if (add) add.onclick = () => {
        const base = ui.origin !== 'gps' ? findItem(ui.origin) : null;
        const time = base && base.time ? `${pad((parseInt(base.time, 10) + 1) % 24)}:${base.time.slice(3, 5)}` : '';
        editItem(null, { time, title: p.name, ...(base ? { date: base.date } : {}), place: { name: p.name, address: p.address || '', lat: p.lat, lon: p.lon } });
      };
    },
  });
}

/* ---------- 장소 카드 ---------- */
function openPlace(r) {
  const t = r.tags;
  const c = CATS[ui.cat];
  const name = t['name:ko'] || t.name;
  const orig = name !== t.name ? t.name : '';
  const sub = [typeOf(t), cuisineOf(t)].filter(Boolean).join(' · ');
  const web = t.website || t['contact:website'];
  const phone = t.phone || t['contact:phone'];
  const tel = phone ? String(phone).split(';')[0].replace(/[^+\d]/g, '') : '';
  const addr = [t['addr:province'], t['addr:city'], t['addr:district'], t['addr:street'], t['addr:housenumber']].filter(Boolean).join(' ');
  const badges = [
    t.wikidata || t.wikipedia ? `<span class="badge star">${icon('star.fill')}유명</span>` : '',
    t.brand ? '<span class="badge">체인</span>' : '',
    t.outdoor_seating === 'yes' ? '<span class="badge">야외석</span>' : '',
    t['diet:vegetarian'] === 'yes' || t['diet:vegan'] === 'yes' ? '<span class="badge">채식</span>' : '',
  ].join('');
  openSheet({
    left: cancelBtn('닫기'),
    body: `
      <div class="detail-head with-glyph">
        <span class="glyph lg" style="--c:${c.color}">${icon(c.icon)}</span>
        <div><h2>${esc(name)}</h2><p>${esc(sub || c.label)}</p><p>${fmtDist(r.dist)} · 도보 ${walkMin(r.dist)}분</p>${badges ? `<div class="badges">${badges}</div>` : ''}</div>
      </div>
      <div class="tiles">
        <button class="tile primary" id="p-nav">${icon('directions')}길찾기</button>
        ${trip() ? `<button class="tile" id="p-add">${icon('calendar.plus')}일정 추가</button>` : ''}
        <a class="tile" href="${esc(reviewUrl(r))}" target="_blank" rel="noopener">${icon('star')}리뷰</a>
        ${tel ? `<a class="tile" href="tel:${esc(tel)}">${icon('phone')}전화</a>` : ''}
        ${web && /^https?:\/\//i.test(web) ? `<a class="tile" href="${esc(web)}" target="_blank" rel="noopener">${icon('globe')}웹사이트</a>` : ''}
      </div>
      <div class="list">
        ${t.opening_hours ? `<div class="row info"><span class="k">영업시간</span><span class="v">${esc(t.opening_hours)}</span></div>` : ''}
        ${orig ? `<div class="row info"><span class="k">현지 이름</span><span class="v">${esc(orig)}</span></div>` : ''}
        ${addr ? `<div class="row info"><span class="k">주소</span><span class="v">${esc(addr)}</span></div>` : ''}
        ${tel ? `<div class="row info"><span class="k">전화</span><a class="v" href="tel:${esc(tel)}">${esc(phone)}</a></div>` : ''}
        <div class="row info"><span class="k">좌표</span><span class="v">${r.lat.toFixed(5)}, ${r.lon.toFixed(5)}</span></div>
      </div>
      <p class="section-foot">장소 정보: © OpenStreetMap contributors</p>`,
    onMount: () => {
      $('#p-nav').onclick = () => openNav(r, name);
      const add = $('#p-add');
      if (add) add.onclick = () => {
        const base = ui.origin !== 'gps' ? findItem(ui.origin) : null;
        let time = '';
        if (base && base.time) time = `${pad((parseInt(base.time, 10) + 1) % 24)}:${base.time.slice(3, 5)}`;
        const preset = { time, title: name, place: { name, address: addr, lat: r.lat, lon: r.lon } };
        if (base) preset.date = base.date;
        editItem(null, preset);
      };
    },
  });
}

/* ---------- 동선: 번호 · 이동 · 추천 ----------
   일정 목록의 번호, 지도 핀 번호, 카드 번호는 모두 dayStops 하나에서 나온다. */
// 날짜별 색: 흰 숫자가 올라가도 4.5:1 이상
const DAY_COLORS = ['#0062CE', '#C2410C', '#1E7B34', '#8E44AD', '#C2185B', '#0E7490', '#5B3CC4', '#975A00'];
function dayColor(t, day) {
  const i = day === 'other' ? -1 : dayIndex(t, day);
  return i >= 0 ? DAY_COLORS[i % DAY_COLORS.length] : '#636366';
}
// 하루 동선: 장소가 있는 일정을 시간순으로. 항공편이 아닌 장소에 1부터 번호.
// 전날 떠나 이 날 도착하는 항공편은 도착 공항을 출발점으로 넣는다.
function dayStops(t, day) {
  const days = tripDays(t);
  const own = (day === 'other' ? t.items.filter((x) => !days.includes(x.date)) : t.items.filter((x) => x.date === day)).filter((x) => x.place);
  const list = own.map((x) => ({ x, arr: false, key: x.time || '99:99' }));
  if (day !== 'other') {
    t.items.filter((x) => x.flight && x.flight.arrDate === day && x.date !== day && arrivalPoint(x.flight))
      .forEach((x) => list.push({ x, arr: true, key: x.flight.arr || '00:00' }));
  }
  list.sort((a, b) => a.key.localeCompare(b.key));   // 같은 시각·시간 미정은 넣은 순서 그대로 (안정 정렬)
  let n = 0;
  const stops = list.map(({ x, arr }) => {
    const f = x.flight;
    const pt = arr ? arrivalPoint(f) : x.place;
    // 항공편은 같은 날 도착하면 도착 공항에서 다시 출발, 다음 날 도착이면 이 날 동선은 여기서 끝
    const out = !f ? x.place : arr ? pt : (f.arrDate && f.arrDate !== x.date ? null : arrivalPoint(f));
    return { x, arr, n: f ? 0 : ++n, pt, out, to: null };
  });
  stops.forEach((s, k) => { const nx = stops[k + 1]; if (nx && s.out) s.to = distM(s.out, nx.pt); });
  return stops;
}
const stopsDist = (stops) => stops.reduce((m, s) => m + (s.to || 0), 0);
// 순서를 바꿀 수 있는 장소: 시간 미정 장소들. 시간이 정해진 일정이 있으면 그중 마지막 것 다음부터 이어 간다.
function routeSet(t, day) {
  const places = dayStops(t, day).filter((s) => s.n).map((s) => s.x);
  const timed = places.filter((x) => x.time);
  return { places, free: timed.length ? places.filter((x) => !x.time) : places, anchor: timed.length ? timed[timed.length - 1] : null };
}
function canOptimize(t, day) { const r = routeSet(t, day); return r.free.length >= 3 || (!!r.anchor && r.free.length >= 2); }

// 추천 전/후를 한눈에: 장소 좌표를 작은 그림으로 (회색 점선 = 지금, 색 실선 = 추천)
function routeSVG(pts, order, { from = null, loop = false, color = '#0062CE' } = {}) {
  const all = from ? [...pts, from] : pts;
  const lat0 = all.reduce((v, p) => v + p.lat, 0) / all.length, kx = Math.cos((lat0 * Math.PI) / 180);
  const X = all.map((p) => p.lon * kx), Y = all.map((p) => -p.lat);
  const minX = Math.min(...X), minY = Math.min(...Y), dx = Math.max(...X) - minX || 1e-6, dy = Math.max(...Y) - minY || 1e-6;
  const W = 340, H = 170, pad = 20, sc = Math.min((W - pad * 2) / dx, (H - pad * 2) / dy);
  const ox = (W - dx * sc) / 2, oy = (H - dy * sc) / 2;
  const S = (p) => [ox + (p.lon * kx - minX) * sc, oy + (-p.lat - minY) * sc].map((v) => v.toFixed(1));
  const path = (ord) => {
    const ps = ord.map((i) => pts[i]);
    if (from) ps.unshift(from);
    if (loop) ps.push(from || ps[0]);
    return ps.map((p, i) => `${i ? 'L' : 'M'}${S(p).join(' ')}`).join('');
  };
  const keep = pts.map((_, i) => i);
  const dots = order.map((i, k) => { const [x, y] = S(pts[i]); return `<g><circle cx="${x}" cy="${y}" r="10" fill="${color}" stroke="#fff" stroke-width="2"/><text x="${x}" y="${y}" dy="3.6" text-anchor="middle">${k + 1}</text></g>`; }).join('');
  const o = from ? (() => { const [x, y] = S(from); return `<rect x="${x - 6}" y="${y - 6}" width="12" height="12" rx="3" fill="var(--label)" stroke="#fff" stroke-width="2"/>`; })() : '';
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="추천 동선 그림"><path d="${path(keep)}" class="cur"/><path d="${path(order)}" class="rec" style="stroke:${color}"/>${o}${dots}</svg>`;
}

const round5 = (m) => Math.ceil(m / 5) * 5;
function optimizeSheet(day = ui.day) {
  const t = trip();
  if (!t) return;
  const { places, free: R, anchor } = routeSet(t, day);
  if (!(R.length >= 3 || (anchor && R.length >= 2))) {
    toast(anchor ? '시간 미정 장소가 2곳 이상일 때 추천할 수 있어요' : '장소가 3곳 이상일 때 추천할 수 있어요', 'err');
    return;
  }
  const di = dayIndex(t, day), color = dayColor(t, day);
  const base = places.length - R.length;   // 시간이 정해진 장소 다음 번호부터
  const oldNo = new Map(places.map((x, i) => [x.id, i + 1]));
  const pts = R.map((x) => x.place), keep = R.map((_, i) => i);
  const st = { start: anchor ? 'anchor' : 'auto', loop: false, times: false, t0: '', stay: 60, gps: null, busy: false };
  const startOpts = anchor ? [['anchor', '마지막 일정 다음'], ['gps', '현재 위치']] : [['auto', '자동'], ['first', '지금 1번부터'], ['gps', '현재 위치']];
  const optsOf = () => (st.start === 'first' ? { start: 0, loop: st.loop } : st.start === 'gps' ? { from: st.gps, loop: st.loop }
    : st.start === 'anchor' ? { from: anchor.place, loop: st.loop } : { loop: st.loop });
  const compute = () => {
    const o = optsOf(), res = planRoute(pts, o), cur = routeDistance(pts, keep, o);
    const seq = res.order.map((i) => R[i]);
    const origin = o.from || null;
    let t0 = st.t0;
    if (!t0) t0 = anchor ? fromMin(Math.min(1435, toMin(anchor.time) + st.stay + round5(moveMin(distM(anchor.place, seq[0].place))))) : '10:00';
    let m = toMin(t0);
    const times = seq.map((x, k) => { if (k) m += st.stay + round5(moveMin(distM(seq[k - 1].place, x.place))); return m < 1440 ? fromMin(m) : null; });
    return { o, res, cur, seq, origin, t0, times, changed: res.order.some((v, i) => v !== i) };
  };
  const render = () => {
    const c = compute();
    const saved = c.cur - c.res.dist, pct = c.cur > 0 ? Math.round((saved / c.cur) * 100) : 0;
    const rows = c.seq.map((x, k) => {
      const prev = k ? c.seq[k - 1].place : c.origin;
      const d = prev ? distM(prev, x.place) : null;
      const from = k ? '' : st.start === 'gps' ? '현재 위치에서 ' : anchor ? `${anchor.title}에서 ` : '';
      const nn = base + k + 1, on = oldNo.get(x.id);
      const tm = st.times && c.times[k] ? fmtTime(c.times[k]) : null;
      return `<div class="row opt-row">
        <span class="no lg" style="--c:${color}">${nn}</span>
        <span class="c"><span class="t">${esc(x.title)}</span><small>${d != null ? esc(from + legText(d)) : '출발'}${on !== nn ? ` · <span class="was">기존 ${on}번</span>` : ''}</small></span>
        ${tm ? `<span class="aside">${tm.ap} ${tm.hm}</span>` : ''}
      </div>`;
    }).join('');
    const back = st.loop ? (() => { const end = c.origin || c.seq[0].place, d = distM(c.seq[c.seq.length - 1].place, end); return `<div class="row opt-row"><span class="no lg back">${icon('arrow.uturn')}</span><span class="c"><span class="t">${st.start === 'gps' ? '현재 위치' : anchor ? esc(anchor.title) : esc(c.seq[0].title)}로 돌아오기</span><small>${esc(legText(d))}</small></span></div>`; })() : '';
    $('#opt-box').innerHTML = `
      <div class="opt-map">${routeSVG(pts, c.res.order, { from: c.origin, loop: st.loop, color })}</div>
      <div class="opt-sum">
        <div><small>지금 순서</small><b>${fmtDist(c.cur)}</b></div>${icon('chevron.right', 'arr')}
        <div class="rec"><small>추천 순서</small><b style="color:${color}">${fmtDist(c.res.dist)}</b></div>
        <span class="save${saved >= 50 ? '' : ' same'}">${saved >= 50 ? `${fmtDist(saved)} 짧아요${pct ? ` (${pct}%)` : ''}` : '지금 순서가 가장 짧아요'}</span>
      </div>
      <div class="section-head">출발</div>
      <div class="list">
        <div class="row seg-cell" id="opt-start">${segHTML(startOpts, st.start)}</div>
        <label class="row kv"><span>${st.start === 'gps' ? '현재 위치로' : anchor ? '마지막 일정 장소로' : '출발한 곳으로'} 돌아오기</span><span class="switch"><input type="checkbox" id="opt-loop" ${st.loop ? 'checked' : ''}><i aria-hidden="true"></i></span></label>
      </div>
      ${st.busy ? `<div class="loading">${spinner()}현재 위치 확인 중…</div>` : ''}
      <div class="section-head">추천 순서</div>
      <div class="list">${rows}${back}</div>
      <div class="list">
        <label class="row kv"><span>예상 시간도 넣기</span><span class="switch"><input type="checkbox" id="opt-times" ${st.times ? 'checked' : ''}><i aria-hidden="true"></i></span></label>
        ${st.times ? `<label class="row kv"><span>첫 장소 도착</span><input type="time" class="pill-input" id="opt-t0" value="${c.t0}"></label>
          <div class="row kv stay"><span>장소마다 머무는 시간</span></div>
          <div class="row seg-cell" id="opt-stay">${segHTML([[30, '30분'], [60, '1시간'], [90, '1시간 30분'], [120, '2시간']], st.stay)}</div>` : ''}
      </div>
      <p class="section-foot">${anchor ? `시간이 정해진 일정 ${base}곳은 그대로 두고, 시간 미정 장소 ${R.length}곳의 순서만 정해요. ` : ''}직선 거리로 계산한 추천이라 실제 길·교통편에 따라 달라질 수 있어요.${st.times ? ' 이동 시간은 2km까지 걸어서, 그보다 멀면 대중교통으로 어림해요.' : ''}</p>`;
    $('#opt-go').disabled = !c.changed && !st.times;
  };
  openSheet({
    title: `동선 추천 · ${di >= 0 ? `Day ${di + 1}` : '기간 외'}`,
    left: cancelBtn(),
    right: '<button class="nav-btn strong" id="opt-go">적용</button>',
    large: true,
    body: '<div id="opt-box"></div>',
    onMount: (body) => {
      render();
      body.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-v]');
        if (!b) return;
        if (b.closest('#opt-stay')) { st.stay = Number(b.dataset.v); haptic(); render(); return; }
        if (!b.closest('#opt-start')) return;
        const v = b.dataset.v;
        if (v === 'gps' && !st.gps) {
          st.busy = true; render();
          try { st.gps = await getGPS(); } catch (err) { st.busy = false; render(); toast(err.message, 'err'); return; }
          st.busy = false;
        }
        st.start = v; haptic(); render();
      });
      body.addEventListener('change', (e) => {
        if (e.target.id === 'opt-loop') { st.loop = e.target.checked; render(); }
        if (e.target.id === 'opt-times') { st.times = e.target.checked; render(); }
        if (e.target.id === 'opt-t0' && e.target.value) { st.t0 = e.target.value; render(); }
      });
      $('#opt-go').onclick = () => {
        const c = compute();
        // 되돌리기용: 전체 순서와 바꾸는 장소들의 원래 시간
        ui.routeUndo = { tripId: t.id, day, ids: t.items.map((x) => x.id), times: Object.fromEntries(R.map((x) => [x.id, x.time || ''])) };
        const pos = R.map((x) => t.items.indexOf(x)).sort((a, b) => a - b);
        pos.forEach((p, k) => { t.items[p] = c.seq[k]; });
        if (st.times) c.seq.forEach((x, k) => { if (c.times[k]) x.time = c.times[k]; });
        ui.mapSel = null;
        save(); closeSheet(); refreshView();
        const saved = c.cur - c.res.dist;
        toast(saved >= 50 ? `추천 동선으로 바꿨어요 · ${fmtDist(saved)} 줄었어요` : '추천 동선으로 정리했어요');
      };
    },
  });
}
function undoRoute() {
  const u = ui.routeUndo, t = trip();
  if (!u || !t || u.tripId !== t.id) return;
  const byId = new Map(t.items.map((x) => [x.id, x]));
  const back = u.ids.map((id) => byId.get(id)).filter(Boolean);
  t.items = [...back, ...t.items.filter((x) => !u.ids.includes(x.id))];
  Object.entries(u.times).forEach(([id, tm]) => { const x = byId.get(id); if (x) x.time = tm; });
  ui.routeUndo = null; ui.mapSel = null;
  save(); refreshView();
  toast('원래 순서로 되돌렸어요');
}

/* ---------- 지도 탭 ----------
   하루 동선: 번호 핀(= 일정 목록의 번호)을 시간순으로 잇고, 아래 카드 줄에 같은 번호의 일정과 다음 장소까지의 이동을 보여 준다.
   카드를 넘기면 핀이 따라 강조되고, 핀을 누르면 카드가 따라온다. ‘전체 일정’은 날짜별 색으로 모든 날의 동선을 겹쳐 보여 준다. */
let map, layers, mapBounds = [], flightBounds = [], stopMarkers = {}, rpGuard = 0;
// mapKey: 지금 지도가 맞춰 보여 주는 대상(여행·날짜·장소 위치). 같으면 다시 그려도 보던 화면을 그대로 둔다.
// mapEnter: 다른 탭에서 막 들어왔는지 (그땐 움직이는 대신 바로 보여 준다)
let mapKey = '', mapEnter = true;
// 처음 화면: 하루 동선 전체(homeView) + 첫 장소 카드(homeSel). 여기서 벗어나면 ‘초기화’ 버튼이 나타난다
let homeView = null, homeSel = null;
function ensureMap() {
  if (map) return;
  // zoomSnap 0: 손가락으로 벌린 만큼 그대로 멈추고(정수 배율로 튕기지 않음), 화면 맞춤도 딱 맞는 배율을 쓴다
  map = L.map('map', { zoomControl: false, attributionControl: true, zoomSnap: 0, zoomDelta: 1, wheelPxPerZoomLevel: 90 }).setView([37.5665, 126.978], 12);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  map.attributionControl.setPrefix(false);
  layers = { saved: L.layerGroup().addTo(map), route: L.layerGroup().addTo(map), plan: L.layerGroup().addTo(map), res: L.layerGroup().addTo(map), me: L.layerGroup().addTo(map) };
  $('#map-me').innerHTML = icon('location');
  $('#map-reset').innerHTML = `${icon('arrow.counterclockwise')}<span>초기화</span>`;
  map.on('moveend', syncReset);
}
const pinIcon = (html, style = '', cls = '', size = 30) => L.divIcon({
  html: `<div class="pin ${cls}" style="${style}">${html}</div>`, className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2],
});
// 지도 위아래를 가리는 버튼·카드 줄을 피해서 맞춘다
function mapPad() {
  // 핀 반지름(약 16px)만큼 더 띄워서 핀이 위쪽 버튼·아래 카드에 걸치지 않게
  const top = $('.map-top').getBoundingClientRect().bottom + 24;
  const P = $('#route-panel');
  const ref = !P.hidden && P.offsetHeight ? P.getBoundingClientRect().top : $('#tabbar').getBoundingClientRect().top;
  return { paddingTopLeft: [36, Math.max(60, top)], paddingBottomRight: [36, Math.max(40, innerHeight - ref + 28)] };
}
// 버튼·카드 줄에 가리지 않는 영역 안에 points 가 들어오는 중심·배율.
// min 보다 더 줄여야 다 들어오면 min 에서 멈추고 anchor 를 그 영역 가운데에 둔다.
function frame(points, { max = 17, min = 3, anchor = null } = {}) {
  const p = mapPad(), tl = L.point(p.paddingTopLeft), br = L.point(p.paddingBottomRight);
  const b = L.latLngBounds(points);
  let z = map.getBoundsZoom(b, false, tl.add(br));
  const short = z < min;
  z = Math.max(min, Math.min(max, Math.floor(z * 4) / 4));
  const mid = short && anchor ? map.project(anchor, z) : map.project(b.getSouthWest(), z).add(map.project(b.getNorthEast(), z)).divideBy(2);
  return { center: map.unproject(mid.add(br.subtract(tl).divideBy(2)), z), zoom: z };
}
// 지도를 부드럽게 옮긴다: 배율이 같고 가까우면 미끄러지듯, 아니면 살짝 멀어졌다 다가가듯 (동작 줄이기: 바로)
function glide({ center, zoom }, instant = false) {
  zoom = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), zoom));
  if (instant || reduceMotion.matches) { map.setView(center, zoom, { animate: false }); return; }
  const z0 = map.getZoom(), dz = Math.abs(zoom - z0), W = Math.max(320, map.getSize().x);
  const px = map.project(map.getCenter(), z0).distanceTo(map.project(center, z0));
  if (dz < 0.05 && px < 3) return;
  if (dz < 0.05 && px < W * 1.5) { map.panTo(center, { animate: true, duration: 0.5, easeLinearity: 0.2 }); return; }
  map.flyTo(center, zoom, { duration: Math.min(1.2, 0.45 + 0.08 * dz + 0.3 * Math.log2(1 + px / W)), easeLinearity: 0.2 });
}
function overview() {
  if (mapBounds.length) return frame(mapBounds, { max: mapBounds.length === 1 ? 16 : 17 });
  if (ui.gps) return { center: L.latLng(ui.gps.lat, ui.gps.lon), zoom: 15 };
  return null;
}
function fitMap(instant = false) { homeView = overview(); if (homeView) glide(homeView, instant); }
// 지도를 처음 화면으로: 하루 동선 전체 + 첫 장소 카드
function resetMap() {
  if (!map) return;
  haptic();
  if (homeSel && stopMarkers[homeSel]) selectStop(homeSel, { pan: false });
  const b = $('#map-reset');
  if (document.activeElement === b) $('#map-day').focus();
  b.classList.remove('on'); b.setAttribute('aria-hidden', 'true'); b.tabIndex = -1;
  fitMap();   // 다 옮겨 가면 moveend → syncReset 이 다시 확인
}
function syncReset() {
  const b = $('#map-reset');
  if (!b || !map) return;
  let off = !!homeView && Math.abs(map.getZoom() - homeView.zoom) > 0.1;
  if (homeView && !off) { const z = map.getZoom(); off = map.project(map.getCenter(), z).distanceTo(map.project(homeView.center, z)) > 24; }
  if (homeSel && stopMarkers[homeSel] && ui.mapSel !== homeSel) off = true;
  b.classList.toggle('on', off);
  b.setAttribute('aria-hidden', String(!off));
  b.tabIndex = off ? 0 : -1;
}
// 고른 곳을 따라가며 확대: 이 장소와 카드에 적힌 다음 장소까지를 함께 보여 준다
function stopView(cur) {
  const s = cur.s, here = [s.pt.lat, s.pt.lon];
  if (s.x.flight && !s.arr) return s.out ? frame([here, [s.out.lat, s.out.lon]], { max: 14 }) : frame([here], { max: 14 });
  if (cur.next && s.out) return frame([[s.out.lat, s.out.lon], cur.next], { max: 17, min: 12.5, anchor: here });
  return frame([here], { max: 16.5 });
}
// 하루의 동선 그리기. sel=true 이면 카드와 연결해 고를 수 있게 마커를 기억한다
function drawDay(t, day, color, sel) {
  const stops = dayStops(t, day);
  stops.forEach((s, k) => {
    const x = s.x, id = stopId(s);
    const label = s.n ? String(s.n) : icon('airplane');
    const style = `--c:${s.arr ? '#5856D6' : color}`;
    const ll = [s.pt.lat, s.pt.lon];
    // 화면 맞춤은 장소 위주로: 멀리 있는 출발 공항까지 넣으면 장소들이 한 점으로 뭉친다
    (s.n ? mapBounds : flightBounds).push(ll);
    const z = s.n ? 600 + k : 500;
    const m = L.marker(ll, { icon: pinIcon(label, style), title: s.arr ? `${apName(x.flight.to)} 도착` : x.title, zIndexOffset: z, keyboard: false })
      .on('click', () => { if (sel) selectStop(id); else { ui.mapAll = false; ui.day = day; ui.mapSel = id; renderMap(); } })
      .addTo(layers.plan);
    const nx = stops[k + 1];
    if (sel) stopMarkers[id] = { m, label, style, z, s, next: nx ? [nx.pt.lat, nx.pt.lon] : null };
    // 같은 날 도착하는 항공편: 도착 공항 핀 (보라)
    if (x.flight && !s.arr && s.out) {
      flightBounds.push([s.out.lat, s.out.lon]);
      L.marker([s.out.lat, s.out.lon], { icon: pinIcon(icon('airplane'), '--c:#5856D6'), title: `${apName(x.flight.to)} 도착`, zIndexOffset: 400, keyboard: false })
        .on('click', () => (sel ? selectStop(id) : null)).addTo(layers.plan);
    }
    // 다음 장소까지의 선 + 가운데 방향 화살표
    if (!nx || !s.out) return;
    const a = [s.out.lat, s.out.lon], b = [nx.pt.lat, nx.pt.lon];
    if (s.to < 15) return;
    L.polyline([a, b], { color: '#fff', weight: 8, opacity: 0.85, lineCap: 'round', interactive: false }).addTo(layers.route);
    L.polyline([a, b], { color, weight: 4.5, opacity: 0.95, lineCap: 'round', interactive: false }).addTo(layers.route);
    if (s.to > 150) {
      const p1 = map.project(a, 10), p2 = map.project(b, 10);
      const deg = (Math.atan2(p2.y - p1.y, p2.x - p1.x) * 180) / Math.PI;
      L.marker([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], { interactive: false, keyboard: false,
        icon: L.divIcon({ className: '', iconSize: [18, 18], iconAnchor: [9, 9], html: `<div class="leg-arrow" style="--c:${color};transform:rotate(${deg.toFixed(1)}deg)"><svg viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg></div>` }) }).addTo(layers.route);
    }
  });
  return stops;
}
const stopId = (s) => (s.arr ? `${s.x.id}:arr` : s.x.id);
function stopCard(s, next, color) {
  const x = s.x, f = x.flight, tm = fmtTime(s.arr ? f.arr : x.time);
  const when = tm ? `${tm.ap} ${tm.hm}` : '시간 미정';
  const title = s.arr ? `${apName(f.to)} 도착` : f ? `${f.no} ${apName(f.from)} → ${apName(f.to)}` : x.title;
  const sub = s.arr ? `${f.no} · ${fmtDate(x.date)} 출발한 편` : f ? `${when} 출발${depTerm(f) ? ` · ${apName(f.from)} ${depTerm(f)}` : ''}` : x.place.name !== x.title ? x.place.name : '';
  const leg = !next ? (f && !s.arr && !s.out ? '도착은 다음 날이에요' : '이 날의 마지막 장소')
    : s.to == null ? '' : `${next.n ? `${next.n}번` : '다음'}까지 ${legText(s.to)}`;
  return `<button class="rc${ui.mapSel === stopId(s) ? ' sel' : ''}" data-stop="${esc(stopId(s))}">
    <span class="rc-top"><span class="no lg" style="--c:${s.arr ? '#5856D6' : color}">${s.n || icon('airplane')}</span><small>${esc(s.arr ? (tm ? `${tm.ap} ${tm.hm} 도착` : '도착') : f ? '항공편' : when)}</small>${x.done ? icon('checkmark.circle.fill', 'ok') : ''}</span>
    <b>${esc(title)}</b>
    ${sub ? `<span class="rc-sub">${esc(sub)}</span>` : ''}
    ${leg ? `<span class="rc-leg">${next ? icon('figure.walk') : icon('flag')}<span>${esc(leg)}</span></span>` : ''}
  </button>`;
}
function renderMap() {
  ensureMap();
  setTimeout(() => map.invalidateSize(), 60);
  Object.values(layers).forEach((l) => l.clearLayers());
  const t = trip();
  mapBounds = []; flightBounds = []; stopMarkers = {}; homeSel = null;
  const dayBtn = $('#map-day'), P = $('#route-panel');
  P.hidden = true; P.innerHTML = '';
  if (t && ui.mapAll) {
    const days = tripDays(t);
    dayBtn.innerHTML = `${icon('calendar')}<span>전체 일정 · ${days.length}일</span>${icon('chevron.down', 'sm')}`;
    dayBtn.hidden = false;
    const chips = days.map((d, i) => {
      const n = drawDay(t, d, dayColor(t, d), false).filter((s) => s.n).length;
      return n ? `<button class="rp-day" data-day="${d}"><i style="--c:${dayColor(t, d)}"></i><span>Day ${i + 1}</span><small>${n}곳</small></button>` : '';
    }).join('');
    P.innerHTML = `<div class="rp-head"><span class="rp-sum glass">날짜를 누르면 그날 동선만 보여요</span></div><div class="rp-days">${chips || '<span class="rp-sum glass">지도에 표시할 장소가 없어요</span>'}</div>`;
    P.hidden = false;
  } else if (t && ui.day) {
    const days = tripDays(t);
    const di = days.indexOf(ui.day), color = dayColor(t, ui.day);
    dayBtn.innerHTML = `${icon('calendar')}<span>${di >= 0 ? `Day ${di + 1} · ${fmtDate(ui.day)}` : '기간 외 일정'}</span>${icon('chevron.down', 'sm')}`;
    dayBtn.hidden = false;
    const stops = drawDay(t, ui.day, color, true);
    const places = stops.filter((s) => s.n).length, total = stopsDist(stops);
    P.innerHTML = `<div class="rp-head">
        <span class="rp-sum glass"><i style="--c:${color}"></i><span>${stops.length ? `${places ? `장소 ${places}곳` : '항공편'}${total >= 30 ? ` · 이동 ${fmtDist(total)}` : ''}` : '이 날은 지도에 표시할 장소가 없어요'}</span></span>
        ${canOptimize(t, ui.day) ? `<button class="glass capsule-btn rp-opt" data-a="optimize">${icon('sparkles')}<span>동선 추천</span></button>` : ''}
      </div>
      ${stops.length ? `<div class="rp-cards" id="rp-cards"><span class="rp-sp"></span>${stops.map((s, k) => stopCard(s, stops[k + 1], color)).join('')}<span class="rp-sp"></span></div>` : ''}`;
    P.hidden = false;
    homeSel = stops.length ? stopId(stops.find((s) => s.n) || stops[0]) : null;
    if (stops.length && !stopMarkers[ui.mapSel]) ui.mapSel = homeSel;
  } else dayBtn.hidden = true;
  $('#tab-map').style.setProperty('--rp-h', P.hidden ? '0px' : `${P.offsetHeight + 8}px`);
  const c = CATS[ui.cat] || CATS.food;
  ui.results.forEach((r) => {
    L.marker([r.lat, r.lon], { icon: pinIcon(icon(c.icon), `--c:${c.color}`, '', 28), title: r.tags['name:ko'] || r.tags.name })
      .on('click', () => openPlace(r)).addTo(layers.res);
    mapBounds.push([r.lat, r.lon]);
  });
  if (ui.gps) L.marker([ui.gps.lat, ui.gps.lon], { icon: pinIcon('', '', 'me', 18), interactive: false }).addTo(layers.me);
  if (!mapBounds.length) mapBounds = flightBounds;   // 항공편만 있는 날
  // 구글에서 가져온 저장 장소: 지금 보는 동선·추천 근처만 작은 별로 (화면 맞춤에는 넣지 않는다)
  const ref = mapBounds.length ? mapBounds : ui.gps ? [[ui.gps.lat, ui.gps.lon]] : [];
  if (ref.length && SAVED.all().length) {
    const bb = L.latLngBounds(ref), c = bb.getCenter(), r = Math.max(10000, distM({ lat: c.lat, lon: c.lng }, { lat: bb.getNorth(), lon: bb.getEast() }) * 1.6);
    SAVED.all().filter((p) => distM({ lat: c.lat, lon: c.lng }, p) <= r).slice(0, 400).forEach((p) => {
      L.marker([p.lat, p.lon], { icon: pinIcon(icon('star.fill'), `--c:${SAVED_C}`, 'saved', 22), title: `★ ${p.name}`, zIndexOffset: 100, keyboard: false })
        .on('click', () => openSaved(p)).addTo(layers.saved);
    });
  }
  if (stopMarkers[ui.mapSel]) selectStop(ui.mapSel, { pan: false, scroll: 'instant' });
  map.invalidateSize({ pan: false });   // 탭이 막 보이게 된 경우: 크기를 먼저 맞춰야 화면 맞춤이 정확하다
  // 보던 날·같은 장소들이면 화면을 그대로 두고(다른 탭에 다녀와도, 일정을 고쳐도), 바뀌었을 때만 새로 맞춘다.
  // 지도를 보는 중에 바뀌면(날짜 바꾸기·동선 추천) 그 자리에서 부드럽게 옮겨 간다.
  const enter = mapEnter, key = JSON.stringify([t ? t.id : '', ui.mapAll ? '*' : ui.day, mapBounds, flightBounds]);
  mapEnter = false;
  if (key !== mapKey || !homeView) homeView = overview();
  if (ui.focus) {
    const f = ui.focus, cur = stopMarkers[ui.mapSel];
    ui.focus = null;
    glide(cur && cur.s.pt.lat === f.lat && cur.s.pt.lon === f.lon ? stopView(cur) : frame([[f.lat, f.lon]], { max: 17 }), enter);
  } else if (key !== mapKey && homeView) glide(homeView, enter || !mapKey);
  mapKey = key;
  syncReset();
}
// 동선 한 곳 고르기: 핀 강조 + 카드 강조 (+ 카드 줄 스크롤 · 지도 이동)
function selectStop(id, { pan = true, scroll = true } = {}) {
  const prev = stopMarkers[ui.mapSel];
  if (prev && ui.mapSel !== id) prev.m.setIcon(pinIcon(prev.label, prev.style)).setZIndexOffset(prev.z);
  ui.mapSel = id;
  const cur = stopMarkers[id];
  if (!cur) return;
  cur.m.setIcon(pinIcon(cur.label, cur.style, 'sel')).setZIndexOffset(3000);
  if (pan) glide(stopView(cur));
  $$('#route-panel .rc').forEach((c) => { const on = c.dataset.stop === id; c.classList.toggle('sel', on); c.setAttribute('aria-current', String(on)); });
  syncReset();
  const card = $(`#route-panel .rc[data-stop="${CSS.escape(id)}"]`);
  if (card && scroll) {
    rpGuard = Date.now();
    const box = card.parentElement;
    const left = card.offsetLeft - (box.clientWidth - card.offsetWidth) / 2;
    box.scrollTo({ left, behavior: scroll === 'instant' || reduceMotion.matches ? 'auto' : 'smooth' });
  }
}
$('#route-panel').addEventListener('click', (e) => {
  const day = e.target.closest('[data-day]');
  if (day) { ui.mapAll = false; ui.day = day.dataset.day; ui.mapSel = null; haptic(); renderMap(); return; }
  if (e.target.closest('[data-a="optimize"]')) { optimizeSheet(ui.day); return; }
  const c = e.target.closest('[data-stop]');
  if (!c) return;
  const id = c.dataset.stop;
  if (id !== ui.mapSel) { selectStop(id); return; }
  const s = stopMarkers[id];   // 고른 카드를 한 번 더 누르면 상세
  if (s) openItemDetail(s.s.x);
});
// 카드를 손으로 넘기면 가운데 온 카드를 고른다 (스크롤 이벤트는 거품이 안 올라와서 capture)
let rpTimer = 0;
$('#route-panel').addEventListener('scroll', (e) => {
  const box = e.target;
  if (!box.classList || !box.classList.contains('rp-cards')) return;
  clearTimeout(rpTimer);
  rpTimer = setTimeout(() => {
    if (Date.now() - rpGuard < 700) return;
    const mid = box.getBoundingClientRect().left + box.clientWidth / 2;
    let best = null, bd = Infinity;
    $$('.rc', box).forEach((c) => { const r = c.getBoundingClientRect(), d = Math.abs(r.left + r.width / 2 - mid); if (d < bd) { bd = d; best = c; } });
    if (best && best.dataset.stop !== ui.mapSel) { haptic(); selectStop(best.dataset.stop, { scroll: false }); }
  }, 120);
}, true);
$('#map-day').addEventListener('click', (e) => {
  const t = trip();
  if (!t) return;
  const days = tripDays(t);
  showMenu(e.currentTarget, [
    [{ label: '전체 일정', sub: '날짜별 색으로 모든 동선', checked: !!ui.mapAll, run: () => { ui.mapAll = true; ui.mapSel = null; renderMap(); } }],
    days.map((d, i) => ({
      label: `Day ${i + 1}`, sub: fmtLongDate(d), checked: !ui.mapAll && d === ui.day,
      run: () => { ui.mapAll = false; ui.day = d; ui.mapSel = null; renderMap(); },
    })),
  ], 'left');
});
$('#map-me').addEventListener('click', async () => {
  try {
    const g = await getGPS();
    ensureMap();
    layers.me.clearLayers();
    L.marker([g.lat, g.lon], { icon: pinIcon('', '', 'me', 18), interactive: false }).addTo(layers.me);
    glide({ center: L.latLng(g.lat, g.lon), zoom: Math.max(map.getZoom(), 16) });
  } catch (err) { toast(err.message, 'err'); }
});
$('#map-reset').addEventListener('click', resetMap);

/* ---------- Claude 연동 ---------- */
function claudeSheet() {
  const today = isoDate(new Date());
  openSheet({
    title: 'Claude로 일정 만들기',
    left: cancelBtn(),
    large: true,
    body: `
      <p class="sheet-intro">${icon('sparkles')}<span>조건을 적고 Claude에서 열면 Claude가 일정을 짜 줘요. 답변 마지막의 코드 블록을 복사해 ‘Claude 답변 붙여넣기’로 가져오세요.</span></p>
      <div class="list">
        <div class="row field"><input id="c-dest" placeholder="여행지 (예: 오사카, 제주도)" maxlength="40" autocomplete="off"></div>
        <div class="row field"><input id="c-people" placeholder="인원·동행 (예: 부모님과 3명)" maxlength="60" autocomplete="off"></div>
        <div class="row field"><input id="c-flights" placeholder="항공편 (선택, 예: 가는 편 KE703 09:05 · 오는 편 KE704)" maxlength="120" autocomplete="off"></div>
      </div>
      <div class="list">
        <label class="row kv"><span>시작</span><input type="date" class="pill-input" id="c-start" value="${today}"></label>
        <label class="row kv"><span>종료</span><input type="date" class="pill-input" id="c-end" value="${addDays(today, 2)}"></label>
      </div>
      <div class="list"><div class="row field"><textarea id="c-style" rows="3" placeholder="원하는 스타일 (예: 맛집 위주, 많이 걷지 않게, 쇼핑 시간 포함)"></textarea></div></div>
      <div class="pad"><button class="btn filled wide" id="c-open">${icon('sparkles')}Claude에서 열기</button></div>
      <div class="section-head">다른 방법</div>
      <div class="list">
        <button class="row tint" id="c-copy">${icon('doc.on.doc', 'lead')}프롬프트만 복사</button>
        <button class="row tint" id="c-convert">${icon('refresh', 'lead')}이미 짠 일정 변환 요청 복사</button>
        <button class="row tint" id="c-paste">${icon('doc.on.clipboard', 'lead')}Claude 답변 붙여넣기</button>
      </div>
      <p class="section-foot">‘프롬프트만 복사’는 Claude 앱에 직접 붙여넣을 때 쓰세요. ‘변환 요청’은 Claude와 이미 일정을 짠 대화에 붙여넣으면 앱 형식으로 바꿔 줘요.</p>`,
    onMount: () => {
      const prompt = () => buildPrompt({
        dest: $('#c-dest').value.trim(), start: $('#c-start').value, end: $('#c-end').value,
        people: $('#c-people').value.trim(), style: $('#c-style').value.trim(), flights: $('#c-flights').value.trim(),
      });
      $('#c-open').onclick = async () => {
        const p = prompt();
        await copyText(p, '프롬프트도 복사해 두었어요');
        window.open('https://claude.ai/new?q=' + encodeURIComponent(p), '_blank', 'noopener');
      };
      $('#c-copy').onclick = () => copyText(prompt(), '프롬프트를 복사했어요');
      $('#c-convert').onclick = () => copyText(CONVERT_PROMPT, '변환 요청을 복사했어요');
      $('#c-paste').onclick = pasteSheet;
    },
  });
}

function pasteSheet() {
  openSheet({
    title: '일정 가져오기',
    left: cancelBtn(),
    right: '<button class="nav-btn strong" id="p-go" disabled>다음</button>',
    large: true,
    body: `
      <div class="list">
        <button class="row tint" id="p-clip">${icon('doc.on.clipboard', 'lead')}클립보드에서 붙여넣기</button>
        <div class="row field"><textarea id="p-text" rows="10" placeholder="Claude 답변의 JSON 코드 블록이나 답변 전체를 붙여넣으세요" aria-label="붙여넣을 내용"></textarea></div>
      </div>
      <p class="section-foot">Claude가 출력한 {"tripmate":1, …} 코드 블록은 새 여행으로, 항공편 조회 답변 {"tripmate_flight":1, …}은 해당 항공편의 시각·터미널·게이트 업데이트로 가져와요. 답변 전체를 붙여넣어도 괜찮아요.</p>`,
    onMount: () => {
      const ta = $('#p-text');
      const sync = () => { $('#p-go').disabled = !ta.value.trim(); };
      ta.addEventListener('input', sync);
      $('#p-clip').onclick = async () => {
        try { ta.value = await navigator.clipboard.readText(); sync(); }
        catch { toast('입력란을 길게 눌러 붙여넣어 주세요', 'err'); ta.focus(); }
      };
      $('#p-go').onclick = async () => {
        const u = parseFlightUpdate(ta.value);
        if (u) { applyFlightUpdate(u); return; }
        let trips;
        try { trips = parseImport(ta.value); } catch (e) { toast(e.message, 'err'); return; }
        // 일정 업데이트 요청에 대한 답(update: 여행 id)이면 그 여행과 비교
        const target = trips.length === 1 && trips[0].update ? state.trips.find((x) => x.id === trips[0].update) : null;
        if (target) { updatePreview(target, trips[0]); return; }
        // 보고 있는 여행과 날짜가 겹치면: 이 여행에 반영할지 새 여행으로 만들지 묻는다
        const cur = ui.view === 'trip' ? trip() : null, p = trips[0];
        if (cur && trips.length === 1 && !(p.end < cur.start || p.start > cur.end)) {
          const a = await actionSheet({ title: '어떻게 가져올까요?', message: `‘${cur.name}’과 날짜가 겹치는 일정이에요.`,
            actions: [{ label: `‘${cur.name}’에 반영 (바뀐 곳만)`, k: 'upd' }, { label: '새 여행으로 추가', k: 'new' }] });
          if (!a) return;
          if (a.k === 'upd') { updatePreview(cur, p); return; }
        }
        previewImport(trips);
      };
    },
  });
}

function previewImport(trips) {
  const total = trips.reduce((n, t) => n + t.items.length, 0);
  const places = trips.reduce((n, t) => n + t.items.filter((x) => x.q && !x.q.exact).length, 0);
  openSheet({
    title: '가져오기',
    left: cancelBtn(),
    right: `<button class="nav-btn strong" id="imp-go">추가</button>`,
    large: true,
    body: `
      <div id="imp-prog" hidden><div class="progress"><div id="imp-bar"></div></div><p class="hint" id="imp-msg" style="margin-top:0"></p></div>
      ${trips.map((t) => `
        <div class="section-head prominent"><span class="h">${esc(t.name)}</span><span class="s">${fmtRange(t)}</span></div>
        <div class="list">${t.items.map((x) => {
          const tm = fmtTime(x.time);
          const di = tripDays(t).indexOf(x.date);
          return `<div class="row item"><span class="tm">${tm ? `<small>${tm.ap}</small><b>${tm.hm}</b>` : '<small>시간</small><b>미정</b>'}</span>
            <span class="c"><span class="t">${x.flight ? icon('airplane', 'fl') : ''}${esc(x.title)}</span>${x.q ? `<span class="s">${icon(x.flight ? 'airplane' : 'mappin')}<span>${esc(x.flight ? [x.flight.no, airlineOf(x.flight.no), x.flight.arr ? `${x.flight.arr} 도착` : ''].filter(Boolean).join(' · ') : x.q.name)}</span></span>` : ''}
            <span class="w">${di >= 0 ? `Day ${di + 1} · ` : ''}${fmtDate(x.date)}</span></span></div>`;
        }).join('')}</div>`).join('')}
      <p class="section-foot">일정 ${total}개를 새 여행으로 추가해요. 장소 ${places}곳의 위치는 지도에서 자동으로 찾아요${places > 3 ? ` (약 ${Math.ceil(places * 1.2)}초)` : ''}.</p>`,
    onMount: () => {
      $('#imp-go').onclick = async () => {
        $('#imp-go').disabled = true;
        $('#imp-prog').hidden = false;
        let lastId = null, missed = 0;
        for (const t of trips) {
          const items = await resolvePlaces(t.items, (i, n) => {
            const bar = $('#imp-bar'), msg = $('#imp-msg');
            if (bar) bar.style.width = `${Math.round((i / n) * 100)}%`;
            if (msg) msg.textContent = `장소 위치 확인 중… ${i}/${n}`;
          });
          missed += items.filter((x) => x._missed).length;
          const nt = { id: uid(), name: t.name, start: t.start, end: t.end, items: items.map(({ _missed, ref, ...x }) => ({ id: uid(), ...x })) };
          state.trips.push(nt); lastId = nt.id;
        }
        save(); closeSheet();
        openTrip(lastId, { animate: false });
        if (missed) toast(`위치를 못 찾은 장소 ${missed}곳은 편집에서 지정해 주세요`, 'err');
        else toast('일정을 가져왔어요');
      };
    },
  });
}

/* ---------- 일정 업데이트 ----------
   바뀐 내용을 Claude 에게 보내 전체 일정을 다시 받고(일정마다 id 를 붙여 보낸다), 붙여넣으면 지금 일정과 비교해
   바뀐 일정 · 새 일정 · 빠지는 일정을 골라 반영한다. 반영 뒤에는 일정 탭에서 한 번 되돌릴 수 있다. */
let updDraft = { tripId: '', what: '', text: '' };
function updateSheet(t = trip()) {
  if (!t) return;
  if (updDraft.tripId !== t.id) updDraft = { tripId: t.id, what: '', text: '' };
  openSheet({
    title: '일정 업데이트',
    left: cancelBtn(),
    right: `<button class="nav-btn strong" id="u-go" ${updDraft.text.trim() ? '' : 'disabled'}>다음</button>`,
    large: true,
    body: `
      <p class="sheet-intro">${icon('refresh')}<span>일정이 바뀌었나요? 바뀐 내용을 적어 Claude에게 보내면 전체 일정을 고쳐 줘요. 답변을 붙여넣으면 달라진 곳만 보여 주고, 골라서 반영할 수 있어요.</span></p>
      <div class="section-head">1. 무엇이 바뀌었나요?</div>
      <div class="list"><div class="row field"><textarea id="u-what" rows="3" maxlength="600" placeholder="예: 둘째 날 비 소식이 있어 실내 위주로 바꿔 줘 · 귀국편이 KE704 19:40 출발로 바뀌었어 · 셋째 날 오후 일정은 빼 줘" aria-label="바뀐 내용">${esc(updDraft.what)}</textarea></div></div>
      <div class="pad"><button class="btn filled wide" id="u-open">${icon('sparkles')}Claude에게 보내기</button></div>
      <div class="list"><button class="row tint" id="u-copy">${icon('doc.on.doc', 'lead')}요청만 복사</button></div>
      <p class="section-foot">지금 일정 ${t.items.length}개를 일정 번호와 함께 보내요. Claude 답변 마지막의 코드 블록(또는 답변 전체)을 복사해 아래에 붙여넣으세요.</p>
      <div class="section-head">2. Claude 답변 붙여넣기</div>
      <div class="list">
        <button class="row tint" id="u-clip">${icon('doc.on.clipboard', 'lead')}클립보드에서 붙여넣기</button>
        <div class="row field"><textarea id="u-text" rows="6" placeholder="Claude 답변의 JSON 코드 블록이나 답변 전체" aria-label="Claude 답변">${esc(updDraft.text)}</textarea></div>
      </div>
      <div class="section-head">날짜만 바뀌었나요?</div>
      <div class="list"><button class="row tint" id="u-dates">${icon('calendar', 'lead')}<span class="c"><span>여행 날짜 옮기기</span><small>날짜를 바꾸면 모든 일정이 함께 옮겨져요</small></span>${icon('chevron.right', 'chev')}</button></div>`,
    onMount: () => {
      const what = $('#u-what'), ta = $('#u-text');
      what.addEventListener('input', () => { updDraft.what = what.value; });
      const sync = () => { updDraft.text = ta.value; $('#u-go').disabled = !ta.value.trim(); };
      ta.addEventListener('input', sync);
      $('#u-open').onclick = () => {
        const p = UPD.prompt(t, what.value), url = 'https://claude.ai/new?q=' + encodeURIComponent(p);
        if (url.length <= 8000) { window.open(url, '_blank', 'noopener'); return; }
        // 일정이 길어 주소에 다 못 담으면: 요청을 복사해 두고 새 대화를 연다
        copyText(p, '요청을 복사했어요. Claude 입력란에 붙여넣으세요');
        window.open('https://claude.ai/new', '_blank', 'noopener');
      };
      $('#u-copy').onclick = () => copyText(UPD.prompt(t, what.value), '요청을 복사했어요');
      $('#u-clip').onclick = async () => {
        try { ta.value = await navigator.clipboard.readText(); sync(); }
        catch { toast('입력란을 길게 눌러 붙여넣어 주세요', 'err'); ta.focus(); }
      };
      $('#u-dates').onclick = () => editTrip(t);
      $('#u-go').onclick = () => {
        let u;
        try { [u] = parseImport(ta.value); } catch (e) { toast(e.message, 'err'); return; }
        updatePreview(t, u);
      };
    },
  });
}
const flKey = { 'f.no': '편명', 'f.from': '출발 공항', 'f.to': '도착 공항', 'f.arr': '도착 시각', 'f.arrDate': '도착 날짜' };
function changeText(c) {
  const v = (k, x) => (!x ? '없음' : k === 'date' || k === 'f.arrDate' ? fmtDate(x) : k === 'f.from' || k === 'f.to' ? apName(x) : x);
  if (c.k === 'time') return `시간 ${c.a || '미정'} → ${c.b || '미정'}`;
  const label = { date: '날짜', title: '이름', place: '장소' }[c.k] || flKey[c.k] || c.k;
  return `${label} ${v(c.k, c.a)} → ${v(c.k, c.b)}`;
}
function updatePreview(t, u) {
  const d = UPD.diff(t, u);
  const sel = { trip: !!d.trip.start, c: d.changed.map(() => true), o: d.order.map(() => true), a: d.added.map(() => true), r: d.removed.map(() => !d.partial) };
  const when = (x) => [fmtDate(x.date), x.time || '시간 미정'].join(' · ');
  const ck = (on, key, i, label) => `<button class="ck" data-k="${key}" data-i="${i}" role="checkbox" aria-checked="${on}" aria-label="${esc(label)}">${icon(on ? 'checkmark.circle.fill' : 'circle')}</button>`;
  const render = () => {
    const box = $('#up-body');
    if (!box) return;
    const n = (sel.trip ? 1 : 0) + [...sel.c, ...sel.o, ...sel.a, ...sel.r].filter(Boolean).length;
    const total = (d.trip.start ? 1 : 0) + d.changed.length + d.order.length + d.added.length + d.removed.length;
    let html = '';
    if (!total) {
      html = `<div class="scan-empty">${icon('checkmark.circle')}<span>바뀐 곳이 없어요. 답변의 일정이 지금 일정과 같아요.</span></div>`;
    } else {
      html += `<p class="hint up-sum">${[d.trip.start ? '여행 기간' : '', d.changed.length ? `바뀐 일정 ${d.changed.length}` : '', d.order.length ? `방문 순서 ${d.order.length}일` : '', d.added.length ? `새 일정 ${d.added.length}` : '', d.removed.length ? `빠지는 일정 ${d.removed.length}` : '', d.same.length ? `그대로 ${d.same.length}` : ''].filter(Boolean).join(' · ')}</p>`;
      if (d.trip.start) {
        html += `<div class="section-head">여행 기간</div><div class="list"><div class="row scan-f${sel.trip ? ' on' : ''}">${ck(sel.trip, 'trip', 0, '여행 기간 바꾸기')}
          <span class="c"><span class="t">${esc(fmtRange(t))} → ${esc(fmtRange(d.trip))}</span><small>일정 날짜는 아래 바뀐 일정대로 옮겨져요</small></span></div></div>`;
      }
      const sec = (title, list, key, row) => (list.length ? `<div class="section-head">${title}</div><div class="list">${list.map((x, i) => row(x, i)).join('')}</div>` : '');
      html += sec('바뀐 일정', d.changed, 'c', (e, i) => `<div class="row scan-f${sel.c[i] ? ' on' : ''}">${ck(sel.c[i], 'c', i, `${e.o.title} 바꾸기`)}
        <span class="c"><span class="t">${esc(e.n.title || e.o.title)}</span>${e.c
          // 이름과 장소가 같은 값으로 바뀌면 한 줄만
          .filter((c) => !(c.k === 'title' && e.c.some((x) => x.k === 'place' && UPD.norm(x.b) === UPD.norm(c.b) && UPD.norm(x.a) === UPD.norm(c.a))))
          .map((c) => `<small class="chg">${esc(changeText(c))}</small>`).join('')}</span></div>`);
      html += sec('같은 날 방문 순서', d.order, 'o', (x, i) => `<div class="row scan-f${sel.o[i] ? ' on' : ''}">${ck(sel.o[i], 'o', i, `${fmtDate(x.date)} 순서 바꾸기`)}
        <span class="c"><span class="t">${esc(fmtDate(x.date))}</span><small>지금 ${esc(x.from.join(' → '))}</small><small class="chg">바뀜 ${esc(x.to.join(' → '))}</small></span></div>`);
      html += sec('새 일정', d.added, 'a', (x, i) => `<div class="row scan-f${sel.a[i] ? ' on' : ''}">${ck(sel.a[i], 'a', i, `${x.title} 추가`)}
        <span class="c"><span class="t">${x.flight ? icon('airplane', 'fl') : ''}${esc(x.title)}</span><small>${esc(when(x))}${x.q && !x.flight ? ` · ${esc(x.q.name)}` : ''}</small></span></div>`);
      html += sec('빠지는 일정', d.removed, 'r', (o, i) => {
        const tk = TK.forItem(o.id).length;
        return `<div class="row scan-f${sel.r[i] ? ' on' : ''}">${ck(sel.r[i], 'r', i, `${o.title} 지우기`)}
        <span class="c"><span class="t">${esc(o.title)}</span><small>${esc(when(o))}</small><small class="warn">${icon('trash')}일정에서 지워요${tk ? ` · 연결한 티켓 ${tk}장은 여행에 남아요` : ''}</small></span></div>`;
      });
    }
    html += `<p class="section-foot">${d.partial && d.removed.length ? '답변에 없는 일정이 많아서, 지울 일정은 직접 골라 주세요. ' : ''}완료 표시·메모·연결한 티켓은 그대로 남아요. 반영한 뒤 일정 탭에서 되돌릴 수 있어요.</p>`;
    box.innerHTML = html;
    const go = $('#up-go');
    go.disabled = !n; go.textContent = n ? `${n}개 반영` : '반영';
  };
  openSheet({
    title: '바뀐 일정 확인',
    left: '<button class="nav-btn" id="up-back">뒤로</button>',
    right: '<button class="nav-btn strong" id="up-go" disabled>반영</button>',
    large: true,
    body: `<div id="up-prog" hidden><div class="progress"><div id="up-bar"></div></div><p class="hint" id="up-msg" style="margin-top:0"></p></div><div id="up-body"></div>`,
    onMount: () => {
      render();
      $('#up-back').onclick = () => updateSheet(t);
      $('#up-body').addEventListener('click', (e) => {
        const b = e.target.closest('.ck');
        if (!b) return;
        if (b.dataset.k === 'trip') sel.trip = !sel.trip; else sel[b.dataset.k][+b.dataset.i] = !sel[b.dataset.k][+b.dataset.i];
        haptic(); render();
      });
      $('#up-go').onclick = async () => {
        $('#up-go').disabled = true; $('#up-back').disabled = true;
        $('#up-prog').hidden = false;
        await applyUpdate(t, d, sel, (i, n) => {
          const bar = $('#up-bar'), msg = $('#up-msg');
          if (bar) bar.style.width = `${Math.round((i / n) * 100)}%`;
          if (msg) msg.textContent = `새 장소 위치 확인 중… ${i}/${n}`;
        });
      };
    },
  });
}
async function applyUpdate(t, d, sel, onProgress) {
  const snap = { tripId: t.id, start: t.start, end: t.end, items: JSON.parse(JSON.stringify(t.items)), links: [] };
  // 새 장소 위치 찾기: 장소가 바뀐 일정 + 새 일정
  const moved = d.changed.filter((e, i) => sel.c[i] && e.c.some((c) => c.k === 'place') && e.n.q && !e.n.q.exact);
  const fresh = d.added.filter((x, i) => sel.a[i]);
  const resolved = await resolvePlaces([...moved.map((e) => e.n), ...fresh], onProgress);
  let missed = resolved.filter((x) => x._missed).length;
  if (sel.trip && d.trip.start) Object.assign(t, { start: d.trip.start, end: d.trip.end });
  d.changed.forEach((e, i) => {
    if (!sel.c[i]) return;
    const k = moved.indexOf(e), r = k >= 0 ? resolved[k] : null;
    UPD.applyPair(e.o, e.n, r && r.place);
    if (r && !r.place) { e.o.place = null; e.o.memo = [`📍 ${e.n.q.name}`, e.o.memo].filter(Boolean).join('\n'); }
  });
  const applied = new Map([...d.changed, ...d.same].map((e) => [e.n, e.o]));
  resolved.slice(moved.length).forEach(({ _missed, ref, ...x }, j) => { const it = { id: uid(), done: false, ...x }; t.items.push(it); applied.set(fresh[j], it); });
  const gone = new Set(d.removed.filter((o, i) => sel.r[i]).map((o) => o.id));
  for (const id of gone) {
    TK.forItem(id).forEach((m) => snap.links.push({ id: m.id, itemId: id }));
    TK.unlinkItem(id).catch(() => {});
  }
  t.items = t.items.filter((x) => !gone.has(x.id));
  // 같은 날 시간 없는 일정은 답변 순서대로 (순서 바꾸기를 끈 날은 지금 순서 그대로, 새 일정은 그날 끝에)
  UPD.applyOrder(t, d.answer, applied, new Set(d.order.filter((x, i) => !sel.o[i]).map((x) => x.date)));
  // 일정 날짜가 여행 기간을 벗어나면 기간을 넓힌다 (기간을 따로 고르지 않았을 때)
  const dates = t.items.map((x) => x.date).sort();
  if (dates.length && !(sel.trip && d.trip.start)) {
    if (dates[0] < t.start && dates[0] >= addDays(t.start, -7)) t.start = dates[0];
    if (dates[dates.length - 1] > t.end && dates[dates.length - 1] <= addDays(t.end, 7)) t.end = dates[dates.length - 1];
  }
  ui.updUndo = snap; ui.routeUndo = null; ui.mapSel = null;
  if (ui.day && ui.day !== 'other' && !tripDays(t).includes(ui.day)) ui.day = null;
  save(); closeSheet(); updDraft = { tripId: t.id, what: '', text: '' };
  if (ui.view === 'trip' && state.cur === t.id) { if (ui.tab !== 'plan') switchTab('plan'); else renderPlan(); renderNav(); } else openTrip(t.id, { animate: false });
  const nc = d.changed.filter((e, i) => sel.c[i]).length, no = sel.o.filter(Boolean).length, na = fresh.length, nr = gone.size;
  toast([`일정을 업데이트했어요`, [nc ? `바뀜 ${nc}` : '', no ? `순서 ${no}일` : '', na ? `추가 ${na}` : '', nr ? `삭제 ${nr}` : ''].filter(Boolean).join(' · ')].filter(Boolean).join(' · '));
  if (missed) setTimeout(() => toast(`위치를 못 찾은 장소 ${missed}곳은 편집에서 지정해 주세요`, 'err'), 1800);
}
function undoUpdate() {
  const u = ui.updUndo, t = trip();
  if (!u || !t || u.tripId !== t.id) return;
  Object.assign(t, { start: u.start, end: u.end, items: u.items });
  u.links.forEach((l) => TK.update(l.id, { itemId: l.itemId }).catch(() => {}));
  ui.updUndo = null; ui.mapSel = null;
  if (ui.day && ui.day !== 'other' && !tripDays(t).includes(ui.day)) ui.day = null;
  save(); renderPlan();
  toast('업데이트 전 일정으로 되돌렸어요');
}

/* ---------- 티켓 (QR 이미지 · PDF) ---------- */
const fmtSize = (n) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)}MB` : `${Math.max(1, Math.round(n / 1024))}KB`);
function ticketRow(m, it = null) {
  const kind = m.kind === 'pdf' ? `PDF · ${m.pages}쪽${m.total > m.pages ? ` (전체 ${m.total}쪽)` : ''}` : '이미지';
  const sub = [it ? `${it.time ? `${it.time} ` : ''}${it.title}` : '', kind].filter(Boolean).join(' · ');
  return `<button class="row tk" data-tk="${esc(m.id)}">
    ${m.thumb ? `<img class="tk-th" src="${esc(m.thumb)}" alt="">` : `<span class="tk-th">${icon(m.kind === 'pdf' ? 'doc' : 'qrcode')}</span>`}
    <span class="c"><span class="t">${esc(m.name)}</span><small>${esc(sub)}</small></span>
    ${icon('chevron.right', 'chev')}</button>`;
}
function itemOptions(t, sel) {
  const groups = {};
  [...t.items].sort(sortItems).forEach((x) => {
    const di = dayIndex(t, x.date);
    const g = di >= 0 ? `Day ${di + 1} · ${fmtDate(x.date)}` : '기간 외';
    (groups[g] = groups[g] || []).push(x);
  });
  return `<option value="">여행 전체 (연결 안 함)</option>` + Object.entries(groups).map(([g, xs]) => `<optgroup label="${esc(g)}">${xs.map((x) => `<option value="${esc(x.id)}" ${x.id === sel ? 'selected' : ''}>${esc(x.time ? `${x.time} ` : '')}${esc(x.title)}</option>`).join('')}</optgroup>`).join('');
}

function renderTickets() {
  const el = $('#tab-tickets');
  const t = trip();
  if (!t) {
    el.innerHTML = `<div class="lt"><h1>티켓</h1></div>
      <div class="empty">${icon('ticket', 'big')}<h2>여행을 먼저 만들어 주세요</h2>
        <p>여행을 만들면 탑승권·입장권 같은 티켓을 일정별로 보관할 수 있어요.</p>
        <div class="btns"><button class="btn filled" data-a="new-trip">새 여행 만들기</button></div></div>`;
    return;
  }
  const list = TK.forTrip(t.id);
  const head = `<div class="lt"><h1>티켓</h1><p class="lt-sub">${esc(t.name)}${list.length ? ` · ${list.length}장` : ''}</p></div>`;
  if (!list.length) {
    el.innerHTML = `${head}<div class="empty">${icon('ticket', 'big')}<h2>티켓을 한곳에</h2>
      <p>탑승권·입장권·교통 패스의 QR 코드 이미지나 PDF를 일정에 연결해 두면, 필요할 때 바로 꺼내 보여 줄 수 있어요.</p>
      <div class="btns"><button class="btn filled" data-a="add-ticket">${icon('plus')}티켓 추가</button></div></div>`;
    return;
  }
  // 일정 순서 그대로: Day 1 → Day 2 … (하루 안에서는 연결된 일정의 시간순), 기간 밖 일정, 마지막에 일정에 연결 안 된 티켓
  const today = isoDate(new Date()), days = tripDays(t);
  const groups = new Map();
  list.forEach((m) => {
    const it = m.itemId ? t.items.find((x) => x.id === m.itemId) : null;
    const key = !it ? '~' : days.includes(it.date) ? it.date : 'other';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push({ m, it });
  });
  const keys = [...days.filter((d) => groups.has(d)), ...['other', '~'].filter((k) => groups.has(k))];
  const html = keys.map((k) => {
    const rows = groups.get(k).sort((a, b) => (a.it && b.it ? sortItems(a.it, b.it) || a.m.created - b.m.created : a.m.created - b.m.created));
    if (k === '~') {
      return `<div class="section-head prominent"><span class="h">여행 전체</span><span class="s">일정에 연결 안 된 티켓</span></div>
        <div class="list">${rows.map(({ m }) => ticketRow(m)).join('')}</div>`;
    }
    const di = days.indexOf(k), color = k === 'other' ? '#636366' : dayColor(t, k), isToday = k === today;
    const nums = k === 'other' ? new Map() : new Map(dayStops(t, k).filter((s) => s.n).map((s) => [s.x.id, s.n]));
    return `<div class="section-head prominent tk-day${isToday ? ' today' : ''}" ${isToday ? 'id="tk-today"' : ''}>
        <span class="h"><i class="dd-dot" style="--c:${color}"></i>${k === 'other' ? '기간 외 일정' : `Day ${di + 1}`}</span>
        <span class="s">${k === 'other' ? '' : `${isToday ? '오늘 · ' : ''}${fmtLongDate(k)}`}</span></div>
      <div class="list">${rows.map(({ m, it }) => ticketTimeRow(m, it, nums.get(it.id), color)).join('')}</div>`;
  }).join('');
  el.innerHTML = `${head}${html}
    <p class="hint">${icon('lock')} 티켓 파일은 이 기기에 보관돼요. 다른 기기로 옮길 때는 구글 드라이브 백업이나 내 여행 화면의 ⋯ → 백업 파일 저장을 쓰세요. 홈 화면에 추가해 쓰면 브라우저가 파일을 지우지 않아요.</p>`;
}
// 티켓 탭의 일정별 줄: 왼쪽에 연결된 일정의 시각, 가운데 티켓 이름과 일정(번호·항공편), 오른쪽에 미리보기
function ticketTimeRow(m, it, n, color) {
  const f = it.flight, tm = fmtTime(it.time);
  const what = f ? `${f.no} ${apName(f.from)} → ${apName(f.to)}` : it.title;
  const kind = m.kind === 'pdf' ? `PDF · ${m.pages}쪽${m.total > m.pages ? ` (전체 ${m.total}쪽)` : ''}` : '이미지';
  return `<button class="row item tkt" data-tk="${esc(m.id)}">
    <span class="tm">${tm ? `<small>${tm.ap}</small><b>${tm.hm}</b>` : '<small>시간</small><b>미정</b>'}</span>
    <span class="c">
      <span class="t">${esc(m.name)}</span>
      <span class="s">${n ? `<span class="no sm" style="--c:${color}">${n}</span>` : f ? icon('airplane') : icon('calendar')}<span>${esc(what)}</span></span>
      <span class="w">${icon(m.kind === 'pdf' ? 'doc' : 'qrcode')}${kind}</span>
    </span>
    ${m.thumb ? `<img class="tk-th" src="${esc(m.thumb)}" alt="">` : `<span class="tk-th">${icon(m.kind === 'pdf' ? 'doc' : 'qrcode')}</span>`}
  </button>`;
}
$('#tab-tickets').addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  if (b.dataset.a === 'add-ticket') addTicket();
  if (b.dataset.a === 'new-trip') editTrip(null);
});
// 티켓 줄은 어디에 있든(탭·일정 상세) 누르면 크게 보기
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-tk]');
  if (b) openViewer(b.dataset.tk);
});

let ticketPreset = {};
function addTicket(preset = {}) {
  if (!trip()) { toast('먼저 여행을 만들어 주세요', 'err'); return; }
  ticketPreset = preset;
  $('#ticket-file').click();
}
$('#ticket-file').addEventListener('change', (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) ticketAddSheet(f, ticketPreset);
});

function ticketAddSheet(file, { itemId = null } = {}) {
  const t = trip();
  if (!t) return;
  let prep = null;
  openSheet({
    title: '티켓 추가',
    left: cancelBtn(),
    right: '<button class="nav-btn strong" id="t-save" disabled>추가</button>',
    large: true,
    body: `
      <div class="tk-prev" id="t-prev"><div class="loading">${spinner('lg')}<span id="t-msg">파일을 준비하는 중…</span></div></div>
      <div class="list"><div class="row field"><input id="t-name" placeholder="이름 (예: 탑승권, 디즈니랜드 입장권)" maxlength="60" autocomplete="off" aria-label="티켓 이름"></div></div>
      <div class="list"><label class="row kv"><span>연결할 일정</span><span class="popup"><select id="t-item" aria-label="연결할 일정">${itemOptions(t, itemId)}</select>${icon('chevron.updown')}</span></label></div>
      <p class="section-foot">파일은 이 기기에만 보관돼요. PDF는 쪽마다 이미지로 바꿔 두어 인터넷이 없어도 바로 열려요 (최대 10쪽).</p>`,
    onMount: async () => {
      const tok = sheetToken;
      const sel = $('#t-item'), nameEl = $('#t-name');
      const autoName = () => {
        const it = t.items.find((x) => x.id === sel.value);
        return it ? (it.flight ? `${it.flight.no} 탑승권` : `${it.title} 티켓`).slice(0, 60) : (prep ? prep.name : '');
      };
      let lastAuto = '';
      const setAuto = () => { if (!nameEl.value.trim() || nameEl.value === lastAuto) { lastAuto = autoName(); nameEl.value = lastAuto; } };
      sel.addEventListener('change', setAuto);
      $('#t-save').onclick = async () => {
        if (!prep) return;
        $('#t-save').disabled = true;
        try {
          await TK.save(prep, { tripId: t.id, itemId: sel.value || null, name: nameEl.value.trim() || autoName() || '티켓' });
        } catch {
          $('#t-save').disabled = false;
          toast('저장하지 못했어요. 기기 저장 공간을 확인해 주세요', 'err');
          return;
        }
        closeSheet(); refreshView();
        toast('티켓을 추가했어요');
      };
      try {
        prep = await TK.prepare(file, (i, n) => { const m = $('#t-msg'); if (m && tok === sheetToken) m.textContent = `PDF를 이미지로 바꾸는 중… ${i}/${n}쪽`; });
      } catch (e) {
        if (tok !== sheetToken) return;
        $('#t-prev').innerHTML = `<div class="tk-err">${icon('exclamation.circle')}<span>${esc(e.message || '파일을 열 수 없어요')}</span></div>`;
        return;
      }
      if (tok !== sheetToken) return;
      const size = prep.pages.reduce((n, p) => n + p.buf.byteLength, 0);
      const url = URL.createObjectURL(new Blob([prep.pages[0].buf], { type: prep.pages[0].type }));
      $('#t-prev').innerHTML = `<img src="${url}" alt="첫 쪽 미리보기">
        <span>${prep.kind === 'pdf' ? `PDF · ${prep.pages.length}쪽${prep.total > prep.pages.length ? ` (앞 ${prep.pages.length}쪽만 보관)` : ''}` : '이미지'} · ${fmtSize(size)}</span>`;
      const img = $('#t-prev img');
      img.onload = img.onerror = () => URL.revokeObjectURL(url);
      setAuto();
      $('#t-save').disabled = false;
    },
  });
}

function editTicket(m) {
  const t = trip();
  openSheet({
    title: '티켓 정보',
    left: cancelBtn(),
    right: '<button class="nav-btn strong" id="te-save">완료</button>',
    body: `
      <div class="list"><div class="row field"><input id="te-name" value="${esc(m.name)}" maxlength="60" placeholder="이름" autocomplete="off" aria-label="티켓 이름"></div></div>
      <div class="list"><label class="row kv"><span>연결할 일정</span><span class="popup"><select id="te-item" aria-label="연결할 일정">${itemOptions(t, m.itemId)}</select>${icon('chevron.updown')}</span></label></div>`,
    onMount: () => {
      $('#te-save').onclick = async () => {
        await TK.update(m.id, { name: $('#te-name').value.trim() || m.name, itemId: $('#te-item').value || null });
        closeSheet(); refreshView();
        if (viewer && viewer.id === m.id) $('.vw-title b', viewer.el).textContent = m.name;
        toast('저장했어요');
      };
    },
  });
}

/* 크게 보기: 흰 바탕 · 화면 꺼짐 방지 · 탭하면 확대 */
let viewer = null;
async function lockScreen(v) {
  try { if (navigator.wakeLock && document.visibilityState === 'visible') v.lock = await navigator.wakeLock.request('screen'); } catch { /* 지원 안 함 */ }
}
document.addEventListener('visibilitychange', () => { if (viewer && document.visibilityState === 'visible') lockScreen(viewer); });
async function openViewer(id) {
  const m = TK.get(id);
  if (!m) return;
  if (viewer) closeViewer(true);
  const it = m.itemId ? findItem(m.itemId) : null;
  const el = document.createElement('div');
  el.className = 'viewer';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', m.name);
  el.innerHTML = `
    <div class="vw-bar">
      <button class="nav-btn strong" data-v="close">완료</button>
      <div class="vw-title"><b>${esc(m.name)}</b>${it ? `<small>${esc(it.title)}</small>` : ''}</div>
      <div class="nav-glass"><button class="nav-icon" data-v="share" aria-label="공유 또는 저장">${icon('share')}</button><button class="nav-icon" data-v="more" aria-label="더 보기" aria-haspopup="menu">${icon('ellipsis.circle')}</button></div>
    </div>
    <div class="vw-body"><div class="loading">${spinner('lg')}</div></div>
    <div class="vw-tip">${icon('sun.max')}<span>화면 밝기를 높이면 QR 코드가 잘 읽혀요</span></div>`;
  document.body.appendChild(el);
  document.body.classList.add('viewer-open');
  const v = viewer = { el, id, urls: [], lock: null, file: null };
  requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('open')));
  setTimeout(() => el.classList.add('tip-hide'), 4000);
  lockScreen(v);
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-v]');
    if (!b) { if (e.target.tagName === 'IMG') el.classList.toggle('zoom'); return; }
    if (b.dataset.v === 'close') closeViewer();
    if (b.dataset.v === 'share') shareTicket(v, m);
    if (b.dataset.v === 'more') {
      showMenu(b, [
        [{ label: '이름 · 연결 일정 편집', icon: 'pencil', run: () => editTicket(m) }],
        [{ label: '티켓 삭제', icon: 'trash', role: 'destructive', run: async () => {
          if (!(await confirmDestructive(`'${m.name}' 티켓을 삭제할까요?`, '티켓 삭제'))) return;
          await TK.remove(m.id);
          closeViewer(); refreshView();
          toast('티켓을 삭제했어요');
        } }],
      ]);
    }
  });
  try {
    const pages = await TK.pages(id);
    if (viewer !== v) { pages.forEach((p) => URL.revokeObjectURL(p.url)); return; }
    v.urls = pages.map((p) => p.url);
    $('.vw-body', el).innerHTML = pages.map((p, i) => `<img src="${p.url}" width="${p.w}" height="${p.h}" alt="${esc(m.name)}${pages.length > 1 ? ` ${i + 1}쪽` : ''}" draggable="false">`).join('');
    v.file = await TK.file(id); // 공유 버튼이 사용자 동작 안에서 바로 열리도록 미리 준비
  } catch (e) {
    if (viewer === v) $('.vw-body', el).innerHTML = `<div class="tk-err">${icon('exclamation.circle')}<span>${esc(e.message)}</span></div>`;
  }
}
function closeViewer(now = false) {
  const v = viewer;
  if (!v) return;
  viewer = null;
  document.body.classList.remove('viewer-open');
  if (v.lock) v.lock.release().catch(() => {});
  const done = () => { v.el.remove(); v.urls.forEach((u) => URL.revokeObjectURL(u)); };
  if (now) { done(); return; }
  v.el.classList.remove('open');
  setTimeout(done, 320);
}
async function shareTicket(v, m) {
  const file = v.file;
  if (!file) { toast('파일을 준비하는 중이에요', 'err'); return; }
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: m.name }); } catch (e) { if (e.name !== 'AbortError') toast('공유하지 못했어요', 'err'); }
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast('파일을 저장했어요');
}

/* ---------- 도움말 ---------- */
function about() {
  const row = (ic, color, title, text) => `<div class="row help"><span class="sq" style="--c:${color}">${icon(ic)}</span><span class="c"><b>${title}</b><span>${text}</span></span></div>`;
  openSheet({
    title: '도움말',
    right: '<button class="nav-btn strong" data-close>완료</button>',
    large: true,
    body: `
      <div class="list">
        ${row('square.stack', '#5856D6', '내 여행', '첫 화면에 등록한 여행이 모두 모여요. 여행 중인 여행은 오늘 다음 일정과 비행을, 다가오는 여행은 D-day를 보여 줘요. 카드를 누르면 들어가고, 길게 누르면 편집·공유·삭제할 수 있어요. 여행 안에서는 왼쪽 위 ‹ 버튼으로 돌아와요.')}
        ${row('calendar', '#007AFF', '일정', '여행을 만들고 날짜별로 일정과 장소를 추가하세요. 일정을 누르면 길찾기·주변 추천·지도로 바로 이어져요.')}
        ${row('fork.knife', '#FF9500', '주변 추천', '현재 위치나 일정 장소를 기준으로 음식점·카페·쇼핑·기념품 가게를 찾아요. 일정 시간대에 맞는 카테고리를 먼저 골라 줘요. 구글 지도에 저장한 장소를 가져오면(첫 화면 ⋯ → 구글 지도 저장 장소) 근처의 저장한 곳을 맨 위와 지도에 ★로 함께 보여 줘요.')}
        ${row('map', '#34C759', '지도 · 번호', '일정 목록의 번호가 곧 방문 순서예요. 지도의 핀 번호, 아래 카드 번호와 같아요. 카드를 넘기거나 핀을 누르면 지도가 그 장소와 다음 장소까지 부드럽게 확대해 따라가고, 다음 장소까지 거리·도보 시간을 보여 줘요. 지도를 움직이면 위에 ‘초기화’ 버튼이 나타나요. 누르면 하루 동선 전체와 첫 장소로 돌아가요. 날짜 메뉴에서 ‘전체 일정’을 고르면 모든 날을 색으로 나눠 보여 줘요.')}
        ${row('route', '#0062CE', '동선 추천', '가고 싶은 장소만 넣어 두면 이동 거리가 가장 짧은 순서를 찾아 일정 순서를 맞춰 줘요. 시간을 정한 일정은 그대로 두고, 바꾼 뒤에도 되돌릴 수 있어요. 거리는 직선 기준이에요.')}
        ${row('sparkles', '#AF52DE', 'Claude 연동', '내 여행 화면의 ‘Claude로 일정 만들기’. Claude 답변의 코드 블록을 복사해 붙여넣으면 새 여행으로 들어와요.')}
        ${row('refresh', '#0071A4', '일정 업데이트', '일정이 바뀌면 여행 안 ⋯ → 일정 업데이트에 바뀐 내용을 적어 Claude에게 보내고, 답변을 붙여넣으세요. 바뀐 곳·새 일정·빠지는 일정을 비교해 보여 주고, 고른 것만 반영해요. 날짜만 밀렸다면 여행 정보 편집에서 시작일을 바꾸면 일정도 함께 옮겨져요.')}
        ${row('airplane', '#0071EC', '항공편', '＋ → 항공편 추가, 또는 ＋ → 항공권으로 추가에서 e티켓·탑승권 사진이나 PDF를 고르면 편명·공항·날짜·시각을 읽어 넣어 줘요(기기 안에서만 읽어요). 출발·도착 시각과 비행 시간을 보여 주고, 인천공항은 항공사에 따라 터미널(T1·T2)과 공식 주차대행 예약 링크를 알려 줘요. 출발 전날·당일엔 일정 맨 위에 게이트 확인 카드가 떠요.')}
        ${row('translate', '#5E5CE6', '사진 번역', '⋯ → 사진 번역에서 메뉴판·안내문을 찍으면 글자를 기기 안에서 읽어(일본어·중국어 간체/번체·영어·한국어) 구글 번역·파파고로 바로 넘겨요. 사진 속 언어는 여행지에 맞춰 골라 둬요. 세로쓰기·손글씨처럼 잘 못 읽는 사진은 ‘Claude에게 사진으로 묻기’로 사진째 보내 메뉴 설명까지 받을 수 있어요. 가격이 붙은 메뉴판이면 메뉴 이름으로 위키백과에서 음식 사진·한국어 이름·한 줄 설명을 찾아 함께 보여 줘요(못 찾은 메뉴는 구글 이미지로). 데스크톱 Chrome처럼 번역기가 내장된 브라우저에서는 앱 안에서 바로 번역해요.')}
        ${row('person.crop.circle', '#1A73E8', '구글 캘린더 · 드라이브', '첫 화면 ⋯ → 구글 계정 연동. 연결하면 여행을 구글 캘린더의 ‘여행메이트’ 캘린더에 넣고, 앱에서 고치면 캘린더도 따라 바뀌어요. 일정·저장 장소·티켓은 구글 드라이브에 자동 백업돼서 다른 휴대폰에서 연결하면 그대로 불러올 수 있어요. 로그인 없이도 여행 안 ⋯ → 캘린더 파일로 내보내기로 구글·iPhone 캘린더에 넣을 수 있어요.')}
        ${row('ticket', '#FF9500', '티켓', '탑승권·입장권의 QR 코드 이미지나 PDF를 일정에 연결해 보관해요. 티켓 탭에서는 날짜별·시간순으로 모아 보여 주고, 크게 보기에서는 흰 바탕으로 띄우고 화면이 꺼지지 않게 해요.')}
      </div>
      <div class="section-head">앱처럼 쓰기</div>
      <div class="list">
        ${row('plus.square', '#8E8E93', 'iPhone · iPad', 'Safari의 공유 버튼 → 홈 화면에 추가')}
        ${row('plus.square', '#8E8E93', 'Android', 'Chrome 메뉴 ⋮ → 앱 설치 또는 홈 화면에 추가')}
      </div>
      <div class="list">${row('lock', '#8E8E93', '개인정보', '일정과 티켓 파일은 이 기기의 브라우저에 저장돼요. 다른 기기로 옮기려면 구글 드라이브 백업이나 백업 파일 저장·불러오기를 쓰세요 (티켓도 함께 담겨요). 구글에 연결하면 일정은 내 구글 계정(캘린더·드라이브)으로만 보내고, 로그인 토큰은 이 기기에만 남아요. iPhone은 Safari와 홈 화면 앱의 저장 공간이 따로라서, 홈 화면 앱으로 쓸 거라면 그 안에서 추가하세요.')}</div>
      <p class="section-foot">장소 정보: © OpenStreetMap contributors (Overpass API, Nominatim). 영업시간 등은 실제와 다를 수 있어요.</p>`,
  });
}

/* ---------- 사진 번역 ----------
   메뉴판·안내문 사진의 글자를 이 기기에서 읽고(translate.js), 앱 안(브라우저 번역기) 또는 구글 번역·파파고·Claude로 번역한다. */
function translateSheet() {
  const t = ui.view === 'trip' ? trip() : null;
  const st = { ...TR.defaults(t), url: '', prep: null, file: null, busy: '', pct: null, res: null, err: '', text: '', aiAsked: false, dish: null, dishAsked: false };
  let runId = 0, tok = 0, aiTimer = 0, dishRun = 0;
  const opts = (sel, skip) => TR.ORDER.filter((k) => k !== skip).map((k) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${TR.LANGS[k].label}</option>`).join('');
  const lines = () => st.text.split('\n').map((s) => s.trim()).filter(Boolean);
  const label = (k) => TR.LANGS[k].label;
  function boxes() {
    const r = st.res;
    if (!r || !r.lines.length) return '';
    const a = (r.angle * Math.PI) / 180, cs = Math.cos(a), sn = Math.sin(a);
    return r.lines.map((l) => {
      const b = l.box, bw = b.x1 - b.x0, bh = b.y1 - b.y0;
      const cx = (b.x0 + b.x1) / 2 - r.W / 2, cy = (b.y0 + b.y1) / 2 - r.H / 2;
      const ox = r.W / 2 + cx * cs - cy * sn, oy = r.H / 2 + cx * sn + cy * cs;   // 바로잡은 사진 → 원래 사진 좌표
      const pc = (v, d) => ((v / d) * 100).toFixed(2);
      return `<i class="tr-box${l.conf < 60 ? ' low' : ''}" style="left:${pc(ox - bw / 2, r.W)}%;top:${pc(oy - bh / 2, r.H)}%;width:${pc(bw, r.W)}%;height:${pc(bh, r.H)}%;${r.angle ? `transform:rotate(${r.angle}deg)` : ''}"></i>`;
    }).join('');
  }
  function statusHtml() {
    if (st.busy) return `<div class="sv-status" role="status">${spinner()}<span>${esc(st.busy)}${st.pct != null ? ` ${Math.round(st.pct * 100)}%` : ''}</span></div>`;
    if (st.err) return `<p class="sv-done g-err">${icon('exclamation.circle')}<span>${esc(st.err)}</span></p>`;
    return '';
  }
  function linkRows() {
    const has = lines().length;
    return `
      ${has ? `<a class="row tint" id="tr-google" href="${esc(TR.googleUrl(lines(), st.src, st.dst))}" target="_blank" rel="noopener">${icon('translate', 'lead')}<span class="c"><span>구글 번역에서 보기</span><small>읽은 글자를 넘겨요</small></span>${icon('arrow.up.right', 'chev')}</a>
      <a class="row tint" id="tr-papago" href="${esc(TR.papagoUrl(lines(), st.src, st.dst))}" target="_blank" rel="noopener">${icon('translate', 'lead')}<span class="c"><span>파파고에서 보기</span><small>읽은 글자를 넘겨요</small></span>${icon('arrow.up.right', 'chev')}</a>` : ''}
      <button class="row tint" id="tr-claude">${icon('sparkles', 'lead')}<span class="c"><span>Claude에게 사진으로 묻기</span><small>메뉴 설명까지 · 글자를 잘 못 읽었을 때 · 공유 시트에서 Claude 앱 선택</small></span></button>
      ${has ? `<button class="row tint" id="tr-copy">${icon('doc.on.doc', 'lead')}읽은 글자 복사</button>` : ''}`;
  }
  function outHtml() {
    if (!st.url) return '';
    const r = st.res, ratio = r ? r.W / r.H : null;
    return `
      <div class="tr-fig"><div class="tr-img" ${ratio ? `style="aspect-ratio:${r.W}/${r.H};width:min(100%, calc(38vh * ${ratio.toFixed(4)}))"` : ''}><img src="${st.url}" alt="고른 사진">${boxes()}</div></div>
      <div id="tr-status">${statusHtml()}</div>
      ${r ? (r.lines.length ? `
        <div class="section-head"><span>읽은 글자</span><span>틀린 글자는 고칠 수 있어요</span></div>
        <div class="list"><div class="row field"><textarea id="tr-text" rows="${Math.min(10, Math.max(3, r.rows.length + 1))}" lang="${st.src}" spellcheck="false" aria-label="읽은 글자">${esc(st.text)}</textarea></div></div>
        <div id="tr-ai"></div>
        <div id="tr-dish"></div>`
        : `<p class="hint">글자를 찾지 못했어요. 글자가 화면에 크고 바르게 나오게 다시 찍거나, 위의 ‘사진 속 언어’가 맞는지 확인해 주세요. 세로쓰기·손글씨는 Claude에게 물어보는 편이 정확해요.</p>`) : ''}
      ${r || st.err ? `<div class="section-head">${r && r.lines.length ? `${label(st.dst)}로 번역` : '사진으로 번역'}</div><div class="list" id="tr-links">${linkRows()}</div>
        <p class="section-foot">사진은 이 기기 안에서 읽어요. 구글 번역·파파고에는 읽은 글자만, Claude에는 이 사진을 보내요. 세로쓰기·손글씨·장식 글꼴은 잘 못 읽을 수 있어요.</p>` : ''}`;
  }
  // 메뉴판이면(가격 붙은 줄이 둘 이상) 메뉴 이름으로 음식 사진·이름·설명을 위키백과에서 찾아 보여 준다
  function dishHtml() {
    const d = st.dish;
    if (!d) return '';
    const head = `<div class="section-head"><span>메뉴 사진</span><span>위키백과</span></div>`;
    if (d.state === 'offer') {
      return `${head}<div class="list"><button class="row tint" id="tr-dish-go">${icon('fork.knife', 'lead')}<span class="c"><span>음식 사진 찾기</span><small>메뉴판이면 메뉴 이름으로 사진과 설명을 찾아요</small></span></button></div>`;
    }
    if (d.state === 'busy' && !d.items) return `${head}<div class="sv-status tr-dish-wait" role="status">${spinner()}<span>음식 사진을 찾는 중</span></div>`;
    if (d.state === 'err') {
      return `${head}<p class="sv-done g-err tr-dish-err">${icon('exclamation.circle')}<span>${esc(d.err)}</span></p>
        <div class="list"><button class="row tint" id="tr-dish-retry">${icon('arrow.counterclockwise', 'lead')}다시 찾기</button></div>`;
    }
    const hits = d.items.filter((x) => x.hit), miss = d.items.filter((x) => !x.hit), src = d.src, dst = d.dst;
    const row = (x) => {
      const h = x.hit, nm = h.name || h.title;
      const sub = [nm !== x.q ? x.q : '', x.price].filter(Boolean).join(' · ');
      return `<div class="row tr-dish">
        <a class="tr-dlink" href="${esc(h.durl || h.url)}" target="_blank" rel="noopener">
          <span class="tr-th">${icon('fork.knife')}${h.thumb ? `<img src="${esc(h.thumb)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>
          <span class="c"><b lang="${h.name ? dst : src}">${esc(nm)}</b>${sub ? `<small lang="${src}">${esc(sub)}</small>` : ''}${h.desc ? `<span class="tr-desc" lang="${dst}">${esc(h.desc)}</span>` : ''}</span>
        </a>
        <a class="tr-more" href="${esc(TR.imagesUrl(x.q))}" target="_blank" rel="noopener" aria-label="${esc(x.q)} 사진 더 보기 (구글 이미지)">${icon('photo')}</a>
      </div>`;
    };
    return `${head}
      ${hits.length ? `<div class="list tr-dishes">${hits.map(row).join('')}</div>` : ''}
      ${miss.length ? `<div class="tr-miss"><p>${hits.length ? '못 찾은 메뉴' : '위키백과에서 찾지 못했어요'} · 눌러서 구글 이미지로 보기</p>
        <div class="tr-chips">${miss.map((x) => `<a class="tr-chip" href="${esc(TR.imagesUrl(x.q))}" target="_blank" rel="noopener" lang="${src}">${esc(x.q)}${x.price ? `<small>${esc(x.price)}</small>` : ''}${icon('arrow.up.right')}</a>`).join('')}</div>
        ${miss.some((x) => x.retry) ? `<button class="link tr-dish-again" id="tr-dish-retry">위키백과가 바빠 다 못 찾았어요 · 다시 찾기</button>` : ''}</div>` : ''}
      <p class="section-foot">메뉴 이름으로 위키백과에서 찾은 대표 사진과 설명이에요. 가게 음식과 다르거나 같은 이름의 다른 음식일 수 있어요. 위키백과에는 메뉴 이름만 보내요.</p>`;
  }
  const renderDish = () => { const el = $('#tr-dish'); if (el) el.innerHTML = dishHtml(); };
  async function dish(force = false) {
    if (!$('#tr-dish')) return;
    const d = TR.dishes(lines());
    if (!d.list.length) { dishRun++; st.dish = null; renderDish(); return; }
    const key = `${st.src}>${st.dst}>${d.list.map((x) => `${x.q}\t${x.price}`).join('\n')}`;
    if (!d.menu && !st.dishAsked) { dishRun++; st.dish = { key, state: 'offer' }; renderDish(); return; }
    if (!force && st.dish && st.dish.key === key && st.dish.state !== 'offer') { renderDish(); return; }   // 같은 메뉴면 다시 안 찾음
    const prev = st.dish && st.dish.items && st.dish.src === st.src && st.dish.dst === st.dst ? st.dish.items : null;
    const my = ++dishRun, src = st.src, dst = st.dst;
    if (!navigator.onLine) { st.dish = { key, state: 'err', err: '인터넷에 연결되면 음식 사진을 찾을 수 있어요' }; renderDish(); return; }
    st.dish = { key, state: 'busy', items: prev, src, dst };   // 고친 글자로 다시 찾을 땐 이전 결과를 둔 채로
    renderDish();
    try {
      const items = await TR.lookup(d.list, src, dst);
      if (my !== dishRun) return;
      st.dish = { key, state: 'done', items, src, dst };
    } catch (e) {
      if (my !== dishRun) return;
      const err = e.name === 'AbortError' ? '위키백과 응답이 늦어요. 다시 찾아 주세요' : /^위키백과/.test(e.message || '') ? e.message : '위키백과에 연결하지 못했어요';
      st.dish = { key, state: 'err', err };
    }
    renderDish();
  }
  const renderOut = () => { const el = $('#tr-out'); if (el) el.innerHTML = outHtml(); };
  const renderStatus = () => { const el = $('#tr-status'); if (el) el.innerHTML = statusHtml(); };
  const renderLinks = () => { const el = $('#tr-links'); if (el) el.innerHTML = linkRows(); };
  // 브라우저에 내장 번역기가 있으면 앱 안에서 줄마다 번역 (없으면 아무것도 안 보임)
  async function ai() {
    const el = $('#tr-ai');
    if (!el) return;
    const ls = lines(), my = runId, key = `${st.src}>${st.dst}>${st.text}`;
    if (!ls.length) { el.innerHTML = ''; return; }
    const s = await TR.aiState(st.src, st.dst);
    if (my !== runId || !$('#tr-ai')) return;
    if (!s) { el.innerHTML = ''; return; }
    const head = `<div class="section-head"><span>${label(st.dst)} 번역</span><span>이 브라우저의 번역기</span></div>`;
    if (s === 'download' && !st.aiAsked) {
      el.innerHTML = `${head}<div class="list"><button class="row tint" id="tr-ai-go">${icon('translate', 'lead')}<span class="c"><span>여기서 바로 번역하기</span><small>번역 모델을 이 브라우저에 한 번 받아요</small></span></button></div>`;
      return;
    }
    el.innerHTML = `${head}<div class="sv-status" role="status">${spinner()}<span>번역하는 중</span></div>`;
    try {
      const out = await TR.aiTranslate(ls, st.src, st.dst, (p) => { const x = $('#tr-ai .sv-status span'); if (x) x.textContent = `번역 모델을 받는 중 ${Math.round(p * 100)}%`; });
      if (my !== runId || `${st.src}>${st.dst}>${st.text}` !== key || !$('#tr-ai')) return;
      el.innerHTML = `${head}<div class="list tr-pairs">${ls.map((o, i) => `<div class="row"><span class="c"><span lang="${st.dst}">${esc(out[i] || '')}</span><small lang="${st.src}">${esc(o)}</small></span></div>`).join('')}</div>`;
    } catch { if ($('#tr-ai')) el.innerHTML = ''; }
  }
  async function run() {
    if (!st.prep) return;
    const my = ++runId;
    dishRun++;
    Object.assign(st, { busy: `${label(st.src)} 글자를 읽는 중`, pct: null, res: null, err: '', dish: null });
    renderOut();
    try {
      const r = await TR.read(st.prep, st.src, (txt, p) => { if (my !== runId) return; st.busy = txt; st.pct = p; renderStatus(); });
      if (my !== runId || sheetToken !== tok) return;
      Object.assign(st, { res: r, text: r.rows.join('\n'), busy: '' });
      renderOut(); ai(); dish();
      // 결과가 보이게: 사진을 맨 위로 올린다 (사진 아래로 읽은 글자가 이어짐)
      const fig = $('#tr-out .tr-fig');
      if (fig) fig.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    } catch (e) {
      if (my !== runId || sheetToken !== tok) return;
      Object.assign(st, { busy: '', err: e.message || '글자를 읽지 못했어요' });
      renderOut();
    }
  }
  async function pick(file) {
    if (!file) return;
    if (!/^image\//.test(file.type) && !/\.(jpe?g|png|webp|gif|heic|heif|bmp)$/i.test(file.name)) { toast('사진 파일을 골라 주세요', 'err'); return; }
    const my = ++runId;
    if (st.url) URL.revokeObjectURL(st.url);
    if (st.prep) st.prep.dispose();
    Object.assign(st, { url: URL.createObjectURL(file), prep: null, file: null, res: null, err: '', busy: '사진을 준비하는 중', pct: null, text: '', aiAsked: false, dish: null, dishAsked: false });
    renderOut();
    try {
      const prep = await TR.prepare(file);
      if (my !== runId || sheetToken !== tok) { prep.dispose(); return; }
      st.prep = prep;
      st.file = new File([prep.photo], 'photo.jpg', { type: 'image/jpeg' });
    } catch (e) {
      if (my !== runId) return;
      Object.assign(st, { busy: '', err: e.message || '사진을 열 수 없어요' });
      renderOut();
      return;
    }
    $('#tr-shoot .t').textContent = '다시 찍기';
    run();
  }
  openSheet({
    title: '사진 번역',
    left: cancelBtn('닫기'),
    large: true,
    body: `<input type="file" id="tr-cam" accept="image/*" capture="environment" hidden><input type="file" id="tr-file" accept="image/*" hidden>
      <div id="tr-body">
        <p class="sheet-intro">${icon('translate')}<span>메뉴판·안내문 사진의 글자를 읽어 번역해요. 사진 속 글자는 이 기기 안에서 읽어요.</span></p>
        <div class="list">
          <label class="row kv"><span>사진 속 언어</span><select class="pill-input" id="tr-src">${opts(st.src)}</select></label>
          <label class="row kv"><span>번역할 언어</span><select class="pill-input" id="tr-dst">${opts(st.dst, st.src)}</select></label>
        </div>
        <div class="pad tr-btns"><button class="btn filled" id="tr-shoot">${icon('camera')}<span class="t">사진 찍기</span></button><button class="btn tinted" id="tr-album">${icon('photo')}앨범에서</button></div>
        <div id="tr-out"></div>
      </div>`,
    onMount: () => {
      tok = sheetToken;
      const body = $('#tr-body');
      const watch = setInterval(() => { if (sheetToken !== tok) { clearInterval(watch); runId++; dishRun++; if (st.url) URL.revokeObjectURL(st.url); if (st.prep) st.prep.dispose(); } }, 1000);
      $('#tr-cam').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; pick(f); });
      $('#tr-file').addEventListener('change', (e) => { const f = e.target.files[0]; e.target.value = ''; pick(f); });
      body.addEventListener('change', (e) => {
        if (e.target.id === 'tr-src') {
          st.src = e.target.value;
          if (st.dst === st.src) st.dst = st.src === 'ko' ? 'en' : 'ko';
          $('#tr-dst').innerHTML = opts(st.dst, st.src);
          TR.remember(st.src, st.dst);
          run();
        } else if (e.target.id === 'tr-dst') {
          st.dst = e.target.value;
          TR.remember(st.src, st.dst);
          if (st.res) { renderOut(); ai(); dish(); }
        }
      });
      body.addEventListener('input', (e) => {
        if (e.target.id !== 'tr-text') return;
        st.text = e.target.value;
        clearTimeout(aiTimer);
        aiTimer = setTimeout(() => { renderLinks(); ai(); dish(); }, 600);
      });
      body.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        switch (b.id) {
          case 'tr-shoot': $('#tr-cam').click(); break;
          case 'tr-album': $('#tr-file').click(); break;
          case 'tr-copy': copyText(st.text.trim(), '읽은 글자를 복사했어요'); break;
          case 'tr-ai-go': st.aiAsked = true; ai(); break;
          case 'tr-dish-go': st.dishAsked = true; dish(); break;
          case 'tr-dish-retry': dish(true); break;
          case 'tr-claude': {
            const f = st.file, text = TR.prompt(st.dst);
            // 공유 시트는 누른 직후에 열어야 해서 기다리지 않고 바로 부른다
            if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
              navigator.share({ files: [f], text }).catch((x) => { if (x.name !== 'AbortError') toast('공유하지 못했어요', 'err'); });
            } else {
              window.open(`https://claude.ai/new?q=${encodeURIComponent(text)}`, '_blank', 'noopener');
              toast('Claude 새 대화에 사진을 첨부해 보내세요');
            }
            break;
          }
        }
      });
    },
  });
}

/* ---------- 구글 계정 연동 (캘린더 · 드라이브 백업) ---------- */
// 받침에 맞는 조사: 도쿄를 · 제주도를 · 부산을 (한글이 아니면 '을(를)')
function eul(w) {
  const c = String(w).trim().slice(-1).charCodeAt(0);
  if (c >= 0xAC00 && c <= 0xD7A3) return (c - 0xAC00) % 28 ? '을' : '를';
  return '을(를)';
}
function fmtWhen(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const hm = `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  return isoDate(d) === isoDate(new Date()) ? `오늘 ${hm}` : `${fmtDate(isoDate(d))} ${hm}`;
}
// 여행 목록·일정 탭 위의 한 줄 알림: 반영 못 한 변경 · 다른 기기의 더 최근 백업 · 오류
function gNoteInner() {
  if (!GOOG.connected()) return '';
  const s = GOOG.status();
  const row = (a, ic, t, sub, warn = false) => `<div class="list g-note tight"><button class="row tint" data-g="${a}">${icon(ic, warn ? 'lead warn' : 'lead')}<span class="c"><span>${t}</span><small>${esc(sub)}</small></span>${icon('chevron.right', 'chev')}</button></div>`;
  if (s.remote) return row('open', 'tray.down', '드라이브에 더 최근 백업이 있어요', `${s.remote.label} · ${fmtWhen(s.remote.at)} · 불러올지 정해 주세요`);
  if (s.pending && !GOOG.tokenOk()) return row('reconnect', 'refresh', '구글에 반영 안 된 변경이 있어요', '눌러서 다시 연결하면 바로 반영해요');
  if (s.err && !s.busy) return row('open', 'exclamation.circle', '구글에 반영하지 못했어요', s.err, true);
  return '';
}
const gNote = () => `<div data-gnote>${gNoteInner()}</div>`;
function renderGNote() { $$('[data-gnote]').forEach((e) => { e.innerHTML = gNoteInner(); }); }
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-g]');
  if (!b) return;
  if (b.dataset.g === 'reconnect') GOOG.signIn('sheet'); else googleSheet();
});

let gEditCid = false;
function gSheetHtml() {
  const origin = GOOG.appOrigin(), uri = GOOG.redirectUri();
  const intro = `<p class="sheet-intro">${icon('person.crop.circle')}<span>구글 계정을 연결하면 여행 일정을 구글 캘린더에 넣고 바뀔 때마다 맞춰 주고, 일정·저장 장소·티켓을 구글 드라이브에 백업해요.</span></p>`;
  if (!GOOG.configured() || gEditCid) {
    const step = (n, t, sub, href) => (href
      ? `<a class="row tint" href="${href}" target="_blank" rel="noopener"><span class="sv-no">${n}</span><span class="c"><span>${t}</span><small>${sub}</small></span>${icon('arrow.up.right', 'chev')}</a>`
      : `<div class="row"><span class="sv-no">${n}</span><span class="c"><span>${t}</span><small>${sub}</small></span></div>`);
    const kv = (k, v) => `<div class="row kv g-kv"><span class="c"><small>${k}</small><code>${esc(v)}</code></span><button class="btn tinted sm" data-copy="${esc(v)}">${icon('doc.on.doc')}복사</button></div>`;
    return `${intro}
      <p class="hint g-why">이 앱은 서버 없이 돌아가서, 처음 한 번 내 구글 클라우드에서 ‘OAuth 클라이언트 ID’를 만들어 넣어야 해요(10분쯤, 무료). 만든 ID는 나만 쓰는 앱 이름표예요.</p>
      <div class="section-head">처음 한 번 준비</div>
      <div class="list sv-steps">
        ${step(1, '구글 클라우드에서 새 프로젝트 만들기', '이름은 아무거나 (예: tripmate)', 'https://console.cloud.google.com/projectcreate')}
        ${step(2, 'API 두 개 사용 설정', '‘Google Calendar API’와 ‘Google Drive API’를 검색해 ‘사용’', 'https://console.cloud.google.com/apis/library')}
        ${step(3, 'OAuth 동의 화면 만들기', '앱 이름 ‘여행메이트’ · 대상 ‘외부’ · 테스트 사용자에 내 Gmail 추가', 'https://console.cloud.google.com/auth/overview')}
        ${step(4, '클라이언트 만들기 → ‘웹 애플리케이션’', '아래 두 주소를 그대로 넣고 만들기', 'https://console.cloud.google.com/auth/clients')}
      </div>
      <div class="list">${kv('승인된 JavaScript 원본', origin)}${kv('승인된 리디렉션 URI', uri)}</div>
      <div class="section-head">5. 만든 클라이언트 ID 붙여넣기</div>
      <div class="list"><div class="row field"><input id="gg-cid" value="${esc(GOOG.clientId())}" placeholder="123456-abc….apps.googleusercontent.com" autocomplete="off" autocapitalize="off" spellcheck="false" inputmode="url"></div></div>
      <div class="pad"><button class="btn filled wide" id="gg-save">저장하고 구글로 연결</button></div>
      <p class="section-foot">처음 연결할 때 ‘Google에서 확인하지 않은 앱’이라고 나오면 ‘고급 → 여행메이트(으)로 이동’을 누르세요. 내가 만든 테스트용 앱이라서 그래요. 권한 화면에서는 캘린더와 드라이브 항목을 모두 체크해 주세요.</p>`;
  }
  if (!GOOG.connected()) {
    return `${intro}
      <div class="pad"><button class="btn filled wide" id="gg-connect">${icon('person.crop.circle')}구글로 연결</button></div>
      <div class="list">
        <div class="row help"><span class="sq" style="--c:#1A73E8">${icon('calendar')}</span><span class="c"><b>구글 캘린더</b><span>앱이 만든 ‘여행메이트’ 캘린더에만 일정을 넣고 고쳐요. 내 다른 일정은 보지 않아요.</span></span></div>
        <div class="row help"><span class="sq" style="--c:#0F9D58">${icon('cloud')}</span><span class="c"><b>구글 드라이브 백업</b><span>드라이브의 앱 전용 숨은 공간에만 저장해요. 내 드라이브의 다른 파일은 보지 않아요.</span></span></div>
      </div>
      <p class="section-foot">로그인은 구글 화면에서 하고, 앱에는 비밀번호가 남지 않아요. <button class="link" id="gg-cid-edit">클라이언트 ID 바꾸기</button></p>`;
  }
  const s = GOOG.status(), a = GOOG.account(), inf = GOOG.info(), ok = GOOG.tokenOk();
  const status = s.busy ? `<div class="sv-status g-st" role="status">${spinner()}<span>${esc(s.busy)}</span></div>`
    : !ok ? `<div class="list"><div class="row g-warn">${icon('exclamation.circle', 'lead')}<span class="c"><span>연결 시간이 끝났어요</span><small>서버 없는 앱은 구글 보안 정책상 한 시간마다 다시 연결해야 해요.${s.pending ? ' 그동안 바뀐 일정은 다시 연결하면 반영돼요.' : ''}</small></span></div><button class="row tint" id="gg-reconnect">${icon('refresh', 'lead')}다시 연결</button></div>`
      : s.remote ? ''
      : s.err ? `<p class="sv-done g-st g-err">${icon('exclamation.circle')}<span>${esc(s.err)}</span></p>`
        : `<p class="sv-done g-st">${icon('checkmark.circle.fill')}<span>${s.pending ? '곧 반영해요…' : '캘린더·드라이브에 모두 반영됐어요'}${s.last ? ` · ${fmtWhen(s.last)}` : ''}</span></p>`;
  const today = isoDate(new Date());
  const trips = sortedTrips();
  const upcoming = trips.filter((t) => tripPhase(t, today) !== 'past' && !t.gcal);
  const calRows = trips.map((t) => {
    const cs = GOOG.calState(t), past = tripPhase(t, today) === 'past';
    const sub = [fmtRange(t, true), cs === 'ok' ? '반영됨' : cs === 'wait' ? '반영 대기' : past ? '지난 여행' : ''].filter(Boolean).join(' · ');
    return `<label class="row kv"><span class="c"><span>${esc(t.name)}</span><small>${sub}</small></span><span class="switch"><input type="checkbox" data-gcal="${esc(t.id)}" ${t.gcal ? 'checked' : ''} aria-label="${esc(t.name)} 구글 캘린더에 넣기"><i aria-hidden="true"></i></span></label>`;
  }).join('');
  const reask = (what) => `<div class="list"><div class="row g-warn">${icon('exclamation.circle', 'lead')}<span class="c"><span>${what} 권한을 허락하지 않았어요</span><small>다시 연결할 때 구글 화면에서 ${what} 항목을 체크해 주세요</small></span></div><button class="row tint" id="gg-reconnect">${icon('refresh', 'lead')}다시 연결</button></div>`;
  return `
    <div class="list"><div class="row g-acct"><span class="g-av" aria-hidden="true">${esc((a.name || a.email || '?').trim().charAt(0).toUpperCase())}</span><span class="c"><b>${esc(a.name || '구글 계정')}</b><small>${esc(a.email)}</small></span></div></div>
    ${status}
    ${s.remote ? `<div class="section-head">드라이브에 더 최근 백업이 있어요</div>
      <div class="list"><div class="row"><span class="c"><span>${esc(s.remote.label)} · ${esc(fmtWhen(s.remote.at))}</span><small>여행 ${s.remote.trips}개 · 다른 기기에서 백업했어요. 이 기기 일정과 달라서 자동 백업을 멈췄어요.</small></span></div>
        <button class="row tint" id="gg-restore">${icon('tray.down', 'lead')}<span class="c"><span>드라이브에서 불러오기</span><small>이 기기 일정을 드라이브 백업으로 바꿔요</small></span></button>
        <button class="row tint" id="gg-overwrite">${icon('tray.up', 'lead')}<span class="c"><span>이 기기 일정으로 덮어쓰기</span><small>드라이브 백업을 이 기기 일정으로 바꿔요</small></span></button></div>` : ''}
    <div class="section-head"><span>구글 캘린더</span><span>‘여행메이트’ 캘린더</span></div>
    ${!GOOG.has(GOOG.S_CAL) ? reask('캘린더') : `
      ${upcoming.length ? `<div class="pad"><button class="btn tinted wide" id="gg-cal-all">${icon('calendar.plus')}다가오는 여행 ${upcoming.length}개 캘린더에 넣기</button></div>` : ''}
      ${trips.length ? `<div class="list">${calRows}</div>` : '<p class="hint">아직 여행이 없어요.</p>'}
      ${inf.calId ? `<div class="list"><a class="row tint" href="${esc(GOOG.calUrl())}" target="_blank" rel="noopener">${icon('calendar', 'lead')}구글 캘린더에서 보기${icon('arrow.up.right', 'chev')}</a></div>` : ''}
      <p class="section-foot">시간을 정한 일정은 그 시각에, 시간 미정 장소는 날마다 종일 일정 하나로, 비행기는 출발 3시간 전 알림과 함께 들어가요. 앱에서 고치면 캘린더도 바뀌어요(캘린더에서 직접 고친 일정은 앱에서 그 일정을 바꿀 때 앱 내용으로 덮어써져요).</p>`}
    <div class="section-head">구글 드라이브 백업</div>
    ${!GOOG.has(GOOG.S_DRIVE) ? reask('드라이브') : `
      <div class="list">
        <label class="row kv"><span class="c"><span>자동 백업</span><small>일정이 바뀌면 몇 초 뒤에 백업해요</small></span><span class="switch"><input type="checkbox" id="gg-auto" ${inf.auto ? 'checked' : ''}><i aria-hidden="true"></i></span></label>
        <div class="row kv"><span>마지막 백업</span><span class="v">${inf.lastBackup ? esc(fmtWhen(inf.lastBackup)) : '아직 없어요'}</span></div>
        <button class="row tint" id="gg-backup" ${s.busy ? 'disabled' : ''}>${icon('tray.up', 'lead')}지금 백업</button>
        ${inf.hasRemote && !s.remote ? `<button class="row tint" id="gg-restore" ${s.busy ? 'disabled' : ''}>${icon('tray.down', 'lead')}드라이브에서 불러오기</button>` : ''}
      </div>
      <p class="section-foot">일정·구글 저장 장소·티켓 파일을 드라이브의 앱 전용 숨은 공간에 보관해요. 내 드라이브 목록에는 보이지 않고, 드라이브 설정 → 앱 관리에서 지울 수 있어요. 다른 휴대폰에서 연결하면 그대로 불러올 수 있어요.${inf.bigTickets ? ` 5MB가 넘는 티켓 ${inf.bigTickets}장은 올리지 못했어요.` : ''}</p>`}
    <div class="list"><button class="row tint destructive" id="gg-signout">연결 해제</button></div>
    <p class="section-foot">연결을 해제해도 구글 캘린더의 ‘여행메이트’ 캘린더와 드라이브 백업은 그대로 남아요.</p>`;
}
function googleSheet() {
  gEditCid = false;
  const render = () => { const box = $('#gg-body'); if (box) box.innerHTML = gSheetHtml(); };
  openSheet({
    title: '구글 계정 연동',
    left: cancelBtn('닫기'),
    large: true,
    body: '<div id="gg-body"></div>',
    onMount: () => {
      render();
      const tok = sheetToken;
      const off = GOOG.on(() => { if (sheetToken !== tok) { off(); return; } render(); });
      const box = $('#gg-body');
      box.addEventListener('change', (e) => {
        const c = e.target.closest('[data-gcal]');
        if (c) {
          const t = state.trips.find((x) => x.id === c.dataset.gcal);
          if (t) setGcal(t, c.checked);
          return;
        }
        if (e.target.id === 'gg-auto') GOOG.setAuto(e.target.checked);
      });
      box.addEventListener('click', async (e) => {
        const cp = e.target.closest('[data-copy]');
        if (cp) { copyText(cp.dataset.copy, '복사했어요'); return; }
        const b = e.target.closest('button, a');
        if (!b || !b.id) return;
        switch (b.id) {
          case 'gg-save': {
            const v = $('#gg-cid').value.trim();
            if (!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(v)) { toast('클라이언트 ID는 ‘…apps.googleusercontent.com’으로 끝나요', 'err'); return; }
            GOOG.setClientId(v); gEditCid = false; GOOG.signIn('sheet');
            break;
          }
          case 'gg-cid-edit': gEditCid = true; render(); break;
          case 'gg-connect': case 'gg-reconnect': GOOG.signIn('sheet'); break;
          case 'gg-cal-all': {
            const today = isoDate(new Date());
            state.trips.forEach((t) => { if (tripPhase(t, today) !== 'past') t.gcal = 1; });
            save(); render(); gCalRun();
            break;
          }
          case 'gg-backup': {
            try {
              const r = await GOOG.backup();
              if (r.conflict) toast('다른 기기에서 더 최근에 백업했어요. 불러올지 덮어쓸지 골라 주세요', 'err');
              else toast(r.up ? '구글 드라이브에 백업했어요' : '드라이브 백업이 이미 최신이에요');
            } catch (x) { toast(x.message, 'err'); }
            break;
          }
          case 'gg-restore': gRestore(); break;
          case 'gg-overwrite': {
            if (!(await confirmDestructive('드라이브 백업을 이 기기의 일정으로 바꿔요. 다른 기기에서 백업한 내용은 사라져요.', '덮어쓰기'))) return;
            try { await GOOG.backup({ force: true }); toast('이 기기 일정으로 드라이브 백업을 바꿨어요'); } catch (x) { toast(x.message, 'err'); }
            break;
          }
          case 'gg-signout': {
            if (!(await confirmDestructive('구글 계정 연결을 해제해요. 캘린더와 드라이브 백업은 구글에 그대로 남아요.', '연결 해제'))) return;
            GOOG.signOut(); renderGNote(); toast('구글 계정 연결을 해제했어요');
            break;
          }
        }
      });
    },
  });
}
// 여행 하나를 캘린더에 넣거나 뺀다
function setGcal(t, on) {
  if (on) t.gcal = 1; else delete t.gcal;
  save();
  if (!GOOG.tokenOk()) { toast('다시 연결하면 구글 캘린더에 반영해요'); return; }
  gCalRun(on ? `‘${t.name}’${eul(t.name)} 구글 캘린더에 넣었어요` : `‘${t.name}’${eul(t.name)} 구글 캘린더에서 뺐어요`);
}
async function gCalRun(msg) {
  const r = await GOOG.run();
  if (!r) { const e = GOOG.status().err; if (e) toast(e, 'err'); return; }
  const c = r.cal;
  if (msg) toast(msg);
  else if (c && (c.add || c.upd || c.del)) toast(`구글 캘린더에 반영했어요 · ${[c.add ? `추가 ${c.add}` : '', c.upd ? `수정 ${c.upd}` : '', c.del ? `삭제 ${c.del}` : ''].filter(Boolean).join(' · ')}`);
}
async function gRestore() {
  let r = GOOG.status().remote;
  try { r = r || await GOOG.check(); } catch (x) { toast(x.message, 'err'); return; }
  if (!r) { toast('드라이브에 백업이 없어요', 'err'); return; }
  if (!(await confirmDestructive(`드라이브 백업(${r.label} · ${fmtWhen(r.at)} · 여행 ${r.trips}개)으로 이 기기의 일정을 바꿔요. 이 기기에만 있는 일정은 사라져요.`, '불러오기'))) return;
  const before = state.cur, inTrip = ui.view === 'trip';
  try {
    const out = await GOOG.restore();
    save();
    if (state.cur !== before) resetTripUI();
    if (inTrip && !state.trips.some((t) => t.id === before)) goHome({ animate: false }); else renderAll();
    toast(`드라이브에서 여행 ${out.trips}개를 불러왔어요${out.tickets ? ` · 티켓 ${out.tickets}장` : ''}`);
  } catch (x) { toast(x.message || '불러오지 못했어요', 'err'); }
}
// 로그인 없이: 여행 일정을 캘린더 파일(.ics)로 — 구글 캘린더(가져오기)·iPhone 캘린더에서 열 수 있다
function exportIcs(t) {
  const blob = new Blob([GOOG.ics(t)], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `tripmate-${t.start}.ics`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast('캘린더 파일을 저장했어요 · 파일을 열면 캘린더에 추가돼요');
}

/* ---------- 설치 (PWA) ---------- */
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (ui.view === 'home') renderHome();
});
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

renderTabbar();
startNav();
TK.ready.then(refreshView);
checkImportHash();
window.addEventListener('hashchange', checkImportHash);
// 구글 로그인에서 돌아왔으면 연동 화면부터
{
  const gr = GOOG.redirect;
  if (gr && gr.ok) googleSheet();
  else if (gr && gr.error) { toast(gr.error === 'access_denied' ? '구글 연결을 취소했어요' : '구글 연결을 마치지 못했어요. 다시 시도해 주세요', 'err'); if (gr.ret === 'sheet') googleSheet(); }
  GOOG.on(renderGNote);
  GOOG.boot().then(() => { renderGNote(); if (gr && gr.ok && GOOG.account().email) toast(`${GOOG.account().email} 계정에 연결했어요`); });
}
