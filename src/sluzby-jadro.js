/* ============================================================
   SLUŽBY FITKA A REZERVÁCIE – JADRO (spoločné pre server aj ukážku v prehliadači)
   Čisté funkcie bez súborov a siete (rovnako ako social-jadro.js):
   • server/sluzby.js ich volá s fitkom g z portálu majiteľa (server/data/portal.json)
   • ukážka M GYM (src/ukazka-api.js) s dátami v pamäti prehliadača
   Čo fitko ponúka, nastavuje majiteľ v portáli (sekcia Rezervácie a služby, Rozvrh lekcií):
   g.lekcie     = skupinové lekcie v týždennom rozvrhu {id, n, z (id trénera), den 0 = Po … 6 = Ne, cas "HH:MM", min, kap, sala}
   g.sluzby     = služby na termín {id, typ: trener | masaz | ine, n, popis, min, cena, z (kto ju robí), dni [0–6], od, do, aktivna}
   g.rezervacie = {id, typ: lekcia | sluzba, ref (id lekcie / služby), n, d "YYYY-MM-DD", cas, min, z, tr (meno),
                   c (id člena), meno, kod, cena, stav: ok | zrusena, prisiel, zapl, t (kedy vznikla), kto: app | recepcia}
   g.nast.storno = do koľkých hodín pred začiatkom sa dá rezervácia zrušiť v appke (potom už len cez recepciu)
   ============================================================ */
(function () {
const DNI = 7;    // appka ukazuje 7 dní dopredu
const MAX = 6;    // člen môže mať naraz najviac 6 budúcich rezervácií (nikto si nezablokuje celý týždeň trénera)
const PRED = 30;  // na službu sa dá objednať najskôr 30 minút vopred
const TYPY = { trener: "Osobný tréner", masaz: "Masáž", ine: "Ďalšie služby" };
const chyba = (msg, code = 400) => Object.assign(new Error(msg), { code });
const iso = (t = Date.now()) => { const d = new Date(t); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) };
const plus = (d, n) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return iso(x) };
const wd = d => (new Date(d + "T12:00:00").getDay() + 6) % 7;          // deň v týždni, 0 = pondelok
const min = c => +c.slice(0, 2) * 60 + +c.slice(3, 5);                  // "18:30" → 1110 minút
const hhmm = m => String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
const kedy = (d, c) => new Date(`${d}T${c}:00`).getTime();               // začiatok termínu v ms (miestny čas)
const prekryv = (a, am, b, bm) => a < b + bm && b < a + am;             // dva časové úseky (v minútach) sa prekrývajú
const zoznamy = g => { g.lekcie ??= []; g.sluzby ??= []; g.rezervacie ??= []; g.nast ??= {}; g.nast.storno ??= 2; return g };
const platne = g => g.rezervacie.filter(r => r.stav !== "zrusena");
const naLekcii = (g, id, d) => platne(g).filter(r => r.typ === "lekcia" && r.ref === id && r.d === d).length;

// je tréner / masér voľný? Prekáža mu iná rezervácia aj skupinová lekcia, ktorú v tom čase vedie.
// Služba bez konkrétneho človeka (z = "") sa nesmie prekrývať len sama so sebou.
function volny(g, s, d, m, dl) {
  if (platne(g).some(r => r.typ === "sluzba" && r.d === d && (s.z ? r.z === s.z : r.ref === s.id) && prekryv(m, dl, min(r.cas), r.min))) return false;
  return !(s.z && g.lekcie.some(l => l.z === s.z && l.den === wd(d) && prekryv(m, dl, min(l.cas), l.min)));
}
// termíny služby v daný deň: [["09:00", voľný?], …] od začiatku do konca času služby, krok = dĺžka (najviac 60 min)
function terminy(g, s, d, now = Date.now()) {
  if (!s.aktivna || !s.dni.includes(wd(d))) return [];
  const L = [], krok = Math.min(s.min, 60);
  for (let m = min(s.od); m + s.min <= min(s.do); m += krok) {
    const c = hhmm(m); if (kedy(d, c) < now + PRED * 6e4) continue; // príliš skoro / už bolo
    L.push([c, volny(g, s, d, m, s.min)]);
  }
  return L;
}

/* ponuka pre appku: lekcie a služby na 7 dní + moje rezervácie (c = id člena, ak sa preukázal podpisom) */
function ponuka(g, c, menoZ, now = Date.now()) {
  zoznamy(g); const dnes = iso(now), dni = Array.from({ length: DNI }, (_, i) => plus(dnes, i)), P = platne(g);
  const lekcie = [];
  for (const d of dni) for (const l of g.lekcie.filter(l => l.den === wd(d)).sort((a, b) => a.cas.localeCompare(b.cas))) {
    if (kedy(d, l.cas) <= now) continue; // začatá lekcia sa už nedá rezervovať
    lekcie.push({ id: l.id, d, cas: l.cas, n: l.n, min: l.min, kap: l.kap, obs: naLekcii(g, l.id, d), sala: l.sala || "", tr: menoZ(l.z),
      moja: !!c && P.some(r => r.typ === "lekcia" && r.ref === l.id && r.d === d && r.c === c) });
  }
  const sluzby = g.sluzby.filter(s => s.aktivna).map(s => ({ id: s.id, typ: s.typ, n: s.n, popis: s.popis || "", min: s.min, cena: s.cena, tr: menoZ(s.z),
    t: Object.fromEntries(dni.map(d => [d, terminy(g, s, d, now)])) }));
  const moje = !c ? [] : P.filter(r => r.c === c && kedy(r.d, r.cas) + r.min * 6e4 > now).sort((a, b) => kedy(a.d, a.cas) - kedy(b.d, b.cas))
    .map(({ id, typ, styp, ref, n, d, cas, min, tr, cena, sala, zapl }) => ({ id, typ, styp: styp || "lekcia", ref, n, d, cas, min, tr, cena, sala, zapl }));
  return { dni, storno: g.nast.storno, typy: TYPY, lekcie, sluzby, moje };
}

/* nová rezervácia: b = {typ: lekcia | sluzba, id, d, cas}, c = člen {id, meno, kod}
   o = {menoZ, novyId, platnaPerm (má platnú permanentku), kto: app | recepcia, now} */
function rezervuj(g, c, b, o) {
  zoznamy(g); const now = o.now || Date.now(), d = String(b.d || ""), dnes = iso(now), P = platne(g);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d < dnes || d > plus(dnes, DNI - 1)) throw chyba("Rezervovať sa dá na najbližších 7 dní");
  if (P.filter(r => r.c === c.id && kedy(r.d, r.cas) > now).length >= MAX) throw chyba(`Naraz môžeš mať najviac ${MAX} rezervácií`, 409);
  let r;
  if (b.typ === "lekcia") {
    const l = g.lekcie.find(l => l.id === b.id && l.den === wd(d)); if (!l) throw chyba("Táto lekcia v ten deň nie je", 404);
    if (kedy(d, l.cas) <= now) throw chyba("Lekcia už začala");
    if (!o.platnaPerm) throw chyba("Na lekcie sa prihlasuje s platnou permanentkou – kúp si ju na Domove", 403);
    if (P.some(r => r.typ === "lekcia" && r.ref === l.id && r.d === d && r.c === c.id)) throw chyba("Na túto lekciu už si prihlásený", 409);
    if (naLekcii(g, l.id, d) >= l.kap) throw chyba("Lekcia je už plná", 409);
    r = { typ: "lekcia", ref: l.id, n: l.n, cas: l.cas, min: l.min, z: l.z || "", sala: l.sala || "", cena: 0 }; // lekcie sú v cene permanentky
  } else {
    const s = g.sluzby.find(s => s.id === b.id && s.aktivna); if (!s) throw chyba("Táto služba sa už neponúka", 404);
    const t = terminy(g, s, d, now).find(t => t[0] === b.cas);
    if (!t) throw chyba("Tento čas sa nedá rezervovať");
    if (!t[1]) throw chyba("Tento termín už niekto obsadil – vyber iný", 409);
    r = { typ: "sluzba", styp: s.typ, ref: s.id, n: s.n, cas: b.cas, min: s.min, z: s.z || "", sala: "", cena: s.cena };
  }
  const x = { id: o.novyId(), ...r, d, tr: o.menoZ(r.z), c: c.id, meno: c.meno, kod: c.kod, stav: "ok", prisiel: false, zapl: !r.cena, t: now, kto: o.kto || "app" };
  // staré zrušené rezervácie netreba držať (len posledných 60 dní)
  g.rezervacie = g.rezervacie.filter(z => z.stav !== "zrusena" || z.d >= plus(dnes, -60));
  g.rezervacie.push(x); return x;
}

/* zrušenie: člen len svoju a najneskôr g.nast.storno hodín pred začiatkom; recepcia kedykoľvek */
function zrus(g, c, id, o = {}) {
  zoznamy(g); const now = o.now || Date.now();
  const r = g.rezervacie.find(r => r.id === id && r.stav !== "zrusena" && (o.recepcia || r.c === c.id));
  if (!r) throw chyba("Rezervácia neexistuje", 404);
  if (!o.recepcia && kedy(r.d, r.cas) - now < g.nast.storno * 36e5) throw chyba(`V appke sa dá zrušiť najneskôr ${g.nast.storno} h pred začiatkom – zavolaj na recepciu`, 409);
  Object.assign(r, { stav: "zrusena", zrus: now, zrusKto: o.recepcia ? "recepcia" : "člen" });
  return r;
}

const X = { DNI, MAX, TYPY, iso, plus, wd, min, hhmm, kedy, zoznamy, platne, naLekcii, terminy, ponuka, rezervuj, zrus };
if (typeof module == "object" && module.exports) module.exports = X; else window.SLJ = X; // Node (server) alebo prehliadač
})();
