/* ============================================================
   NEXUS – service worker pre webovú appku (GitHub Pages, appka z plochy)
   - vždy najprv sieť a overenie, či sa súbor nezmenil (cache:"no-cache") → po pushi je nová verzia hneď,
     nie až po 10 minútach (GitHub Pages posiela max-age=600)
   - bez internetu appka beží z poslednej uloženej kópie
   - API (/api/…) a cudzie adresy (Open Food Facts, Supabase, Wikipédia) nechávame tak
   Musí byť v koreni webu, aby riadil celú appku. V natívnej appke (Capacitor) sa neregistruje.
   ============================================================ */
const KESA = "nexus";
self.addEventListener("install", () => self.skipWaiting());                     // nová verzia hneď, nečaká
// staré kópie (pôvodný názov FORMA) zmažeme, potom prevezmeme otvorené stránky
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== KESA).map(x => caches.delete(x)))).then(() => self.clients.claim())));
// správa od kamaráta (server/push.js) – príde, aj keď je appka zatvorená
self.addEventListener("push", e => e.waitUntil((async () => {
  let d = {}; try { d = e.data.json(); } catch (x) {}
  const C = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  C.forEach(c => c.postMessage({ novaSprava: 1 }));
  // otvorená appka ukáže správu sama (Safari vyžaduje notifikáciu vždy)
  if (C.some(c => c.visibilityState == "visible") && /Chrome|Firefox/.test(navigator.userAgent)) return;
  return self.registration.showNotification(d.t || "NEXUS", { body: d.b || "Máš novú správu", tag: "dm-" + (d.id || ""), renotify: true, icon: "src/ikony/ikona-192.png", badge: "src/ikony/ikona-192.png", data: { id: d.id } });
})()));
// ťuk na notifikáciu → otvorená appka prejde do chatu, inak sa otvorí
self.addEventListener("notificationclick", e => { e.notification.close(); const id = e.notification.data?.id; e.waitUntil((async () => {
  const [c] = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  if (c) { await c.focus(); return id && c.postMessage({ chat: id }); }
  return self.clients.openWindow(self.registration.scope + (id ? "?chat=" + encodeURIComponent(id) : ""));
})()); });
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET" || u.origin !== location.origin || u.pathname.includes("/api/")) return;
  e.respondWith(
    fetch(r.url, { cache: "no-cache", credentials: "same-origin" })              // nezmenený súbor = krátka odpoveď 304
      .then(res => { if (res.ok) { const k = res.clone(); caches.open(KESA).then(c => c.put(r.url, k)); } return res; })
      .catch(() => caches.match(r.url, { ignoreSearch: true }).then(m => m || Response.error()))
  );
});
