/* ============================================================
   GYM SOCIÁL – skutoční používatelia appky a oznamy fitka
   Všetko je uložené na serveri (server/data/social.json), takže príspevok, ktorý pridám ja,
   hneď uvidí aj kamarát na svojom telefóne. Žiadni vymyslení ľudia – len tí, čo appku používajú,
   a účet fitka „fitko“, ktorý píše oznamy z portálu majiteľa.
   Súkromie stráži SERVER (nie appka): split, tréningy, zoznam sledovaných a správy
   pošle len pri vzájomnom sledovaní.
   API (jedna adresa, pole op = čo sa má urobiť):
   POST /api/social {op, me, …} → odpoveď je vždy aktuálny stav pre používateľa me
     op: stav · profil · fol · post · pdel · like · cm · cml · msg · oznam
     op prezyvka {u, n} → {volna, navrhy} (kontrola prezývky, nič neukladá)
   V ostrej verzii: tabuľky v Supabase a používateľ overený prihlásením (auth.uid()).
   ============================================================ */
const fs = require("fs"), path = require("path");
const J = require("../src/social-jadro.js"); // logika sociálu (spoločná s ukážkou v prehliadači)

const FILE = path.join(__dirname, "data", "social.json");
let D = null;
function load() {
  if (D) return D;
  try { D = JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) { D = { users: {}, posts: [], dm: {} }; }
  D.users.fitko ??= { id: "fitko", n: "NEXUS Gym", u: "nexus.gym", fitko: true, fol: [] }; // účet fitka pre oznamy
  if (D.users.fitko.u === "forma.gym") D.users.fitko.u = "nexus.gym"; // prezývka z čias, keď sa appka volala FORMA
  return D;
}
const save = () => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(D)); };

// jedna požiadavka: zmena podľa op, potom uloženie a aktuálny stav pre používateľa
function akcia(b) {
  const r = J.akcia(load(), b);
  if (b.op != "stav" && b.op != "prezyvka") save(); // čítanie nič nemení
  return r;
}

module.exports = { akcia };
