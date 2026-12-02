/* ============================================================
   AI rozpoznanie jedla z fotky
   Appka pošle fotku (JPEG, base64) → AI vráti zoznam jedál v pevnom tvare (JSON schéma):
   názov, gramy a nutričné hodnoty na 100 g. Ak jedlo zodpovedá položke našej databázy
   (src/potraviny.js), vráti aj jej presný názov („match“) – appka potom použije naše hodnoty.
   Dve AI služby (kľúč je LEN na serveri – súbor .env, nikdy nie v appke):
   • GEMINI_API_KEY    → Google Gemini (bezplatná úroveň; model GEMINI_MODEL, predvolený gemini-4-hydrogen)
   • ANTHROPIC_API_KEY → Claude Opus 5.5 (platené za použitie)
   Ak sú oba, použije sa Gemini (alebo AI_PROVIDER=claude). Bez kľúča vráti ukážkový výsledok.
   ============================================================ */
const fs = require("fs"), path = require("path");

// názvy našich potravín – AI ich použije, keď jedlo zodpovedá niektorému z nich
const src = f => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8");
const POTR = new Function(src("potraviny.js") + ";" + src("kofein.js") + ";return POTR")();

const SYSTEM = `Si nutričný analytik vo fitness appke. Na fotke je jedlo alebo nápoj, ktoré chce používateľ zapísať.
1. Rozpoznaj každú samostatnú zložku (hlavné jedlo, prílohy, omáčky, dresingy, pečivo, nápoje). Ak je zjavne použitý olej alebo maslo, uveď ho ako samostatnú zložku s odhadom gramov.
   Hotové jedlo, ktoré je v databáze ako celok (napr. Špagety bolonské, Bryndzové halušky, Segedínsky guláš), uveď ako JEDNU položku s celkovou hmotnosťou – nerozdeľuj ho na suroviny, aby sa nič nezarátalo dvakrát. Samostatne uveď len to, čo je na tanieri zjavne oddelené (príloha vedľa, pečivo, šalát, nápoj).
2. Odhadni hmotnosť jedlej časti v gramoch (bez taniera, obalu a kostí). Na odhad veľkosti použi predmety na fotke: plytký tanier má priemer asi 26 cm, hlboký asi 22 cm, príbor asi 20 cm, pohár asi 250 ml, dlaň dospelého asi 9 cm. Zohľadni výšku a hustotu jedla.
3. Pre každú zložku uveď hodnoty na 100 g v stave, v akom je na fotke (varené, pečené, vyprážané): kcal, bielkoviny, sacharidy, tuky, vláknina, cukry a soľ v gramoch a kofeín v miligramoch (káva, energetický nápoj, predtréningovka; inak 0).
4. Ak zložka zodpovedá potravine z databázy nižšie, do "match" napíš presne jej názov z databázy. Inak daj prázdny reťazec.
5. "confidence" je číslo 0 až 1: aká istá je identifikácia aj gramáž spolu.
6. Ak na fotke nie je jedlo, vráť prázdny zoznam "items" a do "note" stručne napíš prečo. Inak môže byť "note" prázdne alebo krátka rada (napr. že omáčka môže mať viac kalórií).
Názvy píš po slovensky, stručne (napr. "Kuracie prsia grilované"). Poznámka od používateľa, ak je, má prednosť pred tvojím odhadom.

Databáza potravín: ${POTR.map(p => p.n).join("; ")}`;

// pevný tvar odpovede – AI musí vrátiť presne takýto JSON
const num = { type: "number" };
const SCHEMA = {
  type: "object", additionalProperties: false, required: ["items", "note"],
  properties: {
    note: { type: "string" },
    items: { type: "array", items: { type: "object", additionalProperties: false,
      required: ["name", "match", "grams", "kcal", "protein", "carbs", "fat", "fiber", "sugar", "salt", "caffeine", "confidence"],
      properties: { name: { type: "string" }, match: { type: "string" }, grams: num, kcal: num, protein: num, carbs: num, fat: num, fiber: num, sugar: num, salt: num, caffeine: num, confidence: num } } }
  }
};

// ukážka bez API kľúča (rovnaký tvar ako odpoveď AI)
const DEMO = { demo: true, note: "", items: [
  { name: "Kuracie prsia grilované", match: "Kuracie prsia pečené", grams: 160, kcal: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0, sugar: 0, salt: 0.2, caffeine: 0, confidence: 0.85 },
  { name: "Ryža varená", match: "Ryža varená", grams: 180, kcal: 130, protein: 2.7, carbs: 28, fat: 0.3, fiber: 0.4, sugar: 0.1, salt: 0, caffeine: 0, confidence: 0.8 },
  { name: "Brokolica", match: "Brokolica", grams: 90, kcal: 34, protein: 2.8, carbs: 7, fat: 0.4, fiber: 2.6, sugar: 1.7, salt: 0, caffeine: 0, confidence: 0.9 },
  { name: "Olivový olej", match: "Olivový olej", grams: 5, kcal: 884, protein: 0, carbs: 0, fat: 100, fiber: 0, sugar: 0, salt: 0, caffeine: 0, confidence: 0.4 }] };

const chyba = (msg, code) => Object.assign(new Error(msg), { code });
const text = note => note ? `Poznámka od používateľa: ${String(note).slice(0, 300)}` : "Rozpoznaj jedlo na fotke.";
// ktorá AI sa použije (podľa kľúčov v .env)
const provider = () => process.env.AI_PROVIDER || (process.env.GEMINI_API_KEY ? "gemini" : process.env.ANTHROPIC_API_KEY ? "claude" : "demo");

/* ---------- Google Gemini (Interactions API, bez knižnice – obyčajný fetch) ----------
   Bezplatné modely bývajú občas preťažené (503 „high demand“) – vtedy skúsime ďalší v poradí. */
const GEMINI_MODELY = [process.env.GEMINI_MODEL || "gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.5-flash-lite"];
async function gemini(system, input, schema) {
  let r, d, model;
  for (model of [...new Set(GEMINI_MODELY)]) {
    try {
      r = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        signal: AbortSignal.timeout(40000), // dlhšie ako 40 s nečakáme – skúsime ďalší model
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY, "Api-Revision": "2026-05-20" },
        body: JSON.stringify({
          model,
          system_instruction: system,
          input,
          response_format: { type: "text", mime_type: "application/json", schema }, // odpoveď presne podľa schémy
          store: false // Google si túto požiadavku neuloží do histórie
        })
      });
    } catch (e) { console.warn("Gemini", model, "neodpovedal včas – skúšam ďalší"); continue; }
    d = await r.json().catch(() => ({}));
    if (r.status === 503 || r.status === 429) { console.warn("Gemini", model, r.status, "– skúšam ďalší model"); continue; }
    break;
  }
  if (!r) throw chyba("Gemini neodpovedá, skús o chvíľu", 503);
  if (!r.ok) {
    const c = d.error?.code;
    if (r.status === 401 || r.status === 403) throw chyba("Neplatný Gemini kľúč na serveri", 500);
    if (r.status === 429) throw chyba("Bezplatný limit Gemini je na chvíľu vyčerpaný, skús o chvíľu", 429);
    if (r.status === 503) throw chyba("Gemini je teraz preťažené, skús to o chvíľu", 503);
    if (c === "model_not_found") throw chyba("Model Gemini nie je dostupný (nastav GEMINI_MODEL)", 502);
    throw chyba("Gemini neodpovedá (" + r.status + (c ? ", " + c : "") + ")", 502);
  }
  // text odpovede je v kroku typu "model_output" (pred ním môže byť krok "thought")
  const out = (d.steps || []).find(s => s.type === "model_output");
  const t = out?.content?.find(c => c.type === "text")?.text;
  if (d.status !== "completed" || !t) throw chyba("AI požiadavku nespracovala. Skús znova.", 422);
  return { demo: false, ai: model, ...JSON.parse(t) };
}

/* ---------- Claude (Anthropic API, oficiálna knižnica @anthropic-ai/sdk) ---------- */
let client = null; // klient sa vytvorí až pri prvom použití
async function claude(system, content, schema) {
  const Anthropic = require("@anthropic-ai/sdk").default;
  client ??= new Anthropic();
  try {
    const r = await client.beta.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 16000,
      // ak by Claude požiadavku odmietol, server ju sám skúsi na záložnom modeli
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema } },
      // dlhý stály úvod (pokyny + databáza) sa ukladá do cache → lacnejšie ďalšie fotky
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content }]
    });
    if (r.stop_reason === "refusal") throw chyba("AI požiadavku nespracovala. Skús znova.", 422);
    const t = r.content.find(b => b.type === "text");
    return { demo: false, ai: "claude", ...JSON.parse(t.text) };
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) throw chyba("Neplatný Claude kľúč na serveri", 500);
    if (e instanceof Anthropic.RateLimitError) throw chyba("Priveľa požiadaviek, skús o chvíľu", 429);
    if (e instanceof Anthropic.APIError) throw chyba("AI služba neodpovedá (" + e.status + ")", 502);
    throw e;
  }
}

async function analyzujJedlo({ img, type = "image/jpeg", note = "" }) {
  if (!img || typeof img !== "string") throw chyba("Chýba fotka", 400);
  if (!["image/jpeg", "image/png", "image/webp"].includes(type)) throw chyba("Nepodporovaný formát fotky", 400);
  const p = provider();
  if (p === "gemini") return gemini(SYSTEM, [{ type: "image", data: img, mime_type: type }, { type: "text", text: text(note) }], SCHEMA);
  if (p === "claude") return claude(SYSTEM, [{ type: "image", source: { type: "base64", media_type: type, data: img } }, { type: "text", text: text(note) }], SCHEMA);
  await new Promise(ok => setTimeout(ok, 1200)); return DEMO;
}

/* ---------- AI postup receptu ----------
   Z názvu a surovín (s gramami) napíše AI podrobný postup prípravy po krokoch a čas prípravy.
   Bez API kľúča (alebo keď AI zlyhá) vráti jednoduchý všeobecný postup zo surovín. */
const SYSTEM_RECEPT = `Si kuchár vo fitness appke. Dostaneš názov jedla, počet porcií a suroviny s gramami.
Napíš podrobný postup prípravy po slovensky: 4 až 10 krokov, každý krok je jedna až tri vety v rozkaze (napr. "Nakrájaj cibuľu nadrobno.").
Uveď teploty, časy a veľkosť ohňa, kde treba. Použi iba uvedené suroviny (soľ, korenie a voda sa môžu pridať).
"cas" je celkový čas prípravy v minútach. "tip" je jedna krátka rada (napr. ako jedlo skladovať alebo čím ho nahradiť), alebo prázdny reťazec.`;
const SCHEMA_RECEPT = { type: "object", additionalProperties: false, required: ["kroky", "cas", "tip"],
  properties: { kroky: { type: "array", items: { type: "string" } }, cas: num, tip: { type: "string" } } };
function postupDemo(r) {
  const s = r.items.map(x => `${x.n} (${x.g} g)`).join(", ");
  return { demo: true, cas: 20, tip: "", kroky: [`Priprav si a odváž suroviny: ${s}.`, "Suroviny, ktoré treba, umy, ošúp a nakrájaj na rovnaké kúsky.",
    "Tepelne upravované suroviny (mäso, prílohy) priprav podľa návodu na obale – mäso dôkladne prepeč.", "Všetko spoj, dochuť soľou a korením a rozdeľ na " + r.por + (r.por == 1 ? " porciu." : " porcie.")] };
}
async function postupReceptu(r) {
  const p = provider(), t = `Jedlo: ${r.n}\nPorcie: ${r.por}\nSuroviny:\n` + r.items.map(x => `- ${x.n}: ${x.g} g`).join("\n");
  try {
    if (p === "gemini") return { demo: false, ...await gemini(SYSTEM_RECEPT, [{ type: "text", text: t }], SCHEMA_RECEPT) };
    if (p === "claude") return { demo: false, ...await claude(SYSTEM_RECEPT, [{ type: "text", text: t }], SCHEMA_RECEPT) };
  } catch (e) { console.warn("AI postup receptu:", e.message); }
  return postupDemo(r);
}

module.exports = { analyzujJedlo, postupReceptu, provider, POTR, gemini, claude }; // gemini/claude používa aj AI asistent portálu (server/portal-firma.js)
