/* ============================================================
   MARKETING: záujemcovia (lead → člen), kampane do appky NEXUS a e-mailom
   NASTAVENIA: profil fitka, prepojenie s appkou, tím a prístupy, sadzby, účet, história zmien
   ============================================================ */
const LST = [["novy", "Nový"], ["kontakt", "Kontaktovaný"], ["skusobny", "Skúšobný tréning"], ["clen", "Stal sa členom"], ["strateny", "Stratený"]];
const CIEL = [["vsetci", "Všetci členovia"], ["aktivni", "Aktívni členovia"], ["konci", "Permanentka končí do 7 dní"], ["neaktivni", "Aktívni, ale 30 dní neprišli"], ["expirovani", "Bývalí členovia (expirovaní)"]];
const cielPocet = k => (P.g.clenovia || []).filter(c => k === "vsetci" || (k === "aktivni" && aktivny(c)) || (k === "konci" && c._s === "konci") || (k === "expirovani" && c._s === "expirovany") || (k === "neaktivni" && aktivny(c) && !c._n30)).length;
function formLead(l = {}) {
  formular(l.id ? "Upraviť záujemcu" : "Nový záujemca", [{ k: "meno", l: "Meno", v: l.meno, req: true }, { k: "kontakt", l: "Telefón alebo e-mail", v: l.kontakt }, { k: "zdroj", l: "Odkiaľ prišiel", t: "select", v: l.zdroj, o: ["Instagram", "Facebook", "Google", "Web", "Odporúčanie", "Leták", "Iné"].map(x => [x, x]), pol: 1 },
    { k: "stav", l: "Fáza", t: "select", v: l.stav || "novy", o: LST, pol: 1 }, { k: "pozn", l: "Poznámka", t: "textarea", v: l.pozn }], formAkcia("lead.ulozit", { id: l.id }), l.id ? { zmaz: () => akcia("lead.zmazat", { id: l.id }) } : {});
}
AKC.lead = el => formLead(P.g.leady.find(l => l.id === el.dataset.id) || {});
AKC.leadPosun = el => { const l = P.g.leady.find(l => l.id === el.dataset.id), i = LST.findIndex(x => x[0] === l.stav) + +el.dataset.k; if (LST[i]) akcia("lead.ulozit", { ...l, stav: LST[i][0] }, true) };
AKC.kampan = () => {
  const f = formular("Nová kampaň", [{ k: "n", l: "Nadpis", req: true, ph: "napr. Víkendová akcia" }, { k: "text", l: "Text správy", t: "textarea", req: true, ph: "Krátko a jasne – čo ponúkate a dokedy." },
    { k: "ciel", l: "Komu", t: "select", o: CIEL.map(([k, t]) => [k, `${t} (${cielPocet(k)})`]), pol: 1 }, { k: "kanal", l: "Kanál", t: "select", o: [["push", "Notifikácia v appke NEXUS"], ["email", "E-mail"]], pol: 1 }],
    formAkcia("kampan.odoslat"), { ok: "Odoslať", uvod: "Notifikácia pre všetkých alebo aktívnych členov sa týždeň zobrazuje v appke NEXUS (oznam fitka)." });
};
VIEWS.marketing = {
  t: "Marketing",
  h() {
    const L = P.g.leady, K = P.g.kampane.slice().sort((a, b) => b.t - a.t), konv = L.length ? L.filter(l => l.stav === "clen").length / L.filter(l => l.stav === "clen" || l.stav === "strateny").length * 100 || 0 : 0;
    const zdr = {}; L.forEach(l => zdr[l.zdroj] = (zdr[l.zdroj] || 0) + 1);
    return hlava("Marketing", "Záujemcovia o členstvo a hromadné správy členom cez appku NEXUS alebo e-mail.", tlac("Nový záujemca", "lead", { cls: "g", ic: "plus" }) + tlac("Nová kampaň", "kampan", { ic: "marketing" }))
      + `<div class="kpis">${kpi("Záujemcovia v procese", cis(L.filter(l => !["clen", "strateny"].includes(l.stav)).length))}${kpi("Úspešnosť", pct(konv), "zo záujemcov sa stali členmi")}${kpi("Odoslané kampane", cis(K.length), K[0] ? `posledná ${dmy(K[0].d)}` : "")}${kpi("Priemerné otvorenie", pct(K.length ? avg(K.map(k => k.poc ? k.otv / k.poc * 100 : 0)) : 0), "správ prečítaných")}</div>`
      + karta("Záujemcovia (od kontaktu po člena)", `<div class="kanban">${LST.map(([k, t], i) => { const X = L.filter(l => l.stav === k); return `<div class="kc2"><h4>${t} <em class="cnt">${X.length}</em></h4>${X.map(l => `<div class="ld"><button class="ldb" data-a="lead" data-id="${l.id}"><b>${esc(l.meno)}</b><span class="mu sm">${esc(l.kontakt)}</span><span class="sm"><span class="tag">${esc(l.zdroj)}</span> ${rozdiel(l.d, P.dnes) ? `pred ${rozdiel(l.d, P.dnes)} d` : "dnes"}</span>${l.pozn ? `<span class="mu sm">${esc(l.pozn)}</span>` : ""}</button><div class="ldn">${i ? `<button data-a="leadPosun" data-id="${l.id}" data-k="-1" aria-label="Späť">‹</button>` : "<span></span>"}${i < 4 ? `<button data-a="leadPosun" data-id="${l.id}" data-k="1" aria-label="Ďalej">›</button>` : ""}</div></div>`).join("") || '<p class="mu sm">–</p>'}</div>` }).join("")}</div>`, { sub: "Šípkami posúvate záujemcu do ďalšej fázy." })
      + `<div class="g21">${karta("Odoslané kampane", tabulka(["Dátum", "Kampaň", "Komu", "Kanál", "Príjemcov", "Otvorené"], K.map(k => `<tr><td class="nw">${dmy(k.d)}</td><td><b>${esc(k.n)}</b><div class="mu sm">${esc(k.text)}</div></td><td>${esc(CIEL.find(c => c[0] === k.ciel)?.[1] || k.ciel)}</td><td>${k.kanal === "push" ? "📱 Appka" : "✉️ E-mail"}</td><td class="r">${cis(k.poc)}</td><td>${k.poc ? pct(k.otv / k.poc * 100) : "–"}</td></tr>`), { prazdne: "Zatiaľ žiadne kampane." }))}
         ${karta("Odkiaľ prichádzajú záujemcovia", donut(Object.entries(zdr).sort((a, b) => b[1] - a[1]).map(([n, v], i) => ({ n, v, c: `var(--s${i % 8 + 1})` })), { fmt: v => cis(v), stred: cis(L.length), sub: "záujemcov" }))}</div>`;
  }
};

/* ============================================================
   NASTAVENIA
   ============================================================ */
AKC.fitko = () => { const g = P.g; formular("Profil fitka", [{ k: "nazov", l: "Názov fitka", v: g.nazov, req: true }, { k: "mesto", l: "Mesto", v: g.mesto, pol: 1 }, { k: "adresa", l: "Adresa", v: g.adresa, pol: 1 }, { k: "ico", l: "IČO", v: g.ico, pol: 1 }, { k: "kapacita", l: "Kapacita (ľudí naraz)", t: "number", v: g.kapacita, min: 5, pol: 1 }, { k: "nav", l: "Návštevnosť (ľudí za deň) – podľa nej sa počíta predplatné, kým nie je 28 dní vstupov z turniketu", t: "number", v: g.nav, min: 1, pol: 1 }, { k: "m2", l: "Plocha (m²) – pre cenového poradcu", t: "number", v: g.m2, min: 30, pol: 1 }, { k: "tel", l: "Telefón", t: "tel", v: g.tel, pol: 1 }, { k: "email", l: "E-mail", t: "email", v: g.email, pol: 1 },
  ...DNI.map((d, i) => ({ k: "o" + i, l: `${d} – otvorené (napr. 06:00-22:00)`, v: g.nast.otv[i].join("-"), pol: 1 }))], async v => { v.otv = DNI.map((_, i) => v["o" + i].split("-").map(x => x.trim())); await formAkcia("fitko.ulozit")(v) }) };
AKC.sadzby = () => { const S = P.g.nast.sadzby; formular("Odvody, daň a odpisy", [{ k: "zamSP", l: "Sociálne – zamestnanec (%)", t: "number", v: S.zamSP, step: "0.01", pol: 1 }, { k: "zamZP", l: "Zdravotné – zamestnanec (%)", t: "number", v: S.zamZP, step: "0.01", pol: 1 }, { k: "zavSP", l: "Sociálne – zamestnávateľ (%)", t: "number", v: S.zavSP, step: "0.01", pol: 1 }, { k: "zavZP", l: "Zdravotné – zamestnávateľ (%)", t: "number", v: S.zavZP, step: "0.01", pol: 1 },
  { k: "dan", l: "Daň z príjmu (%)", t: "number", v: S.dan, step: "0.01", pol: 1 }, { k: "nczd", l: "Nezdaniteľná časť mesačne (€)", t: "number", v: S.nczd, step: "0.01", pol: 1 }, { k: "odpisRoky", l: "Odpisy strojov (roky)", t: "number", v: P.g.nast.odpisRoky, min: 1, pol: 1 }], formAkcia("nast.sadzby"), { uvod: "Platí pre nové výpočty výplat. Už vypočítané mzdy sa nemenia." }) };
AKC.timNovy = () => formular("Nový prístup do portálu", [{ k: "meno", l: "Meno", req: true }, { k: "email", l: "E-mail (prihlasovacie meno)", t: "email", req: true, ac: "off" }, { k: "rola", l: "Rola", t: "select", o: [["recepcia", "Recepcia – recepcia, členovia, rozvrh, shop"], ["trener", "Tréner – rozvrh, členovia, stroje"], ["manazer", "Manažér – všetko okrem výplat a nastavení"]] }, { k: "heslo", l: "Dočasné heslo (min. 8 znakov, písmeno aj číslo)", t: "password", req: true, ac: "new-password" }], formAkcia("tim.pridat"), { uvod: "Kolega sa prihlási na tejto adrese svojím e-mailom a heslom, ktoré mu odovzdáte. Heslo si potom zmení v Nastaveniach." });
AKC.timDel = async el => { if (await potvrd("Odobrať tomuto používateľovi prístup do portálu?", "Odobrať")) akcia("tim.zmazat", { id: el.dataset.id }) };
AKC.heslo = () => formular("Zmena hesla", [{ k: "stare", l: "Súčasné heslo", t: "password", req: true, ac: "current-password" }, { k: "nove", l: "Nové heslo (min. 8 znakov, písmeno aj číslo)", t: "password", req: true, ac: "new-password" }], formAkcia("heslo.zmenit"));
AKC.prepojApp = () => akcia("fitko.app");
// ochrana údajov: doba uchovávania bývalých členov, export a zmazanie celého účtu
// doba uchovávania: kratšia doba hneď nevratne anonymizuje bývalých členov → najprv počet a potvrdenie (rovnaké pravidlo ako retencia() na serveri)
document.addEventListener("change", async e => {
  if (!e.target.matches?.("[data-uch]")) return;
  const N = +e.target.value, hr = plusDni(P.dnes, -Math.round(N * 30.44));
  const n = N ? P.g.clenovia.filter(c => !c.anon && c.do && c.do < hr && stavC(c) === "expirovany").length : 0;
  if (n && !(await potvrd(`Pri dobe ${N} mesiacov sa hneď nevratne vymažú osobné údaje ${n} ${tvar(n, "bývalého člena", "bývalých členov", "bývalých členov")} (meno, e-mail, telefón). Platby a vstupy ostanú bez mena. Pokračovať?`, "Áno, anonymizovať"))) { e.target.value = P.g.nast.uchovavanie; return }
  akcia("nast.uchovavanie", { mesiace: N });
});
AKC.ucetZmaz = () => formular("Zmazať účet a všetky údaje", [{ k: "heslo", l: "Vaše heslo", t: "password", req: true, ac: "current-password" }, { k: "potvrdenie", l: "Pre potvrdenie napíšte ZMAZAŤ", req: true }],
  async v => { await api("/api/portal/akcia", { a: "ucet.zmazat", d: v }); toast("Účet bol zmazaný", "ok"); setTimeout(() => { location.hash = "#/"; location.reload() }, 900) },
  { ok: "Nevratne zmazať", uvod: "Zmažú sa všetky vaše fitká, členovia, platby, zamestnanci aj prístupy kolegov. <b>Nedá sa to vrátiť.</b> Predtým si stiahnite export. Faktúry od NEXUS uchovávame 10 rokov podľa zákona o účtovníctve." });
AKC.demo = async () => { if (await potvrd("Nahradiť všetky údaje fitka (členov, platby, zamestnancov…) ukážkovými dátami? Účty a nastavenia ostanú.", "Načítať ukážkové dáta")) akcia("fitko.demo") };
VIEWS.nastavenia = {
  t: "Nastavenia",
  h() {
    const g = P.g, S = g.nast.sadzby, R = { majitel: "Majiteľ", manazer: "Manažér", recepcia: "Recepcia", trener: "Tréner" };
    const riad = (l, v) => `<div class="rw"><span class="mu">${l}</span><span>${v}</span></div>`;
    return hlava("Nastavenia", "Profil fitka, prepojenie s appkou, prístupy pre tím a sadzby pre výplaty.")
      + `<div class="g2">${karta("Profil fitka", `<div class="grp">${riad("Názov", esc(g.nazov))}${riad("Adresa", esc((g.mesto && !(g.adresa || "").includes(g.mesto) ? [g.adresa, g.mesto] : [g.adresa || g.mesto]).filter(Boolean).join(", ") || "–"))}${riad("IČO", esc(g.ico || "–"))}${riad("Kontakt", esc([g.tel, g.email].filter(Boolean).join(" · ") || "–"))}${riad("Kapacita", cis(g.kapacita) + " ľudí naraz")}${riad("Návštevnosť", g.navMerana != null ? `${cis(g.navMerana)} ľudí denne (turniket, 28 dní)` : `${cis(g.nav || 0)} ľudí denne (odhad)`)}${riad("Plocha", g.m2 ? cis(g.m2) + " m²" : "–")}${riad("Otváracie hodiny", g.nast.otv.map((o, i) => `${DN[i]} ${o.join("–")}`).slice(0, 7).join("<br>"))}</div>`, { r: tlac("Upraviť", "fitko", { cls: "g sm2" }) })}
         ${karta(`${IKO.app} Prepojenie s appkou NEXUS`, `<div class="grp">${riad("Stav", g.app ? '<span class="pill ok">Prepojené</span>' : '<span class="pill wa">Appka používa iné fitko</span>')}${riad("Kód fitka", `<span class="kod">${esc(g.kod)}</span>`)}</div>
            <ul class="lst calc"><li><span>Cenník v appke<small class="mu">appka načíta permanentky s fajkou „Predávať v appke“</small></span><b>GET /api/app/fitko</b></li><li><span>Nákup permanentky<small class="mu">objaví sa hneď v Prehľade, u člena aj vo Financiách</small></span><b>POST /api/app/nakup</b></li><li><span>Vstup cez turniket (NFC/QR)<small class="mu">zvýši obsadenosť naživo</small></span><b>POST /api/app/vstup</b></li></ul>
            ${g.app ? "" : tlac("Prepojiť appku s týmto fitkom", "prepojApp")}`, { sub: "Cena sa vždy berie z portálu – appka posiela len výber permanentky, takže sa nedá podvrhnúť." })}</div>`
      + `<div class="g2">${P.g.tim ? karta("Tím a prístupy", tabulka(["Meno", "E-mail", "Rola", "Od", ""], g.tim.map(u => `<tr><td><b>${esc(u.meno)}</b></td><td>${esc(u.email)}</td><td><span class="pill ${u.rola === "majitel" ? "in" : "mu"}">${R[u.rola]}</span></td><td>${dmy(u.at)}</td><td class="r">${u.email === P.ja.email ? '<span class="mu sm">vy</span>' : `<button class="xb" data-a="timDel" data-id="${u.id}" aria-label="Odobrať prístup">✕</button>`}</td></tr>`)), { r: tlac("Pridať", "timNovy", { cls: "g sm2", ic: "plus" }), sub: "Recepcia nevidí financie ani výplaty, tréner len rozvrh, členov a stroje – kontroluje to server." }) : ""}
         ${karta("Odvody, daň a odpisy", `<div class="grp">${riad("Zamestnanec: sociálne + zdravotné", `${S.zamSP} % + ${S.zamZP} %`)}${riad("Zamestnávateľ: sociálne + zdravotné", `${S.zavSP} % + ${S.zavZP} %`)}${riad("Daň z príjmu", S.dan + " %")}${riad("Nezdaniteľná časť / mesiac", eur2(S.nczd))}${riad("Odpisy strojov", g.nast.odpisRoky + " rokov")}</div>`, { r: tlac("Upraviť", "sadzby", { cls: "g sm2" }), sub: "Orientačné sadzby SR – pred použitím overte u účtovníka." })}</div>`
      + `<div class="g2">${karta("Môj účet", `<div class="grp">${riad("Meno", esc(P.ja.meno))}${riad("E-mail", esc(P.ja.email))}${riad("Rola", esc(P.ja.rolaN))}</div><div class="pa">${tlac("Zmeniť heslo", "heslo", { cls: "g" })}${tlac("Odhlásiť sa", "odhlasit", { cls: "g dng" })}</div>`)}
         ${karta("Ukážkové dáta", `<p class="mu sm">Na vyskúšanie a prezentáciu: vygeneruje realistické fitko (členovia, 15 mesiacov platieb, vstupy, zamestnanci, stroje…). V ukážkovom fitku ľudia počas otváracích hodín sami prichádzajú a odchádzajú.</p>${tlac("Načítať ukážkové dáta", "demo", { cls: "g dng" })}`)}</div>`
      + `<div class="g2">${karta(`${IKO.pravne} Ochrana údajov (GDPR)`, `<ul class="lst"><li><span>Bývalí členovia<small class="mu">osobné údaje sa po tejto dobe od konca permanentky automaticky anonymizujú</small></span><select data-uch aria-label="Doba uchovávania">${[[12, "12 mesiacov"], [24, "24 mesiacov"], [36, "36 mesiacov"], [60, "5 rokov"], [0, "nemazať automaticky"]].map(([m, t]) => `<option value="${m}" ${(g.nast.uchovavanie ?? 24) === m ? "selected" : ""}>${t}</option>`).join("")}</select></li>
           ${P.ja.rola === "majitel" ? `<li><span>Export všetkých údajov<small class="mu">JSON so všetkými fitkami, členmi a platbami (prenosnosť údajov)</small></span><a class="btn g sm2" href="/api/portal/export/ucet.json" download>${IKO.dl}Stiahnuť</a></li>
           <li><span>Zmazať účet<small class="mu">nevratne odstráni všetky údaje</small></span>${tlac("Zmazať účet", "ucetZmaz", { cls: "g dng sm2" })}</li>` : ""}
           <li><span>Cookies<small class="mu">mapa OpenStreetMap a prehrávač Spotify len so súhlasom</small></span><button class="btn g sm2" data-a="cookieNast">Nastavenia cookies</button></li></ul>
           <p class="mu sm">Export a výmaz údajov jedného člena nájdete v jeho detaile. Nevkladajte do poznámok údaje o zdraví bez písomného súhlasu člena.</p>`)}
         ${karta("Právne dokumenty", `<div class="pdok vert">${Object.entries(DOK).map(([k, x]) => `<a data-go="pravne/${k}">${x.n}</a>`).join("")}</div>${g.firma?.suhlasy?.length ? `<p class="mu sm">Prijali ste: ${g.firma.suhlasy.map(x => `${x.dok === "vop" ? "Obchodné podmienky" : "Zmluva o spracúvaní"} (verzia ${esc(x.verzia)}, ${dmy(iso(x.t))})`).join(" · ")}</p>` : ""}`)}</div>`
      + karta("História zmien", tabulka(["Kedy", "Kto", "Čo"], (g.log || []).slice(-150).reverse().map(x => `<tr><td class="nw">${dmy(iso(x.t))} ${hm(x.t)}</td><td>${esc(x.u)}</td><td>${esc(x.a)}</td></tr>`)), { sub: "Každá zmena cien, predaj, výplata či úprava dát – kto a kedy ju urobil." });
  }
};
