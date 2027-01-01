/* عامل الخدمة: يجعل التطبيق يفتح بدون إنترنت، ويجلب النسخة الجديدة أولًا كلما كان الإنترنت موجودًا.
   اسم الذاكرة يحمل بصمة البناء، فتتغير مع كل نشرة وتُحذف الذاكرة القديمة عند التنشيط. */
const BUILD = '732004c385d3-2ca776';
const CACHE = 'yawm-' + BUILD;
const BASE = self.registration.scope;
const SHELL = BASE + 'index.html';
const ASSETS = [SHELL, BASE + 'manifest.json', BASE + 'icon-192.png', BASE + 'icon-512.png', BASE + 'icon-maskable.png'];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).catch(function () {}));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* التنقل: الشبكة أولًا، والنسخة المحفوظة بديلًا عند انقطاع الإنترنت */
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req).then(function (res) {
        if (!res || !res.ok) throw new Error('bad response');
        const copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(SHELL, copy); }).catch(function () {});
        return res;
      }).catch(function () {
        return caches.match(SHELL).then(function (hit) { return hit || caches.match(BASE); });
      })
    );
    return;
  }

  /* الملفات الثابتة: المحفوظ أولًا، ويُحدَّث في الخلفية */
  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); }).catch(function () {});
        }
        return res;
      });
    })
  );
});
