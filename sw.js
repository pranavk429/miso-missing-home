/* Miso's Missing Home — offline copy.
 *
 * The 404 is the whole product, so it should survive a missing internet too.
 * Core shell + artwork are precached on install; everything else is cached as
 * it is used. Offline navigations to unknown paths still answer with a 404.
 */

const VERSION = "miso-404-v11";

const CORE = [
  "/",
  "/offline-404",
  "/styles.css",
  "/app.js",
  "/src/miso.js",
  "/src/miso.css",
  "/src/scratch-note.js",
  "/src/scratch-note.css",
  "/src/paper-sound.js",
  "/src/paper-notes.js",
  "/vendor/paper/note-deck.css",
  "/vendor/paper/crumple-paper.js",
  "/vendor/paper/crumple-engine.js",
  "/vendor/paper/letter-art.js",
  "/vendor/paper/paper-audio.js",
  "/vendor/paper/assets/crumple.bin",
  "/assets/fonts/lovely-jackie.woff2",
  "/assets/background/blossom-home-desktop.webp",
  "/assets/background/blossom-home-mobile.webp",
  "/assets/cat/miso-sad-still.webp",
  "/assets/cat/miso-curious.webp",
  "/assets/cat/miso-eating.webp",
  "/assets/cat/miso-sleeping.webp",
  "/assets/cat/miso-home.webp",
  "/assets/cattools/pixel-cat-head.png",
  "/assets/cattools/icon-row.webp",
  "/assets/cattools/eraser-standing.webp",
  "/assets/audio/paper-open.mp3",
  "/assets/audio/paper-close.mp3",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(VERSION);
      // Cache individually: a single 404 (or a host quirk) must not abort the
      // whole offline install. /404.html itself answers 404 by design.
      await Promise.all(
        CORE.map(async (url) => {
          try {
            const response = await fetch(new Request(url, { cache: "reload" }));
            if (response.ok || (url === "/offline-404" && response.status === 404)) {
              await cache.put(url, response.clone());
            }
          } catch {
            /* Skip this asset; the page still works online. */
          }
        })
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key)));
      await self.clients.claim();
    })()
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        const cache = await caches.open(VERSION);
        try {
          const fresh = await fetch(request);
          if (fresh.ok) cache.put(request, fresh.clone());
          return fresh;
        } catch {
          const isHome = url.pathname === "/" || url.pathname === "/index.html";
          const fallbackUrl = isHome ? "/" : "/offline-404";
          const cached = (await cache.match(fallbackUrl)) || (await cache.match(request));
          if (cached) {
            if (isHome) return cached;
            return new Response(cached.body, {
              status: 404,
              statusText: "Not Found",
              headers: {
                "Content-Type": "text/html; charset=utf-8",
                "Cache-Control": "no-store",
              },
            });
          }
          return new Response(
            "<!doctype html><meta charset='utf-8'><title>Offline</title><body style='font-family:system-ui;padding:2rem'><h1>You are offline</h1><p>The lost-and-found has not been cached yet. Reconnect once, then try again.</p>",
            { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } }
          );
        }
      })()
    );
    return;
  }

  event.respondWith(
    (async () => {
      const cache = await caches.open(VERSION);
      const cached = await cache.match(request);
      const network = fetch(request)
        .then((response) => {
          if (response.ok) cache.put(request, response.clone());
          return response;
        })
        .catch(() => null);
      return cached || network || new Response("", { status: 504 });
    })()
  );
});
