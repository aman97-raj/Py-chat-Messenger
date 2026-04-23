// PChat Service Worker v1
const CACHE = 'pchat-v1';
// Update these paths to match your actual file locations
const OFFLINE_URLS = ['index.html', 'login.html'];
// Note: CSS/JS paths added dynamically to avoid install failures

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE).then(c => c.addAll(OFFLINE_URLS)).catch(() => {})
  );
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  const url = e.request.url;
  // Skip caching for API requests (PHP files) and POST requests
  if (e.request.method !== 'GET' || url.includes('.php')) {
    e.respondWith(fetch(e.request).catch(() => new Response(
      JSON.stringify({success: false, message: 'You are offline.'}),
      {status: 503, headers: {'Content-Type': 'application/json'}}
    )));
    return;
  }
  // Network first, cache fallback for static assets
  e.respondWith(
    fetch(e.request)
      .then(res => {
        // Cache successful GET responses for static files
        if (res.ok && (url.includes('.html') || url.includes('.css') || url.includes('.js'))) {
          const clone = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, clone));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then(r => r || new Response('Offline', { status: 503 })))
  );
});

// Push notification support
self.addEventListener('push', e => {
  const data = e.data?.json() || {};
  e.waitUntil(
    self.registration.showNotification(data.title || 'PChat', {
      body: data.body || 'New message',
      icon: data.icon || '',
      badge: data.icon || '',
      tag: 'pchat-push',
      data: data.url || '/',
    })
  );
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(
    clients.matchAll({ type: 'window' }).then(cs => {
      const c = cs.find(w => w.focused) || cs[0];
      if (c) { c.focus(); return; }
      return clients.openWindow(e.notification.data || '/');
    })
  );
});