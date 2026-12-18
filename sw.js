/* Kuyenda Ortho demo app shell. Bump CACHE when the shell files change. */
const CACHE = "kuyenda-ortho-demo-v2";
const ASSETS = [
  "./",
  "index.html",
  "manifest.webmanifest",
  "icons/icon.svg",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(fromCacheOrNetwork(event.request));
});

async function fromCacheOrNetwork(request) {
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return fetch(request);

  const cache = await caches.open(CACHE);
  if (request.mode === "navigate") {
    try {
      const fresh = await fetch(request);
      if (fresh.ok) await cache.put("index.html", fresh.clone());
      return fresh;
    } catch (err) {
      const hit = (await cache.match(request, { ignoreSearch: true })) || (await cache.match("index.html")) || (await cache.match("./"));
      if (hit) return hit;
      return new Response(
        "Kuyenda Ortho demo is not saved on this device yet. Open it once while you have signal, then it works offline.",
        { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }
      );
    }
  }

  const cached = await cache.match(request, { ignoreSearch: true });
  if (cached) return cached;
  try {
    const fresh = await fetch(request);
    if (fresh.ok) await cache.put(request, fresh.clone());
    return fresh;
  } catch (err) {
    return new Response("", { status: 504 });
  }
}
