/* ============================================================
   PREDPLATNÉ NEXUS (len majiteľ) – balík podľa návštevnosti, pobočky, platba, karty, faktúry
   Cena sa počíta rovnako ako na webstránke (cennik-nexus.js). Platby sú ukážkové.
   ============================================================ */
const PSTAV = { aktivne: ["Aktívne", "ok"], skusobne: ["Skúšobné obdobie", "in"], neuhradene: ["Neuhradené", "no"], zrusene: ["Zrušené", "mu"] };
// pridanie karty: celé číslo a CVC zostanú v prehliadači (kartaCitaj z web.js)
AKC.kartaNova = () => {
  const d = $("#dlg");
  d.innerHTML = `<form class="dlgf" id="kf"><div class="dhd"><h3>Pridať platobnú kartu</h3><button type="button" class="x" data-zavri aria-label="Zavrieť">✕</button></div>${kartaPolia()}<div class="fchyba" role="alert"></div><div class="dft"><span style="flex:1"></span><button type="button" class="btn g" data-zavri>Zrušiť</button><button class="btn">Uložiť kartu</button></div></form>`;
  $$("[data-zavri]", d).forEach(b => b.onclick = () => d.close());
  $("#kf").onsubmit = async e => { e.preventDefault(); try { await formAkcia("karta.pridat")(kartaCitaj()); d.close() } catch (err) { $(".fchyba", d).textContent = err.message } };
  d.showModal(); $("#kcis").focus();
};
AKC.kartaDef = el => akcia("karta.predvolit", { id: el.dataset.id });
AKC.kartaDel = async el => { if (await potvrd("Odstrániť túto kartu?", "Odstrániť")) akcia("karta.zmazat", { id: el.dataset.id }) };
AKC.wallet = el => akcia("wallet.nastavit", { wallet: el.dataset.v });
AKC.predObd = el => akcia("predplatne.obdobie", { obdobie: el.dataset.v });
AKC.predAuto = el => akcia("predplatne.auto", { auto: el.dataset.v === "1" });
AKC.predZaplat = async () => { const F = P.g.firma, z = F.predplatne.obdobie === "rocne" ? F.rocne.platba : F.vypocet.mesacne; if (await potvrd(`Zaplatiť ${eur2(NEXUS_CENNIK.sDph(z))} (${eur2(z)} + DPH ${NEXUS_CENNIK.DPH * 100} %) predvolenou kartou?`, "Zaplatiť")) akcia("predplatne.zaplatit") };
// zrušenie predplatného: ešte pred potvrdením ukáže, koľko peňazí sa vráti (Podmienky vrátenia peňazí)
AKC.predZrus = () => {
  const Z = P.g.firma.zrusenie || {};
  formular("Zrušiť predplatné", [{ k: "dovod", l: "Prečo odchádzate? (nepovinné – pomôže nám zlepšiť sa)", t: "textarea" }],
    async v => { await formAkcia("predplatne.zrusit")(v) },
    { spat: "Ponechať predplatné", ok: Z.suma > 0 ? `Zrušiť a vrátiť ${eur2(Z.suma)}` : "Zrušiť predplatné", uvod: `<b>${esc(Z.text || "")}</b><br>${Z.suma > 0 ? `Na kartu vám vrátime <b>${eur2(Z.suma)}</b> do 14 dní a vystavíme dobropis.` : "Peniaze sa nevracajú."} Predplatné platí do <b>${dmy(Z.koniec)}</b>. Za zrušenie nič neplatíte. Dáta si môžete exportovať ešte 30 dní po skončení. <a href="#/pravne/vratenie-penazi">Podmienky vrátenia peňazí</a>` });
};
AKC.firmaUdaje = () => { const F = P.g.firma; formular("Fakturačné údaje", [{ k: "nazov", l: "Názov firmy", v: F.nazov }, { k: "ico", l: "IČO", v: F.ico, pol: 1 }, { k: "dic", l: "DIČ", v: F.dic, pol: 1 }, { k: "adresa", l: "Adresa", v: F.adresa }], formAkcia("firma.ulozit")) };
AKC.pobocka = () => {
  const F = P.g.fitka || [];
  formular("Pridať pobočku (ďalšie fitko)", [{ k: "nazov", l: "Názov fitka", req: true, ph: "napr. NEXUS Gym Prešov" }, { k: "mesto", l: "Mesto", pol: 1 }, { k: "nav", l: "Návštevnosť (ľudí za deň)", t: "number", v: 100, min: 1, req: true, pol: 1 }, { k: "kapacita", l: "Kapacita (ľudí naraz)", t: "number", v: 80, min: 5, pol: 1 }, { k: "demo", l: "Naplniť ukážkovými dátami", t: "check" }],
    async v => { await formAkcia("fitko.pridat")(v); },
    { ok: "Pridať a zaplatiť rozdiel", uvod: '<div id="pobN"></div>', po: f => { const n = () => { const nav = +f.elements.nav.value || 0, a = NEXUS_CENNIK.vypocet(F, P.g.firma.predplatne.obdobie), b = NEXUS_CENNIK.vypocet([...F, { nav }], P.g.firma.predplatne.obdobie);
      const Pr = P.g.firma.predplatne, dni = Pr.stav === "aktivne" && Pr.do > P.dnes ? rozdiel(P.dnes, Pr.do) : 0;
      const dopl = Math.max(0, Pr.obdobie === "rocne" ? (b.mesacne - a.mesacne) * NEXUS_CENNIK.MESIACE_ROCNE * dni / 365 : (b.mesacne - a.mesacne) * dni / 30);
      $("#pobN").innerHTML = `Nová cena predplatného: <b>${eur2(b.mesacne)}</b> bez DPH mesačne (teraz ${eur2(a.mesacne)})${b.zlava ? ` · zľava za sieť −${b.zlava * 100} %` : ""}.<br>${dopl ? `Dnes doplatíte <b>${eur2(NEXUS_CENNIK.sDph(dopl))}</b> s DPH za zvyšných ${dni} dní obdobia.` : "Dnes nič nedoplácate – nová cena platí od ďalšej platby."}` }; f.oninput = n; n() } });
};
// faktúra na tlač (otvorí sa v novom okne)
AKC.faktura = el => {
  const f = P.g.firma.faktury.find(x => x.id === el.dataset.id), F = P.g.firma, w = open("", "_blank");
  if (!w) return toast("Prehliadač zablokoval nové okno", "bad");
  w.document.write(`<!doctype html><html lang="sk"><meta charset="utf-8"><title>Faktúra ${esc(f.cislo)}</title><style>body{font:14px/1.5 system-ui,sans-serif;max-width:720px;margin:40px auto;padding:0 20px;color:#111}h1{font-size:22px;margin:0}table{width:100%;border-collapse:collapse;margin:24px 0}td,th{padding:8px;border-bottom:1px solid #ddd;text-align:left}.r{text-align:right}.mu{color:#666;font-size:12px}.g{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:20px}</style>
   <h1>${f.typ === "dobropis" ? "Dobropis" : "Faktúra"} ${esc(f.cislo)}</h1><div class="mu">Ukážková faktúra – projekt SOČ, nejde o daňový doklad</div>
   <div class="g"><div><b>Dodávateľ</b><br>NEXUS – fitness platforma<br><span class="mu">projekt SOČ</span></div><div><b>Odberateľ</b><br>${esc(F.nazov || P.ja.meno)}<br>${F.ico ? "IČO: " + esc(F.ico) + "<br>" : ""}${F.dic ? "DIČ: " + esc(F.dic) + "<br>" : ""}${esc(F.adresa || "")}</div></div>
   <p>Dátum vystavenia a úhrady: ${dmy(f.d)} · Spôsob úhrady: ${esc(f.platba)} · Stav: ${esc(f.stav)}</p>
   <table><tr><th>Položka</th><th class="r">Základ</th><th class="r">DPH ${f.sadzba != null ? Math.round(f.sadzba * 100) + " %" : ""}</th><th class="r">Spolu</th></tr><tr><td>${esc(f.popis)}</td><td class="r">${f.zaklad != null ? eur2(f.zaklad) : "–"}</td><td class="r">${f.dph != null ? eur2(f.dph) : "–"}</td><td class="r">${eur2(f.suma)}</td></tr><tr><th colspan="3">${f.typ === "dobropis" ? "Vrátime" : "Uhradené"}</th><th class="r">${eur2(Math.abs(f.suma))}</th></tr></table><script>print()<\/script></html>`);
  w.document.close();
};
VIEWS.predplatne = {
  t: "Predplatné",
  h() {
    const F = P.g.firma; if (!F) return hlava("Predplatné NEXUS") + karta("Len pre majiteľa", "<p class='mu'>Predplatné spravuje majiteľ účtu.</p>");
    const Pr = F.predplatne, v = F.vypocet, R = F.rocne, [st, sc] = PSTAV[Pr.stav] || PSTAV.aktivne, fit = P.g.fitka || [], k = F.karty, def = k.find(x => x.def);
    const dni = Pr.do ? rozdiel(P.dnes, Pr.do) : 0, rocne = Pr.obdobie === "rocne";
    const upoz = Pr.stav === "skusobne" ? `<div class="card banner in">${IKO.predplatne}<div><b>Skúšobné obdobie ${dni >= 0 ? `ešte ${dni} ${tvar(dni, "deň", "dni", "dní")}` : "skončilo"}</b><p class="mu sm">Aktivujte predplatné, aby portál aj appka členov fungovali ďalej bez prerušenia.</p></div>${k.length || F.wallet ? tlac("Aktivovať a zaplatiť", "predZaplat") : tlac("Pridať kartu", "kartaNova")}</div>`
      : Pr.stav === "neuhradene" ? `<div class="card banner no">${IKO.pozor}<div><b>Platba neprešla</b><p class="mu sm">Skontrolujte kartu a zaplaťte, inak sa predplatné preruší.</p></div>${tlac("Zaplatiť teraz", "predZaplat")}</div>`
      : !Pr.auto ? (Pr.stav === "zrusene" // skončené → len platba s potvrdením sumy, zrušené s plynúcim obdobím → stačí zapnúť automatickú platbu
        ? `<div class="card banner in">${IKO.predplatne}<div><b>Predplatné skončilo</b><p class="mu sm">Nič sa už nestrhne. Ak chcete pokračovať, zaplaťte ďalšie obdobie – suma sa zobrazí pred platbou.</p></div>${tlac("Obnoviť a zaplatiť", "predZaplat", { cls: "g" })}</div>`
        : `<div class="card banner in">${IKO.predplatne}<div><b>Predplatné je zrušené – platí do ${dmy(Pr.do)}</b><p class="mu sm">Nič sa už nestrhne. Rozmysleli ste si to? Automatickú platbu môžete znova zapnúť.</p></div>${tlac("Obnoviť", "predAuto", { cls: "g" }).replace('data-a="predAuto"', 'data-a="predAuto" data-v="1"')}</div>`)
      : Pr.stav === "aktivne" && dni >= 0 && dni <= 7 ? `<div class="card banner in">${IKO.predplatne}<div><b>Predplatné sa automaticky obnoví ${dmy(Pr.do)}</b><p class="mu sm">Strhneme ${eur2(NEXUS_CENNIK.sDph(rocne ? R.platba : v.mesacne))} s DPH z predvolenej platobnej metódy. Ak nechcete pokračovať, zrušte ho pred týmto dátumom.</p></div>${tlac("Zrušiť predplatné", "predZrus", { cls: "g" })}</div>` : "";
    return hlava("Predplatné NEXUS", "Platíte podľa návštevnosti – koľko ľudí k vám priemerne denne príde. S turniketom NEXUS sa počíta sama zo skutočných vstupov za posledných 28 dní. Všetky funkcie sú v cene.")
      + upoz
      + `<div class="kpis">${kpi("Stav", `<span class="pill ${sc}">${st}</span>`, Pr.do ? (Pr.auto && Pr.stav !== "skusobne" ? `ďalšia platba ${dmy(Pr.do)}` : `platí do ${dmy(Pr.do)}`) : "")}${kpi("Mesačne bez DPH", eur2(rocne ? R.mesacneEfektivne : v.mesacne), rocne ? `platba ${eur2(R.platbaSDph)} s DPH ročne` : `platba ${eur2(v.platbaSDph)} s DPH mesačne`)}${kpi("Za 1 návštevu", centy(v.naNavstevu), `${cis(v.nav)} ľudí denne v ${fit.length} ${tvar(fit.length, "fitku", "fitkách", "fitkách")}`)}${kpi("Platobná metóda", def ? `${esc(def.brand)} •••• ${esc(def.l4)}` : F.wallet ? (F.wallet === "applepay" ? "Apple Pay" : "Google Pay") : "žiadna", def ? `platnosť ${esc(def.exp)}` : "", { cls: def || F.wallet ? "" : "warn" })}</div>`
      + `<div class="g21">${karta("Vaše fitká a balíky", tabulka(["Fitko", "Mesto", "Návštevnosť", "Balík", "Cena / mes. €"], fit.map((f, i) => `<tr><td><b>${esc(f.nazov)}</b>${f.id === P.g.id ? ' <span class="pill in">otvorené</span>' : ""}</td><td>${esc(f.mesto || "–")}</td><td>${cis(f.nav)} ľudí / deň<small class="mu" style="display:block">${f.navZdroj === "turniket" ? "podľa turniketu (28 dní)" : "váš odhad"}</small></td><td>${f.balik}</td><td class="r">${eur(f.cena)}</td></tr>`),
          { foot: `<tfoot>${v.zlava ? `<tr><td colspan="4">Zľava za sieť (${fit.length} fitká)</td><td class="r ok">−${v.zlava * 100} %</td></tr>` : ""}<tr><td colspan="4">Spolu mesačne bez DPH</td><td class="r">${eur2(v.mesacne)}</td></tr><tr><td colspan="4">S DPH ${NEXUS_CENNIK.DPH * 100} %</td><td class="r">${eur2(NEXUS_CENNIK.sDph(v.mesacne))}</td></tr></tfoot>` }) + `<p class="mu sm">Návštevnosť sa počíta z vstupov cez turniket a recepciu NEXUS (priemer za posledných 28 dní). Kým fitko nemá 28 dní histórie, platí váš odhad – zmeníte ho v Nastavenia → Profil fitka. Pobočky prepínate vľavo hore.</p>`, { r: tlac("Pridať pobočku", "pobocka", { cls: "g sm2", ic: "plus" }) })}
        ${karta("Platba", `<div class="seg2" role="tablist"><button class="${!rocne ? "on" : ""}" data-a="predObd" data-v="mesacne">Mesačne · ${eur2(v.mesacne)}</button><button class="${rocne ? "on" : ""}" data-a="predObd" data-v="rocne">Ročne · ${eur2(R.platba)} <em>−${eur(R.usporaRok)}</em></button></div><p class="mu sm">Ceny bez DPH. DPH ${NEXUS_CENNIK.DPH * 100} % sa pripočíta pri platbe.</p>
          <ul class="lst"><li><span>Automatická platba<small class="mu">${Pr.auto ? "strhne sa z predvolenej karty v deň platby" : `predplatné skončí ${dmy(Pr.do)}`}</small></span>${Pr.auto ? tlac("Vypnúť", "predAuto", { cls: "g sm2" }).replace('data-a="predAuto"', 'data-a="predAuto" data-v="0"') : tlac("Zapnúť", "predAuto", { cls: "sm2" }).replace('data-a="predAuto"', 'data-a="predAuto" data-v="1"')}</li>
          <li><span>Zaplatiť vopred<small class="mu">predĺži predplatné o ${rocne ? "rok" : "mesiac"}</small></span>${tlac("Zaplatiť", "predZaplat", { cls: "g sm2" })}</li>
          ${Pr.auto && Pr.stav === "aktivne" ? `<li><span>Zrušiť predplatné<small class="mu">${esc(F.zrusenie?.text || "")}</small></span>${tlac("Zrušiť", "predZrus", { cls: "g dng sm2" })}</li>` : ""}</ul>
          <ul class="chk2">${NEXUS_CENNIK.BEZ_POPLATKOV.map(t => `<li>${ik('<path d="M5 12.5l4.5 4.5L19 7.5"/>')}<span>${t}</span></li>`).join("")}</ul>`, { sub: "Zmena obdobia platí od ďalšej platby." })}</div>`
      + `<div class="g2">${karta("Platobné karty", `<div class="grp">${k.map(c => `<div class="rw"><span><b>${esc(c.brand)} •••• ${esc(c.l4)}</b><small class="mu">platnosť ${esc(c.exp)}</small></span><span>${c.def ? '<span class="pill ok">Predvolená</span>' : `<button class="btn g sm2" data-a="kartaDef" data-id="${c.id}">Predvoliť</button>`} <button class="xb" data-a="kartaDel" data-id="${c.id}" aria-label="Odstrániť kartu">✕</button></span></div>`).join("") || '<div class="rw mu">Zatiaľ žiadna karta</div>'}</div>
          <div class="pa">${tlac("Pridať kartu", "kartaNova", { ic: "plus" })}${[["applepay", "Apple Pay"], ["googlepay", "Google Pay"]].map(([w, n]) => `<button class="btn g ${F.wallet === w ? "on2" : ""}" data-a="wallet" data-v="${F.wallet === w ? "" : w}">${F.wallet === w ? "✓ " : ""}${n}</button>`).join("")}</div><p class="mu sm">🔒 Ukladáme len značku a posledné 4 číslice. Platby sú ukážkové (v ostrej verzii platobná brána Stripe).</p>`)}
        ${karta("Fakturačné údaje", `<div class="grp">${[["Firma", F.nazov], ["IČO", F.ico], ["DIČ", F.dic], ["Adresa", F.adresa]].map(([a, b]) => `<div class="rw"><span class="mu">${a}</span><span>${esc(b || "–")}</span></div>`).join("")}</div>`, { r: tlac("Upraviť", "firmaUdaje", { cls: "g sm2" }) })}</div>`
      + karta("Faktúry a dobropisy", tabulka(["Číslo", "Dátum", "Položka", "Platba", "Bez DPH €", "S DPH €", ""], F.faktury.map(f => `<tr><td><span class="kod">${esc(f.cislo)}</span></td><td>${dmy(f.d)}</td><td>${esc(f.popis)}${f.typ === "dobropis" ? ` <span class="pill ok">${esc(f.stav)}</span>` : ""}</td><td>${esc(f.platba)}</td><td class="r">${f.zaklad != null ? eur2(f.zaklad) : "–"}</td><td class="r"><b>${eur2(f.suma)}</b></td><td class="r"><button class="btn g sm2" data-a="faktura" data-id="${f.id}">Zobraziť</button></td></tr>`), { prazdne: "Zatiaľ žiadne faktúry." }))
      + karta("Cenník balíkov", `<div class="g4w mini">${NEXUS_CENNIK.BALIKY.map(b => `<div class="card"><b>${b.n}</b><span class="mu sm">${b.do === Infinity ? "nad " + cis(b.od) : (b.od ? cis(b.od) + "–" : "do ") + cis(b.do)} ľudí denne</span><span>od ${eur(NEXUS_CENNIK.cenaFitka(b.od ? b.od + 1 : NEXUS_CENNIK.NAV_MIN))} / mes. bez DPH</span></div>`).join("")}</div><p class="mu sm">2–3 fitká −10 %, 4–9 −15 %, 10 a viac −20 %. Ročná platba = 10 mesiacov.</p>`);
  }
};

/* Prehľad: upozornenie na predplatné a „Začnite tu“ pre nové fitko bez členov */
function zaciatok() {
  let h = ""; const Pr = P.g.firma?.predplatne;
  if (Pr && (Pr.stav === "skusobne" || Pr.stav === "neuhradene")) h += `<div class="card banner ${Pr.stav === "neuhradene" ? "no" : "in"}">${IKO.predplatne}<div><b>${Pr.stav === "neuhradene" ? "Predplatné nie je uhradené" : `Skúšobné obdobie do ${dmy(Pr.do)}`}</b><p class="mu sm">Aktivujte predplatné NEXUS, aby portál aj appka členov fungovali bez prerušenia.</p></div>${tlac("Predplatné", "#predplatne")}</div>`;
  if (Pr && Pr.stav === "aktivne" && Pr.auto && Pr.do && rozdiel(P.dnes, Pr.do) <= 7) h += `<div class="card banner in">${IKO.predplatne}<div><b>Predplatné NEXUS sa automaticky obnoví ${dmy(Pr.do)}</b><p class="mu sm">Strhne sa ${eur2(NEXUS_CENNIK.sDph(Pr.obdobie === "rocne" ? P.g.firma.rocne.platba : P.g.firma.vypocet.mesacne))} s DPH. Zrušiť ho môžete kedykoľvek v Predplatnom.</p></div>${tlac("Predplatné", "#predplatne", { cls: "g" })}</div>`;
  if (P.g.clenovia && !P.g.clenovia.length && smie("import")) h += karta("Začnite tu 👋", `<div class="onb"><button class="card" data-go="import"><b>📥 Nahrať starú databázu</b><span class="mu sm">Členovia, permanentky a platby z Excelu alebo CSV</span></button><button class="card" data-a="clenNovy"><b>➕ Pridať prvého člena</b><span class="mu sm">Kód na vstup sa vytvorí sám</span></button>${smie("nastavenia") ? '<button class="card" data-a="demo"><b>🧪 Načítať ukážkové dáta</b><span class="mu sm">Vyskúšajte portál na vymyslenom fitku</span></button>' : ""}</div>`, { sub: "Vaše fitko je zatiaľ prázdne. Čo chcete urobiť ako prvé?" });
  return h;
}
