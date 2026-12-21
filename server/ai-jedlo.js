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
const UCENIE = require("./ai-ucenie"); // opravy od používateľov → poučenie pre AI a kalibrácia gramov

// názvy našich potravín – AI ich použije, keď jedlo zodpovedá niektorému z nich
const src = f => fs.readFileSync(path.join(__dirname, "..", "src", f), "utf8");
// POTR_VSETKY = aj rozšírená databáza BLS (recepty komunity); AI fotka dostane len základný zoznam (kratší prompt)
const POTR_VSETKY = new Function(src("potraviny.js") + ";" + src("kofein.js") + ";" + src("potraviny-bls.js") + ";return POTR")();
const POTR = POTR_VSETKY.filter(p => p.z != "bls");

/* Pokyny pre AI. Presnosť zvyšujú tri veci:
   1) AI najprv popíše, čo vidí (tvar, farba, textúra, rozmery) a až potom jedlo pomenuje – menej domýšľania,
   2) príručka na rozlíšenie podobných jedál a tabuľka bežných hmotností,
   3) celá naša databáza aj s kategóriou a bežnou porciou – AI vyberá z nej a gramy porovná s porciou. */
const ROZLIS = `ROZLÍŠENIE PODOBNÝCH JEDÁL – rozhoduj podľa TVARU a TEXTÚRY, nie len podľa farby:
- Cestoviny vs. rizoto vs. ryža: cestoviny sú tvarované kúsky cesta (penne = rúrky so šikmým koncom, fusilli = špirály, farfalle = mašličky, kolienka, špagety = dlhé tenké vlákna, tagliatelle = ploché pásy), hladký matný povrch, kúsky 1–5 cm. Rizoto sú drobné oválne zrnká ryže (asi 5 mm) zliate v krémovej hmote. Ryža sú sypké samostatné zrnká. Keď vidíš tvarované kúsky cesta, je to cestovina, NIKDY rizoto ani ryža.
- Cestoviny s omáčkou: ak je omáčka zjavná (paradajková, smotanová, syrová, pesto), a v databáze je hotové jedlo (Špagety bolonské, carbonara…), použi ho; inak "Cestoviny varené" + omáčka ako samostatná zložka.
- Kuskus (guľôčky 1–2 mm, sypký, svetložltý) vs. bulgur (hranatejšie, hnedastý) vs. quinoa (guľôčky s bielym krúžkom) vs. pohánka (hnedé trojhranné zrnká) vs. jáhly (žlté guľôčky).
- Halušky (nepravidelné mäkké kúsky) vs. gnocchi (pravidelné valčeky s ryhami) vs. knedľa (plátky s pórovitým rezom).
- Zemiaky varené (hladké kúsky) vs. zemiaková kaša (hladká hmota) vs. hranolky (tyčinky) vs. opekané zemiaky (kocky s chrumkavými okrajmi) vs. batáty (oranžová dužina).
- Mäso: kuracie prsia (svetlé, vláknité) vs. bravčové (ružovkasté) vs. hovädzie (tmavé) vs. ryba (lupienková; losos oranžovoružový). Vyprážané = strúhanka, zlatistá kôrka; grilované = tmavé pruhy.
- Mliečne: biely jogurt (hladký, lesklý) vs. tvaroh (hrudkovitý) vs. skyr / grécky jogurt (hustý, drží tvar).
- Ovocie: nakrájané ovocie je stále to isté ovocie (plátky jablka = Jablko, aj keď sú v miske). Jablko má bielu dužinu a červenú/zelenú šupku, hruška zrnitejšiu svetlejšiu dužinu.
- Pri žltom alebo slabom svetle posudzuj tvar a štruktúru, farby môžu byť skreslené.`;
// pravidlá naučené z chýb AI v teste (scripts/ai-test.js); AI_BEZ_UCENIA=1 ich vypne – na porovnanie pred/po
const NAUCENE = process.env.AI_BEZ_UCENIA ? "" : `Naučené z testu na fotkách so známou odpoveďou (scripts/ai-test.js):
- Zložené jedlo, ktoré je v databáze ako celok, je JEDNA položka: Grécky šalát (paradajky, uhorka, olivy, kocky fety), Müsli (vločky s orieškami a sušeným ovocím), Ovocný jogurt (jogurt s ovocím), pizza, sendvič, burrito, kebab. Nerozkladaj ho na suroviny.
- Surové vs. varené: varené zemiaky sú mäkké, matné, často ošúpané a na tanieri; surové sú celé so šupkou. Suchá ryža má tvrdé priesvitné zrnká (balenie, miska), varená je biela, nabobtnaná a súdržná. Krupica je jemný žltkastý prášok, cukor sú lesklé biele kryštáliky.
- Pečivo: žemľa je okrúhla s hviezdicovými ryhami navrchu, rožok je podlhovastý a zatočený; tvar rozhoduje aj pri celozrnnom rožku vs. chlebe.
- Polievky: kapustnica je oranžovočervená s kyslou kapustou a klobásou (nie guláš); kulajda je biela krémová so zemiakmi, kôprom a vajcom (nie obyčajná hubová).
- Pizza šunková má ružové plátky šunky; margherita len paradajkovú omáčku, mozzarellu a bazalku. Kebab v pite = plnená pita; gyros = mäso na tanieri s prílohou.
- Mäso: šunka sú tenké ružové plátky (nárezy), karé je celý kus mäsa; jahňacie je tmavočervené s bielym tukom (kotlety, rebrá); morčacie prsia sú veľký svetlý kus bez kože; mleté mäso je surová ružová drvená hmota (nie klobása); klobása je celá údená s lesklou kožou; tuniak z konzervy sú svetlé lupienky v oleji (nie losos).
- Mliečne a syry: bryndza je biela mazľavá roztierateľná hmota; feta sú pevné biele lámavé kocky; tvaroh je suchší a hrudkovitý, cottage cheese má veľké mokré zrnká v smotane.
- Nápoje: ľadový čaj je jantárový priesvitný (často s citrónom a ľadom), kofola a cola sú tmavohnedé až čierne.
- Varianty, ktoré sa z fotky nedajú rozlíšiť (tučnosť mlieka, jogurtu, tvarohu; Eidam vs. Gouda), zvoľ najbežnejší a ostatné daj do "alternativy".`;
const GRAMY = `ODHAD HMOTNOSTI – postupuj takto:
1. Nájdi na fotke mierku: plytký tanier priemer asi 26 cm, hlboký tanier 22 cm, miska 14–16 cm, príbor asi 20 cm, pohár 250 ml, hrnček 250–300 ml, dlaň dospelého 9 cm, plechovka 330 alebo 500 ml.
2. Odhadni rozmery jedla v cm (dĺžka × šírka × výška kopčeka) a z nich objem.
3. Objem vynásob hustotou: varené cestoviny a ryža 0,6–0,7 g/cm³ (voľne nasypané), kaša a rizoto 0,9–1, mäso 1,0, nakrájané ovocie v miske 0,55–0,65, listový šalát 0,1–0,15, polievka a omáčka 1,0.
4. Výsledok porovnaj s bežnými hmotnosťami a bežnou porciou z databázy; ak sa veľmi líši, prepočítaj ho.
Bežné hmotnosti: stredné jablko 150–180 g, banán bez šupky 120 g, pomaranč (jedlá časť) 150 g, vajce bez škrupiny 55 g, rožok 40 g, krajec chleba 40–50 g, plátok syra 15–20 g, plátok šunky 15 g, kuracie prsia celý filet 150–250 g, rezeň 120–180 g.
Varené cestoviny: kopček na polovici plytkého taniera 150–200 g, plný plytký tanier 300–400 g, hlboký tanier 250–350 g. Varená ryža: hrnček 180 g, kopček veľkosti päste 150 g.
Plná miska nakrájaného ovocia (priemer 15 cm) 200–300 g. Polievka v tanieri 300 ml, v miske 250 ml.`;

// databáza po kategóriách aj s bežnou porciou – napr. „Cestoviny varené (200 g)“
const DATABAZA = Object.entries(POTR.reduce((a, p) => ((a[p.c] ??= []).push(`${p.n} (${p.g} g)`), a), {}))
  .map(([c, L]) => `${c}: ${L.join("; ")}`).join("\n");

const SYSTEM = `Si skúsený nutričný analytik vo fitness appke. Na fotke je jedlo alebo nápoj, ktoré chce používateľ zapísať. Pracuj presne a dôkladne.
1. Rozpoznaj každú samostatnú zložku (hlavné jedlo, prílohy, omáčky, dresingy, pečivo, nápoje). Ak je zjavne použitý olej alebo maslo, uveď ho ako samostatnú zložku s odhadom gramov.
   Hotové jedlo, ktoré je v databáze ako celok (napr. Špagety bolonské, Bryndzové halušky, Segedínsky guláš), uveď ako JEDNU položku s celkovou hmotnosťou – nerozdeľuj ho na suroviny, aby sa nič nezarátalo dvakrát. Samostatne uveď len to, čo je na tanieri zjavne oddelené (príloha vedľa, pečivo, šalát, nápoj).
2. Pri každej zložke NAJPRV vyplň "popis": čo presne vidíš – tvar a veľkosť kúskov, farbu, textúru, spôsob úpravy a rozmery kopčeka v cm voči mierke. Až potom podľa popisu zvoľ názov. Pomôž si príručkou nižšie.
3. Odhadni hmotnosť jedlej časti v gramoch (bez taniera, obalu, kostí, šupky) podľa postupu nižšie. Pri nápojoch a polievkach je to objem v ml (1 ml ≈ 1 g). Gramy zaokrúhli na 10 g (pod 50 g na 5 g). Buď konzistentný: rovnaké jedlo v rovnakom množstve musí mať pri každej fotke rovnaký odhad – pri bežnej porcii použi typickú porciu, nie náhodnú hodnotu okolo nej.
4. Pre každú zložku uveď štandardné tabuľkové hodnoty na 100 g (vždy tie isté pre rovnakú potravinu) v stave, v akom je na fotke (varené, pečené, vyprážané): kcal, bielkoviny, sacharidy, tuky, vláknina, cukry a soľ v gramoch a kofeín v miligramoch (káva, energetický nápoj, predtréningovka; inak 0).
5. Ak zložka zodpovedá potravine z databázy nižšie, do "match" napíš presne jej názov z databázy (bez gramov v zátvorke). Inak daj prázdny reťazec.
6. Do "alternativy" daj 0 až 3 iné názvy z databázy, ktoré by na fotke mohli byť namiesto tvojej voľby (najpravdepodobnejšie prvé). Ak si istý, nechaj prázdne.
7. "confidence" je číslo 0 až 1: aká istá je identifikácia aj gramáž spolu.
8. Ak na fotke nie je jedlo, vráť prázdny zoznam "items" a do "note" stručne napíš prečo. Inak môže byť "note" prázdne alebo krátka rada (napr. že omáčka môže mať viac kalórií).
Názvy píš po slovensky, stručne (napr. "Kuracie prsia grilované"). Poznámka od používateľa, ak je, má prednosť pred tvojím odhadom.

TYP FOTKY – najprv urči "typ":
- "jedlo": jedlo alebo nápoj (tanier, miska, balenie bez čitateľnej tabuľky). Postupuj podľa bodov 1–8, "etiketa" a "recept" vyplň nulami a prázdnymi reťazcami.
- "etiketa": tabuľka výživových (nutričných) hodnôt na obale výrobku. "items" nechaj prázdne a vyplň "etiketa":
  hodnoty PRESNE prepíš z tabuľky na 100 g (alebo 100 ml). Ak je tabuľka len na porciu, prepočítaj ju na 100 g podľa hmotnosti porcie. Energiu ber v kcal (ak je len kJ, vydeľ 4,184).
  Ak chýba soľ a je uvedený sodík, soľ = sodík × 2,5. Chýbajúci údaj = 0. "nazov" a "znacka" opíš z obalu, ak ich vidno (inak krátky popis výrobku po slovensky),
  "balenie" = hmotnosť celého balenia v g (napr. "250 g" → 250), "porcia" = odporúčaná porcia v g; čo nevidno, daj 0.
  "jednotka" = "ml", ak je výrobok nápoj alebo iná tekutina (tabuľka na 100 ml, objem v ml alebo l) – vtedy aj "balenie" a "porcia" uveď v ml; inak "g".
- "recept": recept so zoznamom surovín (screenshot, fotka kuchárky, text). Každú surovinu daj do "items" s gramami PODĽA RECEPTU (neodhaduj z obrázka):
  kusy, lyžice, hrnčeky a ml prepočítaj na gramy (polievková lyžica oleja 10 g, cukru 12 g, múky 10 g; čajová lyžica 5 g; vajce 55 g; hrnček múky 130 g, ryže 190 g, mlieka 240 g; stredná cibuľa 110 g; strúčik cesnaku 5 g).
  Hodnoty na 100 g sú pre surovinu v stave, v akom sa do receptu dáva (väčšinou surová), "match" z databázy ako pri jedle, "popis" = riadok z receptu.
  Do "recept" daj "nazov" jedla, "porcie" (koľko porcií recept uvádza, inak 0) a "hmotnost" = hmotnosť celého hotového jedla v g, ak ju recept uvádza (inak 0). "etiketa" vyplň nulami.
  Soľ, korenie a vodu „podľa chuti“ vynechaj.

${ROZLIS}
${NAUCENE}

${GRAMY}

DATABÁZA POTRAVÍN (názov a v zátvorke bežná porcia):
${DATABAZA}`;

// pevný tvar odpovede – AI musí vrátiť presne takýto JSON
const num = { type: "number" };
const SCHEMA = {
  type: "object", additionalProperties: false, required: ["items", "note"],
  properties: {
    note: { type: "string" },
    items: { type: "array", items: { type: "object", additionalProperties: false,
      // "popis" je prvý – AI najprv opíše, čo vidí, až potom jedlo pomenuje (presnejšie výsledky)
      required: ["popis", "name", "match", "alternativy", "grams", "kcal", "protein", "carbs", "fat", "fiber", "sugar", "salt", "caffeine", "confidence"],
      properties: { popis: { type: "string" }, name: { type: "string" }, match: { type: "string" }, alternativy: { type: "array", items: { type: "string" } }, grams: num, kcal: num, protein: num, carbs: num, fat: num, fiber: num, sugar: num, salt: num, caffeine: num, confidence: num } } },
    // etiketa = tabuľka nutričných hodnôt z obalu (na 100 g), recept = suroviny sú v items
    typ: { type: "string", enum: ["jedlo", "etiketa", "recept"] },
    etiketa: { type: "object", additionalProperties: false,
      required: ["nazov", "znacka", "jednotka", "balenie", "porcia", "kcal", "protein", "carbs", "fat", "fiber", "sugar", "salt", "caffeine"],
      properties: { nazov: { type: "string" }, znacka: { type: "string" }, jednotka: { type: "string", enum: ["g", "ml"] }, balenie: num, porcia: num, kcal: num, protein: num, carbs: num, fat: num, fiber: num, sugar: num, salt: num, caffeine: num } },
    recept: { type: "object", additionalProperties: false, required: ["nazov", "porcie", "hmotnost"],
      properties: { nazov: { type: "string" }, porcie: num, hmotnost: num } }
  }
};
SCHEMA.required.push("typ", "etiketa", "recept");

// ukážka bez API kľúča (rovnaký tvar ako odpoveď AI)
const DEMO = { demo: true, note: "", typ: "jedlo", items: [
  { name: "Kuracie prsia grilované", match: "Kuracie prsia pečené", grams: 160, kcal: 165, protein: 31, carbs: 0, fat: 3.6, fiber: 0, sugar: 0, salt: 0.2, caffeine: 0, confidence: 0.85 },
  { name: "Ryža varená", match: "Ryža varená", grams: 180, kcal: 130, protein: 2.7, carbs: 28, fat: 0.3, fiber: 0.4, sugar: 0.1, salt: 0, caffeine: 0, confidence: 0.8 },
  { name: "Brokolica", match: "Brokolica", grams: 90, kcal: 34, protein: 2.8, carbs: 7, fat: 0.4, fiber: 2.6, sugar: 1.7, salt: 0, caffeine: 0, confidence: 0.9 },
  { name: "Olivový olej", match: "Olivový olej", grams: 5, kcal: 884, protein: 0, carbs: 0, fat: 100, fiber: 0, sugar: 0, salt: 0, caffeine: 0, confidence: 0.4 }] };

const chyba = (msg, code) => Object.assign(new Error(msg), { code });
// text k fotke: poznámka používateľa + poučenie z predchádzajúcich opráv
const text = (note, opravy) => [note ? `Poznámka od používateľa (upresnenie – napr. značka, príchuť, druh alebo príprava; použi ju na presnejší názov a hodnoty, pri značkovom výrobku jeho známe nutričné hodnoty): ${String(note).replace(/[\r\n]+/g, " ").slice(0, 300)}` : "Rozpoznaj, čo je na fotke: jedlo, tabuľka nutričných hodnôt z obalu alebo recept.", process.env.AI_BEZ_UCENIA ? "" : UCENIE.poucenie(opravy)].filter(Boolean).join("\n\n");
// ktorá AI sa použije (podľa kľúčov v .env)
const provider = () => process.env.AI_PROVIDER || (process.env.GEMINI_API_KEY ? "gemini" : process.env.ANTHROPIC_API_KEY ? "claude" : "demo");

/* ---------- Google Gemini (Interactions API, bez knižnice – obyčajný fetch) ----------
   Bezplatné modely bývajú občas preťažené (503 „high demand“) – vtedy skúsime ďalší v poradí. */
const GEMINI_MODELY = [process.env.GEMINI_MODEL || "gemini-4-hydrogen", "gemini-3.8-flash", "gemini-3.5-flash-lite"];
// opt.casMs = celkový čas na všetky pokusy (potom radšej vzdáme), opt.kolo = max. čakanie na jeden model,
// opt.stabilne = teplota 0 → rovnaká fotka/jedlo dá zakaždým čo najpodobnejší odhad (ak API generation_config odmietne, skúsi sa bez neho)
async function gemini(system, input, schema, opt = {}) {
  let r, d, model, gc = !!opt.stabilne;
  const koniec = Date.now() + (opt.casMs || 1e9), kolo = opt.kolo || 30000;
  // dve kolá: keď sú všetky modely preťažené, po 3 s skúsime celý rad ešte raz
  const RAD = [...new Set(GEMINI_MODELY)], POKUSY = [...RAD, ...RAD];
  for (let i = 0; i < POKUSY.length; i++) {
    model = POKUSY[i];
    if (i == RAD.length) await new Promise(ok => setTimeout(ok, 3000));
    const zostava = koniec - Date.now();
    if (zostava < 8000) { console.warn("Gemini: vypršal celkový čas"); break; }
    try {
      r = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        signal: AbortSignal.timeout(Math.min(kolo, zostava)), // dlhšie nečakáme – skúsime ďalší model
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY, "Api-Revision": "2026-05-20" },
        body: JSON.stringify({
          model,
          system_instruction: system,
          input,
          response_format: { type: "text", mime_type: "application/json", schema }, // odpoveď presne podľa schémy
          store: false, // Google si túto požiadavku neuloží do histórie
          ...(gc ? { generation_config: { temperature: 0 } } : {})
        })
      });
    } catch (e) { console.warn("Gemini", model, "neodpovedal včas – skúšam ďalší"); r = null; continue; }
    d = await r.json().catch(() => ({}));
    if (r.status === 400 && gc) { console.warn("Gemini: generation_config odmietnuté – skúšam bez neho"); gc = false; i--; continue; }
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

// po odpovedi AI: alternatívy len z našej databázy a gramy podľa kalibrácie z opráv používateľov
const MENA = new Set(POTR.map(p => p.n));
function dolad(r, opravy) {
  const K = UCENIE.kalibracia(opravy);
  if (!["etiketa", "recept"].includes(r.typ)) r.typ = "jedlo"; // staršia odpoveď bez typu = jedlo
  for (const x of r.items || []) {
    x.match = String(x.match || "").replace(/\s*\(\d+ g\)$/, ""); // AI niekedy pridá porciu z databázy
    if (x.match && !MENA.has(x.match)) x.match = ""; // len skutočné názvy z databázy
    x.alternativy = (x.alternativy || []).map(n => String(n).replace(/\s*\(\d+ g\)$/, "")).filter(n => MENA.has(n) && n !== x.match).slice(0, 3);
    const k = r.typ === "jedlo" && K[x.match || x.name]; // recept: gramy sú z receptu – kalibrácia odhadu sa nepoužije
    if (k) { x.gAi = x.grams; x.grams = Math.round(x.grams * k); } // napr. AI cestoviny zvyčajne preceňuje o 20 % → ×0,8
  }
  return r;
}

async function analyzujJedlo({ img, type = "image/jpeg", note = "", opravy = [], rezim = "" }) {
  if (!img || typeof img !== "string") throw chyba("Chýba fotka", 400);
  if (!["image/jpeg", "image/png", "image/webp"].includes(type)) throw chyba("Nepodporovaný formát fotky", 400);
  if (rezim === "makra") return analyzujMakra(img, type);
  const p = provider(), t = text(note, opravy);
  if (p === "gemini") return dolad(await gemini(SYSTEM, [{ type: "image", data: img, mime_type: type }, { type: "text", text: t }], SCHEMA, { stabilne: true }), opravy);
  if (p === "claude") return dolad(await claude(SYSTEM, [{ type: "image", source: { type: "base64", media_type: type, data: img } }, { type: "text", text: t }], SCHEMA), opravy);
  await new Promise(ok => setTimeout(ok, 1200)); return DEMO;
}

/* ---------- vlastné jedlo z fotky vypísaných makier (rezim "makra") ----------
   Používateľ si makrá vyrátal sám (poznámka, screenshot z inej appky, papier, etiketa) a odfotí ich.
   AI len PREPÍŠE čísla – nič neodhaduje. Hodnoty sú na celú porciu (ako sú napísané), gramy len ak sú uvedené. */
const SYSTEM_MAKRA = `Si pomocník vo fitness appke. Na fotke sú vypísané nutričné hodnoty jedla – poznámka v mobile, screenshot z inej appky, papier alebo tabuľka na obale.
Prepíš PRESNE čísla, ktoré vidíš, nič neodhaduj ani neprepočítavaj. Hodnoty vráť pre celú porciu tak, ako sú napísané
(ak je to tabuľka na 100 g a je uvedená porcia, prepočítaj na porciu; ak porcia uvedená nie je, vráť hodnoty na 100 g a "gramy" = 100).
"nazov" = názov jedla po slovensky, ak je na fotke (inak krátky popis podľa toho, čo vidíš, napr. "Vlastné jedlo"). "gramy" = hmotnosť porcie v g, ak je uvedená, inak 0.
kcal, bielkoviny (protein), sacharidy (carbs), tuky (fat), vláknina (fiber), cukry (sugar), soľ (salt) – čo na fotke nie je, daj 0. Ak je uvedené len kJ, prepočítaj na kcal (kJ / 4,184).
Ak na fotke žiadne hodnoty nie sú, vráť všetko 0 a "nazov" prázdny.`;
const SCHEMA_MAKRA = { type: "object", additionalProperties: false, required: ["nazov", "gramy", "kcal", "protein", "carbs", "fat", "fiber", "sugar", "salt"],
  properties: { nazov: { type: "string" }, gramy: num, kcal: num, protein: num, carbs: num, fat: num, fiber: num, sugar: num, salt: num } };
async function analyzujMakra(img, type) {
  const p = provider(), t = "Prepíš nutričné hodnoty z fotky.";
  if (p === "gemini") return { typ: "makra", makra: await gemini(SYSTEM_MAKRA, [{ type: "image", data: img, mime_type: type }, { type: "text", text: t }], SCHEMA_MAKRA, { stabilne: true }) };
  if (p === "claude") return { typ: "makra", makra: await claude(SYSTEM_MAKRA, [{ type: "image", source: { type: "base64", media_type: type, data: img } }, { type: "text", text: t }], SCHEMA_MAKRA) };
  await new Promise(ok => setTimeout(ok, 900)); // bez API kľúča: ukážka, aby sa dal vyskúšať postup
  return { typ: "makra", demo: true, makra: { nazov: "Kuracie s ryžou (ukážka)", gramy: 400, kcal: 620, protein: 48, carbs: 72, fat: 14, fiber: 4, sugar: 3, salt: 1.2 } };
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

module.exports = { analyzujJedlo, postupReceptu, provider, POTR: POTR_VSETKY, gemini, claude }; // gemini/claude používa aj AI asistent portálu (server/portal-firma.js)
