/* Opens the app from a copy on the device, so it starts at once and without a signal.
   Invoice data never goes through here. publish.sh fills in the table: each file with its fingerprint, so a new
   version is only used once every file has arrived complete. */
var FILES = {
  './': 'sha256-qg2KaFmMHPipDdCj5ZNYuHF7eYHqDBLRQLDjbCGOszQ=',
  'app.css': 'sha256-DFEVQTVBcSiV2bxhXr1BYevCiMNgTGgd2f5B2nE+xEE=',
  'config.js': 'sha256-WTaKdPiNQTdTXMJRa362UkTMa5lMX8KRxozjwy5YUDo=',
  'shared.js': 'sha256-8fCsoScl8Anh7QCQPvjPd4uuRsUYXIOZkqD4Tx9+nBw=',
  'paper.js': 'sha256-OrGSi3g59dKqzI7poBb2uUIG98Nq0V3JciFtJq9JJ2A=',
  'app.js': 'sha256-sHKqNcGCBdMhYTM82/w2BTx/HDyJyZF8BVi2W3dKvQE=',
  'vendor/jspdf.umd.min.js': 'sha256-5lUfzcMvCdaFOyxRJtGNAdlEfg2mGKQaEevu4PbCDVQ=',
  'vendor/qrcode.js': 'sha256-eeyG+ChWAFsciHkFz8z8++w4Icphx/1alS+qX3ePeRw=',
  'manifest.webmanifest': 'sha256-XdZSxAKjd2HJA2gtliESzl3X4vquwDf+Yjr8r6t2w4E=',
  'icons/logo.svg': 'sha256-g7rToYG9l4J3/3y6a7NZw7MxMbrZm3OEgbCyQdPgAqo=',
  'icons/icon-192.png': 'sha256-D2MsB4eFExM87tQELEU/3LXzlFJ9riiWbl3mnkNrK9Y='
};
var CACHE = 'btb-invoices-' + Object.keys(FILES).map(function (f) { return FILES[f].slice(7, 11); }).join('');
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(Object.keys(FILES).map(function (f) { return new Request(f, { cache: 'reload', integrity: FILES[f] }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('btb-invoices-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true });
  }).then(function (hit) { return hit || fetch(e.request); }));
});
