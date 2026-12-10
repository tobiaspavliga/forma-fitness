/* ============================================================
   VSTUP DO FITKA CEZ QR A NFC – overenie na serveri a otvorenie turniketu
   Doplnok k portal.js (dostane od neho pomocné funkcie, akcie sa pripoja cez ...VSTUP.AKCIE).

   Kto je kto:
   • ČLEN sa preukáže tajným kľúčom z appky (c.qk, 32 bajtov). Appka z neho každých 30 s vyrobí
     podpis HMAC-SHA256(kľúč, "kód.okno") – screenshot QR po minúte neplatí, kľúč neopustí telefón.
   • TURNIKET (ovládač ESP32 pri turnikete, hardware/turniket-esp32) má vlastný kľúč a pýta sa servera,
     či má otvoriť (GET /api/turniket/cakaj – čaká až 25 s, „long polling“).
   • NFC NÁLEPKA pri turnikete: NXP NTAG 424 DNA – pri každom priložení vyrobí nový šifrovaný
     odkaz (SUN: počítadlo + podpis AES-CMAC), takže skopírovaný odkaz druhýkrát neplatí.

   Tri spôsoby vstupu:
   A) člen ukáže QR v appke → čítačka na turnikete ho prečíta → POST /api/turniket/kod
   B) člen naskenuje appkou QR fitka (tablet pri pulte / turnikete, mení sa každých 30 s) → POST /api/app/vstup {qr}
   C) člen priloží telefón k NFC nálepke → otvorí sa appka s odkazom → POST /api/app/vstup {nfc}
   Pri B a C server po overení pošle turniketu príkaz „otvor“.
   ============================================================ */
const crypto = require("crypto");

module.exports = ({ db, chyba, txt, novyId, prichod, vnutri, zapis, vysielaj, uloz, citaj, json, appFitko }) => {
  const OKNO = 30000; // QR kódy sa menia každých 30 s
  const okno = (t = Date.now()) => Math.floor(t / OKNO);
  const kluc = (n = 32) => crypto.randomBytes(n).toString("hex");
  // podpis = prvých 16 znakov HMAC-SHA256 v base64url (96 bitov – nedá sa uhádnuť)
  const podpis = (k, s) => crypto.createHmac("sha256", Buffer.from(k, "hex")).update(s).digest("base64url").slice(0, 16);
  const rovnake = (a, b) => { a = Buffer.from(String(a)); b = Buffer.from(String(b)); return a.length === b.length && crypto.timingSafeEqual(a, b) }; // porovnanie v konštantnom čase
  const zoznamy = g => { g.turnikety ??= []; g.nfc ??= []; return g };

  /* ---------- 1) člen: kľúč a podpis ---------- */
  // overí podpis z appky: okno času ±2 (hodiny v telefóne môžu ísť o minútu vedľa), jedno okno = jeden vstup
  function overClena(g, kod, t, sig, citanie) {
    const c = g.clenovia.find(c => c.kod === txt(kod, 24).toUpperCase());
    if (!c) throw chyba("Člen nie je v databáze fitka", 404);
    if (!c.qk) throw chyba("Appka ešte nemá kľúč na vstup – otvor ju s internetom", 403);
    t = +t;
    if (!Number.isInteger(t) || Math.abs(t - okno()) > 2) throw chyba("Kód vypršal – skontroluj čas v telefóne", 403);
    if (!rovnake(podpis(c.qk, `${c.kod}.${t}`), sig)) throw chyba("Neplatný podpis – na recepcii ti obnovia kľúč", 403);
    if (citanie) return c; // len čítanie stavu permanentky – kód sa nespotrebuje
    if (c.qt >= t) throw chyba("Tento kód už bol použitý – počkaj na nový", 409); // ochrana pred opakovaním
    c.qt = t; return c;
  }
  // QR člena: F1:<kód fitka>:<kód člena>:<okno>:<podpis>
  function clenZQR(g, text) {
    const m = String(text).trim().match(/^F1:([A-Z0-9-]*):([A-Z0-9-]{4,24}):(\d+):([\w-]{16})$/);
    if (!m) return null;
    if (m[1] && m[1] !== g.kod) throw chyba("QR kód patrí inému fitku", 403);
    return overClena(g, m[2], m[3], m[4]);
  }

  /* ---------- 2) turnikety: fronta príkazov + čakajúce ovládače ---------- */
  const CAKA = new Map(), FRONT = new Map(); // id turniketu → čakajúca odpoveď / príkaz, ktorý ešte nikto nevyzdvihol
  function otvor(t, text) {
    const r = CAKA.get(t.id), prikaz = { otvor: true, text, cas: Date.now() };
    if (r) { CAKA.delete(t.id); json(r, 200, prikaz) } else FRONT.set(t.id, prikaz); // ovládač si ho vyzdvihne do 10 s
  }
  // ovládač sa prihlási hlavičkou  Authorization: Bearer <id turniketu>.<kľúč>
  function zariadenie(req) {
    const [id, k] = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "").split(".");
    for (const g of db().gyms) { const t = (g.turnikety || []).find(t => t.id === id); if (t && k && rovnake(t.kluc, k)) { t.posl = Date.now(); return { g, t } } }
    throw chyba("Neznámy turniket alebo zlý kľúč", 401);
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
    if (w === 0 ? !t.tlac : Math.abs(w - okno()) > 3) throw chyba("QR kód vypršal – naskenuj ho znova", 403);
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

  // spoločný koniec každého vstupu: zápis, živá udalosť do portálu, otvorenie turniketu
  function vpusti(g, c, t, ako) {
    prichod(g, c, 90); // overí permanentku (neplatná → chyba, turniket ostane zatvorený)
    zapis(g, null, `Vstup (${ako}): ${c.meno}${t ? " · " + t.n : ""}`); uloz();
    vysielaj(g, { typ: "vstup", text: `${c.meno} prišiel(a) do fitka (${ako})`, clen: c.id });
    if (t) otvor(t, "Vitaj, " + c.meno.split(" ")[0] + "!");
    return { ok: true, meno: c.meno, turniket: t?.n || "", obsadenost: vnutri(g).length };
  }

  /* ---------- API ---------- */
  async function handle(req, res, url) {
    const p = url.pathname, POST = req.method === "POST";
    // appka: vydanie kľúča na vstup (raz; nový vydá recepcia tlačidlom „Nový QR kľúč“)
    if (p === "/api/app/kluc" && POST) {
      const b = await citaj(req, 4e3), g = appFitko(b.gym, b.fit), c = g.clenovia.find(c => c.kod === txt(b.kod, 24).toUpperCase());
      if (!c) throw chyba("Člen nie je v databáze fitka – najprv si kúp permanentku", 404);
      if (c.qk) throw chyba("Kľúč už bol vydaný inému telefónu – na recepcii ti ho obnovia", 409);
      c.qk = kluc(); c.qt = 0; zapis(g, null, "Vydaný kľúč na vstup: " + c.meno); uloz();
      return json(res, 200, { kluc: c.qk, kod: g.kod }), true;
    }
    // appka: vstup cez QR fitka (B) alebo NFC nálepku (C)
    if (p === "/api/app/vstup" && POST) {
      const b = await citaj(req, 4e3), g = zoznamy(appFitko(b.gym, b.fit));
      const t = b.qr ? turniketZQR(g, b.qr) : b.nfc ? overNfc(g, b.nfc) : null;
      if (!b.qr && !b.nfc) throw chyba("Naskenuj QR kód pri vstupe alebo prilož telefón k NFC nálepke", 400);
      const c = overClena(g, b.kod, b.t, b.sig);
      return json(res, 200, vpusti(g, c, t, b.qr ? "QR pri vstupe" : "NFC")), true;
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
    // ovládač turniketu: čítačka prečítala QR člena (A)
    if (p === "/api/turniket/kod" && POST) {
      const { g, t } = zariadenie(req), b = await citaj(req, 2e3);
      try {
        const c = clenZQR(zoznamy(g), b.kod);
        if (!c) throw chyba("Neznámy kód – ukáž QR z appky NEXUS", 400);
        const r = vpusti(g, c, null, "QR na turnikete");
        return json(res, 200, { otvor: true, text: "Vitaj, " + c.meno.split(" ")[0] + "!", obsadenost: r.obsadenost }), true;
      } catch (e) { return json(res, 200, { otvor: false, text: e.message }), true } // turniket ukáže dôvod, ostane zatvorený
    }
    return false;
  }

  // stav permanentky pre appku (GET /api/app/fitko?kod=&t=&sig=) – len pre podpísanú požiadavku člena
  function clenApp(g, q) {
    try { const c = overClena(g, q.get("kod"), q.get("t"), q.get("sig"), true); return { plan: c.planN || "", do: c.do || null, vstupy: c.vstupyZost ?? null, zmraz: c.zmraz?.do || null } }
    catch (e) { return e.code === 403 && /podpis/.test(e.message) ? { zlyKluc: true } : null } // zlý podpis = kľúč obnovený na recepcii
  }

  /* ---------- portál: QR na tablet pri pulte (GET /api/portal/turniket-qr?id=) ---------- */
  function qrPreTablet(g, id) {
    const t = zoznamy(g).turnikety.find(t => t.id === id);
    if (!t) throw chyba("Turniket neexistuje", 404);
    return { qr: qrFitka(g, t), dalsi: (okno() + 1) * OKNO - Date.now(), n: t.n };
  }

  // dáta pre portál: kľúče vidí len ten, kto smie nastavenia (majiteľ)
  function dataVstup(g, smieNast) {
    const now = Date.now(); zoznamy(g);
    return {
      turnikety: g.turnikety.map(t => ({ id: t.id, n: t.n, tlac: !!t.tlac, online: CAKA.has(t.id) || now - (t.posl || 0) < 60000, posl: t.posl || null, kluc: smieNast ? t.id + "." + t.kluc : undefined, qrTlac: t.tlac ? qrFitka(g, t, 0) : undefined })),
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
      Object.assign(t, { n, tlac: !!d.tlac }); return "Turniket uložený: " + n;
    } },
    "turniket.zmazat": { s: "nastavenia", f(g, d) { zoznamy(g); const i = g.turnikety.findIndex(t => t.id === d.id); if (i < 0) throw chyba("Turniket neexistuje", 404); const [t] = g.turnikety.splice(i, 1); return "Turniket zmazaný: " + t.n } },
    "turniket.kluc": { s: "nastavenia", f(g, d) { const t = zoznamy(g).turnikety.find(t => t.id === d.id); if (!t) throw chyba("Turniket neexistuje", 404); t.kluc = kluc(16); return "Nový kľúč turniketu (treba ho nahrať do ovládača): " + t.n } },
    "turniket.otvorit": { s: "turnikety", f(g, d, u) { const t = zoznamy(g).turnikety.find(t => t.id === d.id); if (!t) throw chyba("Turniket neexistuje", 404); otvor(t, "Otvorila recepcia"); return `Turniket otvorený ručne (${u.meno}): ${t.n}` } },
    "nfc.ulozit": { s: "nastavenia", f(g, d) {
      const n = txt(d.n, 40), typ = d.typ === "url" ? "url" : "424"; if (n.length < 2) throw chyba("Zadaj názov nálepky (napr. Turniket vľavo)");
      if (d.turniket && !zoznamy(g).turnikety.some(t => t.id === d.turniket)) throw chyba("Vyber turniket", 400);
      let x = d.id && zoznamy(g).nfc.find(x => x.id === d.id);
      if (!x) { x = { id: novyId() }; zoznamy(g).nfc.push(x) }
      if (x.typ !== typ) Object.assign(x, { kluc: typ === "424" ? kluc(16) : kluc(12), uid: "", ctr: null }); // AES-128 kľúč pre 424 DNA / statický kód
      Object.assign(x, { n, typ, turniket: d.turniket || "" }); return "NFC nálepka uložená: " + n;
    } },
    "nfc.zmazat": { s: "nastavenia", f(g, d) { zoznamy(g); const i = g.nfc.findIndex(x => x.id === d.id); if (i < 0) throw chyba("Nálepka neexistuje", 404); const [x] = g.nfc.splice(i, 1); return "NFC nálepka zmazaná: " + x.n } },
    "clen.qrReset": { s: "clenovia", f(g, d) { const c = g.clenovia.find(c => c.id === d.id); if (!c) throw chyba("Člen neexistuje", 404); delete c.qk; c.qt = 0; return "Nový QR kľúč (prihlási sa nový telefón): " + c.meno } }
  };

  return { handle, AKCIE, overClena, clenZQR, clenApp, qrPreTablet, dataVstup, sun, podpis, okno };
};
