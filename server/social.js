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
     op: stav · profil · obnov · blok · fol · post · pdel · like · cm · cml · msg · oznam
     op prezyvka {u, n} → {volna, navrhy} (kontrola prezývky, nič neukladá)
   ============================================================ */
const fs = require("fs"), path = require("path");
const J = require("../src/social-jadro.js"); // logika sociálu (spoločná s ukážkou v prehliadači)
const TRV = require("./trvale");
const { over } = require("./overenie");

const FILE = path.join(__dirname, "data", "social.json");
let D = null;
const ulozene = new Map();                     // čo už je v Supabase (kľúč → JSON), nech sa posielajú len zmeny
function dopln(x) {
  x ??= { users: {}, posts: [], dm: {} };
  x.users.fitko ??= { id: "fitko", n: "NEXUS Gym", u: "nexus.gym", fitko: true, fol: [] }; // účet fitka pre oznamy
  if (x.users.fitko.u === "forma.gym") x.users.fitko.u = "nexus.gym"; // prezývka z čias, keď sa appka volala FORMA
  for (const u of Object.values(x.users)) if (u.fol.length && !u.folT) u.folT = 2; // staršie profily bez času zmeny
  return x;
}
const zoSuboru = () => { try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) { return null; } };
// pri štarte: údaje zo Supabase (ak je zapnutý a niečo tam je), inak zo súboru
const pripravene = (async () => {
  if (TRV.zap) try {
    const R = await TRV.citaj("social:");
    if (R.length) {
      const o = { users: {}, posts: [], dm: {} };
      for (const { k, v } of R) { if (k == "social:users") o.users = v; else if (k == "social:dm") o.dm = v; else o.posts.push(v); ulozene.set(k, JSON.stringify(v)); }
      o.posts.sort((a, b) => a.ts - b.ts);
      D = dopln(o); return;
    }
  } catch (e) { console.error("Gym sociál: Supabase sa nepodarilo načítať –", e.message); }
  D = dopln(zoSuboru());
})();
const load = () => D ??= dopln(zoSuboru());

// zápis: hneď do súboru, do Supabase o chvíľu a len zmenené riadky (profily, správy, jednotlivé príspevky)
let tm, bezi = Promise.resolve();
function save() {
  try { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(D)); } catch (e) {}
  if (TRV.zap) { clearTimeout(tm); tm = setTimeout(() => bezi = bezi.then(sync), 600); }
}
async function sync() {
  const rows = [["social:users", D.users], ["social:dm", D.dm], ...D.posts.map(p => ["social:p:" + p.id, p])];
  const zmenene = rows.map(([k, v]) => [k, v, JSON.stringify(v)]).filter(([k, , s]) => ulozene.get(k) !== s);
  const zmazane = [...ulozene.keys()].filter(k => k.startsWith("social:p:") && !D.posts.some(p => "social:p:" + p.id == k));
  try {
    for (const [k, v, s] of zmenene) { await TRV.zapis([[k, v]]); ulozene.set(k, s); }   // po jednom – príspevok s fotkou môže mať ~1 MB
    if (zmazane.length) { await TRV.zmaz(zmazane); zmazane.forEach(k => ulozene.delete(k)); }
  } catch (e) { console.error("Gym sociál: zápis do Supabase zlyhal –", e.message); }
}

// jedna požiadavka: zmena podľa op, potom uloženie a aktuálny stav pre používateľa
function akcia(b) {
  const r = J.akcia(load(), b);
  if (b.op != "stav" && b.op != "prezyvka") save(); // čítanie nič nemení
  return r;
}

// požiadavka z internetu: najprv overiť, že me je naozaj ten, za koho sa vydáva (server/overenie.js)
async function zvonka(b, hlavicka) {
  if (b.op == "prezyvka") return akcia({ op: "prezyvka", me: b.me, u: b.u, n: b.n }); // len kontrola voľnej prezývky, nič súkromné
  const U = () => Object.prototype.hasOwnProperty.call(load().users, b.me) ? load().users[b.me] : null;
  const h = await over(b.me, hlavicka, b.kl, () => U()?.kl);
  const r = akcia(b), u = U();
  if (h && u && !u.kl) { u.kl = h; save(); }
  return r;
}

module.exports = { zvonka, akcia, pripravene, _sync: () => bezi };
