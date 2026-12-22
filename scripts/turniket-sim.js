/* ============================================================
   SIMULÁTOR TURNIKETU – vyskúšanie vstupu bez hardvéru
   Robí to isté ako ovládač ESP32 (hardware/turniket-esp32):
   • stále sa pýta servera, či má otvoriť (GET /api/turniket/cakaj) → vypíše „OTVOR“
   • text napísaný/vložený do konzoly = QR kód z čítačky (POST /api/turniket/kod)
   • keď server pošle "wiegand", namiesto relé vypíše číslo a bity, ktoré by išli do systému fitka
   Spustenie:  node scripts/turniket-sim.js http://localhost:3000 <id.kľúč z portálu>
   Jeden kód:  node scripts/turniket-sim.js <server> <kľúč> --kod "<text>"
               (vypíše JSON; návratový kód 0 = otvor, 1 = zatvorené)
   (portál → Turnikety a vstup → Ovládač)
   ============================================================ */

// Wiegand 26 / 34 bitov: [párna parita prvej polovice][údaje][nepárna parita druhej polovice]
function wiegandRamec(bity, hodnota) {
  if (bity !== 26 && bity !== 34) throw new Error("Wiegand: povolené je len 26 alebo 34 bitov");
  const n = bity - 2, text = String(hodnota);
  if (!/^\d+$/.test(text) || Number(text) > 2 ** n - 1) throw new Error("Wiegand: číslo sa nezmestí do " + bity + " bitov");
  const udaje = Number(text).toString(2).padStart(n, "0"), jednotky = s => s.split("1").length - 1;
  const parna = jednotky(udaje.slice(0, n / 2)) % 2, neparna = 1 - jednotky(udaje.slice(n / 2)) % 2;
  return `${parna}${udaje}${neparna}`;
}
module.exports = { wiegandRamec };

function spusti() {
  const [SERVER = "http://localhost:3000", KLUC = "", prepinac, jedenKod] = process.argv.slice(2);
  if (!KLUC || (prepinac && (prepinac !== "--kod" || jedenKod === undefined))) {
    console.log('Použitie: node scripts/turniket-sim.js <server> <kľúč z portálu> [--kod "<text>"]');
    process.exit(1);
  }
  const H = { Authorization: "Bearer " + KLUC, "Content-Type": "application/json" };
  const cas = () => new Date().toLocaleTimeString("sk-SK");
  const cakajMs = ms => new Promise(o => setTimeout(o, ms));

  // čo by urobil ovládač s odpoveďou servera
  function popis(d) {
    const dovod = d.dovod ? ` [${d.dovod}]` : "";
    if (d.otvor !== true) return `🔴 ZATVORENÉ${dovod} – ${d.text || d.error || ""}`;
    if (!d.wiegand) return `🟢 OTVOR (relé)${dovod} – ${d.text || ""}`;
    try {
      const { bity, hodnota } = d.wiegand;
      return `🔵 WIEGAND ${bity} bitov${dovod}, číslo ${hodnota}, rámec ${wiegandRamec(bity, hodnota)} (rozhodne systém fitka) – ${d.text || ""}`;
    } catch (e) { return `🔴 ZATVORENÉ – ${e.message}` }
  }

  async function posli(kod) {
    const r = await fetch(SERVER + "/api/turniket/kod", { method: "POST", headers: H, body: JSON.stringify({ kod }), signal: AbortSignal.timeout(5000) });
    const d = await r.json();
    return r.ok ? d : { ...d, otvor: false }; // chyba servera = zatvorené
  }

  // jeden kód a koniec: na výstup ide JSON, popis pre človeka na chybový výstup
  async function jeden() {
    let d;
    try { d = await posli(jedenKod) } catch (e) { d = { otvor: false, text: "server nedostupný" } }
    console.log(JSON.stringify(d));
    console.error(popis(d));
    process.exitCode = d.otvor === true ? 0 : 1;
  }

  // 1) čakanie na príkaz „otvor“ (long polling – server odpovie hneď, ako niekto vstúpi cez appku)
  async function cakaj() {
    for (;;) {
      try {
        const r = await fetch(SERVER + "/api/turniket/cakaj", { headers: H, signal: AbortSignal.timeout(30000) }), d = await r.json();
        if (!r.ok) { console.log(cas(), "✕ server:", d.error); await cakajMs(5000); continue }
        if (d.otvor === true) console.log(cas(), popis(d));
      } catch (e) { console.log(cas(), "… server nedostupný, skúšam znova"); await cakajMs(3000) }
    }
  }

  if (prepinac) return jeden();

  // 2) „čítačka“: každý riadok z konzoly pošleme ako prečítaný QR
  process.stdin.setEncoding("utf8");
  let buf = "";
  process.stdin.on("data", async x => {
    buf += x; let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const kod = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!kod) continue;
      if (kod.length > 200) { console.log(cas(), "✕ príliš dlhý kód, zahodený"); continue }
      try { console.log(cas(), popis(await posli(kod))) }
      catch (e) { console.log(cas(), "✕ server nedostupný") }
    }
  });
  console.log(`Turniket (simulátor) pripojený k ${SERVER}. Vlož QR kód člena a stlač Enter…`);
  cakaj();
}

if (require.main === module) spusti();
