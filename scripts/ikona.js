/* =========================================================
   node scripts/ikona.js – z assets/icon.html (SVG) vyrobí všetky ikony appky:
   web (src/ikony), zdroj (assets), Android (mipmap-*) aj iOS (AppIcon) + splash screeny (Android drawable-*, iOS Splash).
   Veľkosti berie z existujúcich súborov, takže netreba nič vypisovať ručne.
   Potrebuje: npm i --no-save sharp
   ========================================================= */
const fs = require("fs"), path = require("path"), sharp = require("sharp");
const ROOT = path.join(__dirname, "..");
const svg = Buffer.from(fs.readFileSync(path.join(ROOT, "assets/icon.html"), "utf8").match(/<svg[\s\S]*<\/svg>/)[0]);

// maska: zaoblený štvorec (Android ic_launcher) alebo kruh (ic_launcher_round)
const maska = (n, kruh) => Buffer.from(`<svg width="${n}" height="${n}" xmlns="http://www.w3.org/2000/svg">${kruh
  ? `<circle cx="${n / 2}" cy="${n / 2}" r="${n / 2}"/>` : `<rect width="${n}" height="${n}" rx="${n * .18}"/>`}</svg>`);

async function urob(subor, typ) {
  const n = (await sharp(fs.readFileSync(subor)).metadata()).width;          // veľkosť podľa starého súboru
  let img = sharp(svg, { density: 72 * n / 1024 * 4 }).resize(n, n);
  if (typ) img = sharp(await img.png().toBuffer()).composite([{ input: maska(n, typ == "kruh"), blend: "dest-in" }]);
  fs.writeFileSync(subor, await img.png().toBuffer());
  console.log("✓", path.relative(ROOT, subor), n + "×" + n);
}

(async () => {
  for (const f of ["assets/icon-only.png", "assets/logo.png", "src/ikony/apple-touch-icon.png", "src/ikony/ikona-192.png", "src/ikony/ikona-512.png",
    "ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png"]) await urob(path.join(ROOT, f));
  const res = path.join(ROOT, "android/app/src/main/res");
  for (const d of fs.readdirSync(res).filter(d => /^mipmap-\w+dpi$/.test(d))) {
    await urob(path.join(res, d, "ic_launcher.png"), "stvorec");
    await urob(path.join(res, d, "ic_launcher_round.png"), "kruh");
    await urob(path.join(res, d, "ic_launcher_foreground.png"));
  }
  // splash screen (obrazovka pri spustení appky): čierne pozadie a v strede zaoblená ikona NEXUS
  for (const d of fs.readdirSync(res).filter(d => /^drawable/.test(d) && fs.existsSync(path.join(res, d, "splash.png"))))
    await splash(path.join(res, d, "splash.png"), .25);
  const ios = path.join(ROOT, "ios/App/App/Assets.xcassets/Splash.imageset");
  for (const f of fs.readdirSync(ios).filter(f => f.endsWith(".png"))) await splash(path.join(ios, f), .12); // iOS štvorec 2732 sa oreže na výšku displeja → menšia ikona
})();

// splash: veľkosť podľa starého súboru, ikona = podiel kratšej strany
async function splash(subor, podiel) {
  const { width: w, height: h } = await sharp(fs.readFileSync(subor)).metadata(), n = Math.round(Math.min(w, h) * podiel); // cez fs – zvládne aj veľmi dlhé cesty vo Windows
  const ik = await sharp(await sharp(svg, { density: 72 * n / 1024 * 4 }).resize(n, n).png().toBuffer()).composite([{ input: maska(n), blend: "dest-in" }]).png().toBuffer();
  fs.writeFileSync(subor, await sharp({ create: { width: w, height: h, channels: 4, background: "#000000" } })
    .composite([{ input: ik, left: Math.round((w - n) / 2), top: Math.round((h - n) / 2) }]).png().toBuffer());
  console.log("✓ splash", path.relative(ROOT, subor), w + "×" + h);
}
