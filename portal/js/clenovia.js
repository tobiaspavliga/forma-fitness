/* ============================================================
   ČLENOVIA (databáza, detail člena, predaj permanentky, zmrazenie)
   a PERMANENTKY A CENNÍK (ceny sa hneď prejavia v appke, simulátor ceny, zľavové kódy)
   ============================================================ */
const ZDROJ = { app: ["📱 Appka", "in"], recepcia: ["Recepcia", "mu"], web: ["Web", "mu"] };

/* ---------- formuláre ---------- */
function formClen(c = {}) {
  formular(c.id ? "Upraviť člena" : "Nový člen", [
    { k: "meno", l: "Meno a priezvisko", v: c.meno, req: true }, { k: "email", l: "E-mail", t: "email", v: c.email, pol: 1 }, { k: "tel", l: "Telefón", t: "tel", v: c.tel, pol: 1 },
    { k: "nar", l: "Rok narodenia (nepovinné – štatistika)", t: "number", v: c.nar || "", min: 1920, max: 2020, pol: 1 }, { k: "poh", l: "Pohlavie (nepovinné)", t: "select", v: c.poh, o: [["", "–"], ["M", "Muž"], ["Z", "Žena"]], pol: 1 },
    { k: "tagy", l: "Štítky (oddelené čiarkou)", v: (c.tagy || []).join(", "), ph: "študent, PT klient" },
    { k: "karta", l: "Číslo karty (systém fitka)", v: c.karta, ph: "1234567", pomoc: "1234567 alebo 123,45678 – len ak vstup riadi váš starý systém" }, { k: "pozn", l: "Poznámka", t: "textarea", v: c.pozn }
  ], async v => { v.tagy = v.tagy.split(",").map(x => x.trim()).filter(Boolean); await formAkcia("clen.ulozit", { id: c.id })(v); if (!c.id) { const n = P.g.clenovia.at(-1); if (n) location.hash = "#/clenovia/" + n.id } },
  c.id ? { zmaz: async () => { if (await akcia("clen.zmazat", { id: c.id })) location.hash = "#/clenovia" }, zmazOtazka: `Zmazať člena ${c.meno} aj s históriou? Platby vo financiách zostanú.` } : { uvod: "Kód na vstup (QR v appke) sa vytvorí automaticky." });
}
function formPredaj(c) {
  const L = P.g.plany.filter(p => p.aktivny);
  formular(`Predať permanentku – ${c.meno}`, [
    { k: "planId", l: "Permanentka", t: "select", v: L.find(p => p.hot)?.id, o: L.map(p => [p.id, `${p.n} – ${eur2(p.cena)} (${p.vstupy ? p.vstupy + " vstupov, " : ""}${p.dni} dní)`]) },
    { k: "platba", l: "Platba", t: "select", v: "karta", o: [["karta", "Karta (terminál)"], ["hotovost", "Hotovosť"], ["prevod", "Bankový prevod"]], pol: 1 }, { k: "kod", l: "Zľavový kód", ph: "nepovinné", pol: 1 }
  ], formAkcia("clen.predaj", { id: c.id }), { ok: "Predať", uvod: c.do && c.do >= P.dnes ? `Aktuálna permanentka platí do <b>${dmy(c.do)}</b> – nová sa pripočíta na jej koniec.` : "" });
}
AKC.clenNovy = () => formClen();
AKC.clenUpr = el => formClen(P.cl.get(el.dataset.id));
AKC.clenPredaj = el => formPredaj(P.cl.get(el.dataset.id));
AKC.clenVstup = el => pipni({ id: el.dataset.id }).then(() => { location.hash = "#/recepcia" });
// jednorazový párovací kód – žije len v otvorenom okne, po zatvorení sa zmaže
AKC.clenPar = async el => {
  const id = el.dataset.id, c = P.cl.get(id); let r;
  try { r = await api("/api/portal/akcia", { a: "clen.parovat", d: { id } }) } catch (e) { return toast(e.message, "bad") }
  info("Spárovať telefón – " + c.meno, `<div class="par"><div id="parQ">${qrSvg(r.qr, 260)}<b class="parkod">${esc(r.par)}</b></div><p id="parT" class="mu" role="timer"></p><p>V appke NEXUS → Domov → Vstup → Spárovať telefón. Najprv over totožnosť člena.</p></div>`);
  const d = $("#dlg"), tik = () => {
    const s = Math.max(0, Math.round((r.do - Date.now()) / 1000));
    if (!s) $("#parQ").innerHTML = "";
    $("#parT").textContent = s ? `Platí ešte ${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")} (do ${hm(r.do)})` : "Kód vypršal – zatvor okno a vytvor nový.";
  }, i = setInterval(tik, 1000);
  tik(); d.addEventListener("close", () => { clearInterval(i); d.innerHTML = ""; nacitaj().then(render).catch(() => {}) }, { once: true });
};
AKC.clenBlok = async el => { const c = P.cl.get(el.dataset.id); if (await potvrd(`Zablokovať telefón člena ${c.meno}? Prestane otvárať turniket hneď (stratený alebo ukradnutý). Potom treba nový párovací kód.`, "Zablokovať")) akcia("clen.qrReset", { id: c.id }) };
AKC.clenZmraz = el => { const c = P.cl.get(el.dataset.id); formular("Zmraziť permanentku – " + c.meno, [{ k: "dni", l: "Na koľko dní", t: "number", v: 14, min: 1, max: 90, pomoc: "Napr. choroba alebo dovolenka. Dni sa pripočítajú ku koncu permanentky a člen počas nich nemôže vstúpiť." }], formAkcia("clen.zmrazit", { id: c.id }), { ok: "Zmraziť" }) };
AKC.clenRozmraz = el => akcia("clen.rozmrazit", { id: el.dataset.id });
AKC.clenGdprExport = el => { location.href = "/api/portal/export/clen.json?id=" + encodeURIComponent(el.dataset.id) }; // stiahne JSON s údajmi člena
AKC.clenGdprVymaz = async el => { const c = P.cl.get(el.dataset.id); if (await potvrd(`Vymazať osobné údaje člena ${c.meno}? Meno, e-mail, telefón a poznámky sa nevratne odstránia. Platby a vstupy ostanú bez mena (zákon o účtovníctve, štatistiky).`, "Vymazať údaje")) akcia("clen.anonymizovat", { id: c.id }) };
AKC.clenMore = () => { P.f.climit = (P.f.climit || 50) + 100; $("#clT").innerHTML = clenTab() };

/* ---------- zoznam členov ---------- */
function clenFilter() {
  const f = P.f.cstav || "", q = bezD(P.f.cq || ""), s = P.f.csort || "meno";
  let L = P.g.clenovia.filter(c => !f || (f === "riziko" ? c._r.s >= 60 : f === "app" ? c.zdroj === "app" : f === "aktivny" ? aktivny(c) : c._s === f));
  if (q) L = L.filter(c => bezD(c.meno + " " + c.email + " " + c.kod + " " + c.tel + " " + (c.karta || "") + " " + c.tagy.join(" ")).includes(q));
  const S = { meno: (a, b) => a.meno.localeCompare(b.meno, "sk"), do: (a, b) => (a.do || "").localeCompare(b.do || ""), riziko: (a, b) => b._r.s - a._r.s, navstevy: (a, b) => b._n30 - a._n30, od: (a, b) => b.od.localeCompare(a.od) };
  return L.sort(S[s]);
}
function clenTab() {
  const L = clenFilter(), lim = P.f.climit || 50;
  return tabulka(["Člen", "Permanentka", "Platí do", "Stav", "Návštevy 30 d", "Posledná návšteva", "Zdroj", "Riziko odchodu"], L.slice(0, lim).map(c => {
    const zd = c.do ? rozdiel(P.dnes, c.do) : null;
    return `<tr class="klik" data-go="clenovia/${c.id}"><td><span class="cl">${av(c.meno, 32)}<span><b>${esc(c.meno)}</b><small class="mu">${esc(c.email || c.kod)}</small></span></span></td><td>${esc(c.planN || "–")}${c.vstupyZost != null ? `<div class="mu sm">zostáva ${c.vstupyZost} vstupov</div>` : ""}</td>
     <td>${dmy(c.do)}${zd != null && zd >= 0 && zd <= 30 ? `<div class="mu sm">o ${zd} ${tvar(zd, "deň", "dni", "dní")}</div>` : ""}</td><td>${pill(c._s)}</td><td>${c._n30}</td><td>${c._posl ? casPred(c._posl) : "–"}</td><td><span class="pill ${ZDROJ[c.zdroj]?.[1] || "mu"}">${ZDROJ[c.zdroj]?.[0] || esc(c.zdroj)}</span></td><td>${aktivny(c) ? rizPill(c._r) : "–"}</td></tr>`;
  }), { prazdne: "Nikto nevyhovuje filtru." }) + (L.length > lim ? `<div class="more"><button class="btn g" data-a="clenMore">Zobraziť ďalších (${cis(L.length - lim)})</button></div>` : `<p class="mu sm" style="text-align:center">${cis(L.length)} ${tvar(L.length, "člen", "členovia", "členov")}</p>`);
}
VIEWS.clenovia = {
  t: "Členovia",
  h(id) {
    if (id) return clenDetail(id);
    const C = P.g.clenovia, n = s => C.filter(c => c._s === s).length, nov = C.filter(c => c.od >= plusDni(P.dnes, -30)).length;
    return hlava("Členovia", "Databáza ľudí, ktorí k vám chodia – permanentky, návštevy a riziko odchodu.", `<a class="btn g" href="/api/portal/export/clenovia.csv" download>${IKO.dl}Export (Excel)</a>` + tlac("Nový člen", "clenNovy", { ic: "plus" }))
      + `<div class="kpis">${kpi("V databáze", cis(C.length), `+${nov} nových za 30 dní`)}${kpi("Aktívni", cis(P.aktivni), pct(P.aktivni / Math.max(1, C.length) * 100) + " z databázy", { go: "clenovia?aktivny" })}${kpi("Končia do 7 dní", cis(n("konci")), "príležitosť na predĺženie", { go: "clenovia?konci", cls: n("konci") ? "warn" : "" })}${kpi("Vysoké riziko odchodu", cis(C.filter(c => c._r.s >= 60).length), "dlho neprišli", { go: "clenovia?riziko" })}${kpi("Z appky NEXUS", cis(C.filter(c => c.zdroj === "app").length), "registrovaní cez mobil", { go: "clenovia?app" })}</div>`
      + `<section class="card"><div class="filt"><div class="srch">${IKO.hladaj}<input id="cq" placeholder="Hľadať meno, e-mail, kód, štítok…" value="${esc(P.f.cq || "")}" aria-label="Hľadať člena"></div>
         <select id="csort" aria-label="Zoradiť">${[["meno", "Podľa mena"], ["do", "Podľa konca permanentky"], ["riziko", "Podľa rizika odchodu"], ["navstevy", "Podľa návštev"], ["od", "Najnovší"]].map(([v, t]) => `<option value="${v}" ${P.f.csort === v ? "selected" : ""}>${t}</option>`).join("")}</select></div>
       ${chips("cstav", [["", "Všetci", C.length], ["aktivny", "Aktívni", P.aktivni], ["konci", "Končia", n("konci")], ["expirovany", "Expirovaní", n("expirovany")], ["zmrazeny", "Zmrazení", n("zmrazeny")], ["riziko", "Riziko odchodu", C.filter(c => c._r.s >= 60).length], ["app", "Z appky", C.filter(c => c.zdroj === "app").length]], P.f.cstav || "")}
       <div id="clT">${clenTab()}</div></section>`;
  },
  po(id) {
    if (id) return clenNavstevy(id);
    $("#cq").oninput = e => { P.f.cq = e.target.value; P.f.climit = 50; $("#clT").innerHTML = clenTab() };
    $("#csort").onchange = e => { P.f.csort = e.target.value; $("#clT").innerHTML = clenTab() };
  }
};

/* ---------- detail člena ---------- */
function clenDetail(id) {
  const c = P.cl.get(id); if (!c) return prazdne("Člen neexistuje. <a data-go='clenovia'>Späť na zoznam</a>");
  const T = (P.g.tx || []).filter(t => t.clen === id).sort((a, b) => b.t - a.t), ltv = sum(T.map(t => t.suma)), zd = c.do ? rozdiel(P.dnes, c.do) : null, vek = c.nar ? +P.dnes.slice(0, 4) - c.nar : null;
  const mesOd = Math.max(1, Math.round(rozdiel(c.od, P.dnes) / 30.4)), r = c._r;
  return `<button class="bk" data-go="clenovia">‹ Členovia</button>`
    + `<section class="card prof"><div class="pr1">${av(c.meno, 64)}<div><h1>${esc(c.meno)} ${pill(c._s)}</h1><p class="mu">${[c.email, c.tel, vek ? vek + " r." : "", `člen od ${dmy(c.od)}`].filter(Boolean).map(esc).join(" · ")}</p>
       <div class="tags"><span class="pill ${ZDROJ[c.zdroj]?.[1] || "mu"}">${ZDROJ[c.zdroj]?.[0] || esc(c.zdroj)}</span><span class="kod">${esc(c.kod)}</span><span class="pill ${c.qr ? "ok" : "mu"}">${c.qr ? "Telefón spárovaný" : "Telefón nespárovaný"}</span>${c.karta ? `<span class="kod">Karta ${esc(c.karta)}</span>` : ""}${c.tagy.map(t => `<span class="tag">${esc(t)}</span>`).join("")}</div></div></div>
     <div class="pa">${tlac("Predať permanentku", "clenPredaj", { id })}${smie("recepcia") && aktivny(c) ? tlac("Pípnuť vstup", "clenVstup", { id, cls: "g" }) : ""}${c.zmraz ? tlac("Rozmraziť", "clenRozmraz", { id, cls: "g" }) : aktivny(c) ? tlac("Zmraziť", "clenZmraz", { id, cls: "g" }) : ""}${smie("recepcia") ? tlac("Spárovať telefón", "clenPar", { id, cls: "g" }) + (c.qr ? tlac("Zablokovať telefón", "clenBlok", { id, cls: "g dng", title: "Stratený alebo ukradnutý telefón" }) : "") : ""}${tlac("Upraviť", "clenUpr", { id, cls: "g" })}</div></section>`
    + `<div class="kpis">${kpi("Permanentka", esc(c.planN || "žiadna"), c.do ? `platí do ${dmy(c.do)}${zd >= 0 ? ` · ešte ${zd} ${tvar(zd, "deň", "dni", "dní")}` : ` · vypršala pred ${-zd} dňami`}${c.vstupyZost != null ? ` · ${c.vstupyZost} vstupov` : ""}${c.zmraz ? ` · zmrazená do ${dmy(c.zmraz.do)}` : ""}` : "")}
      ${kpi("Návštevy za 30 dní", cis(c._n30), c._posl ? `posledná ${casPred(c._posl)}` : "zatiaľ žiadna")}
      ${kpi("Riziko odchodu", aktivny(c) ? `${r.s}<small> / 100</small>` : "–", r.d.length ? esc(r.d.join(", ")) : aktivny(c) ? "chodí pravidelne 👍" : "", { extra: aktivny(c) ? bar(r.s, r.s >= 60 ? "no" : r.s >= 30 ? "wa" : "ok") : "" })}
      ${P.g.tx ? kpi("Hodnota člena (LTV)", eur(ltv), `${T.length} ${tvar(T.length, "platba", "platby", "platieb")} · ${mesOd} mes. · ${eur(ltv / mesOd)} / mes.`) : ""}</div>`
    + `<div class="g21">${karta("Návštevy (posledných 20 týždňov)", `<div id="clV">${prazdne("Načítavam…", "⏳")}</div>`)}${karta("Ochrana údajov (GDPR)", `<p class="mu sm">Na žiadosť člena mu pošlite jeho údaje alebo ich vymažte. ${c.anon ? `Údaje boli anonymizované ${dmy(c.anon)}.` : ""}</p><div class="pa">${tlac("Export údajov člena", "clenGdprExport", { id, cls: "g sm2", ic: "dl" })}${c.anon ? "" : tlac("Vymazať osobné údaje", "clenGdprVymaz", { id, cls: "g dng sm2" })}</div>`)}${karta("Poznámka", c.pozn ? `<p style="white-space:pre-wrap">${esc(c.pozn)}</p>` : '<p class="mu">Bez poznámky. Pridáte ju cez „Upraviť“.</p>')}</div>`
    + (P.g.tx ? karta("Platby", tabulka(["Dátum", "Položka", "Kanál", "Platba", "Suma €"], T.map(t => `<tr><td>${dmy(t.d)}</td><td>${esc(t.popis)}</td><td>${t.kanal === "app" ? "📱 Appka" : esc(t.kanal || "–")}</td><td>${esc(PLATBA[t.platba] || t.platba || "–")}</td><td class="r"><b>${eur2(t.suma)}</b></td></tr>`), { prazdne: "Zatiaľ žiadne platby (alebo staršie ako 15 mesiacov)." })) : "");
}
const PLATBA = { karta: "Karta", hotovost: "Hotovosť", prevod: "Prevod", applepay: "Apple Pay", googlepay: "Google Pay" };
// kalendár návštev: stĺpce = týždne, riadky = dni
async function clenNavstevy(id) {
  let V; try { V = (await api("/api/portal/clen?id=" + encodeURIComponent(id))).vstupy } catch (e) { return }
  const dni = new Set(V.map(v => iso(v[0]))), start = plusDni(P.dnes, -(wd(P.dnes) + 7 * 19)), W = 20;
  let h = '<div class="kal">';
  for (let d = 0; d < 7; d++) { h += `<span class="kd">${d % 2 ? "" : DN[d]}</span>`; for (let w = 0; w < W; w++) { const x = plusDni(start, w * 7 + d); h += `<span class="kc ${dni.has(x) ? "on" : ""} ${x > P.dnes ? "fut" : ""}" data-tt="${esc(`<b>${DN[d]} ${dmy(x)}</b><div>${dni.has(x) ? "bol vo fitku" : "nebol"}</div>`)}"></span>` } }
  const el = $("#clV"); if (el) el.innerHTML = h + `</div><p class="mu sm">Spolu ${V.length} ${tvar(V.length, "návšteva", "návštevy", "návštev")} · priemerne ${cis1(V.length / 21.4)} týždenne · priemerná dĺžka ${cis(avg(V.filter(v => v[1]).map(v => (v[1] - v[0]) / 6e4)))} min</p>`;
}

/* ============================================================
   PERMANENTKY A CENNÍK
   ============================================================ */
const TYP = { mesacna: "Mesačná", rocna: "Ročná", vstupova: "Vstupová", vstup: "Jednorazová", ina: "Iná" };
function formPlan(p = {}) {
  formular(p.id ? "Upraviť permanentku" : "Nová permanentka", [
    { k: "n", l: "Názov", v: p.n, req: true, ph: "napr. Mesačná Premium" }, { k: "cena", l: "Cena (€)", t: "number", v: p.cena, min: 0, step: "0.01", req: true, pol: 1 }, { k: "typ", l: "Typ", t: "select", v: p.typ, o: Object.entries(TYP), pol: 1 },
    { k: "dni", l: "Platnosť (dni)", t: "number", v: p.dni || 30, min: 1, max: 730, pol: 1 }, { k: "vstupy", l: "Počet vstupov (0 = neobmedzene)", t: "number", v: p.vstupy || 0, min: 0, pol: 1 },
    { k: "popis", l: "Popis pre cvičencov", t: "textarea", v: p.popis }, { k: "app", l: "Predávať v appke NEXUS", t: "check", v: p.id ? p.app : true }, { k: "hot", l: "Odporúčaná (zvýraznená v appke)", t: "check", v: p.hot }, { k: "aktivny", l: "V predaji", t: "check", v: p.id ? p.aktivny : true }
  ], formAkcia("plan.ulozit", { id: p.id }), { uvod: p.id ? "Zmena ceny sa okamžite prejaví v appke NEXUS. Kto už má permanentku, platí ďalej starú cenu až do konca." : "", ...(p.id ? { zmaz: () => akcia("plan.zmazat", { id: p.id }), zmazOtazka: "Zmazať permanentku? Ak ju už niekto kúpil, len sa stiahne z predaja." } : {}) });
}
AKC.plan = el => formPlan(P.pl.get(el.dataset.id) || {});
function formKod(k = {}) {
  formular(k.id ? "Upraviť zľavový kód" : "Nový zľavový kód", [{ k: "kod", l: "Kód", v: k.kod, req: true, ph: "napr. LETO2027" }, { k: "zlava", l: "Zľava (%)", t: "number", v: k.zlava || 10, min: 1, max: 100, pol: 1 }, { k: "max", l: "Max. použití (0 = bez limitu)", t: "number", v: k.max || 0, min: 0, pol: 1 }, { k: "do", l: "Platí do (nepovinné)", t: "date", v: k.do }],
    formAkcia("kod.ulozit", { id: k.id }), k.id ? { zmaz: () => akcia("kod.zmazat", { id: k.id }) } : {});
}
AKC.kod = el => formKod(P.g.kody.find(k => k.id === el.dataset.id) || {});
VIEWS.cennik = {
  t: "Permanentky a cenník",
  h() {
    const g = P.g, od30 = plusDni(P.dnes, -30), T = (g.tx || []).filter(t => t.kat === "Permanentky" && t.d >= od30);
    const karty = g.plany.slice().sort((a, b) => b.aktivny - a.aktivny || a.cena - b.cena).map(p => {
      const t = T.filter(t => t.plan === p.id), na = g.clenovia ? g.clenovia.filter(c => c.planId === p.id && aktivny(c)).length : 0;
      return `<div class="card plan ${p.hot ? "hot" : ""} ${p.aktivny ? "" : "off"}">${p.hot ? '<span class="rib">Odporúčaná</span>' : ""}<div class="mu sm">${TYP[p.typ] || ""}${p.vstupy ? ` · ${p.vstupy} ${tvar(p.vstupy, "vstup", "vstupy", "vstupov")}` : ""} · ${p.dni} ${tvar(p.dni, "deň", "dni", "dní")}</div><h3>${esc(p.n)}</h3>
        <div class="cena">${eur2(p.cena)}${!p.vstupy && p.dni >= 60 ? `<small> · ${eur2(p.cena / Math.round(p.dni / 30))} / mes.</small>` : ""}</div><p class="mu sm">${esc(p.popis || "")}</p>
        <div class="tags">${p.aktivny ? "" : '<span class="pill no">Stiahnutá z predaja</span>'}${p.app && p.aktivny ? '<span class="pill in">📱 V appke</span>' : ""}</div>
        <div class="pst"><div><b>${cis(na)}</b><span class="mu sm">aktívnych</span></div><div><b>${t.length}</b><span class="mu sm">predaj 30 d</span></div>${g.tx ? `<div><b>${eur(sum(t.map(x => x.suma)))}</b><span class="mu sm">tržba 30 d</span></div>` : ""}</div>
        <button class="btn g" data-a="plan" data-id="${p.id}">Upraviť cenu a podmienky</button></div>`;
    }).join("");
    const H = g.cenyHist.slice().sort((a, b) => b.t - a.t);
    return hlava("Permanentky a cenník", "Ceny, ktoré tu nastavíte, uvidia cvičenci hneď v appke NEXUS.", tlac("AI cenový poradca", "aiCena", { cls: "g", ic: "ai" }) + tlac("Nová permanentka", "plan", { ic: "plus" }))
      + `<div class="appnote card">${IKO.app}<div><b>Prepojené s appkou NEXUS</b><p class="mu sm">Cenník v appke sa načítava z portálu. Nákup z appky je objednávka – po potvrdení platby na recepcii začne permanentka platiť a zapíše sa do Financií.</p></div></div>`
      + `<div class="plany">${karty}</div>`
      + `<div class="g21">${karta("Simulátor ceny „čo ak“", simHTML(), { sub: "Odhad, ako zmena ceny ovplyvní počet členov a mesačný príjem (podľa cenovej citlivosti zákazníkov)." })}
         ${karta("Zľavové kódy", tabulka(["Kód", "Zľava", "Použité", "Platí do", ""], g.kody.map(k => { const ok = (!k.do || k.do >= P.dnes) && (!k.max || k.pouz < k.max); return `<tr><td><span class="kod">${esc(k.kod)}</span></td><td>−${k.zlava} %</td><td>${k.pouz}${k.max ? " / " + k.max : ""}</td><td>${k.do ? dmy(k.do) : "bez obmedzenia"} ${ok ? "" : '<span class="pill no">Neplatný</span>'}</td><td class="r"><button class="btn g sm2" data-a="kod" data-id="${k.id}">Upraviť</button></td></tr>` }), { prazdne: "Zatiaľ žiadne kódy." }), { r: tlac("Nový kód", "kod", { cls: "g sm2", ic: "plus" }), sub: "Uplatnia sa pri predaji na recepcii." })}</div>`
      + karta("História zmien cien", tabulka(["Dátum", "Permanentka", "Pôvodná cena", "Nová cena", "Zmena", "Zmenil"], H.map(x => `<tr><td>${dmy(iso(x.t))}</td><td>${esc(x.n)}</td><td>${eur2(x.stara)}</td><td><b>${eur2(x.nova)}</b></td><td>${trend(x.nova, x.stara)}</td><td>${esc(x.u)}</td></tr>`), { prazdne: "Ceny sa zatiaľ nemenili." }));
  },
  po() { const f = $("#sim"); if (f) { f.oninput = simPrepocet; simPrepocet() } }
};
function simHTML() {
  const L = P.g.plany.filter(p => p.aktivny && p.typ !== "vstup");
  return `<form id="sim" class="sim" onsubmit="return false"><div class="fg"><div class="fp"><label for="simP">Permanentka</label><select id="simP">${L.map(p => `<option value="${p.id}" ${p.hot ? "selected" : ""}>${esc(p.n)} (${eur2(p.cena)})</option>`).join("")}</select></div>
    <div class="fp"><label for="simX">Zmena ceny: <b id="simXv"></b></label><input type="range" id="simX" min="-30" max="30" step="1" value="10"></div>
    <div class="fp"><label for="simE">Citlivosť zákazníkov na cenu</label><select id="simE"><option value="-0.4">Nízka (lojálni, unikátne fitko)</option><option value="-0.8" selected>Stredná (bežné fitko)</option><option value="-1.4">Vysoká (veľa konkurencie v okolí)</option></select></div></div><div id="simV"></div></form>`;
}
function simPrepocet() {
  const p = P.pl.get($("#simP").value), x = +$("#simX").value / 100, e = +$("#simE").value; if (!p) return;
  const N = P.g.clenovia ? P.g.clenovia.filter(c => c.planId === p.id && aktivny(c)).length : 0, k = 30 / Math.max(30, p.dni);
  const N2 = Math.max(0, Math.round(N * (1 + e * x))), c2 = r2(p.cena * (1 + x)), R = N * p.cena * k, R2 = N2 * c2 * k, d = R2 - R;
  $("#simXv").textContent = (x > 0 ? "+" : "") + Math.round(x * 100) + " %";
  $("#simV").innerHTML = `<div class="simr"><div><span class="mu sm">Nová cena</span><b>${eur2(c2)}</b></div><div><span class="mu sm">Členov na permanentke</span><b>${cis(N)} → ${cis(N2)}</b></div><div><span class="mu sm">Mesačný príjem</span><b>${eur(R)} → ${eur(R2)}</b></div><div class="${d >= 0 ? "ok" : "bad"}"><span class="mu sm">Rozdiel za rok</span><b>${d >= 0 ? "+" : ""}${eur(d * 12)}</b></div></div>
   <p class="mu sm">Pri citlivosti ${-e} odíde (alebo pribudne) ${cis1(Math.abs(e))} % členov za každé 1 % zmeny ceny. Je to odhad – ukáže smer, nie presné číslo.</p>`;
}
