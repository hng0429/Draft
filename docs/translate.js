'use strict';
/* 여행메이트 사진 번역: 메뉴판·안내문 사진의 글자를 이 기기 안에서 읽고(Tesseract.js) 번역으로 넘긴다.
   - 글자 읽기: 일본어·중국어(간체·번체)·영어·한국어. 언어 데이터(각 약 2MB)는 처음 쓸 때 한 번 받고 서비스 워커가 캐시한다.
     사진을 회색조로 바꿔 대비를 늘리고 기울기를 바로잡아 '줄 단위'로 한 번 읽고, 확신도가 낮으면
     원래 사진을 '흩어진 글자'로 한 번 더 읽어 확신도가 높은 쪽을 쓴다.
   - 번역: 브라우저에 내장 번역기(Translator API, 데스크톱 Chrome 등)가 있으면 앱 안에서 줄마다 번역하고,
     없으면 읽은 글자를 구글 번역·파파고로 넘긴다. 글자 인식이 어려운 사진(손글씨·세로쓰기·장식 글꼴)은
     사진째 Claude 앱으로 보내 번역을 부탁한다(공유 시트). 사진은 내가 고른 곳으로만 간다. */
const TR = (() => {
  const V = (p) => new URL(`vendor/${p}`, document.baseURI).href;
  // ocr: Tesseract 언어 · g/p: 구글 번역·파파고 코드 · ai: 브라우저 번역기(BCP 47)
  const LANGS = {
    ja: { label: '일본어', ocr: ['jpn'], cjk: true, g: 'ja', p: 'ja', ai: 'ja' },
    'zh-CN': { label: '중국어 간체', ocr: ['chi_sim'], cjk: true, g: 'zh-CN', p: 'zh-CN', ai: 'zh' },
    'zh-TW': { label: '중국어 번체', ocr: ['chi_tra'], cjk: true, g: 'zh-TW', p: 'zh-TW', ai: 'zh-Hant' },
    en: { label: '영어', ocr: ['eng'], g: 'en', p: 'en', ai: 'en' },
    ko: { label: '한국어', ocr: ['kor', 'eng'], g: 'ko', p: 'ko', ai: 'ko' },
  };
  const ORDER = ['ja', 'zh-CN', 'zh-TW', 'en', 'ko'];
  const MB = { jpn: 2.0, chi_sim: 1.7, chi_tra: 1.7, eng: 3.0, kor: 1.6 };

  /* ---------- 언어 기본값: 지금 여행지 → 지난번 선택 ---------- */
  const KEY = 'tripmate.tr';
  let pref = {};
  try { pref = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { pref = {}; }
  const remember = (src, dst) => { pref = { src, dst }; try { localStorage.setItem(KEY, JSON.stringify(pref)); } catch { /* 저장 공간 */ } };
  function langOfTz(tz) {
    if (tz === 'Asia/Tokyo') return 'ja';
    if (/^Asia\/(Taipei|Hong_Kong|Macau)$/.test(tz)) return 'zh-TW';
    if (/^Asia\/(Shanghai|Chongqing|Harbin|Urumqi|Kashgar)$/.test(tz)) return 'zh-CN';
    if (!tz || tz === 'Asia/Seoul') return '';
    return 'en';
  }
  function defaults(t) {
    let src = (t && typeof GOOG !== 'undefined' && GOOG.tripTz ? langOfTz(GOOG.tripTz(t)) : '') || pref.src || 'ja';
    let dst = pref.dst || 'ko';
    if (!LANGS[src]) src = 'ja';
    if (!LANGS[dst] || dst === src) dst = src === 'ko' ? 'en' : 'ko';
    return { src, dst };
  }

  /* ---------- 사진 준비: 줄이기 · 회색조 · 대비 · 기울기 ---------- */
  async function bitmap(blob) {
    if (window.createImageBitmap) { try { return await createImageBitmap(blob); } catch { /* 아래로 */ } }
    const url = URL.createObjectURL(blob);
    try {
      return await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('사진을 열 수 없어요')); i.src = url; });
    } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
  }
  const dims = (img) => [img.width || img.naturalWidth, img.height || img.naturalHeight];
  // 가로줄 투영의 분산이 가장 큰 각도 = 글줄이 수평이 되는 각도 (-8°~8°)
  function skew(img, W, H) {
    const k = Math.min(1, 700 / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
    let sum = 0;
    for (let i = 0; i < w * h; i++) { g[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114; sum += g[i]; }
    const thr = (sum / (w * h)) * 0.6, pts = [];
    for (let y = 1; y < h - 1; y++) {
      for (let xx = 1; xx < w - 1; xx++) {
        const v = g[y * w + xx];
        if (v < thr && Math.abs(g[y * w + xx + 1] - v) + Math.abs(g[(y + 1) * w + xx] - v) > 30) pts.push(xx, y);
      }
    }
    if (pts.length < 200) return 0;
    let best = -1, angle = 0;
    const rows = new Float32Array(h * 2 + 2);
    for (let a = -8; a <= 8.001; a += 0.25) {
      const r = (a * Math.PI) / 180, cs = Math.cos(r), sn = Math.sin(r);
      rows.fill(0);
      for (let i = 0; i < pts.length; i += 2) { const yy = Math.round(pts[i + 1] * cs - pts[i] * sn + h / 2); if (yy >= 0 && yy < rows.length) rows[yy]++; }
      let m = 0;
      for (let i = 0; i < rows.length; i++) m += rows[i] * rows[i];
      if (m > best + 1e-6) { best = m; angle = a; }
    }
    return Math.abs(angle) < 0.5 ? 0 : angle;
  }
  async function prepare(blob) {
    const img = await bitmap(blob);
    const [w0, h0] = dims(img);
    const long = Math.max(w0, h0);
    const s = long > 2000 ? 2000 / long : long < 1000 ? 2 : 1;
    const W = Math.round(w0 * s), H = Math.round(h0 * s);
    const draw = (angle) => {
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
      x.translate(W / 2, H / 2); x.rotate((-angle * Math.PI) / 180); x.drawImage(img, -W / 2, -H / 2, W, H); x.setTransform(1, 0, 0, 1, 0, 0);
      // 회색조 + 대비 늘리기 (아래위 1%를 잘라 0~255로)
      const d = x.getImageData(0, 0, W, H), a = d.data, n = W * H, hist = new Uint32Array(256), g = new Uint8Array(n);
      for (let i = 0; i < n; i++) { g[i] = (a[i * 4] * 0.299 + a[i * 4 + 1] * 0.587 + a[i * 4 + 2] * 0.114) | 0; hist[g[i]]++; }
      let lo = 0, hi = 255, acc = 0;
      for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc > n * 0.01) { lo = i; break; } }
      acc = 0;
      for (let i = 255; i >= 0; i--) { acc += hist[i]; if (acc > n * 0.01) { hi = i; break; } }
      const span = Math.max(1, hi - lo);
      for (let i = 0; i < n; i++) { const y = Math.max(0, Math.min(255, ((g[i] - lo) * 255) / span)); a[i * 4] = a[i * 4 + 1] = a[i * 4 + 2] = y; }
      x.putImageData(d, 0, 0);
      return c;
    };
    const angle = skew(img, W, H);
    // Claude에 보낼 사진: 긴 변 2048px JPEG (사진 방향은 브라우저가 바로잡아 그림)
    const k = Math.min(1, 2048 / long);
    const pc = document.createElement('canvas'); pc.width = Math.round(w0 * k); pc.height = Math.round(h0 * k);
    pc.getContext('2d').drawImage(img, 0, 0, pc.width, pc.height);
    const photo = await new Promise((res) => pc.toBlob((b) => res(b), 'image/jpeg', 0.86));
    pc.width = pc.height = 0;
    const straight = draw(angle);
    // 읽는 중에 새 사진을 고르거나 창을 닫아도, 읽기가 끝난 뒤에 정리한다
    let uses = 0, dead = false;
    const release = () => { if (dead && !uses) { straight.width = straight.height = 0; if (img.close) img.close(); } };
    return {
      W, H, angle, straight, photo, draw,
      use: () => { uses++; }, done: () => { uses--; release(); }, dispose: () => { dead = true; release(); },
    };
  }

  /* ---------- 글자 인식 ---------- */
  let tess = null;
  const loadTess = () => (window.Tesseract ? Promise.resolve() : tess || (tess = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = V('tesseract/tesseract.min.js'); s.async = true;
    s.onload = res;
    s.onerror = () => { tess = null; s.remove(); rej(new Error('글자 읽기 도구를 내려받지 못했어요. 인터넷 연결을 확인해 주세요')); };
    document.head.appendChild(s);
  })));
  let wk = null, wkKey = '', idle = 0, step = null;
  const drop = () => { clearTimeout(idle); const w = wk; wk = null; wkKey = ''; return w ? w.terminate().catch(() => {}) : Promise.resolve(); };
  async function cached(lang) {
    try { return !!(await caches.match(V(`tesseract/lang/${lang}.traineddata.gz`), { ignoreSearch: true })); } catch { return false; }
  }
  async function worker(src) {
    const langs = LANGS[src].ocr, key = langs.join('+');
    clearTimeout(idle);
    if (wk && wkKey === key) return wk;
    await drop();
    await loadTess();
    const fresh = !(await cached(langs[0]));
    const label = LANGS[src].label;
    const STEP = {
      'loading tesseract core': '글자 읽기 도구를 준비하는 중',
      'loading language traineddata': fresh ? `${label} 글자 데이터를 처음 한 번 받는 중 (약 ${langs.reduce((s, l) => s + (MB[l] || 2), 0).toFixed(0)}MB)` : `${label} 글자 데이터를 준비하는 중`,
      'initializing api': '글자 읽기 도구를 준비하는 중',
      'recognizing text': `${label} 글자를 읽는 중`,
    };
    wk = await Tesseract.createWorker(langs, 1, {
      workerPath: V('tesseract/worker.min.js'), corePath: V('tesseract/core'), langPath: V('tesseract/lang'),
      cacheMethod: 'none',
      logger: (m) => { const t = STEP[m.status]; if (t && step) step(t, m.status === 'recognizing text' ? m.progress : null); },
    });
    wkKey = key;
    return wk;
  }
  const CJK = '\\u3000-\\u30ff\\u3400-\\u9fff\\uf900-\\ufaff\\uff00-\\uffef';
  const reCjkGap = new RegExp(`([${CJK}])\\s(?=[${CJK}])`, 'g');
  const reNumUnit = /(\d)\s(?=[円元個杯本份位人分])/g;
  // Tesseract 는 한자·가나 사이에 빈칸을 넣는다: 붙이고, 넓은 간격(이름 ↔ 가격)은 두 칸으로
  function clean(s, cjk) {
    let t = String(s || '').replace(/[\r\n]+/g, ' ').trim();
    if (!t) return '';
    const parts = t.split(/\s{2,}/).map((p) => {
      let q = p.trim();
      if (cjk) { q = q.replace(reCjkGap, '$1').replace(reCjkGap, '$1').replace(reNumUnit, '$1'); }
      return q.replace(/\s+/g, ' ');
    }).filter(Boolean);
    return parts.join('  ');
  }
  async function pass(w, canvas, psm, cjk) {
    await w.setParameters({ tessedit_pageseg_mode: psm, preserve_interword_spaces: '1' });
    const { data } = await w.recognize(canvas, {}, { text: true, blocks: true });
    const lines = [];
    let csum = 0, cn = 0;
    for (const bl of data.blocks || []) {
      for (const pa of bl.paragraphs || []) {
        for (const ln of pa.lines || []) {
          const text = clean(ln.text, cjk);
          // 그림·무늬를 글자로 읽은 조각은 버린다: 글자·숫자가 하나뿐이거나, 짧은데 확신도가 낮은 줄
          const n = (text.match(/[\p{L}\p{N}]/gu) || []).length;
          if (!n || ln.confidence < 30) continue;
          if (n < 2 && ln.confidence < 80) continue;
          if (n < (cjk ? 3 : 4) && ln.confidence < 45) continue;   // 한자·가나는 한 글자에 뜻이 많아 기준을 낮춘다
          lines.push({ text, conf: Math.round(ln.confidence), box: ln.bbox });
          const len = text.length; csum += ln.confidence * len; cn += len;
        }
      }
    }
    return { lines, conf: cn ? csum / cn : 0 };
  }
  // 같은 높이에 있는 조각(메뉴 이름 ↔ 가격)을 한 줄로, 위에서 아래 · 왼쪽에서 오른쪽 순서로
  function rows(lines, passAngle, prep) {
    const fix = ((prep.angle - passAngle) * Math.PI) / 180, cs = Math.cos(-fix), sn = Math.sin(-fix);
    const pts = lines.map((l) => {
      const b = l.box, x = (b.x0 + b.x1) / 2 - prep.W / 2, y = (b.y0 + b.y1) / 2 - prep.H / 2;
      return { l, x: x * cs - y * sn, y: x * sn + y * cs, h: Math.max(1, b.y1 - b.y0) };
    }).sort((p, q) => p.y - q.y);
    const out = [];
    for (const p of pts) {
      const r = out[out.length - 1];
      if (r && Math.abs(p.y - r.y) < 0.55 * Math.max(p.h, r.h)) { r.items.push(p); r.y = (r.y * (r.items.length - 1) + p.y) / r.items.length; r.h = Math.max(r.h, p.h); }
      else out.push({ y: p.y, h: p.h, items: [p] });
    }
    return out.map((r) => r.items.sort((p, q) => p.x - q.x).map((p) => p.l.text).join('  '));
  }
  // 사진 → { lines:[{text,conf,box}] (사진 위 표시용), rows:[줄 글자], conf, angle, W, H }
  async function read(prep, src, onStep) {
    step = onStep;
    prep.use();
    try {
      const w = await worker(src);
      const cjk = !!LANGS[src].cjk;
      let best = { ...(await pass(w, prep.straight, '6', cjk)), angle: prep.angle };
      if (best.conf < 80) {
        // 두 번째 읽기: 원래 기울기 그대로 · 흩어진 글자 (메뉴판처럼 이름과 가격이 떨어진 경우)
        onStep && onStep(`${LANGS[src].label} 글자를 한 번 더 읽는 중`, null);
        const c = prep.angle ? prep.draw(0) : prep.straight;
        const b = await pass(w, c, '11', cjk);
        if (c !== prep.straight) c.width = c.height = 0;
        if (b.conf > best.conf + 2 || (!best.lines.length && b.lines.length)) best = { ...b, angle: 0 };
      }
      return { ...best, rows: rows(best.lines, best.angle, prep), W: prep.W, H: prep.H };
    } finally {
      prep.done();
      step = null;
      idle = setTimeout(drop, 120000);   // 잠시 뒤 정리 (연속으로 찍을 때는 다시 준비하지 않게)
    }
  }

  /* ---------- 번역 ---------- */
  const textOf = (lines) => lines.join('\n').slice(0, 4500);
  const googleUrl = (text, src, dst) => `https://translate.google.com/?${new URLSearchParams({ sl: LANGS[src].g, tl: LANGS[dst].g, text: textOf(text), op: 'translate' })}`;
  const papagoUrl = (text, src, dst) => `https://papago.naver.com/?${new URLSearchParams({ sk: LANGS[src].p, tk: LANGS[dst].p, st: textOf(text) })}`;
  const prompt = (dst) => `이 사진 속 글자를 ${LANGS[dst].label}로 번역해 줘. 원문과 번역을 줄마다 나란히 적고, 메뉴판이면 메뉴마다 어떤 음식인지와 가격을 한 줄로 설명해 줘.`;
  // 브라우저 내장 번역기: 'ready' 바로 됨 · 'download' 모델을 받아야 함(누를 때) · '' 없음
  async function aiState(src, dst) {
    if (!('Translator' in self)) return '';
    try {
      const a = await self.Translator.availability({ sourceLanguage: LANGS[src].ai, targetLanguage: LANGS[dst].ai });
      return a === 'available' ? 'ready' : a === 'downloadable' || a === 'downloading' ? 'download' : '';
    } catch { return ''; }
  }
  const ais = new Map();
  async function aiTranslate(lines, src, dst, onProgress) {
    const k = `${src}>${dst}`;
    let tr = ais.get(k);
    if (!tr) {
      tr = await self.Translator.create({
        sourceLanguage: LANGS[src].ai, targetLanguage: LANGS[dst].ai,
        monitor(m) { m.addEventListener('downloadprogress', (e) => onProgress && onProgress(e.loaded)); },
      });
      ais.set(k, tr);
    }
    const out = [];
    for (const l of lines) out.push(l.trim() ? await tr.translate(l) : '');
    return out;
  }

  return { LANGS, ORDER, defaults, remember, prepare, read, drop, googleUrl, papagoUrl, prompt, aiState, aiTranslate, clean };
})();
