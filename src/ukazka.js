/* ============================================================
   UKÁŽKA – údaje cvičenca v M GYM Fitness Madaras (len ukazka.html)
   Načíta sa po start.js (údaje z telefónu sú už načítané) a pred main.js (prvé vykreslenie).
   • cvičenec Marek: platná permanentka M GYM, história tréningov, split, suplementy
   • každý deň znova zapísané jedlo (raňajky, desiata, obed) a voda – aby Strava nebola prázdna
   • Nastavenia → O ukážke: čo je vymyslené, zdroje fotiek a „Začať ukážku odznova“
   ============================================================ */
(function () {
  const plusDni = n => { const d = new Date(TD); d.setDate(d.getDate() + n); return isoOf(d) };
  DB.demo = true; // vymyslená história tréningov (séria dní, tonáž, frekvencia)
  Object.assign(DB.fit, { on: true, n: UK.fitko.n, prof: true, kod: UK.fitko.kod });
  // permanentka: pri prvom spustení (alebo keď medzitým skončila) mesačná – dospelý ešte na 17 dní
  if (!DB.ukPerm || DB.me.until < ISO) { DB.ukPerm = 1; Object.assign(DB.me, { name: "Marek", plan: "1-mesačná", until: plusDni(17) }) }
  Object.assign(DB.members[0], { 0: "Marek Novák", 1: DB.me.plan, 2: DB.me.until, 3: true });
  // ostatní členovia a tržby v dashboarde majiteľa: názvy permanentiek podľa cenníka M GYM
  // aj staršie názvy z predošlej verzie ukážky (uložené v telefóne)
  const NOVE = { "Mesačná Premium": "1-mesačná", "Mesačná Basic": "1-mesačná zľavnená", "Ročná": "Ročná", "10-vstupová": "10-vstupová", "Jednorazový vstup": "Jednorazový vstup",
    "Mesačná – dospelý": "1-mesačná", "Mesačná – študent": "1-mesačná zľavnená", "10-dňová – dospelý": "10-vstupová", "10-dňová – študent": "10-vstupová zľavnená" };
  if (NOVE[DB.me.plan]) DB.me.plan = NOVE[DB.me.plan];
  const CENA = Object.fromEntries(UK.cennik.map(c => [c[0], c[1]]));
  DB.members.forEach((m, i) => { if (i && NOVE[m[1]]) m[1] = NOVE[m[1]] });
  DB.tx.forEach(t => { if (NOVE[t[1]]) { t[1] = NOVE[t[1]]; t[2] = CENA[t[1]] } });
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
VIEWS.ukazka = () => ({ t: "O ukážke", h: `<div class="card"><b style="font-size:18px">${esc(UK.fitko.n)}</b>
   <div class="mu sm" style="margin-top:4px;line-height:1.5">${esc(UK.fitko.adresa)}<br>${UK.fitko.m2} m² · stroje ${esc(UK.fitko.stroje)}<br>${esc(UK.fitko.hod)}</div></div>
  <div class="card warn"><b>Toto je ukážka</b><p class="sm" style="margin:6px 0 0;line-height:1.5">Neoficiálna ukážka appky FORMA – ako by vyzerala v tomto fitku. Členovia, príspevky, správy, obsadenosť a história tréningov sú vymyslené. Nákup permanentky ani vstup cez turniket nič skutočne nezaplatí ani neotvorí. Údaje sú len v tomto prehliadači.</p></div>
  <div class="lab">Cenník v ukážke</div><div class="grp">${UK.cennik.map(c => `<div class="rw"><span>${esc(c[0])} <span class="mu sm">· ${c[2] == 1 ? "1 deň" : c[2] == 182 ? "platí 182 dní" : c[2] + " dní"}</span></span><b>${String(c[1]).replace(".", ",")} €</b></div>`).join("")}</div><p class="mu sm">Cenník podľa mgym.sk (platný od 1. 8. 2026). Zľavnené: študenti, ZŤP a ľudia nad 60 rokov.</p>
  <div class="lab">Fotky posilňovne${UK.mgym.length ? "" : " (Wikimedia Commons)"}</div><div class="grp">${UK.foto.map(f => `<button class="rw" data-a="ext" data-i="${esc(f.s)}"><span class="row" style="justify-content:flex-start;gap:10px"><img src="${f.u}" alt="" loading="lazy" style="width:44px;height:44px;border-radius:8px;object-fit:cover"><span class="sm">${esc(f.a)}<div class="mu">${esc(f.l)}</div></span></span><span class="mu">›</span></button>`).join("")}</div>
  <p class="mu sm">Profilovky sú vlastné kreslené obrázky (nie fotky skutočných ľudí). ${UK.mgym.length ? `Fotky z ${esc(UK.fitko.n)} sú použité so súhlasom fitka, ostatné z Wikimedia Commons.` : `Fotky nie sú z ${esc(UK.fitko.n)}.`}</p>
  <button class="btn g" style="width:100%;margin-top:8px" data-a="ukReset">Začať ukážku odznova</button>` });
ACT.ukReset = () => { if (!confirm("Vymazať zmeny v ukážke a začať odznova?")) return; localStorage.removeItem(FORMA_KLUC); localStorage.removeItem(UKS); location.reload() };
// karta navrchu Nastavení → O ukážke; prihlásenie (Účet) v ukážke nie je – riadok aj tlačidlo „Prihlásiť sa“ zmiznú
const ukProf = VIEWS.prof;
VIEWS.prof = (...a) => { const v = ukProf(...a); v.h = v.h.replace(/<button[^>]*data-v="account"[^>]*>[\s\S]*?<\/button>/g, ""); v.h = `<button class="card" data-a="go" data-v="ukazka" style="display:flex;width:100%;text-align:left;align-items:center;gap:12px;border:1px solid var(--ac)"><span style="font-size:26px">👀</span><span style="flex:1"><b>Ukážka – ${esc(UK.fitko.n)}</b><div class="mu sm">Čo je vymyslené, cenník a zdroje fotiek</div></span><span class="mu">›</span></button>` + v.h; return v };
