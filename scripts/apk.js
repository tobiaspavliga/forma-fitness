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

// Gradle potrebuje Javu 17–24 (Gradle 8.14 nevie bežať na Jave 25, ktorú má Android Studio 2026).
// Prednosť má Java 21 (Eclipse Temurin), potom JAVA_HOME, nakoniec Java z Android Studia.
const env = { ...process.env };
const adopt = "C:\\Program Files\\Eclipse Adoptium";
const jdk21 = fs.existsSync(adopt) && fs.readdirSync(adopt).find(d => d.startsWith("jdk-21"));
const studioJava = "C:\\Program Files\\Android\\Android Studio\\jbr";
if (jdk21) env.JAVA_HOME = path.join(adopt, jdk21);
else if (!env.JAVA_HOME && fs.existsSync(studioJava)) env.JAVA_HOME = studioJava;
// Android SDK v %LOCALAPPDATA%\Android\Sdk, ak ho Gradle nenájde inde (android/local.properties)
const sdk = path.join(process.env.LOCALAPPDATA || "", "Android", "Sdk");
if (!env.ANDROID_HOME && fs.existsSync(sdk)) env.ANDROID_HOME = sdk;
console.log("Java:", env.JAVA_HOME);

run("node scripts/build.js");
run("npx cap sync android");
const win = process.platform === "win32";
run(`${win ? ".\\gradlew.bat" : "./gradlew"} assembleDebug --console=plain -q`, path.join(ROOT, "android"), env);

const out = path.join(ROOT, "android/app/build/outputs/apk/debug/app-debug.apk");
fs.copyFileSync(out, path.join(ROOT, "FORMA.apk"));
console.log("\n✓ Hotovo → FORMA.apk (pošli ho do telefónu a nainštaluj)");
