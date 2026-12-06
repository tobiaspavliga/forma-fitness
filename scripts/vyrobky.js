/* ============================================================
   DATABÁZA ZNAČKOVÝCH VÝROBKOV – stiahnutie z Open Food Facts (licencia ODbL, openfoodfacts.org)
   Všetky výrobky predávané na Slovensku a v Česku + najobľúbenejšie športové a raňajkové výrobky
   (proteíny, proteínové tyčinky, kaše, vločky, cereálie, nápoje…) → src/vyrobky.json.
   Appka v nich hľadá okamžite a bez internetu (src/produkty.js), Open Food Facts naživo len doplní zvyšok.
   Riadok: [kód, názov, značka, balenie, kcal, bielkoviny, sacharidy, tuky, vláknina, cukry, soľ, kofeín mg, porcia g, obrázok]
   Spustenie: node scripts/vyrobky.js   (trvá desiatky minút – Open Food Facts dovolí ~10 hľadaní za minútu)
   ============================================================ */
const fs = require("fs"), path = require("path");
const UA = { "User-Agent": "NEXUS-SOC/1.0 (student school project; https://github.com/tobiaspavliga/forma-fitness)" };
const POLIA = "code,product_name,product_name_sk,product_name_cs,product_name_en,brands,quantity,serving_quantity,nutriments,image_front_small_url";
// [dopyt, najviac výrobkov] – krajiny celé, kategórie len najobľúbenejšie (podľa počtu naskenovaní)
const DOPYTY = [
  ['countries:"en:slovakia"', 10000], ['countries:"en:czech-republic"', 10000],
  ...["protein-bars", "protein-powders", "whey-proteins", "protein-shakes", "protein-puddings", "protein-yogurts", "dietary-supplements-for-bodybuilding",
      "porridges", "rice-puddings", "oat-flakes", "rolled-oats", "mueslis", "granola", "breakfast-cereals", "cereal-bars", "muesli-bars",
      "energy-drinks", "sports-drinks", "isotonic-drinks", "skyrs", "greek-style-yogurts", "fruit-yogurts", "quarks", "cottage-cheeses",
      "rice-cakes", "peanut-butters", "nut-butters", "chocolates", "biscuits", "wafers", "chips-and-fries", "sodas", "fruit-juices",
      "iced-teas", "plant-based-milks", "high-protein-foods"].map(c => [`categories:"en:${c}"`, 1500])];

const cislo = v => v == null || isNaN(+v) ? 0 : Math.round(+v * 10) / 10;
const meno = h => (h.product_name_sk || h.product_name_cs || h.product_name || h.product_name_en || "").replace(/\s+/g, " ").trim();
const znacka = b => (Array.isArray(b) ? b[0] || "" : String(b || "").split(",")[0]).replace(/^[a-z]{2}:/, "").trim().replace(/^./, c => c.toUpperCase());
// z adresy obrázka stačí koniec (napr. „front_sk.14“) – zvyšok sa dá poskladať z kódu (src/produkty.js)
const obr = u => (String(u || "").match(/\/(front_[a-z]{2}\.\d+)\.\d+\.jpg$/) || [])[1] || "";

function riadok(h) {
  const N = h.nutriments || {}, n = meno(h);
  const kcal = N["energy-kcal_100g"] ?? (N["energy-kj_100g"] ?? N["energy_100g"]) / 4.184;
  if (!n || !h.code || kcal == null || isNaN(kcal) || kcal > 950) return null; // bez názvu alebo energie výrobok nepoužijeme
  const caf = N.caffeine_100g == null ? 0 : (+N.caffeine_100g < 2 ? +N.caffeine_100g * 1000 : +N.caffeine_100g); // g → mg
  return [h.code, n.slice(0, 90), znacka(h.brands).slice(0, 40), String(h.quantity || "").slice(0, 20), Math.round(kcal),
    cislo(N.proteins_100g), cislo(N.carbohydrates_100g), cislo(N.fat_100g), cislo(N.fiber_100g), cislo(N.sugars_100g), cislo(N.salt_100g),
    Math.round(caf), +h.serving_quantity > 0 ? Math.round(+h.serving_quantity) : 0, obr(h.image_front_small_url)];
}

const cakaj = ms => new Promise(o => setTimeout(o, ms));
async function strana(q, p) {
  for (let pokus = 0; pokus < 5; pokus++) {
    const r = await fetch(`https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&page_size=100&page=${p}&sort_by=-unique_scans_n&fields=${POLIA}`, { headers: UA }).catch(() => null);
    if (r?.ok) return r.json();
    console.log(`  ${r?.status || "sieť"} – čakám minútu`); await cakaj(60000);
  }
  return { hits: [] };
}

(async () => {
  const SUBOR = path.join(__dirname, "..", "src", "vyrobky.json");
  const M = new Map(); // kód → riadok (bez duplicít)
  for (const [q, max] of DOPYTY) {
    let p = 1, pocet = 0;
    for (;;) {
      const d = await strana(q, p);
      for (const h of d.hits || []) { const r = riadok(h); if (r && !M.has(r[0])) { M.set(r[0], r); pocet++; } }
      if (!d.hits?.length || p >= (d.page_count || 1) || p * 100 >= max) break;
      p++; await cakaj(6500); // ~9 dopytov za minútu
    }
    console.log(`${q}: +${pocet} (spolu ${M.size})`);
    fs.writeFileSync(SUBOR, JSON.stringify({ zdroj: "Open Food Facts (ODbL)", r: [...M.values()] })); // priebežne
    await cakaj(6500);
  }
  console.log(`Hotovo: ${M.size} výrobkov → src/vyrobky.json (${Math.round(fs.statSync(SUBOR).size / 1024)} kB)`);
})();
