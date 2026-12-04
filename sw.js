// Offline support: keeps a copy of the app on the iPad.
// It shows the saved copy right away and checks for updates in the
// background. When a new version is found, the app reloads itself once.

const CACHE = "contest-coach-v6";
const FILES = ["./", "./index.html", "./problems.js", "./pictures.js", "./problems-more.js", "./strategies.js", "./app.js", "./sync.js", "./manifest.json", "./icon.svg"];

self.addEventListener("install", e => {
  // cache: "reload" skips the browser's own short-term cache, so we always get the newest files
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    caches.open(CACHE).then(async cache => {
      const cached = await cache.match(e.request, { ignoreSearch: true });
      const fresh = fetch(e.request.url, { cache: "no-cache" })
        .then(res => { if (res.ok) cache.put(e.request, res.clone()); return res; })
        .catch(() => cached);
      return cached || fresh;
    })
  );
});
