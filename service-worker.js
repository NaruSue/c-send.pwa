importScripts("version.js");

const BASE_PATH = new URL(self.registration.scope).pathname;
const NEKO_PART_VERSIONS = {
  core: "0.1.85",
  mugiAudio: "0.1.84",
  kuroAudio: "0.1.84",
  komaAudio: "0.1.84",
  yukiAudio: "0.1.84",
  bossAudio: "0.1.84",
  twinsAudio: "0.1.84",
  endingAudio: "0.1.84"
};
const NEKO_PARTS = Object.entries(NEKO_PART_VERSIONS).map(([part, version]) => "csend-neko-" + part + "-" + version);
function nekoPart(url) {
  const path = url.pathname.slice(BASE_PATH.length);
  const audio = path.match(/^easter-egg\/cat-game\/neko-audio\/([^/]+)\.mp3$/);
  if (!audio) return ["core", NEKO_PART_VERSIONS.core];
  const ordinaryCat = audio[1].match(/^(mugi|kuro|koma|yuki)-/);
  if (ordinaryCat) return [ordinaryCat[1] + "Audio", NEKO_PART_VERSIONS[ordinaryCat[1] + "Audio"]];
  if (/^boss-/.test(audio[1])) return ["bossAudio", NEKO_PART_VERSIONS.bossAudio];
  if (/^twins-/.test(audio[1])) return ["twinsAudio", NEKO_PART_VERSIONS.twinsAudio];
  if (audio[1] === "celebration") return ["endingAudio", NEKO_PART_VERSIONS.endingAudio];
  return ["core", NEKO_PART_VERSIONS.core];
}
const SUPATTO_CACHE = "csend-supatto-7";
const CACHE_NAME = `csend-web-shell-${self.CSEND_WEB_VERSION}`;
const SHELL = [
  "./custom-api.js?v=0.1.87",
  "./desktop-bridge.js?v=0.2.7",
  "./",
  "./index.html",
  "./app.css?v=0.2.9",
  "./skin-default.css?v=0.2.9",
  "./appearance.css?v=0.2.11",
  "./easter-egg/neko-egg.js?v=0.1.85",
  "./easter-egg/supatto-egg.js?v=7",
  "./manifest.webmanifest?v=0.1.57",
  "./icon.svg?v=0.1.57",
  "./icon-192-v0.1.57.png",
  "./icon-512-v0.1.57.png",
  "./favicon-v0.1.57.png",
  "./favicon-v0.1.57.ico",
  "./apple-touch-icon-v0.1.57.png",
  "./connections.json",
  "./news.json",
  "./invite-qr.svg",
  "./version.js"
].map(path => new URL(path, self.registration.scope).href);

async function manualUpdateMode() {
  const cache = await caches.open("csend-update-settings");
  const response = await cache.match(new URL("__update_mode__", self.registration.scope).href);
  return response && (await response.text()) === "manual";
}

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const settings = await caches.open("csend-update-settings");
    const permitUrl = new URL("__update_permit__", self.registration.scope).href;
    const permit = await settings.match(permitUrl);
    const explicit = permit && Date.now() - Number(await permit.text()) < 60000;
    await settings.delete(permitUrl);
    if (!explicit && await manualUpdateMode()) throw new Error("Manual update mode");
    await caches.open(CACHE_NAME).then(cache => cache.addAll(SHELL));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith("csend-web-shell-") && key !== CACHE_NAME).map(key => caches.delete(key)));
    await Promise.all(keys.filter(key => key.startsWith("csend-neko-") && !NEKO_PARTS.includes(key)).map(key => caches.delete(key)));
    await Promise.all(keys.filter(key => key.startsWith("csend-supatto-") && key !== SUPATTO_CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", event => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith(BASE_PATH)) return;
  // The game cache is created only after an actual request for a game asset.
  if (url.pathname.startsWith(BASE_PATH + "easter-egg/supatto-cut/")) {
    event.respondWith((async () => {
      const cache = await caches.open(SUPATTO_CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
      const response = await fetch(request, { cache: "reload" });
      if (response.ok && response.type === "basic") await cache.put(request, response.clone()).catch(() => {});
      return response;
    })());
    return;
  }
  // Game files are downloaded only when requested and retained per component version.
  if (url.pathname.startsWith(BASE_PATH + "easter-egg/cat-game/")) {
    // Cache API cannot safely serve byte ranges from a cached full response.
    if (request.headers.has("range")) {
      event.respondWith(fetch(request));
      return;
    }
    const [part, version] = nekoPart(url);
    const gameCacheName = "csend-neko-" + part + "-" + version;
    const cacheUrl = new URL(request.url);
    cacheUrl.searchParams.set("__neko_v", version);
    const cacheRequest = new Request(cacheUrl.href, { method: "GET", headers: request.headers });
    let resolveForCache;
    const cacheWrite = new Promise(resolve => { resolveForCache = resolve; }).then(async response => {
      if (!response || !response.ok || response.type !== "basic" || request.headers.has("range")) return;
      const cache = await caches.open(gameCacheName);
      await cache.put(cacheRequest, response);
    }).catch(() => {});
    event.waitUntil(cacheWrite);
    event.respondWith((async () => {
      const cache = await caches.open(gameCacheName);
      const cached = await cache.match(cacheRequest);
      if (cached) { resolveForCache(null); return cached; }
      try {
        const response = await fetch(cacheRequest);
        resolveForCache(response.clone());
        return response;
      } catch (error) {
        resolveForCache(null);
        throw error;
      }
    })());
    return;
  }
  // Version probes and the worker script must always reach the origin.
  if (url.pathname === BASE_PATH + "service-worker.js" || (url.pathname === BASE_PATH + "version.js" && url.searchParams.has("check"))) return;
  if (url.pathname === BASE_PATH + "version.js") {
    event.respondWith((async () => (await manualUpdateMode()) ? ((await (await caches.open(CACHE_NAME)).match(BASE_PATH + "version.js")) || fetch(request)) : fetch(request))());
    return;
  }
  if (request.mode === "navigate") {
    event.respondWith((async () => {
      if (await manualUpdateMode()) { const cached = await (await caches.open(CACHE_NAME)).match(BASE_PATH); if (cached) return cached; }
      return fetch(request).then(response => {
      if (response.ok) caches.open(CACHE_NAME).then(async cache => {
        await cache.put(request, response.clone());
        if(url.pathname===BASE_PATH||url.pathname===BASE_PATH+"index.html")await cache.put(BASE_PATH, response.clone());
      });
      return response;
    }).catch(async () => (await caches.match(request)) || ((url.pathname===BASE_PATH||url.pathname===BASE_PATH+"index.html") ? ((await caches.match(BASE_PATH)) || (await caches.match(BASE_PATH+"index.html"))) : Response.error()));
    })());
    return;
  }
  event.respondWith(fetch(request).then(response => {
    if (response.ok && response.type === "basic") caches.open(CACHE_NAME).then(cache => cache.put(request, response.clone()));
    return response;
  }).catch(async () => (await caches.match(request)) || Response.error()));
});
