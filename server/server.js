/* ============================================================
   FORMA – jednoduchý backend bez závislostí (iba Node.js)
   - servíruje frontend (index.html + src/)
   - ukážkové REST API: GET /api/health, GET /api/occupancy, POST /api/checkin
   Spustenie: npm start  →  http://localhost:3000
   V ďalšom kroku sa dá nahradiť Express + Supabase.
   ============================================================ */
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const PORT = process.env.PORT || 3000;
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml" };

// Mock „databáza“ na serveri (v pamäti)
const state = { occupancy: 47, capacity: 90, checkins: [] };
const members = { "FRM-48213-MK": { name: "Marek Novák", until: "2026-12-03" }, "FRM-55102-DR": { name: "Dávid Rusnák", until: "2026-10-21" } };

function json(res, code, data) {
  res.writeHead(code, { "Content-Type": "application/json; charset=utf-8" });
  res.end(JSON.stringify(data));
}

http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");

  // ---------- API ----------
  if (url.pathname === "/api/health") return json(res, 200, { ok: true });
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
  const file = path.normalize(path.join(ROOT, url.pathname === "/" ? "index.html" : url.pathname));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end("Nenájdené"); }
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  });
}).listen(PORT, () => console.log(`FORMA beží na http://localhost:${PORT}`));
