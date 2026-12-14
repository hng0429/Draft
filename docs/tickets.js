'use strict';
/* 여행메이트 tickets: 탑승권·입장권 같은 티켓(QR 이미지, PDF)을 이 기기의 IndexedDB에 보관한다.
   PDF는 추가할 때 pdf.js(vendor/pdfjs, 필요할 때만 불러옴)로 쪽마다 이미지로 바꿔 두므로
   iPhone·Android 어디서든 오프라인으로 바로 보여 줄 수 있다. 서버로는 아무것도 보내지 않는다. */
const TK = (() => {
  const DB = 'tripmate-tickets';
  const MAX_PAGES = 10;
  let meta = [];          // 목록용 정보(썸네일 포함) — 화면은 이것만으로 그린다
  let dbp = null;

  const open = () => dbp || (dbp = new Promise((res, rej) => {
    if (!('indexedDB' in window)) { rej(new Error('이 브라우저는 파일 보관을 지원하지 않아요')); return; }
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('meta', { keyPath: 'id' });
      r.result.createObjectStore('data', { keyPath: 'id' });
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  }));
  const done = (r) => new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
  async function run(stores, mode, fn) {
    const db = await open();
    return new Promise((res, rej) => {
      const tx = db.transaction(stores, mode);
      let out;
      Promise.resolve(fn(tx)).then((v) => { out = v; }, rej);
      tx.oncomplete = () => res(out);
      tx.onerror = () => rej(tx.error || new Error('저장하지 못했어요'));
      tx.onabort = () => rej(tx.error || new Error('저장 공간이 부족해요'));
    });
  }

  const ready = run(['meta'], 'readonly', (tx) => done(tx.objectStore('meta').getAll()))
    .then((all) => { meta = all.sort((a, b) => a.created - b.created); })
    .catch(() => { meta = []; });

  /* ---------- 이미지 · PDF 처리 ---------- */
  const toBlob = (c, type = 'image/jpeg', q = 0.9) => new Promise((r) => c.toBlob(r, type, q));
  function loadImage(blob) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => res({ img, url });
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('이미지를 열 수 없어요. JPG·PNG 이미지나 PDF를 골라 주세요')); };
      img.src = url;
    });
  }
  async function thumbOf(src, w, h) {
    const s = 160 / Math.max(w, h);
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * s)); c.height = Math.max(1, Math.round(h * s));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(src, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.75);
  }

  let pdfjsP = null;
  const vendor = (p) => new URL(`vendor/pdfjs/${p}`, document.baseURI).href;
  function loadPdfjs() {
    return pdfjsP || (pdfjsP = import(vendor('pdf.min.js')).then((m) => {
      m.GlobalWorkerOptions.workerSrc = vendor('pdf.worker.min.js');
      return m;
    }).catch((e) => { pdfjsP = null; throw e; }));
  }
  async function renderPdf(buf, onProgress) {
    let lib;
    try { lib = await loadPdfjs(); } catch { throw new Error('PDF 보기 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요'); }
    let doc, task;
    try {
      task = lib.getDocument({
        // pdf.js 는 데이터를 워커로 넘기며(transfer) 원본 버퍼를 비우므로 복사본을 준다 — 원본 PDF는 공유용으로 보관
        data: new Uint8Array(buf.slice(0)), cMapUrl: vendor('cmaps/'), cMapPacked: true,
        standardFontDataUrl: vendor('standard_fonts/'), wasmUrl: vendor('wasm/'), iccUrl: vendor('iccs/'),
        isEvalSupported: false, enableXfa: false,
      });
      doc = await task.promise;
    } catch (e) {
      if (task) task.destroy().catch(() => {});
      throw new Error(e && e.name === 'PasswordException' ? '암호가 걸린 PDF는 추가할 수 없어요' : 'PDF를 읽지 못했어요');
    }
    const total = doc.numPages, n = Math.min(total, MAX_PAGES);
    const pages = [];
    let thumb = '';
    try {
      for (let i = 1; i <= n; i++) {
        onProgress && onProgress(i, n);
        const page = await doc.getPage(i);
        const v1 = page.getViewport({ scale: 1 });
        // 가로 1600px 안팎: QR·바코드가 또렷하고 iOS 캔버스 한도 안쪽
        const scale = Math.min(4, 1600 / v1.width, 2600 / v1.height);
        const vp = page.getViewport({ scale });
        const c = document.createElement('canvas');
        c.width = Math.ceil(vp.width); c.height = Math.ceil(vp.height);
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        const blob = await toBlob(c);
        pages.push({ type: 'image/jpeg', buf: await blob.arrayBuffer(), w: c.width, h: c.height });
        if (i === 1) thumb = await thumbOf(c, c.width, c.height);
        page.cleanup();
        c.width = c.height = 0;
      }
    } catch {
      throw new Error('PDF를 이미지로 바꾸지 못했어요');
    } finally {
      task.destroy().catch(() => {});
    }
    return { pages, total, thumb };
  }

  // PDF 안의 글자(앞 몇 쪽). 줄 바꿈은 글자의 세로 위치로 되살린다 — 항공권 PDF는 사진 글자 인식 없이 정확히 읽힌다
  async function pdfText(buf, maxPages = 3) {
    const lib = await loadPdfjs();
    const task = lib.getDocument({ data: new Uint8Array(buf.slice(0)), cMapUrl: vendor('cmaps/'), cMapPacked: true,
      standardFontDataUrl: vendor('standard_fonts/'), wasmUrl: vendor('wasm/'), iccUrl: vendor('iccs/'), isEvalSupported: false, enableXfa: false });
    try {
      const doc = await task.promise;
      const out = [];
      for (let i = 1; i <= Math.min(doc.numPages, maxPages); i++) {
        const tc = await (await doc.getPage(i)).getTextContent();
        // 글자 조각 사이가 띄어져 있을 때만 공백 — 'E' '' 'TICKET' 같은 조각이 한 단어로 붙도록
        let y = null, end = null, line = '';
        tc.items.forEach((it) => {
          if (typeof it.str !== 'string') return;
          const x = it.transform[4], yy = Math.round(it.transform[5]), size = Math.abs(it.transform[0]) || 10;
          if (y !== null && Math.abs(yy - y) > 2) { out.push(line); line = ''; end = null; }
          if (it.str.trim()) {
            if (line && (end === null || x - end > size * 0.2) && !line.endsWith(' ')) line += ' ';
            line += it.str.trim();
          } else if (it.str && line && !line.endsWith(' ')) line += ' ';
          end = x + (it.width || 0);
          if (it.hasEOL) { out.push(line); line = ''; y = null; end = null; } else y = yy;
        });
        if (line) out.push(line);
      }
      return out.join('\n');
    } finally { task.destroy().catch(() => {}); }
  }

  /* ---------- 공개 API ---------- */
  const isPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');
  const baseName = (n) => String(n || '').replace(/\.[a-z0-9]{2,5}$/i, '').slice(0, 60);

  // 파일을 읽어 미리보기용 결과를 만든다 (아직 저장하지 않음)
  async function prepare(file, onProgress) {
    if (!file) throw new Error('파일이 없어요');
    if (file.size > 40 * 1024 * 1024) throw new Error('40MB보다 큰 파일은 추가할 수 없어요');
    const buf = await file.arrayBuffer();
    if (isPdf(file)) {
      const r = await renderPdf(buf, onProgress);
      return { kind: 'pdf', name: baseName(file.name), pages: r.pages, total: r.total, thumb: r.thumb,
        orig: { type: 'application/pdf', name: file.name || 'ticket.pdf', buf } };
    }
    if (!/^image\//.test(file.type) && !/\.(jpe?g|png|gif|webp|heic|heif|avif)$/i.test(file.name || '')) {
      throw new Error('이미지(JPG·PNG)나 PDF 파일을 골라 주세요');
    }
    const { img, url } = await loadImage(new Blob([buf], { type: file.type || 'image/jpeg' }));
    const w = img.naturalWidth, h = img.naturalHeight;
    const thumb = await thumbOf(img, w, h);
    URL.revokeObjectURL(url);
    return { kind: 'image', name: baseName(file.name), pages: [{ type: file.type || 'image/jpeg', buf, w, h }], total: 1, thumb, orig: null };
  }

  async function save(prep, { tripId, itemId = null, name = '' }) {
    const m = {
      id: uid(), tripId, itemId, name: String(name || prep.name || '티켓').slice(0, 60),
      kind: prep.kind, pages: prep.pages.length, total: prep.total, thumb: prep.thumb,
      size: prep.pages.reduce((n, p) => n + p.buf.byteLength, 0) + (prep.orig ? prep.orig.buf.byteLength : 0),
      created: Date.now(),
    };
    await run(['meta', 'data'], 'readwrite', (tx) => {
      tx.objectStore('meta').put(m);
      tx.objectStore('data').put({ id: m.id, pages: prep.pages, orig: prep.orig });
    });
    meta.push(m);
    persist();
    return m;
  }

  async function pages(id) {
    const d = await run(['data'], 'readonly', (tx) => done(tx.objectStore('data').get(id)));
    if (!d) throw new Error('이 기기에 티켓 파일이 없어요');
    return d.pages.map((p) => ({ url: URL.createObjectURL(new Blob([p.buf], { type: p.type })), w: p.w, h: p.h }));
  }
  async function file(id) {
    const m = meta.find((x) => x.id === id);
    const d = await run(['data'], 'readonly', (tx) => done(tx.objectStore('data').get(id)));
    if (!m || !d) throw new Error('이 기기에 티켓 파일이 없어요');
    if (d.orig) return new File([d.orig.buf], d.orig.name, { type: d.orig.type });
    const p = d.pages[0];
    const ext = (p.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg');
    return new File([p.buf], `${m.name || 'ticket'}.${ext}`, { type: p.type });
  }
  async function update(id, patch) {
    const m = meta.find((x) => x.id === id);
    if (!m) return;
    Object.assign(m, patch);
    await run(['meta'], 'readwrite', (tx) => { tx.objectStore('meta').put(m); });
  }
  async function remove(ids) {
    const set = new Set([].concat(ids));
    if (!set.size) return;
    await run(['meta', 'data'], 'readwrite', (tx) => {
      set.forEach((id) => { tx.objectStore('meta').delete(id); tx.objectStore('data').delete(id); });
    });
    meta = meta.filter((x) => !set.has(x.id));
  }
  const removeTrip = (tripId) => remove(meta.filter((x) => x.tripId === tripId).map((x) => x.id));
  // 일정이 지워지면 티켓은 여행에 남기고 연결만 푼다
  async function unlinkItem(itemId) {
    for (const m of meta.filter((x) => x.itemId === itemId)) await update(m.id, { itemId: null });
  }

  // 홈 화면 앱이 아니어도 브라우저가 임의로 지우지 않도록 요청
  let asked = false;
  function persist() {
    if (asked || !navigator.storage || !navigator.storage.persist) return;
    asked = true;
    navigator.storage.persist().catch(() => {});
  }

  /* ---------- 백업 파일에 포함 (base64) ---------- */
  function b64(buf) {
    const bytes = new Uint8Array(buf);
    let bin = '';
    for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
    return btoa(bin);
  }
  function unb64(s) {
    const bin = atob(s);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out.buffer;
  }
  async function exportAll() {
    if (!meta.length) return [];
    const data = await run(['data'], 'readonly', (tx) => done(tx.objectStore('data').getAll()));
    const byId = new Map(data.map((d) => [d.id, d]));
    return meta.filter((m) => byId.has(m.id)).map((m) => {
      const d = byId.get(m.id);
      return { ...m, data: {
        pages: d.pages.map((p) => ({ type: p.type, w: p.w, h: p.h, b64: b64(p.buf) })),
        orig: d.orig ? { type: d.orig.type, name: d.orig.name, b64: b64(d.orig.buf) } : null,
      } };
    });
  }
  // 티켓 하나만 (구글 드라이브 백업용)
  async function exportOne(id) {
    const m = meta.find((x) => x.id === id);
    const d = m && await run(['data'], 'readonly', (tx) => done(tx.objectStore('data').get(id)));
    if (!m || !d) return null;
    return { ...m, data: {
      pages: d.pages.map((p) => ({ type: p.type, w: p.w, h: p.h, b64: b64(p.buf) })),
      orig: d.orig ? { type: d.orig.type, name: d.orig.name, b64: b64(d.orig.buf) } : null,
    } };
  }
  async function importAll(list, tripIds) {
    const ok = (list || []).filter((t) => t && t.id && tripIds.has(t.tripId) && t.data && Array.isArray(t.data.pages) && t.data.pages.length);
    if (!ok.length) return 0;
    const recs = ok.map((t) => {
      const { data, ...m } = t;
      return {
        m: { id: String(m.id), tripId: m.tripId, itemId: m.itemId || null, name: String(m.name || '티켓').slice(0, 60),
          kind: m.kind === 'pdf' ? 'pdf' : 'image', pages: data.pages.length, total: m.total || data.pages.length,
          thumb: typeof m.thumb === 'string' && m.thumb.startsWith('data:image/') ? m.thumb : '', size: m.size || 0, created: m.created || Date.now() },
        d: { id: String(m.id),
          pages: data.pages.map((p) => ({ type: /^image\//.test(p.type) ? p.type : 'image/jpeg', w: p.w, h: p.h, buf: unb64(p.b64) })),
          orig: data.orig ? { type: 'application/pdf', name: String(data.orig.name || 'ticket.pdf'), buf: unb64(data.orig.b64) } : null },
      };
    });
    await run(['meta', 'data'], 'readwrite', (tx) => {
      recs.forEach(({ m, d }) => { tx.objectStore('meta').put(m); tx.objectStore('data').put(d); });
    });
    const ids = new Set(recs.map((r) => r.m.id));
    meta = meta.filter((x) => !ids.has(x.id)).concat(recs.map((r) => r.m));
    persist();
    return recs.length;
  }

  const touch = (fn) => async (...a) => { const r = await fn(...a); window.dispatchEvent(new Event('tm-change')); return r; };
  return {
    ready,
    all: () => meta,
    forTrip: (tripId) => meta.filter((x) => x.tripId === tripId),
    forItem: (itemId) => meta.filter((x) => x.itemId === itemId),
    get: (id) => meta.find((x) => x.id === id) || null,
    prepare, pages, file, exportAll, exportOne, pdfText,
    // 바뀌면 알린다 (구글 드라이브 자동 백업)
    save: touch(save), update: touch(update), remove: touch(remove), removeTrip: touch(removeTrip), unlinkItem: touch(unlinkItem), importAll: touch(importAll),
  };
})();
