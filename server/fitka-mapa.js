/* ============================================================
   FITKÁ NA MAPE – výber vlastného fitka pri registrácii do portálu
   Zoznam skutočných fitiek je v src/fitka.js (FITKA – overené z webov fitiek a Google Máp, spravuje appka).
   Súradnice: server/fitka-suradnice.json (vyrába scripts/fitka-suradnice.js z OpenStreetMap).
   Keď si majiteľ vyberie svoje fitko na mape, portál sa mu prispôsobí (prisposob):
   názov, adresa, kontakt, otváracie hodiny, cenník → permanentky, vybavenie, plocha
   a konkurencia v meste (pre AI cenového poradcu).
   ============================================================ */
const fs = require("fs"), path = require("path");
const SUB = path.join(__dirname, "..", "src", "fitka.js"), SUR = path.join(__dirname, "fitka-suradnice.json");
const MESTO_TYP = { SNV: "okresne", Poprad: "okresne" };     // pre cenového poradcu (veľkosť mesta)
const STRED = { SNV: [48.9446, 20.5615], Poprad: [49.0590, 20.2977] };
let C = null, MT = 0;

// FITKA z appky (classic skript) – spustíme ho s prázdnymi VIEWS/ACT a addEventListener/root (v Node nie sú), vrátime len údaje; znova pri zmene súboru
function data() {
  const mt = fs.statSync(SUB).mtimeMs; if (C && mt === MT) return C;
  const x = new Function("VIEWS", "ACT", "ST", "esc", "addEventListener", "root", fs.readFileSync(SUB, "utf8") + ";return { FITKA, MESTA: typeof MESTA !== 'undefined' ? MESTA : {}, OVERENE: typeof FIT_OVERENE !== 'undefined' ? FIT_OVERENE : '' }")({}, {}, {}, s => s, () => {}, { addEventListener() {} });
  let S = {}; try { S = JSON.parse(fs.readFileSync(SUR, "utf8")).body } catch (e) {}
  x.FITKA = x.FITKA.map(f => { const p = S[f.id] || [...(STRED[f.m] || [48.7, 19.7]), "mesto"]; return { ...f, lat: p[0], lon: p[1], presnost: p[2] } });
  C = x; MT = mt; return C;
}
const najdi = id => data().FITKA.find(f => f.id === id);
// zoznam pre mapu (verejný – sú to verejné údaje o fitkách); obsadené = už má účet v NEXUS
function zoznam(gyms) {
  const D = data(), obs = new Set(gyms.map(g => g.fitId).filter(Boolean));
  return { overene: D.OVERENE, zdroj: "Údaje fitiek: oficiálne stránky fitiek a Google Mapy (src/fitka.js). Poloha: © prispievatelia OpenStreetMap.",
    fitka: D.FITKA.map(f => ({ id: f.id, n: f.n, typ: f.typ, m: f.m, mesto: D.MESTA[f.m] || f.m, a: f.a, tel: f.tel || "", mail: f.mail || "", web: f.web || "", hod: f.hod, mes: f.mes, ms: !!f.ms, lat: f.lat, lon: f.lon, presnost: f.presnost, m2: plocha(f), obsadene: obs.has(f.id) })) };
}
// plocha z vybavenia, napr. „Plocha 2000+ m²“ (ak ju fitko uvádza)
const plocha = f => { const m = (f.v || []).join(" ").match(/(\d[\d\s]{1,6})\s*\+?\s*m²/); return m ? +m[1].replace(/\s/g, "") : null };
// „6:00 – 22:00“ → ["06:00","22:00"]; nonstop → celý deň; "" = zatvorené; null = neuvedené (ponechá predvolené)
function hodiny(s, pred) {
  if (s === null || s === undefined) return pred;
  if (s === "") return ["00:00", "00:00"];
  const T = [...String(s).matchAll(/(\d{1,2}):(\d{2})/g)].map(m => `${m[1].padStart(2, "0")}:${m[2]}`);
  if (/nonstop/i.test(s) || T.length < 2) return ["00:00", "23:59"];
  const z = T[T.length - 1] === "24:00" ? "23:59" : T[T.length - 1];
  return [T[0], z];
}
// cenník fitka (["10-vstupová", "42 €", "platí 182 dní"]) → permanentky portálu
function plany(f, novyId) {
  const L = [];
  for (const [n, c, pozn = ""] of f.c || []) {
    const m = String(c).replace(/\s/g, "").match(/(\d+(?:[.,]\d+)?)€/); if (!m) continue;   // „na vyžiadanie“ preskočíme
    if (/mas[áa]ž|uter[áa]k|zámok|skrink|nápoj|šejk|proteín|solári|parkov/i.test(n)) continue;  // služby a tovar nie sú permanentky
    const cena = +m[1].replace(",", "."), t = (n + " " + pozn).toLowerCase(), nz = n.toLowerCase();
    // počet vstupov len z názvu („10-vstupová“, „5 tréningov“) – poznámka „1 vstup denne“ pri mesačnej to nie je
    const vs = /mesačn|ročn/.test(nz) && !/\d+\s*-?\s*vstup/.test(nz) ? 0 : +(nz.match(/(\d+)\s*-?\s*(vstup|tréning|treningov|tréningov)/)?.[1] || 0) || (/jednoraz|denn|^vstup/.test(nz) ? 1 : 0);
    const dniP = +(t.match(/(\d+)\s*dní/)?.[1] || 0) || (/(\d+)\s*mesiac/.test(t) ? +t.match(/(\d+)\s*mesiac/)[1] * 30 : 0);
    const dni = dniP || (/ročn|365/.test(t) ? 365 : vs === 1 ? 1 : vs ? 60 : /polročn|6-mesa/.test(t) ? 180 : /3-mesa|štvrťroč/.test(t) ? 90 : 30);
    L.push({ id: novyId(), n: n.slice(0, 60), cena, dni, vstupy: vs, typ: vs === 1 ? "vstup" : vs ? "vstupova" : dni >= 300 ? "rocna" : "mesacna",
      popis: (pozn || "Z cenníka fitka").slice(0, 160), app: true, aktivny: true, hot: f.mes != null && cena === f.mes && !vs });
  }
  return L;
}
// nové fitko z mapy: prevezme overené údaje
function prisposob(g, f, novyId) {
  const D = data();
  Object.assign(g, { fitId: f.id, nazov: f.n.slice(0, 60), mesto: D.MESTA[f.m] || f.m, adresa: f.a.slice(0, 100), tel: (f.tel || "").slice(0, 20), web: f.web || "", lat: f.lat, lon: f.lon,
    multisport: !!f.ms, typFitka: f.typ || "", vybavenie: (f.v || []).slice(0, 20), mestoTyp: MESTO_TYP[f.m] || "okresne" });
  if (f.mail) g.email = f.mail;
  g.nast.otv = g.nast.otv.map((o, i) => hodiny(f.hod?.[i], o));
  const P = plany(f, novyId); if (P.length) { g.plany = P; g.cennikZdroj = `Cenník prevzatý z webu fitka (overené ${D.OVERENE}) – skontrolujte ho.` }
  // konkurencia: ostatné fitká v meste podľa vzdialenosti (mesačná cena, ak ju poznáme)
  const km = (a, b) => Math.round(Math.hypot(a.lat - b.lat, (a.lon - b.lon) * 0.66) * 111 * 10) / 10;
  g.konkurencia = D.FITKA.filter(x => x.id !== f.id && x.m === f.m).map(x => ({ id: x.id, n: x.n, cena: x.mes || null, km: km(f, x) })).sort((a, b) => a.km - b.km).slice(0, 12);
  return g;
}
module.exports = { zoznam, najdi, prisposob, plocha };
