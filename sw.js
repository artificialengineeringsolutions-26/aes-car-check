/* Belya app: always asks the internet first, so the list stays current.
   The last copy is kept on the device and used only when there is no signal. */
const CACHE = "belya-3";
const SHELL = ["/", "/app.html", "/inspect.html", "/logo.svg", "/icon-192.png", "/manifest.webmanifest"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith("belya-") && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(res => {
    if (res.ok) {
      const copy = res.clone();
      e.waitUntil(caches.open(CACHE).then(c => c.put(url.pathname, copy)));
    }
    return res;
  }).catch(async () => (await caches.match(url.pathname)) || Response.error()));
});
