/* ============================================================
   ŠTART PORTÁLU: kostra (menu, prepínač pobočiek, AI asistent), smerovanie (#/sekcia),
   živé udalosti zo servera (SSE) a téma. Neprihlásený vidí webstránku NEXUS (web.js).
   Načítava sa ako posledný skript.
   ============================================================ */
const NAV = [["Prevádzka", ["prehlad", "recepcia", "turnikety", "oznamy", "hudba", "rozvrh", "rezervacie", "stroje", "shop"]], ["Ľudia", ["clenovia", "zamestnanci", "vyplaty"]], ["Peniaze", ["cennik", "financie", "rozpocet"]], ["Rast", ["analytika", "marketing"]], ["Systém", ["import", "predplatne", "nastavenia"]]];
const NAZVY = { prehlad: "Prehľad", recepcia: "Recepcia · turniket", turnikety: "Turnikety a vstup", oznamy: "Oznamy pre členov", hudba: "Hudba vo fitku", pravne: "Právne dokumenty", rozvrh: "Rozvrh lekcií", rezervacie: "Rezervácie a služby", stroje: "Stroje a vybavenie", shop: "Bar a shop", clenovia: "Členovia", zamestnanci: "Zamestnanci a smeny", vyplaty: "Výplaty", cennik: "Permanentky a cenník", financie: "Financie", rozpocet: "Rozpočet", analytika: "Analytika", marketing: "Marketing", import: "Import dát", predplatne: "Predplatné NEXUS", nastavenia: "Nastavenia" };

/* ---------- téma (tmavá / svetlá) – pamätá si ju prehliadač ---------- */
const tema = () => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
try { const t = localStorage.getItem("nexus.portal.tema"); if (t) document.documentElement.dataset.theme = t } catch (e) {}
AKC.tema = () => { const t = tema() === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = t; try { localStorage.setItem("nexus.portal.tema", t) } catch (e) {} if (P.g) { kostraHorna(); kresliGrafy() } };
AKC.odhlasit = async () => { await api("/api/portal/odhlasenie", {}).catch(() => {}); location.hash = "#/"; location.reload() };

/* ============================================================
   KOSTRA: bočné menu (+ prepínač fitiek), horná lišta (obsadenosť, hľadanie, téma), AI asistent
   ============================================================ */
function kostra() {
  document.body.className = "";
  const F = P.g.fitka || [];
  $("#app").innerHTML = `<div class="shell"><aside class="side" id="side"><div class="logo">NEXUS<i>.</i> <span>Portál</span></div>
    ${F.length > 1 ? `<label class="gsel"><span class="mu sm">Fitko</span><select id="gymSel" aria-label="Prepnúť fitko">${F.map(f => `<option value="${f.id}" ${f.id === P.g.id ? "selected" : ""}>${esc(f.nazov)}</option>`).join("")}</select></label>` : `<div class="gym">${esc(P.g.nazov)}</div>`}
    <nav aria-label="Sekcie portálu">${NAV.map(([sk, L]) => { const X = L.filter(smie); return X.length ? `<div class="ns">${sk}</div>` + X.map(v => `<a href="#/${v}" class="na" data-v="${v}">${IKO[v]}<span>${NAZVY[v]}</span></a>`).join("") : "" }).join("")}</nav>
    <div class="me">${av(P.ja.meno, 34)}<div><b>${esc(P.ja.meno)}</b><small class="mu">${esc(P.ja.rolaN)}</small></div><button class="ib" data-a="odhlasit" title="Odhlásiť sa" aria-label="Odhlásiť sa">${IKO.von}</button></div></aside>
   <div class="zav" data-a="menu"></div>
   <div class="main"><header class="top" id="top"></header><main id="obsah" tabindex="-1"></main></div></div>
   <button class="aibtn" data-a="aiOtvor" aria-label="Otvoriť AI asistenta">${IKO.ai}<span>AI asistent</span></button><aside class="aip" id="aip" aria-label="AI asistent" hidden></aside>`;
  const s = $("#gymSel"); if (s) s.onchange = () => prepniFitko(s.value);
  kostraHorna();
}
// prepnutie na inú pobočku: server si zapamätá vybrané fitko, načítame jeho dáta a znova sa pripojíme naživo
async function prepniFitko(id) {
  try { await api("/api/portal/akcia", { a: "fitko.prepnut", d: { id } }); P.f = {}; P.feed = []; await nacitaj(); kostra(); location.hash = "#/prehlad"; render(); zivo(); toast("Prepnuté na " + P.g.nazov, "ok") }
  catch (e) { toast(e.message, "bad") }
}
function kostraHorna() {
  const a = P.g.agg, op = a.obsadenost / P.g.kapacita * 100, [stc] = obsStav(op);
  $("#top").innerHTML = `<button class="ib mob" data-a="menu" aria-label="Menu">${IKO.menu}</button>
   ${smie("clenovia") ? `<div class="gs">${IKO.hladaj}<input id="gs" placeholder="Hľadať člena…" autocomplete="off" aria-label="Hľadať člena"><div id="gsL" class="sug"></div></div>` : '<span style="flex:1"></span>'}
   <button class="live ${P.zivo ? "on" : ""}" data-go="recepcia" title="${P.zivo ? "Spojenie naživo – údaje sa obnovujú samy" : "Pripájam…"}"><span class="dot ${P.zivo ? "on" : ""}"></span><b>${a.obsadenost}</b> / ${P.g.kapacita} vo fitku<span class="lb ${stc}"><i style="width:${Math.min(100, op)}%"></i></span></button>
   <button class="ib" data-a="tema" aria-label="Prepnúť tému" title="Svetlá / tmavá téma">${tema() === "dark" ? IKO.slnko : IKO.luna}</button>`;
  const i = $("#gs"); if (!i) return;
  i.oninput = () => { const q = bezD(i.value.trim()); $("#gsL").innerHTML = q.length < 2 ? "" : P.g.clenovia.filter(c => bezD(c.meno + " " + c.kod + " " + c.email).includes(q)).slice(0, 7).map(c => `<button data-go="clenovia/${c.id}">${av(c.meno, 26)}<span>${esc(c.meno)}<small class="mu">${esc(c.kod)} · ${esc(c.planN || "–")}</small></span>${pill(c._s)}</button>`).join("") || '<div class="mu sm" style="padding:10px">Nikto nenájdený</div>' };
  i.onkeydown = e => { if (e.key === "Escape") { i.value = ""; i.oninput() } if (e.key === "Enter") $("#gsL button")?.click() };
}
AKC.menu = () => $(".shell").classList.toggle("menu");

/* ---------- smerovanie: #/sekcia/parameter ---------- */
function trasa() { const [, v = "", prm = ""] = location.hash.split("/"); return [v, decodeURIComponent(prm)] }
function render() {
  if (!P.g) return;
  let [v, prm] = trasa();
  if (!VIEWS[v] || (!smie(v) && v !== "pravne")) { v = P.ja.prava[0]; prm = "" }
  GRAFY = []; P.cakat = false;
  const kluc = v + "/" + prm, sc = P._v === kluc ? scrollY : 0; P._v = kluc;
  let html; try { html = VIEWS[v].h(prm) } catch (e) { console.error(e); html = karta("Chyba pri zobrazení", `<p class="bad">${esc(e.message)}</p>`) }
  $("#obsah").innerHTML = html;
  $$(".na").forEach(a => { a.classList.toggle("on", a.dataset.v === v); a.toggleAttribute("aria-current", a.dataset.v === v) });
  document.title = `${NAZVY[v]} · ${P.g.nazov} · NEXUS Portál`;
  kostraHorna(); kresliGrafy(); VIEWS[v].po?.(prm);
  scrollTo(0, sc);
}
// neprihlásený → webstránka NEXUS (úvod, prihlásenie, registrácia); prihlásený → sekcie portálu
addEventListener("hashchange", () => { if (!P.g) return obrazovkaPrihlasenia(); $(".shell")?.classList.remove("menu"); P.rec = null; render() });

/* ---------- jedno spracovanie klikov pre celý portál ---------- */
document.addEventListener("click", e => {
  const go = e.target.closest("[data-go]"), ch = e.target.closest("[data-chip]"), a = e.target.closest("[data-a]");
  if (a && AKC[a.dataset.a]) { e.preventDefault(); return AKC[a.dataset.a](a, e) }
  if (ch) { P.f[ch.dataset.chip] = ch.dataset.v; P.f.climit = 50; P.f.tlimit = 40; return render() }
  if (go) { e.preventDefault(); const [cesta, f] = go.dataset.go.split("?"); if (f != null) { P.f.cstav = f; P.f.cq = "" } const ciel = "#/" + cesta; if (location.hash === ciel) render(); else location.hash = ciel; if (!e.target.closest("#gsL")) return; $("#gs").value = ""; $("#gsL").innerHTML = "" }
});
document.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches?.("[data-go][role=link], tr.klik")) e.target.click() });

/* ---------- živé udalosti zo servera: nákup v appke, vstup, zmena od kolegu ---------- */
const ZIVE = ["prehlad", "recepcia"]; // sekcie, ktoré sa prekreslia aj pri obyčajnom pípnutí turniketu
let ES;
function zivo() {
  ES?.close(); ES = new EventSource("/api/portal/stream");
  ES.onopen = () => { P.zivo = true; kostraHorna() };
  ES.onerror = () => { P.zivo = false; kostraHorna() };
  ES.onmessage = async e => {
    const ev = JSON.parse(e.data); if (ev.typ === "zmena" && ev.tab === TAB) return; // vlastnú zmenu už máme
    P.feed.unshift({ ...ev, t: Date.now() }); P.feed.length = Math.min(P.feed.length, 30);
    const v = trasa()[0] || "prehlad";
    if (!ev.tichy && !$(".tabqr")) toast(ev.typ === "nakup" ? "💳 " + ev.text : ev.typ === "odmietnute" ? "⛔ " + ev.text : ev.text, ev.typ === "odmietnute" ? "bad" : ev.typ === "nakup" || ev.typ === "rezervacia" ? "live" : ""); // na tablete pri pulte mená neukazujeme
    try { await nacitaj(ev.typ === "vstup" && v !== "turnikety" ? "zivo" : "") } catch (err) { return } // história vstupov potrebuje všetky dáta
    if (ev.typ === "vstup" && v !== "turnikety" && !ZIVE.includes(v)) return kostraHorna();
    jemne();
  };
}
// prekreslí, len ak používateľ práve nepíše do poľa a nemá otvorený dialóg
function jemne() {
  const a = document.activeElement;
  if ($(".tabqr")) return; // tablet pri pulte sa neprekresľuje (vidia ho členovia)
  if ($("#dlg").open || $("#dlg2").open || (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.value)) { kostraHorna(); P.cakat = true; return }
  render();
}
// každú minútu obnoví živé čísla (automatické odhlásenie, hodinové grafy, stav turniketov)
setInterval(() => { if (!P.g || document.hidden) return; const v = trasa()[0] || "prehlad"; nacitaj(v === "turnikety" ? "" : "zivo").then(() => v === "turnikety" || ZIVE.includes(v) ? jemne() : kostraHorna()).catch(() => {}) }, 60000);

/* ---------- štart ---------- */
async function start() {
  try { P.ja = await api("/api/portal/ja") } catch (e) { return obrazovkaPrihlasenia() }
  try { await nacitaj() } catch (e) { return obrazovkaPrihlasenia() }
  if (!trasa()[0] || ["registracia", "prihlasenie"].includes(trasa()[0])) history.replaceState(null, "", "#/prehlad");
  kostra(); render(); zivo();
  if (P.uvitanie) uvitanie();
}
// po registrácii: potvrdenie platby a čo urobiť ako prvé
function uvitanie() {
  const f = P.uvitanie; P.uvitanie = null; const d = $("#dlg");
  d.innerHTML = `<div class="dlgf uvit"><div class="uvi">🎉</div><h2>Vitajte v NEXUS!</h2><p class="mu">Platba ${eur2(f.suma)} prebehla (${esc(f.platba)}) – faktúra ${esc(f.cislo)} je v Predplatnom.</p>
   <div class="uvk"><button class="card" data-a="uvit" data-v="import"><b>📥 Nahrať starú databázu</b><span class="mu sm">Excel/CSV z doterajšieho systému</span></button><button class="card" data-a="uvit" data-v="oznamy"><b>📣 Napísať prvý oznam</b><span class="mu sm">Členovia ho uvidia v appke</span></button><button class="card" data-a="uvit" data-v="prehlad"><b>👀 Pozrieť portál</b><span class="mu sm">Začnem neskôr</span></button></div></div>`;
  d.showModal();
}
AKC.uvit = el => { $("#dlg").close(); location.hash = "#/" + el.dataset.v };
start();
