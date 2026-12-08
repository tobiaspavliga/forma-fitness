/* ============================================================
   GYM SOCIÁL – skutoční používatelia appky a oznamy fitka
   Všetko je uložené na serveri, takže príspevok, ktorý pridám ja, hneď uvidí aj kamarát
   na svojom telefóne (aj na webe). Žiadni vymyslení ľudia – len tí, čo appku používajú,
   a účet fitka „fitko“, ktorý píše oznamy z portálu majiteľa.
   Uloženie: súbor server/data/social.json + trvalo v Supabase (server/trvale.js), lebo
   bezplatný Render po reštarte disk zmaže. Pri štarte sa číta najprv Supabase.
   Súkromie stráži SERVER (nie appka): split, tréningy, zoznam sledovaných a správy
   pošle len pri vzájomnom sledovaní (alebo ak má človek verejný účet).
   API (jedna adresa, pole op = čo sa má urobiť):
   POST /api/social {op, me, …} → odpoveď je vždy aktuálny stav pre používateľa me
     op: stav · profil · obnov · blok · fol · post · pdel · like · cm · cml · msg · cit (prečítané) · srdce · oznam
     op foto {o} → {img} fotka zo správy · op push {odber} → upozornenia na správy (server/push.js)
     op prezyvka {u, n} → {volna, navrhy} (kontrola prezývky, nič neukladá)
   ============================================================ */
const fs = require("fs"), path = require("path");
const J = require("../src/social-jadro.js"); // logika sociálu (spoločná s ukážkou v prehliadači)
const TRV = require("./trvale");
const { over } = require("./overenie");
const PUSH = require("./push");

const FILE = path.join(__dirname, "data", "social.json"), FOTO = path.join(__dirname, "data", "foto");
let D = null, nacitane = !TRV.zap;             // nacitane = údaje zo Supabase sú v pamäti; dovtedy sa do nej NIČ nezapisuje
const ulozene = new Map();                     // čo už je v Supabase (kľúč → JSON), nech sa posielajú len zmeny
function dopln(x) {
  x ??= { users: {}, posts: [], dm: {} };
  x.users.fitko ??= { id: "fitko", n: "NEXUS Gym", u: "nexus.gym", fitko: true, fol: [] }; // účet fitka pre oznamy
  if (x.users.fitko.u === "forma.gym") x.users.fitko.u = "nexus.gym"; // prezývka z čias, keď sa appka volala FORMA
  for (const u of Object.values(x.users)) if (u.fol.length && !u.folT) u.folT = 2; // staršie profily bez času zmeny
  x.vapid ??= PUSH.novyKluc();                 // kľúč servera na upozornenia (server/push.js)
  return x;
}
const zoSuboru = () => { try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) { return null; } };

/* --- trvalé uloženie ---
   Každý človek, konverzácia aj príspevok má VLASTNÝ riadok (social:u:<id>, social:d:<a|b>, social:p:<id>). Nikto sa nikdy
   nemaže, ani keď appku roky neotvorí. Staršie verzie mali všetkých v jednom riadku (social:users, social:dm) – keď ho
   server nestihol načítať, prepísal ho takmer prázdnym. Staré riadky už len čítame a ľudí z nich presunieme. */
async function zoSupabase() {
  const R = await TRV.citaj("social:"), o = { users: {}, posts: [], dm: {} }, stare = {};
  for (const { k, v } of R) {
    if (k == "social:users" || k == "social:dm") { stare[k] = v; continue; }
    ulozene.set(k, JSON.stringify(v));
    if (k.startsWith("social:u:")) o.users[k.slice(9)] = v; else if (k.startsWith("social:d:")) o.dm[k.slice(9)] = v;
    else if (k.startsWith("social:p:")) o.posts.push(v); else if (k == "social:vapid") o.vapid = v;
  }
  for (const [id, u] of Object.entries(stare["social:users"] || {})) o.users[id] ??= u;
  for (const [k, L] of Object.entries(stare["social:dm"] || {})) o.dm[k] ??= L;
  return o;
}
// spojí databázu s tým, čo medzitým pribudlo v pamäti (server bežal, kým sa Supabase nedala načítať)
function spoj(o, z) {
  for (const [id, u] of Object.entries(z.users)) if (!o.users[id] || (u.folT || 0) > (o.users[id].folT || 0)) o.users[id] = { ...o.users[id], ...u };
  for (const [k, L] of Object.entries(z.dm)) { const S = o.dm[k] ??= []; for (const m of L) if (!S.some(x => x.f == m.f && x.ts == m.ts && x.t == m.t)) S.push(m); S.sort((a, b) => a.ts - b.ts); }
  for (const p of z.posts) if (!o.posts.some(x => x.id == p.id)) o.posts.push(p);
  o.posts.sort((a, b) => a.ts - b.ts); return o;
}
const cakaj = ms => new Promise(r => setTimeout(r, ms));
async function nacitaj() {
  const o = await zoSupabase(); D = dopln(spoj(o, D || { users: {}, posts: [], dm: {} })); nacitane = true; save();
}
// pri štarte: niekoľko pokusov o Supabase; keď nejde, server beží zo súboru a skúša to ďalej každých 30 s
const pripravene = (async () => {
  if (TRV.zap) for (const t of [0, 1000, 3000, 6000]) { await cakaj(t); try { return await nacitaj(); } catch (e) { console.error("Gym sociál: Supabase sa nepodarilo načítať –", e.message); } }
  D = dopln(zoSuboru());
  if (TRV.zap) { const t = setInterval(() => nacitaj().then(() => clearInterval(t), () => {}), 30000); t.unref(); }
})();
const load = () => D ??= dopln(zoSuboru());

// zápis: hneď do súboru, do Supabase o chvíľu a len zmenené riadky
let tm, bezi = Promise.resolve();
function save() {
  try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE + ".tmp", JSON.stringify(D)); fs.renameSync(FILE + ".tmp", FILE); } catch (e) {} // cez pomocný súbor – pád uprostred zápisu nič nepokazí
  planuj(600);
}
function planuj(ms) { if (TRV.zap && nacitane) { clearTimeout(tm); tm = setTimeout(() => bezi = bezi.then(sync), ms); } }
async function sync() {
  const rows = [["social:vapid", D.vapid], ...Object.entries(D.users).map(([id, u]) => ["social:u:" + id, u]), ...Object.entries(D.dm).map(([k, L]) => ["social:d:" + k, L]), ...D.posts.map(p => ["social:p:" + p.id, p])];
  const zmenene = rows.map(([k, v]) => [k, v, JSON.stringify(v)]).filter(([k, , s]) => ulozene.get(k) !== s);
  const jest = new Set(D.posts.map(p => "social:p:" + p.id)), zmazane = [...ulozene.keys()].filter(k => k.startsWith("social:p:") && !jest.has(k)); // mažú sa len príspevky
  try {
    while (zmenene.length) { // malé riadky spolu, príspevok s fotkou (~1 MB) samostatne
      const d = [zmenene.shift()]; let n = d[0][2].length;
      while (zmenene.length && d.length < 100 && n + zmenene[0][2].length < 5e5) { n += zmenene[0][2].length; d.push(zmenene.shift()); }
      await TRV.zapis(d); for (const [k, , s] of d) ulozene.set(k, s);
    }
    if (zmazane.length) { await TRV.zmaz(zmazane); zmazane.forEach(k => ulozene.delete(k)); }
  } catch (e) { console.error("Gym sociál: zápis do Supabase zlyhal –", e.message); planuj(20000); } // skúsi sa znova
}
// Render pri novej verzii server vypne (SIGTERM) → posledné zmeny ešte stihneme uložiť
process.once("SIGTERM", () => { clearTimeout(tm); const von = () => process.exit(0); setTimeout(von, 8000).unref(); (TRV.zap && nacitane && D ? bezi.then(sync) : Promise.resolve()).then(von, von); });

/* --- fotky v správach: nie sú v hlavných dátach (boli by veľké), každá má vlastný súbor a riadok socfoto:<id> --- */
const fotky = new Map();                       // posledných 60 v pamäti
const fotoPamat = (id, v) => { fotky.set(id, v); if (fotky.size > 60) fotky.delete(fotky.keys().next().value); return v; };
function fotoUloz() {
  for (const [id, v] of Object.entries(D.foto || {})) {
    fotoPamat(id, v);
    if (TRV.zap) TRV.zapis([["socfoto:" + id, v]]).catch(() => setTimeout(() => TRV.zapis([["socfoto:" + id, v]]).catch(() => {}), 15000));
    else try { fs.mkdirSync(FOTO, { recursive: true }); fs.writeFileSync(path.join(FOTO, id + ".json"), JSON.stringify(v)); } catch (e) {}
  }
  delete D.foto;
}
async function fotoCitaj(id) {
  if (!/^[a-z0-9]{6,30}$/.test(id)) return null;
  if (fotky.has(id)) return fotky.get(id);
  let v = null; try { v = TRV.zap ? await TRV.riadok("socfoto:" + id) : JSON.parse(fs.readFileSync(path.join(FOTO, id + ".json"), "utf8")); } catch (e) {}
  return v ? fotoPamat(id, v) : null;
}

// jedna požiadavka: zmena podľa op, potom uloženie a aktuálny stav pre používateľa
const CITANIE = ["stav", "prezyvka", "foto"];  // tieto nič nemenia
// zmazaný účet (op „zmaz“): jeho riadky social:u / social:d a fotky zo správ zmiznú aj v Supabase; keď to zlyhá, skúsi sa pri ďalšej požiadavke
function zmazRiadky() {
  const k = D.zmaz; delete D.zmaz;
  for (const x of k) if (x.startsWith("socfoto:")) { fotky.delete(x.slice(8)); try { fs.unlinkSync(path.join(FOTO, x.slice(8) + ".json")); } catch (e) {} }
  if (TRV.zap) bezi = bezi.then(() => TRV.zmaz(k)).then(() => k.forEach(x => ulozene.delete(x)),
    e => { console.error("Gym sociál: zmazanie účtu v Supabase zlyhalo –", e.message); (D.zmaz ??= []).push(...k); });
}
function akcia(b) {
  const r = J.akcia(load(), b);
  if (D.foto) fotoUloz();
  if (D.zmaz) zmazRiadky();
  if (!CITANIE.includes(b.op)) save();
  if (r.me) r.vk = D.vapid.pub;                // verejný kľúč na zapnutie upozornení
  return r;
}

// upozornenie príjemcovi správy na všetky jeho zariadenia (aj keď má appku zatvorenú)
async function upozorni(od, b) {
  const A = D.users[od], B = D.users[b.id]; if (!B?.push?.length) return;
  const t = b.img ? "📷 Poslal(a) fotku" : b.s ? "Poslal(a) nálepku" : String(b.t || "").slice(0, 140);
  const ok = await Promise.all(B.push.map(o => PUSH.posli(o, { t: A.u, b: t, id: od }, D.vapid)));
  if (ok.includes(false)) { B.push = B.push.filter((_, i) => ok[i] !== false); save(); } // odber, ktorý už neplatí
}

// požiadavka z internetu: najprv overiť, že me je naozaj ten, za koho sa vydáva (server/overenie.js)
async function zvonka(b, hlavicka) {
  if (b.op == "prezyvka") return akcia({ op: "prezyvka", me: b.me, u: b.u, n: b.n }); // len kontrola voľnej prezývky, nič súkromné
  const U = () => Object.prototype.hasOwnProperty.call(load().users, b.me) ? load().users[b.me] : null;
  const h = await over(b.me, hlavicka, b.kl, () => U()?.kl);
  if (b.op == "foto") { const id = String(b.o || ""), v = await fotoCitaj(id); return { img: v && v.k.split("|").includes(b.me) ? v.img : "" }; } // fotku dostanú len tí dvaja z chatu
  if (b.op == "push") { // zapnutie / vypnutie upozornení na tomto zariadení
    const M = U(), o = PUSH.odber(b.odber); if (!M) throw Object.assign(new Error("Profil neexistuje"), { code: 404 });
    if (o) { for (const x of Object.values(D.users)) if (x.push) x.push = x.push.filter(y => y.e != o.e); // zariadenie patrí práve jednému účtu
      if (!b.von) M.push = [...(M.push || []), o].slice(-5); save(); }
    return { ok: !!o };
  }
  const r = akcia(b), u = U();
  if (h && u && !u.kl) { u.kl = h; save(); }
  if (b.op == "msg") upozorni(b.me, b).catch(() => {});
  return r;
}
const stavServera = () => ({ trvale: TRV.zap && nacitane, ludi: D ? Object.keys(D.users).length - 1 : 0 }); // pre /api/health

module.exports = { zvonka, akcia, pripravene, stavServera, _sync: () => bezi };
