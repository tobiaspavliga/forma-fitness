/* ============================================================
   PORTÁL MAJITEĽA FITKA – backend (web: /portal)
   Samostatné „virtuálne prostredie“ pre majiteľa a jeho tím:
   členovia, permanentky a cenník, turniket a živá obsadenosť, stroje, rozvrh,
   bar/shop, zamestnanci a výplaty, financie, rozpočet, analytika, marketing.

   Bezpečnosť:
   - heslá sa ukladajú len ako scrypt hash so soľou (nikdy čitateľne)
   - prihlásenie = náhodný token v HttpOnly cookie, na serveri je len jeho SHA-256
   - obmedzenie pokusov o prihlásenie (8 za 15 min z jednej IP)
   - POST len ako JSON a z tej istej adresy (ochrana pred CSRF)
   - role: majiteľ, manažér, recepcia, tréner – server kontroluje každú akciu

   PREPOJENIE S APPKOU (bez prihlásenia majiteľa – volá ju mobilná appka):
   GET  /api/app/fitko   → názov, cenník (ceny z portálu!), obsadenosť, oznam
   POST /api/app/nakup   → objednávka permanentky v appke → platí, keď recepcia potvrdí platbu (v ukážkovom fitku hneď)
   POST /api/app/kluc    → kľúč člena na podpisovanie QR (len prihlásený a spárovaný telefón)
   POST /api/app/vstup   → vstup cez QR fitka alebo NFC nálepku (server/vstup.js)
   /api/turniket/*       → ovládač turniketu: čakanie na „otvor“ a QR člena z čítačky
   Cenu berie server z cenníka – appka posiela len id permanentky, takže sa nedá podvrhnúť.
   V ostrej verzii: platba cez platobnú bránu (Stripe webhook) a prihlásenie cez Supabase.

   Dáta: server/data/portal.json (nie je na GitHube).
   ============================================================ */
const path = require("path"), crypto = require("crypto");
const FILE = path.join(__dirname, "data", "portal.json");
const DEN = 864e5;

/* ---------- pomocné funkcie ---------- */
const chyba = (msg, code = 400) => Object.assign(new Error(msg), { code });
// miestny dátum RRRR-MM-DD (toISOString je v UTC – posunieme o časové pásmo)
const iso = (t = Date.now()) => { const d = new Date(t); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) };
const plusDni = (d, n) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + n); return iso(x) };
const novyId = () => crypto.randomBytes(5).toString("base64url");
const r2 = x => Math.round(x * 100) / 100;
const eur = x => (+x).toLocaleString("sk-SK", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " €"; // 1 234,50 €
const txt = (v, max = 120) => String(v ?? "").trim().slice(0, max);
function cislo(v, min, max, co) { const n = +v; if (v === "" || v == null || !Number.isFinite(n) || n < min || n > max) throw chyba(`${co}: zadaj číslo ${min} – ${max}`); return n }
const email = v => { const e = txt(v, 120).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) throw chyba("Neplatný e-mail"); return e };
const cas = v => { if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) throw chyba("Čas zadaj ako HH:MM"); return v };
const datum = v => { if (!/^\d{4}-\d{2}-\d{2}$/.test(v || "")) throw chyba("Neplatný dátum"); return v };

/* ---------- úložisko (JSON súbor + trvalo Supabase, zápis s malým oneskorením) ---------- */
const ULOZ = require("./portal-ulozisko")({ FILE, TRV: require("./trvale"), prazdne: () => ({ users: [], sessions: {}, gyms: [] }) });
let D = null; // null = ešte nenačítané (vtedy db() vyhodí 503)
function db() {
  if (D) return D;
  D = ULOZ.data();
  for (const k in D.sessions) if (D.sessions[k].exp < Date.now()) delete D.sessions[k]; // staré prihlásenia preč
  if (!D.vstup2) { // kľúče z čias, keď ich server vydal každému, kto poznal kód člena → neplatia, telefóny treba spárovať
    for (const g of D.gyms) for (const c of g.clenovia) { delete c.qk; delete c.qt }
    D.vstup2 = 1; uloz();
  }
  FIRMA.migruj(D); // staršie účty: predplatné (skúšobné), návštevnosť fitka, oznamy
  for (const g of D.gyms) if (g.demo && !g.sluzby) require("./portal-demo").sluzbyDemo(g, H); // staršie ukážkové fitko → služby a rezervácie
  return D;
}
const uloz = () => ULOZ.uloz(); // súbor + Supabase (server/portal-ulozisko.js)

/* ---------- heslá a prihlásenie ---------- */
const hashHesla = (h, salt = crypto.randomBytes(16).toString("hex")) => salt + ":" + crypto.scryptSync(h, salt, 64).toString("hex");
function overHeslo(h, ulozene) {
  const [salt, hx] = ulozene.split(":"), a = Buffer.from(hx, "hex"), b = crypto.scryptSync(h, salt, 64);
  return a.length === b.length && crypto.timingSafeEqual(a, b); // porovnanie v konštantnom čase
}
const heslo = h => { h = String(h || ""); if (h.length < 8 || !/\d/.test(h) || !/[a-zA-Z]/.test(h)) throw chyba("Heslo musí mať aspoň 8 znakov, písmeno aj číslo"); if (h.length > 200) throw chyba("Heslo je príliš dlhé"); return h };
const sha = t => crypto.createHash("sha256").update(t).digest("hex");
function novaRelacia(res, uid) {
  const t = crypto.randomBytes(32).toString("base64url");
  db().sessions[sha(t)] = { uid, exp: Date.now() + 7 * DEN }; uloz();
  res.setHeader("Set-Cookie", `nexus_s=${t}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${7 * 86400}`);
}
// kto je prihlásený (podľa cookie) → {u: používateľ, g: jeho fitko}
function kto(req) {
  const m = (req.headers.cookie || "").match(/(?:^|;\s*)nexus_s=([\w-]+)/); if (!m) return null;
  const k = sha(m[1]), s = db().sessions[k]; if (!s || s.exp < Date.now()) return null;
  const u = db().users.find(u => u.id === s.uid), g = u && db().gyms.find(g => g.id === u.gym);
  return g ? { u, g, k } : null;
}
// brzda proti hádaniu hesla: max 8 neúspešných pokusov za 15 minút z jednej IP
const POKUSY = new Map();
function brzda(req) {
  const ip = req.socket.remoteAddress, t = Date.now(), L = (POKUSY.get(ip) || []).filter(x => x > t - 15 * 6e4);
  POKUSY.set(ip, L);
  if (L.length >= 8) throw chyba("Priveľa neúspešných pokusov. Skús to znova o 15 minút.", 429);
  return () => L.push(t); // zavolá sa pri neúspechu
}

/* ---------- čítanie požiadavky ---------- */
const citaj = (req, max = 3e5) => new Promise((ok, ko) => {
  let b = ""; req.on("data", c => { b += c; if (b.length > max) { ko(chyba("Požiadavka je príliš veľká", 413)); req.destroy() } });
  req.on("end", () => { try { ok(JSON.parse(b || "{}")) } catch (e) { ko(chyba("Neplatný JSON")) } });
});
// POST z portálu len ako JSON a z tej istej adresy – iná stránka ho nemôže poslať v mene prihláseného
function overPovod(req) {
  const o = req.headers.origin;
  if (o && o !== "null") { let h = ""; try { h = new URL(o).host } catch (e) {} if (h !== req.headers.host) throw chyba("Nepovolený pôvod požiadavky", 403) }
  if (!/application\/json/.test(req.headers["content-type"] || "")) throw chyba("Očakávam JSON", 415);
}
const json = (res, code, data) => { res.writeHead(code, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }); res.end(JSON.stringify(data)) };

/* ---------- role a práva ----------
   Každá akcia patrí do sekcie portálu. Rola smie len sekcie zo svojho zoznamu. */
const SEKCIE = ["prehlad", "recepcia", "turnikety", "oznamy", "hudba", "clenovia", "cennik", "rozvrh", "rezervacie", "stroje", "shop", "zamestnanci", "vyplaty", "financie", "rozpocet", "analytika", "marketing", "import", "predplatne", "nastavenia"];
const PRAVA = {
  majitel: SEKCIE,
  manazer: SEKCIE.filter(s => !["vyplaty", "nastavenia", "predplatne"].includes(s)),
  recepcia: ["prehlad", "recepcia", "turnikety", "oznamy", "hudba", "clenovia", "rozvrh", "rezervacie", "stroje", "shop"],
  trener: ["prehlad", "rozvrh", "rezervacie", "clenovia", "stroje"]
};
const ROLY = { majitel: "Majiteľ", manazer: "Manažér", recepcia: "Recepcia", trener: "Tréner" };
const smie = (u, s) => s === "*" || PRAVA[u.rola].includes(s);

/* ---------- predvolené hodnoty nového fitka ---------- */
const KAT_V = ["Nájom", "Energie", "Mzdy", "Servis strojov", "Nákup tovaru", "Marketing", "Upratovanie", "Poistenie", "Účtovníctvo", "Softvér", "Vybavenie", "Iné"];
const KAT_P = ["Permanentky", "Bar a shop", "Osobné tréningy", "Prenájom", "Iné"];
const PLANY0 = () => [
  ["Mesačná Basic", 29, 30, 0, "mesacna", "Vstup kedykoľvek počas otváracích hodín"],
  ["Mesačná Premium", 39, 30, 0, "mesacna", "Neobmedzený vstup + skupinové lekcie + sauna", true],
  ["Študentská mesačná", 24, 30, 0, "mesacna", "Pre študentov do 26 rokov (preukaz ISIC)"],
  ["10-vstupová", 45, 60, 10, "vstupova", "10 vstupov, platí 60 dní"],
  ["Ročná", 349, 365, 0, "rocna", "Najvýhodnejšia – 12 mesiacov za cenu necelých 9"],
  ["Jednorazový vstup", 6, 1, 1, "vstup", "Jeden vstup v daný deň"]
].map(([n, cena, dni, vstupy, typ, popis, hot]) => ({ id: novyId(), n, cena, dni, vstupy, typ, popis, app: true, aktivny: true, hot: !!hot }));
const NAST0 = () => ({
  // odvody a daň (SR) – orientačné sadzby, dajú sa zmeniť v Nastaveniach
  sadzby: { zamSP: 9.4, zamZP: 5, zavSP: 25.2, zavZP: 11, dan: 19, nczd: 497.23 },
  otv: [["06:00", "22:00"], ["06:00", "22:00"], ["06:00", "22:00"], ["06:00", "22:00"], ["06:00", "22:00"], ["08:00", "20:00"], ["08:00", "20:00"]], // Po … Ne
  odpisRoky: 6, cielPrijem: 15000
});
function noveFitko(f, mail) {
  const g = {
    id: novyId(), nazov: txt(f.nazov, 60), mesto: txt(f.mesto, 60), adresa: "", ico: "", tel: "", email: mail,
    kapacita: Math.round(cislo(f.kapacita || 80, 5, 2000, "Kapacita")), kod: "FIT-" + crypto.randomBytes(3).toString("hex").toUpperCase(),
    app: !db().gyms.some(x => x.app), // prvé fitko je automaticky prepojené s appkou NEXUS
    vytvorene: iso(), demo: false, nast: NAST0(), plany: PLANY0(), cenyHist: [], kody: [],
    clenovia: [], tx: [], vstupy: [], stroje: [], servis: [], zam: [], smeny: [], vyplaty: [], lekcie: [], sluzby: [], rezervacie: [], produkty: [],
    leady: [], kampane: [], log: [], rozpocet: { "Nájom": 2500, "Energie": 900, "Mzdy": 6000, "Servis strojov": 300, "Nákup tovaru": 600, "Marketing": 400, "Upratovanie": 500, "Poistenie": 120, "Účtovníctvo": 200, "Softvér": 49, "Vybavenie": 300, "Iné": 200 }
  };
  if (g.nazov.length < 2) throw chyba("Zadaj názov fitka");
  return g;
}

/* ---------- členovia, permanentky, vstupy ---------- */
// stav člena podľa permanentky: aktivny | konci (≤ 7 dní) | expirovany | zmrazeny | bez
function stav(c, dnes = iso()) {
  if (c.zmraz && c.zmraz.do >= dnes) return "zmrazeny";
  if (!c.do) return "bez";
  if (c.do < dnes || c.vstupyZost === 0) return "expirovany";
  return c.do <= plusDni(dnes, 7) ? "konci" : "aktivny";
}
// predaj permanentky (appka aj recepcia) – nová sa pripočíta ku koncu aktuálnej
function predaj(g, c, p, { kanal, platba, zlava = 0 }) {
  const dnes = iso(), zaklad = c.do && c.do >= dnes && c.vstupyZost !== 0 ? c.do : dnes;
  c.do = plusDni(zaklad, p.dni - (zaklad === dnes ? 1 : 0)); // 30 dní vrátane dneška
  c.planId = p.id; c.planN = p.n; c.vstupyZost = p.vstupy ? (c.vstupyZost > 0 ? c.vstupyZost : 0) + p.vstupy : null; // nevyčerpané vstupy sa prenesú
  const t = { id: novyId(), d: dnes, t: Date.now(), typ: "P", kat: "Permanentky", suma: r2(p.cena * (1 - zlava / 100)), popis: p.n + (zlava ? ` (zľava ${zlava} %)` : ""), clen: c.id, plan: p.id, kanal, platba };
  g.tx.push(t); return t;
}
// kto je práve vo fitku: otvorený vstup, ktorý ešte nepresiahol plánovanú dĺžku (k minút, inak 2 h)
// obvyklá obsadenosť po hodinách (o hh:30) pre dnešný deň v týždni – priemer za posledných 8 týždňov → graf v appke
function profilDna(g) {
  const now = Date.now(), wd = new Date().getDay(), H = Array(24).fill(0), dni = new Set(), dnes = iso(now);
  for (const v of g.vstupy) {
    if (v.i < now - 56 * DEN) continue;
    const d = new Date(v.i); if (d.getDay() !== wd || iso(v.i) === dnes) continue;
    dni.add(iso(v.i)); const k = v.o || v.i + (v.k || 120) * 6e4;
    for (let h = 0; h < 24; h++) { const t = new Date(d); t.setHours(h, 30, 0, 0); if (v.i <= +t && k > +t) H[h]++; }
  }
  return dni.size ? H.map(x => Math.round(x / dni.size)) : null; // bez histórie vstupov graf nie je
}
function vnutri(g, now = Date.now()) {
  const L = [];
  for (let i = g.vstupy.length - 1; i >= 0; i--) {
    const v = g.vstupy[i]; if (v.i < now - 6 * 36e5) break; // staršie ako 6 h nás nezaujímajú
    if (v.o) continue;
    if (now - v.i > (v.k || 120) * 6e4) v.o = v.i + (v.k || 120) * 6e4; // zabudol pípnuť pri odchode → automaticky
    else L.push(v);
  }
  return L;
}
// príchod cez turniket (appka aj recepcia): overí permanentku a zapíše vstup
// navyse = { t: id turniketu, a: spôsob vstupu } do záznamu; d = dôvod odmietnutia pre stroj (server/vstup.js)
function prichod(g, c, k, navyse) {
  const s = stav(c), nie = (m, code, d) => { throw Object.assign(chyba(m, code), { d }) };
  if (s === "zmrazeny") nie(`${c.meno}: permanentka je zmrazená do ${c.zmraz.do}`, 403, "ZMRAZENA");
  if (s === "bez" || s === "expirovany") nie(`${c.meno}: neplatná permanentka – treba kúpiť alebo predĺžiť`, 403, "BEZ_PERMANENTKY");
  if (vnutri(g).some(v => v.c === c.id)) nie(`${c.meno} už je vo fitku`, 409, "UZ_VNUTRI");
  if (c.vstupyZost > 0) c.vstupyZost--; // vstupová permanentka – ubudne vstup
  const v = { id: novyId(), c: c.id, i: Date.now(), o: null, k: k || 120, ...navyse };
  g.vstupy.push(v); return v;
}

/* ---------- výplaty (SR) ----------
   TPP:     hrubá mzda → odvody zamestnanca → daň zo základu po odpočítaní nezdaniteľnej časti → čistá
   Dohoda:  hodinová sadzba × hodiny, rovnaké sadzby (zjednodušene)
   Živnosť: faktúra = výplata, odvody si platí sám (bez odvodov firmy) */
function vypocitajMzdu(z, hod, bonus, S) {
  const hruba = r2((z.typ === "hod" ? z.sadzba * hod : z.sadzba) + bonus);
  if (z.uvazok === "Živnosť") return { hruba, odvZ: 0, dan: 0, cista: hruba, odvF: 0, cena: hruba };
  const odvZ = r2(hruba * (S.zamSP + S.zamZP) / 100), zaklad = Math.max(0, hruba - odvZ - S.nczd), dan = r2(zaklad * S.dan / 100);
  const odvF = r2(hruba * (S.zavSP + S.zavZP) / 100);
  return { hruba, odvZ, dan, cista: r2(hruba - odvZ - dan), odvF, cena: r2(hruba + odvF) };
}
// hodiny za mesiac podľa týždenného rozpisu smien (× počet daných dní v mesiaci)
function hodinyMesiac(g, zid, m) {
  const [r, mm] = m.split("-").map(Number), dni = new Date(r, mm, 0).getDate(); let h = 0;
  for (let d = 1; d <= dni; d++) {
    const wd = (new Date(r, mm - 1, d).getDay() + 6) % 7; // 0 = pondelok
    for (const s of g.smeny) if (s.z === zid && s.den === wd) { const [a, b] = [s.od, s.do].map(x => +x.slice(0, 2) + x.slice(3) / 60); h += Math.max(0, b - a) }
  }
  return r2(h);
}

/* ---------- agregáty pre portál ----------
   Surové vstupy (desaťtisíce záznamov) neposielame – server spočíta prehľady. */
function agregaty(g) {
  const now = Date.now(), dnes = iso(now), V = vnutri(g, now), od = now - 182 * DEN;
  const denne = {}, heat = Array.from({ length: 7 }, () => Array(24).fill(0)), clen = {}, hodTyp = Array(24).fill(0), hodDnes = Array(24).fill(0);
  const wdDnes = (new Date().getDay() + 6) % 7; let typDni = new Set();
  for (const v of g.vstupy) {
    if (v.i < od) continue;
    const d = iso(v.i), dt = new Date(v.i), wd = (dt.getDay() + 6) % 7, h = dt.getHours();
    denne[d] = (denne[d] || 0) + 1;
    const s = clen[v.c] || (clen[v.c] = { n30: 0, n: 0, posl: 0 });
    s.n++; if (v.i > now - 30 * DEN) s.n30++; if (v.i > s.posl) s.posl = v.i;
    if (v.i > now - 56 * DEN && d !== dnes) heat[wd][h]++; // príchody za posledných 8 týždňov
    // súčasná obsadenosť po hodinách: kto bol vo fitku o hh:30
    const koniec = v.o || Math.min(now, v.i + (v.k || 120) * 6e4);
    if (d === dnes) { for (let x = 0; x < 24; x++) { const t = new Date(dt).setHours(x, 30, 0, 0); if (t >= v.i && t <= koniec && t <= now) hodDnes[x]++ } }
    else if (wd === wdDnes && v.i > now - 56 * DEN) { typDni.add(d); for (let x = 0; x < 24; x++) { const t = new Date(dt).setHours(x, 30, 0, 0); if (t >= v.i && t <= koniec) hodTyp[x]++ } }
  }
  const nTyp = Math.max(1, typDni.size);
  return {
    teraz: now, dnes, obsadenost: V.length, vnutri: V.map(v => ({ id: v.id, c: v.c, i: v.i })),
    dnesVstupy: denne[dnes] || 0, denne, heat: heat.map(r => r.map(x => r2(x / 8))), clen,
    hodTyp: hodTyp.map(x => r2(x / nTyp)), hodDnes
  };
}

/* ---------- dáta pre prihláseného (podľa role) ---------- */
const KLUCE = { recepcia: ["clenovia", "plany"], clenovia: ["clenovia", "plany", "kody"], cennik: ["plany", "cenyHist", "kody"], rozvrh: ["lekcie", "rezervacie"], rezervacie: ["sluzby", "rezervacie", "lekcie"], stroje: ["stroje", "servis"], shop: ["produkty"], zamestnanci: ["zam", "smeny"], vyplaty: ["vyplaty"], financie: ["tx"], rozpocet: ["rozpocet"], marketing: ["leady", "kampane", "kody"], nastavenia: ["log"] };
function dataPre(u, g) {
  SLUZBY.zoznamy(g); // staršie fitká ešte nemajú služby a rezervácie
  const out = { id: g.id, nazov: g.nazov, mesto: g.mesto, adresa: g.adresa, ico: g.ico, tel: g.tel, email: g.email, kapacita: g.kapacita, kod: g.kod, app: g.app, demo: g.demo, vytvorene: g.vytvorene, nast: g.nast };
  for (const s of PRAVA[u.rola]) for (const k of KLUCE[s] || []) out[k] = g[k];
  if (!out.zam) out.zam = g.zam.map(z => ({ id: z.id, meno: z.meno, poz: z.poz, aktivny: z.aktivny })); // mená trénerov bez platov
  if (u.rola === "majitel") out.tim = db().users.filter(x => x.gym === g.id || x.gyms?.includes(g.id)).map(x => ({ id: x.id, meno: x.meno, email: x.email, rola: x.rola, at: x.at }));
  if (smie(u, "analytika") || smie(u, "financie")) out.tx = g.tx;
  out.agg = agregaty(g);
  Object.assign(out, FIRMA.dataFirma(u, g, smie)); // predplatné, pobočky, oznamy, návštevnosť (server/portal-firma.js)
  if (out.clenovia) out.clenovia = out.clenovia.map(VSTUP.verejny); // tajný kľúč člena neopustí server
  if (smie(u, "recepcia")) out.objednavky = g.objednavky || []; // nákupy z appky, ktoré čakajú na zaplatenie
  if (smie(u, "turnikety")) Object.assign(out, VSTUP.dataVstup(g, smie(u, "nastavenia"))); // turnikety a NFC nálepky
  return out;
}

/* ---------- živé udalosti (Server-Sent Events) – portál sa obnoví bez načítania stránky ---------- */
const ODBER = new Map(); // id fitka → otvorené spojenia
function vysielaj(g, ev) { for (const r of ODBER.get(g.id) || []) r.write(`data: ${JSON.stringify(ev)}\n\n`) }
function zapis(g, u, a) { g.log.push({ t: Date.now(), u: u ? u.meno : "Appka NEXUS", a }); if (g.log.length > 500) g.log.splice(0, g.log.length - 500) }

/* ============================================================
   AKCIE PORTÁLU – POST /api/portal/akcia {a: "nazov", d: {...}}
   Každá akcia: s = sekcia (kvôli právam), f(g, d, u) zmení dáta a vráti text do histórie zmien.
   ============================================================ */
const H = { iso, plusDni, novyId, predaj, vypocitajMzdu, hodinyMesiac, r2, PLANY0 }; // pomocníci pre generátor ukážkových dát
// predplatné, pobočky, oznamy, import a AI asistent – samostatný modul, dostane pomocné funkcie odtiaľto
const FIRMA = require("./portal-firma")({ db, chyba, txt, cislo, email, datum, cas, overHeslo, iso, plusDni, novyId, r2, eur, noveFitko, stav, KAT_V, KAT_P, vysielaj, agregaty, vnutri, kartaClena, napln: g => require("./portal-demo").napln(g, H) });
// vstup cez QR a NFC: podpisy, turnikety, NFC nálepky – samostatný modul
const OVER = require("./overenie"); // kto je prihlásený v appke (Supabase)
const VSTUP = require("./vstup")({ db, chyba, txt, novyId, prichod, vnutri, stav, zapis, vysielaj, uloz, citaj, json, appFitko, ktoJe: OVER.zPoziadavky });
const najdi = (L, id, co = "Záznam") => { const x = L.find(x => x.id === id); if (!x) throw chyba(co + " neexistuje", 404); return x };
const ulozDo = (L, d, novy) => { const x = d.id ? najdi(L, d.id) : (L.push({ id: novyId() }), L.at(-1)); Object.assign(x, novy); return x };
// služby fitka (tréner, masáž…) a rezervácie z appky – samostatný modul, logika v src/sluzby-jadro.js
const SLUZBY = require("./sluzby")({ chyba, txt, cislo, cas, novyId, r2, eur, iso, stav, najdi, zapis, vysielaj, uloz, citaj, json, appFitko, VSTUP });
// číslo karty člena v systéme fitka (vstup cez vlastný systém) – musí byť jedinečné, inak by sa vpúšťal niekto iný
function kartaClena(g, v, id) {
  const k = txt(v, 20).replace(/\s+/g, ""); if (!k) return "";
  if (!VSTUP.wiegand(k, 34)) throw chyba("Číslo karty zadaj ako číslo (1234567) alebo v tvare 123,45678");
  const h = VSTUP.wiegand(k, 34).hodnota, iny = g.clenovia.find(c => c.id !== id && c.karta && VSTUP.wiegand(c.karta, 34)?.hodnota === h);
  if (iny) throw chyba(`Číslo karty už má ${iny.meno}`, 409); return k;
}
const AKCIE = {
  /* --- členovia --- */
  "clen.ulozit": { s: "clenovia", f(g, d) {
    const meno = txt(d.meno, 60); if (meno.length < 3) throw chyba("Zadaj meno a priezvisko");
    const karta = d.karta === undefined ? undefined : kartaClena(g, d.karta, d.id);
    const novy = !d.id, c = ulozDo(g.clenovia, d, { meno, email: d.email ? email(d.email) : "", tel: txt(d.tel, 20), nar: d.nar ? Math.round(cislo(d.nar, 1920, 2020, "Rok narodenia")) : null, poh: ["M", "Z"].includes(d.poh) ? d.poh : "", tagy: (Array.isArray(d.tagy) ? d.tagy : []).map(t => txt(t, 20)).filter(Boolean).slice(0, 8), pozn: txt(d.pozn, 500) });
    if (karta !== undefined) c.karta = karta;
    if (novy) Object.assign(c, { kod: "NXS-" + String(10000 + Math.floor(Math.random() * 89999)) + "-" + meno.split(/\s+/).map(x => x[0]).join("").slice(0, 2).toUpperCase(), od: iso(), zdroj: "recepcia", do: null, planId: null, planN: "", vstupyZost: null, zmraz: null });
    return (novy ? "Nový člen: " : "Upravený člen: ") + meno;
  } },
  "clen.zmazat": { s: "clenovia", f(g, d) { const c = najdi(g.clenovia, d.id, "Člen"); g.clenovia.splice(g.clenovia.indexOf(c), 1);
    g.prechody = (g.prechody || []).filter(z => z.c !== c.id); g.objednavky = (g.objednavky || []).filter(o => o.c !== c.id);
    for (const l of g.log) for (const x of [c.meno, c.email, c.tel].filter(x => x && String(x).length > 2)) if (l.a.includes(x)) l.a = l.a.split(x).join("zmazaný člen"); // výmaz aj z histórie (GDPR čl. 17)
    return "Zmazaný člen (aj z histórie zmien)" } },
  "clen.predaj": { s: "clenovia", f(g, d) {
    const c = najdi(g.clenovia, d.id, "Člen"), p = najdi(g.plany, d.planId, "Permanentka"); let zlava = 0;
    if (!p.aktivny) throw chyba("Táto permanentka sa už nepredáva");
    if (d.kod) { // zľavový kód
      const k = g.kody.find(k => k.kod === txt(d.kod, 20).toUpperCase());
      if (!k || (k.do && k.do < iso()) || (k.max && k.pouz >= k.max) || (k.plany?.length && !k.plany.includes(p.id))) throw chyba("Zľavový kód je neplatný alebo vypršal");
      zlava = k.zlava; k.pouz++;
    }
    const t = predaj(g, c, p, { kanal: "recepcia", platba: ["karta", "hotovost", "prevod"].includes(d.platba) ? d.platba : "karta", zlava });
    return `Predaj na recepcii: ${c.meno} – ${p.n} (${eur(t.suma)})`;
  } },
  "clen.zmrazit": { s: "clenovia", f(g, d) {
    const c = najdi(g.clenovia, d.id, "Člen"), n = Math.round(cislo(d.dni, 1, 90, "Počet dní"));
    if (!c.do || c.do < iso()) throw chyba("Zmraziť sa dá len platná permanentka");
    c.zmraz = { od: iso(), do: plusDni(iso(), n - 1) }; c.do = plusDni(c.do, n); // dni zmrazenia sa pripočítajú
    return `Zmrazená permanentka: ${c.meno} na ${n} dní`;
  } },
  "clen.rozmrazit": { s: "clenovia", f(g, d) {
    const c = najdi(g.clenovia, d.id, "Člen"); if (!c.zmraz) throw chyba("Permanentka nie je zmrazená");
    const zvysok = Math.max(0, Math.round((new Date(c.zmraz.do) - new Date(iso())) / DEN)); c.do = plusDni(c.do, -zvysok); c.zmraz = null;
    return "Rozmrazená permanentka: " + c.meno;
  } },
  /* --- nákup z appky: permanentka začne platiť, až keď recepcia potvrdí platbu --- */
  "objednavka.potvrdit": { s: "recepcia", f(g, d) {
    const L = g.objednavky ??= [], o = najdi(L, d.id, "Objednávka"), c = najdi(g.clenovia, o.c, "Člen"), p = najdi(g.plany, o.plan, "Permanentka");
    if (!["karta", "hotovost", "prevod"].includes(d.platba)) throw chyba("Vyber spôsob platby");
    const t = predaj(g, c, { ...p, cena: o.suma }, { kanal: "app", platba: d.platba }); L.splice(L.indexOf(o), 1); // cena, ktorú člen videl pri objednaní
    return `Zaplatená objednávka z appky: ${c.meno} – ${p.n} (${eur(t.suma)})`;
  } },
  "objednavka.zrusit": { s: "recepcia", f(g, d) { const L = g.objednavky ??= [], o = najdi(L, d.id, "Objednávka"), c = g.clenovia.find(c => c.id === o.c); L.splice(L.indexOf(o), 1); return "Zrušená objednávka z appky: " + (c?.meno || "?") } },
  /* --- recepcia / turniket --- */
  "vstup.prichod": { s: "recepcia", f(g, d) {
    const kod = txt(d.kod, 30).toUpperCase(), c = d.id ? najdi(g.clenovia, d.id, "Člen") : VSTUP.clenZQR(g, d.kod) || g.clenovia.find(c => c.kod === kod); // aj QR z appky (čítačka na recepcii)
    if (!c) throw chyba("Neznámy kód – člen neexistuje", 404);
    prichod(g, c, 90, { a: "recepcia" }); VSTUP.prechod(g, { c: c.id, tid: "", ako: "recepcia", ok: true, d: "OK" }); return "Vstup (recepcia): " + c.meno;
  } },
  "vstup.odchod": { s: "recepcia", f(g, d) { const v = najdi(g.vstupy, d.id, "Vstup"); v.o = Date.now(); const c = g.clenovia.find(c => c.id === v.c); return "Odchod: " + (c ? c.meno : "?") } },
  /* --- cenník --- */
  "plan.ulozit": { s: "cennik", f(g, d, u) {
    const n = txt(d.n, 60); if (n.length < 2) throw chyba("Zadaj názov permanentky");
    const cena = r2(cislo(d.cena, 0, 5000, "Cena")), stary = d.id ? najdi(g.plany, d.id, "Permanentka") : null;
    const zmena = stary && stary.cena !== cena;
    if (zmena) g.cenyHist.push({ t: Date.now(), plan: stary.id, n, stara: stary.cena, nova: cena, u: u.meno });
    ulozDo(g.plany, d, { n, cena, dni: Math.round(cislo(d.dni, 1, 730, "Platnosť (dni)")), vstupy: Math.round(cislo(d.vstupy || 0, 0, 200, "Počet vstupov")), typ: txt(d.typ, 20) || "mesacna", popis: txt(d.popis, 160), app: !!d.app, aktivny: d.aktivny !== false, hot: !!d.hot });
    return stary ? (zmena ? `Zmena ceny: ${n} ${eur(g.cenyHist.at(-1).stara)} → ${eur(cena)}` : "Upravená permanentka: " + n) : "Nová permanentka: " + n;
  } },
  "plan.zmazat": { s: "cennik", f(g, d) {
    const p = najdi(g.plany, d.id, "Permanentka");
    if (g.clenovia.some(c => c.planId === p.id) || g.tx.some(t => t.plan === p.id)) { p.aktivny = false; p.app = false; return "Permanentka stiahnutá z predaja: " + p.n } // história ostane
    g.plany.splice(g.plany.indexOf(p), 1); return "Zmazaná permanentka: " + p.n;
  } },
  "kod.ulozit": { s: "cennik", f(g, d) {
    const kod = txt(d.kod, 20).toUpperCase().replace(/[^A-Z0-9-]/g, ""); if (kod.length < 3) throw chyba("Kód musí mať aspoň 3 znaky (A–Z, 0–9)");
    if (g.kody.some(k => k.kod === kod && k.id !== d.id)) throw chyba("Taký kód už existuje");
    ulozDo(g.kody, d, { kod, zlava: Math.round(cislo(d.zlava, 1, 100, "Zľava %")), do: d.do ? datum(d.do) : "", max: Math.round(cislo(d.max || 0, 0, 100000, "Max. použití")), plany: [], pouz: d.id ? najdi(g.kody, d.id).pouz || 0 : 0 });
    return "Zľavový kód: " + kod;
  } },
  "kod.zmazat": { s: "cennik", f(g, d) { const k = najdi(g.kody, d.id); g.kody.splice(g.kody.indexOf(k), 1); return "Zmazaný kód: " + k.kod } },
  /* --- rozvrh skupinových lekcií --- */
  "lekcia.ulozit": { s: "rozvrh", f(g, d) {
    const n = txt(d.n, 40); if (n.length < 2) throw chyba("Zadaj názov lekcie");
    ulozDo(g.lekcie, d, { n, z: txt(d.z, 20), den: Math.round(cislo(d.den, 0, 6, "Deň")), cas: cas(d.cas), min: Math.round(cislo(d.min, 15, 240, "Dĺžka (min)")), kap: Math.round(cislo(d.kap, 1, 200, "Kapacita")), prihl: Math.round(cislo(d.prihl || 0, 0, 200, "Prihlásení")), sala: txt(d.sala, 30) });
    return "Lekcia v rozvrhu: " + n;
  } },
  "lekcia.zmazat": { s: "rozvrh", f(g, d) { const l = najdi(g.lekcie, d.id); g.lekcie.splice(g.lekcie.indexOf(l), 1); return "Zrušená lekcia: " + l.n } },
  /* --- stroje a vybavenie --- */
  "stroj.ulozit": { s: "stroje", f(g, d) {
    const n = txt(d.n, 60); if (n.length < 2) throw chyba("Zadaj názov stroja");
    ulozDo(g.stroje, d, { n, kat: txt(d.kat, 30) || "Posilňovacie stroje", ks: Math.round(cislo(d.ks, 1, 500, "Počet kusov")), znacka: txt(d.znacka, 40), kupa: d.kupa ? datum(d.kupa) : iso(), cena: r2(cislo(d.cena || 0, 0, 1e6, "Cena za kus")), interval: Math.round(cislo(d.interval || 180, 7, 1460, "Servisný interval")), servis: d.servis ? datum(d.servis) : iso(), stav: ["ok", "servis", "porucha"].includes(d.stav) ? d.stav : "ok", pozn: txt(d.pozn, 200) });
    return "Stroj: " + n;
  } },
  "stroj.zmazat": { s: "stroje", f(g, d) { const x = najdi(g.stroje, d.id); g.stroje.splice(g.stroje.indexOf(x), 1); return "Vyradený stroj: " + x.n } },
  "stroj.stav": { s: "stroje", f(g, d) { const x = najdi(g.stroje, d.id); x.stav = ["ok", "servis", "porucha"].includes(d.stav) ? d.stav : "ok"; if (d.pozn != null) x.pozn = txt(d.pozn, 200); return `Stav stroja ${x.n}: ${x.stav}` } },
  "stroj.servis": { s: "stroje", f(g, d) {
    const x = najdi(g.stroje, d.id), cena = r2(cislo(d.cena || 0, 0, 1e5, "Cena servisu"));
    g.servis.push({ id: novyId(), s: x.id, d: iso(), popis: txt(d.popis, 160) || "Pravidelný servis", cena }); x.servis = iso(); x.stav = "ok";
    if (cena > 0) g.tx.push({ id: novyId(), d: iso(), t: Date.now(), typ: "V", kat: "Servis strojov", suma: cena, popis: "Servis: " + x.n, rucne: true });
    return `Servis: ${x.n} (${eur(cena)})`;
  } },
  /* --- bar a shop --- */
  "produkt.ulozit": { s: "shop", f(g, d) {
    const n = txt(d.n, 50); if (n.length < 2) throw chyba("Zadaj názov produktu");
    ulozDo(g.produkty, d, { n, kat: txt(d.kat, 30) || "Nápoje", cena: r2(cislo(d.cena, 0, 1000, "Predajná cena")), nakup: r2(cislo(d.nakup || 0, 0, 1000, "Nákupná cena")), sklad: Math.round(cislo(d.sklad || 0, 0, 1e5, "Sklad")), min: Math.round(cislo(d.min || 0, 0, 1e4, "Minimum")) });
    return "Produkt: " + n;
  } },
  "produkt.zmazat": { s: "shop", f(g, d) { const p = najdi(g.produkty, d.id); g.produkty.splice(g.produkty.indexOf(p), 1); return "Zmazaný produkt: " + p.n } },
  "produkt.predaj": { s: "shop", f(g, d) {
    const p = najdi(g.produkty, d.id, "Produkt"), ks = Math.round(cislo(d.ks || 1, 1, 100, "Počet kusov"));
    if (p.sklad < ks) throw chyba(`Na sklade je len ${p.sklad} ks`);
    p.sklad -= ks; g.tx.push({ id: novyId(), d: iso(), t: Date.now(), typ: "P", kat: "Bar a shop", suma: r2(p.cena * ks), popis: `${p.n} × ${ks}`, kanal: "recepcia", platba: d.platba === "hotovost" ? "hotovost" : "karta", ks, nakup: r2(p.nakup * ks) });
    return `Predaj: ${p.n} × ${ks}`;
  } },
  "produkt.naskladnit": { s: "shop", f(g, d) {
    const p = najdi(g.produkty, d.id, "Produkt"), ks = Math.round(cislo(d.ks, 1, 1e4, "Počet kusov"));
    p.sklad += ks; if (p.nakup > 0) g.tx.push({ id: novyId(), d: iso(), t: Date.now(), typ: "V", kat: "Nákup tovaru", suma: r2(p.nakup * ks), popis: `Naskladnenie: ${p.n} × ${ks}`, rucne: true });
    return `Naskladnené: ${p.n} + ${ks} ks`;
  } },
  /* --- zamestnanci a smeny --- */
  "zam.ulozit": { s: "zamestnanci", f(g, d) {
    const meno = txt(d.meno, 60); if (meno.length < 3) throw chyba("Zadaj meno zamestnanca");
    const uvazok = ["TPP", "Dohoda", "Živnosť"].includes(d.uvazok) ? d.uvazok : "TPP";
    ulozDo(g.zam, d, { meno, poz: txt(d.poz, 40) || "Recepčný", uvazok, typ: d.typ === "hod" ? "hod" : "mes", sadzba: r2(cislo(d.sadzba, 0, 50000, "Mzda / sadzba")), tel: txt(d.tel, 20), email: d.email ? email(d.email) : "", od: d.od ? datum(d.od) : iso(), aktivny: d.aktivny !== false, farba: Math.round(cislo(d.farba || 0, 0, 7, "Farba")) });
    return "Zamestnanec: " + meno;
  } },
  "zam.zmazat": { s: "zamestnanci", f(g, d) { const z = najdi(g.zam, d.id); z.aktivny = false; g.smeny = g.smeny.filter(s => s.z !== z.id); return "Ukončený pracovný pomer: " + z.meno } },
  "smena.ulozit": { s: "zamestnanci", f(g, d) {
    const z = najdi(g.zam, d.z, "Zamestnanec"), od = cas(d.od), dok = cas(d.do); if (dok <= od) throw chyba("Koniec smeny musí byť po začiatku");
    ulozDo(g.smeny, d, { z: z.id, den: Math.round(cislo(d.den, 0, 6, "Deň")), od, do: dok }); return `Smena: ${z.meno} ${od}–${dok}`;
  } },
  "smena.zmazat": { s: "zamestnanci", f(g, d) { const s = najdi(g.smeny, d.id); g.smeny.splice(g.smeny.indexOf(s), 1); return "Zmazaná smena" } },
  /* --- výplaty --- */
  "vyplaty.vypocitaj": { s: "vyplaty", f(g, d) {
    const m = txt(d.m, 7); if (!/^\d{4}-\d{2}$/.test(m)) throw chyba("Neplatný mesiac"); let n = 0;
    for (const z of g.zam.filter(z => z.aktivny)) {
      if (g.vyplaty.some(v => v.m === m && v.z === z.id)) continue;
      const hod = hodinyMesiac(g, z.id, m); g.vyplaty.push({ id: novyId(), m, z: z.id, meno: z.meno, uvazok: z.uvazok, hod, bonus: 0, ...vypocitajMzdu(z, hod, 0, g.nast.sadzby), vypl: false }); n++;
    }
    return `Výplaty za ${m}: vypočítané pre ${n} zamestnancov`;
  } },
  "vyplata.upravit": { s: "vyplaty", f(g, d) {
    const v = najdi(g.vyplaty, d.id, "Výplata"); if (v.vypl) throw chyba("Vyplatenú mzdu už nemožno meniť");
    const z = najdi(g.zam, v.z, "Zamestnanec"); v.hod = r2(cislo(d.hod, 0, 400, "Hodiny")); v.bonus = r2(cislo(d.bonus || 0, 0, 1e5, "Prémia"));
    Object.assign(v, vypocitajMzdu(z, v.hod, v.bonus, g.nast.sadzby)); return `Upravená výplata: ${v.meno} (${v.m})`;
  } },
  "vyplata.uhradit": { s: "vyplaty", f(g, d) {
    const L = d.id ? [najdi(g.vyplaty, d.id, "Výplata")] : g.vyplaty.filter(v => v.m === d.m && !v.vypl);
    if (!L.length) throw chyba("Nie je čo vyplatiť");
    for (const v of L) { v.vypl = true; v.dv = iso(); g.tx.push({ id: novyId(), d: iso(), t: Date.now(), typ: "V", kat: "Mzdy", suma: v.cena, popis: `Mzda ${v.m}: ${v.meno} (čistá ${eur(v.cista)})`, vyp: v.id }) }
    return `Vyplatené mzdy: ${L.length}× (${eur(L.reduce((a, v) => a + v.cena, 0))} cena práce)`;
  } },
  "vyplata.zmazat": { s: "vyplaty", f(g, d) { const v = najdi(g.vyplaty, d.id); if (v.vypl) throw chyba("Vyplatenú mzdu nemožno zmazať"); g.vyplaty.splice(g.vyplaty.indexOf(v), 1); return "Zmazaný výpočet mzdy: " + v.meno } },
  /* --- financie a rozpočet --- */
  "tx.pridat": { s: "financie", f(g, d) {
    const typ = d.typ === "P" ? "P" : "V", kat = txt(d.kat, 30); if (!(typ === "P" ? KAT_P : KAT_V).includes(kat)) throw chyba("Neplatná kategória");
    const suma = r2(cislo(d.suma, 0.01, 1e6, "Suma"));
    g.tx.push({ id: novyId(), d: d.d ? datum(d.d) : iso(), t: Date.now(), typ, kat, suma, popis: txt(d.popis, 120) || kat, platba: txt(d.platba, 20) || "prevod", rucne: true });
    return `${typ === "P" ? "Príjem" : "Výdavok"}: ${kat} ${eur(suma)}`;
  } },
  "tx.zmazat": { s: "financie", f(g, d) { const t = najdi(g.tx, d.id, "Pohyb"); if (!t.rucne) throw chyba("Zmazať sa dajú len ručne zadané pohyby"); g.tx.splice(g.tx.indexOf(t), 1); return `Zmazaný pohyb: ${t.popis} (${eur(t.suma)})` } },
  "rozpocet.ulozit": { s: "rozpocet", f(g, d) {
    for (const k of KAT_V) if (d[k] != null) g.rozpocet[k] = r2(cislo(d[k], 0, 1e6, k));
    if (d.ciel != null) g.nast.cielPrijem = r2(cislo(d.ciel, 0, 1e7, "Cieľ príjmov"));
    return "Upravený mesačný rozpočet";
  } },
  /* --- marketing --- */
  "lead.ulozit": { s: "marketing", f(g, d) {
    const meno = txt(d.meno, 60); if (meno.length < 2) throw chyba("Zadaj meno záujemcu");
    const novy = !d.id; ulozDo(g.leady, d, { meno, kontakt: txt(d.kontakt, 80), zdroj: txt(d.zdroj, 30) || "Web", stav: ["novy", "kontakt", "skusobny", "clen", "strateny"].includes(d.stav) ? d.stav : "novy", pozn: txt(d.pozn, 300), ...(novy ? { d: iso() } : {}) });
    return "Záujemca: " + meno;
  } },
  "lead.zmazat": { s: "marketing", f(g, d) { const l = najdi(g.leady, d.id); g.leady.splice(g.leady.indexOf(l), 1); return "Zmazaný záujemca: " + l.meno } },
  "kampan.odoslat": { s: "marketing", f(g, d) {
    const n = txt(d.n, 60), text = txt(d.text, 300); if (n.length < 2 || text.length < 5) throw chyba("Zadaj nadpis aj text správy");
    const ciel = ["vsetci", "aktivni", "konci", "expirovani", "neaktivni"].includes(d.ciel) ? d.ciel : "vsetci", A = agregaty(g).clen;
    const poc = g.clenovia.filter(c => { const s = stav(c); return ciel === "vsetci" || (ciel === "aktivni" && (s === "aktivny" || s === "konci")) || (ciel === "konci" && s === "konci") || (ciel === "expirovani" && s === "expirovany") || (ciel === "neaktivni" && s !== "expirovany" && s !== "bez" && !(A[c.id]?.n30 > 0)) }).length;
    g.kampane.push({ id: novyId(), n, text, ciel, kanal: d.kanal === "email" ? "email" : "push", d: iso(), t: Date.now(), poc, otv: 0 });
    return `Odoslaná kampaň „${n}“ (${poc} príjemcov)`;
  } },
  /* --- nastavenia --- */
  "fitko.ulozit": { s: "nastavenia", f(g, d) {
    const nazov = txt(d.nazov, 60); if (nazov.length < 2) throw chyba("Zadaj názov fitka");
    Object.assign(g, { nazov, mesto: txt(d.mesto, 60), adresa: txt(d.adresa, 100), ico: txt(d.ico, 12), tel: txt(d.tel, 20), email: d.email ? email(d.email) : "", kapacita: Math.round(cislo(d.kapacita, 5, 2000, "Kapacita")) });
    if (Array.isArray(d.otv) && d.otv.length === 7) g.nast.otv = d.otv.map(([a, b]) => [cas(a), cas(b)]);
    if (d.m2) g.m2 = Math.round(cislo(d.m2, 30, 50000, "Plocha (m²)")); // plocha – len pre cenového poradcu
    if (d.nav) { g.nav = FIRMA.navCislo(d.nav); const own = db().users.find(x => x.rola === "majitel" && x.gyms?.includes(g.id)); if (own) FIRMA.prepocitaj(own) } // cena predplatného podľa návštevnosti
    return "Upravený profil fitka";
  } },
  "nast.sadzby": { s: "nastavenia", f(g, d) {
    const S = g.nast.sadzby; for (const k of ["zamSP", "zamZP", "zavSP", "zavZP", "dan"]) S[k] = r2(cislo(d[k], 0, 60, "Sadzba " + k));
    S.nczd = r2(cislo(d.nczd, 0, 5000, "Nezdaniteľná časť")); g.nast.odpisRoky = Math.round(cislo(d.odpisRoky || 6, 1, 30, "Doba odpisovania"));
    return "Upravené sadzby odvodov a dane";
  } },
  "fitko.app": { s: "nastavenia", f(g) { for (const x of db().gyms) x.app = x === g; return "Fitko prepojené s appkou NEXUS" } },
  "fitko.demo": { s: "nastavenia", f(g) { require("./portal-demo").napln(g, H); return "Načítané ukážkové dáta (pôvodné záznamy nahradené)" } },
  "tim.pridat": { s: "nastavenia", f(g, d) {
    const e = email(d.email); if (db().users.some(u => u.email === e)) throw chyba("Používateľ s týmto e-mailom už existuje");
    const rola = ["manazer", "recepcia", "trener"].includes(d.rola) ? d.rola : "recepcia", meno = txt(d.meno, 60) || e;
    db().users.push({ id: novyId(), email: e, meno, hash: hashHesla(heslo(d.heslo)), gym: g.id, rola, at: iso() });
    return `Nový prístup: ${meno} (${ROLY[rola]})`;
  } },
  "tim.zmazat": { s: "nastavenia", f(g, d, u) {
    const x = db().users.find(x => x.id === d.id && x.gym === g.id); if (!x) throw chyba("Používateľ neexistuje", 404);
    if (x.id === u.id) throw chyba("Seba odstrániť nemôžeš");
    db().users.splice(db().users.indexOf(x), 1); for (const k in db().sessions) if (db().sessions[k].uid === x.id) delete db().sessions[k];
    return "Odobratý prístup: " + x.meno;
  } },
  ...SLUZBY.AKCIE, // služby a rezervácie (server/sluzby.js)
  ...VSTUP.AKCIE, // turnikety, NFC nálepky, nový QR kľúč člena (server/vstup.js)
  ...FIRMA.AKCIE, // predplatné, karty, pobočky, oznamy, import (server/portal-firma.js)
  "heslo.zmenit": { s: "*", f(g, d, u) { if (!overHeslo(String(d.stare || ""), u.hash)) throw chyba("Pôvodné heslo nesedí", 403); u.hash = hashHesla(heslo(d.nove)); return "Zmena hesla: " + u.meno } }
};

/* ---------- export CSV (Excel) ---------- */
function csv(rows) { return "﻿" + rows.map(r => r.map(x => { const s = String(x ?? ""); return /[";\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s }).join(";")).join("\r\n") }
const EXPORT = {
  clenovia: { s: "clenovia", f: g => [["Meno", "E-mail", "Telefón", "Kód", "Permanentka", "Platí do", "Stav", "Zdroj", "Člen od"], ...g.clenovia.map(c => [c.meno, c.email, c.tel, c.kod, c.planN, c.do, stav(c), c.zdroj, c.od])] },
  financie: { s: "financie", f: g => [["Dátum", "Typ", "Kategória", "Popis", "Suma €", "Kanál", "Platba"], ...g.tx.slice().sort((a, b) => b.t - a.t).map(t => [t.d, t.typ === "P" ? "Príjem" : "Výdavok", t.kat, t.popis, String(t.suma).replace(".", ","), t.kanal || "", t.platba || ""])] },
  vyplaty: { s: "vyplaty", f: g => [["Mesiac", "Zamestnanec", "Úväzok", "Hodiny", "Hrubá €", "Odvody zamestnanec €", "Daň €", "Čistá €", "Odvody firma €", "Cena práce €", "Vyplatené"], ...g.vyplaty.map(v => [v.m, v.meno, v.uvazok, v.hod, v.hruba, v.odvZ, v.dan, v.cista, v.odvF, v.cena, v.vypl ? "áno" : "nie"].map(x => typeof x === "number" ? String(x).replace(".", ",") : x))] }
};

/* ---------- prepojenie s appkou: ktoré fitko appka používa ---------- */
// fitko pre appku: podľa kódu (NEXUS_GYM) alebo podľa fitka, ktoré si člen vybral v appke (fit = id z mapy fitiek).
// Kým si člen fitko nevyberie, appka žiadne nemá – nevidí permanentku, obsadenosť ani služby cudzieho fitka.
function appFitko(kod, fit) {
  const G = db().gyms, f = fit ? String(fit).slice(0, 40) : "",
    g = (kod && G.find(g => g.kod === String(kod).toUpperCase())) || (f && G.find(g => g.fitId === f));
  if (!g) throw chyba("Fitko ešte nie je zaregistrované v portáli NEXUS", 404); return g;
}

/* ============================================================
   SMEROVANIE POŽIADAVIEK – vráti true, ak požiadavku vybavil
   ============================================================ */
async function handle(req, res, url) {
  const p = url.pathname, POST = req.method === "POST";
  if (!p.startsWith("/api/portal/") && !p.startsWith("/api/app/") && !p.startsWith("/api/turniket/")) return false;
  try {
    if (await VSTUP.handle(req, res, url)) return true; // kľúč člena, vstup QR/NFC, ovládač turniketu
    if (await SLUZBY.handle(req, res, url)) return true; // lekcie, tréner, masáž – rezervácie z appky
    /* ----- appka cvičenca ----- */
    if (p === "/api/app/fitko") {
      const g = appFitko(url.searchParams.get("gym"), url.searchParams.get("fit")), o = g.kampane.filter(k => k.ciel === "vsetci" || k.ciel === "aktivni").at(-1);
      json(res, 200, { cas: Date.now(), nazov: g.nazov, kod: g.kod, fitId: g.fitId || "", kapacita: g.kapacita, obsadenost: vnutri(g).length, hodiny: profilDna(g), otv: g.nast?.otv?.[(new Date().getDay() + 6) % 7] || null, // dnešné otváracie hodiny [od, do]
        cennik: g.plany.filter(p => p.aktivny && p.app).map(({ id, n, cena, dni, vstupy, popis, hot }) => ({ id, n, cena, dni, vstupy, popis, hot })),
        oznam: o && o.t > Date.now() - 7 * DEN ? { id: o.id, n: o.n, text: o.text } : null,
        platba: g.demo ? "ukazka" : "recepcia", oznamy: FIRMA.oznamyApp(g), // oznamy z portálu → banner na Domove v appke
        clen: url.searchParams.get("sig") ? VSTUP.clenApp(g, url.searchParams) : null }); // moja permanentka (podpísaná požiadavka)
      return true;
    }
    if (p === "/api/app/nakup" && POST) {
      const b = await citaj(req, 1e4), g = appFitko(b.gym, b.fit), pl = g.plany.find(x => x.id === b.planId && x.aktivny && x.app);
      if (!pl) throw chyba("Táto permanentka sa už nepredáva – obnov cenník", 409);
      const kod = txt(b.clen?.kod, 24).toUpperCase(); if (!/^[A-Z0-9-]{4,24}$/.test(kod)) throw chyba("Neplatný kód člena");
      // kto kupuje: prihlásený účet. Bez overenej platby sa permanentka len objedná (zaplatí sa na recepcii);
      // hneď platí iba v ukážkovom fitku (prezentácia) – tam peniaze ani dvere nie sú skutočné
      const ukazka = g.demo, uid = req.headers.authorization || !ukazka ? await OVER.zPoziadavky(req) : "";
      let c = (uid && g.clenovia.find(c => c.uid === uid)) || g.clenovia.find(c => c.kod === kod);
      if (c && (c.uid || "") !== uid) throw chyba("Tento člen už vo fitku je – najprv si na recepcii spáruj telefón", 403);
      if (!c) { // nový člen, ktorý sa zaregistroval v appke
        c = { id: novyId(), meno: txt(b.clen.meno, 60) || "Člen appky", email: "", tel: "", nar: null, poh: "", tagy: ["appka"], pozn: "", kod, od: iso(), zdroj: "app", do: null, planId: null, planN: "", vstupyZost: null, zmraz: null };
        try { c.email = b.clen.email ? email(b.clen.email) : "" } catch (e) {}
        if (uid) c.uid = uid;
        g.clenovia.push(c);
      }
      const kluc = uid && !c.vydany ? VSTUP.vydaj(g, c).kluc : undefined; // kľúč na vstup dostane telefón, z ktorého účet člena vznikol
      if (!ukazka) {
        const L = g.objednavky = (g.objednavky || []).filter(o => o.c !== c.id); // nová objednávka nahradí starú
        L.push({ id: novyId(), c: c.id, plan: pl.id, planN: pl.n, suma: pl.cena, t: Date.now() });
        zapis(g, null, `Objednávka v appke: ${c.meno} – ${pl.n} (${eur(pl.cena)}), čaká na zaplatenie`); uloz();
        vysielaj(g, { typ: "nakup", text: `${c.meno} si v appke objednal(a) ${pl.n} – čaká na zaplatenie na recepcii`, clen: c.id });
        return json(res, 200, { ok: true, caka: true, plan: pl.n, suma: pl.cena, fitko: g.nazov, kluc, clen: c.kod, kod: g.kod }), true;
      }
      const t = predaj(g, c, pl, { kanal: "app", platba: ["karta", "applepay", "googlepay"].includes(b.platba) ? b.platba : "karta" });
      zapis(g, null, `Nákup v appke: ${c.meno} – ${pl.n} (${eur(t.suma)})`); uloz();
      vysielaj(g, { typ: "nakup", text: `${c.meno} si v appke kúpil(a) ${pl.n} za ${eur(t.suma)}`, clen: c.id });
      json(res, 200, { ok: true, plan: pl.n, do: c.do, suma: t.suma, fitko: g.nazov, kluc, clen: c.kod, kod: g.kod });
      return true;
    }

    /* ----- registrácia a prihlásenie ----- */
    if (p === "/api/portal/registracia" && POST) {
      overPovod(req); const b = await citaj(req), mail = email(b.email), h = heslo(b.heslo), meno = txt(b.meno, 60);
      if (meno.length < 3) throw chyba("Zadaj svoje meno a priezvisko");
      // súhlas s Obchodnými podmienkami a Zmluvou o spracúvaní overuje FIRMA.registruj (b.suhlasy)
      if (db().users.some(u => u.email === mail)) throw chyba("Účet s týmto e-mailom už existuje – prihlás sa", 409);
      // fitká + predplatné + prvá platba (server/portal-firma.js)
      const { u, G } = FIRMA.registruj(b, { mail, meno, hash: hashHesla(h) });
      for (const g of G) zapis(g, u, "Registrácia fitka " + g.nazov);
      db().gyms.push(...G); db().users.push(u); novaRelacia(res, u.id); uloz();
      json(res, 200, { ok: true, faktura: u.firma.faktury[0] });
      return true;
    }
    if (p === "/api/portal/prihlasenie" && POST) {
      overPovod(req); const zle = brzda(req), b = await citaj(req), mail = String(b.email || "").trim().toLowerCase();
      const u = db().users.find(u => u.email === mail);
      // rovnaká chyba pre zlý e-mail aj heslo – útočník nezistí, ktoré účty existujú
      if (!u || !overHeslo(String(b.heslo || ""), u.hash)) { zle(); throw chyba("Nesprávny e-mail alebo heslo", 401) }
      novaRelacia(res, u.id); json(res, 200, { ok: true });
      return true;
    }
    // fitká na mape pre registráciu (verejné údaje o fitkách; obsadené = už majú účet) – server/fitka-mapa.js
    if (p === "/api/portal/fitka-mapa") return json(res, 200, FIRMA.mapa()), true;
    if (p === "/api/portal/odhlasenie" && POST) {
      const s = kto(req); if (s) { delete db().sessions[s.k]; uloz() }
      res.setHeader("Set-Cookie", "nexus_s=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0"); json(res, 200, { ok: true });
      return true;
    }

    /* ----- všetko ďalej len pre prihlásených ----- */
    const s = kto(req);
    if (!s) throw chyba("Nie si prihlásený", 401);
    const { u, g } = s;
    if (p === "/api/portal/ja") return json(res, 200, { meno: u.meno, email: u.email, rola: u.rola, rolaN: ROLY[u.rola], prava: PRAVA[u.rola], fitko: g.nazov }), true;
    // ?cast=zivo → len živé čísla (obsadenosť, vstupy) – po každom pípnutí turniketu netreba posielať všetko
    if (p === "/api/portal/data") return json(res, 200, url.searchParams.get("cast") === "zivo" ? { agg: agregaty(g) } : dataPre(u, g)), true;
    if (p === "/api/portal/turniket-qr") { // QR fitka na tablet pri pulte – mení sa každých 30 s
      if (!smie(u, "turnikety")) throw chyba("Na toto nemáš oprávnenie", 403);
      return json(res, 200, VSTUP.qrPreTablet(g, url.searchParams.get("id"))), true;
    }
    if (p === "/api/portal/clen") { // návštevy jedného člena (kalendár v detaile)
      if (!smie(u, "clenovia")) throw chyba("Na toto nemáš oprávnenie", 403);
      const id = url.searchParams.get("id");
      return json(res, 200, { vstupy: g.vstupy.filter(v => v.c === id).slice(-200).map(v => [v.i, v.o]), prechody: (g.prechody || []).filter(z => z.c === id).length }), true;
    }
    if (p === "/api/portal/stream") { // živé udalosti: nákupy v appke, vstupy, zmeny od kolegov
      res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store", Connection: "keep-alive" });
      res.write("retry: 4000\n\n");
      const L = ODBER.get(g.id) || new Set(); L.add(res); ODBER.set(g.id, L);
      const ping = setInterval(() => res.write(": ping\n\n"), 25000);
      req.on("close", () => { clearInterval(ping); L.delete(res) });
      return true;
    }
    // GDPR: export všetkých údajov účtu (majiteľ) a údajov jedného člena (právo na prístup)
    if (p === "/api/portal/export/ucet.json" || p === "/api/portal/export/clen.json") {
      const ucet = p.endsWith("ucet.json");
      if (ucet ? u.rola !== "majitel" : !smie(u, "clenovia")) throw chyba("Na toto nemáš oprávnenie", 403);
      const data = ucet ? FIRMA.exportUcet(u) : FIRMA.exportClen(g, url.searchParams.get("id"));
      zapis(g, u, ucet ? "Export všetkých údajov účtu (GDPR)" : "Export údajov člena (GDPR): " + data.clen.meno); uloz();
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": `attachment; filename="nexus-${ucet ? "ucet" : "clen"}-${iso()}.json"`, "Cache-Control": "no-store" });
      res.end(JSON.stringify(data, null, 1)); return true;
    }
    const mx = p.match(/^\/api\/portal\/export\/(\w+)\.csv$/);
    if (mx && EXPORT[mx[1]]) {
      if (!smie(u, EXPORT[mx[1]].s)) throw chyba("Na toto nemáš oprávnenie", 403);
      res.writeHead(200, { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="nexus-${mx[1]}-${iso()}.csv"`, "Cache-Control": "no-store" });
      res.end(csv(EXPORT[mx[1]].f(g)));
      return true;
    }
    if (p === "/api/portal/akcia" && POST) {
      overPovod(req); const b = await citaj(req), A = AKCIE[b.a];
      if (!A) throw chyba("Neznáma akcia", 404);
      if (!smie(u, A.s)) throw chyba("Na toto nemáš oprávnenie (rola " + ROLY[u.rola] + ")", 403);
      const r = A.f(g, b.d || {}, u), popis = typeof r === "object" ? r.text : r; // akcia vráti text alebo {text, …výsledky}
      zapis(g, u, popis); uloz();
      vysielaj(g, { typ: "zmena", text: popis, tab: req.headers["x-tab"] || "" }); // ostatné otvorené okná sa obnovia
      json(res, 200, { ok: true, ...(typeof r === "object" ? r : {}), text: popis });
      return true;
    }
    if (p === "/api/portal/ai" && POST) { // AI asistent: chat, cenový poradca, písanie oznamov
      overPovod(req); const b = await citaj(req, 5e4);
      if (b.uloha === "cena" && !smie(u, "cennik")) throw chyba("Na toto nemáš oprávnenie", 403);
      json(res, 200, await FIRMA.ai(b, u, g)); uloz();
      return true;
    }
    throw chyba("Nenájdené", 404);
  } catch (e) {
    if (!e.code) console.error("Portál:", e);
    json(res, typeof e.code === "number" ? e.code : 500, { error: typeof e.code === "number" ? e.message : "Chyba servera", ...(e.d ? { d: e.d } : {}) });
    return true;
  }
}

/* ---------- ukážkové fitko: ľudia prichádzajú a odchádzajú aj počas prezentácie ----------
   Len pre fitká s ukážkovými dátami – každých 20 s podľa typickej vyťaženosti v danú hodinu. */
setInterval(() => {
  if (!D) return;
  const h = new Date().getHours(), wd = (new Date().getDay() + 6) % 7;
  for (const g of D.gyms.filter(g => g.demo)) {
    const [od, dok] = g.nast.otv[wd]; if (h < +od.slice(0, 2) || h >= +dok.slice(0, 2)) continue;
    const prich = [0, 0, 0, 0, 0, 0, 14, 22, 16, 11, 9, 10, 13, 11, 12, 20, 30, 34, 30, 22, 14, 7, 0, 0][h] / 180; // očakávané príchody za 20 s
    const V = vnutri(g); let zmena = false;
    if (Math.random() < prich) {
      const L = g.clenovia.filter(c => { const s = stav(c); return (s === "aktivny" || s === "konci") && !V.some(v => v.c === c.id) });
      const c = L[Math.floor(Math.random() * L.length)];
      if (c) { if (c.vstupyZost > 0) c.vstupyZost--; g.vstupy.push({ id: novyId(), c: c.id, i: Date.now(), o: null, k: 55 + Math.floor(Math.random() * 60) }); vysielaj(g, { typ: "vstup", text: `${c.meno} prišiel(a) do fitka`, clen: c.id, tichy: true }); zmena = true }
    }
    if (zmena) uloz();
  }
}, 20000).unref();

module.exports = { handle, stav, iso, plusDni, dopis: ULOZ.dopis, pripravene: ULOZ.pripravene, trvale: ULOZ.stav };
