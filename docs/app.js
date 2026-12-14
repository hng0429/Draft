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
function fmtRange(t) {
  const a = parseDate(t.start), b = parseDate(t.end);
  const left = `${a.getMonth() + 1}월 ${a.getDate()}일`;
  const right = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear() ? `${b.getDate()}일` : `${b.getMonth() + 1}월 ${b.getDate()}일`;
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
  refresh: '<path d="M4.5 12a7.5 7.5 0 0 1 13-5.1L19.5 9M19.5 4v5h-5M19.5 12a7.5 7.5 0 0 1-13 5.1L4.5 15M4.5 20v-5h5"/>',
  scope: '<path d="M4 9V5.5A1.5 1.5 0 0 1 5.5 4H9M15 4h3.5A1.5 1.5 0 0 1 20 5.5V9M20 15v3.5a1.5 1.5 0 0 1-1.5 1.5H15M9 20H5.5A1.5 1.5 0 0 1 4 18.5V15"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  text: '<path d="M5 6h14M5 10.5h14M5 15h9"/>',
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
  tab: 'plan', day: null,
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
  $('#sheet-body').scrollTop = 0;
  ov.hidden = false;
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
  m.style.top = `${Math.min(r.bottom + 6, innerHeight - 120)}px`;
  if (align === 'left') {
    m.style.left = `${Math.max(8, r.left)}px`; m.style.right = 'auto'; m.style.transformOrigin = 'top left';
  } else {
    m.style.right = `${Math.max(8, innerWidth - r.right)}px`; m.style.left = 'auto'; m.style.transformOrigin = 'top right';
  }
  layer.hidden = false;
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
const TABS = [['plan', '일정', 'calendar'], ['near', '주변 추천', 'fork.knife'], ['map', '지도', 'map']];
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
  document.body.classList.toggle('map-mode', ui.tab === 'map');
  $('#navbar').hidden = ui.tab === 'map';
  const T = $('#nav-title'), R = $('#nav-right');
  // 바 버튼은 유리 캡슐 하나에 모은다 (기능 레이어)
  const group = (html) => (html ? `<div class="nav-glass">${html}</div>` : '');
  if (ui.tab === 'plan') {
    T.textContent = t ? t.name : '여행메이트';
    R.innerHTML = group(`<button class="nav-icon" data-a="more" aria-label="더 보기" aria-haspopup="menu">${icon('ellipsis.circle')}</button>`
      + (t ? `<button class="nav-icon" data-a="add" aria-label="일정 추가">${icon('plus')}</button>` : ''));
  } else if (ui.tab === 'near') {
    T.textContent = '주변 추천';
    R.innerHTML = group(ui.searched ? `<button class="nav-icon" data-a="refresh" aria-label="다시 찾기">${icon('refresh')}</button>` : '');
  }
  onScroll();
}
$('#navbar').addEventListener('click', (e) => {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  if (b.dataset.a === 'more') mainMenu(b);
  if (b.dataset.a === 'add') editItem(null);
  if (b.dataset.a === 'refresh') search();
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
  $$('.tab').forEach((s) => s.classList.toggle('active', s.id === 'tab-' + tab));
  $$('#tabbar [data-tab]').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === tab)));
  $('#tabbar').style.setProperty('--i', TABS.findIndex(([k]) => k === tab));
  window.scrollTo(0, 0);
  if (tab === 'plan') renderPlan();
  if (tab === 'near') renderNear();
  if (tab === 'map') renderMap();
  renderNav();
}
function renderAll() { switchTab(ui.tab); }

/* ---------- 메뉴 ---------- */
function mainMenu(anchor) {
  const t = trip();
  showMenu(anchor, [
    [
      { label: 'Claude로 일정 만들기', icon: 'sparkles', run: claudeSheet },
      { label: 'Claude 일정 붙여넣기', icon: 'doc.on.clipboard', run: pasteSheet },
    ],
    t ? [
      { label: '여행 정보 편집', icon: 'pencil', run: () => editTrip(t) },
      { label: '링크로 공유', icon: 'link', run: () => shareLink(t) },
      { label: '텍스트로 공유', icon: 'share', run: () => shareTrip(t) },
    ] : [],
    [{ label: '새 여행', icon: 'plus', run: () => editTrip(null) }],
    [
      { label: '백업 파일 저장', icon: 'tray.up', run: () => { exportData(); toast('백업 파일을 저장했어요'); } },
      { label: '백업 파일 불러오기', icon: 'tray.down', run: () => $('#import-file').click() },
    ],
    [{ label: '도움말', icon: 'info.circle', run: about }],
    t ? [{ label: '여행 삭제', icon: 'trash', role: 'destructive', run: () => deleteTrip(t) }] : [],
  ]);
}
function tripMenu(anchor) {
  const cur = trip();
  showMenu(anchor, [
    state.trips.map((t) => ({
      label: t.name, sub: fmtRange(t), checked: !!cur && t.id === cur.id,
      run: () => { state.cur = t.id; ui.day = null; ui.origin = 'gps'; ui.results = []; ui.searched = false; ui.status = ''; save(); renderAll(); },
    })),
    [
      { label: '새 여행', icon: 'plus', run: () => editTrip(null) },
      { label: 'Claude로 일정 만들기', icon: 'sparkles', run: claudeSheet },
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
      ${isNew ? '' : '<div class="list"><button class="row destructive" id="f-del">여행 삭제</button></div>'}`,
    onMount: () => {
      const nameEl = $('#f-name');
      nameEl.addEventListener('input', () => { $('#f-save').disabled = !nameEl.value.trim(); });
      if (isNew) setTimeout(() => nameEl.focus(), 350);
      $('#f-save').onclick = () => {
        const name = nameEl.value.trim();
        let start = $('#f-start').value, end = $('#f-end').value;
        if (!name) return;
        if (!start || !end) return toast('날짜를 선택해 주세요', 'err');
        if (end < start) [start, end] = [end, start];
        if (isNew) {
          const nt = { id: uid(), name, start, end, items: [] };
          state.trips.push(nt); state.cur = nt.id;
        } else Object.assign(t, { name, start, end });
        ui.day = null; save(); closeSheet(); ui.tab = 'plan'; renderAll();
        toast(isNew ? '여행을 만들었어요' : '저장했어요');
      };
      if (!isNew) $('#f-del').onclick = () => deleteTrip(t);
    },
  });
}
async function deleteTrip(t) {
  if (!(await confirmDestructive(`'${t.name}' 여행과 모든 일정이 삭제됩니다.`, '여행 삭제'))) return;
  state.trips = state.trips.filter((x) => x.id !== t.id);
  state.cur = state.trips[0]?.id || null; ui.day = null; ui.results = []; ui.searched = false; ui.origin = 'gps';
  save(); closeSheet(); renderAll();
  toast('여행을 삭제했어요');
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
  if (!t) {
    el.innerHTML = `<div class="lt"><h1>여행메이트</h1></div>${installCard()}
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
  let prev = null;
  const rows = items.map((x) => {
    let walk = '';
    if (prev && x.place) {
      const m = distM(prev, x.place);
      walk = m < 30 ? '이전 장소와 같은 곳' : `${m < 3000 ? `도보 ${walkMin(m)}분` : '이동'} · ${fmtDist(m)}`;
    }
    if (x.place) prev = x.place;
    const tm = fmtTime(x.time);
    return `<button class="row item${x.done ? ' done' : ''}" data-item="${x.id}">
      <span class="tm">${tm ? `<small>${tm.ap}</small><b>${tm.hm}</b>` : '<small>시간</small><b>미정</b>'}</span>
      <span class="c">
        <span class="t">${x.done ? icon('checkmark.circle.fill', 'ok') : ''}${esc(x.title)}</span>
        ${x.place ? `<span class="s">${icon('mappin')}<span>${esc(x.place.name)}</span></span>` : ''}
        ${x.memo ? `<span class="m">${esc(x.memo.split('\n')[0])}</span>` : ''}
        ${walk ? `<span class="w">${icon('figure.walk')}${walk}</span>` : ''}
      </span>
      ${icon('chevron.right', 'chev')}
    </button>`;
  }).join('');

  const di = days.indexOf(ui.day);
  el.innerHTML = `
    <div class="lt">
      <button class="lt-btn" data-a="trip-menu" aria-haspopup="menu"><span>${esc(t.name)}</span>${icon('chevron.down')}</button>
      <p class="lt-sub">${fmtRange(t)} · ${days.length}일</p>
    </div>
    ${installCard()}
    <div class="strip-wrap" id="strip-wrap"><div class="daystrip" id="daystrip" role="group" aria-label="날짜 선택">${strip}</div></div>
    <div class="section-head prominent">
      <span class="h">${ui.day === 'other' ? '기간 외 일정' : `Day ${di + 1}`}</span>
      <span class="s">${ui.day === 'other' ? '여행 기간 밖의 날짜' : fmtLongDate(ui.day)}</span>
    </div>
    <div class="list">${rows}<button class="row add" data-a="add">${icon('plus.circle.fill')}일정 추가</button></div>
    ${items.length ? '' : '<p class="section-foot">이 날은 아직 일정이 없어요. 오른쪽 위 ＋ 버튼이나 Claude로 일정을 채워 보세요.</p>'}`;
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
    case 'trip-menu': tripMenu(b); break;
    case 'new-trip': editTrip(null); break;
    case 'claude': claudeSheet(); break;
    case 'paste': pasteSheet(); break;
    case 'hide-install': localStorage.setItem('tripmate.hideInstall', '1'); renderPlan(); break;
    case 'install':
      if (deferredPrompt) { deferredPrompt.prompt(); deferredPrompt.userChoice.finally(() => { deferredPrompt = null; renderPlan(); }); }
      break;
  }
});

/* ---------- 일정 상세 (캘린더 이벤트 / 지도 장소 카드 스타일) ---------- */
function openItemDetail(it) {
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
      <div class="list"><button class="row destructive" id="d-del">일정 삭제</button></div>`,
    onMount: () => {
      $('#d-edit').onclick = () => editItem(it);
      $('#d-done').onclick = () => {
        it.done = !it.done; save(); haptic(); renderPlan(); openItemDetail(it);
        toast(it.done ? '완료로 표시했어요' : '완료를 취소했어요');
      };
      $('#d-del').onclick = async () => {
        if (!(await confirmDestructive('이 일정을 삭제할까요?', '일정 삭제'))) return;
        t.items = t.items.filter((x) => x.id !== it.id);
        if (ui.origin === it.id) ui.origin = 'gps';
        save(); closeSheet(); renderPlan();
        toast('일정을 삭제했어요');
      };
      if (!it.place) return;
      $('#d-nav').onclick = () => openNav(it.place, it.place.name);
      $('#d-map').onclick = () => { closeSheet(); ui.focus = { lat: it.place.lat, lon: it.place.lon }; ui.day = it.date; switchTab('map'); };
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

/* ---------- 일정 편집 ---------- */
function editItem(item, preset = {}) {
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
        $('#i-del').onclick = async () => {
          if (!(await confirmDestructive('이 일정을 삭제할까요?', '일정 삭제'))) return;
          t.items = t.items.filter((x) => x.id !== item.id);
          if (ui.origin === item.id) ui.origin = 'gps';
          save(); closeSheet(); renderPlan();
          toast('일정을 삭제했어요');
        };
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
      if (b && b.dataset.a === 'search') { search(); return; }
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
  sel.innerHTML = '<option value="gps">현재 위치</option>' + Object.entries(groups).map(([g, xs]) => `<optgroup label="${esc(g)}">${xs.map((x) => `<option value="${x.id}">${esc(x.time ? `${x.time} ` : '')}${esc(x.title)}</option>`).join('')}</optgroup>`).join('');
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
function search() { ui.searched = true; renderNav(); return runSearch(); }

function renderResults() {
  const el = $('#results');
  if (!el) return;
  if (ui.tab === 'near') renderNav();
  if (ui.status === 'loading') { el.innerHTML = `<div class="loading">${spinner('lg')}주변 장소를 찾는 중…</div>`; return; }
  if (ui.status) {
    el.innerHTML = `<div class="empty">${icon('exclamation.circle', 'big')}<h2>결과를 표시할 수 없어요</h2><p>${esc(ui.status)}</p>
      <div class="btns"><button class="btn tinted" data-a="search">다시 시도</button></div></div>`;
    return;
  }
  if (!ui.searched || !ui.results.length) {
    const it = ui.origin !== 'gps' ? findItem(ui.origin) : null;
    el.innerHTML = `<div class="empty">${icon('location', 'big')}<h2>주변 장소 찾기</h2>
      <p>현재 위치나 일정 장소를 기준으로 음식점, 카페, 쇼핑 장소를 추천해 드려요.</p>
      <div class="btns"><button class="btn filled" data-a="search">${icon('location.fill')}${it ? `‘${esc(it.title)}’ 주변 찾기` : '현재 위치에서 찾기'}</button></div></div>`;
    return;
  }
  const c = CATS[ui.cat];
  el.innerHTML = `<div class="section-head"><span>${esc(c.label)} ${ui.results.length}곳</span><span>${ui.sort === 'rec' ? '정보가 풍부하고 가까운 순' : '가까운 순'}</span></div>
    <div class="list">${ui.results.map((r) => {
      const t = r.tags;
      const name = t['name:ko'] || t.name;
      const sub = [typeOf(t), cuisineOf(t)].filter(Boolean).join(' · ');
      const badges = [
        t.wikidata || t.wikipedia ? `<span class="badge star">${icon('star.fill')}유명</span>` : '',
        t.brand ? '<span class="badge">체인</span>' : '',
        t['diet:vegetarian'] === 'yes' || t['diet:vegan'] === 'yes' ? '<span class="badge">채식</span>' : '',
      ].join('');
      return `<button class="row place" data-place="${r.id}">
        <span class="glyph" style="--c:${c.color}">${icon(c.icon)}</span>
        <span class="c"><span class="title">${esc(name)}</span>${sub ? `<span class="sub">${esc(sub)}</span>` : ''}
          ${badges || t.opening_hours ? `<span class="sub2">${badges}${t.opening_hours ? `<span>${esc(t.opening_hours)}</span>` : ''}</span>` : ''}</span>
        <span class="trail"><b>${fmtDist(r.dist)}</b><small>도보 ${walkMin(r.dist)}분</small></span>
      </button>`;
    }).join('')}</div>
    <p class="section-foot">장소 정보: © OpenStreetMap contributors. 영업시간 등은 실제와 다를 수 있어요.</p>`;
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

/* ---------- 지도 탭 ---------- */
let map, layers, mapBounds = [];
function ensureMap() {
  if (map) return;
  map = L.map('map', { zoomControl: false, attributionControl: true }).setView([37.5665, 126.978], 12);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  map.attributionControl.setPrefix(false);
  layers = { plan: L.layerGroup().addTo(map), res: L.layerGroup().addTo(map), me: L.layerGroup().addTo(map) };
  $('#map-me').innerHTML = icon('location');
  $('#map-fit').innerHTML = icon('scope');
}
const pinIcon = (html, style = '', cls = '', size = 30) => L.divIcon({
  html: `<div class="pin ${cls}" style="${style}">${html}</div>`, className: '', iconSize: [size, size], iconAnchor: [size / 2, size / 2],
});
function fitMap() {
  if (mapBounds.length === 1) map.setView(mapBounds[0], 16);
  else if (mapBounds.length > 1) map.fitBounds(mapBounds, { padding: [60, 40], maxZoom: 17 });
  else if (ui.gps) map.setView([ui.gps.lat, ui.gps.lon], 15);
}
function renderMap() {
  ensureMap();
  setTimeout(() => map.invalidateSize(), 60);
  Object.values(layers).forEach((l) => l.clearLayers());
  const t = trip();
  mapBounds = [];
  const markers = {};
  const dayBtn = $('#map-day');
  if (t && ui.day) {
    const days = tripDays(t);
    const items = (ui.day === 'other' ? t.items.filter((x) => !days.includes(x.date)) : t.items.filter((x) => x.date === ui.day)).filter((x) => x.place).sort(sortItems);
    const di = days.indexOf(ui.day);
    dayBtn.innerHTML = `${icon('calendar')}<span>${di >= 0 ? `Day ${di + 1} · ${fmtDate(ui.day)}` : '기간 외 일정'}</span>${icon('chevron.down', 'sm')}`;
    dayBtn.hidden = false;
    const line = [];
    items.forEach((x, i) => {
      const ll = [x.place.lat, x.place.lon];
      line.push(ll); mapBounds.push(ll);
      L.marker(ll, { icon: pinIcon(String(i + 1)), title: x.title, zIndexOffset: 500 }).on('click', () => openItemDetail(x)).addTo(layers.plan);
    });
    if (line.length > 1) L.polyline(line, { color: '#007AFF', weight: 4, opacity: 0.75, dashArray: '1 9', lineCap: 'round' }).addTo(layers.plan);
  } else dayBtn.hidden = true;
  const c = CATS[ui.cat] || CATS.food;
  ui.results.forEach((r) => {
    const m = L.marker([r.lat, r.lon], { icon: pinIcon(icon(c.icon), `--c:${c.color}`, '', 28), title: r.tags['name:ko'] || r.tags.name })
      .on('click', () => openPlace(r)).addTo(layers.res);
    markers[r.id] = m;
    mapBounds.push([r.lat, r.lon]);
  });
  if (ui.gps) L.marker([ui.gps.lat, ui.gps.lon], { icon: pinIcon('', '', 'me', 18), interactive: false }).addTo(layers.me);
  if (ui.focus) { map.setView([ui.focus.lat, ui.focus.lon], 17); ui.focus = null; } else fitMap();
}
$('#map-day').addEventListener('click', (e) => {
  const t = trip();
  if (!t) return;
  const days = tripDays(t);
  showMenu(e.currentTarget, [days.map((d, i) => ({
    label: `Day ${i + 1}`, sub: fmtLongDate(d), checked: d === ui.day,
    run: () => { ui.day = d; renderMap(); },
  }))], 'left');
});
$('#map-me').addEventListener('click', async () => {
  try {
    const g = await getGPS();
    ensureMap();
    layers.me.clearLayers();
    L.marker([g.lat, g.lon], { icon: pinIcon('', '', 'me', 18), interactive: false }).addTo(layers.me);
    map.setView([g.lat, g.lon], 16);
  } catch (err) { toast(err.message, 'err'); }
});
$('#map-fit').addEventListener('click', () => { if (map) fitMap(); });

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
        people: $('#c-people').value.trim(), style: $('#c-style').value.trim(),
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
      <p class="section-foot">Claude가 출력한 {"tripmate":1, …} 형식의 코드 블록을 찾아 일정으로 바꿔요. 답변 전체를 붙여넣어도 괜찮아요.</p>`,
    onMount: () => {
      const ta = $('#p-text');
      const sync = () => { $('#p-go').disabled = !ta.value.trim(); };
      ta.addEventListener('input', sync);
      $('#p-clip').onclick = async () => {
        try { ta.value = await navigator.clipboard.readText(); sync(); }
        catch { toast('입력란을 길게 눌러 붙여넣어 주세요', 'err'); ta.focus(); }
      };
      $('#p-go').onclick = () => {
        try { previewImport(parseImport(ta.value)); } catch (e) { toast(e.message, 'err'); }
      };
    },
  });
}

function previewImport(trips) {
  const total = trips.reduce((n, t) => n + t.items.length, 0);
  const places = trips.reduce((n, t) => n + t.items.filter((x) => x.q).length, 0);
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
            <span class="c"><span class="t">${esc(x.title)}</span>${x.q ? `<span class="s">${icon('mappin')}<span>${esc(x.q.name)}</span></span>` : ''}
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
          const nt = { id: uid(), name: t.name, start: t.start, end: t.end, items: items.map(({ _missed, ...x }) => ({ id: uid(), ...x })) };
          state.trips.push(nt); lastId = nt.id;
        }
        state.cur = lastId; ui.day = null; ui.results = []; ui.searched = false; ui.origin = 'gps';
        save(); closeSheet(); ui.tab = 'plan'; renderAll();
        if (missed) toast(`위치를 못 찾은 장소 ${missed}곳은 편집에서 지정해 주세요`, 'err');
        else toast('일정을 가져왔어요');
      };
    },
  });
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
        ${row('calendar', '#007AFF', '일정', '여행을 만들고 날짜별로 일정과 장소를 추가하세요. 일정을 누르면 길찾기·주변 추천·지도로 바로 이어져요.')}
        ${row('fork.knife', '#FF9500', '주변 추천', '현재 위치나 일정 장소를 기준으로 음식점·카페·쇼핑·기념품 가게를 찾아요. 일정 시간대에 맞는 카테고리를 먼저 골라 줘요.')}
        ${row('map', '#34C759', '지도', '선택한 날의 동선과 추천 장소를 한눈에 보여 줘요. 핀을 누르면 상세 정보가 열려요.')}
        ${row('sparkles', '#AF52DE', 'Claude 연동', '더 보기(⋯) → Claude로 일정 만들기. Claude 답변의 코드 블록을 복사해 붙여넣으면 일정이 들어와요.')}
      </div>
      <div class="section-head">앱처럼 쓰기</div>
      <div class="list">
        ${row('plus.square', '#8E8E93', 'iPhone · iPad', 'Safari의 공유 버튼 → 홈 화면에 추가')}
        ${row('plus.square', '#8E8E93', 'Android', 'Chrome 메뉴 ⋮ → 앱 설치 또는 홈 화면에 추가')}
      </div>
      <div class="list">${row('lock', '#8E8E93', '개인정보', '일정은 이 기기의 브라우저에만 저장돼요. 다른 기기로 옮기려면 백업 파일 저장·불러오기를 쓰세요.')}</div>
      <p class="section-foot">장소 정보: © OpenStreetMap contributors (Overpass API, Nominatim). 영업시간 등은 실제와 다를 수 있어요.</p>`,
  });
}

/* ---------- 설치 (PWA) ---------- */
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  if (ui.tab === 'plan') renderPlan();
});
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

renderTabbar();
renderAll();
checkImportHash();
window.addEventListener('hashchange', checkImportHash);
