/* 쫀득 블록 — 오프라인 캐시 서비스 워커
 * 앱 셸(HTML·JS·아이콘·매니페스트·개인정보처리방침)을 캐시해서 오프라인에서도 게임이 열립니다.
 * 파일 내용을 바꾸면 CACHE_VERSION을 올려 주세요. */
const CACHE_VERSION = 'jjondeuk-block-v3';
const APP_SHELL = [
  './',
  './index.html',
  './assets/index-EHiw7Jij.js',
  './manifest.webmanifest',
  './privacy.html',
  './icons/icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // 페이지 이동은 네트워크 우선(최신 index.html), 실패하면 캐시된 index.html로 폴백
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put('./index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('./index.html'))
    );
    return;
  }

  // 그 밖의 같은 출처 자원은 캐시 우선, 없으면 네트워크에서 받아 캐시에 넣습니다.
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});
