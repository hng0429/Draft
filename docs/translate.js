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

  /* ---------- 메뉴 → 음식 사진 · 이름 · 설명 (위키백과) ----------
     읽은 줄에서 메뉴 이름(가격·번호·괄호 뺀 것)을 골라 원문 언어 위키백과에서 같은 제목(넘겨주기·간체/번체 포함)을 찾고,
     없으면 검색해서 이름이 충분히 겹치는 문서만 쓴다. 번역할 언어의 위키백과에서 이름(언어 간 링크)·한 줄 설명을 가져온다.
     위키백과 API 는 키 없이 브라우저에서 부를 수 있다(origin=*). 메뉴 이름만 보낸다. */
  const WIKI = { ja: 'ja', 'zh-CN': 'zh', 'zh-TW': 'zh', en: 'en', ko: 'ko' };
  const VARIANT = { 'zh-CN': 'zh-cn', 'zh-TW': 'zh-tw' };
  const PRICE_RE = /(?:(?:NT|HK|US|S)?\$|[¥￥€£₩])\s?\d[\d,.]*|\d[\d,.]*\s?(?:円|元|圓|块|塊|원|yen|baht|RMB|THB)/gi;
  const STOP = /^(メニュー|お?品書き?|おしながき|ドリンク|フード|お?すすめ|本日の.*|菜[单單]|[价價]目表|餐牌|[欢歡]迎光[临臨]|[内內]用外[带帶]|[内內]用|外[带帶]|menu|drinks?|foods?|prices?|specials?|welcome.*|메뉴|차림표)$/i;
  const NOTE = /(無料|税込|税抜|税別|大盛|おかわり|免[费費]|另加|加收|服[务務][费費]|included|excluded|charge|refill|부가세|무료)/i;
  const LETTERS = /[぀-ヿ㐀-鿿豈-﫿가-힣]/g;
  const cjkLike = (s) => /[぀-ヿ㐀-鿿가-힣]/.test(s);
  function dishName(s) {
    const t = s.replace(/[（(][^)）]*[)）]?/g, ' ')          // (6個) · 닫는 괄호를 못 읽은 (6個 도
      .replace(/\d+\s?(?:本|個|枚|杯|皿|人前|串|貫|个|份|只|碗|[盘盤]|粒|片|pcs?|pieces?|g|ml|oz)(?![\p{L}])/giu, ' ')   // 수량
      .replace(/[※＊*★☆●○◎■□◆◇・·…:：|｜/\\~〜_=+#"'“”‘’「」『』【】[\]<>《》〈〉!！?？]/g, ' ')
      .replace(/^\s*(?:[A-Za-z]?\d{1,3}[.)．、]|No\.\s*\d+)\s*/i, '')
      .replace(/\s+/g, ' ').trim();
    if (!t) return '';
    if (cjkLike(t)) return (t.match(LETTERS) || []).length >= 2 && t.length <= 20 ? t : '';
    return (t.match(/\p{L}/gu) || []).length >= 3 && t.length <= 40 && t.split(' ').length <= 6 ? t : '';
  }
  // 읽은 줄 → { menu: 가격 붙은 줄이 둘 이상(메뉴판), list: [{q, price}] }
  function dishes(rows) {
    const all = [];
    for (const row of rows) {
      let cur = null;
      for (const seg of String(row).split(/\s{2,}/)) {
        const m = seg.match(PRICE_RE);
        let name = seg.replace(PRICE_RE, ' '), price = m ? m[0].trim() : '';
        const tail = name.match(/(?:^|\s)(\d{2,5}(?:[.,]\d{1,2})?)\s*$/);   // 단위 없는 가격 (880)
        if (tail) { price = price || tail[1]; name = name.slice(0, tail.index); }
        name = dishName(name);
        if (name) { cur = { q: name, price }; all.push(cur); } else if (price && cur && !cur.price) cur.price = price;
      }
    }
    const priced = all.filter((d) => d.price);
    const menu = priced.length >= 2;
    const seen = new Set();
    const list = (menu ? priced : all).filter((d) => !STOP.test(d.q) && !NOTE.test(d.q) && !seen.has(d.q) && seen.add(d.q)).slice(0, 15);
    return { menu, list };
  }
  async function wapi(lang, params) {
    const u = `https://${WIKI[lang]}.wikipedia.org/w/api.php?${new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', ...params })}`;
    for (let i = 0; ; i++) {
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 12000);
      let r;
      try { r = await fetch(u, { signal: ctl.signal }); } finally { clearTimeout(t); }
      if (r.status === 429 && i < 3) { await new Promise((res) => setTimeout(res, 1200 * 2 ** i)); continue; }   // 잠시 바쁨: 1.2 · 2.4 · 4.8초 뒤 다시
      if (r.status === 429) throw Object.assign(new Error('위키백과가 잠시 바빠요. 조금 뒤에 다시 찾아 주세요'), { busy: true });
      if (!r.ok) throw new Error(`위키백과에서 오류가 났어요 (${r.status})`);
      return r.json();
    }
  }
  // 넘겨주기·제목 정리·간체/번체 변환을 따라 최종 제목으로
  function resolver(q) {
    const m = new Map();
    ['normalized', 'converted', 'redirects'].forEach((k) => (q[k] || []).forEach((x) => m.set(x.from, x.to)));
    return (t) => { let s = t; for (let n = 0; m.has(s) && n < 6; n++) s = m.get(s); return s; };
  }
  const disambig = (p) => !!(p.pageprops && 'disambiguation' in p.pageprops);
  // 검색 결과 제목이 메뉴 이름과 충분히 겹치는지 (엉뚱한 문서를 사진으로 보여 주지 않게)
  function similar(q, t) {
    const strip = (s) => s.toLowerCase().replace(/\s*[(（][^)）]*[)）]\s*/g, '').replace(/[\s·・\-_]/g, '');
    const a = strip(q), b = strip(t);
    if (!a || !b) return false;
    if (a.includes(b) || b.includes(a)) return b.length >= 2;
    if (cjkLike(a)) {
      const A = new Set(a), B = [...new Set(b)], sh = B.filter((c) => A.has(c)).length;
      return sh >= 2 && sh / B.length >= 0.5;
    }
    const wa = q.toLowerCase().split(/[^\p{L}]+/u).filter((w) => w.length >= 4), wb = new Set(t.toLowerCase().split(/[^\p{L}]+/u));
    const sh = wa.filter((w) => wb.has(w) || wb.has(w.replace(/e?s$/, ''))).length;
    return wa.length > 0 && sh >= 1 && sh / wa.length >= 0.5;
  }
  // 한 줄 설명: 괄호(원어·발음) 빼고 첫 문장
  function firstSentence(x) {
    const s = String(x || '').replace(/\s*[(（][^)）]*[)）]/g, '').replace(/\s+/g, ' ').trim();
    const m = s.match(/^.+?(?:[.。!?！？](?=\s|$)|다\.)/);
    const one = (m ? m[0] : s).trim();
    return one.length > 110 ? `${one.slice(0, 108)}…` : one;
  }
  const wurl = (lang, t) => `https://${WIKI[lang]}.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g, '_'))}`;
  const imagesUrl = (q) => `https://www.google.com/search?${new URLSearchParams({ q, udm: '2' })}`;
  const wcache = new Map();
  // [{q, price}] → [{q, price, hit: {title, url, name, desc, durl, thumb} | null, retry?}]
  // 위키백과가 바빠 못 찾은 메뉴는 retry 로 표시하고 기억하지 않는다 (다음에 다시 찾음)
  async function lookup(list, src, dst) {
    const sw = WIKI[src], dw = WIKI[dst], same = sw === dw;
    const key = (q) => `${src}>${dst}>${q}`;
    const todo = list.filter((d) => !wcache.has(key(d.q)));
    const now = new Map(), retry = new Set();
    if (todo.length) {
      const props = { prop: same ? 'pageimages|pageprops' : 'pageimages|pageprops|langlinks', piprop: 'thumbnail', pithumbsize: '240', pilicense: 'any', ppprop: 'disambiguation', ...(same ? {} : { lllang: dw, lllimit: 'max' }) };
      const found = new Map();
      const r = await wapi(src, { titles: todo.map((d) => d.q).join('|'), redirects: '1', ...(sw === 'zh' ? { converttitles: '1' } : {}), ...props });
      const res = resolver(r.query || {}), pages = new Map((r.query?.pages || []).map((p) => [p.title, p]));
      for (const d of todo) { const p = pages.get(res(d.q)); if (p && !p.missing && !p.invalid && !disambig(p)) found.set(d.q, p); }
      const miss = todo.filter((d) => !found.has(d.q));
      miss.slice(6).forEach((d) => retry.add(d.q));   // 한 번에 6개까지만 검색
      const look = miss.slice(0, 6);
      for (let i = 0; i < look.length; i += 2) {
        await Promise.all(look.slice(i, i + 2).map(async (d) => {
          try {
            const s2 = await wapi(src, { generator: 'search', gsrsearch: d.q, gsrlimit: '3', gsrnamespace: '0', ...props });
            const p = (s2.query?.pages || []).sort((x, y) => (x.index || 0) - (y.index || 0)).find((x) => !disambig(x) && similar(d.q, x.title));
            if (p) found.set(d.q, p);
          } catch { retry.add(d.q); }
        }));
      }
      const dstTitle = new Map();
      for (const [q, p] of found) { const t = same ? p.title : p.langlinks?.[0]?.title; if (t) dstTitle.set(q, t); }
      let dpages = new Map(), dres = (t) => t, partial = false;
      const titles = [...new Set(dstTitle.values())];
      if (titles.length) {
        try {
          const r2 = await wapi(dst, { titles: titles.join('|'), redirects: '1', prop: 'description|extracts|pageimages', exintro: '1', explaintext: '1', exsentences: '2', exlimit: 'max', piprop: 'thumbnail', pithumbsize: '240', pilicense: 'any', ...(VARIANT[dst] ? { variant: VARIANT[dst] } : {}) });
          dres = resolver(r2.query || {});
          dpages = new Map((r2.query?.pages || []).map((p) => [p.title, p]));
        } catch { partial = true; }   // 이름(언어 간 링크)·사진만 보이고, 설명은 다음에 다시
      }
      for (const d of todo) {
        const p = found.get(d.q);
        if (!p) { if (!retry.has(d.q)) wcache.set(key(d.q), null); continue; }
        const dt = dstTitle.get(d.q), dp = dt ? dpages.get(dres(dt)) : null;
        const ok = dp && !dp.missing;
        const hit = {
          title: p.title, url: wurl(src, p.title),
          name: ok ? dp.title : dt || '', desc: ok ? dp.description || firstSentence(dp.extract) : '',
          durl: ok ? wurl(dst, dp.title) : dt ? wurl(dst, dt) : '', thumb: p.thumbnail?.source || (ok && dp.thumbnail?.source) || '',
        };
        if (partial && dt) now.set(d.q, hit); else wcache.set(key(d.q), hit);
      }
    }
    return list.map((d) => {
      if (retry.has(d.q)) return { ...d, hit: null, retry: true };
      return { ...d, hit: now.get(d.q) || wcache.get(key(d.q)) || null };
    });
  }

  return { LANGS, ORDER, defaults, remember, prepare, read, drop, googleUrl, papagoUrl, prompt, aiState, aiTranslate, clean, dishes, lookup, imagesUrl, similar };
})();
