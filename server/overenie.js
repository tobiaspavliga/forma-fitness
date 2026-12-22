/* ============================================================
   OVERENIE TOTOŽNOSTI pre Gym sociál – bez neho by si hocikto s cudzím id prečítal cudzie správy
   • účet NEXUS (id = UUID zo Supabase): appka pošle prihlasovací token (Authorization: Bearer …), server sa
     Supabase opýta, komu patrí, a výsledok si 5 minút pamätá (v pamäti len odtlačok tokenu)
   • telefón bez účtu (id „u…“): tajný kľúč telefónu – prvý, kto id použije, ho vlastní; ukladá sa len odtlačok
   • „fitko“ píše len portál majiteľa priamo na serveri (nie cez túto adresu)
   ============================================================ */
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const cfg = (() => { try { return fs.readFileSync(path.join(__dirname, "../src/config.js"), "utf8"); } catch (e) { return ""; } })(); // verejný kľúč je v appke
const URL_ = process.env.SUPABASE_URL || (cfg.match(/https:\/\/[\w.-]+\.supabase\.co/) || [""])[0];
const KEY = process.env.SUPABASE_ANON_KEY || (cfg.match(/["'`](sb_publishable_[\w-]+|eyJ[\w-]+\.[\w-]+\.[\w-]+)["'`]/) || [])[1] || "";
const chyba = (m, code) => Object.assign(new Error(m), { code });
const hash = x => crypto.createHash("sha256").update(x).digest("hex");
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const pamat = new Map(); // odtlačok tokenu → {id, do}

async function ktoJe(token) {
  const h = hash(token), m = pamat.get(h);
  if (m && m.do > Date.now()) return m.id;
  let r; try { r = await fetch(URL_ + "/auth/v1/user", { headers: { apikey: KEY, Authorization: "Bearer " + token }, signal: AbortSignal.timeout(8000) }); }
  catch (e) { throw chyba("Prihlásenie sa teraz nedá overiť, skús to o chvíľu", 503); }
  if (r.status >= 500) throw chyba("Prihlásenie sa teraz nedá overiť, skús to o chvíľu", 503);
  const id = r.ok ? (await r.json()).id : "";
  if (pamat.size > 5000) pamat.clear();
  if (id) pamat.set(h, { id, do: Date.now() + 3e5 });
  return id;
}
/* vráti odtlačok kľúča telefónu (pri id „u…“) alebo "" (účet); pri nesúlade vyhodí chybu 401. maKl(id) = uložený odtlačok */
async function over(me, hlavicka, kl, maKl) {
  if (typeof me != "string") throw chyba("Chýba používateľ", 400);
  if (UUID.test(me)) {
    const t = /^Bearer (\S{20,4000})$/.exec(hlavicka || "")?.[1];
    if (!t || (await ktoJe(t)) !== me) throw chyba("Prihlás sa znova – prihlásenie vypršalo", 401);
    return "";
  }
  if (!/^u[a-z0-9]{8,40}$/.test(me)) throw chyba("Neznámy používateľ", 401);
  if (typeof kl != "string" || !/^[\w-]{20,80}$/.test(kl)) throw chyba("Aktualizuj appku, aby Gym sociál fungoval", 401);
  const h = hash(kl), m = maKl(me);
  if (m && m !== h) throw chyba("Tento profil patrí inému telefónu", 401);
  return h;
}
// prihlásený účet z hlavičky požiadavky (kľúč na vstup a nákup vo fitku) → id účtu, inak chyba 401
async function zPoziadavky(req) {
  const t = /^Bearer (\S{20,4000})$/.exec(req.headers.authorization || "")?.[1], id = t && await ktoJe(t);
  if (!id) throw chyba("Najprv sa v appke prihlás do svojho účtu", 401);
  return id;
}
module.exports = { over, zPoziadavky };
