/* ============================================================
   TRVALÉ ÚLOŽISKO SERVERA – tabuľka server_data v Supabase
   Bezplatný Render nemá trvalý disk: po reštarte (aj po uspaní pri nečinnosti) by sa
   server/data/*.json zmazali a s nimi profily, príspevky a správy Gym sociálu.
   Preto server údaje zrkadlí do Supabase (riadok = kľúč + JSON hodnota).
   Zapína sa premennou SUPABASE_SERVICE_KEY (tajný kľúč – len na serveri, nikdy v appke).
   Bez nej server funguje ako doteraz len so súbormi (lokálny vývoj).
   Tabuľku vytvorí supabase/nastavenie.sql (RLS bez pravidiel = appka s verejným kľúčom ju nevidí).
   ============================================================ */
const URL_ = process.env.SUPABASE_URL || "https://wxxxmolwrtgfmxpxhdxg.supabase.co";
const KEY = process.env.SUPABASE_SERVICE_KEY || "";
const zap = !!KEY;

async function req(cesta, opt = {}) {
  const h = { apikey: KEY, "Content-Type": "application/json", ...opt.headers };
  if (KEY.startsWith("eyJ")) h.Authorization = "Bearer " + KEY;   // starý service_role kľúč je JWT; nový sb_secret_ ide len v apikey
  const r = await fetch(URL_ + "/rest/v1/" + cesta, { ...opt, headers: h });
  if (!r.ok) throw new Error("Supabase " + r.status + " " + (await r.text()).slice(0, 200));
  return r.status == 204 || r.status == 201 ? null : r.json();
}
// všetky riadky, ktorých kľúč začína predponou (napr. "social:")
const citaj = pref => req(`server_data?select=k,v&k=like.${encodeURIComponent(pref)}*`);
// uloženie (insert alebo prepísanie) jedného alebo viacerých riadkov [kľúč, hodnota]
const zapis = rows => rows.length ? req("server_data", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
  body: JSON.stringify(rows.map(([k, v]) => ({ k, v, upd: new Date().toISOString() }))) }) : null;
const zmaz = keys => keys.length ? req(`server_data?k=in.(${keys.map(k => '"' + k + '"').join(",")})`, { method: "DELETE" }) : null;

module.exports = { zap, citaj, zapis, zmaz };
