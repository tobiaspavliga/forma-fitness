/* ============================================================
   GYM SOCIÁL – skutoční používatelia appky a oznamy fitka
   Všetko je uložené na serveri (server/data/social.json), takže príspevok, ktorý pridám ja,
   hneď uvidí aj kamarát na svojom telefóne. Žiadni vymyslení ľudia – len tí, čo appku používajú,
   a účet fitka „fitko“, ktorý píše oznamy z dashboardu majiteľa.
   Súkromie stráži SERVER (nie appka): split, tréningy, zoznam sledovaných a správy
   pošle len pri vzájomnom sledovaní.
   API (jedna adresa, pole op = čo sa má urobiť):
   POST /api/social {op, me, …} → odpoveď je vždy aktuálny stav pre používateľa me
     op: stav · profil · fol · post · pdel · like · cm · cml · msg · oznam
   V ostrej verzii: tabuľky v Supabase a používateľ overený prihlásením (auth.uid()).
   ============================================================ */
const fs = require("fs"), path = require("path");

const FILE = path.join(__dirname, "data", "social.json");
const VO_FITKU = 2 * 36e5;                                     // „vo fitku“ ešte 2 hodiny po vstupe turniketom
const s = (x, n) => String(x ?? "").trim().slice(0, n);       // orezaný text
const chyba = (msg, code) => Object.assign(new Error(msg), { code });
const kluc = (a, b) => [a, b].sort().join("|");              // konverzácia dvoch ľudí
// obrázok: len zmenšená fotka z appky (JPEG do 1,5 MB) alebo https odkaz (profilovka z Google/Supabase)
const obr = x => typeof x == "string" && (/^data:image\/jpeg;base64,[\w+/=]+$/.test(x) && x.length < 2e6 || /^https:\/\/\S+$/.test(x) && x.length < 600) ? x : "";

let D = null;
function load() {
  if (D) return D;
  try { D = JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) { D = { users: {}, posts: [], dm: {} }; }
  D.users.fitko ??= { id: "fitko", n: "FORMA Gym", u: "forma.gym", fitko: true, fol: [] }; // účet fitka pre oznamy
  return D;
}
const save = () => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(D)); };

/* stav pre používateľa me: ľudia, feed (ja + koho sledujem + oznamy fitka), moje správy */
function stav(me) {
  const d = load(), M = d.users[me];
  const iF = id => M.fol.includes(id), fM = id => !!d.users[id]?.fol.includes(me), mut = id => id == me || iF(id) && fM(id);
  const fl = id => Object.values(d.users).filter(u => u.fol.includes(id)).map(u => u.id); // kto ho sleduje
  const pub = u => ({ id: u.id, n: u.n, u: u.u, img: u.img || "", fitko: !!u.fitko,
    gym: Date.now() - (u.gymTs || 0) < VO_FITKU, note: u.id == me || iF(u.id) ? u.note || "" : "", fme: fM(u.id),
    nfo: u.fol.length, nfl: fl(u.id).length,
    ...(mut(u.id) ? { fol: u.fol, fl: fl(u.id), split: u.split || null, tr: u.tr || [] } : { fol: [], fl: [] }) });
  const vidim = new Set([me, "fitko", ...M.fol]);
  const feed = d.posts.filter(p => vidim.has(p.uid)).sort((a, b) => b.ts - a.ts).slice(0, 100).map(p => ({ ...p,
    liked: p.likes.includes(me), likes: p.likes.length, lb: p.likes.find(x => x != me && iF(x)) || "",
    cm: p.cm.map(c => ({ ...c, liked: c.likes.includes(me), likes: c.likes.length })) }));
  const dm = {};
  for (const k in d.dm) { const [a, b] = k.split("|"); if (a == me || b == me) dm[a == me ? b : a] = d.dm[k].map(x => ({ m: x.f == me ? 1 : 0, t: x.t, ts: x.ts, p: x.p })); }
  return { me: pub(M), users: Object.values(d.users).filter(u => u.id != me).map(pub), feed, dm };
}

function akcia(b) {
  const d = load(), me = s(b.me, 64);
  if (!/^[\w-]{5,64}$/.test(me)) throw chyba("Chýba používateľ", 400);
  let M = d.users[me];
  if (b.op == "profil") {                                    // založenie / úprava môjho profilu
    M ??= d.users[me] = { id: me, fol: [] };
    if (!M.fitko) {
      let u = s(b.u, 24).toLowerCase().replace(/[^a-z0-9._]/g, "") || "clen";
      while (Object.values(d.users).some(x => x.id != me && x.u == u)) u += Math.floor(Math.random() * 10); // prezývka musí byť jedinečná
      Object.assign(M, { n: s(b.n, 40) || u, u, img: obr(b.img), note: s(b.note, 60),
        split: b.split && typeof b.split == "object" ? Object.fromEntries(Object.entries(b.split).slice(0, 7).map(([k, v]) => [s(k, 3), s(v, 30)])) : null,
        tr: Array.isArray(b.tr) ? b.tr.slice(0, 5).map(t => [s(t[0], 20), s(t[1], 30), s(t[2], 60)]) : [] });
    }
    if (b.vstup) M.gymTs = Date.now();                       // pípnutie turniketu
  } else if (!M) throw chyba("Profil neexistuje", 404);
  else if (b.op == "fol") {                                   // sledovať / prestať sledovať
    const id = s(b.id, 64);
    if (!d.users[id] || id == me) throw chyba("Neznámy používateľ", 404);
    M.fol = M.fol.includes(id) ? M.fol.filter(x => x != id) : [...M.fol, id];
  } else if (b.op == "post" || b.op == "oznam") {             // nový príspevok; oznam = príspevok fitka (z dashboardu)
    if (b.op == "oznam" && me != "fitko") throw chyba("Oznamy píše len fitko", 403); // ostrá verzia: overí sa prihlásenie majiteľa
    const txt = s(b.txt, b.op == "oznam" ? 500 : 200), img = obr(b.img), uid = me;
    if (b.op == "post" ? !img : !txt) throw chyba(b.op == "post" ? "Príspevok musí mať fotku" : "Napíš text oznamu", 400); // text bez fotky = poznámka
    d.posts.push({ id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), uid, txt, w: s(b.w, 40), img, ts: Date.now(), likes: [], cm: [], sh: 0 });
  } else if (b.op == "msg") {                                 // správa – len pri vzájomnom sledovaní
    const to = s(b.id, 64), t = s(b.t, 500);
    if (!t || !d.users[to] || !M.fol.includes(to) || !d.users[to].fol.includes(me)) throw chyba("Písať si môžete len pri vzájomnom sledovaní", 403);
    (d.dm[kluc(me, to)] ??= []).push({ f: me, t, ts: Date.now(), p: s(b.p, 40) || undefined });
    const p = b.p && d.posts.find(p => p.id == b.p); if (p) p.sh++;   // zdieľaný príspevok
  } else if (b.op != "stav") {                                // akcie s príspevkom
    const p = d.posts.find(p => p.id == b.id);
    if (!p) throw chyba("Príspevok už neexistuje", 404);
    const prepni = (L, x) => L.includes(x) ? L.splice(L.indexOf(x), 1) : L.push(x);
    if (b.op == "pdel") { if (p.uid != me) throw chyba("Nie je to tvoj príspevok", 403); d.posts.splice(d.posts.indexOf(p), 1); }
    else if (b.op == "like") prepni(p.likes, me);
    else if (b.op == "cm") { const t = s(b.t, 200); if (t) p.cm.push({ uid: me, t, ts: Date.now(), likes: [] }); }
    else if (b.op == "cml") { const c = p.cm[+b.j]; if (c) prepni(c.likes, me); }
    else throw chyba("Neznáma akcia", 400);
  }
  if (b.op != "stav") save();
  return stav(me);
}

module.exports = { akcia };
