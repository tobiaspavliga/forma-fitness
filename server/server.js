/* ============================================================
   NEXUS – jednoduchý backend bez závislostí (iba Node.js)
   - servíruje frontend (index.html + src/)
   - ukážkové REST API: GET /api/health, GET /api/occupancy, POST /api/checkin
   - AI rozpoznanie jedla z fotky: POST /api/jedlo-foto (server/ai-jedlo.js, Claude)
   - AI návrh jedla do makier: POST /api/navrh-ai, výber z fotky menu reštaurácie: POST /api/menu-ai (server/ai-navrh.js)
   - produkty komunity: GET/POST /api/produkty (server/produkty.js)
   - recepty komunity: GET/POST /api/recepty, POST /api/recepty/<id>/hodnotenie (server/recepty.js)
   - PORTÁL MAJITEĽA FITKA: web /portal/ + API /api/portal/* a prepojenie s appkou /api/app/* (server/portal.js)
   API kľúč pre AI v súbore .env: GEMINI_API_KEY=… (zadarmo) alebo ANTHROPIC_API_KEY=… (Claude)
   Spustenie: npm start  →  http://localhost:3000
   V ďalšom kroku sa dá nahradiť Express + Supabase.
   ============================================================ */
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");

// tajné nastavenia zo súboru .env (nie je na GitHube) → process.env
try {
  for (const l of fs.readFileSync(path.join(ROOT, ".env"), "utf8").split(/\r?\n/)) {
    const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*?)\s*$/); // riadok NÁZOV=hodnota
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch (e) {} // súbor .env nemusí existovať
const { analyzujJedlo, provider } = require("./ai-jedlo");
const PLAN = require("./ai-plan"); // AI split a kalórie/makrá
const NAVRH = require("./ai-navrh"); // AI návrh jedla do makier (Strava → ＋ → AI)
const UCENIE = require("./ai-ucenie"); // opravy výsledkov AI fotky od používateľov
const recepty = require("./recepty");
const social = require("./social");
const produkty = require("./produkty");
const portal = require("./portal");
const PORT = process.env.PORT || 3000;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".webp": "image/webp", ".svg": "image/svg+xml" };

// Mock „databáza“ na serveri (v pamäti)
const state = { occupancy: 47, capacity: 90, checkins: [] };
const members = { "NXS-48213-MK": { name: "Marek Novák", until: "2026-12-03" }, "NXS-55102-DR": { name: "Dávid Rusnák", until: "2026-10-21" } };

function json(res, code, data) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

// vypnutie (Render pri novej verzii pošle SIGTERM) → sociál aj portál ešte uložia posledné zmeny, najviac 8 s
process.once("SIGTERM", () => { const von = () => process.exit(0); setTimeout(von, 8000).unref(); Promise.allSettled([social.dopis(), portal.dopis()]).then(von) });

http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");

  // ---------- API ----------
  // mobilná appka beží z inej adresy (capacitor://, https://localhost) → povolíme jej volať API
  if (url.pathname.startsWith("/api/")) {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    if (req.method === "OPTIONS") { res.writeHead(204); return res.end(); }
  }
  // portál majiteľa (prihlásenie, dáta fitka) a prepojenie s appkou (nákup permanentky, vstup)
  if (/^\/api\/(portal|app|turniket)\//.test(url.pathname)) return void portal.handle(req, res, url);
  if (url.pathname === "/api/jedlo-foto" && req.method === "POST") {
    let body = "", size = 0;
    req.on("data", c => { size += c.length; if (size > 8e6) { json(res, 413, { error: "Fotka je príliš veľká" }); req.destroy(); } else body += c; });
    req.on("end", async () => {
      try { json(res, 200, await analyzujJedlo(JSON.parse(body || "{}"))); }
      catch (e) { console.error("AI jedlo:", e.message); json(res, e.code || 500, { error: e.code ? e.message : "Chyba pri rozpoznávaní jedla" }); }
    });
    return;
  }
  // výber jedla z fotky jedálneho lístka (server/ai-navrh.js) – fotky sú väčšie, preto vlastný limit
  if (url.pathname === "/api/menu-ai" && req.method === "POST") {
    let body = "", size = 0;
    req.on("data", c => { size += c.length; if (size > 14e6) { json(res, 413, { error: "Fotky sú príliš veľké" }); req.destroy(); } else body += c; });
    req.on("end", async () => {
      if (res.writableEnded) return;
      try { json(res, 200, await NAVRH.menuAI(JSON.parse(body || "{}"))); }
      catch (e) { console.error("AI menu:", e.message); json(res, e.code || 500, { error: e.code ? e.message : "Chyba pri čítaní menu" }); }
    });
    return;
  }
  // AI plán: split s cvikmi a kalórie/makrá podľa štúdií (server/ai-plan.js)
  if (["/api/split-ai", "/api/trening-ai", "/api/makra-ai", "/api/rozcvicka-ai", "/api/navrh-ai"].includes(url.pathname) && req.method === "POST") {
    let body = "";
    req.on("data", c => { body += c; if (body.length > 20000) req.destroy(); });
    req.on("end", async () => {
      try { const b = JSON.parse(body || "{}"), co = url.pathname.slice(5, -3); // split | trening | makra | rozcvicka | navrh
        const r = await (co == "navrh" ? NAVRH.navrhAI : PLAN[co + "AI"])(b);
        json(res, 200, { ...r, zdroje: PLAN.ZDROJE[co] || [] }); }
      catch (e) { console.error("AI plán:", e.message); json(res, e.code || 500, { error: e.code ? e.message : "Chyba pri výpočte" }); }
    });
    return;
  }
  // oprava výsledku AI od používateľa (iné jedlo alebo gramy) → AI sa z nej učí (server/ai-ucenie.js)
  if (url.pathname === "/api/jedlo-oprava" && req.method === "POST") {
    let body = "";
    req.on("data", c => { body += c; if (body.length > 20000) req.destroy(); });
    req.on("end", () => {
      try { const L = [].concat(JSON.parse(body || "[]")).slice(0, 10); json(res, 200, { ok: L.filter(UCENIE.uloz).length }); }
      catch (e) { json(res, 400, { error: "Zlé údaje" }); }
    });
    return;
  }
  // recepty komunity (zdieľané medzi používateľmi)
  if (url.pathname === "/api/recepty" && req.method === "GET") return json(res, 200, recepty.zoznam());
  const mh = url.pathname.match(/^\/api\/recepty\/([\w-]+)\/hodnotenie$/);
  if ((url.pathname === "/api/recepty" || mh) && req.method === "POST") {
    let body = "";
    req.on("data", c => { body += c; if (body.length > 1e5) req.destroy(); });
    req.on("end", async () => {
      try { const b = JSON.parse(body || "{}"); json(res, 200, mh ? recepty.hodnot(mh[1], b) : await recepty.pridaj(b)); }
      catch (e) { json(res, e.code || 400, { error: e.code ? e.message : "Neplatná požiadavka" }); }
    });
    return;
  }
  // produkty komunity podľa čiarového kódu (server/produkty.js)
  if (url.pathname === "/api/produkty" && req.method === "GET") return json(res, 200, produkty.zoznam());
  if (url.pathname === "/api/produkty" && req.method === "POST") {
    let body = "";
    req.on("data", c => { body += c; if (body.length > 1e6) req.destroy(); }); // zmenšená fotka produktu
    req.on("end", () => {
      try { json(res, 200, produkty.pridaj(JSON.parse(body || "{}"))); }
      catch (e) { json(res, e.code || 400, { error: e.code ? e.message : "Neplatná požiadavka" }); }
    });
    return;
  }
  // Gym sociál – príspevky, sledovanie, správy, oznamy fitka (server/social.js)
  if (url.pathname === "/api/social" && req.method === "POST") {
    let body = "";
    req.on("data", c => { body += c; if (body.length > 3e6) req.destroy(); }); // fotka príspevku je zmenšená, 3 MB stačí
    req.on("end", () => {
      social.pripravene.then(async () => {   // pri štarte servera sa najprv načítajú uložené údaje (Supabase)
        try { json(res, 200, await social.zvonka(JSON.parse(body || "{}"), req.headers.authorization)); }
        catch (e) { json(res, e.code || 400, { error: e.code ? e.message : "Neplatná požiadavka" }); }
      });
    });
    return;
  }
  if (url.pathname === "/api/health")return json(res, 200, { ok: true, ...social.stavServera(), portalTrvale: portal.trvale() }); // trvale = údaje prežijú reštart (Supabase)
  if (url.pathname === "/api/occupancy") return json(res, 200, { occupancy: state.occupancy, capacity: state.capacity });
  if (url.pathname === "/api/checkin" && req.method === "POST") {
    let body = "";
    req.on("data", c => (body += c));
    req.on("end", () => {
      let code = "";
      try { code = JSON.parse(body || "{}").code || ""; } catch (e) { return json(res, 400, { error: "Neplatný JSON" }); }
      const m = members[code];
      const valid = !!m && new Date(m.until) >= new Date();
      if (valid) { state.occupancy++; state.checkins.push({ code, at: new Date().toISOString() }); }
      json(res, 200, { valid, member: m ? m.name : null });
    });
    return;
  }

  // ---------- statické súbory ----------
  if (url.pathname === "/portal") { res.writeHead(301, { Location: "/portal/" }); return res.end(); } // relatívne cesty v portáli potrebujú „/“ na konci
  const file = path.normalize(path.join(ROOT, url.pathname === "/" ? "index.html" : url.pathname === "/portal/" ? "portal/index.html" : url.pathname));
  // vydáme len index.html, priečinok src/ (appka) a portal/ (web majiteľa) – nikdy .env (API kľúč), server/ ani dáta v server/data
  if (!(file === path.join(ROOT, "index.html") || file === path.join(ROOT, "sw.js") || /^ukazka(-[a-z]+)?\.html$/.test(path.relative(ROOT, file)) || file.startsWith(path.join(ROOT, "src") + path.sep) || file.startsWith(path.join(ROOT, "portal") + path.sep))) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Nenájdené"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
}).listen(PORT, () => console.log(`NEXUS beží na http://localhost:${PORT} · portál majiteľa: http://localhost:${PORT}/portal/` + ({ gemini: " · AI jedlo: Gemini (zadarmo)", claude: " · AI jedlo: Claude" }[provider()] || " · AI jedlo: ukážka (v .env chýba GEMINI_API_KEY)")));
