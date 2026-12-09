const CACHE_NAME = 'math-whiz-cache-v2';

const CACHE_ASSETS = [
  '/manifest.json',
  '/favicon.ico',
  '/AppImages/android/android-launchericon-48-48.png',
  '/AppImages/android/android-launchericon-72-72.png',
  '/AppImages/android/android-launchericon-144-144.png',
  '/AppImages/android/android-launchericon-192-192.png',
  '/AppImages/android/android-launchericon-512-512.png',
  '/AppImages/ios/180.png',
  '/AppImages/windows11/Square44x44Logo.scale-100.png',
  '/AppImages/windows11/Square150x150Logo.scale-100.png',
  '/AppImages/windows11/Wide310x150Logo.scale-100.png',
  '/AppImages/windows11/LargeTile.scale-100.png',
  '/AppImages/windows11/SplashScreen.scale-100.png',
  '/AppImages/windows11/StoreLogo.scale-100.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(CACHE_ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .catch((error) => {
        console.error('Service Worker: Failed to cache core assets:', error);
      })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            return caches.delete(cacheName);
          }
        })
      )
    )
  );
  return self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Never intercept or cache Vite dev server modules or HMR traffic
  if (
    event.request.method !== 'GET' ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/node_modules/')
  ) {
    return;
  }

  // Network-first strategy so updated app code always loads fresh, falling back to cache offline
  event.respondWith(
    fetch(event.request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const responseToCache = networkResponse.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return networkResponse;
      })
      .catch(() =>
        caches.match(event.request).then((cachedResponse) => {
          if (cachedResponse) return cachedResponse;
          if (event.request.mode === 'navigate') {
            return caches.match('/index.html');
          }
          return undefined;
        })
      )
  );
});
