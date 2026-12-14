'use strict';
/* 여행메이트 flights: 항공편 · 공항 · 인천공항 터미널과 주차대행 · 운항 정보(게이트) 확인
   공항 좌표·시간대: mwgg/Airports (MIT) 에서 필요한 공항만 추림. 한국어 이름은 직접 작성. */

// IATA → [한국어 이름, 위도, 경도, IANA 시간대]
const AIRPORTS = {
  ICN:['인천',37.4691,126.451,'Asia/Seoul'], GMP:['김포',37.5583,126.791,'Asia/Seoul'], PUS:['김해',35.1795,128.938,'Asia/Seoul'],
  CJU:['제주',33.5113,126.493,'Asia/Seoul'], TAE:['대구',35.8941,128.659,'Asia/Seoul'], CJJ:['청주',36.7166,127.499,'Asia/Seoul'],
  KWJ:['광주',35.1264,126.809,'Asia/Seoul'], MWX:['무안',34.9914,126.3828,'Asia/Seoul'], RSU:['여수',34.8423,127.617,'Asia/Seoul'],
  USN:['울산',35.5935,129.352,'Asia/Seoul'], YNY:['양양',38.0613,128.669,'Asia/Seoul'], KUV:['군산',35.9038,126.616,'Asia/Seoul'],
  WJU:['원주',37.4381,127.96,'Asia/Seoul'], HIN:['사천',35.0885,128.07,'Asia/Seoul'], KPO:['포항경주',35.9879,129.42,'Asia/Seoul'],
  NRT:['도쿄 나리타',35.7647,140.386,'Asia/Tokyo'], HND:['도쿄 하네다',35.5523,139.78,'Asia/Tokyo'], KIX:['오사카 간사이',34.4273,135.244,'Asia/Tokyo'],
  ITM:['오사카 이타미',34.7855,135.438,'Asia/Tokyo'], UKB:['고베',34.6328,135.224,'Asia/Tokyo'], NGO:['나고야',34.8584,136.805,'Asia/Tokyo'],
  FUK:['후쿠오카',33.5859,130.451,'Asia/Tokyo'], CTS:['삿포로',42.7752,141.692,'Asia/Tokyo'], OKA:['오키나와',26.1958,127.646,'Asia/Tokyo'],
  KMJ:['구마모토',32.8373,130.855,'Asia/Tokyo'], KOJ:['가고시마',31.8034,130.719,'Asia/Tokyo'], KMQ:['고마쓰',36.3946,136.407,'Asia/Tokyo'],
  HIJ:['히로시마',34.4361,132.919,'Asia/Tokyo'], SDJ:['센다이',38.1397,140.917,'Asia/Tokyo'], OIT:['오이타',33.4794,131.737,'Asia/Tokyo'],
  TAK:['다카마쓰',34.2142,134.016,'Asia/Tokyo'], MYJ:['마쓰야마',33.8272,132.7,'Asia/Tokyo'], FSZ:['시즈오카',34.796,138.1878,'Asia/Tokyo'],
  KKJ:['기타큐슈',33.8459,131.035,'Asia/Tokyo'], NGS:['나가사키',32.9169,129.914,'Asia/Tokyo'], AOJ:['아오모리',40.7347,140.691,'Asia/Tokyo'],
  KIJ:['니가타',37.9559,139.121,'Asia/Tokyo'], OKJ:['오카야마',34.7569,133.855,'Asia/Tokyo'], YGJ:['요나고',35.4922,133.236,'Asia/Tokyo'],
  UBJ:['야마구치 우베',33.93,131.279,'Asia/Tokyo'], HSG:['사가',33.1497,130.302,'Asia/Tokyo'], KMI:['미야자키',31.8772,131.449,'Asia/Tokyo'],
  AKJ:['아사히카와',43.6708,142.447,'Asia/Tokyo'], HKD:['하코다테',41.77,140.822,'Asia/Tokyo'], TOY:['도야마',36.6483,137.188,'Asia/Tokyo'],
  ISG:['이시가키',24.3445,124.187,'Asia/Tokyo'], SHM:['시라하마',33.6622,135.364,'Asia/Tokyo'], IBR:['이바라키',36.1811,140.415,'Asia/Tokyo'],
  PEK:['베이징 서우두',40.0801,116.585,'Asia/Shanghai'], PKX:['베이징 다싱',39.5092,116.4106,'Asia/Shanghai'], PVG:['상하이 푸둥',31.1434,121.805,'Asia/Shanghai'],
  SHA:['상하이 훙차오',31.1979,121.336,'Asia/Shanghai'], CAN:['광저우',23.3924,113.299,'Asia/Shanghai'], SZX:['선전',22.6393,113.811,'Asia/Shanghai'],
  TAO:['칭다오',36.3619,120.0883,'Asia/Shanghai'], SHE:['선양',41.6398,123.483,'Asia/Shanghai'], DLC:['다롄',38.9657,121.539,'Asia/Shanghai'],
  YNJ:['옌지',42.8828,129.451,'Asia/Shanghai'], HRB:['하얼빈',45.6234,126.25,'Asia/Shanghai'], CGQ:['창춘',43.9962,125.685,'Asia/Shanghai'],
  TFU:['청두 톈푸',30.319,104.445,'Asia/Shanghai'], CTU:['청두 솽류',30.5785,103.947,'Asia/Shanghai'], XIY:['시안',34.4471,108.752,'Asia/Shanghai'],
  CKG:['충칭',29.7192,106.642,'Asia/Shanghai'], HGH:['항저우',30.2295,120.434,'Asia/Shanghai'], NKG:['난징',31.742,118.862,'Asia/Shanghai'],
  TSN:['톈진',39.1244,117.346,'Asia/Shanghai'], WEH:['웨이하이',37.1871,122.229,'Asia/Shanghai'], YNT:['옌타이',37.4017,121.372,'Asia/Shanghai'],
  TNA:['지난',36.8572,117.216,'Asia/Shanghai'], SYX:['싼야',18.3029,109.412,'Asia/Shanghai'], HAK:['하이커우',19.9349,110.459,'Asia/Shanghai'],
  KMG:['쿤밍',24.9924,102.744,'Asia/Shanghai'], XMN:['샤먼',24.544,118.128,'Asia/Shanghai'], CSX:['창사',28.1892,113.22,'Asia/Shanghai'],
  WUH:['우한',30.7838,114.208,'Asia/Shanghai'], ZUH:['주하이',22.0064,113.376,'Asia/Shanghai'], DYG:['장자제',29.1028,110.443,'Asia/Shanghai'],
  KWL:['구이린',25.2181,110.039,'Asia/Shanghai'], HKG:['홍콩',22.3089,113.915,'Asia/Hong_Kong'], MFM:['마카오',22.1496,113.592,'Asia/Macau'],
  TPE:['타이베이 타오위안',25.0777,121.233,'Asia/Taipei'], TSA:['타이베이 쑹산',25.0694,121.552,'Asia/Taipei'], KHH:['가오슝',22.5771,120.35,'Asia/Taipei'],
  RMQ:['타이중',24.2647,120.621,'Asia/Taipei'], BKK:['방콕 수완나품',13.6811,100.747,'Asia/Bangkok'], DMK:['방콕 돈므앙',13.9126,100.607,'Asia/Bangkok'],
  HKT:['푸껫',8.1132,98.3169,'Asia/Bangkok'], CNX:['치앙마이',18.7668,98.9626,'Asia/Bangkok'], USM:['코사무이',9.5478,100.062,'Asia/Bangkok'],
  SGN:['호찌민',10.8188,106.652,'Asia/Ho_Chi_Minh'], HAN:['하노이',21.2212,105.807,'Asia/Bangkok'], DAD:['다낭',16.0439,108.199,'Asia/Ho_Chi_Minh'],
  CXR:['나트랑 깜라인',11.9982,109.219,'Asia/Ho_Chi_Minh'], PQC:['푸꾸옥',10.1678,103.9955,'Asia/Ho_Chi_Minh'], HPH:['하이퐁',20.8194,106.725,'Asia/Bangkok'],
  DLI:['달랏',11.75,108.367,'Asia/Ho_Chi_Minh'], MNL:['마닐라',14.5086,121.02,'Asia/Manila'], CEB:['세부',10.3075,123.979,'Asia/Manila'],
  CRK:['클라크',15.186,120.56,'Asia/Manila'], MPH:['보라카이 카티클란',11.9245,121.954,'Asia/Manila'], TAG:['보홀 팡라오',9.5719,123.7695,'Asia/Manila'],
  SIN:['싱가포르',1.3502,103.994,'Asia/Singapore'], KUL:['쿠알라룸푸르',2.7456,101.71,'Asia/Kuala_Lumpur'], BKI:['코타키나발루',5.9372,116.051,'Asia/Kuching'],
  PEN:['페낭',5.2971,100.277,'Asia/Kuala_Lumpur'], CGK:['자카르타',-6.1256,106.656,'Asia/Jakarta'], DPS:['발리 덴파사르',-8.7482,115.167,'Asia/Makassar'],
  BTH:['바탐',1.121,104.119,'Asia/Jakarta'], PNH:['프놈펜',11.5466,104.844,'Asia/Phnom_Penh'], KTI:['프놈펜 테초',11.3629,104.9166,'Asia/Phnom_Penh'],
  SAI:['시엠립 앙코르',13.3753,104.2208,'Asia/Phnom_Penh'], VTE:['비엔티안',17.9883,102.563,'Asia/Vientiane'], RGN:['양곤',16.9073,96.1332,'Asia/Yangon'],
  ULN:['울란바토르',47.8431,106.767,'Asia/Ulaanbaatar'], TAS:['타슈켄트',41.2579,69.2812,'Asia/Tashkent'], ALA:['알마티',43.3521,77.0405,'Asia/Almaty'],
  NQZ:['아스타나',51.0222,71.4669,'Asia/Almaty'], DEL:['델리',28.5665,77.1031,'Asia/Kolkata'], BOM:['뭄바이',19.0887,72.8679,'Asia/Kolkata'],
  KTM:['카트만두',27.6966,85.3591,'Asia/Kathmandu'], CMB:['콜롬보',7.1808,79.8841,'Asia/Colombo'], MLE:['몰디브 말레',4.1918,73.5291,'Indian/Maldives'],
  DXB:['두바이',25.2528,55.3644,'Asia/Dubai'], AUH:['아부다비',24.433,54.6511,'Asia/Dubai'], DOH:['도하',25.2606,51.6138,'Asia/Qatar'],
  IST:['이스탄불',41.2622,28.7278,'Europe/Istanbul'], LHR:['런던 히스로',51.4706,-0.4619,'Europe/London'], LGW:['런던 개트윅',51.1481,-0.1903,'Europe/London'],
  CDG:['파리 샤를드골',49.0128,2.55,'Europe/Paris'], ORY:['파리 오를리',48.7253,2.3594,'Europe/Paris'], NCE:['니스',43.6584,7.2159,'Europe/Paris'],
  FRA:['프랑크푸르트',50.0264,8.5431,'Europe/Berlin'], MUC:['뮌헨',48.3538,11.7861,'Europe/Berlin'], BER:['베를린',52.3667,13.5033,'Europe/Berlin'],
  AMS:['암스테르담',52.3086,4.7639,'Europe/Amsterdam'], BRU:['브뤼셀',50.9014,4.4844,'Europe/Brussels'], FCO:['로마',41.8045,12.2508,'Europe/Rome'],
  MXP:['밀라노',45.6306,8.7281,'Europe/Rome'], VCE:['베네치아',45.5053,12.3519,'Europe/Rome'], BCN:['바르셀로나',41.2971,2.0785,'Europe/Madrid'],
  MAD:['마드리드',40.4936,-3.5668,'Europe/Madrid'], LIS:['리스본',38.7813,-9.1359,'Europe/Lisbon'], ZRH:['취리히',47.4647,8.5492,'Europe/Zurich'],
  GVA:['제네바',46.2381,6.109,'Europe/Paris'], VIE:['빈',48.1103,16.5697,'Europe/Vienna'], PRG:['프라하',50.1008,14.26,'Europe/Prague'],
  BUD:['부다페스트',47.4369,19.2556,'Europe/Budapest'], WAW:['바르샤바',52.1657,20.9671,'Europe/Warsaw'], HEL:['헬싱키',60.3172,24.9633,'Europe/Helsinki'],
  CPH:['코펜하겐',55.6179,12.656,'Europe/Copenhagen'], ARN:['스톡홀름',59.6519,17.9186,'Europe/Stockholm'], OSL:['오슬로',60.1939,11.1004,'Europe/Oslo'],
  ATH:['아테네',37.9364,23.9445,'Europe/Athens'], ZAG:['자그레브',45.7429,16.0688,'Europe/Zagreb'], DBV:['두브로브니크',42.5614,18.2682,'Europe/Zagreb'],
  DUB:['더블린',53.4213,-6.2701,'Europe/Dublin'], KEF:['레이캬비크',63.985,-22.6056,'Atlantic/Reykjavik'], LAX:['로스앤젤레스',33.9425,-118.408,'America/Los_Angeles'],
  SFO:['샌프란시스코',37.619,-122.375,'America/Los_Angeles'], SEA:['시애틀',47.449,-122.309,'America/Los_Angeles'], LAS:['라스베이거스',36.0801,-115.152,'America/Los_Angeles'],
  JFK:['뉴욕 JFK',40.6398,-73.7789,'America/New_York'], EWR:['뉴욕 뉴어크',40.6925,-74.1687,'America/New_York'], ORD:['시카고',41.9786,-87.9048,'America/Chicago'],
  IAD:['워싱턴 덜레스',38.9445,-77.4558,'America/New_York'], ATL:['애틀랜타',33.6367,-84.4281,'America/New_York'], DFW:['댈러스',32.8968,-97.038,'America/Chicago'],
  IAH:['휴스턴',29.9844,-95.3414,'America/Chicago'], BOS:['보스턴',42.3643,-71.0052,'America/New_York'], MSP:['미니애폴리스',44.882,-93.2218,'America/Chicago'],
  DTW:['디트로이트',42.2124,-83.3534,'America/Detroit'], SLC:['솔트레이크시티',40.7884,-111.978,'America/Denver'], HNL:['호놀룰루',21.3187,-157.922,'Pacific/Honolulu'],
  ANC:['앵커리지',61.1744,-149.996,'America/Anchorage'], GUM:['괌',13.4834,144.796,'Pacific/Guam'], SPN:['사이판',15.119,145.729,'Pacific/Saipan'],
  YVR:['밴쿠버',49.1939,-123.184,'America/Vancouver'], YYZ:['토론토',43.6772,-79.6306,'America/Toronto'], MEX:['멕시코시티',19.4363,-99.0721,'America/Mexico_City'],
  CUN:['칸쿤',21.0365,-86.8771,'America/Cancun'], SYD:['시드니',-33.9461,151.177,'Australia/Sydney'], MEL:['멜버른',-37.6733,144.843,'Australia/Melbourne'],
  BNE:['브리즈번',-27.3842,153.117,'Australia/Brisbane'], AKL:['오클랜드',-37.0081,174.792,'Pacific/Auckland'], ROR:['팔라우',7.3677,134.544,'Pacific/Palau'],
  NAN:['피지 난디',-17.7554,177.443,'Pacific/Fiji'], VVO:['블라디보스토크',43.399,132.148,'Asia/Vladivostok'],
};

const AIRLINES = {
  KE: '대한항공', OZ: '아시아나항공', LJ: '진에어', BX: '에어부산', RS: '에어서울', '7C': '제주항공', TW: '트리니티항공(옛 티웨이)',
  ZE: '이스타항공', YP: '에어프레미아', RF: '에어로케이',
  JL: '일본항공', NH: '전일본공수(ANA)', MM: '피치항공', ZG: 'ZIPAIR', GK: '젯스타 재팬', BC: '스카이마크',
  CA: '중국국제항공', MU: '중국동방항공', CZ: '중국남방항공', FM: '상하이항공', SC: '산둥항공', HO: '길상항공', MF: '샤먼항공',
  ZH: '선전항공', '3U': '쓰촨항공', CX: '캐세이퍼시픽', UO: '홍콩익스프레스', HX: '홍콩항공', NX: '마카오항공',
  BR: '에바항공', CI: '중화항공', JX: '스타럭스항공', IT: '타이거에어 타이완',
  SQ: '싱가포르항공', TR: '스쿠트', TG: '타이항공', VN: '베트남항공', VJ: '비엣젯항공', QH: '뱀부항공',
  PR: '필리핀항공', '5J': '세부퍼시픽', Z2: '필리핀 에어아시아', MH: '말레이시아항공', D7: '에어아시아X', AK: '에어아시아',
  GA: '가루다인도네시아', OM: '몽골항공', HY: '우즈베키스탄항공', KC: '에어아스타나', AI: '에어인디아', UL: '스리랑카항공',
  EK: '에미레이트항공', EY: '에티하드항공', QR: '카타르항공', TK: '터키항공',
  AF: '에어프랑스', KL: 'KLM 네덜란드항공', LH: '루프트한자', BA: '영국항공', VS: '버진애틀랜틱', AY: '핀에어',
  LO: '폴란드항공', SK: '스칸디나비아항공', AZ: 'ITA 항공', LX: '스위스항공', OS: '오스트리아항공',
  DL: '델타항공', UA: '유나이티드항공', AA: '아메리칸항공', AC: '에어캐나다', HA: '하와이안항공', AM: '아에로멕시코',
  QF: '콴타스항공', NZ: '에어뉴질랜드', JQ: '젯스타',
};

/* 인천공항 제2여객터미널 이용 항공사 (2026년 기준: 아시아나 2026-01-14 이전, 버진애틀랜틱 2026-03 취항).
   나머지 항공사는 제1여객터미널. 공동운항편은 실제 운항 항공사의 터미널을 따른다. */
const ICN_T2 = new Set(['KE', 'OZ', 'LJ', 'BX', 'RS', 'DL', 'AF', 'KL', 'GA', 'MF', 'CI', 'AM', 'SK', 'VS']);
const ICN_TERM = {
  T1: { name: '인천국제공항 제1여객터미널', lat: 37.4486, lon: 126.4512 },
  T2: { name: '인천국제공항 제2여객터미널', lat: 37.4685, lon: 126.4332 },
};
/* 인천공항 공식 주차대행 (예약 필수 · 현장 접수 불가 · 차량을 맡긴 터미널에서만 찾을 수 있음) */
const VALET = {
  T1: { where: '제1여객터미널 단기주차장 지하 1층', url: 'https://www.airport.kr/ap_ko/960/subview.do' },
  T2: { where: '제2여객터미널 단기주차장 지하 1층 서편', url: 'https://www.airport.kr/ap_ko/961/subview.do' },
};
const ICN_DEPARTURES = 'https://www.airport.kr/ap_ko/866/subview.do';

/* ---------- 편명 · 공항 ---------- */
// 'ke 0703', 'KE703' → { code:'KE', no:'KE703' }
function parseFlightNo(s) {
  const m = String(s || '').toUpperCase().replace(/[\s-]+/g, '').match(/^([A-Z][A-Z0-9]|[0-9][A-Z])0*(\d{1,4})([A-Z]?)$/);
  return m ? { code: m[1], no: m[1] + m[2] + m[3] } : null;
}
const airlineOf = (no) => { const p = parseFlightNo(no); return p ? AIRLINES[p.code] || '' : ''; };
function airport(code) {
  const a = AIRPORTS[String(code || '').toUpperCase()];
  return a ? { code: String(code).toUpperCase(), name: a[0], lat: a[1], lon: a[2], tz: a[3] } : null;
}
const apName = (code) => airport(code)?.name || code || '?';
const isCode = (s) => /^[A-Z]{3}$/.test(s);

// 인천공항 터미널: 직접 지정한 값이 없으면 운항 항공사로 판단
function icnAutoTerm(no) { const p = parseFlightNo(no); return p && ICN_T2.has(p.code) ? 'T2' : 'T1'; }
function depTerm(f) { return f.from === 'ICN' ? (f.term === 'T1' || f.term === 'T2' ? f.term : icnAutoTerm(f.no)) : (f.term || ''); }
function arrTerm(f) { return f.to === 'ICN' ? (f.arrTerm === 'T1' || f.arrTerm === 'T2' ? f.arrTerm : icnAutoTerm(f.no)) : (f.arrTerm || ''); }

// 일정 장소 = 출발 공항(인천은 터미널 건물) — 길찾기·주변 추천·지도가 그대로 동작한다
function flightPlace(f) {
  if (f.from === 'ICN') { const t = ICN_TERM[depTerm(f)]; return { name: t.name, address: '인천광역시 중구 공항로 272', lat: t.lat, lon: t.lon }; }
  const a = airport(f.from);
  return a ? { name: `${a.name}공항`, address: '', lat: a.lat, lon: a.lon } : null;
}
function arrivalPoint(f) {
  if (f.to === 'ICN') return ICN_TERM[arrTerm(f)];
  const a = airport(f.to);
  return a ? { lat: a.lat, lon: a.lon } : null;
}
const flightTitle = (f) => `${f.no} ${apName(f.from)} → ${apName(f.to)}`;

/* ---------- 시간대 · 비행 시간 ---------- */
function tzOffsetMin(ms, tz) {
  const p = {};
  new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(new Date(ms)).forEach((x) => { p[x.type] = x.value; });
  return (Date.UTC(+p.year, p.month - 1, +p.day, +p.hour % 24, +p.minute) - Math.floor(ms / 60000) * 60000) / 60000;
}
// 현지 날짜·시각 → UTC ms
function zonedUtc(date, time, tz) {
  const [y, m, d] = date.split('-').map(Number), [h, mi] = time.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, h, mi);
  let ms = guess - tzOffsetMin(guess, tz) * 60000;
  const off2 = tzOffsetMin(ms, tz);
  ms = guess - off2 * 60000;
  return ms;
}
// 비행 시간(분). 두 공항의 시간대를 알고 시각이 모두 있을 때만
function flightMinutes(it) {
  const f = it.flight, a = airport(f.from), b = airport(f.to);
  if (!a || !b || !it.time || !f.arr) return null;
  try {
    const m = Math.round((zonedUtc(f.arrDate || it.date, f.arr, b.tz) - zonedUtc(it.date, it.time, a.tz)) / 60000);
    return m > 0 && m < 30 * 60 ? m : null;
  } catch { return null; }
}
const fmtDur = (m) => (m >= 60 ? `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}` : `${m}분`);
// 도착일이 출발일보다 뒤면 +1, +2
function dayShift(it) {
  const f = it.flight;
  if (!f.arrDate || f.arrDate === it.date) return 0;
  return Math.round((parseDate(f.arrDate) - parseDate(it.date)) / 86400000);
}

/* ---------- 정규화 (편집·가져오기·Claude 답변 공용) ---------- */
const hhmm = (s) => { const t = String(s || '').trim().replace(/^(\d):/, '0$1:'); return /^([01]\d|2[0-3]):[0-5]\d$/.test(t) ? t : ''; };
const shortStr = (s, n) => String(s ?? '').trim().slice(0, n);
function normFlight(x) {
  if (!x || typeof x !== 'object') return null;
  const p = parseFlightNo(x.no || x.flight || x.number);
  if (!p) return null;
  const code = (v) => { const s = String(v || '').trim().toUpperCase(); return isCode(s) ? s : ''; };
  // 'T2', '2', 'Terminal 2', '제2여객터미널' → 'T2' / 그 밖의 표기는 짧게 그대로
  const term = (v) => {
    const s = String(v ?? '').trim().toUpperCase();
    const m = s.match(/^(?:T|TERMINAL|터미널|제)\s*(\d)|^(\d)\s*(?:여객)?(?:터미널)?$/);
    return m ? `T${m[1] || m[2]}` : s.slice(0, 6);
  };
  return {
    no: p.no, from: code(x.from), to: code(x.to),
    arr: hhmm(x.arr), arrDate: isDate(x.arrDate) ? x.arrDate : '',
    term: term(x.term ?? x.terminal), arrTerm: term(x.arrTerm),
    gate: shortStr(x.gate, 8).toUpperCase(), gateAt: Number(x.gateAt) || 0,
    status: shortStr(x.status, 30), seat: shortStr(x.seat, 8).toUpperCase(), pnr: shortStr(x.pnr, 12).toUpperCase(),
  };
}

/* ---------- 운항 정보(게이트) 확인 ---------- */
function flightLinks(it) {
  const f = it.flight;
  const q = encodeURIComponent(`${f.no} 항공편`);
  const out = [];
  if (f.from === 'ICN') out.push({ label: '인천공항 출발 현황', url: ICN_DEPARTURES });
  out.push({ label: 'Google 항공편 정보', url: `https://www.google.com/search?q=${q}` });
  out.push({ label: '네이버 항공편 정보', url: `https://search.naver.com/search.naver?query=${q}` });
  out.push({ label: 'FlightAware', url: `https://www.flightaware.com/live/flight/${encodeURIComponent(f.no)}` });
  return out;
}
function flightPrompt(it) {
  const f = it.flight;
  const sample = { tripmate_flight: 1, no: f.no, date: it.date, from: f.from || 'IATA', to: f.to || 'IATA', dep: 'HH:MM', arr: 'HH:MM', arrDate: 'YYYY-MM-DD', term: '', arrTerm: '', gate: '', status: '' };
  return [
    `${f.no} 항공편(${it.date} 출발${f.from && f.to ? `, ${f.from} → ${f.to}` : ''})의 최신 운항 정보를 웹에서 찾아줘.`,
    f.from === 'ICN' ? '인천국제공항 공식 출발 현황(airport.kr)을 먼저 확인해 줘.' : '',
    '출발·도착 예정 시각(각 공항의 현지 시각), 출발·도착 터미널, 탑승 게이트, 운항 상태(정상·지연·결항)를 알려 줘. 공동운항편이면 실제 운항 항공사와 편명도 알려 줘.',
    '',
    `마지막에 '여행메이트' 앱에 붙여넣을 수 있게 아래 형식의 JSON 코드 블록 하나로 정리해 줘. 확인하지 못한 값은 추측하지 말고 빈 문자열("")로 둬.`,
    '',
    '```json',
    JSON.stringify(sample),
    '```',
  ].filter((l, i, a) => l || a[i - 1]).join('\n');
}
// Claude 답변에서 {"tripmate_flight":1,…} 찾기. 없으면 null
function parseFlightUpdate(text) {
  const s = String(text || '');
  if (!/tripmate_flight/.test(s)) return null;
  const blocks = [];
  const fence = /```(?:json)?\s*([\s\S]*?)```/g;
  let m;
  while ((m = fence.exec(s))) blocks.push(m[1]);
  const a = s.indexOf('{', s.indexOf('tripmate_flight') - 40), b = s.indexOf('}', s.indexOf('tripmate_flight'));
  if (a >= 0 && b > a) blocks.push(s.slice(a, b + 1));
  for (const c of blocks.reverse()) {
    try {
      const o = JSON.parse(c.trim());
      if (!o || !o.tripmate_flight) continue;
      const f = normFlight(o);
      if (!f) continue;
      return { ...f, date: isDate(o.date) ? o.date : '', dep: hhmm(o.dep || o.time) };
    } catch { /* next */ }
  }
  return null;
}
// 편명+날짜가 같은 일정을 모든 여행에서 찾는다 (날짜가 없으면 가장 가까운 예정 편)
function findFlightItem(no, date) {
  const all = [];
  state.trips.forEach((t) => t.items.forEach((x) => { if (x.flight && x.flight.no === no) all.push({ t, x }); }));
  if (date) return all.find((o) => o.x.date === date) || null;
  const today = isoDate(new Date());
  return all.filter((o) => o.x.date >= today).sort((a, b) => sortItems(a.x, b.x))[0] || all[0] || null;
}

// 앞으로의 항공편 (오늘 포함) — 출발 카드용
function upcomingFlights(t, days = 1) {
  const today = isoDate(new Date()), last = addDays(today, days);
  return t.items.filter((x) => x.flight && x.date >= today && x.date <= last).sort(sortItems);
}
// 같은 여행 안에서 이 출국편 다음에 인천으로 돌아오는 편
function returnToICN(t, it) {
  return t.items.filter((x) => x.flight && x.flight.to === 'ICN' && x !== it && sortItems(it, x) < 0).sort(sortItems)[0] || null;
}

/* ---------- 항공권 읽기: 탑승권 바코드(BCBP) · 글자(사진 OCR · PDF · 붙여넣은 메일)에서 항공편 찾기 ----------
   결과: [{ no, from, to, date, dep, arr, arrDate, seat, pnr, gate, term, src }] — 모르는 값은 빈 문자열 */
const MONTHS = { JAN: 1, FEB: 2, MAR: 3, APR: 4, MAY: 5, JUN: 6, JUL: 7, AUG: 8, SEP: 9, OCT: 10, NOV: 11, DEC: 12 };
const ymd = (y, m, d) => { const dt = new Date(y, m - 1, d); return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d ? isoDate(dt) : ''; };
// 연도가 없는 날짜(14DEC, 12월 14일, 바코드의 '1년 중 며칠째')는 기준일(여행 시작일)에 가장 가까운 해로
function nearDate(make, ref) {
  const r = parseDate(isDate(ref) ? ref : isoDate(new Date()));
  let best = '', bd = Infinity;
  for (const y of [r.getFullYear() - 1, r.getFullYear(), r.getFullYear() + 1]) {
    const s = make(y);
    if (!s) continue;
    const diff = Math.abs(parseDate(s) - r);
    if (diff < bd) { bd = diff; best = s; }
  }
  return best;
}
const julianDate = (n, ref) => nearDate((y) => { const d = new Date(y, 0, n); return d.getFullYear() === y ? isoDate(d) : ''; }, ref);

// IATA 탑승권 바코드(BCBP, Resolution 792). 예: 'M1HONG/GILDONG       EABC123 ICNNRTKE 0703 348Y034A0012 100'
// 이름 · 예약번호 · 출발 · 도착 · 항공사 · 편명 · 날짜(1년 중 며칠째) · 좌석이 들어 있다 (시각은 없다)
function parseBCBP(raw, ref) {
  const s = String(raw || '');
  const m = s.match(/^M([1-4])/);
  if (!m || s.length < 58) return [];
  const out = [];
  let pos = 23;
  for (let i = 0; i < +m[1] && pos + 35 <= s.length; i++) {
    const L = s.slice(pos, pos + 35);
    pos += 35;
    const vl = parseInt(s.slice(pos, pos + 2), 16);
    pos += 2 + (vl > 0 ? vl : 0);
    const from = L.slice(7, 10), to = L.slice(10, 13);
    const p = parseFlightNo(L.slice(13, 16).trim() + L.slice(16, 21).trim());
    if (!p || !isCode(from) || !isCode(to)) continue;
    const jd = +L.slice(21, 24);
    out.push({ no: p.no, from, to, date: jd >= 1 && jd <= 366 ? julianDate(jd, ref) : '', dep: '', arr: '', arrDate: '',
      seat: L.slice(25, 29).trim().replace(/^0+(?=\d)/, ''), pnr: L.slice(0, 7).trim(), gate: '', term: '', src: 'barcode' });
  }
  return out;
}

// 흔한 영어 단어와 같은 공항 코드: 괄호·화살표 옆처럼 공항 코드다운 자리에 있을 때만 인정
const AP_WORDS = new Set(['BUD', 'CAN', 'DAD', 'DEL', 'GUM', 'HAN', 'MAD', 'PEN', 'SEA', 'SHE', 'SIN', 'TOY', 'ZAG']);
// 한국어 공항 이름 → 코드 (여러 공항에 겹치는 말(도쿄·오사카)은 빼고, '제주항공'처럼 항공사 이름 안의 말도 빼고)
let apKoCache = null;
function apKoNames() {
  if (apKoCache) return apKoCache;
  const cnt = {}, map = [];
  Object.entries(AIRPORTS).forEach(([, [n]]) => n.split(' ').forEach((w) => { cnt[w] = (cnt[w] || 0) + 1; }));
  Object.entries(AIRPORTS).forEach(([code, [n]]) => {
    const words = n.split(' ');
    if (words.length > 1) map.push([n.replace(/ /g, ''), code]);
    words.forEach((w) => { if (w.length >= 2 && cnt[w] === 1) map.push([w, code]); });
  });
  apKoCache = map.sort((a, b) => b[0].length - a[0].length);
  return apKoCache;
}

const KW = {
  skipDate: /(발행|발권|예약\s*일|구매|결제|생년|만료|유효|ISSUE|BOOKING\s*DATE|BOOKED|PAYMENT|BIRTH|EXPIR|VALID|PRINT)[^\n]{0,14}$/,
  board: /(탑승\s*(시작|시간|시각|마감)?|BOARDING|BOARD|GATE\s*CLOS\w*|마감|체크인|CHECK-?IN)\s*[:：]?\s*$/,
  dep: /(출발|DEPARTURE|DEPARTS?|DEP|STD|ETD|TAKE-?OFF)\s*(시간|시각|TIME)?\s*[:：]?\s*$/,
  arr: /(도착|ARRIVAL|ARRIVES?|ARR|STA|ETA|LANDING)\s*(시간|시각|TIME)?\s*[:：]?\s*$/,
  dur: /(비행\s*시간|소요|DURATION|FLYING\s*TIME|TRAVEL\s*TIME|FLIGHT\s*TIME)\s*[:：]?\s*$/,
};
// 탑승권처럼 '이름표 줄' 아래에 값만 나란히 있는 칸: 'GATE  TERMINAL' / '23  2' → 'GATE 23', 'TERMINAL 2' 줄을 덧붙인다
const CELL_LABEL = /^(BOARDING(\s?TIME)?|DEPARTS?|DEPARTURE(\s?TIME)?|ARRIVES?|ARRIVAL(\s?TIME)?|GATE|TERMINAL|SEAT|ZONE|GROUP|FLIGHT|DATE|CLASS|SEQ|편명|날짜|좌석|게이트|탑승구|터미널|출발(\s?시간)?|도착(\s?시간)?|탑승(\s?시간)?|클래스|그룹)$/;
function columnPairs(text) {
  const ls = text.split('\n');
  const out = [];
  ls.forEach((l, i) => {
    out.push(l);
    if (!i) return;
    // 칸 사이는 보통 두 칸 이상 띄어져 있다 (글자 인식). 붙여넣은 글처럼 한 칸이면 낱말 단위로
    for (const sep of [/\s{2,}/, /\s+/]) {
      const head = ls[i - 1].trim().split(sep), vals = l.trim().split(sep);
      if (head.length < 2 || head.length !== vals.length || !head.every((h) => CELL_LABEL.test(h)) || vals.some((v) => CELL_LABEL.test(v))) continue;
      head.forEach((h, k) => out.push(`${h} ${vals[k]}`));
      return;
    }
  });
  return out.join('\n');
}

function scanFlightsText(raw, ref) {
  const text = columnPairs(String(raw || '').normalize('NFKC').replace(/[\uE000-\uF8FF]/g, ' ').replace(/[\u00AD\u200B-\u200D\u2060\uFEFF]/g, '').toUpperCase().replace(/[\t ]/g, ' '))
    .replace(/[‐-―−]/g, '-').replace(/[→⇒➔➝►▶➜]|-{1,2}>/g, ' → ').replace(/ +/g, ' ');
  const lines = [];
  let off = 0;
  text.split('\n').forEach((l) => { lines.push({ s: off, e: off + l.length, l }); off += l.length + 1; });
  const lineOf = (p) => { let lo = 0, hi = lines.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (lines[mid].s <= p) lo = mid; else hi = mid - 1; } return lo; };
  const before = (p, n = 16) => text.slice(Math.max(lines[lineOf(p)].s, p - n), p);
  const each = (re, fn) => { re.lastIndex = 0; let m; while ((m = re.exec(text))) fn(m); };

  // 편명: 아는 항공사 코드 + 숫자 (사진 글자 인식이 0을 O로 읽는 경우도 고친다)
  const nos = [];
  each(/(?<![A-Z0-9])([A-Z]{2}|[A-Z]\d|\d[A-Z])\s?-?\s?([0-9OQDIL]{2,4})(?![A-Z0-9]|\s?[:.]\s?\d)/g, (m) => {
    if ((m[2].match(/\d/g) || []).length < 2) return;
    let code = m[1];
    const known = AIRLINES[code] || /(편명|FLIGHT|FLT|항공편|운항편)\s*(NO\.?)?\s*[:：]?\s*$/.test(before(m.index, 18));
    if (!known) {
      // 글자 인식이 'OZ'를 '0Z'로 읽는 경우: 숫자를 닮은 글자로 바꿔 아는 항공사면, 같은 줄에 날짜·시각·공항이 있을 때만 인정
      const alt = code.replace(/0/g, 'O').replace(/1/g, 'I').replace(/5/g, 'S').replace(/8/g, 'B');
      const ln = lines[lineOf(m.index)].l;
      if (!AIRLINES[alt] || !/\d{1,2}\s?:\s?\d{2}|20\d{2}\s*[.\-/년]|\d{1,2}\s?(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)|\([A-Z]{3}\)/.test(ln)) return;
      code = alt;
    }
    const p = parseFlightNo(code + m[2].replace(/[OQD]/g, '0').replace(/[IL]/g, '1'));
    if (p) nos.push({ p: m.index, e: m.index + m[0].length, no: p.no });
  });
  // 공항: 3자리 코드 (ICNNRT 처럼 붙은 것 포함), 없으면 한국어 이름
  const aps = [];
  const strong = (s, e) => /[(\[→\-/]\s?$/.test(text.slice(Math.max(0, s - 3), s)) || /^\s?[)\]→\-/]/.test(text.slice(e, e + 3));
  each(/(?<![A-Z0-9])([A-Z]{3})([A-Z]{3})?(?![A-Z0-9])/g, (m) => {
    if (/\/\s?$/.test(text.slice(m.index - 2, m.index)) && /^\s?[A-Z]/.test(text.slice(m.index + m[0].length, m.index + m[0].length + 2))) return;   // 이름 HAN/JIWOO
    if (m[2]) {
      if (AIRPORTS[m[1]] && AIRPORTS[m[2]]) { aps.push({ p: m.index, code: m[1] }); aps.push({ p: m.index + 3, code: m[2] }); }
      return;
    }
    if (!AIRPORTS[m[1]] || /\s?\/\s?[A-Z]/.test(text.slice(m.index + 3, m.index + 6))) return;
    if (AP_WORDS.has(m[1]) && !strong(m.index, m.index + 3)) return;
    aps.push({ p: m.index, code: m[1] });
  });
  // '나리타(NRT)' 를 글자 인식이 'LT2|EHNRT)' 처럼 읽어도 괄호 앞 3글자는 공항 코드로
  each(/([A-Z]{3})\s?\)/g, (m) => {
    if (AIRPORTS[m[1]] && !aps.some((a) => a.p === m.index)) aps.push({ p: m.index, code: m[1] });
  });
  aps.sort((a, b) => a.p - b.p);
  const apsKo = [];
  apKoNames().forEach(([name, code]) => {
    let i = text.indexOf(name);
    while (i >= 0) {
      const taken = apsKo.some((a) => i >= a.p && i < a.e);
      if (!taken && !/^\s?항공/.test(text.slice(i + name.length, i + name.length + 3))) apsKo.push({ p: i, e: i + name.length, code });
      i = text.indexOf(name, i + name.length);
    }
  });
  apsKo.sort((a, b) => a.p - b.p);
  // 날짜
  const dates = [];
  const addDate = (m, date) => { if (date && !KW.skipDate.test(before(m.index, 24))) dates.push({ p: m.index, e: m.index + m[0].length, date }); };
  each(/(?<!\d)(20\d{2})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})(?!\d)/g, (m) => addDate(m, ymd(+m[1], +m[2], +m[3])));
  each(/(?<![\d.\-/])(\d{1,2})\s*월\s*(\d{1,2})\s*일/g, (m) => addDate(m, nearDate((y) => ymd(y, +m[1], +m[2]), ref)));
  each(/(?<![A-Z0-9])(\d{1,2})\s?(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\.?\s?(20\d{2}|\d{2}(?![\d:]))?(?![A-Z])/g, (m) => {
    const y = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : 0;
    addDate(m, y ? ymd(y, MONTHS[m[2]], +m[1]) : nearDate((yy) => ymd(yy, MONTHS[m[2]], +m[1]), ref));
  });
  each(/(?<![A-Z0-9])(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\.?\s(\d{1,2})(?:,?\s(20\d{2}))?(?![\d:])/g, (m) => {
    addDate(m, m[3] ? ymd(+m[3], MONTHS[m[1]], +m[2]) : nearDate((yy) => ymd(yy, MONTHS[m[1]], +m[2]), ref));
  });
  each(/(?<![\d.])(\d{1,2})[./](\d{1,2})\s?\(([월화수목금토일]|MON|TUE|WED|THU|FRI|SAT|SUN)\)/g, (m) => addDate(m, nearDate((y) => ymd(y, +m[1], +m[2]), ref)));
  dates.sort((a, b) => a.p - b.p);
  const inDate = (p) => dates.some((d) => p >= d.p && p < d.e);
  // 시각 (탑승·소요 시간은 빼고, 출발·도착 표시가 있으면 기억)
  const times = [];
  const label = (p, e) => {
    const b = before(p, 22);
    for (const k of ['dur', 'board', 'dep', 'arr']) if (KW[k].test(b)) return k;
    const a = text.slice(e, e + 8);   // '08:30 출발' 처럼 뒤에 붙은 표시
    return /^\s?(출발|DEP)/.test(a) ? 'dep' : /^\s?(도착|ARR)/.test(a) ? 'arr' : /^\s?(탑승|BOARD)/.test(a) ? 'board' : '';
  };
  const addTime = (p, e, h, mi) => {
    if (h > 23 || mi > 59 || inDate(p)) return;
    if (times.some((t) => p < t.e && e > t.p)) return;
    times.push({ p, e, t: `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`, k: label(p, e) });
  };
  each(/(오전|오후|AM|PM)\s?(\d{1,2})\s?[:시]\s?(\d{2})/g, (m) => { let h = +m[2] % 12; if (m[1] === '오후' || m[1] === 'PM') h += 12; addTime(m.index, m.index + m[0].length, h, +m[3]); });
  each(/(?<![\d:])(\d{1,2})\s?:\s?(\d{2})(?![\d:])(\s?(AM|PM))?/g, (m) => {
    let h = +m[1];
    if (m[4]) { h %= 12; if (m[4] === 'PM') h += 12; }
    addTime(m.index, m.index + m[0].length, h, +m[2]);
  });
  each(/(?<!\d)(\d{1,2})\s?시\s?(\d{1,2})\s?분/g, (m) => addTime(m.index, m.index + m[0].length, +m[1], +m[2]));
  times.sort((a, b) => a.p - b.p);

  // 편명마다 영역을 정한다: 같은 줄 → 다음 편명 줄 전까지 → (앞쪽) 이전 편명 줄 다음부터
  const firsts = [];
  nos.forEach((n) => { if (!firsts.some((f) => f.no === n.no)) firsts.push(n); });
  const out = [];
  let layout = '';
  firsts.forEach((f, i) => {
    const L = lineOf(f.p);
    const nextL = firsts[i + 1] ? lineOf(firsts[i + 1].p) : lines.length;
    const prevL = i ? lineOf(firsts[i - 1].p) : -1;
    const same = (x) => lineOf(x.p) === L;
    const after = (x) => { const l = lineOf(x.p); return l > L && l < nextL; };
    const prior = (x) => { const l = lineOf(x.p); return l < L && l > prevL; };
    const pick = (list) => [...list.filter(same), ...list.filter(after)];
    const prev = (list) => list.filter(prior);
    // 공항: 같은 줄에 두 개면 그대로. 아니면 표의 모양(공항이 편명 줄 위에 있나 아래에 있나)을 첫 편명에서 정해 모든 편명에 같이 쓴다.
    // 3자리 코드로 먼저 하고, 모자라면 한국어 공항 이름까지 합쳐서
    const uniq = (xs) => xs.map((a) => a.code).filter((c, k, a) => c !== a[k - 1]);
    const pairFrom = (list) => {
      const A = uniq(list.filter(same)), P = uniq(prev(list)), N = uniq(list.filter(after));
      if (A.length >= 2) return A.slice(0, 2);
      if (!i && !layout && !A.length) layout = N.length >= 2 ? 'after' : P.length >= 2 ? 'before' : '';
      if (A.length === 1) return N.length ? [A[0], N[0]] : P.length ? [P[P.length - 1], A[0]] : null;
      if (layout === 'before' && P.length >= 2) return P.slice(-2);
      if (N.length >= 2) return N.slice(0, 2);
      if (P.length >= 2) return P.slice(-2);
      return null;
    };
    const both = [...aps, ...apsKo].sort((a, b) => a.p - b.p);
    const pair = pairFrom(aps) || pairFrom(both) || [uniq(aps.filter(same))[0] || '', ''];
    // 날짜: 같은 줄·아래 첫 날짜, 없으면 위쪽 가장 가까운 날짜
    const dl = pick(dates), dp = prev(dates);
    const d0 = dl[0] || dp[dp.length - 1];
    const date = d0 ? d0.date : '';
    let arrDate = '';
    const d1 = dl.find((d) => d !== d0 && d.date > date);
    if (d1 && (parseDate(d1.date) - parseDate(date)) / 86400000 <= 2) arrDate = d1.date;
    // 시각: 표시(출발·도착) 우선, 없으면 탑승·소요 시간을 뺀 순서대로
    // 시각이 없는 편명 줄: '0905 1130' 처럼 쌍점 없는 시각 (GDS 여정표, 기호가 빠진 PDF)
    if (!times.some((t) => lineOf(t.p) === L)) {
      const ln = lines[L];
      [...ln.l.matchAll(/(?<![\d:])([01]\d|2[0-3])([0-5]\d)(?![\d:])/g)].forEach((m) => {
        const p = ln.s + m.index;
        if (!(p >= f.p && p < f.e) && !inDate(p)) times.push({ p, e: p + 4, t: `${m[1]}:${m[2]}`, k: label(p, p + 4) });
      });
      times.sort((a, b) => a.p - b.p);
    }
    let tl = pick(times);
    if (!tl.some((t) => t.k === 'dep' || !t.k)) tl = [...prev(times), ...tl];
    tl = tl.filter((t) => t.k !== 'board' && t.k !== 'dur');
    const dep = (tl.find((t) => t.k === 'dep') || tl.find((t) => !t.k) || {}).t || '';
    const depT = tl.find((t) => t.t === dep);
    const arr = (tl.find((t) => t.k === 'arr') || tl.find((t) => !t.k && t !== depT && (!depT || t.p > depT.p)) || {}).t || '';
    // 좌석 · 게이트 · 터미널 · 예약번호
    const region = text.slice(lines[Math.max(0, prevL + 1)].s, nextL < lines.length ? lines[nextL].s : text.length);
    const scope = firsts.length === 1 ? text : region;
    const seat = (scope.match(/(좌석|SEAT)\s*(번호|NO\.?)?\s*[:：]?\s*(\d{1,2}[A-K])(?![A-Z0-9])/) || [])[3] || '';
    const gate = (scope.match(/(GATE|게이트|탑승구)\s*(번호|NO\.?)?\s*[:：]?\s*([A-Z]?\d{1,3}[A-Z]?)(?![A-Z0-9:])/) || [])[3] || '';
    const tm = scope.match(/(TERMINAL|터미널)\s*[:：]?\s*T?(\d)(?!\d)|제\s?(\d)\s?(여객\s?)?터미널|(?<![A-Z0-9])T([12])(?![A-Z0-9])/);
    const term = tm ? `T${tm[2] || tm[3] || tm[5]}` : '';
    const pnr = (text.match(/(예약\s*번호|예약\s*코드|PNR|BOOKING\s*(REFERENCE|REF|CODE|NO\.?|NUMBER)|RESERVATION\s*(CODE|NO\.?|NUMBER)|CONFIRMATION\s*(CODE|NO\.?|NUMBER)?)(?![A-Z])\s*[:：#]?\s*([A-Z0-9]{6})(?![A-Z0-9])/) || [])[5] || '';
    const fl = { no: f.no, from: pair[0], to: pair[1], date, dep, arr, arrDate, seat, pnr, gate, term, src: 'text' };
    if (!fl.arrDate && fl.date && fl.dep && fl.arr) fl.arrDate = overnight(fl);
    out.push(fl);
  });
  return out.filter((x) => x.from || x.to || x.date || x.dep);
}
// 도착 시각이 (시간대를 따져서) 출발보다 이르면 다음 날 도착
function overnight(f) {
  const a = airport(f.from), b = airport(f.to);
  if (!a || !b) return f.arr < f.dep ? addDays(f.date, 1) : '';
  try {
    const m = (zonedUtc(f.date, f.arr, b.tz) - zonedUtc(f.date, f.dep, a.tz)) / 60000;
    return m <= 0 && m + 1440 < 22 * 60 ? addDays(f.date, 1) : '';
  } catch { return ''; }
}
// 바코드와 글자에서 찾은 것을 합친다: 편명·노선·날짜·좌석은 바코드, 시각·게이트·터미널은 글자
function mergeScans(bar, txt) {
  const out = bar.map((b) => {
    const t = txt.find((x) => x.no === b.no) || (bar.length === 1 && txt.length === 1 ? txt[0] : null);
    if (!t) return b;
    const f = { ...b, dep: t.dep, arr: t.arr, gate: t.gate, term: t.term, arrDate: t.date === b.date ? t.arrDate : '' };
    if (!f.arrDate && f.date && f.dep && f.arr) f.arrDate = overnight(f);
    return f;
  });
  txt.forEach((t) => { if (!out.some((o) => o.no === t.no)) out.push(t); });
  const seen = new Set();
  return out.filter((f) => { const k = f.no + f.date; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => (a.date || '9') .localeCompare(b.date || '9') || (a.dep || '99').localeCompare(b.dep || '99'));
}
