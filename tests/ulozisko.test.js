/* Testy trvalého uloženia údajov portálu (server/portal-ulozisko.js) – bežia naraz s vstup.test.js */
const { test } = require("node:test"), A = require("node:assert/strict");
const { spusti, cakaj } = require("./pomocnik");
// počká, kým sa zmeny zapíšu do napodobeniny Supabase
const zapisane = async (sb, f) => { for (let i = 0; i < 100; i++) { if (f(sb.riadky)) return; await cakaj(50) } A.fail("zmeny sa nezapísali do databázy") };

test("údaje prežijú reštart servera s prázdnym diskom (Supabase)", { timeout: 25000 }, async t => {
  const a = await spusti({ trvale: true }); t.after(async () => { await a.stop(); a.sb.srv.close() }); await a.fitko(); const v = await a.turniket(), m = await a.sparuj(await a.clen("Trvalý Test"), "trvaly");
  const q = a.qr(m); A.equal((await a.sken(v, q)).otvor, true); await zapisane(a.sb, R => [...R].some(([k, x]) => k.startsWith("portal:v:") && x.length) && [...R].some(([k, g]) => k.startsWith("portal:g:") && g.clenovia.some(c => c.qt > 0))); await a.stop();
  A.ok([...a.sb.riadky.keys()].some(k => /^portal:v:/.test(k)));
  const b = await spusti({ trvale: true, sb: a.sb }); t.after(() => b.stop()); // nový priečinok = prázdny disk
  A.match((await b.sken(v, q)).dovod, /POUZITY|VYPRSANY/, "použitý kód ostane použitý aj po reštarte"); b.gym = a.gym; A.equal((await b.sken(v, a.qr(m, 1))).dovod, "UZ_VNUTRI")
});
test("keď databáza nejde, server radšej odmietne, než by ju prepísal", { timeout: 25000 }, async t => {
  const a = await spusti({ trvale: true }); t.after(async () => { await a.stop(); a.sb.srv.close() }); await a.fitko(); await zapisane(a.sb, R => R.has("portal:hlavne") && [...R.keys()].some(k => k.startsWith("portal:g:")) && R.get("portal:hlavne").users.length); await a.stop(); const pred = JSON.stringify([...a.sb.riadky]); A.ok(a.sb.riadky.has("portal:hlavne"));
  a.sb.chybne = true; const b = await spusti({ trvale: true, sb: a.sb }); t.after(() => b.stop());
  const r = await b.post("/api/portal/prihlasenie", { email: "test@example.com", heslo: "Testovacie1" }); A.equal(r.s, 503); A.equal((await b.post("/api/turniket/kod", { kod: "x" }, { Authorization: "Bearer a.b" })).s, 503); A.equal(JSON.stringify([...a.sb.riadky]), pred)
});
