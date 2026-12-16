/* ============================================================
   PRODUKTY KOMUNITY – čiarové kódy, ktoré používatelia pridali sami
   Keď sa naskenovaný kód nenájde ani v našej databáze, ani v Open Food Facts,
   používateľ produkt pomenuje, odfotí a zapíše hodnoty z etikety (na 100 g).
   Uloží sa tu na serveri (server/data/produkty.json), takže ho hneď vidia všetci.
   API:
   GET  /api/produkty   → zoznam produktov
   POST /api/produkty   → nový produkt {kod, n, k, p, s, f, su, fi, sa, g, img, by}
   V ostrej verzii: tabuľka v Supabase namiesto súboru.
   ============================================================ */
const fs = require("fs"), path = require("path");
const FILE = path.join(__dirname, "data", "produkty.json");
const chyba = (msg, code) => Object.assign(new Error(msg), { code });
const r1 = x => Math.round(x * 10) / 10;

let DB = null;
const load = () => DB ??= (() => { try { return JSON.parse(fs.readFileSync(FILE, "utf8")); } catch (e) { return []; } })();
const save = () => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(DB)); };

const zoznam = () => load();

function pridaj(b) {
  const kod = String(b.kod || "").replace(/\D/g, ""), n = String(b.n || "").trim().slice(0, 80);
  if (!/^\d{6,14}$/.test(kod)) throw chyba("Neplatný čiarový kód", 400);
  if (n.length < 2) throw chyba("Zadaj názov produktu", 400);
  const k = +b.k;
  if (!(k >= 0 && k <= 900)) throw chyba("Kalórie na 100 g musia byť 0 – 900", 400);
  // fotka: zmenšený JPEG z appky (data URL), max. ~400 kB
  const img = typeof b.img == "string" && /^data:image\/jpeg;base64,/.test(b.img) && b.img.length < 6e5 ? b.img : "";
  if (!img) throw chyba("Pridaj fotku produktu", 400);
  const num = (x, max) => Math.min(max, Math.max(0, r1(+x || 0)));
  if (load().some(p => p.kod == kod)) throw chyba("Produkt s týmto kódom už niekto pridal", 409);
  const p = { kod, n, c: "Produkty komunity", k: Math.round(k), p: num(b.p, 100), s: num(b.s, 100), f: num(b.f, 100), su: num(b.su, 100),
    fi: num(b.fi, 100), sa: num(b.sa, 100), g: Math.round(num(b.g, 2000)) || 100, ml: b.ml === true, img, by: String(b.by || "").slice(0, 40), at: new Date().toISOString().slice(0, 10) };
  DB.push(p); save();
  return p;
}
module.exports = { zoznam, pridaj };
