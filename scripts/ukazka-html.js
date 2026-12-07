/* ============================================================
   Vyrobí ukazka.html z index.html – ukážka appky NEXUS v M GYM Fitness Madaras
   (rovnaká appka, navyše src/social-jadro.js + src/ukazka-api.js na začiatku a src/ukazka.js pred main.js).
   Spustenie po každej zmene index.html:  node scripts/ukazka-html.js
   ============================================================ */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), nl = s => s.replace(/\r\n/g, "\n");
let h = nl(fs.readFileSync(path.join(ROOT, "index.html"), "utf8"));
const nahrad = (a, b) => { if (!h.includes(a)) throw new Error("V index.html chýba: " + a); h = h.replace(a, b) };
nahrad("<title>NEXUS – fitness platforma (SOČ)</title>", "<title>NEXUS – ukážka · M GYM Fitness Madaras</title>\n<!-- VYGENEROVANÉ zo súboru index.html (node scripts/ukazka-html.js) – neupravuj ručne -->");
nahrad('<meta name="apple-mobile-web-app-title" content="NEXUS">', '<meta name="apple-mobile-web-app-title" content="NEXUS ukážka">');
// vlastný manifest: ikona na ploche otvorí ukazka.html, nie bežnú appku (start_url)
nahrad('<link rel="manifest" href="src/manifest.json">', '<link rel="manifest" href="src/manifest-ukazka.json">');
nahrad("SOČ · ukážka platformy</span>", "Ukážka · M GYM Fitness Madaras</span>");
// ukážka: zapnúť M GYM vždy a vlastné úložisko (ukazka-api.js je už v index.html, tam sa zapne len pre účet M GYM)
nahrad('<script src="src/config.js"></script>', '<script src="src/config.js"></script>\n<script>window.NEXUS_UKAZKA = true; window.NEXUS_KLUC = "nexus.ukazka.v1"</script>');
nahrad('<script src="src/mgym.js"></script>\n', ""); // účet M GYM do ukážky nepatrí
nahrad('<script src="src/main.js"></script>', '<script src="src/ukazka.js"></script>\n<script src="src/main.js"></script>');
fs.writeFileSync(path.join(ROOT, "ukazka.html"), h);
console.log("Hotovo → ukazka.html");
