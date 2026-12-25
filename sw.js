self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// GitHub Pages dosyaları 10 dakika önbellekte tutar. Güncellemeden sonra eski ve yeni
// betik karışıp sayfa boş açılmasın diye sayfa, betik ve stil her seferinde sunucuya sorulur.
self.addEventListener('fetch', (e) => {
  const { request: r } = e;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode !== 'navigate' && !['script', 'style'].includes(r.destination)) return;
  e.respondWith(fetch(r.url, { cache: 'no-cache' }).catch(() => fetch(r)));
});

// Bildirim içeriksiz gelir, metin herkeste aynıdır.
self.addEventListener('push', (e) => {
  e.waitUntil(self.registration.showNotification('Gece oldu', {
    body: 'Telefonuna bak.',
    icon: 'gorsel/simge-192.png',
    badge: 'gorsel/rozet.png',
    tag: 'gece',
    renotify: true,
    vibrate: [200, 100, 200],
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const [pencere] = await self.clients.matchAll({ type: 'window' });
    return pencere ? pencere.focus() : self.clients.openWindow('./');
  })());
});
