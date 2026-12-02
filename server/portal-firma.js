/* ============================================================
   PORTÁL – FIRMA A NOVÉ FUNKCIE (doplnok k server/portal.js)
   1) Predplatné FORMA: registrácia s platbou, karty, faktúry, pobočky (viac fitiek pod jedným účtom)
   2) Oznamy fitka – zobrazia sa v mobilnej appke (banner na Domove + Gym sociál kamaráta)
   3) Import starej databázy (členovia, platby, zamestnanci, stroje) z Excelu/CSV
   4) AI asistent: chat s návodom a dátami fitka, cenový poradca, písanie oznamov
   Platby sú SIMULÁCIA: server dostane len značku karty, posledné 4 číslice a platnosť –
   celé číslo karty ani CVC nikdy neodchádza z prehliadača. V ostrej verzii platobná brána (Stripe).
   AI: Gemini / Claude podľa kľúča v .env (server/ai-jedlo.js); bez kľúča odpovedá pravidlami (demo).
   Modul dostane pomocné funkcie z portal.js (X) – tak sa súbory navzájom nevyžadujú dokola.
   ============================================================ */
const { FORMA_CENNIK: C } = require("../portal/js/cennik-forma.js");

module.exports = function firma(X) {
  const { db, chyba, txt, cislo, email, datum, iso, plusDni, novyId, r2, eur, noveFitko, stav, KAT_V, KAT_P, vysielaj, agregaty, vnutri, napln } = X;
  const norm = s => String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/\s+/g, " ").trim(); // bez diakritiky

  /* ============================================================
     1) PREDPLATNÉ, KARTY, FAKTÚRY, POBOČKY
     Predplatné patrí majiteľovi (u.firma), fitká (pobočky) sú v u.gyms.
     ============================================================ */
  const fitkaFirmy = u => (u.gyms || [u.gym]).map(id => db().gyms.find(g => g.id === id)).filter(Boolean);
  const vypocetFirmy = (u, obdobie) => C.vypocet(fitkaFirmy(u).map(g => ({ m2: g.m2 })), obdobie || u.firma.predplatne.obdobie);
  function prepocitaj(u) { // nová cena po zmene plochy, počtu fitiek alebo obdobia
    if (!u.firma) return null; const v = vypocetFirmy(u), P = u.firma.predplatne;
    P.mesacne = v.mesacne; P.platba = v.platba; return v;
  }
  // overenie karty: server vidí len značku, posledné 4 číslice a platnosť (Luhn kontroluje prehliadač)
  function karta(k) {
    const l4 = String(k?.l4 || ""), exp = String(k?.exp || ""), m = exp.match(/^(\d{2})\/(\d{2})$/);
    if (!/^\d{4}$/.test(l4)) throw chyba("Neplatná karta");
    if (!m || +m[1] < 1 || +m[1] > 12 || new Date(2000 + +m[2], +m[1], 1) <= new Date()) throw chyba("Karta je po platnosti alebo zlý dátum (MM/RR)");
    return { id: novyId(), brand: ["Visa", "Mastercard", "Amex"].includes(k.brand) ? k.brand : "Karta", l4, exp, meno: txt(k.meno, 60), def: true };
  }
  const WALLET = { applepay: "Apple Pay", googlepay: "Google Pay" };
  // simulovaná platba predvolenou kartou (alebo Apple/Google Pay) → faktúra
  function zaplat(u, suma, popis) {
    const F = u.firma, k = F.karty.find(k => k.def) || F.karty[0];
    if (!k && !F.wallet) throw chyba("Najprv pridajte platobnú kartu", 402);
    const D = db(); D.cisloFaktury = (D.cisloFaktury || 0) + 1;
    const f = { id: novyId(), cislo: `FO-${iso().slice(0, 4)}-${String(D.cisloFaktury).padStart(5, "0")}`, d: iso(), suma: r2(suma), popis, stav: "zaplatená", platba: k ? `${k.brand} •••• ${k.l4}` : WALLET[F.wallet] };
    F.faktury.push(f); return f;
  }
  const obdobieN = o => o === "rocne" ? "ročne" : "mesačne", dalsia = (d, o) => plusDni(d, o === "rocne" ? 365 : 30);
  // automatické obnovenie: keď príde dátum platby a je zapnutá automatická platba, strhne sa z karty
  function obnov(u) {
    const P = u.firma?.predplatne; if (!P || P.stav === "zrusene") return;
    let n = 0;
    while (P.do && P.do <= iso() && n++ < 12) {
      if (P.stav === "skusobne" || !P.auto) { P.stav = P.stav === "skusobne" ? "skusobne" : "neuhradene"; return }
      try { const v = prepocitaj(u); zaplat(u, v.platba, `Predplatné FORMA (${obdobieN(P.obdobie)}) ${P.do} – ${dalsia(P.do, P.obdobie)}`); P.do = dalsia(P.do, P.obdobie); P.stav = "aktivne" }
      catch (e) { P.stav = "neuhradene"; return }
    }
  }
  // staré účty (registrované pred predplatným): 14 dní skúšobne, plocha odhadnutá z kapacity
  function migruj(D) {
    for (const g of D.gyms) { g.m2 ??= Math.round((g.kapacita || 80) * 6); g.oznamy ??= [] }
    for (const u of D.users) if (u.rola === "majitel") {
      u.gyms ??= [u.gym];
      u.firma ??= { nazov: D.gyms.find(g => g.id === u.gym)?.nazov || "", ico: "", karty: [], wallet: "", faktury: [],
        predplatne: { obdobie: "mesacne", od: iso(), do: plusDni(iso(), 14), stav: "skusobne", auto: true } };
    }
  }

  /* registrácia: účet + fitká + prvá platba (volá portal.js, ktorý potom vytvorí prihlásenie) */
  function registruj(b, { mail, meno, hash }) {
    const F = (Array.isArray(b.fitka) && b.fitka.length ? b.fitka : [b.fitko || {}]).slice(0, 30);
    const obdobie = b.obdobie === "rocne" ? "rocne" : "mesacne";
    const k = b.wallet ? null : karta(b.karta), w = b.wallet ? (WALLET[b.wallet] ? b.wallet : (() => { throw chyba("Neznámy spôsob platby") })()) : "";
    const G = F.map((f, i) => { const g = noveFitko(f, mail); g.m2 = Math.round(cislo(f.m2 || 400, 30, 50000, "Plocha fitka (m²)")); g.oznamy = []; if (i) g.app = false; return g });
    const u = { id: novyId(), email: mail, meno, hash, gym: G[0].id, gyms: G.map(g => g.id), rola: "majitel", at: iso(),
      firma: { nazov: txt(b.firma?.nazov, 80) || G[0].nazov, ico: txt(b.firma?.ico, 12), karty: k ? [k] : [], wallet: w, faktury: [],
        predplatne: { obdobie, od: iso(), do: dalsia(iso(), obdobie), stav: "aktivne", auto: true } } };
    const v = C.vypocet(G.map(g => ({ m2: g.m2 })), obdobie);
    Object.assign(u.firma.predplatne, { mesacne: v.mesacne, platba: v.platba });
    zaplat(u, v.platba, `Predplatné FORMA (${obdobieN(obdobie)}) – ${G.length} ${G.length === 1 ? "fitko" : "fitká"}, ${v.m2} m²`);
    if (b.demo) napln(G[0]);
    return { u, G };
  }

  /* ============================================================
     2) OZNAMY – v appke ako banner na Domove a zároveň v Gym sociáli (server/social.js, účet „fitko“)
     ============================================================ */
  const TYPY = { info: "ℹ️", akcia: "🏷️", hodiny: "🕒", porucha: "⚠️", udalost: "📅" };
  function doSocialu(g, o, len_zmazat) { // zrkadlo do sociálu kamaráta – ak ho niekto zmení, oznamy v appke ostanú
    if (!g.app) return;
    try {
      const S = require("./social");
      if (o.soc) { try { S.akcia({ op: "pdel", me: "fitko", id: o.soc }) } catch (e) {} o.soc = null }
      if (!len_zmazat && o.app) {
        const r = S.akcia({ op: "oznam", me: "fitko", txt: `${TYPY[o.typ] || "📣"} ${o.nadpis}\n${o.text}`.slice(0, 500) });
        o.soc = (r.feed || []).filter(p => p.uid === "fitko").sort((a, b) => b.ts - a.ts)[0]?.id || null;
      }
    } catch (e) { console.warn("Oznam do sociálu:", e.message) }
  }
  const platnyOznam = (o, d = iso()) => (!o.od || o.od <= d) && (!o.do || o.do >= d);
  const oznamyApp = g => (g.oznamy || []).filter(o => o.app && platnyOznam(o)).sort((a, b) => b.dolezite - a.dolezite || b.t - a.t).slice(0, 10)
    .map(({ id, nadpis, text, typ, dolezite, od, do: dok }) => ({ id, nadpis, text, typ, ikona: TYPY[typ] || "📣", dolezite, od, do: dok }));

  /* ============================================================
     3) IMPORT STAREJ DATABÁZY – prehliadač prečíta Excel/CSV, priradí stĺpce a posiela po 500 riadkov
     ============================================================ */
  const datumI = v => v ? datum(String(v)) : "";
  // dĺžka permanentky podľa názvu (napr. „Ročná“ = 365 dní)
  // poradie je dôležité: „štvrťročná“ aj „polročná“ obsahujú „roč“
  const odhadDni = n => { n = norm(n); return /stvrt|3 mes|quarter/.test(n) ? 90 : /polroc|6 mes|half/.test(n) ? 180 : /roc|rok|annual|year/.test(n) ? 365 : /tyzd|week/.test(n) ? 7 : /jednoraz|denn|day|single/.test(n) ? 1 : /vstup/.test(n) ? 60 : 30 };
  // kategória výdavku podľa slov v popise (napr. „Nájom december“ → Nájom)
  const SLOVA_V = { "Nájom": /najom|prenaj/, "Energie": /energi|elektr|plyn|voda|teplo/, "Mzdy": /mzd|plat |vyplat/, "Servis strojov": /servis|oprav/, "Nákup tovaru": /tovar|naskladn|nakup/, "Marketing": /market|reklam|inzer|facebook|instagram/, "Upratovanie": /uprat|cist/, "Poistenie": /poist/, "Účtovníctvo": /uctov|danov/, "Softvér": /softv|licenc|program/, "Vybavenie": /vybav|stroj/ };
  function planPodla(g, n, cena) {
    if (!n) return null; const k = norm(n);
    let p = g.plany.find(p => norm(p.n) === k); if (p) return p;
    const vs = +(k.match(/(\d+)\s*-?\s*(vstup|entr)/)?.[1] || 0), dni = odhadDni(n);
    p = { id: novyId(), n: txt(n, 40), cena: r2(Math.max(0, +String(cena || 0).replace(",", ".") || 0)), dni, vstupy: vs, typ: vs ? "vstupova" : dni >= 365 ? "rocna" : dni <= 1 ? "vstup" : "mesacna", popis: "Importovaná z pôvodného systému", app: false, aktivny: true, hot: false };
    g.plany.push(p); return p;
  }
  const pohlavie = v => { v = norm(v); return /^(m|muz|male|man|chlap)/.test(v) ? "M" : /^(z|zena|f|female|woman)/.test(v) ? "Z" : "" };
  const sumaI = v => r2(+String(v ?? "").replace(/\s|€|eur/gi, "").replace(",", "."));
  const najdiClena = (g, x) => { const kod = txt(x.kod, 24).toUpperCase(), m = norm(x.email); return (kod && g.clenovia.find(c => c.kod === kod)) || (m && g.clenovia.find(c => norm(c.email) === m)) || (x.meno && g.clenovia.find(c => norm(c.meno) === norm(x.meno))) };
  function davka(d, f) { // spracuje riadky, chyby zapíše s číslom riadku v súbore
    const R = Array.isArray(d.rows) ? d.rows.slice(0, 1000) : [], o = { pridane: 0, upravene: 0, preskocene: 0, chyby: [] };
    R.forEach((x, i) => { try { o[f(x || {}) || "pridane"]++ } catch (e) { o.chyby.push(`Riadok ${(+d.od || 0) + i + 2}: ${e.message}`) } });
    o.chybyN = o.chyby.length; o.chyby = o.chyby.slice(0, 30); return o;
  }
  const IMPORT = {
    clenovia(g, x) {
      const meno = txt(x.meno || [x.krstne, x.priezvisko].filter(Boolean).join(" "), 60); if (meno.length < 2) throw chyba("chýba meno");
      let mail = ""; try { mail = x.email ? email(x.email) : "" } catch (e) {} // zlý e-mail nezastaví import
      const kod = txt(x.kod, 24).toUpperCase().replace(/[^A-Z0-9-]/g, "");
      let c = (kod && g.clenovia.find(c => c.kod === kod)) || (mail && g.clenovia.find(c => c.email === mail)) || (x.tel && g.clenovia.find(c => norm(c.meno) === norm(meno) && c.tel === txt(x.tel, 20)));
      const novy = !c;
      if (novy) { c = { id: novyId(), meno, email: "", tel: "", nar: null, poh: "", tagy: ["import"], pozn: "", kod: kod || "FRM-" + (10000 + Math.floor(Math.random() * 89999)) + "-" + norm(meno).split(" ").map(s => s[0]).join("").slice(0, 2).toUpperCase(), od: iso(), zdroj: "import", do: null, planId: null, planN: "", vstupyZost: null, zmraz: null }; g.clenovia.push(c) }
      if (mail) c.email = mail; if (x.tel) c.tel = txt(x.tel, 20); if (x.pozn) c.pozn = txt(x.pozn, 500);
      if (x.nar) { const n = +String(x.nar).slice(-4); if (n > 1920 && n < 2020) c.nar = n }
      if (x.poh) c.poh = pohlavie(x.poh) || c.poh;
      if (x.od) c.od = datumI(x.od);
      if (x.tagy) c.tagy = [...new Set([...c.tagy, ...String(x.tagy).split(/[,;]/).map(t => txt(t, 20)).filter(Boolean)])].slice(0, 8);
      if (x.plan) { const p = planPodla(g, x.plan, x.cena); c.planId = p.id; c.planN = p.n }
      if (x.do) c.do = datumI(x.do);
      if (x.vstupy !== undefined && x.vstupy !== "") c.vstupyZost = Math.max(0, Math.round(+x.vstupy) || 0);
      return novy ? "pridane" : "upravene";
    },
    platby(g, x) {
      const d = datumI(x.d); if (!d) throw chyba("chýba dátum");
      let suma = sumaI(x.suma); if (!suma) throw chyba("chýba suma");
      const t0 = norm(x.typ); let typ = /vydav|vydaj|naklad|expense|out|^v$/.test(t0) || suma < 0 ? "V" : "P"; suma = Math.abs(suma);
      const L = typ === "P" ? KAT_P : KAT_V, pn = norm(x.popis), c = (x.clen || x.email || x.kod) ? najdiClena(g, { meno: x.clen, email: x.email, kod: x.kod }) : null;
      const kat = L.find(k => norm(k) === norm(x.kat)) || (typ === "V" ? Object.keys(SLOVA_V).find(k => SLOVA_V[k].test(pn + " " + norm(x.kat))) || "Iné"
        : g.plany.some(p => norm(p.n) === pn) || /perman|clensk|vstup|member/.test(pn + " " + norm(x.kat)) ? "Permanentky" : /bar|shop|napoj|tycin|protein/.test(pn) ? "Bar a shop" : /trening|trener/.test(pn) ? "Osobné tréningy" : "Iné");
      const popis = txt(x.popis, 120) || kat;
      if (g.tx.some(t => t.d === d && t.suma === suma && t.popis === popis && t.typ === typ && t.clen === c?.id)) return "preskocene"; // už importované
      g.tx.push({ id: novyId(), d, t: new Date(d + "T12:00:00").getTime(), typ, kat, suma, popis, clen: c?.id, kanal: "import", platba: txt(x.platba, 20) || "import", rucne: true });
    },
    zamestnanci(g, x) {
      const meno = txt(x.meno, 60); if (meno.length < 3) throw chyba("chýba meno");
      const sadzba = sumaI(x.sadzba) || 0, uv = norm(x.uvazok), z0 = g.zam.find(z => norm(z.meno) === norm(meno));
      const z = { meno, poz: txt(x.poz, 40) || "Zamestnanec", uvazok: /dohod/.test(uv) ? "Dohoda" : /zivn|szco|faktur/.test(uv) ? "Živnosť" : "TPP", typ: /hod/.test(norm(x.typ)) || (sadzba && sadzba < 50) ? "hod" : "mes", sadzba, tel: txt(x.tel, 20), email: "", od: datumI(x.od) || iso(), aktivny: true, farba: g.zam.length % 8 };
      try { z.email = x.email ? email(x.email) : "" } catch (e) {}
      if (z0) { Object.assign(z0, z); return "upravene" } g.zam.push({ id: novyId(), ...z });
    },
    stroje(g, x) {
      const n = txt(x.n, 60); if (n.length < 2) throw chyba("chýba názov stroja");
      const KS = ["Kardio", "Posilňovacie stroje", "Voľné váhy", "Funkčný tréning", "Ostatné"], k = norm(x.kat);
      const kat = KS.find(s => norm(s) === k) || (/kard|bez|bicyk|rotop|elipt|vesl|pas/.test(k + norm(n)) ? "Kardio" : /cink|cinky|os |kotuc|lavic|rack|klietk/.test(k + norm(n)) ? "Voľné váhy" : /trx|kettle|box|funk/.test(k + norm(n)) ? "Funkčný tréning" : "Posilňovacie stroje");
      const s0 = g.stroje.find(s => norm(s.n) === norm(n) && norm(s.znacka) === norm(x.znacka));
      const s = { n, kat, ks: Math.max(1, Math.round(+x.ks || 1)), znacka: txt(x.znacka, 40), kupa: datumI(x.kupa) || iso(), cena: sumaI(x.cena) || 0, interval: Math.max(7, Math.round(+x.interval || 180)), servis: datumI(x.servis) || iso(), stav: /porucha|pokaz|broken/.test(norm(x.stav)) ? "porucha" : /servis/.test(norm(x.stav)) ? "servis" : "ok", pozn: txt(x.pozn, 200) };
      if (s0) { Object.assign(s0, s); return "upravene" } g.stroje.push({ id: novyId(), ...s });
    }
  };
  const IMPN = { clenovia: "členov", platby: "platieb", zamestnanci: "zamestnancov", stroje: "strojov" };

  /* ============================================================
     4) AI ASISTENT
     ============================================================ */
  const AI = require("./ai-jedlo");
  // stručný súhrn dát fitka pre AI (bez osobných údajov členov)
  function suhrn(g, u) {
    const A = agregaty(g), d = iso(), m = d.slice(0, 7), mm = plusDni(m + "-01", -1).slice(0, 7), C2 = g.clenovia, akt = C2.filter(c => ["aktivny", "konci"].includes(stav(c)));
    const sumM = (mes, typ) => r2(g.tx.filter(t => t.d.startsWith(mes) && t.typ === typ).reduce((a, t) => a + t.suma, 0));
    return { fitko: g.nazov, mesto: g.mesto, m2: g.m2, kapacita: g.kapacita, otvaracie: g.nast.otv.map(o => o.join("–")),
      permanentky: g.plany.filter(p => p.aktivny).map(p => ({ n: p.n, cena: p.cena, dni: p.dni, vstupy: p.vstupy, aktivnych: akt.filter(c => c.planId === p.id).length })),
      clenovia: { spolu: C2.length, aktivni: akt.length, koncia7dni: C2.filter(c => stav(c) === "konci").length, nechodia30dni: akt.filter(c => !(A.clen[c.id]?.n30 > 0)).length, zmrazeni: C2.filter(c => stav(c) === "zmrazeny").length },
      teraz: { voFitku: A.obsadenost, vstupyDnes: A.dnesVstupy, spickaPriemer: Math.max(0, ...A.hodTyp) },
      peniaze: { prijmyTentoMesiac: sumM(m, "P"), vydavkyTentoMesiac: sumM(m, "V"), prijmyMinulyMesiac: sumM(mm, "P"), vydavkyMinulyMesiac: sumM(mm, "V") },
      zamestnanci: g.zam.filter(z => z.aktivny).length, stroje: g.stroje.reduce((a, s) => a + s.ks, 0), strojeMimoPrevadzky: g.stroje.filter(s => s.stav !== "ok").map(s => s.n),
      oznamy: (g.oznamy || []).filter(o => platnyOznam(o)).map(o => o.nadpis), rola: u.rola };
  }
  // návod k portálu – z neho odpovedá AI aj režim bez kľúča
  const NAVOD = [
    ["import excel csv databaz prenies stary system migr", "Import starej databázy", "Otvorte Systém → Import dát. Vyberte, čo nahrávate (členovia, platby, zamestnanci, stroje), nahrajte Excel (.xlsx) alebo CSV z pôvodného systému. Stĺpce sa priradia samé – skontrolujete ich v náhľade a kliknete Importovať. Duplicitných členov (rovnaký kód alebo e-mail) portál nevytvorí dvakrát, len ich doplní.", "import"],
    ["oznam oznamy appk sprav informova", "Oznamy pre členov", "V sekcii Oznamy kliknite „Nový oznam“, napíšte nadpis a text (alebo nechajte AI napísať návrh), vyberte typ a platnosť. Oznam sa hneď zobrazí v appke FORMA na Domove a v Gym sociáli. Dôležitý oznam je v appke navrchu.", "oznamy"],
    ["cena cenu cennik zdraz zlacn permanentk upravit", "Ceny permanentiek", "V sekcii Permanentky a cenník kliknite pri permanentke „Upraviť cenu a podmienky“. Nová cena sa hneď ukáže v appke. Na rozhodnutie použite Simulátor ceny alebo AI cenového poradcu.", "cennik"],
    ["clen pridat novy registr zakaznik", "Nový člen", "Členovia → „Nový člen“. Kód na vstup sa vytvorí sám. Permanentku predáte v detaile člena tlačidlom „Predať permanentku“. Členovia z appky sa pridávajú sami pri nákupe.", "clenovia"],
    ["predat predaj permanentk recepci platba kart hotovost", "Predaj permanentky", "Otvorte člena (Členovia alebo hľadanie hore) → „Predať permanentku“, vyberte permanentku, spôsob platby a prípadne zľavový kód. Nová permanentka sa pripočíta ku koncu aktuálnej.", "clenovia"],
    ["zmraz chorob dovolenk pozastav", "Zmrazenie permanentky", "V detaile člena kliknite „Zmraziť“ a zadajte počet dní (max. 90). Dni sa pripočítajú ku koncu permanentky, člen počas nich nevojde.", "clenovia"],
    ["turniket recepci vstup pipnut qr nfc", "Recepcia a turniket", "V Recepcii zadajte kód z appky (FRM-…) alebo meno člena a stlačte Pípnuť vstup. Neplatnú permanentku turniket nepustí. Vidíte aj, kto je práve vo fitku.", "recepcia"],
    ["vyplat mzd plat odvod dan", "Výplaty", "Výplaty → vyberte mesiac → „Vypočítať výplaty“ (hodiny sa vezmú z rozpisu smien). Skontrolujte, prípadne pridajte prémie, a kliknite Vyplatiť – suma sa zapíše do výdavkov.", "vyplaty"],
    ["rozpoc bod zvrat naklad plan vydavk", "Rozpočet", "Rozpočet porovná plánované výdavky so skutočnosťou, ukáže odhad do konca mesiaca, bod zvratu a predpoveď príjmov. Plán zmeníte tlačidlom Upraviť rozpočet.", "rozpocet"],
    ["export excel stiahn csv", "Export do Excelu", "Členovia, Financie a Výplaty majú tlačidlo Export (Excel) – stiahne sa súbor CSV, ktorý otvoríte v Exceli.", "clenovia"],
    ["zamestnan smen rozpis trener recepcn", "Zamestnanci a smeny", "Zamestnanci a smeny → Nový zamestnanec, potom „+ Smena“. Rozpis ukáže aj hodiny, kedy recepcia nie je obsadená.", "zamestnanci"],
    ["pristup kolega heslo recepcn tim rola", "Prístup pre kolegov", "Nastavenia → Tím a prístupy → Pridať. Zvoľte rolu (recepcia, tréner, manažér) a dočasné heslo. Recepcia nevidí financie ani výplaty.", "nastavenia"],
    ["predplatn faktur kart platb balik pobock", "Predplatné FORMA", "Systém → Predplatné: vidíte balík, cenu, ďalšiu platbu, faktúry a karty. Tam pridáte aj pobočku (ďalšie fitko) – cena sa prepočíta podľa plochy.", "predplatne"],
    ["kampan marketing zaujemc lead push email", "Marketing", "Marketing → Nová kampaň: vyberte skupinu (napr. tí, čo 30 dní neprišli) a správa príde do appky alebo e-mailom. Záujemcov posúvate šípkami od kontaktu po člena.", "marketing"],
    ["stroj servis porucha vybaven", "Stroje a servis", "Stroje a vybavenie: evidencia kusov, stav, servisný plán. „Servis ✓“ zapíše servis aj výdavok, kliknutím na stav nahlásite poruchu.", "stroje"],
    ["riziko odchod odide neprisiel analyt", "Riziko odchodu", "Analytika a Členovia (filter Riziko odchodu) ukazujú aktívnych členov, ktorí dlho neprišli alebo chodia menej. Pošlite im kampaň v Marketingu.", "analytika"],
    ["shop bar pokladn sklad", "Bar a shop", "Bar a shop: ťuknite na produkt v Pokladni a zvoľte počet kusov. Naskladnenie zapíše nákup do výdavkov, pod minimom vás portál upozorní.", "shop"],
    ["appk prepoj nakup mobil", "Prepojenie s appkou", "Appka FORMA berie cenník a oznamy z portálu. Nákup permanentky aj vstup cez NFC v appke sa tu objaví okamžite. Nastavenia → Prepojenie s appkou.", "nastavenia"]
  ];
  function zNavodu(t) {
    const q = norm(t).split(/[^a-z0-9]+/).filter(w => w.length > 2); let best = null, bs = 0;
    for (const n of NAVOD) { const s = q.reduce((a, w) => a + (n[0].split(" ").some(k => w.startsWith(k) || k.startsWith(w)) ? 1 : 0), 0); if (s > bs) { bs = s; best = n } }
    return bs ? best : null;
  }
  /* --- cenový poradca: odporúčaná cena podľa trhu, konkurencie, služieb, plochy a vyťaženosti --- */
  // orientačná cena mesačnej permanentky podľa veľkosti mesta (odhad, nie prieskum – presnejšie je zadať konkurenciu)
  const TRH = { bratislava: [42, "Bratislava"], krajske: [34, "krajské mesto"], okresne: [28, "okresné mesto"], male: [23, "menšie mesto / obec"] };
  const SLUZBY = { sauna: [2, "Sauna / wellness"], lekcie: [3, "Skupinové lekcie v cene"], nonstop: [4, "Otvorené 24/7"], treneri: [2, "Tréner na sále v cene"], parkovanie: [1, "Parkovanie zadarmo"], bazen: [6, "Bazén"], funkcna: [2, "Funkčná / CrossFit zóna"], novevybavenie: [2, "Nové vybavenie (do 3 rokov)"], detsky: [1, "Detský kútik"] };
  function cenovyPoradca(g, v = {}) {
    const typ = TRH[v.mesto] ? v.mesto : "krajske", base = TRH[typ][0], R = [];
    const konk = (Array.isArray(v.konkurencia) ? v.konkurencia : []).map(k => ({ n: txt(k.n, 40), cena: +k.cena })).filter(k => k.cena >= 5 && k.cena <= 300).slice(0, 10);
    const med = konk.length ? konk.map(k => k.cena).sort((a, b) => a - b)[Math.floor((konk.length - 1) / 2)] : 0;
    const trh = konk.length ? 0.7 * med + 0.3 * base : base;
    R.push(konk.length ? `Konkurencia (${konk.length}) má medián ${eur(med)}, trh v type „${TRH[typ][1]}“ ~${eur(base)} → východisko ${eur(trh)}.` : `Bez zadanej konkurencie vychádzam z orientačnej ceny pre ${TRH[typ][1]}: ~${eur(base)} mesačne.`);
    const sl = (Array.isArray(v.sluzby) ? v.sluzby : []).filter(s => SLUZBY[s]), plus = sl.reduce((a, s) => a + SLUZBY[s][0], 0);
    if (plus) R.push(`Služby navyše (${sl.map(s => SLUZBY[s][1]).join(", ")}) zvyšujú hodnotu o ${eur(plus)}.`);
    const m2 = +v.m2 || g.m2 || 400, vel = m2 >= 1500 ? 3 : m2 >= 800 ? 1.5 : m2 < 300 ? -2 : 0;
    if (vel) R.push(vel > 0 ? `Veľké priestory (${m2} m²): +${eur(vel)}.` : `Menšie priestory (${m2} m²): ${eur(vel)}.`);
    const A = agregaty(g), spicka = Math.max(0, ...A.hodTyp) / (g.kapacita || 1);
    const dopyt = !spicka ? 1 : spicka > 0.85 ? 1.08 : spicka > 0.7 ? 1.04 : spicka < 0.35 ? 0.95 : 1;
    if (dopyt !== 1) R.push(dopyt > 1 ? `Vo špičke je fitko plné na ${Math.round(spicka * 100)} % kapacity – vysoký dopyt, cenu môžete zvýšiť o ${Math.round((dopyt - 1) * 100)} %.` : `Vo špičke je obsadené len ${Math.round(spicka * 100)} % kapacity – nižšia cena pritiahne nových členov (−5 %).`);
    const zakl = Math.max(10, Math.round((trh + plus + vel) * dopyt));
    // odporúčanie pre každú aktívnu permanentku podľa jej typu
    const akt = g.clenovia.filter(c => ["aktivny", "konci"].includes(stav(c)));
    // 1) trhová hodnota každej permanentky podľa jej typu
    const trhova = p => { const k = norm(p.n);
      if (p.typ === "rocna" || p.dni >= 300) return zakl * 10;
      if (p.typ === "vstup" || p.dni <= 1) return Math.max(4, zakl / 5);
      if (p.vstupy) return zakl * 1.5 * p.vstupy / 10;
      if (/premium|plus|vip|all/.test(k) || p.hot) return zakl * 1.3;
      if (/student|junior|senior|zlav/.test(k)) return zakl * 0.82;
      return zakl * Math.max(1, p.dni / 30) * (p.dni > 60 ? 0.9 : 1) };
    // 2) odporúčaná cena TERAZ: smerom k trhovej, ale najviac ±12 % naraz. Pri citlivosti −0,8
    //    (zdraženie o 10 % → odíde ~8 % členov) rastie príjem práve do +12,5 % – väčší skok by príjem znížil.
    const zaokr = (x, p) => p.typ === "rocna" || p.dni >= 300 ? Math.max(99, Math.round(x / 10) * 10 - 1) : p.typ === "vstup" || p.dni <= 1 ? Math.round(x * 2) / 2 : Math.round(x);
    const akt2 = akt; let postupne = false;
    const ceny = g.plany.filter(p => p.aktivny).map(p => {
      const T = zaokr(trhova(p), p), lim = p.cena ? Math.min(p.cena * 1.12, Math.max(p.cena * 0.9, T)) : T, nova = p.cena ? zaokr(lim, p) : T;
      if (p.cena && Math.abs(T - nova) / p.cena > 0.05) postupne = true;
      const N = akt2.filter(c => c.planId === p.id).length, x = p.cena ? (nova - p.cena) / p.cena : 0, N2 = Math.max(0, Math.round(N * (1 - 0.8 * x)));
      return { planId: p.id, n: p.n, teraz: p.cena, trhova: T, nova, zmena: r2(x * 100), clenovia: N, dopadMes: p.cena ? r2((N2 * nova - N * p.cena) * 30 / Math.max(30, p.dni)) : 0 };
    });
    if (postupne) R.push("Niektoré ceny sú ďaleko od trhovej hodnoty – meňte ich postupne (najviac o 12 % naraz, ďalší krok o 3–6 mesiacov), inak by odišlo priveľa členov.");
    return { zakl, trh: r2(trh), konkurencia: konk, median: med, ceny, dopadMes: r2(ceny.reduce((a, c) => a + c.dopadMes, 0)), dovody: R, spicka: r2(spicka * 100) };
  }
  /* --- texty oznamov bez AI (šablóny podľa slov v zadaní) --- */
  function textDemo(zadanie, typ) {
    const z = norm(zadanie);
    if (/vianoc|sviatk|novy rok|silvest/.test(z)) return { nadpis: "Otváracie hodiny počas sviatkov", text: "24. 12. otvorené 8:00 – 12:00, 25. a 26. 12. zatvorené, 31. 12. 8:00 – 14:00 a 1. 1. zatvorené. Ďakujeme, že trénujete s nami, a prajeme pokojné sviatky! 🎄", typ: "hodiny" };
    if (/porucha|nefung|oprav|servis/.test(z)) return { nadpis: "Stroj mimo prevádzky", text: `Ospravedlňujeme sa – ${zadanie.replace(/^.*?(porucha|nefunguje)\s*/i, "") || "jeden zo strojov"} je dočasne mimo prevádzky. Na oprave pracujeme, o sprevádzkovaní vás budeme informovať.`, typ: "porucha" };
    if (/akci|zlav|black|promo|%/.test(z)) return { nadpis: "Akcia pre našich členov", text: `${zadanie.charAt(0).toUpperCase() + zadanie.slice(1)}. Ponuka platí do odvolania – viac informácií na recepcii alebo v appke FORMA. 💪`, typ: "akcia" };
    if (/lekci|trening|novy|event|udalost|sutaz/.test(z)) return { nadpis: "Novinka vo fitku", text: `${zadanie.charAt(0).toUpperCase() + zadanie.slice(1)}. Prihlásiť sa môžete v appke FORMA alebo na recepcii. Tešíme sa na vás!`, typ: "udalost" };
    return { nadpis: zadanie.length < 50 ? zadanie.charAt(0).toUpperCase() + zadanie.slice(1) : "Informácia pre členov", text: `${zadanie.charAt(0).toUpperCase() + zadanie.slice(1)}. V prípade otázok sa obráťte na recepciu. Ďakujeme!`, typ: typ || "info" };
  }
  // zavolá AI (Gemini/Claude) s JSON schémou; bez kľúča vráti null
  async function opytajAI(system, text, schema) {
    const p = AI.provider();
    if (p === "gemini") return AI.gemini(system, [{ type: "text", text }], schema);
    if (p === "claude") return AI.claude(system, [{ type: "text", text }], schema);
    return null;
  }
  const SCHEMA_CHAT = { type: "object", additionalProperties: false, required: ["odpoved", "akcie"], properties: { odpoved: { type: "string" },
    akcie: { type: "array", items: { type: "object", additionalProperties: false, required: ["typ", "sekcia", "nadpis", "text", "popis"],
      properties: { typ: { type: "string", enum: ["otvor", "cena", "oznam"] }, sekcia: { type: "string" }, nadpis: { type: "string" }, text: { type: "string" }, popis: { type: "string" } } } } } };
  const SYSTEM_CHAT = `Si FORMA Asistent – pomocník v portáli FORMA pre majiteľov a zamestnancov fitnescentier na Slovensku.
Odpovedaj po slovensky, vecne a krátko (najviac 6 viet alebo krátky zoznam), pre človeka, ktorý nie je technický typ.
Pomáhaš s ovládaním portálu (návod nižšie), s otázkami o vlastnom fitku (súhrn dát nižšie – iné čísla si nevymýšľaj) a s rozhodnutiami (ceny, marketing, prevádzka).
Ak sa niečo dá urobiť v portáli, pridaj akciu: typ "otvor" so "sekcia" (prehlad, recepcia, oznamy, rozvrh, stroje, shop, clenovia, zamestnanci, vyplaty, cennik, financie, rozpocet, analytika, marketing, import, predplatne, nastavenia) a "popis" = text tlačidla;
typ "cena" otvorí AI cenového poradcu (pri otázkach o cene permanentky); typ "oznam" vytvorí návrh oznamu – vyplň "nadpis" a "text" (oznam pre členov, max. 300 znakov).
Nepoužité polia akcie nechaj prázdne. Ak akcia netreba, pole "akcie" je prázdne. O platbách kartou ani heslách nepracuj s konkrétnymi číslami.`;
  async function ai(b, u, g) {
    const uloha = b.uloha;
    if (uloha === "cena") {
      const r = cenovyPoradca(g, b);
      let vysvetlenie = r.dovody.join(" ") + ` Trhová hodnota základnej mesačnej permanentky je ${eur(r.zakl)}.`, demo = true;
      try {
        const o = await opytajAI("Si poradca pre ceny fitnescentier na Slovensku. Dostaneš výpočet odporúčaných cien. Napíš po slovensky 3–5 viet: prečo sú ceny takéto, aké riziko má zmena a jeden praktický tip (napr. ako zmenu oznámiť členom). Čísla neupravuj.",
          JSON.stringify({ fitko: suhrn(g, u), vypocet: r }), { type: "object", additionalProperties: false, required: ["vysvetlenie"], properties: { vysvetlenie: { type: "string" } } });
        if (o?.vysvetlenie) { vysvetlenie = o.vysvetlenie; demo = false }
      } catch (e) { console.warn("AI cena:", e.message) }
      return { ...r, vysvetlenie, demo };
    }
    if (uloha === "text") {
      const zadanie = txt(b.zadanie, 400); if (zadanie.length < 3) throw chyba("Napíšte, o čom má oznam byť");
      try {
        const o = await opytajAI("Píšeš krátke oznamy fitnescentra pre členov v mobilnej appke. Po slovensky, priateľsky, jasne. Nadpis do 60 znakov, text 1–3 vety (max. 300 znakov), najviac 1 emoji. typ: info, akcia, hodiny, porucha alebo udalost.",
          `Fitko: ${g.nazov}${g.mesto ? ", " + g.mesto : ""}. Zadanie: ${zadanie}`, { type: "object", additionalProperties: false, required: ["nadpis", "text", "typ"], properties: { nadpis: { type: "string" }, text: { type: "string" }, typ: { type: "string", enum: Object.keys(TYPY) } } });
        if (o?.text) return { nadpis: txt(o.nadpis, 80), text: txt(o.text, 600), typ: TYPY[o.typ] ? o.typ : "info", demo: false };
      } catch (e) { console.warn("AI text:", e.message) }
      return { ...textDemo(zadanie, b.typ), demo: true };
    }
    // chat
    const sprava = txt(b.sprava, 800); if (!sprava) throw chyba("Napíšte otázku");
    const hist = (Array.isArray(b.historia) ? b.historia : []).slice(-8).map(h => `${h.r === "u" ? "Používateľ" : "Asistent"}: ${txt(h.t, 600)}`).join("\n");
    try {
      const o = await opytajAI(SYSTEM_CHAT + "\n\nNÁVOD K PORTÁLU:\n" + NAVOD.map(n => `- ${n[1]} (sekcia ${n[3]}): ${n[2]}`).join("\n"),
        `SÚHRN DÁT FITKA: ${JSON.stringify(suhrn(g, u))}\n\nDOTERAJŠÍ ROZHOVOR:\n${hist || "(začiatok)"}\n\nNOVÁ OTÁZKA: ${sprava}`, SCHEMA_CHAT);
      if (o?.odpoved) return { odpoved: o.odpoved, akcie: (o.akcie || []).slice(0, 3), demo: false };
    } catch (e) { console.warn("AI chat:", e.message); if (e.code === 429 || e.code === 503) return { odpoved: e.message, akcie: [], demo: true } }
    return { ...chatDemo(sprava, g, u), demo: true };
  }
  // odpovede bez AI kľúča: rozpozná zámer podľa slov a odpovie z dát fitka alebo z návodu
  function chatDemo(t, g, u) {
    const z = norm(t), S = suhrn(g, u), pr = S.permanentky;
    if (/cen|zdraz|zlacn|najvyhod|kolko .*(pytat|si ma)|kolko by som/.test(z) && /perman|cen|clensk|predplat/.test(z)) {
      const r = cenovyPoradca(g, {}), b = r.ceny.find(c => /basic|zaklad/.test(norm(c.n))) || r.ceny[0];
      return { odpoved: `Trhová hodnota vašej základnej mesačnej permanentky je približne ${eur(r.zakl)}.${b ? ` Pre „${b.n}“ odporúčam teraz ${eur(b.nova)} (dnes ${eur(b.teraz)}).` : ""} ${r.dovody.slice(-2).join(" ")} Presnejší výsledok dostanete v AI cenovom poradcovi, kde zadáte služby a ceny konkurencie vo vašom okolí.`, akcie: [{ typ: "cena", popis: "Otvoriť cenového poradcu" }] };
    }
    if (/napis|oznam|vianoc|sviatk|oznamit/.test(z)) { const o = textDemo(t.replace(/^(napis|napíš)( mi)?( oznam)?( o)?/i, "").trim() || t); return { odpoved: `Tu je návrh oznamu:\n„${o.nadpis}“ – ${o.text}\nMôžete ho upraviť a zverejniť v appke.`, akcie: [{ typ: "oznam", nadpis: o.nadpis, text: o.text, popis: "Vytvoriť tento oznam" }] } }
    if (/kolko .*clen|aktivn|pocet clen/.test(z)) return { odpoved: `V databáze máte ${S.clenovia.spolu} členov, aktívnych ${S.clenovia.aktivni}. Do 7 dní končí ${S.clenovia.koncia7dni} permanentiek a ${S.clenovia.nechodia30dni} aktívnych členov neprišlo 30 dní.`, akcie: [{ typ: "otvor", sekcia: "clenovia", popis: "Otvoriť členov" }] };
    if (/konci|predlz|expir/.test(z)) return { odpoved: `Do 7 dní končí ${S.clenovia.koncia7dni} permanentiek. Pripomeňte im predĺženie kampaňou v appke – skupina „Permanentka končí do 7 dní“.`, akcie: [{ typ: "otvor", sekcia: "marketing", popis: "Poslať kampaň" }] };
    if (/trzb|prijm|zarob|zisk|peniaz|vydavk/.test(z)) return { odpoved: `Tento mesiac: príjmy ${eur(S.peniaze.prijmyTentoMesiac)}, výdavky ${eur(S.peniaze.vydavkyTentoMesiac)}. Minulý mesiac: príjmy ${eur(S.peniaze.prijmyMinulyMesiac)}, výdavky ${eur(S.peniaze.vydavkyMinulyMesiac)}, zisk ${eur(S.peniaze.prijmyMinulyMesiac - S.peniaze.vydavkyMinulyMesiac)}.`, akcie: [{ typ: "otvor", sekcia: "financie", popis: "Otvoriť financie" }] };
    if (/obsaden|teraz|vo fitku|plno/.test(z)) return { odpoved: `Práve je vo fitku ${S.teraz.voFitku} z ${g.kapacita} ľudí, dnes prišlo ${S.teraz.vstupyDnes}. V špičke býva priemerne ${Math.round(S.teraz.spickaPriemer)} ľudí naraz.`, akcie: [{ typ: "otvor", sekcia: "recepcia", popis: "Otvoriť recepciu" }] };
    if (/riziko|odid|odchod|neprisl/.test(z)) return { odpoved: `${S.clenovia.nechodia30dni} aktívnych členov neprišlo 30 dní – hrozí, že permanentku nepredĺžia. Pošlite im povzbudenie alebo ponuku.`, akcie: [{ typ: "otvor", sekcia: "analytika", popis: "Pozrieť riziko odchodu" }] };
    const n = zNavodu(t);
    if (n) return { odpoved: `${n[1]}: ${n[2]}`, akcie: [{ typ: "otvor", sekcia: n[3], popis: "Prejsť do sekcie" }] };
    return { odpoved: `Pomôžem vám s ovládaním portálu aj s rozhodnutiami. Skúste napríklad: „Aká cena permanentky je pre mňa najvýhodnejšia?“, „Koľko mám aktívnych členov?“, „Ako nahrám starú databázu?“ alebo „Napíš oznam o sviatočných otváracích hodinách“.${pr.length ? "" : ""}`, akcie: [] };
  }

  /* ============================================================
     AKCIE (pripoja sa k AKCIE v portal.js) – s = sekcia kvôli právam
     ============================================================ */
  const jeMajitel = u => { if (u.rola !== "majitel" || !u.firma) throw chyba("Toto môže len majiteľ", 403) };
  const AKCIE = {
    "fitko.prepnut": { s: "*", f(g, d, u) { if (!u.gyms?.includes(d.id)) throw chyba("K tomuto fitku nemáte prístup", 403); u.gym = d.id; return "Prepnuté na fitko " + db().gyms.find(x => x.id === d.id).nazov } },
    "fitko.pridat": { s: "predplatne", f(g, d, u) {
      jeMajitel(u); const P = u.firma.predplatne, pred = P.mesacne || vypocetFirmy(u).mesacne;
      const n = noveFitko({ nazov: d.nazov, mesto: d.mesto, kapacita: d.kapacita || 80 }, u.email); n.m2 = Math.round(cislo(d.m2, 30, 50000, "Plocha (m²)")); n.oznamy = []; n.app = false;
      db().gyms.push(n); u.gyms.push(n.id); const v = prepocitaj(u);
      let dopl = "";
      if (P.stav === "aktivne" && P.do > iso()) { // doplatok za zvyšok obdobia
        // rozdiel ceny za zostávajúce dni: mesačne / 30 dní, ročne = 10 mesiacov / 365 dní
        const dni = Math.max(0, (new Date(P.do) - new Date(iso())) / 864e5), s = r2(P.obdobie === "rocne" ? (v.mesacne - pred) * C.MESIACE_ROCNE * dni / 365 : (v.mesacne - pred) * dni / 30);
        if (s > 0) { const f = zaplat(u, s, `Doplatok za pobočku ${n.nazov} (${Math.round(dni)} dní)`); dopl = `, doplatok ${eur(f.suma)}` }
      }
      if (d.demo) napln(n);
      return `Nová pobočka: ${n.nazov} (${n.m2} m²) – predplatné ${eur(v.mesacne)} mesačne${dopl}`;
    } },
    "fitko.m2": { s: "nastavenia", f(g, d, u) { g.m2 = Math.round(cislo(d.m2, 30, 50000, "Plocha (m²)")); const own = db().users.find(x => x.rola === "majitel" && x.gyms?.includes(g.id)); if (own) prepocitaj(own); return `Plocha fitka: ${g.m2} m²` } },
    "predplatne.obdobie": { s: "predplatne", f(g, d, u) { jeMajitel(u); const P = u.firma.predplatne; P.obdobie = d.obdobie === "rocne" ? "rocne" : "mesacne"; const v = prepocitaj(u); return `Platba ${obdobieN(P.obdobie)} (${eur(v.platba)}) – platí od ďalšej platby ${P.do || ""}` } },
    "predplatne.zaplatit": { s: "predplatne", f(g, d, u) {
      jeMajitel(u); const P = u.firma.predplatne, v = prepocitaj(u), od = P.stav === "aktivne" && P.do > iso() ? P.do : iso();
      const f = zaplat(u, v.platba, `Predplatné FORMA (${obdobieN(P.obdobie)}) ${od} – ${dalsia(od, P.obdobie)}`);
      Object.assign(P, { do: dalsia(od, P.obdobie), stav: "aktivne", auto: true }); return `Zaplatené predplatné ${eur(f.suma)} – platí do ${P.do}`;
    } },
    "predplatne.auto": { s: "predplatne", f(g, d, u) { jeMajitel(u); const P = u.firma.predplatne; P.auto = !!d.auto; if (P.stav === "zrusene" && P.auto) P.stav = "aktivne"; return P.auto ? "Automatická platba zapnutá" : `Automatická platba vypnutá – predplatné skončí ${P.do}` } },
    "firma.ulozit": { s: "predplatne", f(g, d, u) { jeMajitel(u); u.firma.nazov = txt(d.nazov, 80); u.firma.ico = txt(d.ico, 12); u.firma.dic = txt(d.dic, 14); u.firma.adresa = txt(d.adresa, 120); return "Fakturačné údaje uložené" } },
    "karta.pridat": { s: "predplatne", f(g, d, u) { jeMajitel(u); const k = karta(d); u.firma.karty.forEach(x => x.def = false); u.firma.karty.push(k); return `Karta ${k.brand} •••• ${k.l4} pridaná a nastavená ako predvolená` } },
    "karta.predvolit": { s: "predplatne", f(g, d, u) { jeMajitel(u); const k = u.firma.karty.find(k => k.id === d.id); if (!k) throw chyba("Karta neexistuje", 404); u.firma.karty.forEach(x => x.def = x === k); return `Predvolená karta: ${k.brand} •••• ${k.l4}` } },
    "karta.zmazat": { s: "predplatne", f(g, d, u) { jeMajitel(u); const F = u.firma, k = F.karty.find(k => k.id === d.id); if (!k) throw chyba("Karta neexistuje", 404); if (F.karty.length === 1 && !F.wallet && F.predplatne.auto) throw chyba("Toto je jediná karta pre automatickú platbu – najprv pridajte inú"); F.karty.splice(F.karty.indexOf(k), 1); if (F.karty.length && !F.karty.some(x => x.def)) F.karty[0].def = true; return `Karta •••• ${k.l4} odstránená` } },
    "wallet.nastavit": { s: "predplatne", f(g, d, u) { jeMajitel(u); u.firma.wallet = WALLET[d.wallet] ? d.wallet : ""; return u.firma.wallet ? `Platba cez ${WALLET[u.firma.wallet]} zapnutá` : "Apple/Google Pay vypnuté" } },
    /* --- oznamy --- */
    "oznam.ulozit": { s: "oznamy", f(g, d, u) {
      const nadpis = txt(d.nadpis, 80), text = txt(d.text, 600); if (nadpis.length < 2) throw chyba("Zadajte nadpis oznamu"); if (text.length < 2) throw chyba("Napíšte text oznamu");
      const od = d.od ? datum(d.od) : iso(), dok = d.do ? datum(d.do) : ""; if (dok && dok < od) throw chyba("Koniec platnosti musí byť po začiatku");
      g.oznamy ??= []; const o = d.id ? g.oznamy.find(o => o.id === d.id) : null; if (d.id && !o) throw chyba("Oznam neexistuje", 404);
      const x = Object.assign(o || { id: novyId(), t: Date.now(), autor: u.meno }, { nadpis, text, typ: TYPY[d.typ] ? d.typ : "info", dolezite: !!d.dolezite, od, do: dok, app: d.app !== false, upr: Date.now() });
      if (!o) g.oznamy.push(x);
      doSocialu(g, x); vysielaj(g, { typ: "oznam", text: "Oznam: " + nadpis, tichy: true });
      return (o ? "Upravený oznam: " : "Nový oznam: ") + nadpis;
    } },
    "oznam.zmazat": { s: "oznamy", f(g, d) { const o = (g.oznamy || []).find(o => o.id === d.id); if (!o) throw chyba("Oznam neexistuje", 404); doSocialu(g, o, true); g.oznamy.splice(g.oznamy.indexOf(o), 1); return "Zmazaný oznam: " + o.nadpis } }
  };
  for (const k in IMPORT) AKCIE["import." + k] = { s: "import", f(g, d) { const o = davka(d, x => IMPORT[k](g, x)); return { text: `Import ${IMPN[k]}: ${o.pridane} nových, ${o.upravene} aktualizovaných${o.preskocene ? `, ${o.preskocene} preskočených` : ""}${o.chybyN ? `, ${o.chybyN} chýb` : ""}`, ...o } } };

  /* dáta pre portál (pridajú sa k dataPre v portal.js) */
  function dataFirma(u, g, smie) {
    const out = { m2: g.m2, oznamy: smie(u, "oznamy") ? g.oznamy || [] : undefined };
    if (u.rola === "majitel" && u.firma) {
      obnov(u); const v = vypocetFirmy(u), F = u.firma;
      out.fitka = fitkaFirmy(u).map(x => ({ id: x.id, nazov: x.nazov, mesto: x.mesto, m2: x.m2, kapacita: x.kapacita, cena: C.cenaFitka(x.m2), balik: C.balik(x.m2).n }));
      out.firma = { nazov: F.nazov, ico: F.ico, dic: F.dic || "", adresa: F.adresa || "", karty: F.karty, wallet: F.wallet, faktury: F.faktury.slice(-36).reverse(), predplatne: F.predplatne, vypocet: v, rocne: vypocetFirmy(u, "rocne") };
    }
    return out;
  }
  return { AKCIE, registruj, migruj, dataFirma, oznamyApp, ai, prepocitaj, obnov };
};
