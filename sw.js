'use strict';
/* =========================================================
 *  ネットがなくても開けるようにする（service worker）
 *  - ネットにつながるときは、いつも新しいファイルを取りに行き、取れたものを保存する
 *  - つながらないときだけ、保存しておいたファイルを使う
 *  ビルドのたびにJS・CSSのファイル名が変わるので、開いたときに使ったファイルをその都度保存する。
 * ========================================================= */
const CACHE = 'kanji-pm-1';
const PRECACHE = ['./', 'index.html', 'manifest.webmanifest', 'data/kanji.jsonl', 'data/examples.jsonl', 'favicon.svg', 'icons/kanji-192.png', 'icons/kanji-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(fetch(req).then((res) => {
    if (res.ok) {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(req.mode === 'navigate' ? 'index.html' : req, copy));
    }
    return res;
  }).catch(async () => {
    const c = await caches.open(CACHE);
    if (req.mode === 'navigate') return (await c.match('index.html')) || (await c.match('./'));
    return (await c.match(req, { ignoreSearch: true })) || Response.error();
  }));
});
