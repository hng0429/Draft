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
  const MB = { jpn: 2.0, jpn_vert: 2.0, chi_sim: 1.7, chi_tra: 1.7, eng: 3.0, kor: 1.6 };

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
  // 분석용 작은 회색조 사본 (긴 변 side px)
  function small(img, W, H, side) {
    const k = Math.min(1, side / Math.max(W, H)), w = Math.max(1, Math.round(W * k)), h = Math.max(1, Math.round(H * k));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) g[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
    c.width = c.height = 0;
    return { g, w, h };
  }
  // 칠판처럼 어두운 바탕에 밝은 글자인지: 밝기 차이가 큰 칸(글자가 있는 칸)에서 글자는 소수라
  // 평균이 글자 쪽으로 끌린다 → 평균이 중앙값보다 밝으면 밝은 글자
  function lightText(S) {
    const T = 24, buf = new Float32Array(T * T);
    let inv = 0, nor = 0;
    for (let ty = 0; ty + T <= S.h; ty += T) {
      for (let tx = 0; tx + T <= S.w; tx += T) {
        let sum = 0, sq = 0, n = 0;
        for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const v = S.g[(ty + y) * S.w + tx + x]; buf[n++] = v; sum += v; sq += v * v; }
        const m = sum / n, sd = Math.sqrt(Math.max(0, sq / n - m * m));
        if (sd < 28) continue;
        buf.sort();
        const med = buf[n >> 1];
        if (m > med + sd * 0.25) inv++; else if (m < med - sd * 0.25) nor++;
      }
    }
    return inv >= 6 && inv > nor * 1.5;
  }
  // 글자가 있는 곳: 밝기 차이가 큰 칸이 모인 덩어리들의 테두리 (탁자·벽 같은 바탕을 잘라 내고 글자를 키워 읽는다)
  function textBox(S) {
    const T = 16, gw = Math.floor(S.w / T), gh = Math.floor(S.h / T);
    if (gw < 4 || gh < 4) return null;
    const on = new Uint8Array(gw * gh);
    for (let ty = 0; ty < gh; ty++) {
      for (let tx = 0; tx < gw; tx++) {
        let sum = 0, sq = 0;
        for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) { const v = S.g[(ty * T + y) * S.w + tx * T + x]; sum += v; sq += v * v; }
        const m = sum / (T * T);
        if (Math.sqrt(Math.max(0, sq / (T * T) - m * m)) >= 24) on[ty * gw + tx] = 1;
      }
    }
    // 두 칸 거리까지 이어진 칸을 한 덩어리로
    const lab = new Int32Array(gw * gh).fill(-1), comps = [];
    for (let i = 0; i < gw * gh; i++) {
      if (!on[i] || lab[i] >= 0) continue;
      const c = { n: 0, x0: gw, y0: gh, x1: 0, y1: 0 }, st = [i];
      lab[i] = comps.length;
      while (st.length) {
        const j = st.pop(), x = j % gw, y = (j / gw) | 0;
        c.n++; c.x0 = Math.min(c.x0, x); c.y0 = Math.min(c.y0, y); c.x1 = Math.max(c.x1, x); c.y1 = Math.max(c.y1, y);
        for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
          const xx = x + dx, yy = y + dy, k = yy * gw + xx;
          if (xx >= 0 && yy >= 0 && xx < gw && yy < gh && on[k] && lab[k] < 0) { lab[k] = comps.length; st.push(k); }
        }
      }
      comps.push(c);
    }
    const big = Math.max(0, ...comps.map((c) => c.n));
    if (big < 6) return null;
    const keep = comps.filter((c) => c.n >= big * 0.2);
    const x0 = Math.max(0, Math.min(...keep.map((c) => c.x0)) - 1), y0 = Math.max(0, Math.min(...keep.map((c) => c.y0)) - 1);
    const x1 = Math.min(gw, Math.max(...keep.map((c) => c.x1)) + 2), y1 = Math.min(gh, Math.max(...keep.map((c) => c.y1)) + 2);
    if ((x1 - x0) * (y1 - y0) > gw * gh * 0.8) return null;   // 거의 다 글자면 자르지 않음
    return { x: x0 * T, y: y0 * T, w: (x1 - x0) * T, h: (y1 - y0) * T };
  }
  const cropS = (S, b) => {
    const g = new Float32Array(b.w * b.h);
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) g[y * b.w + x] = S.g[Math.min(S.h - 1, b.y + y) * S.w + Math.min(S.w - 1, b.x + x)];
    return { g, w: b.w, h: b.h };
  };
  // 글자 획 투영의 분산이 가장 큰 각도 (-8°~8°): 가로쓰기는 가로줄, 세로쓰기는 세로줄 투영
  function skew(S, vert) {
    const { g, w, h } = S;
    let sum = 0;
    for (let i = 0; i < w * h; i++) sum += g[i];
    const thr = (sum / (w * h)) * 0.6, pts = [];
    for (let y = 1; y < h - 1; y++) {
      for (let xx = 1; xx < w - 1; xx++) {
        const v = g[y * w + xx];
        if (v < thr && Math.abs(g[y * w + xx + 1] - v) + Math.abs(g[(y + 1) * w + xx] - v) > 30) pts.push(xx - w / 2, y - h / 2);
      }
    }
    if (pts.length < 200) return 0;
    let best = -1, angle = 0;
    const L = Math.ceil(Math.hypot(w, h)) + 2, bins = new Float32Array(L);
    for (let a = -8; a <= 8.001; a += 0.25) {
      const r = (a * Math.PI) / 180, cs = Math.cos(r), sn = Math.sin(r);
      bins.fill(0);
      for (let i = 0; i < pts.length; i += 2) { const x = pts[i], y = pts[i + 1]; bins[Math.round((vert ? x * cs + y * sn : y * cs - x * sn) + L / 2)]++; }
      let m = 0;
      for (let i = 0; i < L; i++) m += bins[i] * bins[i];
      if (m > best + 1e-6) { best = m; angle = a; }
    }
    return Math.abs(angle) < 0.5 ? 0 : angle;
  }
  const OPT = { crop: true, up: 1.4, side: 1600, b: 90, vside: 1200, v: 82 };   // 덧읽기용 자르기·키우기 · 덧읽기 기준 신뢰도 (시험용으로 바꿀 수 있게 내보냄)
  async function prepare(blob) {
    const img = await bitmap(blob);
    const [w0, h0] = dims(img);
    const long0 = Math.max(w0, h0);
    const S = small(img, w0, h0, 800);
    const inv = lightText(S);   // 칠판·어두운 간판: 글자를 어둡게 뒤집어 읽는다
    if (inv) for (let i = 0; i < S.g.length; i++) S.g[i] = 255 - S.g[i];
    // 그림 하나(사진 전체 또는 글자가 있는 부분)를 s 배로 그려 읽기 좋게
    const view = (crop, s) => {
      const W = Math.max(1, Math.round(crop.w * s)), H = Math.max(1, Math.round(crop.h * s));
      const draw = (angle) => {
        const c = document.createElement('canvas'); c.width = W; c.height = H;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.fillStyle = inv ? '#000' : '#fff'; x.fillRect(0, 0, W, H);
        x.translate(W / 2, H / 2); x.rotate((-angle * Math.PI) / 180); x.drawImage(img, crop.x, crop.y, crop.w, crop.h, -W / 2, -H / 2, W, H); x.setTransform(1, 0, 0, 1, 0, 0);
        // 회색조(밝은 글자면 뒤집기) → 대비 늘리기 (아래위 1%를 잘라 0~255로)
        const d = x.getImageData(0, 0, W, H), a = d.data, n = W * H, hist = new Uint32Array(256), g = new Uint8Array(n);
        for (let i = 0; i < n; i++) { const v = (a[i * 4] * 0.299 + a[i * 4 + 1] * 0.587 + a[i * 4 + 2] * 0.114) | 0; g[i] = inv ? 255 - v : v; }
        for (let i = 0; i < n; i++) hist[g[i]]++;
        let lo = 0, hi = 255, acc = 0;
        for (let i = 0; i < 256; i++) { acc += hist[i]; if (acc > n * 0.01) { lo = i; break; } }
        acc = 0;
        for (let i = 255; i >= 0; i--) { acc += hist[i]; if (acc > n * 0.01) { hi = i; break; } }
        const span = Math.max(1, hi - lo);
        for (let i = 0; i < n; i++) { const y = Math.max(0, Math.min(255, ((g[i] - lo) * 255) / span)); a[i * 4] = a[i * 4 + 1] = a[i * 4 + 2] = y; }
        x.putImageData(d, 0, 0);
        return c;
      };
      // 읽은 칸(이 그림 좌표, 기울기 angle 로 그린 것) → 원래 사진에서의 비율 위치
      const place = (b, angle) => {
        const t = (angle * Math.PI) / 180, cs = Math.cos(t), sn = Math.sin(t);
        const cx = (b.x0 + b.x1) / 2 - W / 2, cy = (b.y0 + b.y1) / 2 - H / 2;
        const ox = W / 2 + cx * cs - cy * sn, oy = H / 2 + cx * sn + cy * cs;
        return { x: (crop.x + ox / s) / w0, y: (crop.y + oy / s) / h0, w: (b.x1 - b.x0) / s / w0, h: (b.y1 - b.y0) / s / h0 };
      };
      return { W, H, draw, place };
    };
    // 첫 읽기: 사진 전체 (긴 변 2000px)
    const full = view({ x: 0, y: 0, w: w0, h: h0 }, long0 > 2000 ? 2000 / long0 : long0 < 1000 ? 2 : 1);
    // 덧읽기(흩어진 글자 · 세로쓰기): 글자가 있는 곳만 잘라 조금 키운다 — 탁자·벽 무늬를 글자로 읽느라 느려지지 않게
    const tb = OPT.crop ? textBox(S) : null, kS = w0 / S.w;
    const cr = tb ? { x: tb.x * kS, y: tb.y * kS, w: Math.min(w0 - tb.x * kS, tb.w * kS), h: Math.min(h0 - tb.y * kS, tb.h * kS) } : null;
    const area = cr || { x: 0, y: 0, w: w0, h: h0 }, aLong = Math.max(area.w, area.h);
    const part = view(area, Math.min(OPT.side / aLong, cr ? OPT.up : 1));
    const vpart = view(area, Math.min(OPT.vside / aLong, cr ? OPT.up : 1));
    const Sp = tb ? cropS(S, tb) : S;
    const angle = skew(S, false), vangle = skew(Sp, true);
    // Claude에 보낼 사진: 긴 변 2048px JPEG (사진 방향은 브라우저가 바로잡아 그림)
    const k = Math.min(1, 2048 / long0);
    const pc = document.createElement('canvas'); pc.width = Math.round(w0 * k); pc.height = Math.round(h0 * k);
    pc.getContext('2d').drawImage(img, 0, 0, pc.width, pc.height);
    const photo = await new Promise((res) => pc.toBlob((b) => res(b), 'image/jpeg', 0.86));
    pc.width = pc.height = 0;
    // 밝은 글자(뒤집은 사진)는 바탕(어두운 탁자)이 밝은 잡티가 되므로 처음부터 글자 있는 곳만 읽는다
    const first = inv ? part : full;
    const straight = first.draw(angle);
    // 읽는 중에 새 사진을 고르거나 창을 닫아도, 읽기가 끝난 뒤에 정리한다
    let uses = 0, dead = false;
    const release = () => { if (dead && !uses) { straight.width = straight.height = 0; if (img.close) img.close(); } };
    return {
      angle, vangle, inv, straight, photo, first, part, vpart, size: { w: w0, h: h0 },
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
  // 언어별 작업자 (일본어 세로쓰기는 따로): 잠시 안 쓰면 정리
  const wks = new Map();
  let idle = 0, step = null;
  const drop = () => { clearTimeout(idle); const all = [...wks.values()]; wks.clear(); return Promise.all(all.map((p) => p.then((w) => w.terminate()).catch(() => {}))); };
  async function cached(lang) {
    try { return !!(await caches.match(V(`tesseract/lang/${lang}.traineddata.gz`), { ignoreSearch: true })); } catch { return false; }
  }
  function worker(langs, label) {
    const key = langs.join('+');
    clearTimeout(idle);
    if (!wks.has(key)) {
      // 다른 언어로 바꾸면 이전 작업자는 정리 (세로쓰기 작업자는 같은 일본어끼리 함께 둔다)
      for (const k of [...wks.keys()]) if (!(k.startsWith('jpn') && key.startsWith('jpn'))) { const p = wks.get(k); wks.delete(k); p.then((w) => w.terminate()).catch(() => {}); }
      const p = (async () => {
        await loadTess();
        const fresh = !(await cached(langs[0]));
        const STEP = {
          'loading tesseract core': '글자 읽기 도구를 준비하는 중',
          'loading language traineddata': fresh ? `${label} 글자 데이터를 처음 한 번 받는 중 (약 ${langs.reduce((t, l) => t + (MB[l] || 2), 0).toFixed(0)}MB)` : `${label} 글자 데이터를 준비하는 중`,
          'initializing api': '글자 읽기 도구를 준비하는 중',
          'recognizing text': `${label} 글자를 읽는 중`,
        };
        return Tesseract.createWorker(langs, 1, {
          workerPath: V('tesseract/worker.min.js'), corePath: V('tesseract/core'), langPath: V('tesseract/lang'),
          cacheMethod: 'none',
          logger: (m) => { const t = STEP[m.status]; if (t && step) step(t, m.status === 'recognizing text' ? m.progress : null); },
        });
      })();
      p.catch(() => { if (wks.get(key) === p) wks.delete(key); });
      wks.set(key, p);
    }
    return wks.get(key);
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
  function rows(lines, passAngle, prep, v) {
    const fix = ((prep.angle - passAngle) * Math.PI) / 180, cs = Math.cos(-fix), sn = Math.sin(-fix);
    const pts = lines.map((l) => {
      const b = l.box, x = (b.x0 + b.x1) / 2 - v.W / 2, y = (b.y0 + b.y1) / 2 - v.H / 2;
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
  // 세로쓰기: 오른쪽 열부터 한 열을 한 줄로
  function cols(lines, passAngle, prep, v) {
    const fix = ((prep.vangle - passAngle) * Math.PI) / 180, cs = Math.cos(-fix), sn = Math.sin(-fix);
    return lines.map((l) => { const b = l.box, x = (b.x0 + b.x1) / 2 - v.W / 2, y = (b.y0 + b.y1) / 2 - v.H / 2; return { t: l.text, x: x * cs - y * sn }; })
      .sort((p, q) => q.x - p.x).map((p) => p.t);
  }
  // 읽은 결과의 품질: 글자 수 × 확신도² (확신도가 낮은 줄은 거의 안 친다)
  const score = (r) => r.lines.reduce((t, l) => t + (l.text.match(/[\p{L}\p{N}]/gu) || []).length * (l.conf / 100) ** 2, 0);
  // 사진 → { lines:[{text,conf,box}] (사진 위 표시용), rows:[줄 글자], conf, angle, vertical, W, H }
  async function read(prep, src, onStep) {
    step = onStep;
    prep.use();
    try {
      const L = LANGS[src], cjk = !!L.cjk;
      const w = await worker(L.ocr, L.label);
      let best = { ...(await pass(w, prep.straight, '6', cjk)), angle: prep.angle, v: prep.first };
      if (best.conf < OPT.b) {
        // 두 번째 읽기: 글자 있는 곳만 · 원래 기울기 그대로 · 흩어진 글자 (이름과 가격이 떨어진 메뉴판)
        onStep && onStep(`${L.label} 글자를 한 번 더 읽는 중`, null);
        const c = prep.part.draw(0);
        const b = await pass(w, c, '11', cjk);
        c.width = c.height = 0;
        if (score(b) > score(best) * 1.05 || (!best.lines.length && b.lines.length)) best = { ...b, angle: 0, v: prep.part };
      }
      if (src === 'ja' && best.conf < OPT.v) {
        // 세로쓰기(お品書き·短冊)일 수 있다: 세로 글자 데이터로 한 번 더 읽어 나은 쪽
        onStep && onStep('세로쓰기로 한 번 더 읽는 중', null);
        const v = await worker(['jpn_vert'], '세로쓰기');
        const c = prep.vpart.draw(prep.vangle);
        const b = await pass(v, c, '5', true);
        c.width = c.height = 0;
        if (score(b) > score(best) * 1.15) best = { ...b, angle: prep.vangle, vertical: true, v: prep.vpart };
      }
      // 몇 번을 읽어도 확신 없는 두세 글자뿐이면 글자 없는 사진(하늘·벽 무늬)으로 본다
      const letters = best.lines.reduce((n, l) => n + (l.text.match(/[\p{L}\p{N}]/gu) || []).length, 0);
      if (letters < 4 && best.conf < 70) best.lines = [];
      const out = best.vertical ? cols(best.lines, best.angle, prep, best.v) : rows(best.lines, best.angle, prep, best.v);
      best.lines.forEach((l) => { l.pos = best.v.place(l.box, best.angle); });
      const { v: _v, ...res } = best;
      return { ...res, vertical: !!best.vertical, rows: out, W: prep.size.w, H: prep.size.h };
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
  const PRICE_RE = /(?:(?:NT|HK|US|S)?\$|[¥€£₩])\s?\d[\d,.]*-?|\d[\d,.]*\s?(?:円|元|圓|块|塊|원|yen|baht|RMB|THB)|[〇一二三四五六七八九十百千]{2,}\s?円/gi;
  const STOP = /^(.{0,6}メニュー|お?品書き?|おしながき|お?食事|お?飲み物|ドリンク|ソフトドリンク|アルコール|フード|お?すすめ.*|本日の.*|日替わり.*|(?:季節|期間)限定.*|一品料理|一品|定食|丼もの|麺類|ご飯もの|デザート|おつまみ|ランチ|ディナー|セット|単品|トッピング|菜[单單]|[价價]目表|餐牌|[欢歡]迎光[临臨]|[内內]用外[带帶]|[内內]用|外[带帶]|menu|drinks?|foods?|prices?|specials?|welcome.*|메뉴|차림표)$/i;
  const NOTE = /(無料|税込|税抜|税別|大盛|おかわり|免[费費]|另加|加收|服[务務][费費]|included|excluded|charge|refill|부가세|무료)/i;
  const TAX = /(?:税込み?|税抜き?|税別|内税|外税|本体価格|tax\s*(?:incl(?:uded|\.)?|excl(?:uded|\.)?)?)/gi;
  const LETTERS = /[぀-ヿ㐀-鿿豈-﫿가-힣]/g;
  const cjkLike = (s) => /[぀-ヿ㐀-鿿가-힣]/.test(s);
  const KN = '〇一二三四五六七八九';
  // 一二〇〇 → 1200 · 千二百 → 1200
  function kanjiNum(k) {
    if (/[十百千]/.test(k)) {
      let n = 0, cur = 0;
      for (const c of k) { const d = KN.indexOf(c); if (d >= 0) cur = d; else { n += (cur || 1) * { 十: 10, 百: 100, 千: 1000 }[c]; cur = 0; } }
      return n + cur;
    }
    return +[...k].map((c) => KN.indexOf(c)).join('');
  }
  // 읽은 줄 다듬기: 전각 → 반각(NFKC), 일본어 글꼴의 ¥ 를 \ 로 읽은 것,
  // 한자 숫자 가격(세로 お品書き)에 섞인 비슷한 글자: O·0 → 〇, ー·- → 一, 가타카나 ニ·ハ → 二·八
  function normRow(s) {
    return String(s).normalize('NFKC')
      .replace(/\\(?=\s?\d)/g, '¥')
      .replace(/[〇一二三四五六七八九十百千Oo0ー\-‐–—−ニハ]{2,}(?=\s?円)/g, (m) => {
        if (!/[〇一二三四五六七八九十百千ニハ]/.test(m)) return m;
        const k = m.replace(/[Oo0]/g, '〇').replace(/[ー\-‐–—−]/g, '一').replace(/ニ/g, '二').replace(/ハ/g, '八');
        return k[0] === '〇' ? m : k;   // 〇〇円 처럼 앞자리를 못 읽은 것은 가격으로 보지 않는다
      });
  }
  function priceOf(m) {
    const k = m.match(/^([〇一二三四五六七八九十百千]+)\s?円$/);
    return k ? `${kanjiNum(k[1]).toLocaleString('en-US')}円` : m.trim();
  }
  function dishName(s) {
    let t = s.replace(/[（(][^)）]*[)）]?/g, ' ')          // (6個) · 닫는 괄호를 못 읽은 (6個 도
      .replace(TAX, ' ')
      .replace(/\d+\s?(?:本|個|枚|杯|皿|人前|串|貫|个|份|只|碗|[盘盤]|粒|片|pcs?|pieces?|g|ml|oz)(?![\p{L}])/giu, ' ')   // 수량
      .replace(/[.・･…‥·_=~〜-]{2,}|ー{3,}/g, ' ')         // 점선 (이름 ······ 가격)
      .replace(/[※*★☆●○◎■□◆◇・·…:|/\\~〜_=+#"'“”‘’「」『』【】[\]<>《》〈〉!?]/g, ' ')
      .replace(/^\s*(?:[A-Za-z]?\d{1,3}[.)、]|No\.\s*\d+)\s*/i, '')
      .replace(/\s+/g, ' ').trim();
    if (!t) return '';
    if (cjkLike(t)) {
      t = t.replace(/([ァ-ヶ])[一-](?=[ァ-ヶ]|$)/g, '$1ー')                // ラ一メン → ラーメン
        .replace(/([぀-ヿ㐀-鿿])井(?=$|\s|定食|セット)/g, '$1丼');     // カツ井 → カツ丼 (丼 을 井 로 읽음)
      return (t.match(LETTERS) || []).length >= 2 && t.length <= 20 ? t : '';
    }
    // 라틴 글자: 세 글자 이상 · 모음이 있고 같은 글자만 되풀이(mmm)가 아닌 것
    return (t.match(/\p{L}/gu) || []).length >= 3 && t.length <= 40 && t.split(' ').length <= 6 && /[aeiouy]/i.test(t) && !/^(.)\1+$/i.test(t) ? t : '';
  }
  // 읽은 줄 → { menu: 가격 붙은 메뉴가 둘 이상(메뉴판), list: [{q, price}] }
  function dishes(rows) {
    const all = [];
    let last = null;   // 가격이 다음 줄에 있는 메뉴판 (이름 / 가격)
    for (const row of rows) {
      let cur = null, named = false;
      for (const seg of normRow(row).split(/\s{2,}/)) {
        const m = seg.match(PRICE_RE);
        let name = seg.replace(PRICE_RE, ' '), price = m ? priceOf(m[0]) : '';
        const tail = name.match(/(?:^|\s)(\d{2,5}(?:[.,]\d{1,2})?)\s*-?\s*$/);   // 단위 없는 가격 (880)
        if (tail) { price = price || tail[1]; name = name.slice(0, tail.index); }
        name = dishName(name);
        if (name) { cur = { q: name, price }; all.push(cur); named = true; }
        else if (price && cur && !cur.price) cur.price = price;
        else if (price && !cur && last && !last.price) { last.price = price; last = null; }
      }
      last = named ? cur : null;
    }
    const priced = all.filter((d) => d.price);
    const menu = priced.length >= 2;
    const seen = new Set();
    const list = (menu ? priced : all).filter((d) => !STOP.test(d.q) && !NOTE.test(d.q) && !seen.has(d.q) && seen.add(d.q)).slice(0, 15);
    return { menu, list };
  }
  // 위키백과 제목으로 바꿔 볼 이름: 꾸밈말(特製·濃厚 …)·정식/세트 꼬리 빼기, 히라가나 표기
  const JA_PRE = /^(?:特製|自家製|名物|当店(?:自慢の?)?|本日の|季節の|濃厚|極上?|特上|特選|厳選|上|並|大盛り?|小盛り?|お子様|限定|元祖|手作り|炭火|国産|和風)\s?/;
  const JA_SUF = /\s?(?:定食|セット|御膳|盛り?合わ?せ|単品|大盛り?|並盛り?)$/;
  const KANA = [[/らーめん|らあめん/g, 'ラーメン'], [/ちゃーはん/g, 'チャーハン'], [/ちゃーしゅー/g, 'チャーシュー'], [/ぎょうざ/g, '餃子'], [/からあげ/g, '唐揚げ']];
  function variants(q, src) {
    const out = [q];
    if (src !== 'ja') return out;
    let v = q;
    for (const [re, to] of KANA) v = v.replace(re, to);
    out.push(v);
    for (let i = 0; i < 2; i++) v = v.replace(JA_PRE, '').replace(JA_SUF, '');
    if (v.length >= 2) out.push(v);
    return [...new Set(out)];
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
      // 1) 같은 제목: 메뉴 이름 그대로 + 꾸밈말을 뺀 이름 (特製醤油らーめん → 醤油ラーメン)
      const vs = new Map(todo.map((d) => [d.q, variants(d.q, src)]));
      const r = await wapi(src, { titles: [...new Set([...vs.values()].flat())].slice(0, 50).join('|'), redirects: '1', ...(sw === 'zh' ? { converttitles: '1' } : {}), ...props });
      const res = resolver(r.query || {}), pages = new Map((r.query?.pages || []).map((p) => [p.title, p]));
      for (const d of todo) {
        for (const v of vs.get(d.q)) { const p = pages.get(res(v)); if (p && !p.missing && !p.invalid && !disambig(p)) { found.set(d.q, p); break; } }
      }
      // 2) 없으면 검색 (세 개씩): 제목이 메뉴 이름과 충분히 겹칠 때만
      const miss = todo.filter((d) => !found.has(d.q));
      for (let i = 0; i < miss.length; i += 3) {
        await Promise.all(miss.slice(i, i + 3).map(async (d) => {
          const v = vs.get(d.q), q = v[v.length - 1];
          try {
            const s2 = await wapi(src, { generator: 'search', gsrsearch: q, gsrlimit: '3', gsrnamespace: '0', ...props });
            const p = (s2.query?.pages || []).sort((x, y) => (x.index || 0) - (y.index || 0)).find((x) => !disambig(x) && (similar(q, x.title) || similar(d.q, x.title)));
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

  return { LANGS, ORDER, defaults, remember, prepare, read, drop, googleUrl, papagoUrl, prompt, aiState, aiTranslate, clean, dishes, variants, lookup, imagesUrl, similar, OPT };
})();
