const CACHE_NAME = 'nax-wms-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/camera.html',
  'https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js',
  'https://unpkg.com/@zxing/library@0.18.6/umd/index.min.js'
];

// Install: cache all assets
self.addEventListener('install', function(e) {
  e.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(ASSETS);
    })
  );
  self.skipWaiting();
});

// Activate: clean old caches
self.addEventListener('activate', function(e) {
  e.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.filter(function(k) { return k !== CACHE_NAME; })
            .map(function(k) { return caches.delete(k); })
      );
    })
  );
  self.clients.claim();
});

// Fetch: cache first, then network
self.addEventListener('fetch', function(e) {
  // Skip non-GET and GAS API calls (need network)
  if (e.request.method !== 'GET') return;
  if (e.request.url.indexOf('script.google.com') >= 0) return;
  if (e.request.url.indexOf('script.googleusercontent.com') >= 0) return;

  e.respondWith(
    caches.match(e.request).then(function(cached) {
      if (cached) return cached;
      return fetch(e.request).then(function(response) {
        // Cache successful responses
        if (response && response.status === 200) {
          var clone = response.clone();
          caches.open(CACHE_NAME).then(function(cache) {
            cache.put(e.request, clone);
          });
        }
        return response;
      }).catch(function() {
        // Offline fallback
        return new Response('Offline', { status: 503 });
      });
    })
  );
});
