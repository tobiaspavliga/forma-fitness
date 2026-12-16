/* Stiahne podklady pre scripts/fitka-zoznam.js do priečinka: osm/ (Overpass), ov/raw.json (Overture Places) a weby.json (kontrola webov).
   Použitie (v prázdnom priečinku mimo projektu): npm i hyparquet hyparquet-compressors · node <projekt>/scripts/fitka-data.mjs . 2026-11-18.0 */
import fs from "fs"; import path from "path"; import { createRequire } from "module"; import { pathToFileURL } from "url";
const S = path.resolve(process.argv[2] || "."), REL = process.argv[3] || "2026-11-18.0", rq = createRequire(path.join(S, "x.js"));
const { asyncBufferFromUrl, parquetMetadataAsync, parquetReadObjects, cachedAsyncBuffer } = await import(pathToFileURL(rq.resolve("hyparquet")));
const { compressors } = await import(pathToFileURL(rq.resolve("hyparquet-compressors")));
const { weby } = createRequire(import.meta.url)("./fitka-weby.js");
for (const d of ["osm", "ov"]) fs.mkdirSync(path.join(S, d), { recursive: true });
const cakaj = ms => new Promise(r => setTimeout(r, ms));
// 1) OpenStreetMap – fitká a obce
const SRV = ["https://overpass-api.de/api/interpreter", "https://overpass.private.coffee/api/interpreter", "https://overpass.kumi.systems/api/interpreter"];
for (const K of ["SK", "CZ"]) for (const [m, q] of [
  ["gym", `(nwr["leisure"="fitness_centre"](area.a);nwr["leisure"="sports_centre"]["sport"~"fitness|bodybuilding|weightlifting|crossfit"](area.a);nwr["amenity"="gym"](area.a);nwr["sport"~"crossfit|bodybuilding|powerlifting"](area.a););out center tags meta;`],
  ["obce", `node["place"~"^(city|town|village)$"]["name"](area.a);out;`]]) {
  const f = path.join(S, "osm", `${K}-${m}.json`);
  for (let i = 0; i < 9 && !fs.existsSync(f); i++) { try {
    const r = await fetch(SRV[i % 3], { method: "POST", headers: { "User-Agent": "gym-list-script/1.0", "Content-Type": "application/x-www-form-urlencoded" }, body: "data=" + encodeURIComponent(`[out:json][timeout:280];area["ISO3166-1"="${K}"][admin_level=2]->.a;${q}`) });
    const t = await r.text(); if (r.ok && JSON.parse(t).elements.length) { fs.writeFileSync(f, t); console.log(f) } } catch (e) { console.log("Overpass:", e.message) } if (!fs.existsSync(f)) await cakaj(10000) }
}
// 2) Overture Places – z parquet súborov len skupiny riadkov, ktoré zasahujú do SK/CZ
const B = "https://overturemaps-us-west-2.s3.amazonaws.com/", BB = [12.0, 47.7, 22.6, 51.1], out = [], F = path.join(S, "ov", "raw.json");
if (!fs.existsSync(F)) {
  const x = await (await fetch(B + `?list-type=2&prefix=release/${REL}/theme=places/type=place/`)).text();
  for (const [, k, size] of x.matchAll(/<Key>([^<]+)<\/Key>[\s\S]*?<Size>(\d+)/g)) {
    const file = cachedAsyncBuffer(await asyncBufferFromUrl({ url: B + k, byteLength: +size })), md = await parquetMetadataAsync(file, { initialFetchSize: 4e6 });
    const have = new Set(md.schema.map(s => s.name)), columns = ["id", "bbox", "names", "taxonomy", "basic_category", "confidence", "websites", "emails", "phones", "addresses", "operating_status"].filter(c => have.has(c));
    let r0 = 0; for (const g of md.row_groups) {
      const n = Number(g.num_rows), st = (p, w) => { const s = g.columns.find(c => c.meta_data.path_in_schema.join(".") == p)?.meta_data.statistics; return s?.[w + "_value"] ?? s?.[w] };
      if (st("bbox.xmin", "min") <= BB[2] && st("bbox.xmax", "max") >= BB[0] && st("bbox.ymin", "min") <= BB[3] && st("bbox.ymax", "max") >= BB[1])
        for (const p of await parquetReadObjects({ file, metadata: md, columns, rowStart: r0, rowEnd: r0 + n, compressors }))
          if (/^(SK|CZ)$/.test(p.addresses?.[0]?.country) && (/gym|fitness|sport/i.test(JSON.stringify([p.taxonomy, p.basic_category])) || /gym|fit|posil[oň]v|workout|crossfit|muscle|iron|barbell|power|body/i.test(p.names?.primary || ""))) out.push(p);
      r0 += n }
    console.log(k.slice(-60), out.length);
  }
  fs.writeFileSync(F, JSON.stringify(out, (k, v) => typeof v == "bigint" ? Number(v) : v));
}
// 3) weby kandidátov
const L = []; for (const x of JSON.parse(fs.readFileSync(F, "utf8"))) if (x.taxonomy?.primary == "gym" || /gym|fit|posil|crossfit|workout|barbell|tr[ée]ning|training/i.test(x.names.primary)) L.push((x.websites || [])[0]);
for (const K of ["SK", "CZ"]) for (const e of JSON.parse(fs.readFileSync(path.join(S, "osm", K + "-gym.json"), "utf8")).elements) { const w = e.tags.website || e.tags["contact:website"]; if (w) L.push(/^https?:/.test(w) ? w : "https://" + w) }
const W = path.join(S, "weby.json"), uz = fs.existsSync(W) ? JSON.parse(fs.readFileSync(W, "utf8")) : {};
await weby(L.filter(u => u && !/facebook\.|instagram\.|google\.|youtube\.|linktr/.test(u)), uz, (n, m) => console.log("weby", n, "/", m)); fs.writeFileSync(W, JSON.stringify(uz)); process.exit();
