// Akıllı Kurye – service worker: önce ağ, bağlantı yoksa önbellek; bildirime dokununca uygulamayı açar
var KAP = 'akilli-v1';
var KABUK = ['kurye/', 'kurye/manifest.webmanifest', 'kurye/ikon-192.png', 'yonetim/', 'yonetim/manifest.webmanifest', 'yonetim/ikon-192.png', 'ortak/isaret.png', 'ortak/logo.jpg'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(KAP).then(function (c) { return c.addAll(KABUK); }).catch(function () {}));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) {
    return Promise.all(k.filter(function (x) { return x !== KAP; }).map(function (x) { return caches.delete(x); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r, { cache: 'no-cache' }).then(function (y) {
    var k = y.clone(); caches.open(KAP).then(function (c) { c.put(r, k); }); return y;
  }).catch(function () { return caches.match(r); }));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (l) {
    for (var i = 0; i < l.length; i++) if (l[i].url.indexOf('/kurye/') >= 0 && 'focus' in l[i]) return l[i].focus();
    return self.clients.openWindow(self.registration.scope + 'kurye/');
  }));
});
