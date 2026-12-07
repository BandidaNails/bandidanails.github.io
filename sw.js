// Guarda una copia de la página para que abra aunque no haya internet.
// Siempre intenta primero la versión nueva de la red; usa la copia solo si falla.
const CACHE = "bandida-v3";
const BASE = [
  "./", "index.html", "config.js", "js/agenda.js", "js/reserva.js", "js/sitio.js", "logo.png",
  "manifest.webmanifest", "iconos/icon-192.png", "iconos/icon-512.png",
  "iconos/icon-maskable-512.png", "iconos/apple-touch-icon.png",
  "fotos/trabajo1.jpg", "fotos/trabajo2.jpg", "fotos/trabajo3.jpg", "fotos/trabajo4.jpg"
];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASE)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return; // Firebase, mapas, etc. van directo
  e.respondWith(
    fetch(e.request)
      .then(r => {
        if (r.ok) { const copia = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copia)); }
        return r;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("index.html")))
  );
});
