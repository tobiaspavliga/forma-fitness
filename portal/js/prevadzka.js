/* ============================================================
   PREVÁDZKA: Prehľad (s NEXUS Asistentom), Recepcia (turniket naživo),
   Rozvrh lekcií, Stroje a vybavenie, Bar a shop
   ============================================================ */

/* ---------- pomocné výpočty prevádzky ---------- */
const otv = (d = P.dnes) => P.g.nast.otv[wd(d)].map(x => +x.slice(0, 2)); // [od, do] hodina
const obsStav = p => p >= 85 ? ["no", "Plno"] : p >= 60 ? ["wa", "Rušno"] : ["ok", "Voľno"];
// koľko ľudí zvyčajne príde do tejto hodiny (priemer rovnakého dňa za 8 týždňov)
function typDoTeraz() { const h = new Date().getHours(), m = new Date().getMinutes(), H = P.g.agg.heat[wd(P.dnes)]; return sum(H.slice(0, h)) + H[h] * m / 60 }
const dalsiServis = s => plusDni(s.servis, s.interval);
const naSmene = (t = new Date()) => { const d = (t.getDay() + 6) % 7, hh = t.toTimeString().slice(0, 5); return (P.g.smeny || []).filter(s => s.den === d && s.od <= hh && s.do > hh).map(s => P.zm.get(s.z)).filter(Boolean) };

/* ---------- NEXUS Asistent: odporúčania vypočítané z dát fitka ---------- */
function asistent() {
  const g = P.g, a = g.agg, L = [];
  if (g.clenovia) {
    const riz = g.clenovia.filter(c => c._r.s >= 60), konci = g.clenovia.filter(c => c._s === "konci");
    if (riz.length) L.push({ w: 9, ic: "pozor", t: `${riz.length} ${tvar(riz.length, "člen má", "členovia majú", "členov má")} vysoké riziko odchodu`, d: "Dlho neprišli alebo chodia menej. Pošlite im povzbudenie alebo ponuku skôr, než permanentku nepredĺžia.", go: "clenovia?riziko", btn: "Zobraziť" });
    if (konci.length) { const sumK = sum(konci.map(c => P.pl.get(c.planId)?.cena || 0)); L.push({ w: 8, ic: "cennik", t: `${konci.length} ${tvar(konci.length, "permanentka končí", "permanentky končia", "permanentiek končí")} do 7 dní`, d: `Pripomienka v appke môže priniesť až ${eur(sumK)} z predĺžení.`, go: "clenovia?konci", btn: "Zoznam" }) }
  }
  // najrušnejšia hodina týždňa
  let mx = [0, 0, 0]; a.heat.forEach((r, d) => r.forEach((v, h) => v > mx[0] && (mx = [v, d, h])));
  if (mx[0] > 0) L.push({ w: 5, ic: "recepcia", t: `Špička: ${DNI[mx[1]].toLowerCase()} ${mx[2]}:00 – ${mx[2] + 1}:00`, d: `Priemerne ${cis1(mx[0])} príchodov za hodinu. Posilnite recepciu, alebo ponúknite lacnejšiu dopoludňajšiu permanentku na rozloženie návštev.`, go: "analytika", btn: "Analytika" });
  if (g.stroje) {
    const po = g.stroje.filter(s => dalsiServis(s) < P.dnes), por = g.stroje.filter(s => s.stav !== "ok");
    if (por.length) L.push({ w: 8, ic: "pozor", t: `${por.length} ${tvar(por.length, "stroj je", "stroje sú", "strojov je")} mimo prevádzky`, d: por.map(s => s.n).join(", "), go: "stroje", btn: "Stroje" });
    if (po.length) L.push({ w: 6, ic: "stroje", t: `${po.length} ${tvar(po.length, "stroj je", "stroje sú", "strojov je")} po termíne servisu`, d: po.map(s => s.n).join(", "), go: "stroje", btn: "Naplánovať" });
  }
  // hudba: bez licencií SOZA / SLOVGRAM sa vo fitku hrať nesmie; pripomenúť aj blížiaci sa koniec platnosti
  if (g.hudba && smie("hudba")) { const l = g.hudba.licencie || {}, chyba = ["soza", "slovgram"].filter(k => !l[k]?.cislo || (l[k].do && l[k].do < P.dnes)), konci = ["soza", "slovgram"].filter(k => l[k]?.do && l[k].do >= P.dnes && l[k].do <= plusDni(P.dnes, 30));
    if (chyba.length) L.push({ w: 6, ic: "hudba", t: "Hudba vo fitku bez platnej licencie", d: `Chýba alebo vypršala licencia ${chyba.map(k => k.toUpperCase()).join(" a ")}. Verejné prehrávanie hudby v prevádzke bez nej porušuje autorský zákon.`, go: "hudba", btn: "Licencie" });
    else if (konci.length) L.push({ w: 5, ic: "hudba", t: `Licencia ${konci.map(k => k.toUpperCase()).join(" a ")} končí do 30 dní`, d: "Predĺžte ju včas, aby hudba mohla hrať bez prerušenia.", go: "hudba", btn: "Licencie" }) }
  if (g.produkty) { const nm = g.produkty.filter(p => p.min && p.sklad < p.min); if (nm.length) L.push({ w: 6, ic: "shop", t: `Doplniť sklad: ${nm.length} ${tvar(nm.length, "položka", "položky", "položiek")}`, d: nm.map(p => `${p.n} (${p.sklad} ks)`).join(", "), go: "shop", btn: "Shop" }) }
  if (g.vyplaty) { const m = mesiace(2)[0], nv = g.vyplaty.filter(v => v.m === m && !v.vypl); if (nv.length) L.push({ w: 7, ic: "vyplaty", t: `Výplaty za ${mesN(m)} čakajú na vyplatenie`, d: `${nv.length} zamestnancov · cena práce ${eur(sum(nv.map(v => v.cena)))}`, go: "vyplaty", btn: "Výplaty" }) }
  if (g.tx && g.rozpocet) {
    const m = P.dnes.slice(0, 7), over = Object.entries(g.rozpocet).filter(([k, v]) => v && (mes(m).kat[k] || 0) > v && k !== "Mzdy");
    if (over.length) L.push({ w: 7, ic: "rozpocet", t: "Prekročený rozpočet", d: over.map(([k, v]) => `${k}: ${eur(mes(m).kat[k])} z ${eur(v)}`).join(", "), go: "rozpocet", btn: "Rozpočet" });
    const [m0, m1] = mesiace(2), app = x => { const k = mes(x).kanal; return sum(Object.values(k)) ? (k.app || 0) / sum(Object.values(k)) * 100 : 0 };
    if (app(m1) || app(m0)) L.push({ w: 4, ic: "app", t: `Appka NEXUS: ${pct(app(m1))} predajov permanentiek`, d: `Minulý mesiac ${pct(app(m0))}. Objednávky z appky sa započítajú po potvrdení platby na recepcii.`, go: "financie", btn: "Financie" });
    const { nakl, bz } = bodZvratu();
    if (nakl && bz) { L.push({ w: bz > P.aktivni ? 9 : 3, ic: "financie", t: `Bod zvratu: ${cis(bz)} členov`, d: bz > P.aktivni ? `Máte ${cis(P.aktivni)} aktívnych – chýba ${cis(bz - P.aktivni)} na pokrytie nákladov z permanentiek.` : `Máte ${cis(P.aktivni)} aktívnych – rezerva ${cis(P.aktivni - bz)} členov nad nákladmi.`, go: "rozpocet", btn: "Rozpočet" }) }
  }
  if (g.leady) { const st = g.leady.filter(l => l.stav === "novy" && rozdiel(l.d, P.dnes) >= 1); if (st.length) L.push({ w: 5, ic: "marketing", t: `${st.length} ${tvar(st.length, "nový záujemca čaká", "noví záujemcovia čakajú", "nových záujemcov čaká")} na kontakt`, d: "Záujemca kontaktovaný do 24 hodín sa stane členom výrazne častejšie.", go: "marketing", btn: "Záujemcovia" }) }
  return L.filter(x => smie(x.go.split("?")[0])).sort((a, b) => b.w - a.w);
}
const asistentHTML = (n = 6) => { const L = asistent().slice(0, n); return L.length ? `<div class="ins">${L.map(x => `<div class="in ${x.w >= 7 ? "hot" : ""}"><span class="ii">${IKO[x.ic] || IKO.ziarovka}</span><div><b>${esc(x.t)}</b><p class="mu sm">${esc(x.d)}</p></div>${x.go ? `<button class="btn g sm2" data-go="${x.go}">${x.btn}</button>` : ""}</div>`).join("")}</div>` : prazdne("Všetko je v poriadku – žiadne upozornenia.", "✅") };

/* ---------- živé dianie (udalosti zo servera + posledné nákupy a príchody) ---------- */
function dianie(n = 9) {
  const L = P.feed.map(e => ({ t: e.t, ic: e.typ === "odmietnute" ? "⛔" : e.typ === "nakup" ? "💳" : e.typ === "vstup" ? "🚪" : "✏️", text: e.text, nove: true }));
  const ev = new Set(P.feed.filter(e => e.clen).map(e => e.clen + e.typ)); // už ukázané zo živých udalostí
  if (P.g.tx) for (const t of P.g.tx.slice(-60)) if (t.kat === "Permanentky" && t.clen && t.t > Date.now() - 3 * 864e5 && !ev.has(t.clen + "nakup")) L.push({ t: t.t, ic: t.kanal === "app" ? "📱" : "💳", text: `${P.cl?.get(t.clen)?.meno || "Člen"} – ${t.popis} (${eur2(t.suma)})${t.kanal === "app" ? " · appka" : ""}` });
  for (const v of P.g.agg.vnutri.slice(-8)) if (!ev.has(v.c + "vstup")) L.push({ t: v.i, ic: "🚪", text: `${P.cl?.get(v.c)?.meno || "Člen"} prišiel(a) do fitka` });
  const vid = new Set(); // bez duplikátov (udalosť zo servera aj záznam z dát)
  return L.sort((a, b) => b.t - a.t).filter(x => { const k = x.text.slice(0, 40); if (vid.has(k)) return false; vid.add(k); return true }).slice(0, n);
}
const casPred = t => { const m = Math.round((Date.now() - t) / 6e4); return m < 1 ? "teraz" : m < 60 ? `pred ${m} min` : m < 1440 ? `pred ${Math.floor(m / 60)} h` : dmy(iso(t)) };

/* ============================================================
   PREHĽAD
   ============================================================ */
VIEWS.prehlad = {
  t: "Prehľad",
  h() {
    const g = P.g, a = g.agg, o = a.obsadenost, op = o / g.kapacita * 100, [stc, stt] = obsStav(op), h = new Date().getHours();
    const pozdrav = h < 10 ? "Dobré ráno" : h < 18 ? "Dobrý deň" : "Dobrý večer", m = P.dnes.slice(0, 7), [m0] = mesiace(2), den = +P.dnes.slice(8);
    const typ = typDoTeraz(), [o1, o2] = otv();
    let k = kpi("Práve vo fitku", `${o}<small> / ${g.kapacita}</small>`, `<span class="pill ${stc}">${stt}</span> ${pct(op)} kapacity`, { extra: bar(op, stc), go: "recepcia", cls: "big" });
    k += kpi("Vstupy dnes", cis(a.dnesVstupy), `zvyčajne ${cis(typ)} do tejto hodiny ${trend(a.dnesVstupy, typ)}`, { go: "analytika" });
    if (g.clenovia) { const nov = g.clenovia.filter(c => c.od >= plusDni(P.dnes, -30)).length; k += kpi("Aktívni členovia", cis(P.aktivni), `+${cis(nov)} nových za 30 dní`, { go: "clenovia" }) }
    if (g.tx) {
      const teraz = mes(m).P, minule = sum(Object.entries(mes(m0).dniP).filter(([d]) => +d.slice(8) <= den).map(x => x[1]));
      k += kpi(`Príjmy · ${MES[+m.slice(5) - 1]}`, eur(teraz), `${trend(teraz, minule)} oproti rovnakému obdobiu minulého mesiaca`, { go: "financie" });
      k += kpi("Opakovaný príjem (MRR)", eur(P.mrr), `${eur(P.aktivni ? P.mrr / P.aktivni : 0, 2)} na aktívneho člena`, { go: "financie" });
    } else if (g.clenovia) k += kpi("Končia do 7 dní", cis(g.clenovia.filter(c => c._s === "konci").length), "permanentky na predĺženie", { go: "clenovia" });
    const hod = Array.from({ length: o2 - o1 + 1 }, (_, i) => o1 + i);
    const gObs = graf({ typ: "ciara", h: 230, labels: hod.map(x => x + ":00"), area: true, aria: "Obsadenosť dnes po hodinách",
      series: [{ n: "Dnes", c: "var(--ac)", v: hod.map(x => x <= h ? a.hodDnes[x] : null) }, { n: `Zvyčajný ${DNI[wd(P.dnes)].toLowerCase()}`, c: "var(--mu)", dash: true, v: hod.map(x => a.hodTyp[x]) }], fmt: { tt: v => `${cis1(v)} ľudí` } });
    const D = dianie();
    let html = hlava(`${pozdrav}, ${esc(P.ja.meno.split(" ")[0])}`, `${esc(g.nazov)} · ${DNI[wd(P.dnes)]} ${dmy(P.dnes)}`, smie("recepcia") ? tlac("Otvoriť recepciu", "#recepcia", { ic: "recepcia" }) : "")
      + zaciatok() + `<div class="kpis">${k}</div>`
      + `<div class="g21">${karta("Obsadenosť počas dňa", gObs, { sub: "Koľko ľudí bolo vo fitku v každú hodinu – dnes oproti priemeru rovnakého dňa za posledné 2 mesiace." })}
         ${karta(`<span class="dot ${P.zivo ? "on" : ""}"></span>Živé dianie`, D.length ? `<ul class="feed">${D.map(x => `<li class="${x.nove ? "nove" : ""}"><span>${x.ic}</span><div>${esc(x.text)}<small class="mu">${casPred(x.t)}</small></div></li>`).join("")}</ul>` : prazdne("Zatiaľ ticho. Nákupy z appky a príchody sa tu ukážu okamžite.", "📡"), { sub: "Nákupy permanentiek v appke a pípnutia turniketu – bez obnovenia stránky." })}</div>`
      + karta(`${IKO.ziarovka} NEXUS Asistent`, asistentHTML(), { sub: "Odporúčania vypočítané z vašich dát – čo urobiť dnes, aby fitko zarábalo viac." , cls: "asist" });
    if (g.tx) {
      const dni = Array.from({ length: 30 }, (_, i) => plusDni(P.dnes, i - 29)), dp = d => mes(d.slice(0, 7)).dniP[d] || 0;
      const kan0 = {}; // predaj permanentiek členom za 30 dní podľa kanála
      for (const t of g.tx) if (t.kat === "Permanentky" && t.clen && t.d >= dni[0]) kan0[t.kanal] = (kan0[t.kanal] || 0) + t.suma;
      html += `<div class="g21">${karta("Príjmy za posledných 30 dní", graf({ typ: "stlpce", h: 220, labels: dni.map(d => +d.slice(8) + "."), tips: dni.map(d => `${DN[wd(d)]} ${dmy(d)}`), series: [{ n: "Príjmy", c: "var(--ac)", v: dni.map(dp) }], hl: 29, fmt: { os: kratko, tt: eur } }))}
        ${karta("Predaj permanentiek podľa kanála", donut([["app", "Appka NEXUS", "var(--ac)"], ["recepcia", "Recepcia", "var(--s2)"], ["web", "Web", "var(--s1)"]].map(([k, n, c]) => ({ n, c, v: kan0[k] || 0 })), { stred: pct(sum(Object.values(kan0)) ? (kan0.app || 0) / sum(Object.values(kan0)) * 100 : 0), sub: "cez appku" }), { sub: "Posledných 30 dní" })}</div>`;
    }
    return html;
  }
};

/* nákupy z appky: permanentka platí až po potvrdení platby */
function objednavky() {
  const L = P.g.objednavky || []; if (!L.length) return "";
  return karta(`Čaká na zaplatenie <em class="cnt">${L.length}</em>`, tabulka(["Člen", "Permanentka", "Cena €", "Objednané", ""], L.map(o => { const c = P.cl.get(o.c); return `<tr><td>${c ? `<a class="cl" data-go="clenovia/${esc(c.id)}">${av(c.meno, 28)}${esc(c.meno)}</a>` : "?"}</td><td>${esc(o.planN)}</td><td class="r"><b>${eur2(o.suma)}</b></td><td>${casPred(o.t)}</td><td class="r nw">${tlac("Zaplatené", "objOk", { id: o.id, cls: "sm2" })} ${tlac("Zrušiť", "objZrus", { id: o.id, cls: "g sm2" })}</td></tr>` })), { sub: "Objednávky z appky – permanentka začne platiť, až keď tu potvrdíš platbu." });
}
AKC.objOk = el => { const o = P.g.objednavky.find(o => o.id === el.dataset.id); if (!o) return;
  formular("Zaplatené – " + (P.cl.get(o.c)?.meno || "člen"), [{ k: "platba", l: "Spôsob platby", t: "select", v: "karta", o: [["karta", "Karta (terminál)"], ["hotovost", "Hotovosť"], ["prevod", "Bankový prevod"]] }], formAkcia("objednavka.potvrdit", { id: o.id }), { ok: "Potvrdiť platbu", uvod: `${esc(o.planN)} za <b>${eur2(o.suma)}</b>` }) };
AKC.objZrus = async el => { const o = P.g.objednavky.find(o => o.id === el.dataset.id); if (o && await potvrd(`Zrušiť objednávku ${o.planN} – ${P.cl.get(o.c)?.meno || "člen"}?`, "Zrušiť objednávku")) akcia("objednavka.zrusit", { id: o.id }) };

/* ============================================================
   RECEPCIA – turniket naživo: pípnutie kódu z appky, kto je vo fitku, predpoveď
   ============================================================ */
AKC.pipni = el => pipni(el.dataset.id ? { id: el.dataset.id } : { kod: $("#rk").value.trim() });
async function pipni(d) {
  if (!d.id && !d.kod) return toast("Zadaj kód alebo vyber člena", "bad");
  const c = d.id ? P.cl.get(d.id) : P.g.clenovia.find(c => c.kod === d.kod.toUpperCase());
  try { const r = await api("/api/portal/akcia", { a: "vstup.prichod", d }); await nacitaj(); P.rec = { ok: true, c: c && P.cl.get(c.id), text: "Vstup povolený" } }
  catch (e) { P.rec = { ok: false, c, text: e.message } }
  P.recQ = ""; render(); setTimeout(() => $("#rk")?.focus(), 30);
}
AKC.odchod = el => akcia("vstup.odchod", { id: el.dataset.id });
VIEWS.recepcia = {
  t: "Recepcia",
  h() {
    const g = P.g, a = g.agg, o = a.obsadenost, op = o / g.kapacita * 100, [stc, stt] = obsStav(op), h = new Date().getHours(), [o1, o2] = otv();
    const R = P.rec, rc = R?.c, smena = g.smeny ? naSmene() : [];
    const vys = R ? `<div class="scan ${R.ok ? "ok" : "no"}" role="status"><div class="si">${R.ok ? "✓" : "✕"}</div><div><b>${esc(R.text)}</b>${rc ? `<div>${esc(rc.meno)} · ${esc(rc.planN || "bez permanentky")}${rc.do ? ` · platí do ${dmy(rc.do)}` : ""}${rc.vstupyZost != null ? ` · zostáva ${rc.vstupyZost} vstupov` : ""}</div>` : ""}</div>${rc ? `<button class="btn g sm2" data-go="clenovia/${rc.id}">Detail člena</button>` : ""}</div>` : "";
    const hod = Array.from({ length: o2 - o1 }, (_, i) => o1 + i);
    const gPred = graf({ typ: "stlpce", stack: true, h: 200, labels: hod.map(x => x + ""), tips: hod.map(x => `${x}:00 – ${x + 1}:00`), aria: "Obsadenosť a predpoveď",
      series: [{ n: "Skutočnosť", c: "var(--ac)", v: hod.map(x => x <= h ? a.hodDnes[x] : 0) }, { n: "Predpoveď", c: "color-mix(in srgb,var(--ac) 35%,transparent)", v: hod.map(x => x > h ? a.hodTyp[x] : 0) }], fmt: { tt: v => `${cis1(v)} ľudí` } });
    const vn = a.vnutri.slice().sort((x, y) => y.i - x.i).map(v => ({ v, c: P.cl.get(v.c) })).filter(x => x.c);
    return hlava("Recepcia · turniket", "Pípnutie kódu z appky NEXUS alebo vyhľadanie člena. Neplatná permanentka turniket neotvorí.")
      + objednavky()
      + `<div class="g21"><section class="card"><div class="ch"><h3>Vstup do fitka</h3></div>
          <div class="scanin"><input id="rk" placeholder="Kód z appky (NXS-…) alebo meno člena" autocomplete="off" value="${esc(P.recQ || "")}" aria-label="Kód alebo meno člena"><button class="btn" data-a="pipni">Pípnuť vstup</button></div>
          <div id="rkL" class="sug"></div>${vys}</section>
        <div class="kpis k2">${kpi("Vo fitku", `${o}<small> / ${g.kapacita}</small>`, `<span class="pill ${stc}">${stt}</span>`, { extra: bar(op, stc) })}${kpi("Voľné miesta", cis(Math.max(0, g.kapacita - o)))}${kpi("Príchody dnes", cis(a.dnesVstupy))}${kpi("Na smene", smena.length ? smena.map(z => esc(z.meno.split(" ")[0])).join(", ") : "–", smena.map(z => esc(z.poz)).join(", "))}</div></div>`
      + karta(`Kto je vo fitku <em class="cnt">${vn.length}</em>`, tabulka(["Člen", "Permanentka", "Prišiel", "Vnútri", ""], vn.map(({ v, c }) => `<tr><td><a class="cl" data-go="clenovia/${c.id}">${av(c.meno, 28)}${esc(c.meno)}</a></td><td>${esc(c.planN)}</td><td>${hm(v.i)}</td><td>${Math.round((Date.now() - v.i) / 6e4)} min</td><td class="r"><button class="btn g sm2" data-a="odchod" data-id="${v.id}">Odchod</button></td></tr>`), { prazdne: "Vo fitku momentálne nikto nie je." }), { sub: "Kto zabudne pípnuť pri odchode, odhlási sa automaticky po 90 minútach (vstup cez turniket alebo recepciu)." })
      + karta("Obsadenosť dnes a predpoveď", gPred, { sub: "Plné stĺpce = skutočnosť, svetlé = predpoveď podľa rovnakého dňa za posledné 2 mesiace." });
  },
  po() {
    const i = $("#rk"); if (!i) return;
    const navrhy = () => { // našepkávač členov podľa mena / kódu
      P.recQ = i.value; const q = bezD(i.value.trim()); if (q.length < 2) return $("#rkL").innerHTML = "";
      const L = P.g.clenovia.filter(c => bezD(c.meno).includes(q) || c.kod.toLowerCase().includes(q)).slice(0, 6);
      $("#rkL").innerHTML = L.map(c => `<button data-a="pipni" data-id="${c.id}">${av(c.meno, 26)}<span>${esc(c.meno)}<small class="mu">${esc(c.kod)} · ${esc(c.planN || "–")}</small></span>${pill(c._s)}</button>`).join("");
    };
    i.oninput = navrhy; i.onkeydown = e => { if (e.key === "Enter") pipni({ kod: i.value.trim() }) };
    if (!P.rec) i.focus(); navrhy();
  }
};
const bezD = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/* ============================================================
   ROZVRH SKUPINOVÝCH LEKCIÍ
   ============================================================ */
function formLekcia(l = {}) {
  const T = P.g.zam.filter(z => z.aktivny);
  formular(l.id ? "Upraviť lekciu" : "Nová lekcia", [
    { k: "n", l: "Názov lekcie", v: l.n, req: true, ph: "napr. Jóga" }, { k: "z", l: "Tréner", t: "select", v: l.z, o: [["", "– bez trénera –"], ...T.map(z => [z.id, z.meno])] },
    { k: "den", l: "Deň", t: "select", v: l.den ?? 0, o: DNI.map((d, i) => [i, d]), pol: 1 }, { k: "cas", l: "Začiatok", t: "time", v: l.cas || "18:00", req: true, pol: 1 },
    { k: "min", l: "Dĺžka (min)", t: "number", v: l.min || 60, min: 15, max: 240, pol: 1 }, { k: "kap", l: "Kapacita", t: "number", v: l.kap || 15, min: 1, max: 200, pol: 1 },
    { k: "sala", l: "Sála", v: l.sala || "Veľká sála" }
  ], formAkcia("lekcia.ulozit", { id: l.id }), l.id ? { zmaz: () => akcia("lekcia.zmazat", { id: l.id }), zmazT: "Zrušiť lekciu" } : {});
}
AKC.lekcia = el => formLekcia(P.g.lekcie.find(l => l.id === el.dataset.id) || {});
VIEWS.rozvrh = {
  t: "Rozvrh lekcií",
  h() {
    // prihlásení = rezervácie z appky (src/sluzby-jadro.js) na najbližší termín lekcie (dnes až o 6 dní)
    const R = (P.g.rezervacie || []).filter(r => r.typ === "lekcia" && r.stav !== "zrusena"), dTerm = l => plusDni(P.dnes, (l.den - wd(P.dnes) + 7) % 7);
    const L = P.g.lekcie.map(l => ({ ...l, d: dTerm(l), prihl: R.filter(r => r.ref === l.id && r.d === dTerm(l)).length })), ob = L.length ? sum(L.map(l => l.prihl)) / sum(L.map(l => l.kap)) * 100 : 0;
    const top = L.slice().sort((a, b) => b.prihl / b.kap - a.prihl / a.kap)[0], tr = {};
    L.forEach(l => { if (l.z) tr[l.z] = (tr[l.z] || 0) + 1 });
    const tt = Object.entries(tr).sort((a, b) => b[1] - a[1])[0], dnes = wd(P.dnes);
    return hlava("Rozvrh skupinových lekcií", "Týždenný rozvrh – cvičenci sa prihlasujú v appke NEXUS (počty = najbližší termín).", tlac("Rezervácie", "#rezervacie", { cls: "g" }) + tlac("Nová lekcia", "lekcia", { ic: "plus" }))
      + `<div class="kpis">${kpi("Lekcií týždenne", cis(L.length))}${kpi("Priemerná obsadenosť", pct(ob), "", { extra: bar(ob) })}${kpi("Najobľúbenejšia", top ? esc(top.n) : "–", top ? `${DNI[top.den]} ${top.cas} · ${top.prihl}/${top.kap}` : "")}${kpi("Najviac lekcií vedie", tt ? esc(P.zm.get(tt[0])?.meno || "–") : "–", tt ? `${tt[1]} lekcií týždenne` : "")}</div>`
      + `<div class="tyzden">${DNI.map((d, i) => `<div class="den ${i === dnes ? "dnes" : ""}"><h4>${d}${i === dnes ? ' <span class="pill in">dnes</span>' : ""}</h4>${L.filter(l => l.den === i).sort((a, b) => a.cas.localeCompare(b.cas)).map(l => { const p = l.prihl / l.kap * 100; return `<button class="lek" data-a="lekcia" data-id="${l.id}"><span class="lc">${l.cas} · ${l.min} min</span><b>${esc(l.n)}</b><span class="mu sm">${esc(P.zm.get(l.z)?.meno || "bez trénera")} · ${esc(l.sala)}</span>${bar(p, p >= 90 ? "wa" : "")}<span class="sm">${l.prihl}/${l.kap} prihlásených · ${dmy(l.d).slice(0, -5)}</span></button>` }).join("") || '<p class="mu sm">Bez lekcií</p>'}</div>`).join("")}</div>`;
  }
};

/* ============================================================
   STROJE A VYBAVENIE – počet, stav, servisný plán, odpisy
   ============================================================ */
const KAT_S = ["Kardio", "Posilňovacie stroje", "Voľné váhy", "Funkčný tréning", "Ostatné"];
const SST = { ok: ["V prevádzke", "ok"], servis: ["V servise", "wa"], porucha: ["Porucha", "no"] };
function formStroj(s = {}) {
  formular(s.id ? "Upraviť stroj" : "Nový stroj / vybavenie", [
    { k: "n", l: "Názov", v: s.n, req: true, ph: "napr. Bežecký pás" }, { k: "kat", l: "Kategória", t: "select", v: s.kat, o: KAT_S.map(k => [k, k]), pol: 1 }, { k: "ks", l: "Počet kusov", t: "number", v: s.ks || 1, min: 1, pol: 1 },
    { k: "znacka", l: "Značka", v: s.znacka, pol: 1 }, { k: "cena", l: "Obstarávacia cena za kus (€)", t: "number", v: s.cena || 0, min: 0, step: "0.01", pol: 1 },
    { k: "kupa", l: "Dátum nákupu", t: "date", v: s.kupa || P.dnes, pol: 1 }, { k: "interval", l: "Servis každých (dní)", t: "number", v: s.interval || 180, min: 7, pol: 1 },
    { k: "servis", l: "Posledný servis", t: "date", v: s.servis || P.dnes, pol: 1 }, { k: "stav", l: "Stav", t: "select", v: s.stav || "ok", o: Object.entries(SST).map(([k, v]) => [k, v[0]]), pol: 1 },
    { k: "pozn", l: "Poznámka", t: "textarea", v: s.pozn }
  ], formAkcia("stroj.ulozit", { id: s.id }), s.id ? { zmaz: () => akcia("stroj.zmazat", { id: s.id }), zmazT: "Vyradiť", zmazOtazka: `Vyradiť ${s.n} z evidencie?` } : {});
}
AKC.stroj = el => formStroj(P.g.stroje.find(s => s.id === el.dataset.id) || {});
AKC.servis = el => { const s = P.g.stroje.find(s => s.id === el.dataset.id); formular("Zapísať servis: " + s.n, [{ k: "popis", l: "Čo sa robilo", v: "Pravidelná prehliadka", req: true }, { k: "cena", l: "Cena servisu (€)", t: "number", v: 0, min: 0, step: "0.01", pomoc: "Suma sa zapíše aj do výdavkov (Servis strojov)." }], formAkcia("stroj.servis", { id: s.id }), { ok: "Zapísať servis" }) };
AKC.strojStav = el => { const s = P.g.stroje.find(s => s.id === el.dataset.id); formular("Stav: " + s.n, [{ k: "stav", l: "Stav", t: "select", v: s.stav, o: Object.entries(SST).map(([k, v]) => [k, v[0]]) }, { k: "pozn", l: "Poznámka (čo sa stalo)", t: "textarea", v: s.pozn }], formAkcia("stroj.stav", { id: s.id })) };
VIEWS.stroje = {
  t: "Stroje a vybavenie",
  h() {
    const S = P.g.stroje, f = P.f.skat || "", roky = P.g.nast.odpisRoky, ks = sum(S.map(s => s.ks)), hod = sum(S.map(s => s.cena * s.ks));
    const zost = sum(S.map(s => s.cena * s.ks * Math.max(0, 1 - rozdiel(s.kupa, P.dnes) / 365 / roky)));
    const po = S.filter(s => dalsiServis(s) < P.dnes), mimo = S.filter(s => s.stav !== "ok"), V = S.filter(s => !f || s.kat === f);
    const riadok = s => { const ds = dalsiServis(s), dd = rozdiel(P.dnes, ds); return `<tr><td><b>${esc(s.n)}</b>${s.pozn ? `<div class="mu sm">${esc(s.pozn)}</div>` : ""}</td><td>${esc(s.kat)}</td><td class="r">${s.ks}</td><td>${esc(s.znacka || "–")}</td><td><button class="pill ${SST[s.stav][1]}" data-a="strojStav" data-id="${s.id}" title="Zmeniť stav">${SST[s.stav][0]}</button></td><td>${dmy(s.servis)}</td><td><span class="${dd < 0 ? "bad" : dd <= 14 ? "warn" : ""}">${dmy(ds)}</span><div class="mu sm">${dd < 0 ? `${-dd} dní po termíne` : `o ${dd} dní`}</div></td><td class="r nw"><button class="btn g sm2" data-a="servis" data-id="${s.id}">Servis ✓</button> <button class="btn g sm2" data-a="stroj" data-id="${s.id}">Upraviť</button></td></tr>` };
    const katKs = KAT_S.map((k, i) => ({ n: k, c: `var(--s${i + 1})`, v: sum(S.filter(s => s.kat === k).map(s => s.ks)) }));
    const SV = (P.g.servis || []).slice().sort((a, b) => b.d.localeCompare(a.d)).slice(0, 12);
    return hlava("Stroje a vybavenie", `${cis(ks)} kusov v ${S.length} typoch · servisný plán a stav strojov`, tlac("Pridať stroj", "stroj", { ic: "plus" }))
      + `<div class="kpis">${kpi("Strojov a vybavenia", `${cis(ks)} <small>ks</small>`, `${S.length} typov v ${KAT_S.filter(k => S.some(s => s.kat === k)).length} kategóriách`)}${kpi("Hodnota vybavenia", eur(hod), `zostatková ${eur(zost)} (odpis ${roky} r.)`)}${kpi("Po termíne servisu", cis(po.length), po.length ? esc(po.map(s => s.n).join(", ")) : "všetko v termíne", { cls: po.length ? "warn" : "" })}${kpi("Mimo prevádzky", cis(mimo.length), mimo.length ? esc(mimo.map(s => s.n).join(", ")) : "všetko funguje", { cls: mimo.length ? "bad" : "" })}</div>`
      + `<div>${karta("Evidencia strojov", chips("skat", [["", "Všetky", S.length], ...KAT_S.filter(k => S.some(s => s.kat === k)).map(k => [k, k, S.filter(s => s.kat === k).length])], f) + tabulka(["Stroj", "Kategória", "Ks", "Značka", "Stav", "Posledný servis", "Ďalší servis", ""], V.sort((a, b) => dalsiServis(a).localeCompare(dalsiServis(b))).map(riadok)))}
        <div class="g2">${karta("Kusy podľa kategórie", donut(katKs.filter(x => x.v), { fmt: v => cis(v) + " ks", stred: cis(ks), sub: "kusov" }))}${karta("Posledné servisy", `<ul class="lst">${SV.map(x => `<li><span>${esc(S.find(s => s.id === x.s)?.n || "?")}<small class="mu">${esc(x.popis)} · ${dmy(x.d)}</small></span><b>${x.cena ? eur(x.cena) : "–"}</b></li>`).join("")}</ul>`)}</div></div>`;
  }
};

/* ============================================================
   BAR A SHOP – pokladňa, sklad, marža
   ============================================================ */
function formProdukt(p = {}) {
  formular(p.id ? "Upraviť produkt" : "Nový produkt", [{ k: "n", l: "Názov", v: p.n, req: true }, { k: "kat", l: "Kategória", v: p.kat || "Nápoje", pol: 1 }, { k: "cena", l: "Predajná cena (€)", t: "number", v: p.cena, min: 0, step: "0.01", req: true, pol: 1 },
    { k: "nakup", l: "Nákupná cena (€)", t: "number", v: p.nakup || 0, min: 0, step: "0.01", pol: 1 }, { k: "sklad", l: "Na sklade (ks)", t: "number", v: p.sklad || 0, min: 0, pol: 1 }, { k: "min", l: "Upozorniť pod (ks)", t: "number", v: p.min || 0, min: 0, pol: 1 }],
    formAkcia("produkt.ulozit", { id: p.id }), p.id ? { zmaz: () => akcia("produkt.zmazat", { id: p.id }) } : {});
}
AKC.produkt = el => formProdukt(P.g.produkty.find(p => p.id === el.dataset.id) || {});
AKC.predaj = el => { const p = P.g.produkty.find(p => p.id === el.dataset.id); formular(`Predaj: ${p.n} (${eur2(p.cena)})`, [{ k: "ks", l: "Počet kusov", t: "number", v: 1, min: 1, max: 100, pol: 1 }, { k: "platba", l: "Platba", t: "select", v: "karta", o: [["karta", "Karta"], ["hotovost", "Hotovosť"]], pol: 1 }], formAkcia("produkt.predaj", { id: p.id }), { ok: "Predať" }) };
AKC.naskladnit = el => { const p = P.g.produkty.find(p => p.id === el.dataset.id); formular("Naskladniť: " + p.n, [{ k: "ks", l: "Počet kusov", t: "number", v: Math.max(10, p.min * 2 - p.sklad), min: 1, pomoc: p.nakup ? `Nákup sa zapíše do výdavkov (${eur2(p.nakup)} / ks).` : "" }], formAkcia("produkt.naskladnit", { id: p.id }), { ok: "Naskladniť" }) };
VIEWS.shop = {
  t: "Bar a shop",
  h() {
    const L = P.g.produkty, m = P.dnes.slice(0, 7), low = L.filter(p => p.min && p.sklad < p.min), marza = L.length ? avg(L.filter(p => p.cena).map(p => (p.cena - p.nakup) / p.cena * 100)) : 0;
    const dnes = P.g.tx ? sum(P.g.tx.filter(t => t.d === P.dnes && t.kat === "Bar a shop").map(t => t.suma)) : null, skladH = sum(L.map(p => p.nakup * p.sklad));
    const M = mesiace(12);
    return hlava("Bar a shop", "Pokladňa, sklad a marža – predaj sa zapíše rovno do financií.", tlac("Nový produkt", "produkt", { ic: "plus" }))
      + `<div class="kpis">${dnes != null ? kpi("Tržba dnes", eur2(dnes)) + kpi(`Tržba · ${MES[+m.slice(5) - 1]}`, eur(mes(m).kat["Bar a shop"] || 0), trend(mes(m).kat["Bar a shop"] || 0, doDna(mesiace(2)[0], "P", "Bar a shop")) + " oproti rovnakým dňom minulého mesiaca") : ""}${kpi("Priemerná marža", pct(marza))}${kpi("Hodnota skladu", eur(skladH), `${cis(sum(L.map(p => p.sklad)))} ks`)}${kpi("Pod minimom", cis(low.length), low.map(p => esc(p.n)).join(", ") || "sklad je v poriadku", { cls: low.length ? "warn" : "" })}</div>`
      + karta("Pokladňa", `<div class="pos">${L.map(p => `<button data-a="predaj" data-id="${p.id}" ${p.sklad < 1 ? "disabled" : ""}><b>${esc(p.n)}</b><span>${eur2(p.cena)}</span><small class="${p.min && p.sklad < p.min ? "bad" : "mu"}">${p.sklad} ks</small></button>`).join("")}</div>`, { sub: "Ťuknite na produkt a zvoľte počet kusov." })
      + `<div class="g21">${karta("Sklad", tabulka(["Produkt", "Kategória", "Cena €", "Nákup €", "Marža", "Sklad", ""], L.map(p => `<tr><td><b>${esc(p.n)}</b></td><td>${esc(p.kat)}</td><td class="r">${eur2(p.cena)}</td><td class="r">${eur2(p.nakup)}</td><td>${p.cena ? pct((p.cena - p.nakup) / p.cena * 100) : "–"}</td><td class="${p.min && p.sklad < p.min ? "bad" : ""}">${p.sklad} ks${p.min && p.sklad < p.min ? " ⚠" : ""}</td><td class="r nw"><button class="btn g sm2" data-a="naskladnit" data-id="${p.id}">Naskladniť</button> <button class="btn g sm2" data-a="produkt" data-id="${p.id}">Upraviť</button></td></tr>`)))}
        ${P.g.tx ? karta("Tržby baru po mesiacoch", graf({ typ: "stlpce", h: 240, labels: M.map(mesK), tips: M.map(mesN), series: [{ n: "Tržba", c: "var(--ac)", v: M.map(x => mes(x).kat["Bar a shop"] || 0) }], hl: 11, fmt: { os: kratko, tt: eur } })) : ""}</div>`;
  }
};
