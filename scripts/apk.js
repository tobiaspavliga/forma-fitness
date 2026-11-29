/* ============================================================
   npm run apk – jedným príkazom vytvorí nový FORMA.apk
   1) skopíruje web (index.html + src/) do www/
   2) cap sync android – prenesie web do Android projektu
   3) Gradle zostaví APK (debug – dá sa nainštalovať priamo)
   4) skopíruje ho do koreňa projektu ako FORMA.apk
   ============================================================ */
const { execSync } = require("child_process");
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const run = (cmd, cwd = ROOT, env = process.env) => execSync(cmd, { cwd, stdio: "inherit", env });

// Gradle potrebuje Javu – ak JAVA_HOME nie je nastavená, použijeme Javu z Android Studia
const env = { ...process.env };
const studioJava = "C:\\Program Files\\Android\\Android Studio\\jbr";
if (!env.JAVA_HOME && fs.existsSync(studioJava)) env.JAVA_HOME = studioJava;

run("node scripts/build.js");
run("npx cap sync android");
const win = process.platform === "win32";
run(`${win ? ".\\gradlew.bat" : "./gradlew"} assembleDebug --console=plain -q`, path.join(ROOT, "android"), env);

const out = path.join(ROOT, "android/app/build/outputs/apk/debug/app-debug.apk");
fs.copyFileSync(out, path.join(ROOT, "FORMA.apk"));
console.log("\n✓ Hotovo → FORMA.apk (pošli ho do telefónu a nainštaluj)");
