/* ============================================================
   UKÁŽKA – údaje cvičenca vo fitku (len stránky ukazka*.html; fitko = UK z src/ukazka-api.js)
   Načíta sa po start.js (údaje z telefónu sú už načítané) a pred main.js (prvé vykreslenie).
   • cvičenec Marek: platná permanentka fitka, história tréningov, split, suplementy
   • každý deň znova zapísané jedlo (raňajky, desiata, obed) a voda – aby Strava nebola prázdna
   • Nastavenia → O ukážke: čo je vymyslené, zdroje fotiek a „Začať ukážku odznova“
   ============================================================ */
(function () {
  const plusDni = n => { const d = new Date(TD); d.setDate(d.getDate() + n); return isoOf(d) };
  DB.demo = true; // vymyslená história tréningov (séria dní, tonáž, frekvencia)
  Object.assign(DB.fit, { on: true, n: UK.fitko.n, prof: true, kod: UK.fitko.kod });
  const PL = UK.plany, CENA = Object.fromEntries(UK.cennik.map(c => [c[0], c[1]]));
  // permanentka: pri prvom spustení (alebo keď medzitým skončila / nie je v cenníku fitka) mesačná – ešte na 17 dní
  if (!DB.ukPerm || DB.me.until < ISO || !(DB.me.plan in CENA) && !NOVE()[DB.me.plan]) { DB.ukPerm = 1; Object.assign(DB.me, { name: "Marek", plan: PL.m, until: plusDni(17) }) }
  // ostatní členovia a tržby v ukážkových dátach: názvy permanentiek podľa cenníka fitka (aj staršie názvy z predošlej verzie ukážky)
  function NOVE() { return { "Mesačná Premium": PL.m, "Mesačná Basic": PL.mz, "Ročná": PL.r, "10-vstupová": PL.d10, "Jednorazový vstup": PL.j,
    "Mesačná – dospelý": PL.m, "Mesačná – študent": PL.mz, "10-dňová – dospelý": PL.d10, "10-dňová – študent": PL.d10z } }
  const N = NOVE();
  if (N[DB.me.plan]) DB.me.plan = N[DB.me.plan];
  Object.assign(DB.members[0], { 0: "Marek Novák", 1: DB.me.plan, 2: DB.me.until, 3: true });
  DB.members.forEach((m, i) => { if (i && N[m[1]]) m[1] = N[m[1]] });
  DB.tx.forEach(t => { if (N[t[1]]) { t[1] = N[t[1]]; t[2] = CENA[t[1]] } });
  PRICES.length = 0; PRICES.push(...UK.cennik.map(c => c.slice())); // cenník aj bez čakania na „sieť“

  // jedlo dnes: ak je deň ešte prázdny, zapíšeme bežné jedlá (hodnoty z databázy POTR)
  const najdi = (...n) => { for (const x of n) { const f = POTR.find(p => p.n == x) || POTR.find(p => nrm(p.n).startsWith(nrm(x))); if (f) return f } };
  if (Object.values(DB.fm).flat().every(x => typeof x == "number")) { // prázdny deň alebo len pôvodné ukážkové čísla
    for (const m in DB.fm) DB.fm[m] = [];
    const z = (jedlo, f, g) => f && DB.fm[jedlo].push(entry(f, g));
    z("Raňajky", najdi("Ovsené vločky"), 80); z("Raňajky", najdi("Banán"), 120); z("Raňajky", najdi("Mlieko polotučné", "Mlieko"), 250);
    z("Desiata", najdi("Grécky jogurt", "Jogurt biely"), 150); z("Desiata", najdi("Jablko"), 160);
    z("Obed", najdi("Kuracie prsia pečené", "Kuracie prsia"), 160); z("Obed", najdi("Ryža varená"), 200); z("Obed", najdi("Brokolica"), 120);
    DB.water = Math.max(DB.water, 1250);
  }
})();

/* ---------- Nastavenia → O ukážke ---------- */
const ukPlatnost = d => d == 1 ? "1 deň" : d == 30 ? "30 dní" : d == 365 ? "platí 12 mesiacov" : `platí ${d} dní`;
VIEWS.ukazka = () => ({ t: "O ukážke", h: `<div class="card"><b style="font-size:18px">${esc(UK.fitko.n)}</b>
   <div class="mu sm" style="margin-top:4px;line-height:1.5">${esc(UK.fitko.adresa)}<br>${[UK.fitko.m2 ? `viac než ${UK.fitko.m2} m²` : "", UK.fitko.stroje ? "stroje " + esc(UK.fitko.stroje) : "", UK.fitko.zony ? esc(UK.fitko.zony) : ""].filter(Boolean).join(" · ")}${UK.fitko.m2 || UK.fitko.stroje || UK.fitko.zony ? "<br>" : ""}${esc(UK.fitko.hod)}</div></div>
  <div class="card warn"><b>Toto je ukážka</b><p class="sm" style="margin:6px 0 0;line-height:1.5">Neoficiálna ukážka appky NEXUS – ako by vyzerala v tomto fitku. Členovia, príspevky, správy, obsadenosť, služby a história tréningov sú vymyslené. Nákup permanentky ani vstup cez turniket nič skutočne nezaplatí ani neotvorí. Údaje sú len v tomto prehliadači.</p></div>
  <div class="lab">Cenník v ukážke</div><div class="grp">${UK.cennik.map(c => `<div class="rw"><span>${esc(c[0])} <span class="mu sm">· ${ukPlatnost(c[2])}</span></span><b style="white-space:nowrap">${String(c[1]).replace(".", ",")} €</b></div>`).join("")}</div><p class="mu sm">${esc(UK.cennikPozn)}</p>
  ${UK.zdroje()}
  <button class="btn g" style="width:100%;margin-top:8px" data-a="ukReset">Začať ukážku odznova</button>` });
ACT.ukReset = () => { if (!confirm("Vymazať zmeny v ukážke a začať odznova?")) return; saveStop=true;localStorage.removeItem(NEXUS_KLUC); localStorage.removeItem(UKS); localStorage.removeItem(UKSL); location.reload() };
// karta navrchu Nastavení → O ukážke; prihlásenie (Účet) v ukážke nie je – riadok aj tlačidlo „Prihlásiť sa“ zmiznú
const ukProf = VIEWS.prof;
VIEWS.prof = (...a) => { const v = ukProf(...a); v.h = v.h.replace(/<button[^>]*data-v="account"[^>]*>[\s\S]*?<\/button>/g, ""); v.h = `<button class="card" data-a="go" data-v="ukazka" style="display:flex;width:100%;text-align:left;align-items:center;gap:12px;border:1px solid var(--ac)"><span style="font-size:26px">👀</span><span style="flex:1"><b>Ukážka – ${esc(UK.fitko.n)}</b><div class="mu sm">Čo je vymyslené, cenník a zdroje fotiek</div></span><span class="mu">›</span></button>` + v.h; return v };
