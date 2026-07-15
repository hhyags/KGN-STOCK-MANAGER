const CACHE_NAME = 'kgn-suppliers-cache-v1';
const ASSETS_TO_CACHE = [
  '/',
  '/about',
  '/services',
  '/gallery',
  '/contact',
  '/icon.svg',
  '/images/kgn/logo.jpg',
  '/images/kgn/hero_bottling_plant.png',
  '/images/kgn/purification_plant.png',
  '/images/kgn/water_cans.png',
  '/images/kgn/packaged_water.png',
  '/images/kgn/bottle_stacks.png',
  '/images/kgn/delivery_truck.png',
  '/images/kgn/cold_drinks.png',
  '/images/kgn/event_water.png'
];

// Install Event
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(ASSETS_TO_CACHE);
    }).then(() => self.skipWaiting())
  );
});

// Activate Event
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cache) => {
          if (cache !== CACHE_NAME) {
            return caches.delete(cache);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event
self.addEventListener('fetch', (event) => {
  // Let Next.js handle API calls and hot reloads directly
  if (event.request.url.includes('/api/') || event.request.url.includes('/_next/')) {
    return;
  }
  
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        return cachedResponse;
      }
      return fetch(event.request).then((networkResponse) => {
        if (!networkResponse || networkResponse.status !== 200 || networkResponse.type !== 'basic') {
          return networkResponse;
        }
        // Cache the newly requested page/asset dynamically if appropriate
        const responseToCache = networkResponse.clone();
        caches.open(CACHE_NAME).then((cache) => {
          cache.put(event.request, responseToCache);
        });
        return networkResponse;
      });
    }).catch(() => {
      // Offline fallback
      return caches.match('/');
    })
  );
});
