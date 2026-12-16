/* ============================================================
   Build pre mobilnú appku (bez závislostí):
   skopíruje index.html + src/ do priečinka www/,
   ktorý Capacitor zabalí do Android/iOS projektu.
   Spustenie: npm run build
   ============================================================ */
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const OUT = path.join(ROOT, "www");

fs.rmSync(OUT, { recursive: true, force: true });       // vyčisti starý build
fs.mkdirSync(OUT, { recursive: true });
fs.copyFileSync(path.join(ROOT, "index.html"), path.join(OUT, "index.html"));
fs.cpSync(path.join(ROOT, "src"), path.join(OUT, "src"), { recursive: true });
// vysvetlenie pre Health Connect (otvorí ho Android pri povoľovaní údajov z hodiniek)
fs.copyFileSync(path.join(ROOT, "src/privacypolicy.html"), path.join(OUT, "privacypolicy.html"));

console.log("Build hotový → www/");
