/* ============================================================
   REZERVÁCIE A SLUŽBY – osobný tréner, masáže a iné služby na termín + prihlásení na lekcie
   Majiteľ tu nastaví, čo fitko ponúka (služba = kto, kedy, ako dlho, za koľko), členovia si
   termíny rezervujú v appke NEXUS (Domov → Služby fitka) a rezervácie sa tu objavia naživo (SSE).
   Recepcia označí „Prišiel“ a „Zaplatené“ (príjem sa zapíše do Financií) alebo zapíše rezerváciu
   za člena, ktorý volá. Server: server/sluzby.js, pravidlá: src/sluzby-jadro.js.
   ============================================================ */
const TYPY_S = { trener: "Osobný tréner", masaz: "Masáž", ine: "Iná služba" };
const kedyR = r => `${DN[wd(r.d)]} ${new Date(r.d + "T12:00:00").toLocaleDateString("sk-SK", { day: "numeric", month: "numeric" })} · ${r.cas}`;
const zacR = r => new Date(`${r.d}T${r.cas}:00`).getTime(); // začiatok rezervácie v ms
// dni služby: [0,1,2,3,4] ↔ „Po–Pi“, [0,2,4] ↔ „Po, St, Pi“
function dniText(L) {
  const o = []; for (let i = 0; i < L.length; i++) { let j = i; while (L[j + 1] === L[j] + 1) j++; o.push(j - i >= 2 ? DN[L[i]] + "–" + DN[L[j]] : DN.slice(L[i], L[j] + 1).join(", ")); i = j }
  return o.join(", ");
}
function dniZTextu(t) {
  const k = x => DN.findIndex(d => bezD(d) === bezD(x)), out = new Set();
  for (const cast of String(t).replace(/\s*[–-]\s*/g, "–").split(/[,;\s]+/).filter(Boolean)) {
    const [a, b] = cast.split("–"), i = k(a), j = b ? k(b) : i;
    if (i < 0 || j < 0) throw new Error("Dni zadaj ako Po–Pi alebo Po, St, Pi");
    for (let x = i; ; x = (x + 1) % 7) { out.add(x); if (x === j) break }
  }
  return [...out].sort();
}

/* ---------- formuláre ---------- */
function formSluzba(s = {}) {
  const T = P.g.zam.filter(z => z.aktivny);
  formular(s.id ? "Upraviť službu" : "Nová služba", [
    { k: "n", l: "Názov (vidia ho členovia v appke)", v: s.n, req: true, ph: "napr. Osobný tréning 60 min" },
    { k: "typ", l: "Druh", t: "select", v: s.typ || "trener", o: Object.entries(TYPY_S), pol: 1 },
    { k: "z", l: "Kto ju robí", t: "select", v: s.z || "", o: [["", "– externý / ktokoľvek –"], ...T.map(z => [z.id, `${z.meno} · ${z.poz}`])], pol: 1 },
    { k: "min", l: "Dĺžka (min)", t: "number", v: s.min || 60, min: 15, max: 240, pol: 1 }, { k: "cena", l: "Cena (€)", t: "number", v: s.cena ?? 30, min: 0, step: "0.5", pol: 1 },
    { k: "dni", l: "Dni", v: s.dni ? dniText(s.dni) : "Po–Pi", req: true, ph: "Po–Pi alebo Po, St, Pi", pol: 1 },
    { k: "od", l: "Termíny od", t: "time", v: s.od || "08:00", req: true, pol: 1 }, { k: "do", l: "do", t: "time", v: s.do || "20:00", req: true, pol: 1 },
    { k: "popis", l: "Popis pre členov", v: s.popis, ph: "napr. Technika, plán a motivácia" },
    { k: "aktivna", l: "Ponúkať v appke NEXUS", t: "check", v: s.aktivna !== false }
  ], v => formAkcia("sluzba.ulozit", { id: s.id })({ ...v, dni: dniZTextu(v.dni) }),
  { uvod: "Appka ponúkne termíny od – do po dĺžke služby (max. po hodine). Ak službu robí zamestnanec, neponúkne čas, keď má inú rezerváciu alebo vedie lekciu.", ...(s.id ? { zmaz: () => akcia("sluzba.zmazat", { id: s.id }), zmazT: "Zmazať službu" } : {}) });
}
AKC.sluzba = el => formSluzba((P.g.sluzby || []).find(s => s.id === el.dataset.id) || {});
// recepcia: rezervácia za člena (telefonát / pri pulte)
AKC.rezNova = () => {
  const S = (P.g.sluzby || []).filter(s => s.aktivna), L = (P.g.lekcie || []).slice().sort((a, b) => a.den - b.den || a.cas.localeCompare(b.cas));
  formular("Nová rezervácia za člena", [
    { k: "kod", l: "Kód člena", req: true, ph: "napr. NXS-48213-MN", pomoc: "Kód je v appke člena (Domov → QR) aj v jeho detaile v Členoch." },
    { k: "co", l: "Čo", t: "select", o: [...S.map(s => [`sluzba:${s.id}`, `${s.n}${s.z ? " · " + (P.zm.get(s.z)?.meno || "") : ""} (${eur(s.cena)})`]), ...L.map(l => [`lekcia:${l.id}`, `Lekcia: ${l.n} · ${DN[l.den]} ${l.cas}`])] },
    { k: "d", l: "Dátum", t: "date", v: P.dnes, req: true, pol: 1 }, { k: "cas", l: "Čas (pri službe)", t: "time", v: "16:00", pol: 1 }
  ], formAkcia("rezervacia.nova"), { ok: "Rezervovať", uvod: "Platia rovnaké pravidlá ako v appke: najbližších 7 dní, voľný termín, kapacita lekcie." });
};
AKC.rzPrisiel = el => akcia("rezervacia.prisiel", { id: el.dataset.id });
AKC.rzZrus = async el => { const r = P.g.rezervacie.find(r => r.id === el.dataset.id); if (await potvrd(`Zrušiť rezerváciu: ${r.meno} – ${r.n} (${kedyR(r)})?`, "Zrušiť rezerváciu")) akcia("rezervacia.zrusit", { id: r.id }) };
AKC.rzZaplat = el => {
  const r = P.g.rezervacie.find(r => r.id === el.dataset.id);
  formular(`Zaplatiť ${eur(r.cena, 2)}`, [{ k: "platba", l: `${r.meno} – ${r.n} (${kedyR(r)})`, t: "select", o: [["karta", "Kartou"], ["hotovost", "V hotovosti"]] }],
    formAkcia("rezervacia.zaplatit", { id: r.id }), { ok: "Zaplatené", uvod: "Platba sa zapíše do Financií (Osobné tréningy / Iné) a člen sa označí ako prítomný." });
};
AKC.storno = () => formular("Zrušenie rezervácie v appke", [{ k: "h", l: "Najneskôr koľko hodín pred začiatkom", t: "number", v: P.g.nast.storno ?? 2, min: 0, max: 72 }], formAkcia("nast.storno"), { uvod: "Neskôr už člen termín v appke nezruší – musí zavolať na recepciu (ochrana pred „no-show“)." });

/* ---------- obrazovka ---------- */
VIEWS.rezervacie = {
  t: "Rezervácie a služby",
  h() {
    const R = P.g.rezervacie || [], S = P.g.sluzby || [], L = P.g.lekcie || [], dnes = P.dnes, zajtra = plusDni(dnes, 1), do7 = plusDni(dnes, 6), now = Date.now();
    const ok = R.filter(r => r.stav !== "zrusena"), f = P.f.rz || "dnes", mes = dnes.slice(0, 7);
    const vyber = { dnes: r => r.d === dnes, zajtra: r => r.d === zajtra, tyzden: r => r.d >= dnes && r.d <= do7, minule: r => r.d < dnes && r.d >= plusDni(dnes, -14) };
    const V = (f === "zrusene" ? R.filter(r => r.stav === "zrusena") : ok.filter(vyber[f] || vyber.dnes)).sort((a, b) => (f === "minule" ? -1 : 1) * (zacR(a) - zacR(b)));
    // obsadenosť lekcií na najbližších 7 dní
    const LT = []; for (let d = dnes; d <= do7; d = plusDni(d, 1)) for (const l of L.filter(l => l.den === wd(d))) LT.push({ l, d, n: ok.filter(r => r.typ === "lekcia" && r.ref === l.id && r.d === d).length });
    const obs = LT.length ? sum(LT.map(x => x.n)) / sum(LT.map(x => x.l.kap)) * 100 : 0;
    const trzba = sum(ok.filter(r => r.zapl && r.cena && r.d.startsWith(mes)).map(r => r.cena)), dlh = ok.filter(r => r.cena && !r.zapl && zacR(r) < now);
    const appP = ok.length ? ok.filter(r => r.kto === "app").length / ok.length * 100 : 0;
    const pocet = k => k === "zrusene" ? R.filter(r => r.stav === "zrusena").length : ok.filter(vyber[k]).length;

    const stavR = r => r.stav === "zrusena" ? `<span class="pill no">Zrušil(a) ${esc(r.zrusKto || "")}</span>`
      : `${r.prisiel ? '<span class="pill ok">Prišiel</span>' : zacR(r) < now ? '<span class="pill wa">Neprišiel?</span>' : '<span class="pill in">Čaká</span>'} ${r.cena ? (r.zapl ? '<span class="pill ok">Zaplatené</span>' : '<span class="pill mu">Nezaplatené</span>') : ""}`;
    const akcieR = r => r.stav === "zrusena" ? "" : `<button class="btn g sm2" data-a="rzPrisiel" data-id="${r.id}">${r.prisiel ? "Neprišiel" : "Prišiel ✓"}</button>`
      + (r.cena && !r.zapl ? ` <button class="btn sm2" data-a="rzZaplat" data-id="${r.id}">Zaplatiť</button>` : "")
      + (zacR(r) > now ? ` <button class="btn g sm2 dng" data-a="rzZrus" data-id="${r.id}">Zrušiť</button>` : "");
    const riadokS = r => `<tr><td><b>${kedyR(r)}</b><div class="mu sm">${r.min} min · ${r.kto === "app" ? "z appky" : "recepcia"}</div></td><td><a class="cl" data-go="clenovia/${r.c}">${av(r.meno, 28)}<span>${esc(r.meno)}<small class="mu">${esc(r.kod || "")}</small></span></a></td>`
      + `<td><b>${esc(r.n)}</b><div class="mu sm">${esc(r.tr || "–")}</div></td><td class="r">${r.cena ? eur(r.cena) : "v cene"}</td><td>${stavR(r)}</td><td class="r" style="white-space:nowrap">${akcieR(r)}</td></tr>`;

    // lekcie vo vybranom období: jeden riadok = jedna lekcia v daný deň, rozbaliteľný zoznam prihlásených
    const lekV = []; for (const r of V.filter(r => r.typ === "lekcia")) { const k = r.ref + r.d; let x = lekV.find(x => x.k === k); if (!x) lekV.push(x = { k, r, L: [] }); x.L.push(r) }
    const lekR = ({ r, L: X }) => { const l = L.find(l => l.id === r.ref), kap = l?.kap || X.length, p = X.length / kap * 100;
      return `<details class="lekd"><summary><span class="lc"><b>${kedyR(r)}</b> · ${r.min} min</span><b>${esc(r.n)}</b><span class="mu sm">${esc(r.tr || "bez trénera")}${r.sala ? " · " + esc(r.sala) : ""}</span><span class="lkb">${bar(p, p >= 90 ? "wa" : "")}<span class="sm">${X.length}/${kap}</span></span></summary>`
        + `<div class="lekl">${X.map(x => `<span class="lekc">${av(x.meno, 24)}${esc(x.meno)}${f !== "zrusene" ? `<button class="pill ${x.prisiel ? "ok" : "mu"}" data-a="rzPrisiel" data-id="${x.id}" title="Prišiel / neprišiel">${x.prisiel ? "✓ prišiel" : "prišiel?"}</button>` : ""}</span>`).join("")}</div></details>` };

    const SR = V.filter(r => r.typ === "sluzba");
    return hlava("Rezervácie a služby", "Osobný tréner, masáže a lekcie – členovia si termíny rezervujú v appke NEXUS, tu ich vidíte naživo.",
      tlac("Nová rezervácia", "rezNova", { ic: "plus" }) + tlac("Nová služba", "sluzba", { ic: "plus", cls: "g" }))
      + `<div class="kpis">${kpi("Dnes", cis(pocet("dnes")), `${ok.filter(r => r.d === dnes && r.typ === "sluzba").length} služieb · ${ok.filter(r => r.d === dnes && r.typ === "lekcia").length} na lekcie`)}${kpi("Najbližších 7 dní", cis(pocet("tyzden")), `${pct(appP)} rezervácií z appky`)}`
      + `${kpi("Obsadenosť lekcií (7 dní)", pct(obs), "", { extra: bar(obs) })}${kpi("Služby – tržba " + mesN(mes).split(" ")[0], eur(trzba), dlh.length ? `<span class="bad">${dlh.length} nezaplatených · ${eur(sum(dlh.map(r => r.cena)))}</span>` : "všetko zaplatené")}</div>`
      + chips("rz", [["dnes", "Dnes", pocet("dnes")], ["zajtra", "Zajtra", pocet("zajtra")], ["tyzden", "7 dní", pocet("tyzden")], ["minule", "Posledných 14 dní"], ["zrusene", "Zrušené", pocet("zrusene")]], f)
      + karta(`Služby na termín <em class="cnt">${SR.length}</em>`, tabulka(["Kedy", "Člen", "Služba · kto", "Cena", "Stav", ""], SR.map(riadokS), { prazdne: "V tomto období nie je žiadna rezervácia služby." }))
      + karta(`Skupinové lekcie <em class="cnt">${lekV.length}</em>`, lekV.length ? `<div class="lekz">${lekV.map(lekR).join("")}</div>` : prazdne("Na lekcie sa v tomto období nikto neprihlásil.", "🧘"), { sub: "Ťuknite na lekciu – zoznam prihlásených. Rozvrh lekcií sa mení v sekcii Rozvrh lekcií.", r: `<a class="lnk" data-go="rozvrh">Rozvrh lekcií ›</a>` })
      + karta(`Ponuka služieb <em class="cnt">${S.length}</em>`, tabulka(["Služba", "Kto", "Dĺžka", "Cena", "Kedy sa dá rezervovať", ""], S.map(s => `<tr><td><b>${esc(s.n)}</b>${s.aktivna ? "" : ' <span class="pill mu">skrytá</span>'}<div class="mu sm">${esc(TYPY_S[s.typ])}${s.popis ? " · " + esc(s.popis) : ""}</div></td><td>${esc(P.zm.get(s.z)?.meno || "externý / ktokoľvek")}</td><td>${s.min} min</td><td class="r">${eur(s.cena)}</td><td>${dniText(s.dni)} · ${s.od}–${s.do}</td><td class="r"><button class="btn g sm2" data-a="sluzba" data-id="${s.id}">Upraviť</button></td></tr>`), { prazdne: "Zatiaľ žiadne služby – pridajte napr. osobný tréning alebo masáž." }),
        { sub: `Člen môže v appke zrušiť rezerváciu najneskôr ${P.g.nast.storno ?? 2} h pred začiatkom.`, r: smie("nastavenia") ? `<button class="btn g sm2" data-a="storno">Pravidlo zrušenia</button>` : "" });
  }
};
