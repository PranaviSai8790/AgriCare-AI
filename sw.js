/* AgriCare AI Service Worker - Offline-First Caching */

const CACHE_VERSION = "agricare-ai-v2";
const APP_SHELL_CACHE = `${CACHE_VERSION}-shell`;
const MODEL_CACHE = `${CACHE_VERSION}-models`;

const PRECACHE_URLS = [
  "/",
  "/manifest.json",
  "/static/icons/icon-192.png",
  "/static/icons/icon-512.png",
  "/static/icons/icon.svg",
  "/static/vendor/tf.min.js",
  "/static/vendor/teachablemachine-image.min.js",
  "/static/css/variables.css",
  "/static/css/layout.css",
  "/static/css/components.css",
  "/static/js/i18n.js",
  "/static/js/storage.js",
  "/static/js/speech.js",
  "/static/js/disease-knowledge.js",
  "/static/js/guide-data.js",
  "/static/js/guide.js",
  "/static/js/history.js",
  "/static/js/detector.js",
  "/static/js/app.js"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(APP_SHELL_CACHE).then((cache) => cache.addAll(PRECACHE_URLS))
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== APP_SHELL_CACHE && key !== MODEL_CACHE)
            .map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  // Keep health and model-status checks live so online/offline and model checks reflect real state.
  if (url.pathname.startsWith("/api/")) {
    event.respondWith(fetch(request));
    return;
  }

  // Cache trained TensorFlow.js model artifacts on first successful load for offline inference.
  if (url.pathname.startsWith("/static/models/")) {
    event.respondWith(networkFirstWithCache(request, MODEL_CACHE));
    return;
  }

  // Navigation requests fall back to cached "/" when offline.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(APP_SHELL_CACHE).then((cache) => cache.put("/", copy));
          }
          return response;
        })
        .catch(() => caches.match("/"))
    );
    return;
  }

  // App shell and static assets: cache-first, updating in background when available.
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        return cached;
      }
      return fetch(request).then((response) => {
        if (response && response.ok) {
          const copy = response.clone();
          caches.open(APP_SHELL_CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    })
  );
});

async function networkFirstWithCache(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch (err) {
    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }
    throw err;
  }
}
