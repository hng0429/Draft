// 여행메이트 service worker: 앱 파일은 네트워크 우선(오프라인이면 캐시), 외부 API는 통과
// PDF 도구(vendor/pdfjs)·글자 읽기 도구(vendor/tesseract: 항공권·사진 번역, vendor/zxing)는 처음 쓸 때 받아서 캐시한다
// 네트워크 요청은 브라우저 HTTP 캐시를 다시 확인(no-cache)한다: 배포 직후 새 HTML에 옛 JS·CSS가 섞여
// 화면이 멈추는 일이 없게 (바뀌지 않은 파일은 304로 가볍게 끝난다)
const CACHE = 'tripmate-v16';
const SHELL = [
  './', 'index.html', 'style.css?v=16', 'core.js?v=16', 'flights.js?v=16', 'tickets.js?v=16', 'scan.js?v=16', 'update.js?v=16', 'saved.js?v=16', 'gsync.js?v=16', 'translate.js?v=16', 'app.js?v=16', 'manifest.webmanifest',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
  'vendor/leaflet/leaflet.css', 'vendor/leaflet/leaflet.js',
  'vendor/leaflet/images/layers.png', 'vendor/leaflet/images/layers-2x.png',
];
self.addEventListener('install', (e) => {
  // 'reload': HTTP 캐시에 남은 옛 파일이 아니라 방금 배포된 파일로 채운다
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req, req.mode === 'navigate' ? undefined : { cache: 'no-cache' }).then((res) => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match('index.html'))),
  );
});
