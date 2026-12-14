/* 여행메이트 — 구글 지도에 저장한 장소 가져오기
   구글은 다른 앱이 저장한 장소를 읽어 갈 수 있는 API 가 없어서, 구글 테이크아웃으로 내려받은 파일을 읽는다.
   - 지도(내 장소) → Saved Places.json (별표한 장소, 좌표 있음) · Labeled places.json
   - 저장됨 → 목록마다 CSV (제목·메모·URL, 좌표 없음 → 이름으로 위치를 찾는다)
   - 내 지도(My Maps) → KML
   - 위 파일이 든 테이크아웃 zip 그대로도 된다 (브라우저의 DecompressionStream 으로 푼다)
   파일은 이 기기 안에서만 읽고, 장소 목록은 앱 저장소(state.saved)에 둔다. */
const SAVED = (() => {
  const clean = (s, n = 120) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
  const okLL = (lat, lon) => Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0);

  // 구글 지도 주소 안의 좌표: !3d..!4d.. / @lat,lon / ?q=lat,lon / ll= / search/lat,lon
  function coordsFromUrl(u) {
    if (!u) return null;
    let s = String(u);
    try { s = decodeURIComponent(s); } catch { /* 그대로 */ }
    const pats = [/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/, /@(-?\d+\.\d+),(-?\d+\.\d+)/,
      /[?&](?:q|ll|query|center|daddr)=(-?\d+\.\d+)\s*,\s*\+?(-?\d+\.\d+)/, /\/(?:search|place|dir)\/(-?\d+\.\d+)\s*,\s*\+?(-?\d+\.\d+)/];
    for (const re of pats) {
      const m = s.match(re);
      if (m && okLL(+m[1], +m[2])) return { lat: +m[1], lon: +m[2] };
    }
    return null;
  }
  function nameFromUrl(u) {
    const m = String(u || '').match(/\/maps\/place\/([^/@?]+)/);
    if (!m) return '';
    try { return clean(decodeURIComponent(m[1].replace(/\+/g, ' '))); } catch { return ''; }
  }
  const listName = (file) => {
    const base = String(file || '').split('/').pop().replace(/\.(json|csv|kml|geojson)$/i, '');
    if (/^saved places$|^저장한 장소$|별표/i.test(base)) return '별표한 장소';
    if (/^labeled places$|라벨/i.test(base)) return '라벨 붙인 장소';
    return clean(base, 40) || '저장한 장소';
  };

  function fromGeoJSON(obj, list) {
    const feats = Array.isArray(obj && obj.features) ? obj.features : [];
    return feats.map((f) => {
      const p = (f && f.properties) || {}, loc = p.location || p.Location || {};
      const g = f && f.geometry && Array.isArray(f.geometry.coordinates) ? f.geometry.coordinates : [];
      const url = p.google_maps_url || p['Google Maps URL'] || p.url || '';
      let lat = +g[1], lon = +g[0];
      const gc = loc['Geo Coordinates'];
      if (!okLL(lat, lon) && gc) { lat = +gc.Latitude; lon = +gc.Longitude; }
      if (!okLL(lat, lon)) { const c = coordsFromUrl(url); if (c) ({ lat, lon } = c); }
      return {
        name: clean(loc.name || loc['Business Name'] || p.Title || p.title || p.name || nameFromUrl(url)),
        address: clean(loc.address || loc.Address || p.address || p.Address, 200),
        note: clean(p.Comment || p.comment || p.Note || p.note || p.description, 300),
        url: clean(url, 400), list,
        ...(okLL(lat, lon) ? { lat, lon } : {}),
      };
    });
  }
  function parseCSV(text) {
    const rows = [];
    let row = [], cell = '', q = false;
    const s = String(text).replace(/^﻿/, '');
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (q) {
        if (ch === '"') { if (s[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && s[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows.filter((r) => r.some((c) => c.trim()));
  }
  function fromCSV(text, list) {
    const rows = parseCSV(text);
    if (rows.length < 2) return [];
    const head = rows[0].map((h) => h.trim().toLowerCase());
    const col = (re) => head.findIndex((h) => re.test(h));
    const ti = col(/^(title|name|제목|이름)$/), ui = col(/url|링크/), ni = col(/^(note|메모)$/), ci = col(/^(comment|댓글|코멘트)$/);
    const la = col(/^(lat|latitude|위도)$/), lo = col(/^(lon|lng|longitude|경도)$/);
    return rows.slice(1).map((r) => {
      const url = ui >= 0 ? r[ui] : '';
      let c = la >= 0 && lo >= 0 && okLL(+r[la], +r[lo]) ? { lat: +r[la], lon: +r[lo] } : coordsFromUrl(url);
      return {
        name: clean((ti >= 0 && r[ti]) || nameFromUrl(url)), address: '',
        note: clean([ni >= 0 ? r[ni] : '', ci >= 0 ? r[ci] : ''].filter((x) => x && x.trim()).join(' · '), 300),
        url: clean(url, 400), list, ...(c || {}),
      };
    });
  }
  function fromKML(text, list) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.querySelector('parsererror')) return [];
    return [...doc.getElementsByTagName('Placemark')].map((pm) => {
      const txt = (tag) => { const e = pm.getElementsByTagName(tag)[0]; return e ? e.textContent : ''; };
      const folder = pm.parentElement && pm.parentElement.tagName === 'Folder' ? pm.parentElement.getElementsByTagName('name')[0]?.textContent : '';
      const [lon, lat] = txt('coordinates').trim().split(/[\s]+/)[0].split(',').map(Number);
      const desc = txt('description').replace(/<[^>]+>/g, ' ');
      return { name: clean(txt('name')), address: clean(txt('address'), 200), note: clean(desc, 300), url: '', list: clean(folder, 40) || list,
        ...(okLL(lat, lon) ? { lat, lon } : {}) };
    });
  }
  // 아주 작은 zip 읽기: 중앙 디렉터리에서 원하는 파일만 꺼내 푼다 (저장 0 · deflate 8)
  async function unzip(blob, want) {
    const buf = new Uint8Array(await blob.arrayBuffer()), dv = new DataView(buf.buffer);
    let eocd = -1;
    for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) throw new Error('zip');
    let n = dv.getUint16(eocd + 10, true), off = dv.getUint32(eocd + 16, true);
    if (off === 0xffffffff && eocd >= 20 && dv.getUint32(eocd - 20, true) === 0x07064b50) {   // zip64
      const z = Number(dv.getBigUint64(eocd - 12, true));
      n = Number(dv.getBigUint64(z + 32, true)); off = Number(dv.getBigUint64(z + 48, true));
    }
    const out = [], dec = new TextDecoder();
    for (let k = 0; k < n && off + 46 <= buf.length; k++) {
      if (dv.getUint32(off, true) !== 0x02014b50) break;
      const method = dv.getUint16(off + 10, true), csize = dv.getUint32(off + 20, true);
      const nl = dv.getUint16(off + 28, true), el = dv.getUint16(off + 30, true), cl = dv.getUint16(off + 32, true), lho = dv.getUint32(off + 42, true);
      const name = dec.decode(buf.subarray(off + 46, off + 46 + nl));
      off += 46 + nl + el + cl;
      if (!want(name) || lho + 30 > buf.length) continue;
      const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true);
      const data = buf.subarray(start, start + csize);
      let bytes;
      if (method === 0) bytes = data;
      else if (method === 8 && typeof DecompressionStream === 'function') {
        bytes = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      } else continue;
      out.push({ name, text: dec.decode(bytes) });
    }
    return out;
  }
  const isPlaceFile = (n) => /\.(json|geojson|csv|kml)$/i.test(n) && !/(^|\/)(archive_browser|\.)/i.test(n);
  function parseOne(name, text) {
    const list = listName(name);
    if (/\.csv$/i.test(name)) return fromCSV(text, list);
    if (/\.kml$/i.test(name)) return fromKML(text, list);
    try { return fromGeoJSON(JSON.parse(text), list); } catch { return []; }
  }
  // 파일들 → 장소 목록 (같은 장소는 하나로)
  async function read(files) {
    const texts = [];
    for (const f of files) {
      if (/\.zip$/i.test(f.name) || f.type === 'application/zip' || f.type === 'application/x-zip-compressed') texts.push(...await unzip(f, isPlaceFile));
      else texts.push({ name: f.name, text: await f.text() });
    }
    const seen = new Set(), places = [];
    texts.forEach(({ name, text }) => parseOne(name, text).forEach((p) => {
      if (!p.name && p.lat == null) return;
      if (!p.name) p.name = '지도에서 고른 위치';   // 이름 없이 핀만 꽂은 곳
      const key = p.url && !coordsFromUrl(p.url) ? p.url : `${p.name}|${p.lat != null ? p.lat.toFixed(4) + ',' + p.lon.toFixed(4) : ''}`;
      if (seen.has(key)) return;
      seen.add(key); places.push(p);
    }));
    return { places, files: texts.length };
  }
  // 좌표 없는 장소(CSV 목록)는 이름으로 위치를 찾는다: Nominatim 초당 1회. bias: 이 지역 근처를 먼저 (여행 장소 범위)
  async function locate(list, { bias = null, onProgress, alive = () => true } = {}) {
    const todo = list.filter((p) => p.lat == null && p.name);
    let i = 0, last = 0;
    for (const p of todo) {
      if (!alive()) break;
      onProgress && onProgress(++i, todo.length);
      const wait = last + 1100 - Date.now();
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      last = Date.now();
      const vb = bias ? `&viewbox=${bias.join(',')}` : '';
      try {
        const rs = await fetchJSON(`${NOMI}/search?format=jsonv2&limit=1&accept-language=ko,en${vb}&q=${encodeURIComponent(p.address ? `${p.name} ${p.address}` : p.name)}`, {}, 12000);
        if (rs && rs[0]) { p.lat = +rs[0].lat; p.lon = +rs[0].lon; if (!p.address) p.address = clean(rs[0].display_name, 200); p.found = 'name'; }
      } catch { /* 못 찾음 */ }
    }
    return todo.filter((p) => p.lat == null).length;
  }
  // 앱 저장소에 합치기 (이미 있는 장소는 새 값으로)
  function merge(places) {
    state.saved = Array.isArray(state.saved) ? state.saved : [];
    const key = (p) => p.url || `${p.name}|${(+p.lat).toFixed(4)},${(+p.lon).toFixed(4)}`;
    const idx = new Map(state.saved.map((p, i) => [key(p), i]));
    let added = 0;
    places.filter((p) => p.lat != null).forEach((p) => {
      const rec = { id: uid(), name: p.name || '저장한 장소', address: p.address || '', note: p.note || '', url: p.url || '', list: p.list || '저장한 장소', lat: +(+p.lat).toFixed(6), lon: +(+p.lon).toFixed(6), ...(p.found ? { found: p.found } : {}) };
      const i = idx.get(key(rec));
      if (i >= 0) state.saved[i] = { ...rec, id: state.saved[i].id }; else { state.saved.push(rec); idx.set(key(rec), state.saved.length - 1); added++; }
    });
    return added;
  }
  const all = () => (Array.isArray(state.saved) ? state.saved : []);
  function lists() {
    const m = new Map();
    all().forEach((p) => m.set(p.list, (m.get(p.list) || 0) + 1));
    return [...m.entries()].map(([name, n]) => ({ name, n })).sort((a, b) => b.n - a.n);
  }
  function near(pt, R) {
    if (!pt) return [];
    return all().map((p) => ({ ...p, dist: distM(pt, p) })).filter((p) => p.dist <= R).sort((a, b) => a.dist - b.dist);
  }
  // 추천 결과 중 내가 저장한 장소 (가까운 곳 + 이름이 비슷하거나 아주 가까움)
  const nameKey = (s) => String(s || '').normalize('NFKC').toLowerCase().replace(/[\s·・,.()[\]'"\-_/]+/g, '');
  function match(r) {
    const n1 = [r.tags.name, r.tags['name:ko'], r.tags['name:en'], r.tags['name:ja']].filter(Boolean).map(nameKey);
    return all().find((p) => {
      const d = distM(p, r);
      if (d > 120) return false;
      const k = nameKey(p.name);
      return d < 25 || n1.some((x) => x && k && (x.includes(k) || k.includes(x)));
    }) || null;
  }
  return { read, locate, merge, lists, near, match, all, coordsFromUrl, parseCSV, fromCSV, fromGeoJSON, unzip };
})();
