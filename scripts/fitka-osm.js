/* ============================================================
   VŠETKY FITKÁ NA SLOVENSKU A V ČESKU Z OPENSTREETMAP
   Overpass API: leisure=fitness_centre (a športové centrá so sport=fitness) v SK a CZ.
   Z každého fitka berieme len to, čo je v OSM zapísané: názov, adresu, polohu,
   otváracie hodiny (opening_hours), telefón, web, e-mail. Čo chýba, appka ukáže ako „neuvedené“.
   Mesto bez adresy = najbližšia obec (place=city|town|village) z OSM.
   Výsledok: src/fitka-osm.js – const FITKA_OSM = [[id, názov, krajina, mesto, adresa, lat, lon, hodiny, tel, web, mail], …]
   Dáta © prispievatelia OpenStreetMap, licencia ODbL (uvedené v appke pod zoznamom).
   Spustenie: node scripts/fitka-osm.js
   ============================================================ */
const fs = require("fs"), path = require("path");
const OUT = path.join(__dirname, "..", "src", "fitka-osm.js");
const UA = { "User-Agent": "NEXUS-SOC/1.0 (zoznam fitiek)", "Content-Type": "application/x-www-form-urlencoded" };
const SRV = ["https://overpass-api.de/api/interpreter"];

async function overpass(q) {
  for (let pokus = 0; pokus < 4; pokus++) for (const s of SRV) {
    try {
      const r = await fetch(s, { method: "POST", headers: UA, body: "data=" + encodeURIComponent(q), signal: AbortSignal.timeout(300000) });
      if (r.ok) return (await r.json()).elements;
      console.log("Overpass", r.status, "– skúšam znova");
    } catch (e) { console.log("Overpass chyba:", e.message) }
    await new Promise(r => setTimeout(r, 15000));
  }
  throw new Error("Overpass neodpovedá");
}
const oblast = k => `area["ISO3166-1"="${k}"][admin_level=2]->.a;`;

(async () => {
  const out = [];
  for (const K of ["SK", "CZ"]) {
    const fit = await overpass(`[out:json][timeout:280];${oblast(K)}(nwr["leisure"="fitness_centre"](area.a);nwr["leisure"="sports_centre"]["sport"~"fitness"](area.a););out center tags;`);
    const obce = (await overpass(`[out:json][timeout:280];${oblast(K)}node["place"~"^(city|town|village)$"]["name"](area.a);out;`))
      .map(o => [o.lat, o.lon, o.tags.name]);
    console.log(K, fit.length, "fitiek,", obce.length, "obcí");
    // mriežka 0,1° na rýchle hľadanie najbližšej obce
    const M = {}, kl = (a, b) => Math.floor(a * 10) + ":" + Math.floor(b * 10);
    for (const o of obce) (M[kl(o[0], o[1])] ??= []).push(o);
    const najblizsia = (la, lo) => {
      let best = null, bd = 1e9;
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++)
        for (const o of M[kl(la + i / 10, lo + j / 10)] || []) { const d = (o[0] - la) ** 2 + ((o[1] - lo) * 0.66) ** 2; if (d < bd) { bd = d; best = o[2] } }
      return best || "";
    };
    for (const e of fit) {
      const t = e.tags || {}, n = (t.name || t.brand || "").trim();
      if (!n) continue;                                                   // fitko bez názvu sa nedá nájsť
      const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon;
      if (la == null) continue;
      const mesto = t["addr:city"] || t["addr:place"] || najblizsia(la, lo);
      const ulica = t["addr:street"] || t["addr:place"] || "", cislo = t["addr:housenumber"] || t["addr:conscriptionnumber"] || "";
      const adresa = [[ulica, cislo].filter(Boolean).join(" "), mesto].filter(Boolean).join(", ");
      const web = t.website || t["contact:website"] || "", tel = (t.phone || t["contact:phone"] || "").split(";")[0].replace(/\s+/g, "");
      out.push([e.type[0] + e.id, n, K, mesto, adresa, +la.toFixed(5), +lo.toFixed(5), t.opening_hours || "", tel,
        web && !/^https?:/.test(web) ? "https://" + web : web, t.email || t["contact:email"] || ""]);
    }
  }
  out.sort((a, b) => a[1].localeCompare(b[1], "sk"));
  fs.writeFileSync(OUT, `/* Fitká SK a CZ z OpenStreetMap (© prispievatelia OpenStreetMap, ODbL), stiahnuté ${new Date().toLocaleDateString("sk-SK")} skriptom scripts/fitka-osm.js.
   Riadok: [id OSM, názov, krajina, mesto, adresa, lat, lon, otváracie hodiny (formát OSM), telefón, web, e-mail] – prázdne = v OSM neuvedené. */
const FITKA_OSM_DATUM = "${new Date().toLocaleDateString("sk-SK").replace(/\. /g, ". ")}";
const FITKA_OSM = [\n${out.map(r => JSON.stringify(r)).join(",\n")}\n];\n`);
  console.log("Zapísané", out.length, "fitiek →", OUT);
})();
