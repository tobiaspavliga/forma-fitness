/* ============================================================
   TEST A UČENIE AI FOTKY JEDLA (~1000 fotiek so známou odpoveďou)
   Sada: scripts/ai-test/sada.json (vyrobí scripts/ai-test-sada.js) – fotky z Wikimedia Commons,
   pri každej vieme, ktoré jedlo z appky na nej je.
   • trénovacia množina: z opakovaných chýb AI vznikne server/ai-skusenosti-test.json („rozpoznal si X, ale bolo to Y“)
   • kontrolná množina (40 jedál): AI ich pri učení nevidí → ukáže, či sa zlepšila naozaj
   Bezplatné Gemini má denný limit, preto test pokračuje tam, kde skončil (výsledky v scripts/ai-test/kolo-<kolo>.json)
   a pri vyčerpanom limite sa sám zastaví.
   Spustenie:  node scripts/ai-test.js <kolo> [--max=150] [--uc] [--kontrola] [--bez]
     --max = najviac toľko fotiek v tomto spustení, --uc = z chýb trénovacej množiny zapíš skúsenosti,
     --kontrola = len kontrolná množina, --bez = bez naučených pravidiel (AI_BEZ_UCENIA, na porovnanie pred/po)
   Treba GEMINI_API_KEY v .env.
   ============================================================ */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), DIR = path.join(__dirname, "ai-test");
try { for (const l of fs.readFileSync(path.join(ROOT, ".env"), "utf8").split(/\r?\n/)) { const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)$/); if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, ""); } } catch (e) {}
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith("--" + k + "=")); return a ? a.split("=")[1] : d; };
const KOLO = process.argv[2] || "1", MAX = +arg("max", 150), UC = process.argv.includes("--uc");
if (process.argv.includes("--bez")) process.env.AI_BEZ_UCENIA = "1"; // musí byť pred načítaním ai-jedlo.js
const { analyzujJedlo } = require("../server/ai-jedlo");

let SADA = JSON.parse(fs.readFileSync(path.join(DIR, "sada.json"), "utf8"));
if (process.argv.includes("--kontrola")) SADA = SADA.filter(x => x.mnozina == "kontrola");
const SUBOR = path.join(DIR, `kolo-${KOLO}.json`);
const V = fs.existsSync(SUBOR) ? JSON.parse(fs.readFileSync(SUBOR, "utf8")) : [];
const HOTOVE = new Set(V.filter(v => !v.chyba).map(v => v.u));
const UA = { "User-Agent": "NEXUS-SOC-food-test/1.0 (student school project; https://github.com/tobiaspavliga/forma-fitness)" };
let STOP = false; // denný limit Gemini vyčerpaný → koniec, pokračuje sa zajtra

async function jeden(x) {
  const r = await fetch(x.u, { headers: UA }).catch(() => null);
  const typ = (r?.headers.get("content-type") || "").split(";")[0];
  if (!r?.ok || !["image/jpeg", "image/png", "image/webp"].includes(typ)) return { ...x, ok: false, chyba: "fotka " + (r?.status || "?") };
  const img = Buffer.from(await r.arrayBuffer()).toString("base64");
  try {
    const d = await analyzujJedlo({ img, type: typ }), it = d.items || [];
    const ok = it.some(i => x.mena.includes(i.match));
    return { ...x, ai: d.ai, ok, top3: ok || it.some(i => (i.alternativy || []).some(a => x.mena.includes(a))),
      vysledok: it.map(i => ({ n: i.match || i.name, g: i.grams, alt: i.alternativy })) };
  } catch (e) { if (e.code == 429) STOP = true; return { ...x, ok: false, chyba: e.message }; }
}

function suhrn() {
  for (const m of ["trening", "kontrola"]) {
    const L = V.filter(v => v.mnozina == m && !v.chyba); if (!L.length) continue;
    const p = k => Math.round(100 * L.filter(v => v[k]).length / L.length);
    console.log(`${m}: ${L.filter(v => v.ok).length}/${L.length} správne (${p("ok")} %), v top 3: ${p("top3")} %`);
  }
  console.log(`hotové ${V.filter(v => !v.chyba).length} z ${SADA.length} fotiek`);
}

(async () => {
  const PRAC = SADA.filter(x => !HOTOVE.has(x.u)).slice(0, MAX);
  let i = 0, n = 0;
  // 2 naraz – v limitoch bezplatného Gemini
  await Promise.all([0, 1].map(async () => {
    while (i < PRAC.length && !STOP) {
      const v = await jeden(PRAC[i++]);
      const j = V.findIndex(w => w.u == v.u); if (j >= 0) V[j] = v; else V.push(v);
      console.log(`${++n}/${PRAC.length} ${v.ok ? "✓" : "✗"} ${v.mena[0]} → ${v.chyba || v.vysledok.map(r => r.n).join(", ")}`);
      if (n % 10 == 0) fs.writeFileSync(SUBOR, JSON.stringify(V)); // priebežne ukladáme
    }
  }));
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(SUBOR, JSON.stringify(V));
  if (STOP) console.log("Denný limit Gemini je vyčerpaný – pokračuj zajtra rovnakým príkazom.");
  suhrn();
  // učenie: chyba, ktorá sa v trénovacej množine zopakovala aspoň 2× (jedna zlá fotka z Commons nič nenaučí)
  if (UC) {
    const N = {};
    for (const v of V) if (v.mnozina == "trening" && !v.chyba && !v.ok && v.vysledok.length) {
      const k = v.vysledok[0].n + "→" + v.mena[0]; N[k] = (N[k] || 0) + 1;
    }
    const S = Object.entries(N).filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1])
      .flatMap(([k, c]) => { const [ai, ok] = k.split("→"); return Array(c).fill({ ai, ok }); });
    fs.writeFileSync(path.join(ROOT, "server", "ai-skusenosti-test.json"), JSON.stringify(S, null, 1));
    console.log(`Skúsenosti: ${Object.keys(N).length} rôznych chýb, zapísaných ${S.length} opakujúcich sa → server/ai-skusenosti-test.json`);
  }
})();
