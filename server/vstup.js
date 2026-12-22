/* ============================================================
   VSTUP DO FITKA CEZ QR A NFC – overenie na serveri a otvorenie turniketu
   Doplnok k portal.js (dostane od neho pomocné funkcie, akcie sa pripoja cez ...VSTUP.AKCIE).
   Popis pre dodávateľa turniketu: docs/napojenie-na-system-gymu.md, testy: npm test

   Kto je kto:
   • ČLEN sa preukáže tajným kľúčom z appky (c.qk, 32 bajtov). Appka z neho každých 10 s vyrobí nový
     podpísaný QR kód; platí najviac 20 s a len na jeden vstup. Kľúč dostane len PRIHLÁSENÝ telefón,
     ktorý recepcia spárovala jednorazovým kódom (prípadne ten, z ktorého účet v appke vznikol).
   • TURNIKET (ovládač ESP32, hardware/turniket-esp32, alebo priamo systém fitka) má vlastný kľúč.
   • NFC NÁLEPKA pri turnikete: NXP NTAG 424 DNA – pri každom priložení vyrobí nový šifrovaný
     odkaz (SUN: počítadlo + podpis AES-CMAC), takže skopírovaný odkaz druhýkrát neplatí.

   Tri spôsoby vstupu:
   A) člen ukáže QR v appke → čítačka na turnikete ho prečíta → POST /api/turniket/kod
   B) člen naskenuje appkou QR fitka (tablet pri pulte / turnikete, mení sa každých 30 s) → POST /api/app/vstup {qr}
   C) člen priloží telefón k NFC nálepke → otvorí sa appka s odkazom → POST /api/app/vstup {nfc}
   Pri B a C server po overení pošle turniketu príkaz „otvor“.

   Kto rozhoduje o permanentke (t.rezim):
   • "nexus"  – permanentky sú v NEXUS, server povie áno / nie
   • "system" – permanentky má fitko vo svojom starom systéme: NEXUS overí, KTO to je, a vráti číslo jeho
     karty (c.karta); ovládač ho pošle cez Wiegand riadiacej jednotke fitka, akoby člen priložil kartu
   ============================================================ */
const crypto = require("crypto");

module.exports = ({ db, chyba, txt, novyId, prichod, vnutri, zapis, stav, vysielaj, uloz, citaj, json, appFitko, ktoJe }) => {
  const OKNO = 30000;    // QR fitka na tablete sa mení každých 30 s
  const OKNO_QR = 10000; // QR člena sa mení každých 10 s (rovnaké číslo je v src/vstup.js)
  const okno = (t = Date.now()) => Math.floor(t / OKNO), oknoQR = (t = Date.now()) => Math.floor(t / OKNO_QR);
  const zle = (msg, code, d) => Object.assign(chyba(msg, code), { d }); // d = dôvod pre stroj (zoznam je v docs/napojenie-na-system-gymu.md)
  const kluc = (n = 32) => crypto.randomBytes(n).toString("hex");
  // podpis = prvých 16 znakov HMAC-SHA256 v base64url (96 bitov – nedá sa uhádnuť)
  const podpis = (k, s) => crypto.createHmac("sha256", Buffer.from(k, "hex")).update(s).digest("base64url").slice(0, 16);
  const rovnake = (a, b) => { a = Buffer.from(String(a)); b = Buffer.from(String(b)); return a.length === b.length && crypto.timingSafeEqual(a, b) }; // porovnanie v konštantnom čase
  const zoznamy = g => { g.turnikety ??= []; g.nfc ??= []; g.prechody ??= []; return g };

  /* ---------- 1) člen: podpis ----------
     Podpis QR kódu ("Q.") a podpis požiadavky appky ("A.") sú zámerne rôzne: z odfoteného QR kódu
     sa nedá vyrobiť požiadavka na server a naopak. */
  function najdiClena(g, kod) {
    const c = g.clenovia.find(c => c.kod === txt(kod, 24).toUpperCase());
    if (!c) throw zle("Člen nie je v databáze fitka", 404, "NEZNAMY_CLEN");
    if (!c.qk) throw zle("Telefón nie je spárovaný – recepcia ti dá párovací kód", 403, "NESPAROVANY");
    return c;
  }
  // požiadavka z appky (cez HTTPS): t = čas v sekundách, ±2 min (uspaný server sa môže dlho budiť)
  function overClena(g, kod, t, sig, citanie) {
    const c = najdiClena(g, kod); t = +t;
    if (!Number.isInteger(t) || Math.abs(t - Date.now() / 1000) > 120) throw zle("Požiadavka vypršala – skontroluj čas v telefóne", 403, "VYPRSANY");
    if (!rovnake(podpis(c.qk, `A.${g.kod}.${c.kod}.${t}`), sig)) throw zle("Neplatný podpis – recepcia ti telefón spáruje znova", 403, "NEPLATNY_PODPIS");
    if (citanie) return c; // čítanie stavu a rezervácie
    if (c.at >= t) throw zle("Táto požiadavka už bola použitá – skús to znova", 409, "POUZITY");
    c.at = t; return c;
  }
  // QR člena: F2:<kód fitka>:<kód člena>:<okno>:<podpis>; platí okno ±1 a jedno okno = jeden vstup
  function clenZQR(g, text) {
    text = String(text).trim();
    if (/^F1:/.test(text)) throw zle("Stará verzia appky – aktualizuj NEXUS", 400, "STARA_APPKA");
    const m = text.match(/^F2:([A-Z0-9-]{1,24}):([A-Z0-9-]{4,24}):(\d{1,12}):([\w-]{16})$/);
    if (!m) return null;
    if (m[1] !== g.kod) throw zle("QR kód patrí inému fitku", 403, "INE_FITKO");
    const c = najdiClena(g, m[2]), t = +m[3];
    if (!rovnake(podpis(c.qk, `Q.${g.kod}.${c.kod}.${t}`), m[4])) throw Object.assign(zle("Neplatný podpis – recepcia ti telefón spáruje znova", 403, "NEPLATNY_PODPIS"), { c });
    if (Math.abs(t - oknoQR()) > 1) throw Object.assign(zle("Kód vypršal – ukáž aktuálny kód z appky", 403, "VYPRSANY"), { c });
    if (c.qt >= t) throw Object.assign(zle("Tento kód už bol použitý – počkaj na nový", 409, "POUZITY"), { c }); // ochrana pred opakovaním
    c.qt = t; return c;
  }

  /* ---------- spárovanie telefónu ----------
     Recepcia overí člena (preukaz, tvár) a dá mu jednorazový kód. 8 znakov z 32 = 10^12 možností, platí 15 minút. */
  const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", PAR_MIN = 15;
  const odtlacok = (g, kod) => crypto.createHash("sha256").update(g.id + "." + String(kod).toUpperCase().replace(/[^A-Z0-9]/g, "")).digest("hex");
  const PAR_ZLE = new Map(); // uid → časy zlých pokusov (najviac 8 za 15 minút)
  function sparuj(g, uid, par) {
    let c;
    if (par) {
      const h = odtlacok(g, txt(par, 40)), now = Date.now(), zle15 = (PAR_ZLE.get(uid) || []).filter(x => x > now - 9e5);
      if (zle15.length >= 8) throw zle("Priveľa zlých kódov – skús to znova o 15 minút", 429, "PRIVELA_POKUSOV");
      c = g.clenovia.find(c => c.par && c.par.do > now && rovnake(c.par.h, h));
      if (!c) { if (PAR_ZLE.size > 5000) PAR_ZLE.clear(); PAR_ZLE.set(uid, [...zle15, now]) } else PAR_ZLE.delete(uid);
      if (!c) throw zle("Párovací kód neplatí alebo vypršal – vypýtaj si na recepcii nový", 403, "ZLY_PAROVACI_KOD");
      for (const x of g.clenovia) if (x !== c && x.uid === uid) { delete x.uid; delete x.qk } // jeden účet = jeden člen
      c.uid = uid; delete c.par;
    } else {
      c = g.clenovia.find(c => c.uid === uid);
      if (!c) throw zle("Telefón ešte nie je spárovaný s fitkom – recepcia ti dá párovací kód", 404, "NESPAROVANY");
      if (c.vydany) throw zle("Kľúč na vstup má iný telefón. Nový telefón ti spáruje recepcia.", 409, "INY_TELEFON");
    }
    return vydaj(g, c);
  }
  function vydaj(g, c) { // nový kľúč → predošlý telefón v tej chvíli prestane otvárať
    c.qk = kluc(); c.qt = 0; c.at = 0; c.vydany = Date.now();
    zapis(g, null, "Spárovaný telefón na vstup: " + c.meno); uloz();
    return { kluc: c.qk, clen: c.kod };
  }

  /* ---------- história prechodov (aj odmietnutých) ---------- */
  const DOVODY = { NEZNAMY_KOD: "neznámy kód", STARA_APPKA: "stará verzia appky", INE_FITKO: "kód iného fitka", NEZNAMY_CLEN: "neznámy člen", NESPAROVANY: "nespárovaný telefón",
    VYPRSANY: "vypršaný kód (napr. screenshot)", POUZITY: "už použitý kód", NEPLATNY_PODPIS: "neplatný podpis", BEZ_PERMANENTKY: "neplatná permanentka", ZMRAZENA: "zmrazená permanentka", UZ_VNUTRI: "už je vo fitku", BEZ_KARTY: "chýba číslo karty", TURNIKET_OFFLINE: "turniket nie je pripojený" };
  function prechod(g, x) {
    const L = zoznamy(g).prechody, p = L.at(-1), now = Date.now();
    // čítačka v nepretržitom režime pošle ten istý zlý kód aj viackrát za sebou → jeden riadok
    if (!x.ok && p && !p.ok && p.d === x.d && p.c === x.c && p.tid === x.tid && now - p.t < 10000) { p.t = now; p.n = (p.n || 1) + 1; return p }
    const z = { id: novyId(), t: now, ...x }; L.push(z); if (L.length > 1000) L.splice(0, L.length - 1000);
    return z;
  }
  function odmietni(g, t, ako, e) {
    const z = prechod(g, { c: e.c?.id || "", tid: t?.id || "", ako, ok: false, d: e.d || "CHYBA" }); uloz();
    if (!z.n) vysielaj(g, { typ: "odmietnute", text: `Odmietnutý vstup${e.c ? ": " + e.c.meno : ""} – ${DOVODY[e.d] || e.message}${t ? " · " + t.n : ""}`, clen: e.c?.id });
  }

  /* ---------- 2) turnikety: fronta príkazov + čakajúce ovládače ---------- */
  const CAKA = new Map(), FRONT = new Map(); // id turniketu → čakajúca odpoveď / príkaz, ktorý ešte nikto nevyzdvihol
  const online = t => CAKA.has(t.id) || Date.now() - (t.posl || 0) < 60000;
  function otvor(t, text, navyse) {
    const r = CAKA.get(t.id), prikaz = { otvor: true, text, ...navyse, cas: Date.now() };
    if (r) { CAKA.delete(t.id); json(r, 200, prikaz) } else FRONT.set(t.id, prikaz); // ovládač si ho vyzdvihne do 10 s
  }
  // ovládač sa prihlási hlavičkou  Authorization: Bearer <id turniketu>.<kľúč>
  function zariadenie(req) {
    const [id, k] = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "").split(".");
    for (const g of db().gyms) { const t = (g.turnikety || []).find(t => t.id === id); if (t && k && rovnake(t.kluc, k)) { t.posl = Date.now(); return { g, t } } }
    throw zle("Neznámy turniket alebo zlý kľúč", 401, "ZLY_KLUC");
  }
  // QR fitka pri pulte / na turnikete: FT1:<kód fitka>:<id turniketu>:<okno>:<podpis>; vytlačený = okno 0
  const qrFitka = (g, t, w = okno()) => `FT1:${g.kod}:${t.id}:${w}:${podpis(t.kluc, `T.${g.kod}.${t.id}.${w}`)}`;
  function turniketZQR(g, text) {
    const m = String(text).trim().match(/^FT1:([A-Z0-9-]+):([\w-]+):(\d+):([\w-]{16})$/);
    if (!m) throw chyba("Toto nie je QR kód vstupu NEXUS", 400);
    if (m[1] !== g.kod) throw chyba("QR kód patrí inému fitku", 403);
    const t = zoznamy(g).turnikety.find(t => t.id === m[2]), w = +m[3];
    if (!t) throw chyba("Turniket už neexistuje", 404);
    if (!rovnake(podpis(t.kluc, `T.${g.kod}.${t.id}.${w}`), m[4])) throw chyba("Neplatný QR kód", 403);
    if (w === 0 ? !t.tlac : Math.abs(w - okno()) > 2) throw chyba("QR kód vypršal – naskenuj ho znova", 403);
    return t;
  }

  /* ---------- 3) NFC nálepky NTAG 424 DNA (SUN – Secure Unique NFC, NXP AN12196) ---------- */
  const aes = (k, b) => { const c = crypto.createCipheriv("aes-128-ecb", k, null); c.setAutoPadding(false); return Buffer.concat([c.update(b), c.final()]) };
  function cmac(k, m) { // AES-CMAC (RFC 4493)
    const dbl = b => { const o = Buffer.alloc(16); for (let i = 0; i < 16; i++) o[i] = (b[i] << 1 | (i < 15 ? b[i + 1] >> 7 : 0)) & 255; if (b[0] & 128) o[15] ^= 0x87; return o };
    const k1 = dbl(aes(k, Buffer.alloc(16))), k2 = dbl(k1), n = Math.max(1, Math.ceil(m.length / 16)), cely = m.length > 0 && m.length % 16 === 0;
    const last = Buffer.alloc(16), r = m.subarray((n - 1) * 16); r.copy(last); if (!cely) last[r.length] = 0x80;
    for (let i = 0; i < 16; i++) last[i] ^= (cely ? k1 : k2)[i];
    let x = Buffer.alloc(16);
    for (let i = 0; i < n - 1; i++) { for (let j = 0; j < 16; j++) x[j] ^= m[i * 16 + j]; x = aes(k, x) }
    for (let j = 0; j < 16; j++) x[j] ^= last[j];
    return aes(k, x);
  }
  // e = zašifrované UID + počítadlo (PICCData), c = podpis; vráti {uid, ctr} alebo vyhodí chybu
  function sun(kHex, e, c) {
    if (!/^[0-9A-Fa-f]{32}$/.test(e || "") || !/^[0-9A-Fa-f]{16}$/.test(c || "")) throw chyba("Neplatný odkaz z NFC nálepky", 400);
    const K = Buffer.from(kHex, "hex"), d = crypto.createDecipheriv("aes-128-cbc", K, Buffer.alloc(16)); d.setAutoPadding(false);
    const p = Buffer.concat([d.update(Buffer.from(e, "hex")), d.final()]);
    if (p[0] !== 0xC7) throw chyba("NFC nálepka nie je správne nastavená (kľúč alebo zrkadlenie UID)", 403);
    const uid = p.subarray(1, 8), ctr = p.subarray(8, 11), sv = Buffer.alloc(16);
    Buffer.concat([Buffer.from("3CC300010080", "hex"), uid, ctr]).copy(sv); // SV2 → kľúč relácie
    const mac = cmac(cmac(K, sv), Buffer.alloc(0)), kratky = Buffer.from([1, 3, 5, 7, 9, 11, 13, 15].map(i => mac[i]));
    if (!crypto.timingSafeEqual(kratky, Buffer.from(c, "hex"))) throw chyba("Neplatný podpis NFC nálepky", 403);
    return { uid: uid.toString("hex").toUpperCase(), ctr: ctr.readUIntLE(0, 3) };
  }
  function overNfc(g, n) {
    const tag = zoznamy(g).nfc.find(x => x.id === txt(n.tag, 20));
    if (!tag) throw chyba("Neznáma NFC nálepka", 404);
    if (tag.typ === "424") {
      const { uid, ctr } = sun(tag.kluc, n.e, n.c);
      if (tag.uid && tag.uid !== uid) throw chyba("Toto nie je nálepka tohto fitka (iné UID)", 403);
      if (ctr <= (tag.ctr ?? -1)) throw chyba("Tento odkaz z nálepky už bol použitý – prilož telefón znova", 409);
      tag.uid = uid; tag.ctr = ctr; // prvé priloženie si zapamätá UID nálepky
    } else if (!rovnake(tag.kluc, n.t || "")) throw chyba("Neplatná NFC nálepka", 403); // obyčajná nálepka (NTAG213) – statický kód
    tag.posl = Date.now();
    return zoznamy(g).turnikety.find(t => t.id === tag.turniket) || null;
  }

  /* ---------- číslo karty pre systém fitka (Wiegand) ----------
     Karta sa zadáva ako jedno číslo (1234567) alebo „kód prevádzky,číslo“ (123,45678), tak ako je vytlačená na karte. */
  function wiegand(karta, bity = 26) {
    const m = String(karta || "").trim().match(/^(?:(\d{1,5})[,:](\d{1,5})|(\d{1,10}))$/); if (!m) return null;
    if (m[1] && (+m[1] > (bity === 34 ? 65535 : 255) || +m[2] > 65535)) return null;
    const v = m[1] ? +m[1] * 65536 + +m[2] : +m[3];
    return v > 0 && v < 2 ** (bity - 2) ? { bity, hodnota: String(v) } : null; // bez 2 paritných bitov
  }

  // spoločný koniec každého vstupu: rozhodnutie podľa turniketu, zápis, živá udalosť do portálu
  function vpusti(g, c, t, ako) {
    const krstne = c.meno.split(" ")[0], von = t?.smer === "von"; let v = {}, text = "Vitaj, " + krstne + "!";
    try {
      if (von) { for (const x of vnutri(g)) if (x.c === c.id) x.o = Date.now(); text = "Dovidenia, " + krstne + "!" } // odchod nikdy neblokujeme
      if (t?.rezim === "system") {
        const w = wiegand(c.karta, t.bity);
        if (!w) throw zle("Číslo karty zo systému fitka chýba alebo nesedí – doplní ho recepcia", 403, "BEZ_KARTY");
        v = { karta: String(c.karta), wiegand: w };
      } else if (!von) prichod(g, c, 90, { t: t?.id, a: ako }); // overí permanentku (neplatná → chyba, turniket ostane zatvorený)
    } catch (e) { e.c = c; throw e }
    const z = prechod(g, { c: c.id, tid: t?.id || "", ako, ok: true, d: "OK", ...(von ? { von: 1 } : {}), ...(v.wiegand ? { caka: 1 } : {}) }); // caka = rozhodne systém fitka
    zapis(g, null, `${von ? "Odchod" : "Vstup"} (${ako}): ${c.meno}${t ? " · " + t.n : ""}`); uloz();
    vysielaj(g, { typ: "vstup", text: von ? `${c.meno} odišiel(a) z fitka` : `${c.meno} ${v.wiegand ? "overený(á), rozhodne systém fitka" : "prišiel(a) do fitka"} (${ako})`, clen: c.id });
    return { id: z.id, text, ...v };
  }

  /* ---------- API ---------- */
  async function handle(req, res, url) {
    const p = url.pathname, POST = req.method === "POST";
    // appka: vydanie kľúča na vstup – len prihlásenému účtu; par = párovací kód z recepcie
    if (p === "/api/app/kluc" && POST) {
      const b = await citaj(req, 4e3), g = appFitko(b.gym, b.fit), uid = await ktoJe(req);
      return json(res, 200, { ...sparuj(g, uid, b.par), kod: g.kod }), true;
    }
    // appka: ako dopadlo posledné priloženie k čítačke (kým má člen otvorený QR kód) – aby aj telefón ukázal „Vitaj“
    if (p === "/api/app/vstup-stav") {
      const q = url.searchParams, g = zoznamy(appFitko(q.get("gym"), q.get("fit"))), c = overClena(g, q.get("kod"), q.get("t"), q.get("sig"), true);
      const z = g.prechody.findLast(z => z.c === c.id);
      return json(res, 200, { cas: Date.now(), posl: z ? { id: z.id, t: z.t, ok: z.ok, von: !!z.von, caka: !!z.caka, text: z.ok ? "" : DOVODY[z.d] || "odmietnuté" } : null, obsadenost: vnutri(g).length }), true;
    }
    // appka: vstup cez QR fitka (B) alebo NFC nálepku (C)
    if (p === "/api/app/vstup" && POST) {
      const b = await citaj(req, 4e3), g = zoznamy(appFitko(b.gym, b.fit)), ako = b.qr ? "QR pri vstupe" : "NFC"; let t = null;
      if (!b.qr && !b.nfc) throw chyba("Naskenuj QR kód pri vstupe alebo prilož telefón k NFC nálepke", 400);
      const c = overClena(g, b.kod, b.t, b.sig); // najprv kto to je – cudzí človek nesmie míňať odkazy z nálepky ani plniť históriu
      try {
        t = b.qr ? turniketZQR(g, b.qr) : overNfc(g, b.nfc);
        if (t && !online(t)) throw zle("Turniket teraz nie je pripojený – otvorí ti recepcia", 503, "TURNIKET_OFFLINE");
        const r = vpusti(g, c, t, ako);
        if (t) otvor(t, r.text, r.wiegand && { rezim: "system", karta: r.karta, wiegand: r.wiegand });
        return json(res, 200, { ok: true, meno: c.meno, turniket: t?.n || "", obsadenost: vnutri(g).length, id: r.id }), true;
      } catch (e) { if (typeof e.code === "number") { e.c = c; odmietni(g, t, ako, e) } throw e }
    }
    // ovládač turniketu: čakanie na príkaz „otvor“ (long polling, max. 25 s)
    if (p === "/api/turniket/cakaj") {
      const { t } = zariadenie(req), f = FRONT.get(t.id);
      if (f && Date.now() - f.cas < 10000) { FRONT.delete(t.id); return json(res, 200, f), true }
      CAKA.get(t.id)?.end(); // starší čakajúci (napr. po reštarte ovládača) skončí
      CAKA.set(t.id, res);
      const tm = setTimeout(() => { if (CAKA.get(t.id) === res) { CAKA.delete(t.id); json(res, 200, { otvor: false }) } }, 25000);
      req.on("close", () => { clearTimeout(tm); if (CAKA.get(t.id) === res) CAKA.delete(t.id) });
      return true;
    }
    // ovládač turniketu alebo systém fitka: čítačka prečítala QR člena (A). Vždy 200, okrem zlého kľúča (401).
    if (p === "/api/turniket/kod" && POST) {
      const { g, t } = zariadenie(req), b = await citaj(req, 2e3), ako = "QR na turnikete", rezim = t.rezim || "nexus";
      try {
        const c = clenZQR(zoznamy(g), b.kod);
        if (!c) throw zle("Neznámy kód – ukáž QR z appky NEXUS", 400, "NEZNAMY_KOD");
        const r = vpusti(g, c, t, ako);
        return json(res, 200, { otvor: true, dovod: "OK", rezim, ...r, clen: c.kod, obsadenost: vnutri(g).length }), true;
      } catch (e) { // turniket ukáže dôvod, ostane zatvorený
        if (typeof e.code !== "number") { console.error("Turniket:", e); return json(res, 200, { otvor: false, dovod: "CHYBA", rezim, text: "Chyba servera" }), true }
        odmietni(g, t, ako, e); return json(res, 200, { otvor: false, dovod: e.d || "CHYBA", rezim, text: e.message }), true;
      }
    }
    // systém fitka (rezim "system") spätne oznámi, či člena naozaj pustil → až vtedy je príchod v portáli
    if (p === "/api/turniket/prechod" && POST) {
      const { g, t } = zariadenie(req), b = await citaj(req, 2e3), z = zoznamy(g).prechody.find(z => z.id === b.id && z.tid === t.id && z.caka), c = z && g.clenovia.find(c => c.id === z.c);
      if (!c) throw zle("Neznámy alebo už potvrdený prechod", 404, "NEZNAMY_PRECHOD");
      delete z.caka;
      if (b.presiel === true) { if (!z.von && !vnutri(g).some(v => v.c === c.id)) g.vstupy.push({ id: novyId(), c: c.id, i: z.t, o: null, k: 90, t: t.id, a: z.ako }) }
      else Object.assign(z, { ok: false, d: "SYSTEM_FITKA" });
      uloz(); vysielaj(g, { typ: "zmena", text: `${c.meno}: systém fitka ${b.presiel === true ? "pustil" : "nepustil"}` });
      return json(res, 200, { ok: true }), true;
    }
    return false;
  }

  // stav permanentky pre appku (GET /api/app/fitko?kod=&t=&sig=) – len pre podpísanú požiadavku člena
  function clenApp(g, q) {
    try { const c = overClena(g, q.get("kod"), q.get("t"), q.get("sig"), true); return { plan: c.planN || "", do: c.do || null, platna: !["bez", "expirovany", "zmrazeny"].includes(stav(c)), vstupy: c.vstupyZost ?? null, zmraz: c.zmraz?.do || null, objednavka: g.objednavky?.find(o => o.c === c.id)?.planN || null } }
    catch (e) { return e.code === 403 && ["NEPLATNY_PODPIS", "NESPAROVANY"].includes(e.d) ? { zlyKluc: true } : null } // kľúč medzitým zablokovala recepcia alebo ho má nový telefón
  }

  /* ---------- portál: QR na tablet pri pulte (GET /api/portal/turniket-qr?id=) ---------- */
  function qrPreTablet(g, id) {
    const t = zoznamy(g).turnikety.find(t => t.id === id);
    if (!t) throw chyba("Turniket neexistuje", 404);
    return { qr: qrFitka(g, t), dalsi: (okno() + 1) * OKNO - Date.now(), n: t.n };
  }

  // dáta pre portál: kľúče vidí len ten, kto smie nastavenia (majiteľ)
  function dataVstup(g, smieNast) {
    zoznamy(g); const meno = new Map(g.clenovia.map(c => [c.id, c.meno]));
    return {
      prechody: g.prechody.slice(-200).reverse().map(({ id, t, c, tid, ako, ok, d, n, von, caka }) => ({ id, t, c, meno: meno.get(c) || "", turniket: g.turnikety.find(t => t.id === tid)?.n || "", ako, ok, von: !!von, caka: !!caka, dovod: ok ? "" : DOVODY[d] || (d === "SYSTEM_FITKA" ? "nepustil systém fitka" : "chyba"), n: n || 1 })),
      turnikety: g.turnikety.map(t => ({ id: t.id, n: t.n, tlac: !!t.tlac, rezim: t.rezim || "nexus", bity: t.bity || 26, smer: t.smer || "dnu", online: online(t), posl: t.posl || null, kluc: smieNast ? t.id + "." + t.kluc : undefined, qrTlac: t.tlac ? qrFitka(g, t, 0) : undefined })),
      nfc: g.nfc.map(n => ({ id: n.id, n: n.n, typ: n.typ, turniket: n.turniket, posl: n.posl || null, ctr: n.ctr ?? null, uid: n.uid || "", kluc: smieNast ? n.kluc : undefined })),
      appUrl: process.env.NEXUS_APP_URL || "https://tobiaspavliga.github.io/forma-fitness/"
    };
  }

  /* ---------- akcie portálu ---------- */
  const AKCIE = {
    "turniket.ulozit": { s: "nastavenia", f(g, d) {
      const n = txt(d.n, 40); if (n.length < 2) throw chyba("Zadaj názov turniketu (napr. Hlavný vchod)");
      let t = d.id && zoznamy(g).turnikety.find(t => t.id === d.id);
      if (!t) { t = { id: novyId(), kluc: kluc(16) }; zoznamy(g).turnikety.push(t) }
      Object.assign(t, { n, tlac: !!d.tlac, rezim: d.rezim === "system" ? "system" : "nexus", bity: +d.bity === 34 ? 34 : 26, smer: d.smer === "von" ? "von" : "dnu" }); return "Turniket uložený: " + n;
    } },
    "turniket.zmazat": { s: "nastavenia", f(g, d) { zoznamy(g); const i = g.turnikety.findIndex(t => t.id === d.id); if (i < 0) throw chyba("Turniket neexistuje", 404); const [t] = g.turnikety.splice(i, 1); return "Turniket zmazaný: " + t.n } },
    "turniket.kluc": { s: "nastavenia", f(g, d) { const t = zoznamy(g).turnikety.find(t => t.id === d.id); if (!t) throw chyba("Turniket neexistuje", 404); t.kluc = kluc(16); return "Nový kľúč turniketu (treba ho nahrať do ovládača): " + t.n } },
    "turniket.otvorit": { s: "turnikety", f(g, d, u) { const t = zoznamy(g).turnikety.find(t => t.id === d.id); if (!t) throw chyba("Turniket neexistuje", 404); if (!online(t)) throw chyba("Turniket nie je pripojený – otvor ho ručne na mieste", 503); otvor(t, "Otvorila recepcia"); return `Turniket otvorený ručne (${u.meno}): ${t.n}` } },
    "nfc.ulozit": { s: "nastavenia", f(g, d) {
      const n = txt(d.n, 40), typ = d.typ === "url" ? "url" : "424"; if (n.length < 2) throw chyba("Zadaj názov nálepky (napr. Turniket vľavo)");
      if (d.turniket && !zoznamy(g).turnikety.some(t => t.id === d.turniket)) throw chyba("Vyber turniket", 400);
      let x = d.id && zoznamy(g).nfc.find(x => x.id === d.id);
      if (!x) { x = { id: novyId() }; zoznamy(g).nfc.push(x) }
      if (x.typ !== typ) Object.assign(x, { kluc: typ === "424" ? kluc(16) : kluc(12), uid: "", ctr: null }); // AES-128 kľúč pre 424 DNA / statický kód
      Object.assign(x, { n, typ, turniket: d.turniket || "" }); return "NFC nálepka uložená: " + n;
    } },
    "nfc.zmazat": { s: "nastavenia", f(g, d) { zoznamy(g); const i = g.nfc.findIndex(x => x.id === d.id); if (i < 0) throw chyba("Nálepka neexistuje", 404); const [x] = g.nfc.splice(i, 1); return "NFC nálepka zmazaná: " + x.n } },
    // jednorazový párovací kód: recepcia ho dá členovi do ruky (appka ho naskenuje alebo opíše); starý telefón platí, kým sa nový nespáruje
    "clen.parovat": { s: "recepcia", f(g, d) {
      const c = g.clenovia.find(c => c.id === d.id); if (!c) throw chyba("Člen neexistuje", 404);
      if (c.anon) throw chyba("Člen má vymazané osobné údaje", 409);
      const k = Array.from({ length: 8 }, () => ABC[crypto.randomInt(ABC.length)]).join(""), kod = k.slice(0, 4) + "-" + k.slice(4);
      c.par = { h: odtlacok(g, k), do: Date.now() + PAR_MIN * 6e4 };
      return { text: "Párovací kód pre telefón: " + c.meno, par: kod, qr: `NXP:${g.kod}:${kod}`, do: c.par.do };
    } },
    // stratený alebo ukradnutý telefón: prestane otvárať hneď a bez nového párovacieho kódu sa už nespáruje
    "clen.qrReset": { s: "recepcia", f(g, d) { const c = g.clenovia.find(c => c.id === d.id); if (!c) throw chyba("Člen neexistuje", 404); delete c.qk; delete c.par; c.vydany = c.vydany || Date.now(); return "Zablokovaný telefón na vstup: " + c.meno } }
  };

  // údaje člena, ktoré nesmú ísť do prehliadača ani do exportu
  const verejny = ({ qk, qt, at, uid, par, vydany, ...c }) => ({ ...c, qr: !!qk });
  return { handle, AKCIE, overClena, clenZQR, clenApp, qrPreTablet, dataVstup, vydaj, verejny, prechod, wiegand, sun, podpis, okno, oknoQR };
};
