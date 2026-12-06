/* ============================================================
   Obrázky jedál a suplementov z Wikipédie – vyrobí src/potraviny-obr.js
   Ku každej potravine (pole „w“ = názov článku na anglickej Wikipédii) nájde hlavný
   obrázok článku. Berieme len voľne licencované obrázky (pilicense=free, Wikimedia Commons),
   ukladáme iba ich adresu – appka ich načíta z upload.wikimedia.org.
   Spustenie: node scripts/obrazky.js
   ============================================================ */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
// načítame zoznam potravín z našej appky (src/potraviny.js je obyčajný skript)
const src = f => fs.readFileSync(path.join(ROOT, "src", f), "utf8");
const POTR = new Function(src("potraviny.js") + ";" + src("kofein.js") + ";return POTR")(); // aj kofeínové nápoje
// suplementy (src/suplementy.js) – stačí nám zoznam SUPL, zvyšok súboru potrebuje appku, preto len po „const supF“
const SUPL = new Function(src("suplementy.js").split("const supF")[0] + ";return SUPL")();
const all = [...new Set([...POTR, ...SUPL].map(p => p.w).filter(Boolean))];
const titles = all.filter(t => !t.startsWith("File:"));   // články Wikipédie
const files = all.filter(t => t.startsWith("File:"));     // konkrétne fotky z Wikimedia Commons (suplementy)

(async () => {
  const out = {};
  for (let i = 0; i < titles.length; i += 50) { // Wikipédia povolí max. 50 článkov naraz
    const part = titles.slice(i, i + 50);
    const url = "https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&redirects=1&prop=pageimages&pilicense=free&pithumbsize=240&titles=" + encodeURIComponent(part.join("|"));
    let d;
    for (let pokus = 1; !d; pokus++) { // pri odmietnutí (priveľa požiadaviek) počkáme a skúsime znova
      await new Promise(ok => setTimeout(ok, pokus * 3000));
      const r = await fetch(url, { headers: { "User-Agent": "NEXUS-skolsky-projekt/1.0" } });
      if (r.ok) d = await r.json(); else if (pokus >= 5) throw new Error("Wikipédia neodpovedá: " + r.status);
    }
    // Wikipédia môže názov upraviť (normalized) alebo presmerovať (redirects) – spätne nájdeme pôvodný názov
    const back = {}; for (const x of [...(d.query.normalized || []), ...(d.query.redirects || [])]) back[x.to] = back[x.from] || x.from;
    for (const p of d.query.pages) if (p.thumbnail) { let t = p.title; while (back[t]) { out[t] = p.thumbnail.source; t = back[t]; } out[t] = p.thumbnail.source; }
  }
  // fotky z Commons: náhľad 240 px (všetky súbory na Commons majú voľnú licenciu)
  for (let i = 0; i < files.length; i += 50) {
    const url = "https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&prop=imageinfo&iiprop=url&iiurlwidth=240&titles=" + encodeURIComponent(files.slice(i, i + 50).join("|"));
    let d; for (let pokus = 1; !d; pokus++) { await new Promise(ok => setTimeout(ok, pokus * 3000));
      const r = await fetch(url, { headers: { "User-Agent": "NEXUS-skolsky-projekt/1.0" } }); if (r.ok) d = await r.json(); else if (pokus >= 5) throw new Error("Commons neodpovedá: " + r.status); }
    const back = {}; for (const x of d.query.normalized || []) back[x.to] = x.from;
    for (const p of d.query.pages) if (p.imageinfo) out[back[p.title] || p.title] = p.imageinfo[0].thumburl;
  }
  // ručne vybrané fotky pre konkrétne potraviny (scripts/obrazky-vyber.json, kľúč = názov v appke):
  // "File:…" = fotka z Wikimedia Commons, https://images.openfoodfacts.org/… = fotka produktu z Open Food Facts (CC BY-SA)
  const VYB = JSON.parse(fs.readFileSync(path.join(__dirname, "obrazky-vyber.json"), "utf8")); delete VYB._;
  const vyb = {}, subory = [...new Set(Object.values(VYB).filter(v => v.startsWith("File:")))];
  for (let i = 0; i < subory.length; i += 50) {
    const url = "https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2&prop=imageinfo&iiprop=url&iiurlwidth=320&titles=" + encodeURIComponent(subory.slice(i, i + 50).join("|"));
    let d; for (let pokus = 1; !d; pokus++) { await new Promise(ok => setTimeout(ok, pokus * 2000));
      const r = await fetch(url, { headers: { "User-Agent": "NEXUS-skolsky-projekt/1.0" } }); if (r.ok) d = await r.json(); else if (pokus >= 5) throw new Error("Commons neodpovedá: " + r.status); }
    const back = {}; for (const x of d.query.normalized || []) back[x.to] = x.from;
    for (const p of d.query.pages) if (p.imageinfo) vyb[back[p.title] || p.title] = p.imageinfo[0].thumburl;
  }
  for (const [n, v] of Object.entries(VYB)) { const u = v.startsWith("File:") ? vyb[v] : v; if (u) out["#" + n] = u; else console.log("nenájdené:", n, v); }
  const miss = all.filter(t => !out[t]);
  const keep = Object.fromEntries([...all.filter(t => out[t]).map(t => [t, out[t]]), ...Object.keys(out).filter(k => k[0] == "#").map(k => [k.slice(1), out[k]])]);
  fs.writeFileSync(path.join(ROOT, "src", "potraviny-obr.js"), `/* Obrázky potravín z Wikipédie / Wikimedia Commons (voľné licencie) – vygenerované skriptom scripts/obrazky.js.
   Kľúč = názov potraviny v appke (ručne vybraná fotka, scripts/obrazky-vyber.json) alebo názov článku na anglickej Wikipédii (pole „w“), hodnota = adresa náhľadu. */
const POBR=${JSON.stringify(keep, null, 0)};
`);
  console.log(`obrázky: ${Object.keys(keep).length}/${all.length}`, miss.length ? "\nchýba: " + miss.join(", ") : "");
})();
