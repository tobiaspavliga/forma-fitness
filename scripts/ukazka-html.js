/* ============================================================
   Vyrobí ukážky appky NEXUS vo fitkách z index.html:
     ukazka.html           – M GYM Fitness Madaras (Spišská Nová Ves)
     ukazka-tatragym.html  – TATRA GYM (Poprad)
     ukazka-century.html   – Century Gym (Spišská Nová Ves)
   (rovnaká appka, navyše window.NEXUS_FITKO = id fitka zo src/ukazka-api.js a src/ukazka.js pred main.js).
   Spustenie po každej zmene index.html:  node scripts/ukazka-html.js
   ============================================================ */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), nl = s => s.replace(/\r\n/g, "\n");
const FITKA = [
  { id: "mgym", n: "M GYM Fitness Madaras", kratko: "M GYM", subor: "ukazka.html", kluc: "nexus.ukazka.v1", manifest: "manifest-ukazka.json" },
  { id: "tatragym", n: "TATRA GYM Poprad", kratko: "TATRA GYM", subor: "ukazka-tatragym.html", kluc: "nexus.ukazka.tatragym.v1", manifest: "manifest-ukazka-tatragym.json" },
  { id: "century", n: "Century Gym Spišská Nová Ves", kratko: "Century Gym", subor: "ukazka-century.html", kluc: "nexus.ukazka.century.v1", manifest: "manifest-ukazka-century.json" },
];
const zdroj = nl(fs.readFileSync(path.join(ROOT, "index.html"), "utf8"));
for (const F of FITKA) {
  let h = zdroj;
  const nahrad = (a, b) => { if (!h.includes(a)) throw new Error("V index.html chýba: " + a); h = h.replace(a, b) };
  nahrad("<title>NEXUS – fitness platforma (SOČ)</title>", `<title>NEXUS – ukážka · ${F.n}</title>\n<!-- VYGENEROVANÉ zo súboru index.html (node scripts/ukazka-html.js) – neupravuj ručne -->`);
  nahrad('<meta name="apple-mobile-web-app-title" content="NEXUS">', `<meta name="apple-mobile-web-app-title" content="${F.kratko}">`);
  // vlastný manifest: ikona na ploche otvorí túto ukážku, nie bežnú appku (start_url)
  nahrad('<link rel="manifest" href="src/manifest.json">', `<link rel="manifest" href="src/${F.manifest}">`);
  nahrad("SOČ · ukážka platformy</span>", `Ukážka · ${F.n}</span>`);
  // ukážka: fitko zapnuté vždy a vlastné úložisko (ukazka-api.js je už v index.html, tam sa zapne len pre účet fitka)
  nahrad('<script src="src/config.js"></script>', `<script src="src/config.js"></script>\n<script>window.NEXUS_UKAZKA = true; window.NEXUS_FITKO = "${F.id}"; window.NEXUS_KLUC = "${F.kluc}"</script>`);
  nahrad('<script src="src/mgym.js"></script>\n', ""); // účty fitiek do ukážky nepatria
  nahrad('<script src="src/main.js"></script>', '<script src="src/ukazka.js"></script>\n<script src="src/main.js"></script>');
  fs.writeFileSync(path.join(ROOT, F.subor), h);
  // manifest ukážky (ikona na ploche)
  const m = JSON.parse(fs.readFileSync(path.join(ROOT, "src", "manifest-ukazka.json"), "utf8"));
  Object.assign(m, { id: "../" + F.subor, start_url: "../" + F.subor, name: "NEXUS – ukážka " + F.kratko, short_name: F.kratko, description: "Ukážka appky NEXUS pre " + F.n });
  fs.writeFileSync(path.join(ROOT, "src", F.manifest), JSON.stringify(m, null, 2).replace(/\{\n\s+("src"[^}]*)\n\s+\}/g, (_, x) => "{ " + x.replace(/\n\s+/g, " ") + " }") + "\n");
  console.log("Hotovo → " + F.subor);
}
