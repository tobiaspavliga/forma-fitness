/* ============================================================
   AI ASISTENT – panel vpravo dole na každej stránke portálu
   - odpovedá na otázky o ovládaní aj o dátach fitka (server pošle AI len súhrnné čísla)
   - robí veci v portáli: otvorí sekciu, pripraví oznam, spustí cenového poradcu
   - CENOVÝ PORADCA: najvýhodnejšia cena permanentiek podľa veľkosti mesta, konkurencie,
     služieb, plochy a vyťaženosti fitka → jedným klikom nastaví nové ceny
   Server: POST /api/portal/ai (server/portal-firma.js). Bez AI kľúča odpovedá pravidlami.
   ============================================================ */
const AIS = { msgs: [], busy: false };
const AI_TIPY = ["Aká cena permanentky je pre mňa najvýhodnejšia?", "Koľko mám aktívnych členov?", "Ako nahrám starú databázu?", "Napíš oznam o sviatočných otváracích hodinách", "Kto mi môže odísť?", "Ako pridám prístup pre recepčnú?"];
// jednoduché formátovanie odpovede: **tučné** a nové riadky
const aiText = t => esc(t).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/\n/g, "<br>");
function aiKresli() {
  const p = $("#aip"); if (!p || p.hidden) return;
  if (!AIS.msgs.length) AIS.msgs.push({ r: "a", t: `Dobrý deň${P.ja ? ", " + P.ja.meno.split(" ")[0] : ""}! Som NEXUS Asistent. Poradím vám s ovládaním portálu, s cenami aj s dátami vášho fitka – a veľa vecí rovno urobím. Na čo sa chcete opýtať?`, akcie: [] });
  p.innerHTML = `<div class="aih"><span class="ii">${IKO.ai}</span><div><b>NEXUS Asistent</b><small class="mu">${AIS.demo ? "režim bez AI kľúča – odpovedám z návodu a vašich dát" : "AI pomocník portálu"}</small></div><button class="x" data-a="aiZavri" aria-label="Zavrieť asistenta">✕</button></div>
   <div class="aim2" id="aiM">${AIS.msgs.map((m, i) => `<div class="aim ${m.r}">${aiText(m.t)}${(m.akcie || []).length ? `<div class="aiak">${m.akcie.map((a, j) => `<button class="btn ${j ? "g" : ""} sm2" data-a="aiAkcia" data-i="${i}" data-j="${j}">${esc(a.popis || (a.typ === "cena" ? "Otvoriť cenového poradcu" : a.typ === "oznam" ? "Vytvoriť oznam" : "Otvoriť"))}</button>`).join("")}</div>` : ""}</div>`).join("")}
    ${AIS.busy ? '<div class="aim a"><span class="typ"><i></i><i></i><i></i></span></div>' : ""}</div>
   ${AIS.msgs.length < 2 ? `<div class="aitip">${AI_TIPY.map(t => `<button data-a="aiTip">${esc(t)}</button>`).join("")}</div>` : ""}
   <form class="aif" id="aiF"><input id="aiQ" placeholder="Napíšte otázku…" autocomplete="off" aria-label="Otázka pre AI asistenta" ${AIS.busy ? "disabled" : ""}><button class="btn" aria-label="Odoslať" ${AIS.busy ? "disabled" : ""}>›</button></form>`;
  const m = $("#aiM"); m.scrollTop = m.scrollHeight;
  $("#aiF").onsubmit = e => { e.preventDefault(); aiPosli($("#aiQ").value) };
  if (!AIS.busy) $("#aiQ").focus();
}
async function aiPosli(t) {
  t = String(t || "").trim(); if (!t || AIS.busy) return;
  const hist = AIS.msgs.slice(1).map(m => ({ r: m.r, t: m.t }));
  AIS.msgs.push({ r: "u", t }); AIS.busy = true; aiKresli();
  try { const r = await api("/api/portal/ai", { uloha: "chat", sprava: t, historia: hist }); AIS.demo = r.demo; AIS.msgs.push({ r: "a", t: r.odpoved, akcie: (r.akcie || []).filter(a => a.typ !== "otvor" || smie(a.sekcia)) }) }
  catch (e) { AIS.msgs.push({ r: "a", t: "Prepáčte, teraz neviem odpovedať: " + e.message, akcie: [] }) }
  AIS.busy = false; aiKresli();
}
AKC.aiOtvor = () => { const p = $("#aip"); p.hidden = !p.hidden; $(".aibtn").classList.toggle("on", !p.hidden); aiKresli() };
AKC.aiZavri = () => { $("#aip").hidden = true; $(".aibtn").classList.remove("on") };
AKC.aiTip = el => aiPosli(el.textContent);
AKC.aiAkcia = el => {
  const a = AIS.msgs[+el.dataset.i].akcie[+el.dataset.j];
  if (a.typ === "cena") return cenovyPoradca();
  if (a.typ === "oznam") return smie("oznamy") ? formOznam({ nadpis: a.nadpis, text: a.text }) : toast("Oznamy môže písať majiteľ, manažér alebo recepcia", "bad");
  if (a.sekcia) { if (innerWidth < 900) AKC.aiZavri(); location.hash = "#/" + a.sekcia }
};

/* ---------- cenový poradca ---------- */
const SLUZBY_N = [["sauna", "Sauna / wellness"], ["lekcie", "Skupinové lekcie v cene"], ["nonstop", "Otvorené 24/7"], ["treneri", "Tréner na sále v cene"], ["parkovanie", "Parkovanie zadarmo"], ["bazen", "Bazén"], ["funkcna", "Funkčná / CrossFit zóna"], ["novevybavenie", "Nové vybavenie (do 3 rokov)"], ["detsky", "Detský kútik"]];
const MESTA = [["bratislava", "Bratislava"], ["krajske", "Krajské mesto (Košice, Žilina…)"], ["okresne", "Okresné mesto"], ["male", "Menšie mesto / obec"]];
AKC.aiCena = () => cenovyPoradca();
// predvyplnenie z mapy fitiek (registrácia): typ mesta, služby podľa vybavenia a skutočné ceny konkurencie v meste
function cenaZMapy() {
  const g = P.g, v = bezD((g.vybavenie || []).join(" ") + " " + (g.typFitka || "")), nonstop = g.nast.otv.every(o => o[0] === "00:00" && o[1] >= "23:59");
  const sl = [["sauna", /saun|wellness/], ["lekcie", /skupinov|lekci/], ["treneri", /trener|tréner/], ["parkovanie", /parkov/], ["funkcna", /crossfit|funkcn/], ["bazen", /bazen/]].filter(([, r]) => r.test(v)).map(([k]) => k);
  if (nonstop) sl.push("nonstop");
  const K = (g.konkurencia || []).filter(k => k.cena).slice(0, 5).map(k => ({ n: k.n, cena: k.cena }));
  while (K.length < 3) K.push({ n: "", cena: "" });
  return { mesto: g.mestoTyp || "krajske", m2: g.m2 || 400, sluzby: sl, konk: K };
}
function cenovyPoradca() {
  if (!smie("cennik")) return toast("Cenového poradcu môže použiť majiteľ alebo manažér", "bad");
  const d = $("#dlg"), V = P.cenaVstup || cenaZMapy();
  d.innerHTML = `<form class="dlgf cp" id="cpF"><div class="dhd"><h3>${IKO.ai} AI cenový poradca</h3><button type="button" class="x" data-zavri aria-label="Zavrieť">✕</button></div>
   <p class="mu sm">Vypočítam najvýhodnejšie ceny permanentiek pre vaše fitko. Čím viac údajov o konkurencii zadáte, tým presnejší výsledok.</p>
   <div class="fg"><div class="fp pol"><label for="cpM">Kde je fitko</label><select id="cpM">${MESTA.map(([k, n]) => `<option value="${k}" ${V.mesto === k ? "selected" : ""}>${n}</option>`).join("")}</select></div><div class="fp pol"><label for="cpA">Plocha (m²)</label><input id="cpA" type="number" min="30" value="${V.m2}"></div></div>
   <div class="fp"><label>Čo ponúkate</label><div class="cps">${SLUZBY_N.map(([k, n]) => `<label class="chk"><input type="checkbox" value="${k}" ${V.sluzby.includes(k) ? "checked" : ""}><span>${n}</span></label>`).join("")}</div></div>
   <div class="fp"><label>Konkurencia v okolí – mesačná permanentka (nepovinné)</label><div id="cpK">${V.konk.map((k, i) => `<div class="cpk"><input placeholder="Názov fitka" value="${esc(k.n)}" data-kn="${i}" aria-label="Konkurent ${i + 1}"><input type="number" min="0" placeholder="€ / mes." value="${esc(k.cena)}" data-kc="${i}" aria-label="Cena konkurenta ${i + 1}"></div>`).join("")}</div></div>
   <div id="cpV"></div><div class="fchyba" role="alert"></div>
   <div class="dft"><span style="flex:1"></span><button type="button" class="btn g" data-zavri>Zavrieť</button><button class="btn" id="cpB">${IKO.ai}Vypočítať ceny</button></div></form>`;
  $$("[data-zavri]", d).forEach(b => b.onclick = () => d.close());
  $("#cpF").onsubmit = async e => {
    e.preventDefault(); const b = $("#cpB");
    const vst = { mesto: $("#cpM").value, m2: +$("#cpA").value || P.g.m2, sluzby: $$("#cpF .cps input:checked").map(x => x.value), konk: $$("[data-kn]").map((x, i) => ({ n: x.value.trim(), cena: $(`[data-kc="${i}"]`).value })) };
    P.cenaVstup = vst; b.disabled = true; b.textContent = "Počítam…";
    try {
      const r = await api("/api/portal/ai", { uloha: "cena", mesto: vst.mesto, m2: vst.m2, sluzby: vst.sluzby, konkurencia: vst.konk.filter(k => +k.cena > 0).map(k => ({ n: k.n || "Konkurent", cena: +k.cena })) });
      P.cenaVysl = r;
      $("#cpV").innerHTML = `<div class="cpr"><div class="cpz"><span class="mu sm">Trhová hodnota základnej mesačnej permanentky</span><b>${eur(r.zakl)}</b>${r.median ? `<span class="mu sm">konkurencia: medián ${eur(r.median)}</span>` : ""}</div>
        ${tabulka(["Permanentka", "Teraz €", "Trhová hodnota €", "Odporúčaná teraz €", "Zmena", "Aktívnych", "Dopad / mes. €"], r.ceny.map(c => `<tr><td><b>${esc(c.n)}</b></td><td class="r">${eur2(c.teraz)}</td><td class="r mu">${eur2(c.trhova)}</td><td class="r"><b>${eur2(c.nova)}</b></td><td>${c.zmena ? trend(c.nova, c.teraz) : "–"}</td><td>${cis(c.clenovia)}</td><td class="r ${c.dopadMes >= 0 ? "ok" : "bad"}">${c.dopadMes >= 0 ? "+" : ""}${eur(c.dopadMes)}</td></tr>`))}
        <p class="cpx">${aiText(r.vysvetlenie)}</p><p class="mu sm">Odhad dopadu počíta s tým, že pri zdražení o 10 % odíde asi 8 % členov danej permanentky. ${r.demo ? "Vysvetlenie je bez AI kľúča (pravidlá)." : ""}</p>
        <button type="button" class="btn" data-a="cenyPouzi">Použiť odporúčané ceny</button></div>`;
      $("#cpV").scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (err) { $(".fchyba", d).textContent = err.message } finally { b.disabled = false; b.innerHTML = IKO.ai + "Prepočítať" }
  };
  if (!d.open) d.showModal();
}
// nastaví odporúčané ceny (každá zmena sa zapíše aj do histórie cien)
AKC.cenyPouzi = async () => {
  const Z = (P.cenaVysl?.ceny || []).filter(c => c.nova !== c.teraz && P.pl.get(c.planId));
  if (!Z.length) return toast("Ceny sú už nastavené optimálne", "ok");
  if (!await potvrd(`Zmeniť ceny ${Z.length} permanentiek? Nové ceny sa hneď ukážu v appke NEXUS.`, "Zmeniť ceny")) return;
  try { for (const c of Z) { const p = P.pl.get(c.planId); await api("/api/portal/akcia", { a: "plan.ulozit", d: { ...p, cena: c.nova } }) } $("#dlg").close(); await nacitaj(); render(); toast(`Nové ceny nastavené (${Z.length}) – už sú aj v appke`, "ok") }
  catch (e) { toast(e.message, "bad") }
};
