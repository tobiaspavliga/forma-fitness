/* ============================================================
   ZOZNAM FITIEK SK + CZ → src/fitka-osm.js (volá sa z appky v src/fitka.js)
   Spája dva otvorené zdroje a vyhadzuje, čo fitko nie je alebo už neexistuje:
     1. OpenStreetMap (ODbL)  – leisure=fitness_centre …, má otváracie hodiny
     2. Overture Maps Places (CDLA Permissive 2.0) – viac prevádzok, telefóny a weby
   Potom: presný filter názvov (FC, sokolovne, penzióny, e-shopy, jóga, bojové kluby…) · kontrola webu (scripts/fitka-weby.js:
   mŕtvy web, oznámený koniec, píše o posilňovni?) · zlúčenie duplicít (blízkosť, názov, telefón, web) aj s ručne overenými
   fitkami vo fitka.js. Nič sa nevymýšľa: čo zdroje neuvádzajú, ostane prázdne.
   Príprava dát: node scripts/fitka-data.mjs <priečinok>   Spustenie: node scripts/fitka-zoznam.js <priečinok> [--pis]
   ============================================================ */
const fs = require("fs"), path = require("path"), S = process.argv[2];
const J = f => JSON.parse(fs.readFileSync(path.join(S, f), "utf8"));
const nz = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const WEB = J("weby.json");
// názov jasne hovorí, že ide o posilňovňu
const SILNE = /\bgym(?!n|pl)\w{0,6}\b|gym\b|fit ?club|fit+nes+|\bfitko\b|fit ?cent|posilov|posiln|posilka|crossfit|cross ?gym|\bwork ?out|barbell|kulturistik|powerlift|bodybuild|iron ?(house|zone|club)|silov/;
const SLABE = /\bfit|fit\b|\bbody|training|trening|muscle|\bpower|strength|sportcent|sport cent|sportovni cent|sportove cent|wellness|\bsila\b|kruhov|expreska|contours|\bems\b|bodytec|xbody|x-body/;
// čo fitko nie je, hoci má v názve podobné slovo alebo zlú kategóriu v zdroji
const NIE = new RegExp(["gymnaz|gymnasi|gymnast|gymnat|gymplo|\\bgympel", "\\b(fc|fk|hc|sk|tj|afk|mfk|tk|bk|hk|sdh|ok|bc|vk|ofk|sokol|orel)\\b(?!.*(fit|gym|posil))", "skola|school|akademi|academy|kurz|\\bskolka|jazykov",
  "penzion|hotel(?!.*(fit|gym))|chata|chalup|apartm|ubytov|restaur|hospod|\\bbar\\b|kavar|kaviar|pizz|bistro|cukrar|catering|jidlo|jedlo|\\bstrava|krabic", "e-?shop|eshop|obchod|predajn|prodejn|vitamin|protein|supplement|doplnk|doplnky|nutri(?!.*gym)|\\.(store|shop)",
  "\\bjog|\\byog|pilates|tanec|tanecn|dance|\\bpole ?dance|zumba(?!.*(fit|gym))|aerobi[ck](?!.*(fit|gym))|jumping|trampol|alpinning|balet", "judo|karate|taekwon|aikido|capoeira|kickbox|thai ?box|muay|\\bbox(ing|erna|ersk|u|)\\b|\\bmma\\b|wrestl|zapas|fight|jiu|bjj|grappl|krav ?maga|sambo|serm|sebaobran|combat|martial",
  "trener(?!.*(posil|fitcent|gym))|trainer|trenerka|coach|kouc|poradc|poradenstv|vyziv|fyzio|rehab|masa[zg]|\\bspa\\b|salon|kosmet|kozmet|solar(?!.*(fit|gym|posil))|sauna(?!.*(fit|gym|posil))|lymf|hubnut|chudnut",
  "street ?work ?out|workout(ove)? (hrist|ihris|park|zona)|venkovn|vonkajs|outdoor|hriste|ihrisk|\\bpark\\b|stadion|parkour|lezeck|boulder|strelnic|bowling|kuzel|golf|tenis|squash(?!.*(fit|gym|posil))|badminton|ricochet|plavec|plavar|bazen|aqua(?!.*(fit|gym))|koupal|kupal|jazde|jezde|ranch|staj|\\bkon[ei]\\b|cyklo|\\bski\\b|lyz|hokej|futbal|fotbal|florbal|volejb|basket|atletik",
  "\\bpes|\\bpsi|\\bdog|agility|zvire|mozk|brain|mental|mind|jazyk|detsk|detsk|\\bdeti|\\bdeti|\\bkids?\\b|baby|mimin|herna|virtual|laser|escape|esport|foto|ateli|print|reklam|stroj(e|ov)? ?(pre|pro|na)|vybaven|servis|montaz|stavb|reality|financ|pohreb|auto|moto|\\bobec\\b|\\burad|\\bkostel\\b|farnost|svaz|zvaz|federa|asociac|association|federation|online|(letn|detsk|primestsk)\\w* tabor|kemp|camp(?!us)|\\bevents?\\b|zavod|beh\\b|maraton|podcast|magazin|blog|\\bteam\\b(?!.*gym)",
  "komora|zdravotni cvic|lazne|jeskyn|solna|\\bhal[ay]\\b|sports? hall|telocvic|sokolovna|arena$|areal|\\brelax|rezidenc|hernic|boxarn|intersport|insportline|potapec|hypoxi|beauty|volneho casu|volneho casu|rodinn|kryo|\\bshop|potreb|hockey|therap|terap|bolest|zdravotn|modelac|spolecensk|univerz|rychta|masaze|fan ?club", "zatvoren|zavren|uzavren|zrusen|byval|closed|moved|presun|dhl|z-box|packeta"].join("|"));
// mimo filtra NIE: názov je napriek tomu zjavne posilňovňa (napr. „Fitness & Squash“, „Fight Gym & Fitness“)
const ISTE = /fit+nes+|fit ?cent|fit ?club|gym.*(sauna|solar|squash)|fitko|posilov|posiln|crossfit/;
const TVRDE = /komora|\bsvaz|zdravotni cvic|\bshop|potreb|kryo|gymnaz|gymnasi|gymnast|eshop|e-shop|street ?work|workout(ove)? (hrist|ihris)|hriste|ihrisk|venkovn|vonkajs|outdoor|zatvoren|zavren|zrusen|byval|closed|\bpes|\bpsi|\bdog|penzion|restaur|trener|trainer|coach|poradc|predajn|prodejn|vybaven|servis|online|skola|stroj|fyzio|rehab|podcast|magazin|pole ?dance|zumba|jumping|\btanec|dance|aqua ?fit|bikini|kids|detsk|akademi|academy|challenge|mentaln|mozk|brain/;
const RETAZ = /form ?factory|holmes place|no ?limits|next\.?move|john reed|golem|cinkarn|kruhac|volcano|\bheat\b|contours|expreska|fitinn|factory pro|life ?style|džim|\bdzim/; // siete a posilňovne bez slova fitness v názve
const JEFIT = m => { const n = m.replace(/old ?school/g, ""); return !TVRDE.test(n) && (ISTE.test(n) || !NIE.test(n)) };
const SOC = /facebook\.|instagram\.|google\.|youtube\.|linktr|goo\.gl|maps\./;
const host = u => { try { return new URL(u).hostname.replace(/^www\./, "") } catch (e) { return "" } };
const tel9 = t => String(t || "").replace(/\D/g, "").slice(-9);
const km = (a, b) => Math.hypot((a.la - b.la) * 111.2, (a.lo - b.lo) * 111.2 * Math.cos(a.la * Math.PI / 180));
const VON = { dovod: {} }, von = (d, n) => { (VON.dovod[d] ??= []).push(n); return null };

/* najbližšia obec z OSM + jej správny názov (z „Prague“ a „Praha 3“ je „Praha“) */
const OB = {}; for (const K of ["SK", "CZ"]) for (const o of J("osm/" + K + "-obce.json").elements) (OB[Math.floor(o.lat * 10) + ":" + Math.floor(o.lon * 10)] ??= []).push({ la: o.lat, lo: o.lon, n: o.tags.name, p: o.tags.place, K });
function obec(p, chcem) {
  let b = null, bd = 1e9, zh = null; const c = nz(chcem).replace(/\s*\d+.*$/, "").split(/ ?[-–] ?/)[0];
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const o of OB[(Math.floor(p.la * 10) + i) + ":" + (Math.floor(p.lo * 10) + j)] || []) {
    const d = km(p, o); if (c && nz(o.n) == c && d < 15 && (!zh || d < zh.d)) zh = { ...o, d }; if (d < bd) { bd = d; b = o } }
  return zh || b && { ...b, d: bd };
}
const naz = s => String(s).replace(/\s+/g, " ").replace(/[\u{1F000}-\u{1FFFF}\u2600-\u27BF\uFE0F™®]/gu, "").replace(/^[\s|·–-]+|[\s|·–-]+$/g, "").replace(/,? (s\.? ?r\.? ?o\.?|z\.? ?s\.?|o\.? ?z\.?|a\.s\.)$/i, "").trim();
const telF = (t, K) => { const d = String(t || "").split(/[;,/]/)[0].replace(/[^\d+]/g, "").replace(/^00/, "+"); if (/^\+42[01]\d{9}$/.test(d)) return d; if (/^\d{9}$/.test(d) && K == "CZ") return "+420" + d; if (/^0\d{9}$/.test(d) && K == "SK") return "+421" + d.slice(1); return "" };
const webF = w => { if (!w) return ""; w = String(w).split(";")[0].trim(); if (!/^https?:/.test(w)) w = "https://" + w; try { const u = new URL(w); for (const k of [...u.searchParams.keys()]) if (/^(utm_|fbclid|gclid|y_source|gad)/.test(k)) u.searchParams.delete(k); return /maps|google\./.test(u.hostname) ? "" : u.href } catch (e) { return "" } };

const L = [];
// 1) OpenStreetMap
for (const K of ["SK", "CZ"]) for (const e of J("osm/" + K + "-gym.json").elements) {
  const t = e.tags || {}, n0 = naz(t.name || t.brand || ""), n = nz(n0);
  if (!n0 || t["disused:leisure"] || t["was:leisure"] || t.disused == "yes" || /closed|off$/.test(t.opening_hours || "")) { von("OSM bez názvu / zrušené", n0 || e.id); continue }
  const sp = t.sport || "", gymSp = /fitness|gym|bodybuild|weightlift|crossfit|exercise/.test(sp);
  if (t.leisure == "pitch" || t.access == "private" || !JEFIT(n) || sp && !gymSp && !SILNE.test(n)) { von("OSM nie je posilňovňa", n0); continue }
  if (t.leisure != "fitness_centre" && !SILNE.test(n) && !/fitness/.test(sp)) { von("OSM nie je posilňovňa", n0); continue }
  const wo = t.website || t["contact:website"] || "", WO = WEB[wo] || WEB["https://" + wo];
  if (!SILNE.test(n) && !SLABE.test(n) && !RETAZ.test(n) && !gymSp && !(WO?.ok && WO.gym)) { von("OSM bez dôkazu, že je to posilňovňa", n0); continue }
  const la = e.lat ?? e.center?.lat, lo = e.lon ?? e.center?.lon; if (la == null) continue;
  L.push({ z: "o", id: e.type[0] + e.id, n: n0, K, la, lo, mesto: t["addr:city"] || "", ul: [t["addr:street"] || t["addr:place"] || "", t["addr:housenumber"] || t["addr:conscriptionnumber"] || ""].filter(Boolean).join(" "), psc: t["addr:postcode"] || "",
    oh: t.opening_hours || "", tel: telF(t.phone || t["contact:phone"] || t["contact:mobile"], K), web: webF(t.website || t["contact:website"] || t.url), mail: (t.email || t["contact:email"] || "").split(/[;,]/)[0].trim(), c: .95, rok: +(e.timestamp || "").slice(0, 4) });
}
// 2) Overture
for (const x of J("ov/raw.json")) {
  const n0 = naz(x.names.primary), n = nz(n0), kat = x.taxonomy?.primary || "", a = x.addresses?.[0] || {}, K = a.country, w = webF((x.websites || [])[0]), W = WEB[(x.websites || [])[0]], soc = !w || SOC.test(w);
  const gymK = kat == "gym", spK = /^(sport_or_fitness_facility|sports_and_recreation|boot_camp|fitness_trainer|boxing_class|sport_or_recreation_club|gymnastics_center|)$/.test(kat) || x.taxonomy?.alternates?.includes("gym");
  if (!gymK && !(spK && SILNE.test(n))) continue;
  if (x.operating_status && x.operating_status != "open") { von("Overture zatvorené", n0); continue }
  if (!JEFIT(n)) { if (gymK) von("nie je posilňovňa podľa názvu", n0); continue }
  const silne = SILNE.test(n), slabe = SLABE.test(n), webGym = !soc && W?.ok && W.gym && !W.pred;
  if (!silne && !(webGym && (slabe || RETAZ.test(n)))) { von("názov ani web nepotvrdil posilňovňu", n0); continue }
  L.push({ z: "v", id: "v" + x.id.replace(/-/g, "").slice(0, 8) + "-" + x.id.replace(/-/g, "").slice(8, 11), n: n0, K, la: x.bbox.ymin, lo: x.bbox.xmin, mesto: a.locality || "", ul: (a.freeform || "").replace(/[,(].*$/, "").trim(), psc: a.postcode || "", oh: "",
    tel: telF((x.phones || [])[0], K), web: w, mail: ((x.emails || [])[0] || "").trim(), c: x.confidence, silne, webGym });
}
/* web: koniec prevádzky alebo mŕtva doména. Mŕtvy web sa neukáže; pri slabšie doloženom fitku je to dôvod vyhodiť ho */
for (const f of L) { const W = !SOC.test(f.web || "") && (WEB[f.web] || WEB[f.web?.replace(/\/$/, "")]); if (!f.web || !W) continue;
  if (W.koniec && /trvale|natrvalo|navzdy|ukoncil[ia]? (sme |jsme )?(cinnost|provoz|prevadz)|sme ukoncil/.test(nz(W.koniec))) f.koniec = W.koniec; if (!W.ok || W.pred) { f.web = ""; f.mrtvy = 1 } }
for (const f of L) { const o = obec(f, f.mesto); f.obec = o?.n || f.mesto; f.K2 = o?.K; f.mn = nz(f.obec) }

/* 3) duplicity: jadro názvu bez všeobecných slov a mesta */
const VSE = /\b(fit+nes+|fitnesscentrum|fitcentrum|fitko|fit|gym|centrum|center|centre|club|klub|studio|posilovna|posilnovna|sportcentrum|sport|wellness|and|a|the|by|s|r|o|sro|z|v|na|pro|pre|zeny|damske|crossfit)\b/g;
const jadro = f => { let s = nz(f.n).replace(/[^a-z0-9]+/g, " "); for (const t of f.mn.split(/[^a-z0-9]+/)) if (t.length > 2) s = s.replace(new RegExp("\\b" + t + "\\w*", "g"), " "); return s.replace(VSE, " ").replace(/\s+/g, " ").trim() };
const vsetko = f => nz(f.n).replace(/[^a-z0-9]/g, "");
const lev = (a, b) => { const p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { let d = p[0]; p[0] = i; for (let j = 1; j <= b.length; j++) { const q = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a[i - 1] != b[j - 1])); d = q } } return p[b.length] };
const podob = (a, b) => { const x = a.jd.replace(/ /g, ""), y = b.jd.replace(/ /g, ""), va = vsetko(a), vb = vsetko(b); if (va == vb || x && x == y) return 1;
  if (!x || !y) return (va.includes(vb) || vb.includes(va)) ? .8 : 0; if (x.length > 2 && y.length > 2 && (x.includes(y) || y.includes(x))) return .9; return 1 - lev(x, y) / Math.max(x.length, y.length) };
const ulN = f => nz(f.ul).replace(/[^a-z0-9/ ]/g, "").replace(/\b(ulica|ul|namesti|namestie|nam|trida|tr)\b/g, "").trim();
const cisla = f => (ulN(f).match(/\d+/g) || []), ulMeno = f => ulN(f).replace(/[\d/]+.*$/, "").trim();
function rovnake(a, b) {
  const d = km(a, b); if (d > 12) return false; const p = podob(a, b), h = a.web && b.web && !SOC.test(a.web) && host(a.web) == host(b.web), t = tel9(a.tel) && tel9(a.tel) == tel9(b.tel), mesto = a.mn == b.mn;
  const adr = ulMeno(a) && ulMeno(a) == ulMeno(b), cis = adr && cisla(a).some(x => cisla(b).includes(x)), ine = ulMeno(a) && ulMeno(b) && !adr;
  if (d < .06 && (p > .55 || h || t)) return true;
  if (d < .35 && (p >= .75 || t || h && p > .4)) return true;
  if (cis && mesto && (p > .55 || t || h)) return true;
  if (mesto && t && p > .55) return d < 2 || !ine;
  if (mesto && p >= .9 && a.jd.length > 2) return d < 1 || !ine || h && t;  // rovnaký názov v meste na inej ulici = iná pobočka
  if (mesto && p == 1) return d < .5 || !ine;
  return false;
}
for (const f of L) f.jd = jadro(f);
L.sort((a, b) => (a.z == "v") - (b.z == "v") || b.c - a.c);
const V = [], G = {}; const gk = (f, i = 0, j = 0) => (Math.floor(f.la * 10) + i) + ":" + (Math.floor(f.lo * 10) + j);
let zluc = 0;
for (const f of L) {
  let x = null; hl: for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const g of G[gk(f, i, j)] || []) if (g.zdr.some(y => rovnake(y, f))) { x = g; break hl }
  if (!x) { x = { ...f, zdr: [f] }; V.push(x); (G[gk(f)] ??= []).push(x) } else { zluc++; x.zdr.push(f);
    for (const k of ["ul", "psc", "oh", "tel", "web", "mail"]) if (!x[k] && f[k]) x[k] = f[k]; x.c = Math.max(x.c, f.c); if (f.koniec) x.koniec = f.koniec; x.silne ||= f.silne; x.webGym ||= f.webGym;
    if (SOC.test(x.web || "") && f.web && !SOC.test(f.web)) x.web = f.web; if (SOC.test(x.mail || "")) x.mail = "" }
}
/* 4) neexistujúce: oznámený koniec, málo istý záznam len z jedného zdroja, mŕtvy web pri slabom zázname */
const R = V.filter(f => {
  const osm = f.zdr.some(x => x.z == "o"), ov = f.zdr.some(x => x.z == "v"), zive = f.web && !SOC.test(f.web);
  if (f.K2 && f.K2 != f.K) f.K = f.K2;
  if (f.koniec) return von("web oznámil koniec", f.n + " (" + f.mn + "): " + f.koniec);
  if (osm && ov) return true;
  if (osm) return zive || f.rok >= 2022 || f.tel || f.oh ? true : von("len OSM, dávno neupravené, bez kontaktu", f.n + " (" + f.mn + ")");
  if (f.mrtvy && !f.web && f.c < .8) return von("mŕtvy web", f.n + " (" + f.mn + ")");
  if (f.c >= .6 || f.c >= .3 && f.webGym) return true; // živý vlastný web o posilňovni je dôkaz aj pri nižšej istote
  return von("málo istý záznam", f.n + " (" + f.mn + ") " + f.c.toFixed(2));
});
/* 4b) dve rôzne fitká na tom istom mieste: ak má živý web len jedno, druhé je takmer vždy jeho starý názov */
const zivy = f => f.web && !SOC.test(f.web) && f.zdr.some(x => x.webGym || WEB[x.web]?.gym);
const R2 = R.filter(f => zivy(f) || !R.some(g => g != f && zivy(g) && km(f, g) < .03 && !(f.zdr.length > 1 && new Set(f.zdr.map(x => x.z)).size > 1)) || von("starý názov na tej istej adrese", f.n + " (" + f.mn + ")"));
// skončili podľa vlastnej stránky (overené ručne)
const KONIEC = ["fitneska|poprad"];
/* 5) ručne overené fitká (fitka.js) majú prednosť – rovnaké sa zo zoznamu vynechajú */
const src = fs.readFileSync(path.join(__dirname, "../src/fitka.js"), "utf8"), m = src.match(/const FIT_OVERENE[\s\S]*?\n\];/)[0];
const FITKA = new Function(m + "; return FITKA")(), MJ = { SNV: "Spišská Nová Ves", Poprad: "Poprad" };
const OV = FITKA.map(f => ({ n: f.n.replace(/\(.*?\)/g, ""), stare: (f.n.match(/\(predtým (.*?)\)/) || [])[1], web: f.web, tel: f.tel, ul: f.a.split(",")[0], mn: nz(MJ[f.m] || f.m) })).flatMap(f => f.stare ? [f, { ...f, n: f.stare }] : [f]).map(f => ({ ...f, jd: jadro(f) }));
const T = R2.filter(f => { if (KONIEC.includes(nz(f.n) + "|" + f.mn)) return von("skončili", f.n); const o = OV.find(o => { if (o.mn != f.mn) return false; const p = podob(o, f), h = o.web && f.web && !SOC.test(o.web) && host(o.web) == host(f.web), t = tel9(o.tel) && tel9(o.tel) == tel9(f.tel), adr = ulMeno(o) && ulMeno(o) == ulMeno(f) && cisla(o).some(x => cisla(f).includes(x)); return p >= .7 || h || t || adr && (p > .3 || !o.jd || !f.jd) });
  return o ? von("už je medzi overenými", f.n + " (" + f.mn + ") = " + o.n) : true });

T.sort((a, b) => a.n.localeCompare(b.n, "sk"));
for (const f of T) if (!/\d/.test(f.ul) && vsetko({ n: f.ul }) == vsetko(f)) f.ul = ""; // v poli ulica bol len názov fitka
const riad = T.map(f => [(f.zdr.find(x => x.z == "v") || f).id, f.n, f.K, f.obec, [f.ul, [f.ul && !nz(f.ul).startsWith(f.mn) || !f.ul ? f.psc : "", f.obec].filter(Boolean).join(" ")].filter(Boolean).join(", "), +f.la.toFixed(5), +f.lo.toFixed(5), f.oh, f.tel, f.web, /^\S+@\S+\.\S+$/.test(f.mail) ? f.mail : ""]);
console.log("kandidáti", L.length, "· zlúčené", zluc, "· výsledok", T.length, "· SK", T.filter(f => f.K == "SK").length, "· CZ", T.filter(f => f.K == "CZ").length, "· z oboch zdrojov", T.filter(f => new Set(f.zdr.map(x => x.z)).size > 1).length, "· s hodinami", T.filter(f => f.oh).length, "· s webom", T.filter(f => f.web).length);
for (const [d, l] of Object.entries(VON.dovod)) { const o = []; for (let i = 0; i < 28; i++) if (l[Math.floor(i * l.length / 28)]) o.push(l[Math.floor(i * l.length / 28)]); console.log("\n– " + d, l.length, ":", [...new Set(o)].join(" ; ")) }
fs.writeFileSync(path.join(S, "vysledok.json"), JSON.stringify(T)); fs.writeFileSync(path.join(S, "vyhodene.json"), JSON.stringify(VON.dovod, null, 1));
if (process.argv.includes("--pis")) fs.writeFileSync(path.join(__dirname, "../src/fitka-osm.js"), `/* Posilňovne v SR a ČR spojené z OpenStreetMap (© prispievatelia OpenStreetMap, ODbL) a Overture Maps Places (CDLA Permissive 2.0).
   Vyrába scripts/fitka-zoznam.js: filter názvov, kontrola webov, zlúčenie duplicít. Databáza je pod licenciou ODbL.
   Riadok: [id, názov, krajina, mesto, adresa, lat, lon, otváracie hodiny (formát OSM), telefón, web, e-mail] – prázdne = zdroj neuvádza.
   id: n/w/r… = OpenStreetMap, v… = Overture */
const FITKA_OSM_DATUM = "${new Date().toLocaleDateString("sk-SK").replace(/\s/g, " ")}";
const FITKA_OSM_ZDROJ = { n: "OpenStreetMap a Overture Maps", lic: "© prispievatelia OpenStreetMap, ODbL · © Overture Maps Foundation, CDLA Permissive 2.0", url: "https://overturemaps.org/" };
const FITKA_OSM = [
${riad.map(r => JSON.stringify(r)).join(",\n")}
];
`);
