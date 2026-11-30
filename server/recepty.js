/* ============================================================
   RECEPTY KOMUNITY – zdieľané medzi všetkými používateľmi appky
   Recept pridá ktokoľvek; uloží sa na serveri (server/data/recepty.json), takže ho hneď
   vidia aj ostatní a nemusíme appku aktualizovať. Ostatní ho hodnotia 1–5 hviezdičkami.
   Nutričné hodnoty prepočíta SERVER z našej databázy potravín (POTR) – appka posiela len
   názvy surovín a gramy, takže sa hodnoty nedajú podvrhnúť. Postup prípravy napíše AI.
   API:
   GET  /api/recepty            → zoznam (najlepšie hodnotené hore)
   POST /api/recepty            → nový recept {n, por, by, items:[{n, g}]}
   POST /api/recepty/<id>/hodnotenie → {by, stars: 1–5} (jeden hlas na používateľa, dá sa zmeniť)
   V ostrej verzii: tabuľka v Supabase namiesto súboru.
   ============================================================ */
const fs = require("fs"), path = require("path");
const { postupReceptu, POTR } = require("./ai-jedlo");

const FILE = path.join(__dirname, "data", "recepty.json");
const NK = ["k", "p", "s", "f", "fi", "su", "sa"];          // kcal a živiny (g)
const r1 = x => Math.round(x * 10) / 10;
const chyba = (msg, code) => Object.assign(new Error(msg), { code });

/* výpočet: súčet surovín → na 100 g a na 1 porciu */
function hodnoty(items, por) {
  const sum = Object.fromEntries(NK.map(k => [k, 0])); let g = 0;
  for (const x of items) { const p = POTR.find(p => p.n === x.n); g += x.g; for (const k of NK) sum[k] += (p[k] || 0) * x.g / 100; }
  const na = d => Object.fromEntries(NK.map(k => [k, k === "k" ? Math.round(sum[k] / d) : r1(sum[k] / d)]));
  return { g: Math.round(g), gp: Math.round(g / por), h100: na(g / 100), hp: na(por) };
}
// priemer hviezdičiek a počet hlasov
const skore = r => { const v = Object.values(r.hl || {}); return { avg: v.length ? r1(v.reduce((a, b) => a + b, 0) / v.length) : 0, cnt: v.length }; };

/* ukážkové recepty pri prvom spustení (aby zoznam nebol prázdny) */
const SEED = [
  ["Proteínové palacinky", 2, "marek.fit", [["Ovsené vločky", 80], ["Srvátkový proteín", 30], ["Vajce slepačie", 110], ["Banán", 120]], { "lucia.run": 5, "dano.lift": 4, "marek.fit": 5 }],
  ["Losos s batátmi a špenátom", 1, "lucia.run", [["Losos", 150], ["Batáty", 250], ["Špenát", 60], ["Olivový olej", 5]], { "marek.fit": 5, "dano.lift": 5 }],
  ["Tuniakový wrap", 1, "dano.lift", [["Tortilla pšeničná", 60], ["Tuniak vo vlastnej šťave", 120], ["Grécky jogurt 0 %", 50], ["Uhorka šalátová", 60]], { "marek.fit": 4 }],
  ["Kuracie s ryžou a brokolicou", 2, "marek.fit", [["Kuracie prsia (surové)", 300], ["Ryža biela (suchá)", 150], ["Brokolica", 250], ["Olivový olej", 10], ["Cesnak", 6]], { "lucia.run": 4, "dano.lift": 5, "eva.fit": 4 }],
  ["Tvaroh s jahodami a medom", 1, "eva.fit", [["Tvaroh nízkotučný", 250], ["Jahody", 150], ["Med", 15]], { "marek.fit": 5, "lucia.run": 4 }]
];
let DB = null;
function load() {
  if (DB) return DB;
  try { DB = JSON.parse(fs.readFileSync(FILE, "utf8")); }
  catch (e) {
    DB = SEED.map(([n, por, by, it, hl], i) => {
      const items = it.map(([n, g]) => ({ n, g }));
      return { id: "r" + (i + 1), n, por, by, at: "2026-11-01", items, ...hodnoty(items, por), hl, ...postupDemo0(n) };
    });
    save();
  }
  return DB;
}
const save = () => { fs.mkdirSync(path.dirname(FILE), { recursive: true }); fs.writeFileSync(FILE, JSON.stringify(DB, null, 1)); };
// ukážkové recepty majú ručne napísaný postup
function postupDemo0(n) {
  const P = {
    "Proteínové palacinky": [["Do mixéra daj ovsené vločky, proteín, vajcia a ošúpaný banán.", "Rozmixuj na hladké cesto. Ak je husté, pridaj 2–3 lyžice vody.", "Rozohrej nepriľnavú panvicu na strednom ohni a jemne ju vytri kvapkou oleja.", "Nalievaj menšie palacinky (asi 2 lyžice cesta) a peč 1–2 minúty, kým sa na povrchu neurobia bublinky.", "Otoč a peč ešte asi minútu do zlatista.", "Podávaj s ovocím alebo jogurtom."], 15, "Cesto vydrží v chladničke do druhého dňa."],
    "Losos s batátmi a špenátom": [["Rúru predhrej na 200 °C.", "Batáty ošúp, nakrájaj na kocky asi 2 cm, premiešaj s polovicou oleja, soľou a korením.", "Batáty peč na plechu s papierom na pečenie 15 minút.", "Lososa osoľ, okoreň a polož k batátom. Peč spolu ešte 10–12 minút, kým losos nie je vo vnútri nepriehľadný.", "Na zvyšku oleja krátko (1–2 min) podus špenát, kým nezvädne.", "Podávaj losos s batátmi na špenáte."], 30, "Namiesto batátov môžeš použiť obyčajné zemiaky."],
    "Tuniakový wrap": [["Tuniaka sceď a v miske ho rozdrv vidličkou.", "Primiešaj grécky jogurt, osoľ a okoreň.", "Uhorku nakrájaj na tenké pásiky.", "Tortillu krátko zohrej na suchej panvici (15 s z každej strany), aby sa nelámala.", "Na tortillu natri tuniakovú zmes, pridaj uhorku a pevne ju zroluj.", "Prekroj šikmo na polovicu."], 8, "Ideálne na desiatu – zabaľ do alobalu."],
    "Kuracie s ryžou a brokolicou": [["Ryžu prepláchni a uvar v osolenej vode podľa návodu (asi 12–15 minút).", "Kuracie prsia nakrájaj na kocky, osoľ, okoreň.", "Na panvici rozohrej olej a kuracie mäso opekaj na vyššom ohni 6–8 minút, kým nie je prepečené.", "Na posledné 2 minúty pridaj nadrobno nakrájaný cesnak.", "Brokolicu rozober na ružičky a var v osolenej vode alebo na pare 4–5 minút.", "Rozdeľ ryžu, mäso a brokolicu do 2 krabičiek."], 25, "Meal prep: v chladničke vydrží 3 dni."],
    "Tvaroh s jahodami a medom": [["Jahody umy a odstráň stopky.", "Polovicu jahôd rozmixuj alebo roztlač vidličkou.", "Tvaroh vymiešaj s roztlačenými jahodami do krému.", "Navrch daj zvyšné nakrájané jahody a polej medom."], 5, "Mrazené jahody nechaj najprv rozmraziť."]
  }[n];
  return { kroky: P[0], cas: P[1], tip: P[2], demo: true }; // ručne napísaný postup (nie od AI)
}

/* zoznam: najlepšie hodnotené hore (priemer, potom počet hlasov, potom novšie) */
const zoznam = () => load().map(r => ({ ...r, ...skore(r) })).sort((a, b) => b.avg - a.avg || b.cnt - a.cnt || b.at.localeCompare(a.at));

async function pridaj(b) {
  const n = String(b.n || "").trim().slice(0, 60), por = Math.round(+b.por), by = String(b.by || "anonym").slice(0, 30);
  if (n.length < 2) throw chyba("Zadaj názov receptu", 400);
  if (!(por >= 1 && por <= 20)) throw chyba("Počet porcií musí byť 1 až 20", 400);
  const items = (Array.isArray(b.items) ? b.items : []).map(x => ({ n: String(x.n), g: Math.round(+x.g) })).filter(x => x.g > 0);
  if (!items.length || items.length > 30) throw chyba("Recept musí mať 1 až 30 surovín", 400);
  for (const x of items) {
    if (!POTR.some(p => p.n === x.n)) throw chyba("Neznáma surovina: " + x.n, 400);
    if (x.g > 5000) throw chyba("Priveľa gramov: " + x.n, 400);
  }
  const ai = await postupReceptu({ n, por, items });            // AI napíše postup
  const r = { id: "r" + Date.now().toString(36), n, por, by, at: new Date().toISOString().slice(0, 10), items, ...hodnoty(items, por), hl: {},
    kroky: ai.kroky.slice(0, 12).map(String), cas: Math.round(ai.cas) || 0, tip: String(ai.tip || ""), demo: !!ai.demo };
  load().push(r); save();
  return { ...r, ...skore(r) };
}

function hodnot(id, b) {
  const r = load().find(r => r.id === id), s = Math.round(+b.stars), by = String(b.by || "").slice(0, 30);
  if (!r) throw chyba("Recept neexistuje", 404);
  if (!by || !(s >= 1 && s <= 5)) throw chyba("Hodnotenie musí byť 1 až 5 hviezdičiek", 400);
  (r.hl ??= {})[by] = s; save();
  return { ...r, ...skore(r) };
}

module.exports = { zoznam, pridaj, hodnot };
