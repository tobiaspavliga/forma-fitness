/* ============================================================
   AI PLÁN – generovanie splitu a výpočet kalórií a makier
   • POST /api/split-ai  {dni, frek, ciel, uroven, min, pohlavie, vek} → splity s cvikmi z našej knižnice + rutina na 7 dní
   • POST /api/trening-ai {typ, ciel, uroven, min, pozn} → jeden tréning (Push, Ruky, Celé telo…) s cvikmi z knižnice
   • POST /api/makra-ai  {w, h, a, z, ciel, tempo, akt, praca}       → kcal, makrá, rozpis (BMR, pohyb, trávenie) a vysvetlenie
   AI (Gemini zadarmo / Claude) dostane zhrnutie overených štúdií (ZASADY_*) a musí sa podľa nich riadiť.
   Výsledok AI server vždy skontroluje: cviky len z knižnice (src/cviky.js), čísla v rozumných medziach.
   Bez API kľúča (alebo keď AI zlyhá) vráti výsledok podľa rovnakých pravidiel spočítaný bez AI (demo: true).
   ============================================================ */
const fs = require("fs"), path = require("path");
const { gemini, claude, provider } = require("./ai-jedlo");

// knižnica cvikov z appky – AI smie vyberať LEN z nej (inak by appka nepoznala animáciu, partiu ani svaly)
const src = f => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8");
const LIB = new Function(src("cviky.js") + ";return LIB")();
const MENA = new Map(LIB.map(l => [l[0].toLowerCase(), l[0]]));
const KNIZNICA = Object.entries(LIB.reduce((a, l) => ((a[l[1]] ??= []).push(l[0]), a), {}))
  .map(([p, L]) => `${p}: ${L.join("; ")}`).join("\n");

const num = { type: "number" }, str = { type: "string" };
const chyba = (msg, code) => Object.assign(new Error(msg), { code });
const medze = (x, a, b) => Math.min(b, Math.max(a, Number(x) || 0));
// spoločné volanie AI: Gemini → Claude → null (potom pravidlá bez AI)
async function ai(system, text, schema) {
  const p = provider();
  try {
    if (p === "gemini") return await gemini(system, [{ type: "text", text }], schema);
    if (p === "claude") return await claude(system, [{ type: "text", text }], schema);
  } catch (e) { console.warn("AI plán:", e.message); }
  return null;
}

/* ---------- 1) SPLIT ---------- */
// zhrnutie výskumu tréningu – AI ho dostane ako záväzné pravidlá (štúdie sú skutočné a dohľadateľné)
const ZASADY_SPLIT = `ZÁSADY Z VÝSKUMU (dodržuj ich, sú to metaanalýzy a kontrolované štúdie):
1. Objem: hypertrofia rastie s počtom pracovných sérií na sval týždenne, s klesajúcim prírastkom – aspoň 10 sérií týždenne je lepších ako menej ako 5 (Schoenfeld, Ogborn & Krieger 2017, J Sports Sci). Rozumný rozsah je 10–20 priamych sérií na partiu týždenne, začiatočník 8–12; nad ~20 už prírastok je malý (Pelland a kol. 2024/2025, metaregresia dávka–odpoveď).
2. Frekvencia: trénovať sval aspoň 2× týždenne je pre rast lepšie ako 1× (Schoenfeld, Ogborn & Krieger 2016, Sports Med); pri rovnakom objeme rozdiel mizne, frekvencia hlavne rozdeľuje objem (Schoenfeld, Grgic & Krieger 2019, J Sports Sci). Pre silu pomáha vyššia frekvencia hlavne cvikov, v ktorých chce byť silnejší (Grgic a kol. 2018, Sports Med). Na jeden tréning najviac ~6–10 priamych sérií na partiu – viac sa oplatí rozdeliť do ďalšieho dňa.
3. Opakovania: pri práci blízko zlyhania rastú svaly podobne pri 6–30 opakovaniach (Schoenfeld a kol. 2017, J Strength Cond Res; Lopez a kol. 2021, Med Sci Sports Exerc). Viackĺbové cviky 5–10 opakovaní, izolované 8–15 (aj 15–20). Pre silu ťažšie série 3–6 opakovaní.
4. Blízkosť zlyhania: rast je väčší bližšie k zlyhaniu (Robinson a kol. 2024, Sports Med) – pracovné série končiť 0–3 opakovania pred zlyhaním (RIR 0–3); ťažké viackĺbové RIR 1–3, izolované RIR 0–2. Sila potrebuje zlyhanie menej.
5. Oddych medzi sériami: dlhšie oddychy (2–3 min pri viackĺbových) sú lepšie ako 1 min (Schoenfeld a kol. 2016, J Strength Cond Res; Singer a kol. 2024).
6. Natiahnutá poloha: cviky s veľkým rozsahom a záťažou v natiahnutej polohe svalu dávajú viac rastu – sedací zakopávanie (seated leg curl) viac ako ležiac (Maeo a kol. 2021, Med Sci Sports Exerc), triceps nad hlavou viac ako pushdown (Maeo a kol. 2023, Eur J Sport Sci), incline curl, RDL, hlboký drep, kladky. Uprednostni ich.
7. Poradie: cviky na partie, ktoré sú prioritou, a ťažké viackĺbové daj na začiatok tréningu (Simão a kol. 2012) – potom izolované. Každý sval má mať aspoň jeden viackĺbový alebo hlavný cvik týždenne a celé telo má byť vyvážené (tlak : ťah ≈ 1 : 1, aj zadné delty, lýtka, brucho).
8. Dĺžka: tréning sa musí zmestiť do zadaných minút – rátaj ~2,5–3 min na sériu (s oddychom) + 5 min rozcvička. Typicky 4–8 cvikov a 12–22 sérií na tréning.
9. Začiatočník: menej cvikov, stabilnejšie stroje a základné viackĺbové cviky, nižší objem. Pokročilý: viac objemu a variácií.
10. Rozloženie týždňa: medzi tréningami tej istej partie aspoň ~48 h; voľné dni rozlož rovnomerne.
Typické splity podľa dní: 2 = Full body A/B; 3 = Full body A/B/C (alebo Upper/Lower/Full); 4 = Upper/Lower ×2; 5 = Upper/Lower + Push/Pull/Legs; 6 = Push/Pull/Legs ×2. Pri frekvencii 1× = klasický „bro split“ podľa partií.`;

const SYSTEM_SPLIT = `Si silový a kondičný tréner s vedeckým prístupom vo fitness appke NEXUS. Zostav týždenný tréningový plán (split) podľa zadania používateľa.
${ZASADY_SPLIT}

PRAVIDLÁ ODPOVEDE:
- Cviky vyberaj PRESNE podľa názvov z KNIŽNICE nižšie (aj so zátvorkou vybavenia), nič iné. Kardio nedávaj.
- "splity" = rôzne tréningové dni (napr. Upper A, Lower A…), každý s názvom do 20 znakov a cvikmi v poradí, v akom sa cvičia.
- Pri každom cviku: "s" = počet pracovných sérií (1–6), "opak" = rozsah opakovaní (napr. "6–10"), "rir" = napr. "1–2", "zahr" = zahrievacie série (1–2 pri prvom ťažkom viackĺbovom cviku dňa, inak 0), "pozn" = krátka rada k technike alebo prečo cvik (max 80 znakov, po slovensky).
- "rutina" = presne 7 položiek pre dni Pondelok…Nedeľa: názov splitu alebo "Voľno".
- "objem" = pre každú partiu (Hrudník, Chrbát, Ramená, Biceps, Triceps, Nohy, Core) počet priamych pracovných sérií za týždeň podľa tvojho plánu.
- "vysvetlenie" = 2–4 vety po slovensky, prečo je plán takto (frekvencia, objem, výber cvikov). "zasady" = 3–5 krátkych bodov pre používateľa (ako progresovať, RIR, oddych).
Ak používateľ chce "najoptimálnejší" plán, vyber počet dní a frekvenciu sám tak, aby to bolo pre jeho cieľ a úroveň najlepšie podľa zásad (spravidla každý sval 2× týždenne).

KNIŽNICA CVIKOV (partia: cviky):
${KNIZNICA}`;

const SCHEMA_SPLIT = { type: "object", additionalProperties: false, required: ["nazov", "vysvetlenie", "zasady", "splity", "rutina", "objem"],
  properties: {
    nazov: str, vysvetlenie: str, zasady: { type: "array", items: str },
    splity: { type: "array", items: { type: "object", additionalProperties: false, required: ["nazov", "cviky"],
      properties: { nazov: str, cviky: { type: "array", items: { type: "object", additionalProperties: false, required: ["n", "s", "opak", "rir", "zahr", "pozn"],
        properties: { n: str, s: num, opak: str, rir: str, zahr: num, pozn: str } } } } } },
    rutina: { type: "array", items: str },
    objem: { type: "array", items: { type: "object", additionalProperties: false, required: ["partia", "serie"], properties: { partia: str, serie: num } } }
  } };

/* plán bez AI – rovnaké zásady: každý sval 2× týždenne, viackĺbové prvé, natiahnutá poloha (pre ukážku a zálohu) */
const C = (n, s, opak, rir, zahr = 0, pozn = "") => ({ n, s, opak, rir, zahr, pozn });
const DNI = {
  "Full A": [C("Squat (Barbell)", 3, "6–10", "1–3", 2, "Hlboko, kolená smerom nad špičky."), C("Bench Press (Barbell)", 3, "6–10", "1–2", 1), C("Lat Pulldown (Cable)", 3, "8–12", "1–2"), C("Romanian Deadlift (Barbell)", 2, "8–12", "1–3", 0, "Natiahnutie hamstringov – pomaly dole."), C("Lateral Raise (Cable)", 3, "12–20", "0–2"), C("Overhead Triceps Extension (Cable)", 2, "10–15", "0–2", 0, "Triceps v natiahnutí rastie viac (Maeo 2023)."), C("Incline Curl (Dumbbell)", 2, "10–15", "0–2")],
  "Full B": [C("Leg Press (Machine)", 3, "8–12", "1–2", 1), C("Overhead Press (Barbell)", 3, "6–10", "1–2", 1), C("Seated Row (Cable)", 3, "8–12", "1–2"), C("Seated Leg Curl (Machine)", 3, "10–15", "0–2", 0, "Sediačky je lepší ako ležiac (Maeo 2021)."), C("Incline Chest Fly (Cable)", 2, "10–15", "0–2"), C("Standing Calf Raise (Machine)", 3, "10–15", "0–2"), C("Cable Crunch (Cable)", 2, "10–15", "0–2")],
  "Full C": [C("Hack Squat (Machine)", 3, "8–12", "1–2", 1), C("Incline Bench Press (Dumbbell)", 3, "8–12", "1–2", 1), C("Pull-Up (Bodyweight)", 3, "6–10", "1–2"), C("Hip Thrust (Barbell)", 2, "8–12", "1–2"), C("Rear Delt Fly (Machine)", 2, "12–20", "0–2"), C("Bicep Curl (Cable)", 2, "10–15", "0–2"), C("Rope Pushdown (Cable)", 2, "10–15", "0–2")],
  "Upper A": [C("Bench Press (Barbell)", 3, "6–10", "1–2", 2), C("Bent Over Row (Barbell)", 3, "6–10", "1–2"), C("Seated Shoulder Press (Dumbbell)", 2, "8–12", "1–2"), C("Lat Pulldown (Cable)", 3, "8–12", "1–2"), C("Lateral Raise (Cable)", 3, "12–20", "0–2"), C("Incline Curl (Dumbbell)", 2, "10–15", "0–2", 0, "Biceps v natiahnutí – lakte za telom."), C("Overhead Triceps Extension (Cable)", 2, "10–15", "0–2")],
  "Lower A": [C("Squat (Barbell)", 3, "5–8", "1–3", 2), C("Romanian Deadlift (Barbell)", 3, "8–10", "1–3"), C("Leg Extension (Machine)", 2, "10–15", "0–2"), C("Seated Leg Curl (Machine)", 3, "10–15", "0–2", 0, "Sediačky je lepší ako ležiac (Maeo 2021)."), C("Standing Calf Raise (Machine)", 3, "10–15", "0–2"), C("Hanging Leg Raise", 2, "10–15", "1–2")],
  "Upper B": [C("Incline Bench Press (Dumbbell)", 3, "8–12", "1–2", 1), C("Pull-Up (Bodyweight)", 3, "6–10", "1–2"), C("Chest Supported Row (Dumbbell)", 3, "8–12", "1–2"), C("Chest Fly (Cable)", 2, "10–15", "0–2"), C("Rear Delt Fly (Cable)", 2, "12–20", "0–2"), C("Lateral Raise (Dumbbell)", 2, "12–20", "0–2"), C("Bicep Curl (Cable)", 2, "10–15", "0–2"), C("Rope Pushdown (Cable)", 2, "10–15", "0–2")],
  "Lower B": [C("Hack Squat (Machine)", 3, "8–12", "1–2", 1), C("Hip Thrust (Barbell)", 3, "8–12", "1–2"), C("Bulgarian Split Squat (Dumbbell)", 2, "8–12", "1–2"), C("Lying Leg Curl (Machine)", 3, "10–15", "0–2"), C("Seated Calf Raise (Machine)", 3, "12–20", "0–2"), C("Cable Crunch (Cable)", 2, "10–15", "0–2")],
  "Push": [C("Bench Press (Barbell)", 3, "6–10", "1–2", 2), C("Incline Bench Press (Dumbbell)", 3, "8–12", "1–2"), C("Seated Shoulder Press (Dumbbell)", 2, "8–12", "1–2"), C("Chest Fly (Cable)", 2, "10–15", "0–2"), C("Lateral Raise (Cable)", 3, "12–20", "0–2"), C("Overhead Triceps Extension (Cable)", 3, "10–15", "0–2")],
  "Pull": [C("Pull-Up (Bodyweight)", 3, "6–10", "1–2", 1), C("Seated Row (Cable)", 3, "8–12", "1–2"), C("Lat Pulldown (Cable)", 2, "10–12", "1–2"), C("Rear Delt Fly (Machine)", 3, "12–20", "0–2"), C("Incline Curl (Dumbbell)", 3, "10–15", "0–2"), C("Hammer Curl (Dumbbell)", 2, "10–15", "0–2")],
  "Legs": [C("Squat (Barbell)", 3, "6–10", "1–3", 2), C("Romanian Deadlift (Barbell)", 3, "8–10", "1–3"), C("Leg Press (Machine)", 2, "10–15", "1–2"), C("Seated Leg Curl (Machine)", 3, "10–15", "0–2"), C("Standing Calf Raise (Machine)", 3, "10–15", "0–2"), C("Cable Crunch (Cable)", 2, "10–15", "0–2")],
  "Hrudník": [C("Bench Press (Barbell)", 4, "6–10", "1–2", 2), C("Incline Bench Press (Dumbbell)", 3, "8–12", "1–2"), C("Chest Fly (Cable)", 3, "10–15", "0–2"), C("Chest Dip (Bodyweight)", 2, "8–12", "1–2")],
  "Chrbát": [C("Pull-Up (Bodyweight)", 4, "6–10", "1–2", 1), C("Bent Over Row (Barbell)", 3, "6–10", "1–2"), C("Lat Pulldown (Cable)", 3, "10–12", "1–2"), C("Seated Row (Cable)", 3, "10–12", "0–2")],
  "Ramená": [C("Overhead Press (Barbell)", 4, "6–10", "1–2", 2), C("Lateral Raise (Cable)", 4, "12–20", "0–2"), C("Rear Delt Fly (Machine)", 3, "12–20", "0–2"), C("Bicep Curl (Dumbbell)", 3, "10–15", "0–2"), C("Overhead Triceps Extension (Cable)", 3, "10–15", "0–2")],
};
const ZAKLAD = { 2: ["Full A", "Full B"], 3: ["Full A", "Full B", "Full C"], 4: ["Upper A", "Lower A", "Upper B", "Lower B"], 5: ["Upper A", "Lower A", "Push", "Pull", "Legs"], 6: ["Push", "Pull", "Legs"] };
const ROZLOZ = { 2: "x--x---", 3: "x-x-x--", 4: "xx-xx--", 5: "xx-xxx-", 6: "xxxxxx-" }; // tréningové dni v týždni (Po…Ne)
function splitBezAI(b) {
  const d = b.dni || 4, mena = b.frek == 1 && d >= 3 ? ["Hrudník", "Chrbát", "Legs", "Ramená"].slice(0, Math.min(d, 4)) : ZAKLAD[d];
  const rad = d == 6 ? [...mena, ...mena] : mena; let i = 0;
  const rutina = [...ROZLOZ[Math.min(6, Math.max(2, rad.length))]].map(c => c == "x" ? rad[i++ % rad.length] : "Voľno");
  return { demo: true, nazov: mena.join(" / "), splity: mena.map(n => ({ nazov: n, cviky: DNI[n] })), rutina,
    vysvetlenie: "Plán bez AI (na serveri nie je API kľúč): každý sval približne 2× týždenne a 10–16 priamych sérií týždenne, ťažké viackĺbové cviky na začiatku, cviky so záťažou v natiahnutej polohe.",
    zasady: ["Pracovné série končí 1–2 opakovania pred zlyhaním (RIR 1–2).", "Keď zvládneš hornú hranicu opakovaní, pridaj 2,5 kg.", "Oddych 2–3 min pri ťažkých cvikoch, 1–2 min pri izolovaných."], objem: [] };
}
// kontrola výsledku AI: len cviky z knižnice, bez duplicít, rozumné čísla, rutina 7 dní
function skontrolujSplit(r) {
  const splity = (r.splity || []).slice(0, 7).map(s => {
    const vid = new Set();
    const cviky = (s.cviky || []).map(c => ({ ...c, n: MENA.get(String(c.n).trim().toLowerCase()) })).filter(c => c.n && !vid.has(c.n) && vid.add(c.n))
      .slice(0, 12).map(c => ({ n: c.n, s: Math.round(medze(c.s, 1, 6)), opak: String(c.opak || "8–12").slice(0, 12), rir: String(c.rir || "1–2").slice(0, 8), zahr: Math.round(medze(c.zahr, 0, 2)), pozn: String(c.pozn || "").slice(0, 120) }));
    return { nazov: String(s.nazov || "Tréning").trim().slice(0, 20) || "Tréning", cviky };
  }).filter(s => s.cviky.length);
  if (!splity.length) return null;
  splity.forEach((s, i) => { if (splity.findIndex(x => x.nazov == s.nazov) < i) s.nazov = (s.nazov.slice(0, 17) + " " + (i + 1)); }); // rovnaké názvy → číslo
  const N = new Set(splity.map(s => s.nazov));
  let rutina = (r.rutina || []).slice(0, 7).map(x => N.has(x) ? x : "Voľno");
  while (rutina.length < 7) rutina.push("Voľno");
  if (!rutina.some(x => x != "Voľno")) rutina = splity.map(s => s.nazov).concat(Array(7).fill("Voľno")).slice(0, 7);
  return { ...r, splity, rutina, zasady: (r.zasady || []).slice(0, 6).map(String), vysvetlenie: String(r.vysvetlenie || ""), objem: (r.objem || []).slice(0, 10) };
}
async function splitAI(b = {}) {
  const v = { dni: Math.round(medze(b.dni || 4, 2, 6)), frek: Math.round(medze(b.frek, 0, 3)), ciel: b.ciel == "sila" ? "sila" : "svaly",
    uroven: ["zaciatocnik", "pokrocily"].includes(b.uroven) ? b.uroven : "mierne", min: Math.round(medze(b.min || 60, 30, 120)),
    pohlavie: b.pohlavie == "z" ? "žena" : "muž", vek: Math.round(medze(b.vek || 25, 12, 90)), opt: !!b.opt };
  const text = `Zadanie používateľa:
- ${v.opt ? "Chce NAJOPTIMÁLNEJŠÍ plán – počet dní (max. " + v.dni + " týždenne) aj frekvenciu vyber sám." : `Tréningové dni týždenne: ${v.dni}\n- Frekvencia na partiu: ${v.frek ? v.frek + "× týždenne" : "vyber najlepšiu"}`}
- Cieľ: ${v.ciel == "sila" ? "sila (aj svaly)" : "svaly (hypertrofia)"}
- Úroveň: ${{ zaciatocnik: "začiatočník (do 1 roka)", mierne: "mierne pokročilý (1–3 roky)", pokrocily: "pokročilý (3+ roky)" }[v.uroven]}
- Čas na tréning: ${v.min} min
- ${v.pohlavie}, ${v.vek} rokov${b.priorita ? `\n- Priorita: ${String(b.priorita).slice(0, 60)}` : ""}`;
  const r = await ai(SYSTEM_SPLIT, text, SCHEMA_SPLIT);
  const ok = r && skontrolujSplit(r);
  return ok ? { ...ok, demo: false } : splitBezAI(v);
}

/* ---------- 1b) JEDEN TRÉNING (Tréningy → Split → Nový tréning → AI) ----------
   POST /api/trening-ai {typ, ciel, uroven, min, pohlavie, vek, pozn} → {nazov, vysvetlenie, zasady, cviky} – rovnaké zásady a knižnica ako split */
const TYPY_TR = { "Push": "Push – hrudník, predné a bočné ramená, triceps", "Pull": "Pull – chrbát, zadné ramená, biceps, predlaktia",
  "Legs": "Legs – kvadricepsy, hamstringy, zadok, lýtka, brucho", "Upper": "Upper – celé horné telo vyvážene (tlak aj ťah)",
  "Lower": "Lower – celé dolné telo a brucho", "Celé telo": "Full body – celé telo v jednom tréningu", "Hrudník": "Hrudník (+ trochu tricepsu)",
  "Chrbát": "Chrbát (+ trochu bicepsu a zadných ramien)", "Ramená": "Ramená – predné, bočné a zadné delty", "Ruky": "Ruky – biceps, triceps a predlaktia",
  "Nohy a zadok": "Nohy so zameraním na zadok (glutes)", "Brucho": "Brucho a stred tela (core)" };
const SYSTEM_TREN = `Si silový a kondičný tréner s vedeckým prístupom vo fitness appke NEXUS. Zostav JEDEN tréning podľa zadania používateľa.
${ZASADY_SPLIT}

PRAVIDLÁ ODPOVEDE:
- Cviky vyberaj PRESNE podľa názvov z KNIŽNICE nižšie (aj so zátvorkou vybavenia), nič iné. Kardio nedávaj.
- "nazov" = krátky názov tréningu do 20 znakov (napr. "Push", "Ruky A"). "cviky" v poradí, v akom sa cvičia – ťažké viackĺbové najprv.
- Pri každom cviku: "s" = počet pracovných sérií (1–6), "opak" = rozsah opakovaní (napr. "6–10"), "rir" = napr. "1–2", "zahr" = zahrievacie série (1–2 pri prvom ťažkom viackĺbovom cviku, inak 0), "pozn" = krátka rada k technike alebo prečo cvik (max 80 znakov, po slovensky).
- Tréning sa musí zmestiť do zadaných minút (~2,5–3 min na sériu + 5 min rozcvička) a pokryť všetky partie zamerania.
- "vysvetlenie" = 2–3 vety po slovensky, prečo sú cviky takto. "zasady" = 2–4 krátke body (progresia, RIR, oddych).
- Ak používateľ napísal poznámku (napr. vybavenie, zranenie, priorita), rešpektuj ju.

KNIŽNICA CVIKOV (partia: cviky):
${KNIZNICA}`;
const SCHEMA_TREN = { type: "object", additionalProperties: false, required: ["nazov", "vysvetlenie", "zasady", "cviky"],
  properties: { nazov: str, vysvetlenie: str, zasady: { type: "array", items: str },
    cviky: { type: "array", items: { type: "object", additionalProperties: false, required: ["n", "s", "opak", "rir", "zahr", "pozn"],
      properties: { n: str, s: num, opak: str, rir: str, zahr: num, pozn: str } } } } };
DNI["Ruky"] = [C("Close Grip Bench Press (Barbell)", 3, "6–10", "1–2", 1), C("Incline Curl (Dumbbell)", 3, "10–15", "0–2", 0, "Biceps v natiahnutej polohe – viac rastu."), C("Overhead Triceps Extension (Cable)", 3, "10–15", "0–2", 0, "Triceps nad hlavou rastie viac (Maeo 2023)."),
  C("Hammer Curl (Dumbbell)", 2, "10–15", "0–2"), C("Rope Pushdown (Cable)", 2, "12–15", "0–2"), C("Preacher Curl (Machine)", 2, "10–15", "0–1")];
DNI["Brucho"] = [C("Cable Crunch (Cable)", 3, "10–15", "0–2"), C("Hanging Leg Raise", 3, "8–15", "0–2"), C("Ab Wheel Rollout", 2, "8–12", "1–2"), C("Pallof Press (Cable)", 2, "10–12", "1–2", 0, "Proti rotácii – stred tela pevne."), C("Side Plank", 2, "30–45 s", "1–2")];
const DEMO_TR = { "Push": "Push", "Pull": "Pull", "Legs": "Legs", "Upper": "Upper A", "Lower": "Lower A", "Celé telo": "Full A", "Hrudník": "Hrudník", "Chrbát": "Chrbát",
  "Ramená": "Ramená", "Ruky": "Ruky", "Nohy a zadok": "Lower B", "Brucho": "Brucho" };
function treningBezAI(v) {
  const k = DEMO_TR[v.typ] || "Full A", max = Math.max(3, Math.floor((v.min - 5) / 2.75)); let sp = 0; // len toľko sérií, koľko sa zmestí do času
  const cviky = DNI[k].filter(c => (sp += c.s) <= max || sp - c.s < 6);
  return { demo: true, nazov: v.typ, cviky, vysvetlenie: "Tréning bez AI (na serveri nie je API kľúč): ťažké viackĺbové cviky na začiatku, potom cviky so záťažou v natiahnutej polohe a izolované cviky.",
    zasady: ["Pracovné série končí 1–2 opakovania pred zlyhaním (RIR 1–2).", "Keď zvládneš hornú hranicu opakovaní, pridaj 2,5 kg.", "Oddych 2–3 min pri ťažkých cvikoch, 1–2 min pri izolovaných."] };
}
async function treningAI(b = {}) {
  const v = { typ: TYPY_TR[b.typ] ? b.typ : "Celé telo", ciel: b.ciel == "sila" ? "sila" : "svaly", uroven: ["zaciatocnik", "pokrocily"].includes(b.uroven) ? b.uroven : "mierne",
    min: Math.round(medze(b.min || 60, 30, 120)), pohlavie: b.pohlavie == "z" ? "žena" : "muž", vek: Math.round(medze(b.vek || 25, 12, 90)), pozn: String(b.pozn || "").slice(0, 120) };
  const text = `Zadanie používateľa:
- Zameranie tréningu: ${TYPY_TR[v.typ]}
- Cieľ: ${v.ciel == "sila" ? "sila (aj svaly)" : "svaly (hypertrofia)"}
- Úroveň: ${{ zaciatocnik: "začiatočník (do 1 roka)", mierne: "mierne pokročilý (1–3 roky)", pokrocily: "pokročilý (3+ roky)" }[v.uroven]}
- Čas na tréning: ${v.min} min
- ${v.pohlavie}, ${v.vek} rokov${v.pozn ? `\n- Poznámka používateľa: ${v.pozn}` : ""}`;
  const r = await ai(SYSTEM_TREN, text, SCHEMA_TREN);
  const ok = r && skontrolujSplit({ splity: [{ nazov: r.nazov, cviky: r.cviky }], rutina: [] });
  if (!ok) return treningBezAI(v);
  return { demo: false, nazov: ok.splity[0].nazov, cviky: ok.splity[0].cviky, vysvetlenie: String(r.vysvetlenie || ""), zasady: (r.zasady || []).slice(0, 5).map(String) };
}

/* ---------- 2) KALÓRIE A MAKRÁ ---------- */
const MAKRA = require("../src/makra.js"); // rozdelenie makier – rovnaký výpočet ako v appke
const ZASADY_MAKRA = `ZÁSADY Z VÝSKUMU (dodržuj ich):
1. Bazálny metabolizmus (BMR): rovnica Mifflin-St Jeor (1990) je pre bežných ľudí najpresnejšia (Frankenfield a kol. 2005, J Am Diet Assoc – systematický prehľad).
2. Celkový výdaj (TDEE) = BMR + pohyb mimo tréningu (NEAT – práca, kroky) + tréning + termický efekt potravy (trávenie, TEF).
   TEF je ~10 % prijatej energie (Westerterp 2004, Nutr Metab): bielkoviny 20–30 % ich energie, sacharidy 5–10 %, tuky 0–3 % – viac bielkovín = vyšší TEF.
3. Bielkoviny v appke: 0,8–1 g na libru (1,76–2,2 g/kg) – pri málo kalóriách na kg váhy spodná hranica, pri veľa kalóriách horná. Podklad: prírastok svalov sa pri tréningu ustáli okolo 1,6 g/kg/deň, horná hranica intervalu ~2,2 g/kg (Morton a kol. 2018, Br J Sports Med – metaanalýza). Pri diéte so silovým tréningom viac: 1,8–2,7 g/kg (u štíhlych až 2,3–3,1 g/kg beztukovej hmoty – Helms a kol. 2014). ISSN odporúča 1,4–2,0 g/kg (Jäger a kol. 2017). Pri veľkej nadváhe počítaj z cieľovej/beztukovej hmotnosti, nie z celej váhy.
4. Tuky v appke: 0,3–0,5 g na libru (0,66–1,1 g/kg) – pri málo kalóriách spodná hranica, pri veľa kalóriách horná; nikdy menej ako ~0,6 g/kg kvôli hormónom.
5. Sacharidy: zvyšok energie; pri silovom tréningu ~3–5 g/kg pri strednej záťaži (Thomas, Erdman & Burke 2016 – stanovisko ACSM/AND/DC), menej pri diéte je v poriadku.
6. Tempo chudnutia: 0,5–1 % hmotnosti týždenne zachová viac svalov; pomalšie (~0,7 %/týždeň) je pre športovcov lepšie ako rýchle (Garthe a kol. 2011, Int J Sport Nutr Exerc Metab; Helms a kol. 2014). Deficit nikdy nie pod BMR.
7. Naberanie: mierny prebytok ~5–15 % (asi 0,25–0,5 % hmotnosti týždenne, začiatočník viac, pokročilý menej) – väčší prebytok pridá hlavne tuk (Iraki a kol. 2019, Sports).
8. Vláknina 14 g na 1000 kcal (Dietary Guidelines), aspoň 25–30 g; voda ~35 ml/kg + tréning.
9. Odhad je štartovací bod – po 2–3 týždňoch upraviť podľa skutočnej zmeny váhy (o 100–200 kcal).`;

const SYSTEM_MAKRA = `Si športový nutričný špecialista vo fitness appke NEXUS. Vypočítaj dennú energiu a makrá pre používateľa.
${ZASADY_MAKRA}

POSTUP: 1) BMR podľa Mifflin-St Jeor. 2) Pohyb mimo tréningu podľa práce a krokov. 3) Tréning podľa počtu a dĺžky tréningov. 4) TEF (trávenie) z výsledného príjmu a zloženia makier. 5) Cieľ (deficit/prebytok) podľa tempa a zásad 6–7. 6) Bielkoviny → tuky → sacharidy zvyšok.
Dostaneš aj výpočet appky podľa rovnakých vzorcov – použi ho ako kontrolu, uprav ho len ak to zásady alebo zadanie odôvodnia.
Bielkoviny a tuky rozdelí appka presne podľa zásad 3 a 4 z tvojich kalórií.
"vysvetlenie" = 2–4 vety po slovensky (prečo práve toto), bez konkrétnych gramov makier. "tipy" = 3–4 krátke praktické body. Čísla zaokrúhli (kcal na 10, gramy na celé).`;

const SCHEMA_MAKRA = { type: "object", additionalProperties: false,
  required: ["kcal", "bielkoviny", "sacharidy", "tuky", "vlaknina", "bmr", "pohyb", "trening", "travenie", "tdee", "zmena", "vysvetlenie", "tipy"],
  properties: { kcal: num, bielkoviny: num, sacharidy: num, tuky: num, vlaknina: num, bmr: num, pohyb: num, trening: num, travenie: num, tdee: num, zmena: num, vysvetlenie: str, tipy: { type: "array", items: str } } };

/* výpočet bez AI podľa tých istých zásad (aj kontrola pre AI)
   praca: 0 sedavá, 1 stojaca/veľa chôdze, 2 fyzická · akt: 0 = 1–2, 1 = 3–4, 2 = 5+ tréningov · ciel: 0 schudnúť, 1 udržať, 2 nabrať · tempo 0–2 */
function makraVypocet({ w, h, a, z, ciel = 1, tempo = 1, akt = 1, praca = 0 }) {
  const bmr = 10 * w + 6.25 * h - 5 * a + (z ? -161 : 5);
  const pohyb = bmr * [0.2, 0.35, 0.55][praca];                    // NEAT: sedavá práca ~1,2 × BMR, aktívna viac
  const trening = [2, 3.5, 5.5][akt] * 60 * 5 * w / 60 / 7 * 0.85; // tréningy × 60 min × MET 5 (silový) za týždeň → na deň (bez BMR počas tréningu)
  const zaklad = bmr + pohyb + trening;                             // výdaj bez trávenia
   const zmena = ciel == 1 ? 0 : ciel == 0 ? -[0.005, 0.0075, 0.01][tempo] * w * 7700 / 7 : [0.0025, 0.004, 0.005][tempo] * w * 7700 / 7;
  // trávenie (TEF) závisí od príjmu → pár krokov dopočítania: príjem = (základ + zmena) / (1 − podiel TEF)
  let kcal = zaklad + zmena, tef = 0;
  for (let i = 0; i < 5; i++) {
    const { p, f, c } = MAKRA.rozdel({ w, h, kcal });
    tef = p * 4 * 0.25 + c * 4 * 0.075 + f * 9 * 0.02;
    kcal = zaklad + tef + zmena;
  }
  kcal = Math.max(Math.round(bmr * 1.05), Math.round(kcal / 10) * 10); // nikdy pod BMR
  const { p, f, c } = MAKRA.rozdel({ w, h, kcal });
  return { kcal, bielkoviny: p, sacharidy: c, tuky: f, vlaknina: MAKRA.mikro({ w, a, z, kcal, akt }).fi, bmr: Math.round(bmr), pohyb: Math.round(pohyb),
    trening: Math.round(trening), travenie: Math.round(tef), tdee: Math.round(zaklad + tef), zmena: Math.round(zmena) };
}
async function makraAI(b = {}) {
  const v = { w: medze(b.w, 30, 250), h: medze(b.h, 120, 230), a: Math.round(medze(b.a, 12, 100)), z: !!b.z, ciel: Math.round(medze(b.ciel ?? 1, 0, 2)),
    tempo: Math.round(medze(b.tempo ?? 1, 0, 2)), akt: Math.round(medze(b.akt ?? 1, 0, 2)), praca: Math.round(medze(b.praca, 0, 2)) };
  if (!v.w || !v.h) throw chyba("Chýba váha alebo výška", 400);
  const base = makraVypocet(v);
  const text = `Používateľ: ${v.z ? "žena" : "muž"}, ${v.a} rokov, ${v.h} cm, ${v.w} kg (BMI ${(v.w / (v.h / 100) ** 2).toFixed(1)}).
Cieľ: ${["schudnúť", "udržať váhu", "nabrať svaly"][v.ciel]}, tempo: ${["pomaly", "stredne", "rýchlo"][v.tempo]}.
Silový tréning: ${["1–2", "3–4", "5 a viac"][v.akt]}× týždenne asi 60 min. Práca/denný pohyb: ${["sedavá (do 5 000 krokov)", "stojaca alebo veľa chôdze (5–10 000 krokov)", "fyzicky náročná (10 000+ krokov)"][v.praca]}.${b.pozn ? "\nPoznámka: " + String(b.pozn).slice(0, 200) : ""}
Výpočet appky (kontrola): ${JSON.stringify(base)}`;
  const r = await ai(SYSTEM_MAKRA, text, SCHEMA_MAKRA);
  const { vysvetlenie, tipy } = r || {};
  if (!r || !(r.kcal > 0)) return { ...base, demo: true, vysvetlenie: "Výpočet bez AI (na serveri nie je API kľúč) podľa rovnakých vzorcov: Mifflin-St Jeor, pohyb a tréning, trávenie podľa zloženia stravy, bielkoviny podľa metaanalýzy Morton 2018.", tipy: ["Po 2–3 týždňoch porovnaj zmenu váhy a uprav kalórie o 100–200.", "Bielkoviny rozdeľ do 3–5 jedál po 0,3–0,4 g/kg.", "Väčšinu sacharidov daj okolo tréningu."] };
  // kontrola AI: najviac ±20 % od výpočtu, nikdy pod BMR; bielkoviny, tuky, sacharidy a vláknina sa z kalórií dopočítajú podľa makra.js
  const kcal = Math.round(medze(r.kcal, Math.max(base.bmr * 1.05, base.kcal * 0.8), base.kcal * 1.2) / 10) * 10;
  const { p, f, c } = MAKRA.rozdel({ ...v, kcal });
  return { demo: false, kcal, bielkoviny: p, tuky: f, sacharidy: c, vlaknina: MAKRA.mikro({ ...v, kcal }).fi,
    bmr: Math.round(r.bmr || base.bmr), pohyb: Math.round(r.pohyb || base.pohyb), trening: Math.round(r.trening || base.trening), travenie: Math.round(r.travenie || base.travenie),
    tdee: Math.round(r.tdee || base.tdee), zmena: Math.round(r.zmena ?? base.zmena), vysvetlenie: String(vysvetlenie || ""), tipy: (tipy || []).slice(0, 5).map(String) };
}

/* ===== ROZCVIČKA PRED REKORDOM (PR) – Progres → Zvýšenie sily =====
   Vstup: cvik, cieľová váha a opakovania pre dnešný rekord, posledné výkony. Výstup: zahrievacie série (kg × opak., oddych). */
const ZASADY_ROZCV = `ZÁSADY Z VÝSKUMU (dodržuj ich):
- Rozcvička zlepšuje výkon v sile (metaanalýza Fradkin, Zazryn & Smoliga 2010, J Strength Cond Res). Najúčinnejšia je špecifická: ten istý cvik so stúpajúcou váhou (McCrary, Ackermann & Halaki 2015, Br J Sports Med).
- Postup: začni ľahko (prázdna os alebo ~40 % cieľa, 5–10 opak.), potom ~55–60 % × 3–5, ~70 % × 2–3, ~80 % × 1–2, ~88–90 % × 1. Pri cieli na 1–3 opak. ešte ~94 % × 1, pri cieli 5+ opak. posledná zahrievacia ~85 %.
- Zahrievacie série nesmú unaviť: opakovania klesajú, ako váha stúpa, nikdy nie do zlyhania (RIR ≥ 3 – Zourdos a kol. 2016, J Strength Cond Res).
- Ťažká jednotka ~90 % pred pokusom môže pomôcť (postaktivačné zlepšenie výkonu, Seitz & Haff 2016, Sports Med) – len s dostatočným oddychom.
- Oddych: medzi ľahkými 60–90 s, medzi ťažšími 2–3 min, pred rekordom 3–5 min (de Salles a kol. 2009, Sports Med).
- Odhad 1RM z opakovaní: Epley 1985. Realistický rekord je o 1–3 % nad odhadom 1RM z posledných tréningov – keď je cieľ oveľa vyšší, povedz to vo vysvetlení.
- Váhy zaokrúhli na krok zaťaženia (os ~2,5 kg, jednoručky ~2 kg, stroj podľa závaží). Pri osi nikdy menej ako prázdna os (20 kg).`;
const SYSTEM_ROZCV = `Si silový tréner vo fitness appke NEXUS. Navrhni zahrievacie série pred dnešným pokusom o osobný rekord. Píš po slovensky, stručne.
${ZASADY_ROZCV}
Vráť len JSON podľa schémy. "serie" = len zahrievacie série (bez samotného pokusu), zoradené od najľahšej. "vysvetlenie" = 1–2 vety, "tipy" = max. 3 krátke rady.`;
const SCHEMA_ROZCV = { type: "object", additionalProperties: false, required: ["serie", "vysvetlenie", "tipy"],
  properties: { serie: { type: "array", items: { type: "object", additionalProperties: false, required: ["kg", "opak", "oddych", "pozn"],
    properties: { kg: num, opak: num, oddych: num, pozn: str } } }, vysvetlenie: str, tipy: { type: "array", items: str } } };
// krok zaťaženia a najmenšia váha podľa vybavenia (posledné slovo názvu / LIB)
function vybavenie(cvik) {
  const l = LIB.find(x => x[0].toLowerCase() == String(cvik).toLowerCase()), v = (l?.[3] || cvik || "").toLowerCase();
  if (/dumbbell|jednoru|kettlebell/.test(v)) return { krok: 2, min: 2, os: false };
  if (/machine|cable|stroj|kladk|smith/.test(v)) return { krok: 2.5, min: 5, os: false };
  if (/body|vlastn/.test(v)) return { krok: 1.25, min: 0, os: false };
  return { krok: 2.5, min: 20, os: true };
}
// výpočet bez AI podľa rovnakých zásad (aj kontrola AI)
function rozcvickaVypocet({ cvik, kg, opak }) {
  const V = vybavenie(cvik), zaok = x => Math.max(V.min, Math.round(x / V.krok) * V.krok);
  const P = opak <= 3 ? [[.4, 8, 60], [.55, 5, 90], [.7, 3, 120], [.8, 2, 150], [.88, 1, 180], [.94, 1, 240]]
    : opak <= 6 ? [[.4, 8, 60], [.55, 5, 90], [.7, 3, 120], [.8, 2, 150], [.88, 1, 210]] : [[.45, 8, 60], [.6, 5, 90], [.75, 3, 120], [.85, 1, 180]];
  const S = [];
  for (const [p, r, o] of P) { const k = zaok(kg * p); if (k >= kg || (S.length && k <= S.at(-1).kg)) continue; S.push({ kg: k, opak: r, oddych: o, pozn: "" }); }
  if (V.os && S.length && S[0].kg > 20) S.unshift({ kg: 20, opak: 10, oddych: 60, pozn: "prázdna os" });
  if (S.length) S.at(-1).oddych = Math.max(S.at(-1).oddych, 180);
  return S;
}
async function rozcvickaAI(b = {}) {
  const cvik = String(b.cvik || "").slice(0, 80), kg = medze(b.kg, 1, 600), opak = Math.round(medze(b.opak || 1, 1, 12));
  if (!cvik || !kg) throw chyba("Chýba cvik alebo cieľová váha", 400);
  const base = rozcvickaVypocet({ cvik, kg, opak }), V = vybavenie(cvik);
  const hist = (Array.isArray(b.hist) ? b.hist : []).slice(-8).map(h => `${h[0]}: ${h[1]} kg`).join(", ");
  const text = `Cvik: ${cvik}. Dnešný pokus o rekord: ${kg} kg × ${opak}.
Najlepšie výkony (top séria podľa tréningu): ${hist || "neznáme"}. Odhad 1RM z posledných sérií: ${b.e1rm ? Math.round(b.e1rm) + " kg" : "neznámy"}.
Telesná váha: ${b.w ? b.w + " kg" : "neuvedená"}. Krok zaťaženia ${V.krok} kg, najmenej ${V.min} kg.
Návrh appky (kontrola): ${JSON.stringify(base)}`;
  const r = await ai(SYSTEM_ROZCV, text, SCHEMA_ROZCV);
  const dem = { demo: true, kg, opak, serie: base, vysvetlenie: "Výpočet bez AI (na serveri nie je API kľúč) podľa rovnakých zásad: stúpajúca váha toho istého cviku, klesajúce opakovania, dlhší oddych pred pokusom.",
    tipy: ["Zahrievacie série rob bez únavy – rýchlo a technicky čisto.", "Pred pokusom oddychuj 3–5 min.", "Keď ťažká jednotka pôjde pomaly, zníž cieľ o 2,5 %."] };
  if (!r || !Array.isArray(r.serie) || !r.serie.length) return dem;
  // kontrola AI: stúpajúce váhy pod cieľom, zaokrúhlené na krok, opakovania 1–12, oddych 30–360 s, najviac 8 sérií
  const zaok = x => Math.max(V.min, Math.round(x / V.krok) * V.krok);
  let S = r.serie.slice(0, 8).map(s => ({ kg: zaok(medze(s.kg, 0, kg * .97)), opak: Math.round(medze(s.opak, 1, 12)), oddych: Math.round(medze(s.oddych, 30, 360)), pozn: String(s.pozn || "").slice(0, 60) }))
    .filter((s, i, a) => s.kg < kg && (!i || s.kg > a[i - 1].kg));
  if (S.length < 3) return dem;
  return { demo: false, kg, opak, serie: S, vysvetlenie: String(r.vysvetlenie || ""), tipy: (r.tipy || []).slice(0, 3).map(String) };
}

// zdroje, ktoré appka ukáže používateľovi pod výsledkom
const ZDROJE = {
  get trening() { return this.split; },
  split: ["Schoenfeld, Ogborn & Krieger 2016 – Sports Med (frekvencia)", "Schoenfeld, Ogborn & Krieger 2017 – J Sports Sci (objem)", "Schoenfeld, Grgic & Krieger 2019 – J Sports Sci (frekvencia pri rovnakom objeme)",
    "Robinson a kol. 2024 – Sports Med (blízkosť zlyhania)", "Maeo a kol. 2021, 2023 – tréning v natiahnutej polohe", "Schoenfeld a kol. 2016 – J Strength Cond Res (oddych)"],
  makra: ["Mifflin a kol. 1990 / Frankenfield a kol. 2005 – J Am Diet Assoc (BMR)", "Westerterp 2004 – Nutr Metab (trávenie, TEF)", "Morton a kol. 2018 – Br J Sports Med (bielkoviny)",
    "Helms a kol. 2014 – J Int Soc Sports Nutr (diéta pri silovom tréningu)", "Garthe a kol. 2011 – Int J Sport Nutr Exerc Metab (tempo chudnutia)", "Iraki a kol. 2019 – Sports (naberanie)"],
  rozcvicka: ["Fradkin, Zazryn & Smoliga 2010 – J Strength Cond Res (rozcvička a výkon)", "McCrary, Ackermann & Halaki 2015 – Br J Sports Med (rozcvička pri silovom výkone)",
    "Seitz & Haff 2016 – Sports Med (postaktivačné zlepšenie výkonu)", "de Salles a kol. 2009 – Sports Med (oddych medzi sériami)", "Zourdos a kol. 2016 – J Strength Cond Res (RIR)"]
};

module.exports = { splitAI, treningAI, treningBezAI, TYPY_TR, makraAI, rozcvickaAI, rozcvickaVypocet, makraVypocet, splitBezAI, skontrolujSplit, ZDROJE };
