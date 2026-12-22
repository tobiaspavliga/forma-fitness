/* Testy vstupu do fitka (npm test): QR kód, spárovanie telefónu, turniket, systém fitka, trvalé uloženie */
const { test, before, after } = require("node:test"), A = require("node:assert/strict");
const { spusti, token, hmac, cakaj } = require("./pomocnik");
let T, V, S; // server, vchod (rozhoduje NEXUS), vchod so systémom fitka
before(async () => { T = await spusti(); await T.fitko(); V = await T.turniket(); S = await T.turniket({ rezim: "system", bity: 26 }) });
after(async () => { await T.stop(); T.sb.srv.close(); A.equal(T.chyby(), "", "server nesmie vypísať chybu") });
// okno QR kódu trvá 10 s – test, ktorý závisí od presného okna, nespustíme tesne pred jeho koncom
const okno = async () => { const z = 10000 - Date.now() % 10000; if (z < 2500) await cakaj(z + 50) };

test("platný kód otvorí, ten istý druhýkrát nie", async () => {
  await okno(); const m = await T.sparuj(await T.clen("Jana Prvá"), "u1"), q = T.qr(m);
  const r = await T.sken(V, q); A.equal(r.otvor, true); A.equal(r.dovod, "OK"); A.equal(r.wiegand, undefined);
  A.equal((await T.sken(V, q)).dovod, "POUZITY");
  A.equal((await T.sken(V, T.qr(m, 1))).dovod, "UZ_VNUTRI"); // nový kód, ale člen je už vo fitku
});
test("desať skenov toho istého kódu naraz = jeden vstup", async () => {
  await okno(); const m = await T.sparuj(await T.clen("Súbeh Test"), "u2"), q = T.qr(m);
  const R = await Promise.all(Array.from({ length: 10 }, () => T.sken(V, q))); A.equal(R.filter(r => r.otvor).length, 1);
});
test("kód platí len pár sekúnd", async () => {
  for (const [posun, ok] of [[-3, 0], [-2, 0], [-1, 1], [0, 1], [2, 0], [30, 0]]) {
    await okno(); const m = await T.sparuj(await T.clen("Okno Test"), "okno" + (posun + 5)), r = await T.sken(V, T.qr(m, posun));
    A.equal(r.otvor, !!ok, "posun " + posun); if (!ok) A.equal(r.dovod, "VYPRSANY");
  }
});
test("sfalšovaný, cudzí a starý kód neotvorí", async () => {
  await okno(); const m = await T.sparuj(await T.clen("Falošný Test"), "u3"), q = T.qr(m);
  A.equal((await T.sken(V, q.slice(0, -1) + (q.endsWith("A") ? "B" : "A"))).dovod, "NEPLATNY_PODPIS");
  A.equal((await T.sken(V, q.replace(T.gym, "FIT-000000"))).dovod, "INE_FITKO");
  A.equal((await T.sken(V, "F1:" + q.slice(3))).dovod, "STARA_APPKA");
  for (const x of [m.kod, "", "http://x.sk", null, 5, "F2:::1:", "x".repeat(1500)]) A.equal((await T.sken(V, x)).otvor, false);
  A.equal((await T.sken(V, q)).otvor, true, "zlé pokusy nesmú minúť platný kód");
});
test("podpis z QR kódu sa nedá použiť na požiadavky appky", async () => {
  const m = await T.sparuj(await T.clen("Oddelený Podpis"), "u4"), p = T.podpis(m), zly = hmac(m.k, `Q.${T.gym}.${m.kod}.${p.t}`);
  const stav = sig => T.get("/api/app/vstup-stav?" + new URLSearchParams({ gym: T.gym, kod: m.kod, t: p.t, sig }));
  A.equal((await stav(zly)).s, 403); A.equal((await stav(p.sig)).s, 200);
});
test("bez platnej permanentky turniket neotvorí", async () => {
  const c = await T.clen("Bez Permanentky", { platna: false }), m = await T.sparuj(c, "u5");
  A.equal((await T.sken(V, T.qr(m))).dovod, "BEZ_PERMANENTKY");
});
test("kľúč nedostane neprihlásený, nespárovaný ani druhý telefón", async () => {
  const c = await T.clen("Kľúč Test");
  A.equal((await T.kluc("")).s, 401); A.equal((await T.post("/api/app/kluc", { gym: T.gym, kod: c.kod }, { Authorization: "Bearer " + "z".repeat(30) })).s, 401);
  A.equal((await T.kluc("u6")).s, 404); A.equal((await T.kluc("u6", "AAAA-AAAA")).s, 403);
  const p = (await T.akcia("clen.parovat", { id: c.id })).j; A.match(p.par, /^[A-Z2-9]{4}-[A-Z2-9]{4}$/); A.equal(p.qr, `NXP:${T.gym}:${p.par}`);
  A.equal((await T.kluc("u6", p.par.toLowerCase().replace("-", " "))).s, 200, "kód sa dá opísať aj malými písmenami");
  A.equal((await T.kluc("u7", p.par)).s, 403, "párovací kód je jednorazový"); A.equal((await T.kluc("u6")).s, 409, "druhý telefón toho istého účtu");
  const log = JSON.stringify((await T.data()).log); A.ok(!log.includes(p.par), "párovací kód nesmie byť v histórii");
});
test("párovací kód sa nedá hádať dokola", async () => {
  const c = await T.clen("Hádanie Test"), p = (await T.akcia("clen.parovat", { id: c.id })).j;
  for (let i = 0; i < 8; i++) A.equal((await T.kluc("hadac", "AAAA-AAA" + "ABCDEFGH"[i])).s, 403);
  A.equal((await T.kluc("hadac", p.par)).s, 429, "po 8 zlých pokusoch už ani správny kód"); A.equal((await T.kluc("poctivy", p.par)).s, 200, "iný účet to neobmedzí");
});
test("nový telefón vypne starý; ukradnutý sa dá zablokovať", async () => {
  await okno(); const c = await T.clen("Nový Telefón"), stary = await T.sparuj(c, "u8"), novy = await T.sparuj(c, "u8");
  A.equal((await T.sken(V, T.qr(stary))).dovod, "NEPLATNY_PODPIS"); 
  await T.akcia("clen.qrReset", { id: c.id }); A.equal((await T.sken(V, T.qr(novy))).dovod, "NESPAROVANY");
  A.equal((await T.kluc("u8")).s, 409, "zablokovaný telefón si nesmie sám vypýtať nový kľúč");
});
test("tajné údaje neodídu do portálu ani do exportu", async () => {
  const c = await T.clen("Tajný Test"), m = await T.sparuj(c, "tajneuid"); await T.akcia("clen.parovat", { id: c.id });
  const s = JSON.stringify(await T.data()); A.ok(!s.includes(m.k)); A.ok(!s.includes("tajneuid")); A.ok(!/"(qk|par|uid)"/.test(s));
});
test("nákup v appke platí až po potvrdení platby", async () => {
  const kup = (uid, kod) => T.post("/api/app/nakup", { gym: T.gym, planId: T.plan, platba: "karta", clen: { meno: "Kupujúci Test", kod } }, uid ? { Authorization: "Bearer " + token(uid) } : {});
  A.equal((await kup("", "NXS-77777-KT")).s, 401);
  const r = (await kup("kupuje", "NXS-77777-KT")).j; A.equal(r.caka, true); A.equal(r.do, undefined); A.ok(r.kluc);
  const m = { k: r.kluc, kod: r.clen }; await okno(); A.equal((await T.sken(V, T.qr(m))).dovod, "BEZ_PERMANENTKY");
  A.equal((await kup("niekto", "NXS-77777-KT")).s, 403, "na cudzí kód člena sa nedá nakupovať");
  A.equal((await kup("kupuje", "NXS-77777-KT")).j.kluc, undefined, "kľúč sa vydá len raz");
  const O = (await T.data()).objednavky.filter(o => o.planN); A.equal(O.length, 1, "opakovaná objednávka nahradí starú");
  A.equal((await T.akcia("objednavka.potvrdit", { id: O[0].id, platba: "hotovost" })).s, 200);
  A.equal((await T.sken(V, T.qr(m, 1))).otvor, true);
});
test("systém fitka: NEXUS vráti číslo karty a rozhodne ich systém", async () => {
  await okno(); const c = await T.clen("Karta Test", { platna: false, karta: "123,45678" }), m = await T.sparuj(c, "karta1");
  const r = await T.sken(S, T.qr(m)); A.equal(r.otvor, true); A.equal(r.rezim, "system"); A.deepEqual(r.wiegand, { bity: 26, hodnota: String(123 * 65536 + 45678) });
  const vnutri = async () => (await T.data()).agg.vnutri.some(v => v.c === c.id); A.equal(await vnutri(), false, "kým to systém fitka nepotvrdí, príchod sa nepočíta");
  A.equal((await T.post("/api/turniket/prechod", { id: r.id, presiel: true }, V.H)).s, 404, "iný turniket nemôže potvrdiť");
  A.equal((await T.post("/api/turniket/prechod", { id: r.id, presiel: true }, S.H)).s, 200); A.equal(await vnutri(), true);
  A.equal((await T.post("/api/turniket/prechod", { id: r.id, presiel: true }, S.H)).s, 404);
  const b = await T.sparuj(await T.clen("Bez Karty"), "karta2"); A.equal((await T.sken(S, T.qr(b))).dovod, "BEZ_KARTY");
  A.equal((await T.akcia("clen.ulozit", { meno: "Rovnaká Karta", karta: String(123 * 65536 + 45678) })).s, 409, "dve osoby nesmú mať tú istú kartu");
  A.equal((await T.akcia("clen.ulozit", { meno: "Zlá Karta", karta: "abc" })).s, 400);
});
test("import členov s číslami kariet", async () => {
  const r = (await T.akcia("import.clenovia", { rows: [{ meno: "Import Jeden", karta: "555001" }, { meno: "Import Dva", karta: "555001" }, { meno: "Import Tri", karta: "x" }] })).j;
  A.match(r.text, /1 nových/); const L = (await T.data()).clenovia; A.equal(L.find(c => c.meno === "Import Jeden").karta, "555001"); A.ok(!L.some(c => /Import (Dva|Tri)/.test(c.meno)));
});
test("odchodový turniket pustí von a člen môže prísť znova", async () => {
  await okno(); const Von = await T.turniket({ smer: "von" }), m = await T.sparuj(await T.clen("Odchod Test"), "odchod");
  A.equal((await T.sken(V, T.qr(m, -1))).otvor, true); A.equal((await T.sken(Von, T.qr(m))).text, "Dovidenia, Odchod!"); A.equal((await T.sken(V, T.qr(m, 1))).otvor, true);
});
test("QR na tablete: otvorí len pripojený turniket", async () => {
  const m = await T.sparuj(await T.clen("Tablet Test"), "tablet"), W = await T.turniket(), q = (await T.get("/api/portal/turniket-qr?id=" + W.id, { Cookie: T.cookie })).j.qr;
  const vstup = () => T.post("/api/app/vstup", { gym: T.gym, qr: q, ...T.podpis(m) });
  A.equal((await vstup()).s, 503); await cakaj(1100); // podpis požiadavky je jednorazový (na sekundu)
  const caka = T.get("/api/turniket/cakaj", W.H); await cakaj(100); A.equal((await vstup()).s, 200); A.equal((await caka).j.otvor, true);
});
test("appka sa dozvie, ako dopadlo priloženie; portál vidí aj odmietnuté pokusy", async () => {
  await okno(); const m = await T.sparuj(await T.clen("Stav Test"), "stav"), stav = async () => (await T.get("/api/app/vstup-stav?" + new URLSearchParams({ gym: T.gym, ...T.podpis(m) }))).j.posl;
  A.equal(await stav(), null); await T.sken(V, T.qr(m, -4)); A.equal((await stav()).ok, false); await T.sken(V, T.qr(m)); A.equal((await stav()).ok, true);
  const P = (await T.data()).prechody.filter(p => p.meno === "Stav Test"); A.deepEqual(P.map(p => [p.ok, p.turniket]), [[true, V.n], [false, V.n]]); A.match(P[1].dovod, /vypršaný/);
});
test("zlý kľúč turniketu = 401", async () => { A.equal((await T.post("/api/turniket/kod", { kod: "x" }, { Authorization: "Bearer " + V.id + ".zle" })).s, 401); A.equal((await T.post("/api/turniket/kod", { kod: "x" })).s, 401) });
