const cacheName = 'pwa-cache-v1.0.53';
const filesToCache = [
  '/',
  '/index.html',
  '/signin/index.html',
  '/signin/jsCode.min.js',
  '/offline.html',
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(cacheName)
      .then(cache => cache.addAll(filesToCache))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.map(key => {
          if (key !== cacheName) {
            return caches.delete(key);
          }
        })
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  // تجاهل الطلبات غير GET أو الروابط غير HTTP/HTTPS (مثل إضافات المتصفح)
  if (event.request.method !== 'GET' || !event.request.url.startsWith('http')) {
    return;
  }

  const requestUrl = new URL(event.request.url);

  // تجاهل طلبات API الخارجية (مثل Firebase أو منصات الأسعار) لضمان حداثة البيانات
  if (requestUrl.origin !== self.location.origin) {
    return;
  }

  event.respondWith(
    fetch(event.request)
      .then(response => {
        // تخزين الاستجابات الصحيحة والكاملة فقط
        if (response && response.status === 200 && response.type === 'basic') {
          const responseClone = response.clone();
          caches.open(cacheName).then(cache => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        return caches.match(event.request).then(cachedResponse => {
          if (cachedResponse) {
            return cachedResponse;
          }
          if (event.request.mode === 'navigate') {
            return caches.match('/offline.html');
          }
          return new Response('', { status: 408, statusText: 'Offline' });
        });
      })
  );
});
