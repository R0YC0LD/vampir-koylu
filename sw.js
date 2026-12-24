self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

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
