/* ============================================================
   UČENIE AI Z OPRÁV POUŽÍVATEĽOV
   Model Gemini sa nedá „pretrénovať“ (bezplatné API to neumožňuje), ale dá sa učiť
   z príkladov priamo v otázke (in-context learning) a jeho odhady sa dajú kalibrovať:
   • keď používateľ pred zápisom zmení jedlo alebo gramy, appka pošle opravu sem
     (POST /api/jedlo-oprava) → uloží sa do server/data/jedlo-opravy.json
   • pri ďalšej fotke dostane AI zoznam častých zámen („Rizoto → v skutočnosti Cestoviny“)
   • gramy AI sa po odpovedi vynásobia mediánom pomeru skutočné/odhadnuté gramy
     pre danú potravinu (aspoň 3 opravy, najviac ×0,6 až ×1,6)
   Opravy posiela aj samotná appka (DB.aiOpr v telefóne) – nestratia sa ani po reštarte servera.
   ============================================================ */
const fs = require("fs"), path = require("path");
const SUBOR = path.join(__dirname, "data", "jedlo-opravy.json");
let OPRAVY = [];
try { OPRAVY = JSON.parse(fs.readFileSync(SUBOR, "utf8")); } catch (e) {} // súbor ešte nemusí existovať
// skúsenosti z testu na fotkách so známou odpoveďou (scripts/ai-test.js) – sú na GitHube, platia vždy
let SKUSENOSTI = [];
// ai-skusenosti.json = ručne overené z 1. kola, ai-skusenosti-test.json = opakované chyby z veľkého testu (1000 fotiek)
for (const f of ["ai-skusenosti.json", "ai-skusenosti-test.json"])
  try { SKUSENOSTI.push(...JSON.parse(fs.readFileSync(path.join(__dirname, f), "utf8"))); } catch (e) {}

// skontroluje a orezá jednu opravu (z appky môže prísť čokoľvek)
const txt = s => String(s || "").replace(/\s+/g, " ").trim().slice(0, 60);
function cista(o) {
  const x = { ai: txt(o?.ai), ok: txt(o?.ok), gAi: +o?.gAi, g: +o?.g };
  if (!x.ai || !x.ok || !(x.gAi > 0 && x.gAi < 5000) || !(x.g > 0 && x.g < 5000)) return null;
  return x;
}

// uloží opravu od používateľa (najviac 2000 posledných)
function uloz(o) {
  const x = cista(o); if (!x) return false;
  OPRAVY.push({ ...x, t: Date.now() }); OPRAVY = OPRAVY.slice(-2000);
  fs.mkdirSync(path.dirname(SUBOR), { recursive: true });
  fs.writeFile(SUBOR, JSON.stringify(OPRAVY), () => {});
  return true;
}

// všetky opravy = server + tie, ktoré poslal telefón (jeho vlastné)
const vsetky = moje => [...OPRAVY, ...(Array.isArray(moje) ? moje.slice(-60).map(cista).filter(Boolean) : [])];

// text pre AI: časté zámeny jedál (skúsenosti z testu + opravy používateľov, podľa počtu), najviac 60 riadkov
function poucenie(moje) {
  const N = {};
  for (const o of [...SKUSENOSTI, ...vsetky(moje)]) if (o.ai !== o.ok) { const k = o.ai + "→" + o.ok; N[k] = (N[k] || 0) + 1; }
  const L = Object.entries(N).sort((a, b) => b[1] - a[1]).slice(0, 60);
  if (!L.length) return "";
  return "Z testov a opráv používateľov vieme, že si sa už pomýlil takto (pozri sa preto pozornejšie, či nejde o tú druhú potravinu):\n" +
    L.map(([k, n]) => { const [a, b] = k.split("→"); return `- rozpoznal si "${a}", ale v skutočnosti to bolo "${b}" (${n}×)`; }).join("\n");
}

// kalibrácia gramov: medián pomeru (skutočné / odhad AI) pre každú potravinu, len keď AI jedlo trafila
function kalibracia(moje) {
  const R = {};
  for (const o of vsetky(moje)) if (o.ai === o.ok) (R[o.ok] ??= []).push(o.g / o.gAi);
  const K = {};
  for (const [n, a] of Object.entries(R)) if (a.length >= 3) {
    a.sort((x, y) => x - y);
    const m = a.length % 2 ? a[(a.length - 1) / 2] : (a[a.length / 2 - 1] + a[a.length / 2]) / 2;
    K[n] = Math.min(1.6, Math.max(0.6, m));
  }
  return K;
}

module.exports = { uloz, poucenie, kalibracia };
