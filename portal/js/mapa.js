/* ============================================================
   VÝBER FITKA Z MAPY (registrácia, krok 1)
   Skutočné fitká v Spišskej Novej Vsi a Poprade (src/fitka.js, server /api/portal/fitka-mapa).
   Majiteľ klikne na svoje fitko → portál prevezme názov, adresu, otváracie hodiny, cenník,
   vybavenie a konkurenciu v meste. Fitko, ktoré už má účet, sa vybrať nedá.
   Mapa: knižnica Leaflet (portal/vendor/leaflet, licencia BSD) + podklady © OpenStreetMap –
   načíta sa až so súhlasom (cookie lišta); zoznam funguje aj bez mapy.
   ============================================================ */
const MP = { data: null, mesto: "SNV", q: "", mapa: null, body: {} };
const MPM = { SNV: "Spišská Nová Ves", Poprad: "Poprad", "": "Všetky" };
const dnesHod = f => { const h = f.hod?.[(new Date().getDay() + 6) % 7]; return h === null || h === undefined ? "hodiny neuvedené" : h === "" ? "dnes zatvorené" : "dnes " + h };
const vybrane = () => new Set(W.fitka.map(x => x.fitId).filter(Boolean));
async function mapaData() { if (!MP.data) { try { MP.data = await api("/api/portal/fitka-mapa") } catch (e) { MP.data = { fitka: [], chyba: e.message } } } return MP.data }

// HTML kroku 1: zoznam + mapa + vybrané fitká s návštevnosťou (podľa nej je cena)
function mapaHTML() {
  return `<h2>Vaše fitko</h2><p class="mu sm">Nájdite svoje fitko na mape alebo v zozname – portál si z neho prevezme adresu, otváracie hodiny, cenník a vybavenie. Máte viac fitiek? Vyberte všetky.</p>
   <div class="mp"><div class="mpl"><div class="seg2" role="tablist">${Object.entries(MPM).map(([k, n]) => `<button class="${MP.mesto === k ? "on" : ""}" data-a="mpMesto" data-v="${k}">${n}</button>`).join("")}</div>
     <div class="srch">${IKO.hladaj}<input id="mpQ" placeholder="Hľadať názov alebo ulicu…" value="${esc(MP.q)}" aria-label="Hľadať fitko"></div><div id="mpL" class="mpz"></div></div>
    <div class="mpm"><div id="mapa" class="mapa"></div></div></div>
   <div id="mpV"></div>`;
}
function mpZoznam() {
  const D = MP.data; if (!D) return '<p class="mu sm">Načítavam fitká…</p>';
  if (D.chyba) return `<p class="bad sm">Zoznam fitiek sa nepodarilo načítať (${esc(D.chyba)}). Zadajte fitko ručne nižšie.</p>`;
  const q = bezD(MP.q), V = vybrane(), L = D.fitka.filter(f => (!MP.mesto || f.m === MP.mesto) && (!q || bezD(f.n + " " + f.a).includes(q)));
  return L.map(f => `<div class="mpi ${V.has(f.id) ? "on" : ""} ${f.obsadene ? "obs" : ""}" data-id="${f.id}"><div><b>${esc(f.n)}</b><small class="mu">${esc(f.typ || "")}</small><small>📍 ${esc(f.a)}${f.presnost === "mesto" || f.presnost === "ulica" ? " · poloha približná" : ""}</small><small class="mu">🕒 ${dnesHod(f)}${f.mes ? ` · mesačná ${f.mes} €` : ""}</small></div>
    ${f.obsadene ? '<span class="pill mu">Už v NEXUS</span>' : V.has(f.id) ? `<button class="btn sm2" data-a="mpVyber" data-id="${f.id}">✓ Vybrané</button>` : `<button class="btn g sm2" data-a="mpVyber" data-id="${f.id}">Toto je moje fitko</button>`}</div>`).join("")
    + `<p class="mu sm" style="margin:10px 4px">${L.length} ${tvar(L.length, "fitko", "fitká", "fitiek")} · údaje overené ${esc(D.overene || "")}. ${esc(D.zdroj || "")}</p>`;
}
function mpVybrane() {
  const neurcene = W.fitka.filter(x => !x.fitId && !x.rucne).length;
  return `<h3 style="margin:18px 0 10px">Vybrané fitká</h3>${W.fitka.filter(x => x.fitId || x.rucne).map(x => { const i = W.fitka.indexOf(x); return `<div class="kf"><div class="kfh">${x.fitId ? `<b>${esc(x.nazov)}</b><span class="mu sm">${esc(x.adresa || "")}</span>` : `<input data-kf="nazov" data-i="${i}" placeholder="Názov fitka *" value="${esc(x.nazov)}" aria-label="Názov fitka"><input data-kf="mesto" data-i="${i}" placeholder="Mesto" value="${esc(x.mesto)}" aria-label="Mesto">`}<button class="xb" data-a="kfDel" data-i="${i}" aria-label="Odobrať fitko">✕</button></div>
     <div class="fg"><div class="fp pol"><label>Návštevnosť (ľudí za deň) – podľa nej je cena${x.navOdhad ? " · <span class='warn'>odhad, upravte</span>" : ""}</label><input type="number" min="1" max="20000" value="${x.nav}" data-kf="nav" data-i="${i}" aria-label="Návštevnosť – koľko ľudí priemerne denne príde"></div>
      <div class="fp pol"><label>Kapacita (ľudí naraz)</label><input type="number" min="5" max="2000" value="${x.kapacita}" data-kf="kapacita" data-i="${i}" aria-label="Kapacita"></div></div>
     <div class="kfp"><span class="pill in">${CF.balik(x.nav).n}</span><span>${eur(CF.cenaFitka(x.nav))} bez DPH / mes.</span><span class="mu">${centy(CF.naNavstevu(CF.cenaFitka(x.nav), x.nav))} za 1 návštevu</span></div></div>` }).join("") || '<p class="mu sm">Zatiaľ ste nevybrali žiadne fitko.</p>'}
   ${W.fitka.some(x => x.fitId || x.rucne) ? '<p class="mu sm">Návštevnosť = koľko ľudí k vám priemerne za deň príde. Stačí odhad – keď začnete používať turniket NEXUS, ďalšie platby sa vypočítajú zo skutočného priemeru za posledných 28 dní.</p>' : ""}
   <button class="btn g" data-a="mpRucne">${IKO.plus}Moje fitko nie je v zozname</button>${neurcene ? "" : ""}`;
}
// prekreslí zoznam, vybrané a farby bodov – mapa ostane (netreba ju znova načítať)
function mpKresli() {
  const l = $("#mpL"), v = $("#mpV"); if (l) l.innerHTML = mpZoznam(); if (v) v.innerHTML = mpVybrane();
  const V = vybrane(); for (const [id, m] of Object.entries(MP.body)) { const f = MP.data.fitka.find(x => x.id === id); m.setStyle(stylBodu(f, V.has(id))) }
  regSuhrn();
}
const stylBodu = (f, on) => ({ radius: on ? 10 : 8, weight: 2, color: "#fff", fillOpacity: .95, fillColor: f.obsadene ? "#8e8e93" : on ? "#f59e0b" : "#0799a5" });
function mpMapa() {
  const el = $("#mapa"); if (!el) return;
  if (!suhlas("mapy") || !window.L) {
    el.innerHTML = `<div class="mapaN"><b>🗺️ Mapa fitiek</b><p class="mu sm">Mapa sa načíta z OpenStreetMap – poskytovateľ uvidí vašu IP adresu. Zoznam fitiek funguje aj bez mapy.</p><button class="btn" data-a="povolit" data-v="mapy">Zobraziť mapu</button></div>`; return;
  }
  if (MP.mapa) { MP.mapa.remove(); MP.mapa = null } MP.body = {};
  el.innerHTML = "";                                                     // výzva na súhlas nesmie ostať pod mapou
  const m = L.map(el, { scrollWheelZoom: false }); MP.mapa = m;
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">prispievatelia OpenStreetMap</a>' }).addTo(m);
  const V = vybrane(), pouz = {};
  for (const f of MP.data?.fitka || []) {
    const k = f.lat.toFixed(4) + "," + f.lon.toFixed(4), n = pouz[k] = (pouz[k] || 0) + 1, d = (n - 1) * 0.00025; // rovnaká adresa → body vedľa seba
    const b = L.circleMarker([f.lat + d, f.lon + d], stylBodu(f, V.has(f.id))).addTo(m);
    b.bindPopup(`<b>${esc(f.n)}</b><br><span style="font-size:12px">${esc(f.a)}</span><br>${f.obsadene ? "<i>Už v NEXUS</i>" : `<button class="btn sm2" style="margin-top:6px" data-a="mpVyber" data-id="${f.id}">${V.has(f.id) ? "✓ Vybrané" : "Toto je moje fitko"}</button>`}`);
    b.on("click", () => { const r = $(`.mpi[data-id="${f.id}"]`); r?.scrollIntoView({ block: "nearest", behavior: "smooth" }); r?.classList.add("bl"); setTimeout(() => r?.classList.remove("bl"), 1200) });
    MP.body[f.id] = b;
  }
  mpPriblizit();
}
function mpPriblizit() { // mapa ukáže fitká vybraného mesta
  if (!MP.mapa || !MP.data) return; const L2 = MP.data.fitka.filter(f => !MP.mesto || f.m === MP.mesto);
  if (L2.length) MP.mapa.fitBounds(L2.map(f => [f.lat, f.lon]), { padding: [30, 30], maxZoom: 15 });
}
async function mapaPo() {
  await mapaData(); mpKresli(); mpMapa();
  const q = $("#mpQ"); if (q) q.oninput = () => { MP.q = q.value; $("#mpL").innerHTML = mpZoznam() };
}
document.addEventListener("nexus-suhlas", () => { if (rezimWebu() === "registracia" && W.krok === 1) mpMapa() });
AKC.mpMesto = el => { MP.mesto = el.dataset.v; $$(".mp .seg2 button").forEach(b => b.classList.toggle("on", b.dataset.v === MP.mesto)); $("#mpL").innerHTML = mpZoznam(); mpPriblizit() };
AKC.mpVyber = el => {
  const f = MP.data.fitka.find(x => x.id === el.dataset.id); if (!f || f.obsadene) return;
  const i = W.fitka.findIndex(x => x.fitId === f.id);
  if (i >= 0) W.fitka.splice(i, 1);                                     // druhé kliknutie = odobrať
  else {
    const prazdne = W.fitka.findIndex(x => !x.fitId && !x.rucne);        // návštevnosť z kalkulačky sa použije
    // plochu z webu fitka si nechá cenový poradca (cena permanentiek), predplatné NEXUS je podľa návštevnosti
    const nav = prazdne >= 0 ? W.fitka[prazdne].nav : 150, x = { fitId: f.id, nazov: f.n, mesto: f.mesto, adresa: f.a, nav, navOdhad: prazdne < 0, m2: f.m2 || undefined, kapacita: f.m2 ? Math.max(20, Math.round(f.m2 / 10)) : 80 };
    if (prazdne >= 0) W.fitka[prazdne] = x; else W.fitka.push(x);
  }
  MP.mapa?.closePopup(); mpKresli();
};
AKC.mpRucne = () => { W.fitka = W.fitka.filter(x => x.fitId || x.rucne); W.fitka.push({ nazov: "", mesto: "", nav: 100, kapacita: 80, rucne: true }); mpKresli(); $$('[data-kf="nazov"]').at(-1)?.focus() };
