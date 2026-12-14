'use strict';
/* 여행메이트 scan: 항공권(이미지·PDF)에서 항공편 읽기 — 모두 이 기기 안에서 처리한다 (서버로 보내지 않음)
   1) 탑승권 바코드(PDF417·Aztec·QR, IATA BCBP): zxing-wasm  → 편명·노선·날짜·좌석·예약번호
   2) 글자: PDF는 pdf.js로 글자를 그대로, 사진·캡처는 Tesseract.js(한국어+영어)로 인식 → 시각·게이트 등
   두 결과를 flights.js 의 scanFlightsText · parseBCBP · mergeScans 로 합친다.
   도구는 처음 쓸 때만 내려받고(vendor/), 서비스 워커가 캐시해 두 번째부터는 오프라인에서도 된다. */
const SCAN = (() => {
  const V = (p) => new URL(`vendor/${p}`, document.baseURI).href;
  const scripts = {};
  const loadScript = (src) => scripts[src] || (scripts[src] = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.async = true;
    s.onload = res;
    s.onerror = () => { delete scripts[src]; s.remove(); rej(new Error('읽기 도구를 내려받지 못했어요. 인터넷 연결을 확인해 주세요')); };
    document.head.appendChild(s);
  }));

  /* ---------- 바코드 ---------- */
  let zxReady = null;
  function zxing() {
    return zxReady || (zxReady = loadScript(V('zxing/zxing-reader.js')).then(() => {
      ZXingWASM.prepareZXingModule({ overrides: { locateFile: (path, prefix) => (path.endsWith('.wasm') ? V(`zxing/${path}`) : prefix + path) } });
      return ZXingWASM;
    }).catch((e) => { zxReady = null; throw e; }));
  }
  async function barcodes(blob) {
    try {
      const zx = await zxing();
      const r = await zx.readBarcodes(blob, { formats: ['PDF417', 'Aztec', 'QRCode', 'DataMatrix'], tryHarder: true, maxNumberOfSymbols: 4 });
      return r.filter((x) => x.isValid && x.text).map((x) => x.text);
    } catch { return []; }   // 바코드는 덤: 못 읽어도 글자로 계속
  }

  /* ---------- 글자 인식 ---------- */
  // 큰 사진은 줄이고(속도·메모리), 작은 캡처는 키운다(인식률). 흰 바탕에 그려 투명 PNG도 읽히게
  async function ocrCanvas(blob) {
    let src, w, h, url;
    if (window.createImageBitmap) {
      try { src = await createImageBitmap(blob); w = src.width; h = src.height; } catch { src = null; }
    }
    if (!src) {
      url = URL.createObjectURL(blob);
      src = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('이미지를 열 수 없어요')); i.src = url; });
      w = src.naturalWidth; h = src.naturalHeight;
    }
    const long = Math.max(w, h);
    const s = long > 2400 ? 2400 / long : Math.max(w, h) < 1100 ? 2 : 1;
    const c = document.createElement('canvas');
    c.width = Math.round(w * s); c.height = Math.round(h * s);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(src, 0, 0, c.width, c.height);
    if (src.close) src.close();
    if (url) URL.revokeObjectURL(url);
    return c;
  }
  const STEP = { 'loading tesseract core': '글자 인식 도구를 준비하는 중', 'loading language traineddata': '한국어·영어 글자 데이터를 준비하는 중',
    'initializing api': '글자 인식 도구를 준비하는 중', 'recognizing text': '글자를 읽는 중' };
  async function ocr(blob, onStep) {
    await loadScript(V('tesseract/tesseract.min.js'));
    const worker = await Tesseract.createWorker(['kor', 'eng'], 1, {
      workerPath: V('tesseract/worker.min.js'), corePath: V('tesseract/core'), langPath: V('tesseract/lang'),
      cacheMethod: 'none',
      logger: (m) => { const t = STEP[m.status]; if (t && onStep) onStep(t, m.status === 'recognizing text' ? m.progress : null); },
    });
    try {
      const c = await ocrCanvas(blob);
      const { data } = await worker.recognize(c);
      c.width = c.height = 0;
      return data.text || '';
    } finally {
      worker.terminate().catch(() => {});   // iPhone 메모리: 쓰고 바로 정리
    }
  }

  /* ---------- 공개: 파일 → 항공편 ---------- */
  // ref: 연도 없는 날짜를 맞출 기준일(여행 시작일). 결과 { prep(티켓 보관용), flights, text, how }
  async function read(file, { ref, onStep } = {}) {
    const step = (t, p) => onStep && onStep(t, p);
    step('파일을 여는 중');
    const prep = await TK.prepare(file, (i, n) => step(`PDF를 여는 중 ${i}/${n}쪽`));
    const first = new Blob([prep.pages[0].buf], { type: prep.pages[0].type });
    step('바코드를 찾는 중');
    const codes = [];
    for (const pg of prep.pages.slice(0, 2)) codes.push(...await barcodes(new Blob([pg.buf], { type: pg.type })));
    const bar = codes.flatMap((c) => parseBCBP(c, ref));
    let text = '', how = bar.length ? 'barcode' : '';
    if (prep.kind === 'pdf') {
      step('PDF의 글자를 읽는 중');
      try { text = await TK.pdfText(prep.orig.buf); } catch { text = ''; }
      if (text.replace(/\s/g, '').length >= 30) how = how ? 'barcode+pdf' : 'pdf';
      else text = '';
    }
    let flights = text ? mergeScans(bar, scanFlightsText(text, ref)) : [];
    const gaps = (fs) => !fs.length || fs.some((f) => !f.from || !f.to || !f.date || !f.dep);
    if (!text || gaps(flights)) {
      // 사진이거나, PDF 글자만으로 모자라면(글꼴에 따라 ':' 같은 기호가 빠진다) 첫 쪽 이미지를 글자 인식
      step('글자 인식 도구를 준비하는 중');
      const seen = await ocr(first, step);
      const fromOcr = mergeScans(bar, scanFlightsText(seen, ref));
      flights = text ? fillGaps(flights, fromOcr) : fromOcr;
      text = text ? `${text}\n${seen}` : seen;
      how = !how ? 'ocr' : how === 'barcode' ? 'barcode+ocr' : how;
    }
    api.last = text;   // 문제 확인용 (화면에는 쓰지 않음)
    return { prep, flights, text, how };
  }
  // PDF 글자로 찾은 항공편의 빈칸을 사진 글자 인식 결과로 채운다 (PDF 글자가 우선)
  function fillGaps(base, extra) {
    if (!base.length) return extra;
    return base.map((f) => {
      const o = extra.find((x) => x.no === f.no);
      if (!o) return f;
      const g = { ...f };
      Object.keys(g).forEach((k) => { if (!g[k] && o[k]) g[k] = o[k]; });
      return g;
    });
  }
  // 붙여넣은 글(예약 확인 메일·문자)에서
  const fromText = (text, ref) => mergeScans([], scanFlightsText(text, ref));

  const api = { read, fromText, barcodes, ocr };
  return api;
})();
