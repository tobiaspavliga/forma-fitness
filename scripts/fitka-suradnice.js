/* ============================================================
   SÚRADNICE FITIEK PRE MAPU V REGISTRÁCII PORTÁLU
   Zoznam fitiek je v src/fitka.js (FITKA – overené údaje). Tu im nájdeme polohu na mape:
   1) presný bod fitka v OpenStreetMap (leisure=fitness_centre / sports_centre) s podobným názvom,
   2) inak adresa cez Nominatim (vyhľadávanie OpenStreetMap), 3) inak stred mesta („približne“).
   Výsledok: server/fitka-suradnice.json { id: [lat, lon, "osm" | "adresa" | "mesto"] }.
   Dáta © prispievatelia OpenStreetMap (licencia ODbL). Nominatim: max. 1 požiadavka za sekundu.
   Spustenie: node scripts/fitka-suradnice.js
   ============================================================ */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const UA = { "User-Agent": "FORMA-portal-SOC/1.0 (suradnice fitiek pre mapu)" };
// FITKA z appky (classic skript) – vytiahneme len zoznam, zvyšok súboru (obrazovky appky) sa nespustí naostro
const FITKA = new Function("VIEWS", "ACT", "ST", "esc", fs.readFileSync(path.join(ROOT, "src/fitka.js"), "utf8") + ";return FITKA")({}, {}, {}, s => s);
const MESTO = { SNV: ["Spišská Nová Ves", 48.9446, 20.5615], Poprad: ["Poprad", 49.0590, 20.2977] };
const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();
const SLABE = new Set(["gym", "fitness", "fit", "centrum", "center", "club", "studio", "poprad", "spisska", "nova", "ves", "snv", "a", "the", "co"]);
const tokeny = s => norm(s).split(" ").filter(t => t.length > 1 && !SLABE.has(t));
const pauza = ms => new Promise(r => setTimeout(r, ms));

async function osmFitka() {
  // obe mestá s okolím: [juh, západ, sever, východ]
  const B = [[48.90, 20.50, 48.98, 20.62], [49.02, 20.24, 49.09, 20.36]].map(b => `(${b.join(",")})`);
  const q = `[out:json][timeout:30];(${B.map(b => `nwr["leisure"~"fitness_centre|sports_centre"]${b};nwr["sport"="fitness"]${b};`).join("")});out center tags;`;
  // verejné Overpass servery bývajú preťažené – skúsime viac, pri neúspechu ideme len podľa adries
  for (const srv of ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter", "https://overpass.private.coffee/api/interpreter"]) {
    try {
      const r = await fetch(srv, { method: "POST", headers: { ...UA, "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(q), signal: AbortSignal.timeout(40000) });
      if (!r.ok) { console.log("Overpass", srv, r.status, "– skúšam ďalší"); continue }
      const d = await r.json();
      return d.elements.filter(e => e.tags?.name).map(e => ({ n: e.tags.name, lat: e.lat ?? e.center?.lat, lon: e.lon ?? e.center?.lon }));
    } catch (e) { console.log("Overpass", srv, "neodpovedá – skúšam ďalší") }
  }
  console.log("Overpass nedostupný – polohy len podľa adries"); return [];
}
// adresa bez poznámok v zátvorkách, obchodných centier a poschodí: „Mlynská 2047/39, OC Madaras, SNV“ → „Mlynská 2047/39, Spišská Nová Ves“
function cistaAdresa(f) {
  const casti = f.a.replace(/\([^)]*\)/g, "").split(",").map(s => s.trim()).filter(s => s && !/^(oc|hotel|budova|\d+\. poschodie|hypermarket)/i.test(s) && !/poschodie/i.test(s));
  const ulica = casti.find(s => /\d/.test(s)) || casti[0];
  return { ulica, mesto: MESTO[f.m][0] };
}
async function nominatim(ulica, mesto) {
  const u = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=sk&street=${encodeURIComponent(ulica)}&city=${encodeURIComponent(mesto)}`;
  const r = await fetch(u, { headers: UA }); const d = await r.json(); await pauza(1100);
  return d[0] ? [+(+d[0].lat).toFixed(6), +(+d[0].lon).toFixed(6)] : null;
}
(async () => {
  const OSM = await osmFitka(), out = {}, stat = { osm: 0, adresa: 0, mesto: 0 };
  console.log(`OpenStreetMap: ${OSM.length} fitiek s názvom v okolí SNV a Popradu`);
  const km = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 0.66) * 111; // vzdialenosť v km (stačí približne)
  // 1) adresa každého fitka; s číslom „2047/39“ skúsime aj len orientačné číslo „39“, potom aspoň ulicu
  for (const f of FITKA) {
    const { ulica, mesto } = cistaAdresa(f); let p = await nominatim(ulica, mesto), presnost = /\d/.test(ulica) ? "adresa" : "ulica";
    if (!p && /\d+\/\d+/.test(ulica)) p = await nominatim(ulica.replace(/(\d+)\/(\d+)/, "$2"), mesto);
    if (!p && /\d/.test(ulica)) { p = await nominatim(ulica.replace(/\s*\d.*$/, ""), mesto); presnost = "ulica" }
    out[f.id] = p ? [...p, presnost] : [MESTO[f.m][1], MESTO[f.m][2], "mesto"];
  }
  // 2) spresnenie: bod fitka v OSM so zhodným slovom v názve do 500 m – každý bod dostane len najbližšie fitko
  for (const o of OSM) {
    const k = FITKA.filter(f => out[f.id][2] !== "mesto" && tokeny(f.n.replace(/\(.*\)/, "")).some(x => tokeny(o.n).includes(x)))
      .map(f => ({ f, d: km([o.lat, o.lon], out[f.id]) })).filter(x => x.d < 0.5).sort((a, b) => a.d - b.d)[0];
    if (k) { out[k.f.id] = [+o.lat.toFixed(6), +o.lon.toFixed(6), "osm"]; console.log("OSM bod:", k.f.n, "→", o.n, `(${Math.round(k.d * 1000)} m od adresy)`) }
  }
  for (const f of FITKA) { const x = out[f.id][2]; stat[x] = (stat[x] || 0) + 1; if (x !== "osm") console.log(x.toUpperCase().padEnd(7), f.n) }
  fs.writeFileSync(path.join(ROOT, "server/fitka-suradnice.json"), JSON.stringify({ zdroj: "© prispievatelia OpenStreetMap (ODbL), Nominatim", vytvorene: new Date().toISOString().slice(0, 10), body: out }, null, 1));
  console.log("Hotovo:", stat);
})();
