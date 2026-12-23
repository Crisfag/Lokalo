// Yuniid : service worker minimal, qui rend le site installable comme une appli.
// Rien n'est mis en cache (le site reste toujours à jour), sauf une petite page « pas de connexion ».
const OFFLINE = "yuniid-offline-v1";
const PAGE = `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Yuniid</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#FFD21A;color:#141414;text-align:center;padding:24px}
h1{font-size:2rem;margin:0 0 12px}p{margin:6px 0;font-size:1.05rem}button{margin-top:20px;font:inherit;font-weight:700;padding:14px 26px;border-radius:999px;border:0;background:#141414;color:#fff}</style></head>
<body><main><h1>yuniid</h1><p>Pas de connexion internet pour l'instant.</p><p>Geen internetverbinding op dit moment.</p><p>No internet connection right now.</p>
<button onclick="location.reload()">Réessayer · Opnieuw · Retry</button></main></body></html>`;
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(OFFLINE).then((c) => c.put("/_offline", new Response(PAGE, { headers: { "content-type": "text/html; charset=utf-8" } }))));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== OFFLINE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Seules les ouvertures de page passent ici : réseau d'abord, page « pas de connexion » en secours.
self.addEventListener("fetch", (e) => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(fetch(e.request).catch(() => caches.match("/_offline")));
});
