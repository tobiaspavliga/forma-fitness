/* ============================================================
   WEBSTRÁNKA NEXUS (pred prihlásením) – „lievik“:
   úvod → problém → riešenie → čo iní nemajú → appka pre členov → prechod za 1 deň
   → porovnanie → BALÍKY a KALKULAČKA → otázky → registrácia s platbou.
   Registrácia: 1) fitká a balík  2) účet  3) platba (kartou alebo Apple/Google Pay).
   Platba je ukážková – číslo karty a CVC neopustia prehliadač, na server ide len
   značka, posledné 4 číslice a platnosť (v ostrej verzii platobná brána Stripe).
   ============================================================ */
const CF = window.NEXUS_CENNIK;
// stav webu: fitká z kalkulačky (prenesú sa do registrácie), obdobie platby, krok registrácie
const W = { fitka: [{ nazov: "", mesto: "", nav: 150, kapacita: 90 }], obdobie: "mesacne", krok: 1, ucet: {}, platba: "karta" };
const rezimWebu = () => location.hash.startsWith("#/pravne/") ? "pravne" : ({ "#/prihlasenie": "prihlasenie", "#/registracia": "registracia" }[location.hash] || "web");

/* ---------- platobná karta (registrácia aj Predplatné) ---------- */
const luhn = n => { let s = 0; [...n].reverse().forEach((d, i) => { let x = +d; if (i % 2) { x *= 2; if (x > 9) x -= 9 } s += x }); return n.length >= 13 && s % 10 === 0 };
const znacka = n => /^4/.test(n) ? "Visa" : /^(5[1-5]|2[2-7])/.test(n) ? "Mastercard" : /^3[47]/.test(n) ? "Amex" : "Karta";
const kartaPolia = () => `<div class="karta"><div class="fp"><label for="kcis">Číslo karty</label><input id="kcis" inputmode="numeric" autocomplete="cc-number" placeholder="1234 5678 9012 3456" maxlength="23"></div>
  <div class="fg"><div class="fp pol"><label for="kexp">Platnosť</label><input id="kexp" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/RR" maxlength="5"></div><div class="fp pol"><label for="kcvc">CVC</label><input id="kcvc" inputmode="numeric" autocomplete="cc-csc" placeholder="123" maxlength="4"></div></div>
  <p class="mu sm">🔒 Ukážková platba – nič sa nestrhne. Číslo karty ani CVC sa neodosielajú, ukladáme len posledné 4 číslice. Na vyskúšanie: <b>4242 4242 4242 4242</b>, ľubovoľná budúca platnosť.</p></div>`;
// prečíta kartu z formulára → {brand, l4, exp, meno}; celé číslo a CVC zostanú len tu
function kartaCitaj() {
  const n = $("#kcis").value.replace(/\D/g, ""), exp = $("#kexp").value.trim(), cvc = $("#kcvc").value.trim(), [mm, rr] = exp.split("/").map(Number);
  if (!luhn(n)) throw new Error("Neplatné číslo karty");
  if (!(mm >= 1 && mm <= 12) || !(rr >= 0) || new Date(2000 + rr, mm, 1) <= new Date()) throw new Error("Neplatná platnosť karty (MM/RR)");
  if (!/^\d{3,4}$/.test(cvc)) throw new Error("Neplatný CVC kód");
  return { brand: znacka(n), l4: n.slice(-4), exp }; // na server ide len značka, posledné 4 číslice a platnosť
}
document.addEventListener("input", e => { // formátovanie počas písania: 4242 4242… a MM/RR
  const t = e.target;
  if (t.id === "kcis") t.value = t.value.replace(/\D/g, "").slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ");
  if (t.id === "kexp") t.value = t.value.replace(/\D/g, "").slice(0, 4).replace(/^(\d{2})(\d)/, "$1/$2");
});

/* ---------- spoločné kúsky webu ---------- */
const webHlava = () => `<header class="wh"><a class="logo" href="#/">NEXUS<i>.</i></a><nav class="wn"><a data-sk="funkcie">Funkcie</a><a data-sk="appka">Appka pre členov</a><a data-sk="ai">AI asistent</a><a data-sk="cennik">Cenník</a><a data-sk="faq">Otázky</a></nav>
  <div class="wa"><a class="btn g" href="#/prihlasenie">Prihlásiť sa</a><a class="btn" data-sk="cennik">Vypočítať cenu</a></div></header>`;
const webPata = () => `<footer class="wf"><div class="logo">NEXUS<i>.</i></div><p class="mu sm">Portál pre fitnescentrá + mobilná appka pre ich členov. Projekt SOČ ${new Date().getFullYear()}.</p>
  <div class="wfl"><a data-sk="cennik">Cenník</a><a href="#/registracia">Registrácia</a><a href="#/prihlasenie">Prihlásenie</a><a data-sk="faq">Otázky</a></div>
  <div class="wfl wfp">${pravneOdkazy()}</div></footer>`;
const ok = t => `<li>${ik('<path d="M5 12.5l4.5 4.5L19 7.5"/>')}<span>${t}</span></li>`;

/* ---------- kalkulačka (cenník) ---------- */
function kalkHTML(reg) {
  const v = CF.vypocet(W.fitka, W.obdobie);
  const riadok = (f, i) => `<div class="kf"><div class="kfh">${reg ? "" : `<b>Fitko ${i + 1}</b>`}${reg ? `<input data-kf="nazov" data-i="${i}" placeholder="Názov fitka ${i + 1} *" value="${esc(f.nazov)}" aria-label="Názov fitka ${i + 1}"><input data-kf="mesto" data-i="${i}" placeholder="Mesto" value="${esc(f.mesto)}" aria-label="Mesto">` : ""}
     ${W.fitka.length > 1 ? `<button class="xb" data-a="kfDel" data-i="${i}" aria-label="Odobrať fitko">✕</button>` : ""}</div>
    <div class="mu sm">Koľko ľudí k vám priemerne denne príde?</div>
    <div class="kfm"><input type="range" min="20" max="1500" step="5" value="${f.nav}" data-kf="nav" data-i="${i}" aria-label="Návštevnosť fitka ${i + 1} (ľudí za deň)"><div class="kfn"><input type="number" min="1" max="20000" value="${f.nav}" data-kf="nav" data-i="${i}" aria-label="Návštevnosť – ľudí za deň"><span>ľudí / deň</span></div></div>
    ${reg ? `<div class="kfn kfk"><span class="mu sm">Kapacita (ľudí naraz)</span><input type="number" min="5" max="2000" value="${f.kapacita}" data-kf="kapacita" data-i="${i}" aria-label="Kapacita"></div>` : ""}
    <div class="kfp"><span class="pill in">${CF.balik(f.nav).n}</span><span>${eur(CF.cenaFitka(f.nav))} bez DPH / mes.</span><span class="mu">${centy(CF.naNavstevu(CF.cenaFitka(f.nav), f.nav))} za 1 návštevu</span></div></div>`;
  return `<div class="kalk"><div class="kl1"><div class="seg2" role="tablist"><button class="${W.obdobie === "mesacne" ? "on" : ""}" data-a="obd" data-v="mesacne">Mesačne</button><button class="${W.obdobie === "rocne" ? "on" : ""}" data-a="obd" data-v="rocne">Ročne <em>2 mesiace zadarmo</em></button></div>
     <div id="kfL">${W.fitka.map(riadok).join("")}</div>
     <button class="btn g" data-a="kfAdd">${IKO.plus}Pridať ďalšie fitko</button>${W.fitka.length < 2 ? '<span class="mu sm" style="margin-left:10px">2–3 fitká −10 %, 4–9 −15 %, 10+ −20 %</span>' : ""}</div>
   <div class="kl2"><div class="mu sm">${W.fitka.length} ${tvar(W.fitka.length, "fitko", "fitká", "fitiek")} · ${cis(v.nav)} ľudí denne spolu</div>
     <div class="kcena">${eur(W.obdobie === "rocne" ? v.mesacneEfektivne : v.mesacne)}<small> / mesiac bez DPH</small></div>
     <div class="mu sm">${W.obdobie === "rocne" ? `platba ${eur2(v.platbaSDph)} s DPH ročne · ušetríte ${eur(v.usporaRok)}` : `platba ${eur2(v.platbaSDph)} s DPH mesačne, zrušiteľné kedykoľvek`}</div>
     ${v.zlava ? `<div class="pill ok" style="margin-top:8px">Zľava za sieť −${v.zlava * 100} %</div>` : ""}
     <div class="kn"><b>${centy(v.naNavstevu)}</b><span class="mu sm">za 1 návštevu (vstup) člena</span></div>
     <ul class="chk2">${["Portál pre majiteľa aj tím", "Appka NEXUS pre všetkých členov", "AI asistent a cenový poradca", "Hudba vo fitku a oznamy", ...CF.BEZ_POPLATKOV.slice(0, 3)].map(ok).join("")}</ul>
     ${reg ? "" : `<a class="btn big" href="#/registracia">Pokračovať k registrácii ›</a>`}</div></div>`;
}
const prekresliKalk = reg => { const k = $(".kalk"); if (!k) return; const a = document.activeElement, id = a?.dataset?.kf && a.dataset.kf + a.dataset.i + a.type; k.outerHTML = kalkHTML(reg); if (id) { const n = [...$$("[data-kf]")].find(x => x.dataset.kf + x.dataset.i + x.type === id); if (n) { n.focus(); if (n.type !== "range") { const l = n.value.length; try { n.setSelectionRange(l, l) } catch (e) {} } } } if (reg) regSuhrn() };
AKC.obd = el => { W.obdobie = el.dataset.v; if (rezimWebu() === "registracia") { $(".obdS button").forEach(b => b.classList.toggle("on", b.dataset.v === W.obdobie)); return regSuhrn() } prekresliKalk() };
AKC.kfAdd = () => { if (W.fitka.length < 30) W.fitka.push({ nazov: "", mesto: W.fitka[0].mesto, nav: 100, kapacita: 80 }); prekresliKalk(rezimWebu() === "registracia") };
AKC.kfDel = el => { W.fitka.splice(+el.dataset.i, 1); if (rezimWebu() === "registracia") return mpKresli(); prekresliKalk() };
AKC.balik = el => { W.fitka[0].nav = +el.dataset.nav; prekresliKalk(); $(".kalk").scrollIntoView({ behavior: "smooth", block: "center" }) };
document.addEventListener("input", e => {
  const t = e.target; if (!t.dataset?.kf) return; const f = W.fitka[+t.dataset.i]; if (!f) return;
  if (t.dataset.kf === "nazov" || t.dataset.kf === "mesto") { f[t.dataset.kf] = t.value; return }
  f[t.dataset.kf] = Math.max(0, +t.value || 0); if (t.dataset.kf === "nav") f.navOdhad = false;
  if (rezimWebu() === "registracia") return regSuhrn(); // v registrácii len súhrn – políčko ostane, kde píšete
  if (t.type === "range" || (t.dataset.kf === "nav" && f.nav >= 1)) prekresliKalk();
});
document.addEventListener("change", e => { if (e.target.dataset?.kf === "nav" && rezimWebu() === "registracia") mpKresli() }); // balík pri fitku po dopísaní návštevnosti

/* ---------- úvodná stránka ---------- */
const FUNKCIE = [["clenovia", "Členovia a permanentky", "Databáza, predaj na recepcii aj v appke, zmrazenie, zľavové kódy a riziko odchodu každého člena."],
  ["recepcia", "Turniket naživo", "Pípnutie kódu z appky, kto je práve vo fitku a predpoveď obsadenosti na zvyšok dňa."],
  ["app", "Appka pre členov", "Vaši členovia si kúpia permanentku kartou či Apple Pay, vojdú cez NFC a vidia oznamy fitka."],
  ["financie", "Financie a rozpočet", "Príjmy, výdavky, zisk, rozpočet s odhadom do konca mesiaca, bod zvratu a predpoveď príjmov."],
  ["vyplaty", "Výplaty podľa SR", "Hrubá a čistá mzda, odvody, daň a cena práce – z rozpisu smien jedným klikom."],
  ["stroje", "Stroje a servis", "Evidencia vybavenia, servisný plán, poruchy, odpisy a hodnota strojov."],
  ["marketing", "Oznamy a marketing", "Oznamy priamo do appky, kampane pre tých, čo neprišli, a záujemcovia od kontaktu po člena."],
  ["ziarovka", "AI asistent", "Odpovie na otázky, vypočíta najvýhodnejšiu cenu permanentky a napíše oznam za vás."],
  ["hudba", "Hudba vo fitku", "Obľúbené playlisty zo Spotify, plán hudby počas dňa a prehľad licencií SOZA a SLOVGRAM."],
  ["pravne", "GDPR v poriadku", "Export a výmaz údajov členov, automatické mazanie bývalých členov, zmluva o spracúvaní v cene."]];
function webUvod() {
  // balíky podľa návštevnosti (ľudí za deň) – príklad ceny a cena jednej návštevy
  const B = CF.BALIKY.map((b, i) => { const m = [50, 150, 400, 1000][i], od = b.od ? b.od + 1 : CF.NAV_MIN; return `<div class="card bal ${i === 1 ? "hot" : ""}">${i === 1 ? '<span class="rib">Najčastejší</span>' : ""}<h3>${b.n}</h3><p class="mu sm">${b.popis}</p><div class="bm2">${b.do === Infinity ? `nad ${cis(b.od)} ľudí denne` : `${b.od ? cis(b.od) + "–" : "do "}${cis(b.do)} ľudí denne`}</div>
    <div class="bc">od ${eur(CF.cenaFitka(od))}<small> / mes. bez DPH</small></div><div class="mu sm">napr. ${cis(m)} ľudí denne = ${eur(CF.cenaFitka(m))} (${centy(CF.naNavstevu(CF.cenaFitka(m), m))} za návštevu)</div><button class="btn g" data-a="balik" data-nav="${m}">Vypočítať pre ${cis(m)} ľudí denne</button></div>` }).join("");
  const otazky = [["Môžeme vo fitku púšťať hudbu zo Spotify?", "Na verejné prehrávanie v prevádzke potrebujete licencie SOZA a SLOVGRAM a hudobnú službu, ktorej podmienky to dovoľujú – Spotify je podľa svojich podmienok na osobné použitie. NEXUS vám pomôže s výberom playlistov, plánom hudby počas dňa a strážením platnosti licencií."],
    ["Je NEXUS v súlade s GDPR?", "Údaje vašich členov spracúvame ako sprostredkovateľ podľa zmluvy, ktorú dostanete pri registrácii. V portáli exportujete alebo vymažete údaje člena jedným klikom a bývalých členov portál po nastavenej dobe sám anonymizuje. Nepoužívame reklamné ani analytické cookies."],
    ["Ako dlho trvá prechod z iného systému?", "Väčšinou jeden deň. Členov, platby, zamestnancov aj stroje nahráte z Excelu alebo CSV – portál sám priradí stĺpce a duplicitných členov nevytvorí dvakrát."],
    ["Musia si členovia niečo inštalovať?", "Stiahnu si appku NEXUS. Tá im ukáže vaše permanentky, ceny, oznamy a obsadenosť a cez ňu aj platia a vchádzajú do fitka."],
    ["Platím za každého člena?", "Nie. Platíte podľa návštevnosti – koľko ľudí k vám priemerne denne príde – a počtu fitiek. Neplatíte za členov, ktorí sú len v databáze a nechodia. Čím viac ľudí k vám chodí, tým lacnejšia je jedna návšteva."],
    ["Ako sa návštevnosť počíta?", "Pri registrácii ju odhadnete sami. Keď vchádzajú členovia cez turniket alebo recepciu NEXUS, pri každej platbe sa vezme skutočný priemer vstupov za posledných 28 dní. V slabších mesiacoch (napr. v lete) teda platíte menej, a keď fitko rastie, cena rastie s ním – vždy ju vidíte v Predplatnom vopred."],
    ["Môžem predplatné zrušiť?", "Áno, kedykoľvek v Predplatnom vypnete automatickú platbu. Portál beží do konca zaplateného obdobia a dáta si môžete exportovať do Excelu."],
    ["Čo AI asistent robí s mojimi dátami?", "Dostane len súhrnné čísla fitka (počty, tržby, ceny) – nie mená ani kontakty členov. Bez AI kľúča odpovedá z návodu a z vašich čísel priamo v portáli."],
    ["Je to bezpečné?", "Heslá ukladáme len ako bezpečný hash, prihlásenie je chránené proti hádaniu hesla a kolegovia vidia len to, čo ich rola dovolí (recepcia napr. nevidí financie)."]];
  return webHlava() + `<main class="web">
  <section class="hero"><div class="hl"><span class="tag2">Pre fitnescentrá na Slovensku</span><h1>Celé fitko v jednom systéme.<br><span class="grad">Aj s appkou pre vašich členov.</span></h1>
    <p class="lead">NEXUS spája správu fitka, mobilnú appku pre členov a AI asistenta. Permanentky sa predávajú samé, turniket vidíte naživo a peniaze máte konečne pod kontrolou.</p>
    <div class="pa"><a class="btn big2" data-sk="cennik">Vypočítať cenu pre moje fitko ›</a><a class="btn g big2" data-sk="funkcie">Čo všetko NEXUS vie</a></div>
    <ul class="hpo"><li>✓ Bez inštalácie</li><li>✓ Prechod zo starého systému za 1 deň</li><li>✓ Bez poplatku za člena</li></ul></div>
   <div class="hv" aria-hidden="true"><div class="mock"><div class="mk1"><span class="dot on"></span><b>47</b> / 90 vo fitku<span class="mu sm" style="margin-left:auto">naživo</span></div>
     <div class="mk2">${[["Aktívni členovia", "512"], ["Príjmy · mesiac", "18 940 €"], ["Riziko odchodu", "23"]].map(([a, b]) => `<div><span class="mu sm">${a}</span><b>${b}</b></div>`).join("")}</div>
     <div class="mk3">${[8, 14, 22, 18, 12, 10, 15, 24, 38, 52, 47, 30, 18].map((h, i) => `<i style="height:${h * 1.6}px;${i === 10 ? "background:var(--ac)" : ""}"></i>`).join("")}</div>
     <div class="mk4">💳 Marek N. si v appke kúpil Mesačnú Premium · <span class="mu">teraz</span></div></div>
    <div class="phone2"><div class="ph2i"><div class="mu sm">NEXUS Gym</div><div class="ozb">📣 <b>Sviatočné otváracie hodiny</b><span>24. 12. otvorené 8:00 – 12:00</span></div><div class="ph2c"><span class="mu sm">Permanentka</span><b>Mesačná Premium</b><span class="pill ok">Aktívna</span></div><div class="ph2b">Vstúpiť (NFC)</div></div></div>
    <p class="mu sm hvl">Ilustračná ukážka portálu a appky</p></div></section>

  <section class="ws"><h2>Poznáte to?</h2><div class="g3w">${[["📋", "Permanentky v Exceli a na papieri", "Kto má platnú permanentku, kto dlží, kto už mesiac nebol? Odpoveď hľadáte v troch tabuľkách."],
    ["🧩", "Päť programov na jedno fitko", "Pokladňa, rezervácie, mzdy, sklad, sociálne siete… Každý zvlášť, nič spolu nekomunikuje."],
    ["🚪", "Členovia odchádzajú potichu", "Zistíte to, až keď nepredĺžia permanentku. Vtedy už je neskoro niečo urobiť."]].map(([i, t, p]) => `<div class="card pain"><div class="pi">${i}</div><h3>${t}</h3><p class="mu">${p}</p></div>`).join("")}</div></section>

  <section class="ws" id="funkcie"><span class="tag2">Riešenie</span><h2>NEXUS: jeden systém pre celé fitko</h2><p class="lead2 mu">Všetko, čo fitko potrebuje, prepojené medzi sebou aj s appkou vašich členov.</p>
   <div class="g4w">${FUNKCIE.map(([i, t, p]) => `<div class="card fe"><span class="ii">${IKO[i]}</span><h3>${t}</h3><p class="mu sm">${p}</p></div>`).join("")}</div></section>

  <section class="ws uniq"><div><span class="tag2">Čo u iných nenájdete</span><h2>Nielen evidencia.<br>Systém, ktorý vám radí.</h2><p class="mu">Bežné programy zapisujú, čo sa stalo. NEXUS vám povie, čo urobiť ďalej – a s väčšinou to rovno pomôže.</p><a class="btn" data-sk="cennik">Pozrieť ceny ›</a></div>
   <ul class="chk2 big">${["Živé prepojenie s appkou – nákup permanentky v appke vidíte o sekundu", "Riziko odchodu pri každom členovi – skôr, než odíde", "AI cenový poradca: najvýhodnejšia cena podľa veľkosti, služieb a konkurencie", "Simulátor ceny „čo ak zdražím“ a bod zvratu", "Výplaty s odvodmi a daňou podľa slovenských pravidiel", "Import starej databázy z Excelu za pár minút", "Oznamy priamo do appky členov", "Predpoveď obsadenosti a príjmov na ďalšie dni"].map(ok).join("")}</ul></section>

  <section class="ws appw" id="appka"><div class="phone2 big"><div class="ph2i"><div class="mu sm">Domov</div><div class="ozb">🏷️ <b>Black Friday −20 % na ročnú</b><span>Platí do nedele, kód BLACKFRIDAY</span></div><div class="ph2c"><span class="mu sm">Obsadenosť fitka</span><b style="color:var(--ok)">Voľno · 18 ľudí</b></div><div class="ph2c"><span class="mu sm">Kúpiť permanentku</span><b>Mesačná Basic · 29 €</b><span class="pill in">Apple Pay</span></div><div class="ph2b">Vstúpiť (NFC)</div></div></div>
   <div><span class="tag2">Appka NEXUS pre vašich členov</span><h2>Vaše fitko v ich mobile</h2><p class="mu">Členovia nemusia čakať na recepcii. Všetko, čo nastavíte v portáli, vidia hneď v appke.</p>
    <ul class="chk2">${["Kúpa a predĺženie permanentky kartou, Apple Pay alebo Google Pay", "Vstup cez turniket mobilom (NFC alebo QR kód)", "Obsadenosť fitka naživo – vedia, kedy je voľno", "Oznamy fitka priamo na úvodnej obrazovke", "Tréningy, strava, progres a komunita fitka"].map(ok).join("")}</ul></div></section>

  <section class="ws" id="ai"><span class="tag2">AI asistent v cene</span><h2>Pýtajte sa, ako by ste sa pýtali kolegu</h2>
   <div class="aidemo card"><div class="aim u">Aká cena permanentky je pre mňa najvýhodnejšia?</div><div class="aim a">Pri vašich 650 m², saune a skupinových lekciách odporúčam Mesačnú Basic za <b>35 €</b> a Premium za <b>45 €</b>. Vo špičke máte plno na 88 %, takže zdraženie unesiete – odhad +620 € mesačne.<div><span class="pill in">Použiť tieto ceny</span></div></div>
    <div class="aim u">Napíš oznam, že v sobotu je zatvorené.</div><div class="aim a">„Sobota zatvorené – v sobotu 14. 12. bude fitko z technických dôvodov zatvorené. Ďakujeme za pochopenie!“<div><span class="pill in">Zverejniť v appke</span></div></div><p class="mu sm" style="margin:6px 0 0">Ilustračný rozhovor</p></div></section>

  <section class="ws"><span class="tag2">Prechod za jeden deň</span><h2>Ako začať</h2><div class="g3w kroky">${[["1", "Zaregistrujte fitko", "Zadajte, koľko ľudí k vám denne chodí, a počet fitiek, cenu uvidíte hneď. Zaplatíte kartou a portál je pripravený."], ["2", "Nahrajte starú databázu", "Export z vášho súčasného systému (Excel/CSV) – členovia, permanentky, platby aj zamestnanci."], ["3", "Pošlite členom appku", "Členovia si stiahnu NEXUS, nájdu svoje fitko a môžu kupovať aj vchádzať mobilom."]].map(([n, t, p]) => `<div class="card krok"><span class="kn2">${n}</span><h3>${t}</h3><p class="mu sm">${p}</p></div>`).join("")}</div></section>

  <section class="ws"><h2>NEXUS vs. Excel a päť programov</h2><div class="tw"><table class="porov"><thead><tr><th></th><th>NEXUS</th><th>Excel + viac programov</th></tr></thead><tbody>${[["Členovia, permanentky, recepcia", "✓", "čiastočne"], ["Appka pre členov s platbou a vstupom", "✓", "✕"], ["Obsadenosť a nákupy naživo", "✓", "✕"], ["Výplaty s odvodmi SR", "✓", "ďalší program"], ["Rozpočet, bod zvratu, predpoveď", "✓", "ručne"], ["AI asistent a cenový poradca", "✓", "✕"], ["Import starej databázy", "✓", "—"], ["Poplatok za každého člena", "nie", "často áno"]].map(r => `<tr><td>${r[0]}</td><td class="ok"><b>${r[1]}</b></td><td class="mu">${r[2]}</td></tr>`).join("")}</tbody></table></div></section>

  <section class="ws" id="cennik"><span class="tag2">Cenník</span><h2>Platíte podľa návštevnosti – za ľudí, ktorí k vám naozaj chodia</h2><p class="lead2 mu">Nie podľa veľkosti fitka ani počtu členov v databáze. Kam chodí viac ľudí, platí viac, ale jedna návšteva vyjde lacnejšie. Všetky funkcie sú v každom balíku.</p>
   <div class="g4w">${B}</div><div class="card bezp"><b>Bez skrytých poplatkov</b><ul class="chk2">${CF.BEZ_POPLATKOV.map(ok).join("")}${ok("Ceny sú bez DPH – DPH 23 % vždy uvidíte pred platbou")}</ul></div><h3 style="margin:34px 0 14px">Vypočítajte cenu pre vaše fitko</h3>${kalkHTML(false)}</section>

  <section class="ws" id="faq"><h2>Časté otázky</h2><div class="faq">${otazky.map(([q, a]) => `<details class="card"><summary>${q}</summary><p class="mu">${a}</p></details>`).join("")}</div></section>
  <section class="ws cta"><h2>Pripravení mať celé fitko pod kontrolou?</h2><p class="mu">Registrácia trvá dve minúty. Cenu uvidíte ešte pred platbou.</p><a class="btn big2" href="#/registracia">Zaregistrovať fitko ›</a></section>
  </main>` + webPata();
}

/* ---------- prihlásenie ---------- */
function webPrihlasenie() {
  return webHlava() + `<main class="web wauth"><form class="card authf" id="authf" novalidate><h2>Prihlásenie</h2><p class="mu sm">Vitajte späť. Prihláste sa do správy svojho fitka.</p>
   <div class="fp"><label for="email">E-mail</label><input id="email" type="email" autocomplete="email" required></div>
   <div class="fp"><label for="heslo">Heslo</label><div class="pw"><input id="heslo" type="password" autocomplete="current-password" required><button type="button" class="lnk" data-a="ukazHeslo">Zobraziť</button></div></div>
   <div class="fchyba" role="alert"></div><button class="btn big" type="submit">Prihlásiť sa</button>
   <p class="sm" style="text-align:center;margin:16px 0 0">Nemáte účet? <a href="#/registracia">Zaregistrujte svoje fitko</a></p><p class="mu sm" style="text-align:center;margin:8px 0 0">Zabudnuté heslo? Majiteľ vám ho nastaví v Nastavenia → Tím.</p></form></main>`;
}
AKC.ukazHeslo = el => { const h = el.previousElementSibling; h.type = h.type === "password" ? "text" : "password"; el.textContent = h.type === "password" ? "Zobraziť" : "Skryť" };

/* ---------- registrácia (3 kroky) ---------- */
const KROKY = ["Fitká a balík", "Váš účet", "Platba"];
const regFitka = () => W.fitka.filter(x => x.fitId || x.rucne || (W.krok > 1 && x.nazov)); // fitká vybrané v kroku 1
function regSuhrn() {
  const F = regFitka(), v = CF.vypocet(F, W.obdobie), el = $("#rsum"); if (!el) return;
  if (!F.length) { el.innerHTML = '<h3>Vaše predplatné</h3><p class="mu sm">Vyberte svoje fitko na mape alebo ho zadajte ručne – cenu uvidíte hneď tu.</p>' + `<ul class="chk2">${CF.BEZ_POPLATKOV.map(ok).join("")}</ul>`; return }
  el.innerHTML = `<h3>Vaše predplatné</h3><div class="seg2 obdS" role="tablist"><button class="${W.obdobie === "mesacne" ? "on" : ""}" data-a="obd" data-v="mesacne">Mesačne</button><button class="${W.obdobie === "rocne" ? "on" : ""}" data-a="obd" data-v="rocne">Ročne <em>2 mes. zadarmo</em></button></div>
   ${v.polozky.map((p, i) => `<div class="rw"><span>${esc(F[i].nazov || "Fitko " + (i + 1))}<small class="mu">${p.balik} · ${cis(p.nav)} ľudí denne</small></span><b>${eur(p.cena)}</b></div>`).join("")}
   ${v.zlava ? `<div class="rw"><span>Zľava za sieť</span><b class="ok">−${v.zlava * 100} %</b></div>` : ""}<div class="rw"><span>Mesačne bez DPH</span><b>${eur2(v.mesacne)}</b></div>
   ${W.obdobie === "rocne" ? `<div class="rw"><span>Ročne (10 mesiacov) bez DPH</span><b>${eur2(v.platba)}</b></div>` : ""}
   <div class="rw"><span>DPH ${CF.DPH * 100} %</span><b>${eur2(v.platbaDph)}</b></div>
   <div class="rsd"><span>Dnes zaplatíte</span><b>${eur2(v.platbaSDph)}</b></div><p class="mu sm">Vrátane DPH. Ďalšia platba ${dmy(plusDni(iso(), W.obdobie === "rocne" ? 365 : 30))} – 7 dní vopred vás upozorníme, automatickú platbu vypnete kedykoľvek. Do 14 dní od prvej platby vám vrátime všetky peniaze.</p>
   <ul class="chk2">${CF.BEZ_POPLATKOV.map(ok).join("")}</ul>`;
}
function webRegistracia() {
  const k = W.krok, u = W.ucet;
  const telo = k === 1 ? mapaHTML()
    : k === 2 ? `<h2>Váš účet</h2><p class="mu sm">Účet majiteľa – kolegom neskôr pridáte vlastné prístupy.</p><div class="fg">
      <div class="fp"><label for="meno">Meno a priezvisko *</label><input id="meno" autocomplete="name" value="${esc(u.meno || "")}" required></div>
      <div class="fp"><label for="email">E-mail *</label><input id="email" type="email" autocomplete="email" value="${esc(u.email || "")}" required></div>
      <div class="fp pol"><label for="heslo">Heslo *</label><div class="pw"><input id="heslo" type="password" autocomplete="new-password" minlength="8" value="${esc(u.heslo || "")}"><button type="button" class="lnk" data-a="ukazHeslo">Zobraziť</button></div><small class="mu" id="sila">Aspoň 8 znakov, písmeno aj číslo.</small></div>
      <div class="fp pol"><label for="heslo2">Heslo znova *</label><input id="heslo2" type="password" autocomplete="new-password" value="${esc(u.heslo2 || "")}"></div>
      <div class="fp pol"><label for="firma">Firma (na faktúru)</label><input id="firma" autocomplete="organization" value="${esc(u.firma || "")}" placeholder="napr. NEXUS Gym s.r.o."></div>
      <div class="fp pol"><label for="ico">IČO</label><input id="ico" inputmode="numeric" value="${esc(u.ico || "")}"></div></div>
      <label class="chk"><input type="checkbox" id="demo" ${u.demo !== false ? "checked" : ""}><span>Naplniť prvé fitko ukážkovými dátami (na vyskúšanie – svoju databázu môžete nahrať neskôr v Import dát)</span></label>`
    : `<h2>Platba</h2><p class="mu sm">Prvé obdobie zaplatíte teraz, ďalšie sa strhne automaticky.</p>
      <div class="seg2 pm" role="tablist">${[["karta", "💳 Karta"], ["applepay", "Apple Pay"], ["googlepay", "Google Pay"]].map(([v, t]) => `<button class="${W.platba === v ? "on" : ""}" data-a="pmet" data-v="${v}">${t}</button>`).join("")}</div>
      ${W.platba === "karta" ? kartaPolia() : `<div class="wallet card"><p>Platba cez <b>${W.platba === "applepay" ? "Apple Pay" : "Google Pay"}</b> – po kliknutí na Zaplatiť potvrdíte platbu v telefóne alebo prehliadači.</p><p class="mu sm">Ukážková platba – nič sa nestrhne.</p></div>`}
      <label class="chk"><input type="checkbox" id="suhlas"><span>Súhlasím s <a href="#/pravne/obchodne-podmienky" target="_blank">Obchodnými podmienkami</a> a <a href="#/pravne/spracuvanie" target="_blank">Zmluvou o spracúvaní osobných údajov</a>. Beriem na vedomie <a href="#/pravne/ochrana-udajov" target="_blank">Zásady ochrany osobných údajov</a> a <a href="#/pravne/vratenie-penazi" target="_blank">Podmienky vrátenia peňazí</a>.</span></label>
      <label class="chk"><input type="checkbox" id="suhlasAuto"><span>Beriem na vedomie, že predplatné sa automaticky obnovuje – 7 dní vopred ma upozorníte a zrušiť ho môžem kedykoľvek jedným klikom.</span></label>`;
  return webHlava() + `<main class="web wreg"><ol class="steps">${KROKY.map((t, i) => `<li class="${i + 1 === k ? "on" : i + 1 < k ? "done" : ""}"><span>${i + 1 < k ? "✓" : i + 1}</span>${t}</li>`).join("")}</ol>
   <div class="rg"><form class="card regf" id="regf" novalidate>${telo}<div class="fchyba" role="alert"></div>
     <div class="dft">${k > 1 ? '<button type="button" class="btn g" data-a="regSpat">‹ Späť</button>' : '<a class="btn g" href="#/">‹ Späť na web</a>'}<span style="flex:1"></span><button class="btn big3" type="submit">${k < 3 ? "Pokračovať ›" : "Zaplatiť a vytvoriť účet"}</button></div></form>
    <aside class="card rsum" id="rsum"></aside></div><p class="mu sm" style="text-align:center">Už máte účet? <a href="#/prihlasenie">Prihláste sa</a></p></main>`;
}
AKC.pmet = el => { W.platba = el.dataset.v; obrazovkaPrihlasenia("registracia") };
AKC.regSpat = () => { regUloz(); W.krok--; obrazovkaPrihlasenia("registracia") };
function regUloz() { if (W.krok === 2) for (const id of ["meno", "email", "heslo", "heslo2", "firma", "ico"]) W.ucet[id] = $("#" + id)?.value.trim() ?? W.ucet[id]; if ($("#demo")) W.ucet.demo = $("#demo").checked }
async function regOdosli(f) {
  const chyba = t => { $(".fchyba", f).textContent = t; return false };
  if (W.krok === 1) {
    W.fitka = regFitka(); if (!W.fitka.length) return chyba("Vyberte svoje fitko na mape alebo ho zadajte ručne");
    if (W.fitka.some(x => (x.nazov || "").trim().length < 2)) return chyba("Zadajte názov každého fitka");
    if (W.fitka.some(x => !(x.nav >= 1))) return chyba("Zadajte návštevnosť každého fitka (koľko ľudí k vám priemerne denne príde)");
    W.krok = 2; return obrazovkaPrihlasenia("registracia");
  }
  if (W.krok === 2) {
    regUloz(); const u = W.ucet;
    if ((u.meno || "").length < 3) return chyba("Zadajte meno a priezvisko");
    if (!/^\S+@\S+\.\S+$/.test(u.email || "")) return chyba("Zadajte platný e-mail");
    if (!(u.heslo.length >= 8 && /\d/.test(u.heslo) && /[a-z]/i.test(u.heslo))) return chyba("Heslo musí mať aspoň 8 znakov, písmeno aj číslo");
    if (u.heslo !== u.heslo2) return chyba("Heslá sa nezhodujú");
    W.krok = 3; return obrazovkaPrihlasenia("registracia");
  }
  let karta = null; try { if (W.platba === "karta") karta = kartaCitaj() } catch (e) { return chyba(e.message) }
  if (!$("#suhlas").checked) return chyba("Na dokončenie treba súhlasiť s Obchodnými podmienkami a Zmluvou o spracúvaní");
  if (!$("#suhlasAuto").checked) return chyba("Potvrďte, že beriete na vedomie automatické obnovenie predplatného");
  const b = $("[type=submit]", f), u = W.ucet; b.disabled = true; b.textContent = "Spracúvam platbu…";
  try {
    const r = await api("/api/portal/registracia", { meno: u.meno, email: u.email, heslo: u.heslo, suhlas: true, suhlasy: { vop: true, dpa: true, auto: true }, demo: u.demo, obdobie: W.obdobie, firma: { nazov: u.firma, ico: u.ico },
      fitka: W.fitka.map(x => ({ fitId: x.fitId, nazov: (x.nazov || "").trim(), mesto: (x.mesto || "").trim(), nav: x.nav, m2: x.m2 || undefined, kapacita: x.kapacita || 80 })), ...(karta ? { karta } : { wallet: W.platba }) });
    P.uvitanie = r.faktura; W.krok = 1; W.ucet = {}; location.hash = "#/prehlad"; await start();
  } catch (e) { b.disabled = false; b.textContent = "Zaplatiť a vytvoriť účet"; chyba(e.message) }
}

/* ---------- vykreslenie webu podľa adresy ---------- */
function obrazovkaPrihlasenia(rezim = rezimWebu()) {
  document.body.className = "auth"; document.title = "NEXUS – portál a appka pre fitnescentrá";
  $("#app").innerHTML = rezim === "prihlasenie" ? webPrihlasenie() : rezim === "registracia" ? webRegistracia() : rezim === "pravne" ? webHlava() + `<main class="web">${dokHTML(location.hash.slice(9))}</main>` + webPata() : webUvod();
  if (rezim === "registracia") { regSuhrn(); $("#regf").onsubmit = e => { e.preventDefault(); regOdosli(e.target) }; if (W.krok === 1) mapaPo() }
  if (rezim === "prihlasenie") {
    const f = $("#authf"); $("#email").focus();
    f.onsubmit = async e => {
      e.preventDefault(); const b = $("[type=submit]", f); b.disabled = true; $(".fchyba", f).textContent = "";
      try { await api("/api/portal/prihlasenie", { email: $("#email").value.trim(), heslo: $("#heslo").value }); location.hash = "#/prehlad"; await start() }
      catch (err) { $(".fchyba", f).textContent = err.message; b.disabled = false }
    };
  }
  if (rezim !== "web") scrollTo(0, 0);
}
// odkazy na časti webu (Funkcie, Cenník…) – plynulý posun
document.addEventListener("click", e => { const a = e.target.closest("[data-sk]"); if (!a) return; e.preventDefault(); if (rezimWebu() !== "web") { location.hash = "#/"; setTimeout(() => document.getElementById(a.dataset.sk)?.scrollIntoView({ behavior: "smooth" }), 60) } else document.getElementById(a.dataset.sk)?.scrollIntoView({ behavior: "smooth" }) });
