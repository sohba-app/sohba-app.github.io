// Notifications uniquement : aucune mise en cache, l'app se charge toujours depuis le site.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('push', e => e.waitUntil((async () => {
  let d = {};
  try { d = e.data.json() } catch {}
  // App déjà à l'écran : inutile de sonner. Apple exige toujours un affichage.
  const apple = /iPhone|iPad|Macintosh/.test(self.navigator.userAgent);
  if (!apple && (await self.clients.matchAll({ type: 'window' })).some(c => c.visibilityState === 'visible')) return;
  let titre = d.t || 'Sohba', corps = d.b || '', n = 1;
  if (d.g === 'msg') {
    const [avant] = await self.registration.getNotifications({ tag: 'msg' }).catch(() => []);
    n = (avant?.data?.n || 0) + 1;
    if (n > 1) { corps = titre + ' : ' + corps; titre = n + ' nouveaux messages' }
  }
  await self.registration.showNotification(titre, { body: corps, tag: d.g || 'sohba', icon: 'icone-192.png', badge: 'badge.png', lang: 'fr', data: { o: d.o || 'jour', n } });
})()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const o = e.notification.data?.o || 'jour';
  e.waitUntil((async () => {
    const [c] = await self.clients.matchAll({ type: 'window' });
    if (c) { c.postMessage({ o }); return c.focus() }
    return self.clients.openWindow('./?o=' + o);
  })());
});
