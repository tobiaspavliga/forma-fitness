/* Pomocník testov: server beží z kópie v dočasnom priečinku, takže sa skutočné údaje (server/data, .env, Supabase)
   nikdy nedotknú. Namiesto Supabase beží malá napodobenina: prihlásenie (token „tok-<id>…“) a tabuľka server_data. */
const { spawn } = require("child_process"), http = require("http"), fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..");
const hmac = (k, s) => crypto.createHmac("sha256", Buffer.from(k, "hex")).update(s).digest("base64url").slice(0, 16);
const token = uid => "tok-" + uid + "-".repeat(20); // over() chce aspoň 20 znakov

function supabase() {
  const S = { riadky: new Map(), chybne: false };
  S.srv = http.createServer((q, r) => {
    let b = ""; q.on("data", c => b += c); q.on("end", () => {
      const u = new URL(q.url, "http://x"), von = (c, d) => { r.writeHead(c, { "Content-Type": "application/json" }); r.end(d === undefined ? "" : JSON.stringify(d)) };
      if (S.chybne) return von(500, {});
      if (u.pathname === "/auth/v1/user") { const m = /^Bearer tok-([a-z0-9]+)-/.exec(q.headers.authorization || ""); return m ? von(200, { id: m[1] }) : von(401, {}) }
      if (u.pathname !== "/rest/v1/server_data") return von(404, {});
      if (q.method === "POST") { for (const x of JSON.parse(b)) S.riadky.set(x.k, x.v); return von(201) }
      const k = u.searchParams.get("k") || "";
      if (q.method === "DELETE") { for (const x of k.match(/"([^"]+)"/g) || []) S.riadky.delete(x.slice(1, -1)); return von(204) }
      const pref = k.replace(/^like\./, "").replace(/\*$/, ""), od = +u.searchParams.get("offset") || 0, po = +u.searchParams.get("limit") || 1000;
      von(200, [...S.riadky].filter(([x]) => x.startsWith(pref)).sort((a, b) => a[0] < b[0] ? -1 : 1).slice(od, od + po).map(([k, v]) => ({ k, v })));
    });
  });
  return new Promise(ok => S.srv.listen(0, "127.0.0.1", () => { S.url = "http://127.0.0.1:" + S.srv.address().port; ok(S) }));
}

async function spusti({ trvale = false, sb } = {}) {
  sb ??= await supabase();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "nexus-test-"));
  fs.cpSync(path.join(ROOT, "server"), path.join(dir, "server"), { recursive: true, filter: f => path.basename(f) !== "data" });
  for (const x of ["src", "portal"]) fs.cpSync(path.join(ROOT, x), path.join(dir, x), { recursive: true, filter: f => fs.statSync(f).isDirectory() || f.endsWith(".js") });
  const port = await new Promise(ok => { const s = http.createServer().listen(0, () => { const p = s.address().port; s.close(() => ok(p)) }) });
  const p = spawn(process.execPath, ["server/server.js"], { cwd: dir, env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, PORT: port, SUPABASE_URL: sb.url, SUPABASE_ANON_KEY: "x", ...(trvale ? { SUPABASE_SERVICE_KEY: "test" } : {}) } });
  let chyby = ""; p.stderr.on("data", d => chyby += d);
  await new Promise((ok, ko) => { p.stdout.once("data", ok); p.once("exit", () => ko(new Error("server sa nespustil: " + chyby))) });
  const url = "http://127.0.0.1:" + port;
  if (trvale && !sb.chybne) for (let i = 0; i < 60; i++) { if ((await (await fetch(url + "/api/health")).json()).portalTrvale) break; await new Promise(r => setTimeout(r, 50)) } // počkaj, kým sa načítajú údaje z databázy
  const T = { url, sb, dir, cookie: "", chyby: () => chyby };
  T.get = async (u, h = {}) => { const r = await fetch(url + u, { headers: h }); return { s: r.status, j: await r.json() } };
  T.post = async (u, b, h = {}) => { const r = await fetch(url + u, { method: "POST", headers: { "Content-Type": "application/json", ...h }, body: JSON.stringify(b) }); return { s: r.status, j: await r.json(), c: (r.headers.get("set-cookie") || "").split(";")[0] } };
  T.akcia = (a, d) => T.post("/api/portal/akcia", { a, d }, { Cookie: T.cookie });
  T.data = async () => (await T.get("/api/portal/data", { Cookie: T.cookie })).j;
  T.fitko = async (navyse = {}) => {
    const r = await T.post("/api/portal/registracia", { meno: "Test Majiteľ", email: "test@example.com", heslo: "Testovacie1", suhlasy: { vop: 1, dpa: 1 }, wallet: "applepay", fitko: { nazov: "Test Fitko", kapacita: 50 }, ...navyse });
    if (!r.j.ok) throw new Error(r.j.error); T.cookie = r.c; const d = await T.data(); T.gym = d.kod; T.plan = d.plany.find(p => p.aktivny && p.app && p.dni >= 30).id; return d;
  };
  T.turniket = async (navyse = {}) => { await T.akcia("turniket.ulozit", { n: "Vchod " + Math.random().toString(36).slice(2, 6), ...navyse }); const t = (await T.data()).turnikety.at(-1); return { ...t, H: { Authorization: "Bearer " + t.kluc } } };
  T.clen = async (meno, { platna = true, karta } = {}) => { await T.akcia("clen.ulozit", { meno, karta }); const c = (await T.data()).clenovia.at(-1); if (platna) await T.akcia("clen.predaj", { id: c.id, planId: T.plan, platba: "karta" }); return c };
  T.kluc = (uid, par) => T.post("/api/app/kluc", { gym: T.gym, par }, uid ? { Authorization: "Bearer " + token(uid) } : {});
  T.sparuj = async (c, uid) => { const p = await T.akcia("clen.parovat", { id: c.id }), r = await T.kluc(uid, p.j.par); if (!r.j.kluc) throw new Error(r.j.error); return { k: r.j.kluc, kod: r.j.clen } };
  T.qr = (m, posun = 0) => { const t = Math.floor(Date.now() / 10000) + posun; return `F2:${T.gym}:${m.kod}:${t}:${hmac(m.k, `Q.${T.gym}.${m.kod}.${t}`)}` };
  T.podpis = m => { const t = Math.floor(Date.now() / 1000); return { kod: m.kod, t, sig: hmac(m.k, `A.${T.gym}.${m.kod}.${t}`) } };
  T.sken = async (t, kod) => (await T.post("/api/turniket/kod", { kod }, t.H)).j;
  let koniec; // dá sa zavolať aj viackrát
  T.stop = () => koniec ??= new Promise(ok => { p.once("exit", ok); p.kill() }).then(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 }));
  return T;
}
module.exports = { spusti, supabase, token, hmac, cakaj: ms => new Promise(r => setTimeout(r, ms)) };
