/* Service Worker — Chute de Ouro FC
   - index.html: rede primeiro (pega atualizações), cache se offline
   - arquivos estáticos e biblioteca do Supabase (CDN): cache primeiro
   - API/Auth/Realtime/Storage do Supabase: nunca em cache (dados sensíveis) */
const VERSION = "cdo-v148";
const SHELL = ["./", "./index.html", "./manifest.json", "./logo-dark.png", "./logo-light.png", "./logo-natal.png", "./papai-noel.png", "./links.html", "./icon-192.png", "./icon-512.png", "./jsQR.js", "./jspdf.umd.min.js", "./jspdf.plugin.autotable.min.js", "./uniforme-branco.jpg", "./uniforme-preto.jpg", "./uniforme-titular.jpg", "./uniforme-reserva.jpg", "./uniforme-apoiador.jpg", "./uniforme-goleiro.jpg"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  if (/\.mp3$/i.test(new URL(req.url).pathname) || req.headers.has("range")) return; // áudio/vídeo: deixa a rede responder (Safari exige Range)
  const url = new URL(req.url);
  if (/supabase\.(co|in)$/.test(url.hostname) || url.pathname.startsWith("/rest/") || url.pathname.startsWith("/auth/")) return;

  if (req.mode === "navigate" || (url.origin === location.origin && url.pathname.endsWith("/index.html"))) {
    e.respondWith(fetch(req).then((r) => { const copy = r.clone(); caches.open(VERSION).then((c) => c.put("./index.html", copy)); return r; })
      .catch(() => caches.match("./index.html")));
    return;
  }
  const cacheable = url.origin === location.origin || url.hostname === "cdn.jsdelivr.net";
  if (!cacheable) return;
  e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((r) => {
    if (r.ok && (r.type === "basic" || r.type === "cors")) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); }
    return r;
  }).catch(() => (req.destination === "image" ? caches.match("./logo-dark.png") : undefined))));
});
