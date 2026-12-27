/* =========================================================
   CTR THUMBNAIL DESIGN STUDIO — SERVICE WORKER (PWA)
   Network-First for HTML/CSS/JS/JSON (fresh Netlify updates)
   Stale-While-Revalidate for icons, images & Google Fonts
   Never caches Gemini API calls or non-GET requests
   ========================================================= */

const CACHE_NAME = 'ctr-studio-v1';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './css/tokens.css',
  './css/base.css',
  './css/primitives.css',
  './css/layout.css',
  './css/panels.css',
  './css/modals.css',
  './css/responsive.css',
  './js/main.js',
  './js/data/assets.js',
  './js/data/templates.js',
  './js/core/i18n.js',
  './js/core/theme.js',
  './js/core/font-manager.js',
  './js/core/motion.js',
  './js/core/state.js',
  './js/core/renderer.js',
  './js/core/storage.js',
  './js/core/export.js',
  './js/core/interactions.js',
  './js/core/ctr-analyzer.js',
  './js/core/title-suggester.js',
  './js/core/gemini-title.js',
  './js/ui/dom.js',
  './js/ui/header-status.js',
  './js/ui/tool-panels.js',
  './js/ui/inspector.js',
  './js/ui/modals.js',
  './js/ui/font-library.js',
  './js/ui/toast.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) =>
      // Use allSettled so a single missing optional PNG never blocks SW install
      Promise.allSettled(
        CORE_ASSETS.map((assetUrl) =>
          cache.add(new Request(assetUrl, { cache: 'reload' }))
        )
      )
    )
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
    .keys()
    .then((keys) =>
      Promise.all(
        keys
        .filter((key) => key.startsWith('ctr-studio-') && key !== CACHE_NAME)
        .map((key) => caches.delete(key))
      )
    )
    .then(() => self.clients.claim())
  );
});

async function networkFirst(request, { fallbackToIndex = false } = {}) {
  const cache = await caches.open(CACHE_NAME);
  try {
    const response = await fetch(request);
    if (response && response.ok && (response.type === 'basic' || response.type === 'cors')) {
      cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    if (fallbackToIndex) {
      const indexFallback = await cache.match('./index.html');
      if (indexFallback) return indexFallback;
    }
    return new Response('Offline — please reconnect to load this resource.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' }
    });
  }
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);
  const networkPromise = fetch(request)
    .then((response) => {
      if (response && response.ok && (response.type === 'basic' || response.type === 'cors')) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);
  
  if (cached) {
    return cached;
  }
  const fresh = await networkPromise;
  if (fresh) return fresh;
  return new Response('', { status: 504 });
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
  
  // Never intercept Gemini API traffic
  if (url.hostname === 'generativelanguage.googleapis.com') return;
  
  // Cache Google Fonts stylesheets & font files for smoother offline startup
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }
  
  // Only manage same-origin assets
  if (url.origin !== self.location.origin) return;
  
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, { fallbackToIndex: true }));
    return;
  }
  
  const dest = request.destination;
  if (dest === 'image' || dest === 'font') {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }
  
  event.respondWith(networkFirst(request));
});