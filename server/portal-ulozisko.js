/* ============================================================
   TRVALÉ ÚLOŽISKO PORTÁLU – účty fitiek, členovia, vstupy, turnikety a kľúče
   Doteraz boli len v súbore server/data/portal.json. Bezplatný Render súbory po reštarte maže,
   takže by fitko prišlo o členov aj turnikety. Preto sa údaje zrkadlia do Supabase (server/trvale.js,
   tabuľka server_data, zapína ju SUPABASE_SERVICE_KEY). Bez kľúča ostáva len súbor (lokálny vývoj).
   Riadky (posielajú sa len zmenené):
     portal:hlavne            účty, prihlásenia a ostatné spoločné údaje
     portal:g:<id>            fitko bez vstupov
     portal:v:<id>:<RRRR-MM>  vstupy fitka za jeden mesiac (najväčšia časť, mení sa len aktuálny mesiac)
   Kým sa údaje nenačítajú, portál odpovedá 503 a NIČ nezapisuje – inak by prepísal databázu prázdnou.
   ============================================================ */
const fs = require("fs"), path = require("path"), crypto = require("crypto");

module.exports = ({ FILE, TRV, prazdne, cakanie = [0, 1000, 3000, 6000], skusaj = 10000 }) => {
  let D = null, hotovo = false, tSubor = null, tCloud = null, bezi = Promise.resolve();
  const ulozene = new Map(); // kľúč riadku → odtlačok toho, čo je v Supabase
  const odt = s => crypto.createHash("sha1").update(s).digest("base64");
  const spi = ms => new Promise(r => setTimeout(r, ms));

  function zoSuboru() {
    let s; try { s = fs.readFileSync(FILE, "utf8") } catch (e) { if (e.code === "ENOENT") return null; throw e }
    return JSON.parse(s); // poškodený súbor = chyba, nie prázdna databáza
  }
  const mesiac = t => new Date(t).toISOString().slice(0, 7);
  function rozloz(D) {
    const { gyms, ...hlavne } = D, R = [["portal:hlavne", { ...hlavne, poradie: gyms.map(g => g.id) }]];
    for (const g of gyms) {
      const { vstupy, ...zvysok } = g, M = {}; R.push(["portal:g:" + g.id, zvysok]);
      for (const v of vstupy) (M[mesiac(v.i)] ??= []).push(v);
      for (const m in M) R.push([`portal:v:${g.id}:${m}`, M[m]]);
    }
    return R;
  }
  function zloz(R) {
    const M = new Map(R.map(r => [r.k, r.v])), h = M.get("portal:hlavne"); if (!h) return null;
    const { poradie = [], ...D } = h, V = {};
    for (const { k, v } of R) { const m = k.match(/^portal:v:([^:]+):/); if (m) (V[m[1]] ??= []).push(...v) }
    D.gyms = poradie.map(id => M.get("portal:g:" + id)).filter(Boolean);
    if (D.gyms.length !== poradie.length) throw new Error("v databáze chýba riadok fitka"); // radšej stáť, než pracovať s neúplnými údajmi
    for (const g of D.gyms) g.vstupy = (V[g.id] || []).sort((a, b) => a.i - b.i);
    return D;
  }
  async function nacitajCloud() {
    const R = await TRV.citaj("portal:", 50), z = zloz(R);
    ulozene.clear(); for (const { k, v } of R) ulozene.set(k, odt(JSON.stringify(v)));
    D = z || zoSuboru() || prazdne(); // prvé spustenie: do databázy sa presunie to, čo je v súbore
    hotovo = true; uloz();
  }
  const pripravene = (async () => {
    if (!TRV.zap) return; // súbor sa načíta pri prvom použití
    for (const t of cakanie) { await spi(t); try { return await nacitajCloud() } catch (e) { console.error("Portál: Supabase sa nepodarilo načítať –", e.message) } }
    const t = setInterval(() => nacitajCloud().then(() => clearInterval(t), e => console.error("Portál: Supabase stále nejde –", e.message)), skusaj); t.unref?.();
  })();

  function data() {
    if (D) return D;
    if (TRV.zap) throw Object.assign(new Error("Server sa práve spúšťa – skús to o chvíľu"), { code: 503, d: "SERVER_SA_SPUSTA" });
    hotovo = true; return D = zoSuboru() || prazdne();
  }
  function doSuboru() {
    clearTimeout(tSubor); tSubor = null; if (!D) return;
    fs.mkdirSync(path.dirname(FILE), { recursive: true }); // cez dočasný súbor – pri páde sa údaje nepoškodia
    fs.writeFileSync(FILE + ".tmp", JSON.stringify(D)); fs.renameSync(FILE + ".tmp", FILE);
  }
  async function sync() {
    const R = rozloz(D).map(([k, v]) => [k, v, JSON.stringify(v)]), jest = new Set(R.map(r => r[0]));
    const zmenene = R.filter(([k, , s]) => ulozene.get(k) !== odt(s)), zmazane = [...ulozene.keys()].filter(k => !jest.has(k));
    // „portal:hlavne“ (zoznam fitiek) až nakoniec: nové fitko sa v ňom objaví, až keď má uložený vlastný riadok
    zmenene.sort((a, b) => (a[0] === "portal:hlavne") - (b[0] === "portal:hlavne"));
    for (const [k, , s] of zmenene) { await TRV.zapis([[k, JSON.parse(s)]]); ulozene.set(k, odt(s)) }
    for (let i = 0; i < zmazane.length; i += 50) { const L = zmazane.slice(i, i + 50); await TRV.zmaz(L); L.forEach(k => ulozene.delete(k)) }
  }
  function planuj(ms) {
    if (!TRV.zap || !hotovo) return; clearTimeout(tCloud);
    tCloud = setTimeout(() => { tCloud = null; bezi = bezi.then(sync).catch(e => { console.error("Portál: zápis do Supabase zlyhal –", e.message); planuj(15000) }) }, ms);
  }
  let od = 0; // odkedy čakajú neuložené zmeny – pri rušnej prevádzke sa zápis nesmie stále odkladať
  function uloz() {
    if (!tSubor) tSubor = setTimeout(() => { try { doSuboru() } catch (e) { console.error("Portál: zápis súboru zlyhal –", e.message) } }, 300);
    const now = Date.now(); if (!tCloud) od = now;
    planuj(Math.max(0, Math.min(1000, od + 3000 - now)));
  }
  // vypnutie servera (nová verzia na Renderi) → posledné zmeny ešte uložíme
  async function dopis() {
    if (!D || !hotovo) return; clearTimeout(tCloud); tCloud = null; doSuboru();
    if (TRV.zap) { await bezi; await sync() }
  }
  return { data, uloz, dopis, pripravene, stav: () => TRV.zap && hotovo };
};
