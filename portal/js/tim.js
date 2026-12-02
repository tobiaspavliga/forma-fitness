/* ============================================================
   TÍM: Zamestnanci a týždenný rozpis smien, Výplaty (mzdy s odvodmi a daňou podľa SR)
   ============================================================ */
const UV = { TPP: "Trvalý pomer (TPP)", Dohoda: "Dohoda", "Živnosť": "Živnosť (faktúra)" };
const ZF = ["#0799a5", "#3987e5", "#d95926", "#199e70", "#c98500", "#d55181", "#9085e9", "#e66767"]; // farby zamestnancov v rozpise
const hodSmeny = s => { const [a, b] = [s.od, s.do].map(x => +x.slice(0, 2) + x.slice(3) / 60); return Math.max(0, b - a) };
const hodTyzden = z => sum((P.g.smeny || []).filter(s => s.z === z.id).map(hodSmeny));
// orientačná mesačná cena práce (rovnaký výpočet ako na serveri)
function mzdaOdhad(z, hod = hodTyzden(z) * 4.33) {
  const S = P.g.nast.sadzby, hruba = z.typ === "hod" ? z.sadzba * hod : z.sadzba;
  if (z.uvazok === "Živnosť") return { hruba, cista: hruba, cena: hruba };
  const odvZ = hruba * (S.zamSP + S.zamZP) / 100, dan = Math.max(0, hruba - odvZ - S.nczd) * S.dan / 100;
  return { hruba, cista: hruba - odvZ - dan, cena: hruba * (1 + (S.zavSP + S.zavZP) / 100) };
}

/* ---------- zamestnanci ---------- */
function formZam(z = {}) {
  formular(z.id ? "Upraviť zamestnanca" : "Nový zamestnanec", [
    { k: "meno", l: "Meno a priezvisko", v: z.meno, req: true }, { k: "poz", l: "Pozícia", v: z.poz, ph: "napr. Recepčná, Tréner", pol: 1 }, { k: "uvazok", l: "Úväzok", t: "select", v: z.uvazok, o: Object.entries(UV), pol: 1 },
    { k: "typ", l: "Odmena", t: "select", v: z.typ || "mes", o: [["mes", "Mesačná mzda"], ["hod", "Hodinová sadzba"]], pol: 1 }, { k: "sadzba", l: "Suma (€ hrubého)", t: "number", v: z.sadzba, min: 0, step: "0.01", req: true, pol: 1 },
    { k: "tel", l: "Telefón", t: "tel", v: z.tel, pol: 1 }, { k: "email", l: "E-mail", t: "email", v: z.email, pol: 1 }, { k: "od", l: "Pracuje od", t: "date", v: z.od || P.dnes, pol: 1 },
    { k: "farba", l: "Farba v rozpise", t: "select", v: z.farba ?? P.g.zam.length % 8, o: ["Tyrkysová", "Modrá", "Oranžová", "Zelená", "Žltá", "Ružová", "Fialová", "Červená"].map((f, i) => [i, f]), pol: 1 }
  ], formAkcia("zam.ulozit", { id: z.id }), z.id ? { zmaz: () => akcia("zam.zmazat", { id: z.id }), zmazT: "Ukončiť pomer", zmazOtazka: `Ukončiť pracovný pomer – ${z.meno}? Výplaty zostanú v histórii.` } : { uvod: "Pri živnosti je odmena suma faktúry – odvody si tréner platí sám." });
}
AKC.zam = el => formZam(P.zm.get(el.dataset.id) || {});
function formSmena(s = {}) {
  const Z = P.g.zam.filter(z => z.aktivny);
  formular(s.id ? "Upraviť smenu" : "Nová smena", [{ k: "z", l: "Zamestnanec", t: "select", v: s.z, o: Z.map(z => [z.id, `${z.meno} – ${z.poz}`]) }, { k: "den", l: "Deň", t: "select", v: s.den ?? 0, o: DNI.map((d, i) => [i, d]) },
    { k: "od", l: "Od", t: "time", v: s.od || "06:00", pol: 1 }, { k: "do", l: "Do", t: "time", v: s.do || "14:00", pol: 1 }], formAkcia("smena.ulozit", { id: s.id }), s.id ? { zmaz: () => akcia("smena.zmazat", { id: s.id }) } : { uvod: "Smena sa opakuje každý týždeň. Z rozpisu sa počítajú hodiny pre výplaty na dohodu." });
}
AKC.smena = el => formSmena(P.g.smeny.find(s => s.id === el.dataset.id) || (el.dataset.z ? { z: el.dataset.z } : {}));
// rozpis: riadok = deň, bloky = smeny (prekrývajúce sa idú pod seba)
function rozpis() {
  const OD = 5, DO = 23, X = t => (+t.slice(0, 2) + t.slice(3) / 60 - OD) / (DO - OD) * 100, nyni = new Date(), dn = (nyni.getDay() + 6) % 7, tn = nyni.getHours() + nyni.getMinutes() / 60;
  let h = `<div class="rz"><div class="rzh"><span></span><div>${Array.from({ length: (DO - OD) / 2 + 1 }, (_, i) => `<i style="left:${i * 2 / (DO - OD) * 100}%">${OD + i * 2}</i>`).join("")}</div></div>`;
  const diery = [];
  for (let d = 0; d < 7; d++) {
    const L = P.g.smeny.filter(s => s.den === d).sort((a, b) => a.od.localeCompare(b.od)), pas = [];
    for (const s of L) { let i = pas.findIndex(e => e <= s.od); if (i < 0) { i = pas.length; pas.push("") } pas[i] = s.do; s._p = i }
    // pokrytie recepcie počas otváracích hodín (recepcia, manažér)
    const [o1, o2] = P.g.nast.otv[d], R = L.filter(s => /recep|manaž/i.test(P.zm.get(s.z)?.poz || ""));
    for (let t = +o1.slice(0, 2); t < +o2.slice(0, 2); t++) { const hh = String(t).padStart(2, "0") + ":30"; if (!R.some(s => s.od <= hh && s.do > hh)) diery.push(`${DN[d]} ${t}:00`) }
    h += `<div class="rzr ${d === dn ? "dnes" : ""}"><span>${DN[d]}</span><div class="rzt" style="height:${Math.max(1, pas.length) * 30 + 6}px"><b class="otv" style="left:${X(o1)}%;width:${X(o2) - X(o1)}%"></b>${d === dn && tn > OD && tn < DO ? `<b class="teraz" style="left:${(tn - OD) / (DO - OD) * 100}%"></b>` : ""}
      ${L.map(s => { const z = P.zm.get(s.z); return z ? `<button class="sm-b" data-a="smena" data-id="${s.id}" style="left:${X(s.od)}%;width:${X(s.do) - X(s.od)}%;top:${s._p * 30 + 3}px;--c:${ZF[z.farba % 8]}" data-tt="${esc(`<b>${z.meno}</b><div>${z.poz} · ${s.od}–${s.do}</div>`)}">${esc(z.meno.split(" ")[0])} ${s.od}–${s.do}</button>` : "" }).join("")}</div></div>`;
  }
  // diery spojíme do intervalov („Po 20:00–22:00“)
  const sp = []; for (const x of diery) { const [d, t] = x.split(" "), hh = parseInt(t), l = sp.at(-1); if (l && l.d === d && l.b === hh) l.b = hh + 1; else sp.push({ d, a: hh, b: hh + 1 }) }
  return h + `</div>${sp.length ? `<p class="warn sm">⚠ Recepcia nie je obsadená: ${sp.map(x => `${x.d} ${x.a}:00–${x.b}:00`).join(", ")}</p>` : '<p class="ok sm">✓ Recepcia je obsadená počas všetkých otváracích hodín.</p>'}`;
}
VIEWS.zamestnanci = {
  t: "Zamestnanci",
  h() {
    const Z = P.g.zam.filter(z => z.aktivny), teraz = naSmene(), cena = sum(Z.map(z => mzdaOdhad(z).cena)), hod = sum(Z.map(hodTyzden));
    return hlava("Zamestnanci a smeny", "Tím, úväzky, mzdy a týždenný rozpis smien.", tlac("Nová smena", "smena", { cls: "g", ic: "plus" }) + tlac("Nový zamestnanec", "zam", { ic: "plus" }))
      + `<div class="kpis">${kpi("Zamestnancov", cis(Z.length), Object.keys(UV).map(u => `${Z.filter(z => z.uvazok === u).length}× ${u}`).join(" · "))}${kpi("Mzdové náklady / mesiac", eur(cena), "odhad ceny práce vrátane odvodov")}${kpi("Hodín týždenne", cis(hod), "podľa rozpisu smien")}${kpi("Práve v práci", teraz.length ? teraz.map(z => esc(z.meno.split(" ")[0])).join(", ") : "nikto", teraz.map(z => esc(z.poz)).join(", "))}</div>`
      + karta("Týždenný rozpis smien", `<div class="leg">${Z.map(z => `<span><i style="background:${ZF[z.farba % 8]}"></i>${esc(z.meno)}</span>`).join("")}</div>` + rozpis(), { sub: "Ťuknite na smenu pre úpravu. Svetlý pás = otváracie hodiny, čiara = teraz." })
      + karta("Tím", tabulka(["Zamestnanec", "Pozícia", "Úväzok", "Mzda / sadzba", "Hodín / týž.", "Cena práce / mes. €", "Pracuje od", ""], Z.map(z => { const o = mzdaOdhad(z); return `<tr><td><span class="cl">${av(z.meno, 32)}<span><b>${esc(z.meno)}</b><small class="mu">${esc(z.email || z.tel || "")}</small></span></span></td><td>${esc(z.poz)}</td><td>${esc(z.uvazok)}</td><td>${eur2(z.sadzba)}${z.typ === "hod" ? " / h" : " / mes."}</td><td>${cis1(hodTyzden(z))}</td><td class="r">${eur(o.cena)}</td><td>${dmy(z.od)}</td><td class="r nw"><button class="btn g sm2" data-a="smena" data-z="${z.id}">+ Smena</button> <button class="btn g sm2" data-a="zam" data-id="${z.id}">Upraviť</button></td></tr>` }), { prazdne: "Zatiaľ žiadni zamestnanci." }));
  }
};

/* ---------- výplaty ---------- */
AKC.vypocitaj = () => akcia("vyplaty.vypocitaj", { m: P.f.vm });
AKC.vyplatit = async el => { const v = P.g.vyplaty.find(v => v.id === el.dataset.id); if (await potvrd(`Vyplatiť ${v.meno}: čistá mzda ${eur2(v.cista)}, cena práce ${eur2(v.cena)}? Zapíše sa do výdavkov.`, "Vyplatiť")) akcia("vyplata.uhradit", { id: v.id }) };
AKC.vyplatitVse = async () => { const L = P.g.vyplaty.filter(v => v.m === P.f.vm && !v.vypl); if (await potvrd(`Vyplatiť ${L.length} zamestnancom spolu ${eur2(sum(L.map(v => v.cista)))} v čistom (cena práce ${eur2(sum(L.map(v => v.cena)))})?`, "Vyplatiť všetko")) akcia("vyplata.uhradit", { m: P.f.vm }) };
AKC.vyplUpr = el => { const v = P.g.vyplaty.find(v => v.id === el.dataset.id); formular(`Upraviť výplatu – ${v.meno} (${mesN(v.m)})`, [{ k: "hod", l: "Odpracované hodiny", t: "number", v: v.hod, min: 0, step: "0.25", pol: 1 }, { k: "bonus", l: "Prémia / odmena (€)", t: "number", v: v.bonus, min: 0, step: "0.01", pol: 1 }], formAkcia("vyplata.upravit", { id: v.id }), { zmaz: () => akcia("vyplata.zmazat", { id: v.id }), zmazT: "Zmazať výpočet", uvod: v.uvazok === "TPP" ? "Pri TPP je mzda mesačná – hodiny slúžia na evidenciu." : "Mzda = hodinová sadzba × hodiny." }) };
VIEWS.vyplaty = {
  t: "Výplaty",
  h() {
    const M = mesiace(14), S = P.g.nast.sadzby; P.f.vm = P.f.vm && M.includes(P.f.vm) ? P.f.vm : M[12];
    const m = P.f.vm, L = P.g.vyplaty.filter(v => v.m === m), nev = L.filter(v => !v.vypl), s = k => sum(L.map(v => v[k]));
    const M12 = M.slice(1, 13), mm = k => M12.map(x => sum(P.g.vyplaty.filter(v => v.m === x).map(v => v[k])));
    const riadok = v => `<tr><td><b>${esc(v.meno)}</b><div class="mu sm">${esc(P.zm.get(v.z)?.poz || "")}</div></td><td>${esc(v.uvazok)}</td><td class="r">${cis1(v.hod)}</td><td class="r">${eur2(v.hruba)}</td><td class="r">${v.bonus ? eur2(v.bonus) : "–"}</td><td class="r">${eur2(v.odvZ)}</td><td class="r">${eur2(v.dan)}</td><td class="r"><b>${eur2(v.cista)}</b></td><td class="r">${eur2(v.odvF)}</td><td class="r">${eur2(v.cena)}</td>
      <td>${v.vypl ? `<span class="pill ok">Vyplatené ${v.dv ? dmy(v.dv) : ""}</span>` : '<span class="pill wa">Na vyplatenie</span>'}</td><td class="r nw">${v.vypl ? "" : `<button class="btn g sm2" data-a="vyplUpr" data-id="${v.id}">Upraviť</button> <button class="btn sm2" data-a="vyplatit" data-id="${v.id}">Vyplatiť</button>`}</td></tr>`;
    return hlava("Výplaty", "Mzdy s odvodmi a daňou – hrubá mzda, čistá výplata aj celková cena práce pre fitko.", `<a class="btn g" href="/api/portal/export/vyplaty.csv" download>${IKO.dl}Export (Excel)</a>`)
      + `<div class="filt"><select id="vm" aria-label="Mesiac">${M.slice().reverse().map(x => `<option value="${x}" ${x === m ? "selected" : ""}>${mesN(x)}</option>`).join("")}</select>${!L.length || P.g.zam.some(z => z.aktivny && !L.some(v => v.z === z.id)) ? tlac(`Vypočítať výplaty za ${mesN(m)}`, "vypocitaj") : ""}${nev.length ? tlac(`Vyplatiť všetky (${nev.length})`, "vyplatitVse", { cls: "g" }) : ""}</div>`
      + (L.length ? `<div class="kpis">${kpi("Hrubé mzdy", eur(s("hruba")))}${kpi("Čisté výplaty", eur(s("cista")), "pôjde zamestnancom na účet")}${kpi("Odvody a daň", eur(s("odvZ") + s("dan") + s("odvF")), "poisťovne a daňový úrad")}${kpi("Cena práce spolu", eur(s("cena")), nev.length ? `${nev.length} na vyplatenie · ${eur(sum(nev.map(v => v.cena)))}` : "všetko vyplatené", { cls: nev.length ? "warn" : "" })}</div>`
        + karta(`Výplatná páska · ${mesN(m)}`, tabulka(["Zamestnanec", "Úväzok", "Hodiny", "Hrubá €", "Prémia €", "Odvody zam. €", "Daň €", "Čistá €", "Odvody firma €", "Cena práce €", "Stav", ""], L.map(riadok), { foot: `<tfoot><tr><td colspan="3">Spolu</td><td class="r">${eur2(s("hruba"))}</td><td class="r">${eur2(s("bonus"))}</td><td class="r">${eur2(s("odvZ"))}</td><td class="r">${eur2(s("dan"))}</td><td class="r"><b>${eur2(s("cista"))}</b></td><td class="r">${eur2(s("odvF"))}</td><td class="r"><b>${eur2(s("cena"))}</b></td><td colspan="2"></td></tr></tfoot>` }))
        : karta(`Výplaty · ${mesN(m)}`, prazdne(`Za ${mesN(m)} ešte nie sú vypočítané. Kliknite na „Vypočítať výplaty“ – hodiny sa vezmú z rozpisu smien.`, "🧮")))
      + `<div class="g21">${karta("Cena práce po mesiacoch", graf({ typ: "stlpce", stack: true, h: 240, labels: M12.map(mesK), tips: M12.map(mesN), series: [{ n: "Čisté mzdy", c: "var(--ac)", v: mm("cista") }, { n: "Odvody a daň zamestnancov", c: "var(--s1)", v: M12.map((x, i) => mm("odvZ")[i] + mm("dan")[i]) }, { n: "Odvody firmy", c: "var(--s2)", v: mm("odvF") }], fmt: { os: kratko, tt: eur } }))}
         ${karta("Ako sa počíta mzda", `<ul class="lst calc"><li><span>Odvody zamestnanca<small class="mu">sociálne ${S.zamSP} % + zdravotné ${S.zamZP} % z hrubej mzdy</small></span><b>${cis1(S.zamSP + S.zamZP)} %</b></li><li><span>Nezdaniteľná časť<small class="mu">odpočíta sa zo základu dane</small></span><b>${eur2(S.nczd)}</b></li><li><span>Daň z príjmu<small class="mu">zo základu: hrubá − odvody − nezdaniteľná časť</small></span><b>${S.dan} %</b></li><li><span>Odvody firmy<small class="mu">sociálne ${S.zavSP} % + zdravotné ${S.zavZP} %</small></span><b>${cis1(S.zavSP + S.zavZP)} %</b></li></ul>
           <p class="mu sm">Živnostníci (napr. tréneri na faktúru) bez odvodov firmy. Sadzby sú orientačné – overte ich u účtovníka a zmeňte v ${smie("nastavenia") ? '<a data-go="nastavenia">Nastaveniach</a>' : "Nastaveniach"}.</p>`)}</div>`;
  },
  po() { $("#vm").onchange = e => { P.f.vm = e.target.value; render() } }
};
