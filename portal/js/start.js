/* ============================================================
   ŠTART PORTÁLU: prihlásenie a registrácia, kostra (menu), smerovanie (#/sekcia),
   živé udalosti zo servera (SSE) a téma. Načítava sa ako posledný skript.
   ============================================================ */
const NAV = [["Prevádzka", ["prehlad", "recepcia", "rozvrh", "stroje", "shop"]], ["Ľudia", ["clenovia", "zamestnanci", "vyplaty"]], ["Peniaze", ["cennik", "financie", "rozpocet"]], ["Rast", ["analytika", "marketing"]], ["Systém", ["nastavenia"]]];
const NAZVY = { prehlad: "Prehľad", recepcia: "Recepcia · turniket", rozvrh: "Rozvrh lekcií", stroje: "Stroje a vybavenie", shop: "Bar a shop", clenovia: "Členovia", zamestnanci: "Zamestnanci a smeny", vyplaty: "Výplaty", cennik: "Permanentky a cenník", financie: "Financie", rozpocet: "Rozpočet", analytika: "Analytika", marketing: "Marketing", nastavenia: "Nastavenia" };

/* ---------- téma (tmavá / svetlá) – pamätá si ju prehliadač ---------- */
const tema = () => document.documentElement.dataset.theme || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
try { const t = localStorage.getItem("forma.portal.tema"); if (t) document.documentElement.dataset.theme = t } catch (e) {}
AKC.tema = () => { const t = tema() === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = t; try { localStorage.setItem("forma.portal.tema", t) } catch (e) {} kostraHorna(); kresliGrafy() };

/* ============================================================
   PRIHLÁSENIE A REGISTRÁCIA
   ============================================================ */
function obrazovkaPrihlasenia(rezim = "prihlasenie") {
  document.body.className = "auth";
  const reg = rezim === "registracia";
  const pole = (id, l, typ = "text", o = "") => `<div class="fp"><label for="${id}">${l}</label><input id="${id}" name="${id}" type="${typ}" ${o}></div>`;
  $("#app").innerHTML = `<div class="authw">
   <aside class="authL"><div class="logo">FORMA<i>.</i> <span>Portál</span></div>
    <h1>Celé fitko<br>v jednom portáli.</h1>
    <p class="mu">Členovia, permanentky, turniket naživo, stroje, zamestnanci, výplaty, financie a rozpočet – prepojené s mobilnou appkou FORMA, ktorú používajú vaši cvičenci.</p>
    <ul class="feat">${[["live", "Živá obsadenosť a nákupy z appky v reálnom čase"], ["clenovia", "Riziko odchodu člena – skôr, než odíde"], ["vyplaty", "Výplaty s odvodmi a cenou práce automaticky"], ["rozpocet", "Rozpočet, bod zvratu a predpoveď príjmov"], ["ziarovka", "FORMA Asistent: čo urobiť dnes, aby fitko zarábalo viac"]].map(([i, t]) => `<li>${IKO[i]}<span>${t}</span></li>`).join("")}</ul></aside>
   <main class="authR"><form class="card authf" id="authf" novalidate>
    <h2>${reg ? "Registrácia fitka" : "Prihlásenie"}</h2><p class="mu sm">${reg ? "Vytvorte účet majiteľa a svoje fitko. Zaberie to minútu." : "Vitajte späť. Prihláste sa do správy svojho fitka."}</p>
    ${reg ? `<div class="krok">1 · Váš účet</div>${pole("meno", "Meno a priezvisko", "text", 'autocomplete="name" required')}` : ""}
    ${pole("email", "E-mail", "email", 'autocomplete="email" required')}
    <div class="fp"><label for="heslo">Heslo</label><div class="pw"><input id="heslo" name="heslo" type="password" autocomplete="${reg ? "new-password" : "current-password"}" required ${reg ? 'minlength="8"' : ""}><button type="button" class="lnk" id="ukaz" aria-label="Zobraziť heslo">Zobraziť</button></div>${reg ? '<small class="mu" id="sila">Aspoň 8 znakov, písmeno aj číslo.</small>' : ""}</div>
    ${reg ? `${pole("heslo2", "Heslo znova", "password", 'autocomplete="new-password" required')}<div class="krok">2 · Vaše fitko</div>${pole("nazov", "Názov fitka", "text", 'required placeholder="napr. FORMA Gym Košice"')}<div class="fg">${pole("mesto", "Mesto", "text", 'autocomplete="address-level2"').replace('class="fp"', 'class="fp pol"')}${pole("kapacita", "Kapacita (ľudí naraz)", "number", 'value="90" min="5" max="2000"').replace('class="fp"', 'class="fp pol"')}</div>
     <label class="chk"><input type="checkbox" id="demo" checked><span>Naplniť ukážkovými dátami (odporúčané na vyskúšanie a prezentáciu)</span></label>
     <label class="chk"><input type="checkbox" id="suhlas" required><span>Súhlasím s podmienkami používania a spracovaním údajov členov podľa GDPR</span></label>` : ""}
    <div class="fchyba" role="alert"></div>
    <button class="btn big" type="submit">${reg ? "Vytvoriť účet a fitko" : "Prihlásiť sa"}</button>
    <p class="sm" style="text-align:center;margin:16px 0 0">${reg ? 'Už máte účet? <a href="#" id="prepni">Prihláste sa</a>' : 'Nemáte účet? <a href="#" id="prepni">Zaregistrujte svoje fitko</a>'}</p>
    ${reg ? "" : '<p class="mu sm" style="text-align:center;margin:8px 0 0">Zabudnuté heslo? Majiteľ vám ho nastaví v Nastavenia → Tím.</p>'}
   </form></main></div>`;
  const f = $("#authf"), chyba = t => $(".fchyba", f).textContent = t;
  $("#prepni").onclick = e => { e.preventDefault(); obrazovkaPrihlasenia(reg ? "prihlasenie" : "registracia") };
  $("#ukaz").onclick = () => { const h = $("#heslo"); h.type = h.type === "password" ? "text" : "password"; $("#ukaz").textContent = h.type === "password" ? "Zobraziť" : "Skryť" };
  if (reg) $("#heslo").oninput = e => { const v = e.target.value, ok = v.length >= 8 && /\d/.test(v) && /[a-z]/i.test(v); $("#sila").className = ok ? "ok" : "mu"; $("#sila").textContent = ok ? "✓ Heslo je v poriadku" : "Aspoň 8 znakov, písmeno aj číslo." };
  f.onsubmit = async e => {
    e.preventDefault(); chyba(""); const v = id => $("#" + id)?.value.trim() || "";
    if (reg) {
      if (v("meno").length < 3) return chyba("Zadajte meno a priezvisko");
      if ($("#heslo").value !== $("#heslo2").value) return chyba("Heslá sa nezhodujú");
      if (v("nazov").length < 2) return chyba("Zadajte názov fitka");
      if (!$("#suhlas").checked) return chyba("Na registráciu treba súhlasiť s podmienkami");
    }
    const b = $("[type=submit]", f); b.disabled = true; b.textContent = reg ? ($("#demo").checked ? "Pripravujem fitko a ukážkové dáta…" : "Vytváram…") : "Prihlasujem…";
    try {
      await api(reg ? "/api/portal/registracia" : "/api/portal/prihlasenie", reg ? { meno: v("meno"), email: v("email"), heslo: $("#heslo").value, suhlas: true, demo: $("#demo").checked, fitko: { nazov: v("nazov"), mesto: v("mesto"), kapacita: +v("kapacita") || 90 } } : { email: v("email"), heslo: $("#heslo").value });
      await start();
    } catch (err) { chyba(err.message); b.disabled = false; b.textContent = reg ? "Vytvoriť účet a fitko" : "Prihlásiť sa" }
  };
  $(reg ? "#meno" : "#email").focus();
}
AKC.odhlasit = async () => { await api("/api/portal/odhlasenie", {}).catch(() => {}); location.hash = ""; location.reload() };

/* ============================================================
   KOSTRA: bočné menu + horná lišta (obsadenosť naživo, hľadanie člena, téma)
   ============================================================ */
function kostra() {
  document.body.className = "";
  $("#app").innerHTML = `<div class="shell"><aside class="side" id="side"><div class="logo">FORMA<i>.</i> <span>Portál</span></div><div class="gym">${esc(P.g.nazov)}</div>
    <nav aria-label="Sekcie portálu">${NAV.map(([sk, L]) => { const X = L.filter(smie); return X.length ? `<div class="ns">${sk}</div>` + X.map(v => `<a href="#/${v}" class="na" data-v="${v}">${IKO[v]}<span>${NAZVY[v]}</span></a>`).join("") : "" }).join("")}</nav>
    <div class="me">${av(P.ja.meno, 34)}<div><b>${esc(P.ja.meno)}</b><small class="mu">${esc(P.ja.rolaN)}</small></div><button class="ib" data-a="odhlasit" title="Odhlásiť sa" aria-label="Odhlásiť sa">${IKO.von}</button></div></aside>
   <div class="zav" data-a="menu"></div>
   <div class="main"><header class="top" id="top"></header><main id="obsah" tabindex="-1"></main></div></div>`;
  kostraHorna();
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
  if (!VIEWS[v] || !smie(v)) { v = P.ja.prava[0]; prm = "" }
  GRAFY = []; P.cakat = false;
  const kluc = v + "/" + prm, sc = P._v === kluc ? scrollY : 0; P._v = kluc;
  let html; try { html = VIEWS[v].h(prm) } catch (e) { console.error(e); html = karta("Chyba pri zobrazení", `<p class="bad">${esc(e.message)}</p>`) }
  $("#obsah").innerHTML = html;
  $$(".na").forEach(a => { a.classList.toggle("on", a.dataset.v === v); a.toggleAttribute("aria-current", a.dataset.v === v) });
  document.title = `${NAZVY[v]} · ${P.g.nazov} · FORMA Portál`;
  kostraHorna(); kresliGrafy(); VIEWS[v].po?.(prm);
  scrollTo(0, sc);
}
addEventListener("hashchange", () => { $(".shell")?.classList.remove("menu"); P.rec = null; render() });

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
    if (!ev.tichy) toast(ev.typ === "nakup" ? "💳 " + ev.text : ev.text, ev.typ === "nakup" ? "live" : "");
    try { await nacitaj(ev.typ === "vstup" ? "zivo" : "") } catch (err) { return }
    if (ev.typ === "vstup" && !ZIVE.includes(trasa()[0] || "prehlad")) return kostraHorna();
    jemne();
  };
}
// prekreslí, len ak používateľ práve nepíše do poľa a nemá otvorený dialóg
function jemne() {
  const a = document.activeElement;
  if ($("#dlg").open || $("#dlg2").open || (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName) && a.value)) { kostraHorna(); P.cakat = true; return }
  render();
}
// každú minútu obnoví živé čísla (automatické odhlásenie po 2 h, hodinové grafy)
setInterval(() => { if (P.g && !document.hidden) nacitaj("zivo").then(() => ZIVE.includes(trasa()[0] || "prehlad") ? jemne() : kostraHorna()).catch(() => {}) }, 60000);

/* ---------- štart ---------- */
async function start() {
  try { P.ja = await api("/api/portal/ja") } catch (e) { return obrazovkaPrihlasenia() }
  try { await nacitaj() } catch (e) { return obrazovkaPrihlasenia() }
  kostra(); render(); zivo();
}
start();
