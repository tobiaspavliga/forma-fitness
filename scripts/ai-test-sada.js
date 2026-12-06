/* ============================================================
   TESTOVACIA SADA ~1000 FOTIEK JEDÁL SO ZNÁMOU ODPOVEĎOU
   Ku každej potravine z appky (src/potraviny.js) nájde na Wikimedia Commons (voľné licencie)
   niekoľko fotiek podľa anglického názvu článku (pole „w“) → scripts/ai-test/sada.json.
   Prvá fotka je tá z appky (src/potraviny-obr.js), ďalšie z vyhľadávania na Commons.
   Fotky z vyhľadávania nemusia byť vždy presné – preto sa učí len z chýb, ktoré sa opakujú (ai-test.js).
   Spustenie: node scripts/ai-test-sada.js [počet fotiek na jedlo, predvolene 4]
   ============================================================ */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const src = f => fs.readFileSync(path.join(ROOT, "src", f), "utf8");
const [POTR, POBR] = new Function(src("potraviny.js") + ";" + src("kofein.js") + ";" + src("potraviny-obr.js") + ";return [POTR,POBR]")();
const NA_JEDLO = +process.argv[2] || 4;
const UA = { "User-Agent": "NEXUS-SOC-food-test/1.0 (student school project; https://github.com/tobiaspavliga/forma-fitness)" };
// kategórie, ktoré sa podľa fotky rozpoznať nedajú (značkové nápoje, prášky, olej, múka…)
const BEZ = ["Energetické nápoje", "Predtréningovky", "Iontové nápoje", "Doplnky výživy", "Varenie a pečenie", "Alkoholické nápoje", "Alternatívy mlieka a mäsa", "Káva, čaj a kofeín"];

// jedlá s rovnakou fotkou/článkom tvoria skupinu – všetky názvy v nej sú správna odpoveď
const SK = {};
for (const p of POTR) if (!BEZ.includes(p.c)) { const k = p.w || p.n; (SK[k] ??= { w: p.w, mena: [], kat: p.c, u: POBR[p.n] || POBR[p.w] }).mena.push(p.n); }
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

async function hladaj(q, n) {
  const u = "https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=" + (n + 4) +
    "&prop=imageinfo&iiprop=url|mime&iiurlwidth=500&gsrsearch=" + encodeURIComponent(q + " filetype:bitmap");
  const d = await (await fetch(u, { headers: UA })).json().catch(() => ({}));
  return Object.values(d.query?.pages || {}).sort((a, b) => a.index - b.index)
    .map(p => p.imageinfo?.[0]).filter(i => i && /jpeg|png|webp/.test(i.mime)).map(i => i.thumburl || i.url);
}

(async () => {
  const S = Object.values(SK).sort((a, b) => hash(a.mena[0]) - hash(b.mena[0])), V = [];
  for (let i = 0; i < S.length; i++) {
    const s = S[i], mnozina = i < 40 ? "kontrola" : "trening"; // prvých 40 jedál AI pri učení nikdy nevidí
    const U = [...new Set([s.u, ...await hladaj(s.w || s.mena[0], NA_JEDLO)].filter(Boolean))].slice(0, NA_JEDLO);
    for (const u of U) V.push({ u, mena: s.mena, kat: s.kat, mnozina });
    process.stdout.write(`\r${i + 1}/${S.length} jedál · ${V.length} fotiek`);
    await new Promise(o => setTimeout(o, 300)); // šetrne k Wikimedia API
  }
  fs.mkdirSync(path.join(__dirname, "ai-test"), { recursive: true });
  fs.writeFileSync(path.join(__dirname, "ai-test", "sada.json"), JSON.stringify(V, null, 1));
  console.log(`\nHotovo: ${V.length} fotiek → scripts/ai-test/sada.json`);
})();
