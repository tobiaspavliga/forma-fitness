/* ============================================================
   PENIAZE A RAST: Financie (príjmy, výdavky, zisk, pohyby),
   Rozpočet (plán vs. skutočnosť, bod zvratu, predpoveď), Analytika (členovia, návštevnosť)
   ============================================================ */
const KAT_V = ["Nájom", "Energie", "Mzdy", "Servis strojov", "Nákup tovaru", "Marketing", "Upratovanie", "Poistenie", "Účtovníctvo", "Softvér", "Vybavenie", "Iné"];
const KAT_P = ["Permanentky", "Bar a shop", "Osobné tréningy", "Prenájom", "Iné"];
const FIXNE = ["Nájom", "Poistenie", "Účtovníctvo", "Softvér", "Mzdy"]; // platia sa raz mesačne – neodhadujú sa podľa dní
const farbaK = (L, k) => `var(--s${L.indexOf(k) % 8 + 1})`; // farba kategórie podľa jej poradia (nie podľa veľkosti)
// súčet podľa kategórií za mesiace M (kategória „Iné“ je v príjmoch aj výdavkoch – preto podľa typu pohybu)
function katTyp(M, typ) { const o = {}; for (const t of P.g.tx) if (t.typ === typ && M.includes(t.d.slice(0, 7))) o[t.kat] = (o[t.kat] || 0) + t.suma; return o }

/* ============================================================
   FINANCIE
   ============================================================ */
const OBD = [["m", "Tento mesiac"], ["m1", "Minulý mesiac"], ["q", "Posledné 3 mesiace"], ["r", "Tento rok"], ["12", "12 mesiacov"]];
const obdobie = k => { const M = mesiace(12); return k === "m1" ? [M[10]] : k === "q" ? M.slice(9) : k === "r" ? M.filter(m => m.startsWith(P.dnes.slice(0, 4))) : k === "12" ? M : [M[11]] };
function formTx(typ) {
  formular(typ === "P" ? "Pridať príjem" : "Pridať výdavok", [{ k: "kat", l: "Kategória", t: "select", o: (typ === "P" ? KAT_P : KAT_V).map(k => [k, k]), pol: 1 }, { k: "suma", l: "Suma (€)", t: "number", min: 0.01, step: "0.01", req: true, pol: 1 },
    { k: "popis", l: "Popis", ph: typ === "P" ? "napr. Prenájom sály" : "napr. Faktúra za elektrinu" }, { k: "d", l: "Dátum", t: "date", v: P.dnes, pol: 1 }, { k: "platba", l: "Spôsob", t: "select", o: [["prevod", "Prevod"], ["karta", "Karta"], ["hotovost", "Hotovosť"]], pol: 1 }],
    formAkcia("tx.pridat", { typ }));
}
AKC.txP = () => formTx("P"); AKC.txV = () => formTx("V");
AKC.txDel = async el => { if (await potvrd("Zmazať tento pohyb?", "Zmazať")) akcia("tx.zmazat", { id: el.dataset.id }) };
AKC.txMore = () => { P.f.tlimit = (P.f.tlimit || 40) + 100; $("#txT").innerHTML = txTab() };
function txTab() {
  const M = obdobie(P.f.fper), t = P.f.ttyp || "", k = P.f.tkat || "", q = bezD(P.f.tq || ""), lim = P.f.tlimit || 40;
  const L = P.g.tx.filter(x => M.includes(x.d.slice(0, 7)) && (!t || x.typ === t) && (!k || x.kat === k) && (!q || bezD(x.popis + " " + (P.cl?.get(x.clen)?.meno || "")).includes(q))).sort((a, b) => b.t - a.t);
  return tabulka(["Dátum", "Popis", "Kategória", "Kanál / platba", "Suma €", ""], L.slice(0, lim).map(x => `<tr><td class="nw">${dmy(x.d)}</td><td>${esc(x.popis)}${x.clen && P.cl?.get(x.clen) ? `<div class="mu sm"><a data-go="clenovia/${x.clen}">${esc(P.cl.get(x.clen).meno)}</a></div>` : ""}</td><td>${esc(x.kat)}</td><td>${x.kanal === "app" ? "📱 Appka" : esc(x.kanal || "")}${x.platba ? ` · ${esc(PLATBA[x.platba] || x.platba)}` : ""}</td><td class="r nw ${x.typ === "P" ? "ok" : ""}"><b>${x.typ === "P" ? "+" : "−"}${eur2(x.suma)}</b></td><td class="r">${x.rucne ? `<button class="xb" data-a="txDel" data-id="${x.id}" aria-label="Zmazať">✕</button>` : ""}</td></tr>`), { prazdne: "Žiadne pohyby." })
    + `<p class="mu sm" style="text-align:center">${L.length > lim ? `<button class="btn g" data-a="txMore">Zobraziť ďalšie (${cis(L.length - lim)})</button>` : `${cis(L.length)} pohybov · príjmy ${eur2(sum(L.filter(x => x.typ === "P").map(x => x.suma)))} · výdavky ${eur2(sum(L.filter(x => x.typ === "V").map(x => x.suma)))}`}</p>`;
}
VIEWS.financie = {
  t: "Financie",
  h() {
    P.f.fper ??= "m";
    const M = obdobie(P.f.fper), Pr = sum(M.map(m => mes(m).P)), Vy = sum(M.map(m => mes(m).V)), Z = Pr - Vy, M12 = mesiace(12);
    // porovnanie s predchádzajúcim rovnako dlhým obdobím
    const M0 = mesiace(24).slice(0, 12).concat(M12), i0 = M0.indexOf(M[0]), Mp = M0.slice(Math.max(0, i0 - M.length), i0);
    let Pp = sum(Mp.map(m => mes(m).P)), Vp = sum(Mp.map(m => mes(m).V));
    if (P.f.fper === "m") { Pp = doDna(M12[10], "P"); Vp = doDna(M12[10], "V") } // rozbehnutý mesiac vs. rovnaké dni minulého
    const oproti = P.f.fper === "m" ? " oproti rovnakým dňom minulého mesiaca" : " oproti predchádzajúcemu obdobiu";
    const v30 = sum(Object.entries(P.g.agg.denne).filter(([d]) => d > plusDni(P.dnes, -30)).map(x => x[1])), n30 = sum(P.g.tx.filter(t => t.typ === "V" && t.d > plusDni(P.dnes, -30)).map(t => t.suma));
    const kp = katTyp(M, "P"), kv = katTyp(M, "V"), pl = {}; M.forEach(m => Object.entries(mes(m).platba).forEach(([k, v]) => pl[k] = (pl[k] || 0) + v));
    return hlava("Financie", "Príjmy, výdavky a zisk fitka – všetko z predaja, výplat a nákupov sa zapisuje automaticky.", `<a class="btn g" href="/api/portal/export/financie.csv" download>${IKO.dl}Export (Excel)</a>` + tlac("Príjem", "txP", { cls: "g", ic: "plus" }) + tlac("Výdavok", "txV", { ic: "plus" }))
      + chips("fper", OBD, P.f.fper)
      + `<div class="kpis">${kpi("Príjmy", eur(Pr), Mp.length ? trend(Pr, Pp) + oproti : "")}${kpi("Výdavky", eur(Vy), Mp.length ? trend(Vy, Vp, true) + oproti : "")}${kpi("Zisk", `<span class="${Z >= 0 ? "ok" : "bad"}">${eur(Z)}</span>`, `marža ${pct(Pr ? Z / Pr * 100 : 0)}`, { cls: Z >= 0 ? "" : "bad" })}
         ${kpi("Opakovaný príjem (MRR)", eur(P.mrr), "mesačne z aktívnych permanentiek")}${kpi("Náklad na 1 vstup", eur2(v30 ? n30 / v30 : 0), `za 30 dní: ${eur(n30)} / ${cis(v30)} vstupov`)}</div>`
      + `<div class="g2">${karta("Príjmy a výdavky po mesiacoch", graf({ typ: "stlpce", h: 260, labels: M12.map(mesK), tips: M12.map(mesN), series: [{ n: "Príjmy", c: "var(--ac)", v: M12.map(m => mes(m).P) }, { n: "Výdavky", c: "var(--s2)", v: M12.map(m => mes(m).V) }], fmt: { os: kratko, tt: eur }, extraTip: i => `<div class="mu">Zisk: <b>${eur(mes(M12[i]).P - mes(M12[i]).V)}</b></div>` }))}
         ${karta("Zisk po mesiacoch", graf({ typ: "stlpce", h: 260, labels: M12.map(mesK), tips: M12.map(mesN), series: [{ n: "Zisk", c: v => v >= 0 ? "var(--ok)" : "var(--bad)", v: M12.map(m => mes(m).P - mes(m).V) }], fmt: { os: kratko, tt: eur } }), { sub: "Aktuálny mesiac ešte nie je uzavretý – mzdy sa platia 10. dňa nasledujúceho mesiaca." })}</div>`
      + `<div class="g3">${karta("Príjmy podľa kategórie", donut(KAT_P.map(k => ({ n: k, c: farbaK(KAT_P, k), v: kp[k] || 0 })), { stred: eur(Pr), sub: "príjmy" }))}${karta("Výdavky podľa kategórie", donut(KAT_V.map(k => ({ n: k, c: farbaK(KAT_V, k), v: kv[k] || 0 })).sort((a, b) => b.v - a.v).slice(0, 8), { stred: eur(Vy), sub: "výdavky" }))}${karta("Spôsob platby", donut(Object.keys(PLATBA).map((k, i) => ({ n: PLATBA[k], c: `var(--s${i + 1})`, v: pl[k] || 0 })), { stred: pct(Pr ? sum(["karta", "applepay", "googlepay"].map(k => pl[k] || 0)) / Pr * 100 : 0), sub: "bezhotovostne" }))}</div>`
      + karta("Predaj permanentiek podľa kanála", graf({ typ: "stlpce", stack: true, h: 240, labels: M12.map(mesK), tips: M12.map(mesN), series: [["app", "Appka FORMA", "var(--ac)"], ["recepcia", "Recepcia", "var(--s2)"], ["web", "Web", "var(--s1)"]].map(([k, n, c]) => ({ n, c, v: M12.map(m => mes(m).kanal[k] || 0) })), fmt: { os: kratko, tt: eur } }), { sub: "Koľko tržieb za permanentky prišlo cez appku, recepciu a web. Appka šetrí čas recepcie aj hotovosť." })
      + `<section class="card"><div class="ch"><h3>Pohyby</h3></div><div class="filt"><div class="srch">${IKO.hladaj}<input id="tq" placeholder="Hľadať v popise alebo mene člena…" value="${esc(P.f.tq || "")}" aria-label="Hľadať pohyb"></div>
        <select id="tkat" aria-label="Kategória"><option value="">Všetky kategórie</option>${[...new Set([...KAT_P, ...KAT_V])].map(k => `<option ${P.f.tkat === k ? "selected" : ""}>${k}</option>`).join("")}</select></div>
        ${chips("ttyp", [["", "Všetko"], ["P", "Príjmy"], ["V", "Výdavky"]], P.f.ttyp || "")}<div id="txT">${txTab()}</div></section>`;
  },
  po() {
    $("#tq").oninput = e => { P.f.tq = e.target.value; P.f.tlimit = 40; $("#txT").innerHTML = txTab() };
    $("#tkat").onchange = e => { P.f.tkat = e.target.value; $("#txT").innerHTML = txTab() };
  }
};

/* ============================================================
   ROZPOČET – plán vs. skutočnosť, odhad do konca mesiaca, bod zvratu, predpoveď
   ============================================================ */
AKC.rozpocet = () => formular("Mesačný rozpočet", [{ k: "ciel", l: "Cieľ príjmov za mesiac (€)", t: "number", v: P.g.nast.cielPrijem, min: 0 }, ...KAT_V.map(k => ({ k, l: k + " (€)", t: "number", v: P.g.rozpocet[k] || 0, min: 0, pol: 1 }))], formAkcia("rozpocet.ulozit"), { uvod: "Plánované výdavky na jeden mesiac. Portál ich porovná so skutočnosťou a upozorní na prekročenie." });
function predpoved() {
  // koľko % členov, ktorým za posledných 90 dní skončila permanentka, si ju predĺžilo
  const C = P.g.clenovia || [], od = plusDni(P.dnes, -90), skoncili = C.filter(c => c._s === "expirovany" && c.do >= od && c.do < P.dnes).length, predl = P.g.tx.filter(t => t.kat === "Permanentky" && t.clen && t.d >= od && P.cl?.get(t.clen)?.od < t.d).length; // nákupy existujúcich členov
  const miera = predl + skoncili ? Math.min(.98, predl / (predl + skoncili)) : .9;
  const buduce = C.filter(c => aktivny(c) && c.do <= plusDni(P.dnes, 30)), perm = sum(buduce.map(c => (P.pl.get(c.planId)?.cena || 0) * miera));
  const M3 = mesiace(4).slice(0, 3), ine = avg(M3.map(m => mes(m).P - (mes(m).kat.Permanentky || 0))), nove = avg(M3.map(m => sum(P.g.tx.filter(t => t.d.startsWith(m) && t.kat === "Permanentky" && t.clen && P.cl?.get(t.clen)?.od.startsWith(m)).map(t => t.suma))));
  return { miera, perm, ine, nove, spolu: perm + ine + nove, n: buduce.length };
}
VIEWS.rozpocet = {
  t: "Rozpočet",
  h() {
    const g = P.g, M = mesiace(12), m = P.f.rm && M.includes(P.f.rm) ? P.f.rm : M[11], teraz = m === M[11], x = mes(m);
    const [r, mm] = m.split("-").map(Number), dniM = new Date(r, mm, 0).getDate(), cast = teraz ? +P.dnes.slice(8) / dniM : 1;
    // odhad do konca mesiaca: fixné platby podľa plánu, ostatné = doteraz + priemer 3 mesiacov za zvyšok mesiaca
    const avg3 = k => avg(M.slice(8, 11).map(z => mes(z).kat[k] || 0));
    const odhad = k => { const a = x.kat[k] || 0; return !teraz ? a : FIXNE.includes(k) ? Math.max(a, g.rozpocet[k] || 0) : a + avg3(k) * (1 - cast) };
    const planV = sum(KAT_V.map(k => g.rozpocet[k] || 0)), skut = sum(KAT_V.map(k => x.kat[k] || 0)), odh = sum(KAT_V.map(odhad));
    const riadok = k => { const p = g.rozpocet[k] || 0, a = x.kat[k] || 0, o = odhad(k), pp = p ? a / p * 100 : a ? 100 : 0, cls = p && o > p * 1.0001 ? "no" : p && o > p * .9 ? "wa" : "ok";
      return `<tr><td><b>${k}</b></td><td class="w40">${bar(pp, cls)}</td><td class="r">${eur(a)}</td><td class="r mu">${eur(p)}</td>${teraz ? `<td class="r"><span class="pill ${cls}">${eur(o)}</span></td>` : ""}<td class="r ${a > p ? "bad" : "ok"}">${p ? (a > p ? "+" : "−") + eur(Math.abs(a - p)) : "–"}</td></tr>` };
    // bod zvratu: priemerné mesačné náklady / priemerný príjem na člena
    const { nakl, ine, arpu, bz, minCena } = bodZvratu(), F = predpoved();
    const ciel = g.nast.cielPrijem || 0, odhP = teraz ? x.P + F.spolu * (1 - cast) : x.P; // doteraz + predpoveď na zvyšok mesiaca
    return hlava("Rozpočet", "Plán výdavkov a cieľ príjmov – porovnanie so skutočnosťou a odhad do konca mesiaca.", tlac("Upraviť rozpočet", "rozpocet"))
      + `<div class="filt"><select id="rm" aria-label="Mesiac">${M.slice().reverse().map(z => `<option value="${z}" ${z === m ? "selected" : ""}>${mesN(z)}</option>`).join("")}</select></div>`
      + `<div class="kpis">${kpi("Cieľ príjmov", eur(ciel), `${eur(x.P)} (${pct(ciel ? x.P / ciel * 100 : 0)})${teraz ? ` · odhad ${eur(odhP)}` : ""}`, { extra: bar(ciel ? x.P / ciel * 100 : 0, "ok") })}
         ${kpi("Výdavky vs. plán", `${eur(skut)}<small> / ${eur(planV)}</small>`, teraz ? `odhad do konca mesiaca ${eur(odh)}` : skut > planV ? `prekročené o ${eur(skut - planV)}` : `ušetrené ${eur(planV - skut)}`, { extra: bar(planV ? skut / planV * 100 : 0, skut > planV ? "no" : "") })}
         ${kpi("Výsledok mesiaca", `<span class="${x.P - skut >= 0 ? "ok" : "bad"}">${eur(x.P - skut)}</span>`, teraz ? `odhad ${eur(odhP - odh)}` : "")}
         ${kpi("Predpoveď príjmov (30 dní)", eur(F.spolu), `${F.n} permanentiek končí · predlžuje ${pct(F.miera * 100)}`)}</div>`
      + `<div class="g21">${karta(`Plán vs. skutočnosť · ${mesN(m)}`, tabulka(["Kategória", "Čerpanie", "Skutočnosť €", "Plán €", ...(teraz ? ["Odhad €"] : []), "Rozdiel €"], KAT_V.map(riadok)), { sub: teraz ? `Uplynulo ${Math.round(cast * 100)} % mesiaca. Odhad: fixné platby (nájom, mzdy…) podľa plánu, ostatné = doterajšie + priemer posledných 3 mesiacov za zvyšok mesiaca.` : "" })}
         <div>${karta("Bod zvratu", `<div class="bz"><div><span class="mu sm">Potrebných členov</span><b>${cis(bz)}</b></div><div><span class="mu sm">Aktívnych teraz</span><b class="${P.aktivni >= bz ? "ok" : "bad"}">${cis(P.aktivni)}</b></div></div>${bar(bz ? Math.min(100, P.aktivni / bz * 50) : 0, P.aktivni >= bz ? "ok" : "no")}<div class="bzl"><span>0</span><span>bod zvratu</span><span>2×</span></div>
            <p class="mu sm">Priemerné mesačné náklady ${eur(nakl)} mínus ostatné príjmy (bar, tréningy) ${eur(ine)} sa pokryjú pri ${cis(bz)} členoch s priemernou platbou ${eur2(arpu)} mesačne. Pri súčasnom počte členov by stačila priemerná cena <b>${eur2(minCena)}</b>.</p>`, { sub: "Koľko členov treba, aby fitko nebolo v strate." })}
          ${karta("Predpoveď na ďalších 30 dní", `<ul class="lst"><li><span>Predĺženia končiacich permanentiek<small class="mu">${F.n} končí × ${pct(F.miera * 100)} predĺži</small></span><b>${eur(F.perm)}</b></li><li><span>Noví členovia<small class="mu">priemer za 3 mesiace</small></span><b>${eur(F.nove)}</b></li><li><span>Bar, tréningy, vstupy, prenájom<small class="mu">priemer za 3 mesiace</small></span><b>${eur(F.ine)}</b></li><li class="sum"><span>Spolu</span><b>${eur(F.spolu)}</b></li></ul>`)}</div></div>`
      + karta("Mesačný prehľad", tabulka(["Mesiac", "Príjmy €", "Výdavky €", "Zisk €", "Plán výdavkov €", "Odchýlka od plánu €"], M.slice().reverse().map(z => { const a = mes(z); return `<tr><td>${mesN(z)}</td><td class="r">${eur(a.P)}</td><td class="r">${eur(a.V)}</td><td class="r ${a.P - a.V >= 0 ? "ok" : "bad"}"><b>${eur(a.P - a.V)}</b></td><td class="r mu">${eur(planV)}</td><td class="r ${a.V > planV ? "bad" : "ok"}">${a.V > planV ? "+" : "−"}${eur(Math.abs(a.V - planV))}</td></tr>` }), { foot: `<tfoot><tr><td>Spolu 12 mesiacov</td><td class="r">${eur(sum(M.map(z => mes(z).P)))}</td><td class="r">${eur(sum(M.map(z => mes(z).V)))}</td><td class="r"><b>${eur(sum(M.map(z => mes(z).P - mes(z).V)))}</b></td><td class="r">${eur(planV * 12)}</td><td></td></tr></tfoot>` }));
  },
  po() { $("#rm").onchange = e => { P.f.rm = e.target.value; render() } }
};

/* ============================================================
   ANALYTIKA – vývoj členov, odchody, návštevnosť, demografia
   ============================================================ */
VIEWS.analytika = {
  t: "Analytika",
  h() {
    const g = P.g, C = g.clenovia || [], M = mesiace(12), a = g.agg;
    // aktívni na konci každého mesiaca – z nákupov permanentiek (od – do)
    const I = (g.tx || []).filter(t => t.kat === "Permanentky" && t.clen && P.pl.get(t.plan)).map(t => [t.clen, t.d, plusDni(t.d, P.pl.get(t.plan).dni - 1)]);
    const aktV = d => new Set(I.filter(x => x[1] <= d && x[2] >= d).map(x => x[0])).size;
    const konce = M.map((m, i) => i === 11 ? P.dnes : iso(new Date(+m.slice(0, 4), +m.slice(5), 0)));
    const akt = konce.map(aktV), nov = M.map(m => C.filter(c => c.od.startsWith(m)).length), odch = M.map(m => C.filter(c => c._s === "expirovany" && c.do.startsWith(m)).length);
    const od30 = plusDni(P.dnes, -30), o30 = C.filter(c => c._s === "expirovany" && c.do >= od30).length, akt30 = aktV(od30) || P.aktivni, churn = akt30 ? o30 / akt30 * 100 : 0;
    const exp = C.filter(c => c._s === "expirovany"), dlzka = avg(exp.map(c => rozdiel(c.od, c.do) / 30.4));
    const v28 = sum(Object.entries(a.denne).filter(([d]) => d > plusDni(P.dnes, -28)).map(x => x[1]));
    const D90 = Array.from({ length: 90 }, (_, i) => plusDni(P.dnes, i - 89)), A = C.filter(aktivny), rok = +P.dnes.slice(0, 4);
    const VS = [["do 18", 0, 17], ["18–24", 18, 24], ["25–34", 25, 34], ["35–44", 35, 44], ["45–54", 45, 54], ["55+", 55, 200]];
    const ltv = C.length && g.tx ? sum(g.tx.filter(t => t.clen).map(t => t.suma)) / new Set(g.tx.filter(t => t.clen).map(t => t.clen)).size : 0;
    const top = C.filter(c => c._r.s >= 60).sort((x, y) => y._r.s - x._r.s).slice(0, 8);
    return hlava("Analytika", "Ako sa vyvíja počet členov, kedy chodia a kto môže odísť.")
      + `<div class="kpis">${kpi("Aktívni členovia", cis(P.aktivni), `${trend(P.aktivni, akt30)} za 30 dní`)}${kpi("Noví za 30 dní", cis(C.filter(c => c.od >= od30).length))}${kpi("Odchody za 30 dní", cis(o30), `mesačný odchod (churn) ${pct(churn)}`, { cls: churn > 8 ? "warn" : "" })}
         ${kpi("Priemerná dĺžka členstva", `${cis1(dlzka)} <small>mes.</small>`, "u členov, ktorí odišli")}${kpi("Návštev na člena", `${cis1(P.aktivni ? v28 / P.aktivni / 4 : 0)}<small> / týždeň</small>`, "za posledné 4 týždne")}${g.tx ? kpi("Priemerná hodnota člena", eur(ltv), "všetky jeho platby (LTV)") : ""}</div>`
      + `<div class="g2">${karta("Aktívni členovia", graf({ typ: "ciara", h: 240, area: true, labels: M.map(mesK), tips: M.map(mesN), series: [{ n: "Aktívni", c: "var(--ac)", v: akt }], fmt: { tt: v => cis(v) + " členov" } }), { sub: "Počet platných permanentiek na konci mesiaca." })}
         ${karta("Noví vs. odchody", graf({ typ: "stlpce", h: 240, labels: M.map(mesK), tips: M.map(mesN), series: [{ n: "Noví", c: "var(--ac)", v: nov }, { n: "Odchody", c: "var(--s2)", v: odch }], fmt: { tt: v => cis(v) + " ľudí" } }), { sub: "Odchod = permanentka vypršala a člen ju nepredĺžil." })}</div>`
      + `<div class="g21">${karta("Kedy ľudia chodia", heatmapa(a.heat), { sub: "Priemerný počet príchodov za hodinu podľa dňa (posledných 8 týždňov). Tmavšie = rušnejšie." })}
         ${karta("Riziko odchodu", top.length ? `<ul class="lst">${top.map(c => `<li class="klik" data-go="clenovia/${c.id}"><span>${esc(c.meno)}<small class="mu">${esc(c._r.d.join(", "))}</small></span>${rizPill(c._r)}</li>`).join("")}</ul><div class="more">${smie("marketing") ? tlac("Poslať im správu", "#marketing", { cls: "g sm2" }) : ""} ${tlac("Všetci ohrození", "#clenovia?riziko", { cls: "g sm2" })}</div>` : prazdne("Nikto nie je ohrozený 👏", "💪"), { sub: "Aktívni členovia, ktorí dlho neprišli alebo chodia menej." })}</div>`
      + karta("Návštevnosť za 90 dní", graf({ typ: "ciara", h: 220, area: true, labels: D90.map(d => +d.slice(8) + "." + +d.slice(5, 7) + "."), tips: D90.map(d => `${DN[wd(d)]} ${dmy(d)}`), series: [{ n: "Vstupy", c: "var(--ac)", v: D90.map(d => a.denne[d] || 0) }], fmt: { tt: v => cis(v) + " vstupov" } }))
      + `<div class="g3">${karta("Vek aktívnych členov", graf({ typ: "stlpce", h: 200, labels: VS.map(x => x[0]), series: [{ n: "Členov", c: "var(--ac)", v: VS.map(([, o, d]) => A.filter(c => c.nar && rok - c.nar >= o && rok - c.nar <= d).length) }], fmt: { tt: v => cis(v) + " členov" } }))}
         ${karta("Muži a ženy", donut([{ n: "Muži", c: "var(--s1)", v: A.filter(c => c.poh === "M").length }, { n: "Ženy", c: "var(--s5)", v: A.filter(c => c.poh === "Z").length }, { n: "Neuvedené", c: "var(--mu)", v: A.filter(c => !c.poh).length }], { fmt: v => cis(v), stred: cis(A.length), sub: "aktívnych" }))}
         ${karta("Aktívni podľa permanentky", donut(g.plany.map((p, i) => ({ n: p.n, c: `var(--s${i % 8 + 1})`, v: A.filter(c => c.planId === p.id).length })), { fmt: v => cis(v), stred: cis(A.length), sub: "aktívnych" }))}</div>`;
  }
};
