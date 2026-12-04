/* ============================================================
   SIMULÁTOR TURNIKETU – vyskúšanie vstupu bez hardvéru
   Robí presne to isté ako ovládač ESP32 (hardware/turniket-esp32):
   • stále sa pýta servera, či má otvoriť (GET /api/turniket/cakaj) → vypíše „OTVOR“
   • text napísaný/vložený do konzoly = QR kód z čítačky (POST /api/turniket/kod)
   Spustenie:  node scripts/turniket-sim.js http://localhost:3000 <id.kľúč z portálu>
   (portál → Turnikety a vstup → Ovládač)
   ============================================================ */
const [SERVER = "http://localhost:3000", KLUC = ""] = process.argv.slice(2);
if (!KLUC) { console.log("Použitie: node scripts/turniket-sim.js <server> <kľúč z portálu>"); process.exit(1) }
const H = { Authorization: "Bearer " + KLUC, "Content-Type": "application/json" };
const cas = () => new Date().toLocaleTimeString("sk-SK");

// 1) čakanie na príkaz „otvor“ (long polling – server odpovie hneď, ako niekto vstúpi cez appku)
async function cakaj() {
  for (;;) {
    try {
      const r = await fetch(SERVER + "/api/turniket/cakaj", { headers: H }), d = await r.json();
      if (!r.ok) { console.log(cas(), "✕ server:", d.error); await new Promise(o => setTimeout(o, 5000)); continue }
      if (d.otvor) console.log(cas(), "🟢 OTVOR –", d.text);
    } catch (e) { console.log(cas(), "… server nedostupný, skúšam znova"); await new Promise(o => setTimeout(o, 3000)) }
  }
}
// 2) „čítačka“: každý riadok z konzoly pošleme ako prečítaný QR
process.stdin.setEncoding("utf8");
let buf = "";
process.stdin.on("data", async x => {
  buf += x; let i;
  while ((i = buf.indexOf("\n")) >= 0) {
    const kod = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!kod) continue;
    try {
      const d = await (await fetch(SERVER + "/api/turniket/kod", { method: "POST", headers: H, body: JSON.stringify({ kod }) })).json();
      console.log(cas(), d.otvor ? "🟢 OTVOR –" : "🔴 ZATVORENÉ –", d.text || d.error);
    } catch (e) { console.log(cas(), "✕ server nedostupný") }
  }
});
console.log(`Turniket (simulátor) pripojený k ${SERVER}. Vlož QR kód člena a stlač Enter…`);
cakaj();
