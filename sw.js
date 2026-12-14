const CACHE_NAME = 'pulselift-workout-v50';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './style.css',
  './js/data/form-guides.js',
  './js/data/exercise-guides.js',
  './js/data/poses.js',
  './js/data/motion.js',
  './js/data/program.js',
  './js/data/library-data.js',
  './js/data/local-history.js', // local-only
  './js/storage.js',
  './js/sound.js',
  './js/ui.js',
  './js/planner.js',
  './js/tracker.js',
  './js/history.js',
  './js/timer.js',
  './js/pwa.js',
  './js/tutorial.js',
  './js/library.js',
  './js/nav.js',
  './js/main.js',
  './manifest.json',
  './icon.svg',
  // 3D Human (Studio and form guides), so it also works offline after install
  './vendor/three-0.170.0/build/three.module.min.js',
  './vendor/three-0.170.0/examples/jsm/loaders/GLTFLoader.js',
  './vendor/three-0.170.0/examples/jsm/controls/OrbitControls.js',
  './vendor/three-0.170.0/examples/jsm/environments/RoomEnvironment.js',
  './vendor/three-0.170.0/examples/jsm/utils/BufferGeometryUtils.js',
  './prototype/retarget.html',
  './prototype/retarget.js',
  './prototype/look.js',
  './prototype/index.html',
  './prototype/library.html',
  './prototype/proto.js',
  './prototype/proto.css',
  './prototype/exercises.js',
  './prototype/models/superhero-male/Superhero_Male_FullBody.gltf',
  './prototype/models/superhero-male/Superhero_Male_FullBody.bin',
  './prototype/models/superhero-male/T_Superhero_Male_Normal.png'
];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Card posters: the list is written by tools/capture-posters.mjs
      const posters = fetch('./prototype/posters/index.json', { cache: 'no-store' })
        .then((res) => (res.ok ? res.json() : []))
        .then((names) => names.map((n) => './prototype/posters/' + n))
        .catch(() => []);
      return posters.then((posterUrls) => Promise.all(
        ASSETS_TO_CACHE.concat(posterUrls).map((url) =>
          fetch(url, { cache: 'no-store' })
            .then((res) => {
              if (res && res.ok) {
                return cache.put(url, res);
              }
            })
            .catch(() => {})
        )
      ));
    })
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keyList) =>
        Promise.all(
          keyList.map((key) => {
            // Only this app's old caches: another site at the same address keeps its own
            if (key.startsWith('pulselift-') && key !== CACHE_NAME) {
              return caches.delete(key);
            }
          })
        )
      )
      .then(() => self.clients.claim())
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then((clients) => {
        clients.forEach((client) => {
          // Notify active tabs so they flush their backup vault before any reload
          client.postMessage({ type: 'SW_UPDATED', version: CACHE_NAME });
        });
      })
  );
});

// Network-first strategy so local development & updates always serve the latest code immediately,
// while falling back to the cached copy when offline. Never cache backup endpoints.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const reqUrl = new URL(event.request.url);
  // The ZZZ character models are local-only and large: never cache them.
  if (reqUrl.pathname.includes('/models/zzz/')) return;
  if (
    reqUrl.pathname.includes('/api/backup') ||
    reqUrl.pathname.endsWith('workout-backup.json') ||
    reqUrl.pathname.includes('/backups/')
  ) {
    event.respondWith(fetch(event.request, { cache: 'no-store' }));
    return;
  }

  event.respondWith(
    fetch(event.request, { cache: 'no-store' })
      .then((networkResponse) => {
        if (
          networkResponse &&
          networkResponse.status === 200 &&
          networkResponse.type === 'basic'
        ) {
          const responseClone = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return networkResponse;
      })
      .catch(() => {
        return caches
          .match(event.request, { ignoreSearch: true })
          .then((cachedResponse) => {
            if (cachedResponse) return cachedResponse;
            if (event.request.mode === 'navigate') {
              return caches.match('./index.html', { ignoreSearch: true });
            }
          });
      })
  );
});
