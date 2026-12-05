const CACHE_NAME = "ater-construcoes-v28";
const APP_SHELL = ["./", "./index.html", "./styles.css", "./script.js", "./manifest.webmanifest", "./offline.html", "./assets/icon.svg", "./pages.css", "./pages.js", "./servicos.html", "./profissionais.html", "./profissional.html", "./profissional.js", "./projectos.html", "./sobre.html", "./contactos.html", "./professionals/index.html", "./professionals/professionals.js", "./cv.html", "./cv.js", "./avaliar.html", "./avaliar.js"];

self.addEventListener("install", event => {
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(APP_SHELL)));
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET" || new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(event.request).then(response => {
      if (response && response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
      }
      return response;
    }).catch(() => caches.match(event.request).then(cached => cached || caches.match("./offline.html")))
  );
});
