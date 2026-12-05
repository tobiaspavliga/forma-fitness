/* ============================================================
   FITKÁ V OKOLÍ – prehľad skutočných fitiek v Spišskej Novej Vsi a Poprade
   Ukáže sa po ťuknutí na kartu „Tvoje fitko · Nepripojené“ na Domove (fitko ešte nie je v FORMA).
   Údaje sú prepísané z oficiálnych stránok fitiek (zdroj pri každom), overené 5. 12. 2026.
   Nič nie je vymyslené: čo stránka neuvádza, appka napíše „neuvedené“. Ceny sa môžu zmeniť –
   preto pri každom fitku je dátum overenia a odkaz na zdroj.
   Polia: m = mesto, n = názov, typ, a = adresa, tel, mail, web, hod = 7 dní Po…Ne (text, "" = zatvorené,
   null = neuvedené), hp = poznámka k hodinám, mes = najlacnejšia bežná mesačná (€), c = cenník
   [položka, cena, poznámka], cp = poznámky k cenám, v = vybavenie a služby, z = zdroje.
   ============================================================ */
const FIT_OVERENE = "5. 12. 2026";
const tyz = (pp, so, ne = so) => [pp, pp, pp, pp, pp, so, ne]; // Po–Pi rovnako, So, Ne
const FITKA = [
  /* ---------- Spišská Nová Ves ---------- */
  { id: "mgym", m: "SNV", n: "M GYM Fitness Madaras", typ: "Posilňovňa · kardio · crossfit zóna", a: "Mlynská 2047/39, OC Madaras, Spišská Nová Ves",
    mail: "mgymmadaras@gmail.com", web: "https://mgym.sk/", hod: tyz("6:00 – 22:00", "7:00 – 20:00"), hp: "Sviatky 7:00 – 20:00", mes: 35,
    c: [["Jednorazový vstup", "5 €"], ["Jednorazový zľavnený *", "3,50 €"], ["1-mesačná", "35 €"], ["1-mesačná zľavnená *", "30 €"],
      ["10-vstupová", "42 €", "platí 182 dní"], ["10-vstupová zľavnená *", "30 €", "platí 182 dní"], ["20-vstupová", "76 €", "platí 182 dní"], ["Ročná (365 dní)", "330 €"]],
    cp: "Cenník platný od 1. 8. 2026, len pre registrovaných klientov. * Študenti, ZŤP a ľudia nad 60 rokov (treba preukázať).",
    v: ["Plocha 2000+ m²", "Stroje Panatta, New Tech, Matrix, Hammer Strength, Arsenal Strength, Booty Builder, Glute Builder, Truesteel, Hoist, Max Pump", "Kardio zóna: bežiace pásy, orbitreky, bicykle, schody",
      "Crossfit zóna: 7 m rack, GHD, power racky, veslovacie trenažéry, rebrík, slam a wall balls, kettlebelly", "Osobní tréneri a poradenstvo", "Doplnky výživy", "Klimatizácia, Wi-Fi zadarmo", "Parkovanie zadarmo pred vchodom"],
    z: ["https://mgym.sk/"] },
  { id: "energym", m: "SNV", n: "ENERGYM", typ: "Posilňovňa · skupinové a bojové tréningy", a: "Letná 26 (N centrum), 2. poschodie, Spišská Nová Ves",
    mail: "info@energymsnv.sk", web: "https://energymsnv.sk/", hod: tyz("6:00 – 22:00", "8:00 – 20:00"), mes: 40,
    c: [["Jednorazový vstup", "5 €"], ["Jednorazový zľavnený *", "4 €"], ["Denná zľava (Po–Pi 10:00 – 13:30)", "3 €"], ["10-vstupová", "40 €", "platí 2 mesiace"], ["Mesačná", "40 €", "1 vstup denne"], ["Mesačná zľavnená *", "32 €"]],
    cp: "* Študenti, dôchodcovia, ZŤP (platná ISIC/ITIC/ZŤP karta). Vstup cez registráciu v appke GYMIFY, najviac 2 hodiny. Berú MultiSport a UpBalansea. Cenník bez dátumu.",
    v: ["Skupinové aj individuálne tréningy", "Tréneri: silový tréning, sebaobrana, box a kickbox, kalistenika, funkčný tréning, HIIT, tréning v tehotenstve", "Oddychová zóna, proteínové smoothie", "Zázemie pre rodičov s deťmi"],
    z: ["https://energymsnv.sk/cennik/", "https://energymsnv.sk/kontakt/"] },
  { id: "365snv", m: "SNV", n: "365 Fit&Co Spišská Nová Ves", typ: "Posilňovňa · sauna · skupinová sála", a: "Medza 15 (Hypermarket Tesco), Spišská Nová Ves",
    tel: "+421918042305", mail: "infosnv@365fitco.sk", web: "https://365fitco.sk/snv/", hod: tyz("6:00 – 22:00", "8:00 – 22:00"), hp: "Sviatky 8:00 – 22:00", mes: 60,
    c: [["Jednorazový vstup", "8 €"], ["Jednorazový Senior 60+", "4 €"], ["Jednorazový ZŤP", "3 €"], ["10 vstupov", "70 €", "platí 60 dní"], ["20 vstupov", "120 €", "platí 120 dní"],
      ["1 mesiac", "60 €", "Off-peak 50 €"], ["3 mesiace", "170 €", "Off-peak 140 €"], ["1 mesiac Senior 60+", "40 €"], ["1 mesiac ZŤP", "30 €"], ["Ročné členstvo", "650 €", "Off-peak 550 €"],
      ["Registrácia MultiSport / UpBalansea", "10 €", "jednorazovo"]],
    cp: "Off-peak = Po–Pi 9:00 – 15:00 (prekročenie 10 €). Pobyt po 22:00 = 10 €. Členstvo sa kupuje v ich appke. Ceny s DPH, cenník bez dátumu.",
    v: ["Plocha 1 770 m², 129 stanovíšť", "Kardio stroje Matrix, posilňovacie Hammer Strength a Glute Builder", "Funkčná zóna a fight zóna", "Veľká skupinová sála", "Fínska sauna s oddychovou zónou"],
    z: ["https://365fitco.sk/snv/"] },
  { id: "4elem", m: "SNV", n: "4elements GYM", typ: "Posilňovňa · kardio · funkčný tréning", a: "Lipová 20, Spišská Nová Ves",
    hod: tyz("6:00 – 22:00", "7:00 – 22:00"), hp: "Hodiny podľa katalógu fitnescentra.sk – vlastná stránka fitka nefunguje.", mes: null, c: [],
    cp: "Cenník sa nám nepodarilo nájsť – vlastná stránka fitka (4elements-gym.sk) nefunguje.",
    v: ["Stroje Daffe a Life Fitness", "Kardio: bežiace pásy, stacionárne a spinningové bicykle, veslovacie trenažéry, stepper, orbitrek, stairmaster", "Multifunkčná telocvičňa na funkčný tréning (TRX, kettlebelly, kruhy, lano, pneumatiky, kladivá…)", "Klimatizácia"],
    z: ["https://fitnescentra.sk/spisska-nova-ves/681/4elements-gym"] },
  { id: "rolinec", m: "SNV", n: "Fitness Centrum Rolinec", typ: "Klubové fitko · nonstop", a: "Za Hornádom 15, Spišská Nová Ves",
    tel: "+421902435040", mail: "info@fitnessrolinec.sk", web: "https://www.fitnessrolinec.sk/", hod: tyz("nonstop 0:00 – 24:00", "nonstop 0:00 – 24:00"), mes: null, c: [],
    cp: "Vstup len pre členov klubu Spišskí Rytieri. Ceny na stránke fitka nie sú zrozumiteľné – informuj sa telefonicky.",
    v: ["Otvorené 24/7", "Silový tréning, kondícia, kardio", "Hlavný tréner Alexander Augustín"],
    z: ["https://www.fitnessrolinec.sk/"] },
  { id: "fithouse", m: "SNV", n: "FitHouse – športovo-relaxačné centrum", typ: "Wellness · športová hala · cvičenia (nie posilňovňa)", a: "Slnečné nábrežie 3447/1, Spišská Nová Ves",
    tel: "+421902251038", mail: "info@fithouse.sk", web: "https://fithouse.sk/", hod: [null, null, null, null, null, null, null], hp: "Otváracie hodiny stránka neuvádza.", mes: null,
    c: [["Wellness voľný vstup 60 min", "12 €"], ["Permanentka wellness 10 vstupov", "109 €"], ["SM / kondičné cvičenie skupinové 55 min", "5 €"], ["Skupinové cvičenia 10 vstupov", "45 €"],
      ["Fyziocvičenie skupinové 55 min", "6 €"], ["Senior cvičenie 55 min", "4 €"], ["Vstup do malej telocvične 60 min", "3 €"], ["Prenájom športovej haly 60 min", "28 €"], ["Bedminton 1 osoba 60 min", "4 €"], ["Klasická masáž 25 min", "19 €"]],
    cp: "ZŤP a seniori nad 70 rokov −25 % (neplatí pre permanentky a balíky). Cenník bez dátumu.",
    v: ["Wellness: sauny, vírivý bazén", "Športová hala (futbal, basketbal, volejbal, až 5 bedmintonových kurtov)", "Malá telocvičňa: SM systém, fyzio, senior, kondičné cvičenia", "Masáže, fyzioterapia, prístrojové terapie"],
    z: ["https://fithouse.sk/cennik/", "https://fithouse.sk/sport/"] },

  /* ---------- Poprad ---------- */
  { id: "tatragym", m: "Poprad", n: "TATRA GYM", typ: "Posilňovňa · kardio · box", a: "OC Virma, Suchoňova 4, Poprad",
    tel: "+421911777457", mail: "info@tatra-gym.sk", web: "https://www.tatra-gym.sk/", hod: tyz("5:00 – 22:00", "5:00 – 22:00"), mes: 45,
    c: [["Jednorazový vstup", "6 €"], ["Mesačná ALL time (5:00 – 22:00)", "45 €"], ["Mesačná HALF time (9:00 – 13:00)", "40 €"], ["10-vstupová", "55 €", "platí 12 mesiacov"],
      ["20-vstupová", "75 €", "platí 12 mesiacov"], ["Ročná ALL time", "450 €"], ["Ročná OFF time (9:00 – 13:00)", "400 €"], ["Požičanie uteráka", "1 €"]],
    cp: "Ceny zo stránky Cenník (bez dátumu). Úvodná stránka fitka uvádza nižšie ceny (mesačná 40 €, jednorazový 5 €) – pred kúpou si cenu over.",
    v: ["Plocha viac než 600 m², 50+ strojov", "Stroje Hammer Strength, Life Fitness, Booty Builder, Panatta", "Kardio, box, individuálne tréningy, jedálničky na mieru", "8 trénerov"],
    z: ["https://www.tatra-gym.sk/cennik/", "https://www.tatra-gym.sk/"] },
  { id: "golem", m: "Poprad", n: "Golem Club Poprad (Forum)", typ: "Posilňovňa · kardio · skupinové cvičenia", a: "Námestie sv. Egídia 3290/124 (Forum), Poprad",
    tel: "+421917508655", mail: "poprad@golemclub.sk", web: "https://www.golemclub.sk/sk/prevadzky/poprad/poprad", hod: tyz("6:00 – 21:00", "8:00 – 21:00"), hp: "Sviatky 8:00 – 21:00", mes: 42,
    c: [["1 DAY PASS (1 vstup v deň kúpy)", "12 €"], ["VISIT PASS (7 dní)", "30 €"], ["ONE PASS – 1 mesiac (fitness + skupinové)", "42 €"], ["OFF PEAK ONE PASS – 1 mesiac", "36 €"],
      ["ONE PASS ročný", "462 €"], ["OFF PEAK ONE PASS ročný", "396 €"], ["Masáž 30 / 60 min", "25 / 32 €"], ["Požičanie uteráka", "2 €"]],
    cp: "Cenník platný od 23. 10. 2026. Off peak = Po–Pi 9:00 – 15:00, víkendy a sviatky celý deň. Odchod po 21:00 = 10 €.",
    v: ["40 silových stanovíšť, 24 kardio strojov", "2 vzpieračské pódiá, performance zóna", "Aerobiková sála – skupinové cvičenia", "Masáže"],
    z: ["https://www.golemclub.sk/sk/prevadzky/poprad/poprad", "https://www.golemclub.sk/sk/cennik"] },
  { id: "vtc", m: "Poprad", n: "Veľké tréningové centrum (VTC)", typ: "Posilňovňa · kickbox · box · MMA", a: "Karpatská 17, Poprad",
    tel: "+421903575951", mail: "info@vtcpoprad.sk", web: "https://vtcpoprad.sk/", hod: tyz("6:00 – 21:00", "6:00 – 21:00"), hp: "Cez víkend vstup len s permanentkou alebo MultiSport. Recepcia Po–Pi 7:00 – 13:00 a 14:00 – 20:00.", mes: 40,
    c: [["Jednorazový vstup", "6 €"], ["10 vstupov", "45 €", "platí 3 mesiace"], ["30 vstupov", "99 €", "platí 6 mesiacov"], ["Mesačná", "40 €"], ["Mesačná ranná (Po–Pi 6:00 – 14:00)", "35 €"],
      ["Mesačná obedová (Po–Pi 10:00 – 14:00)", "20 €"], ["Mesačná večerná (Po–Pi 18:30 – 21:00)", "30 €"], ["Ročná", "399 €"], ["VIP (mesačná + 2× týždenne box/kickbox)", "60 €"], ["Kickbox / box / MMA – 1 vstup", "8 €"], ["Záloha za kartu", "5 €"]],
    cp: "Pri rannej, obedovej a večernej permanentke je víkend celý deň. Berú MultiSport a Balansea. Cenník bez dátumu.",
    v: ["Silová zóna, funkčná zóna", "Zóna na kickbox, box a MMA – skupinové aj súkromné tréningy", "Joga a pilates (externá rezervácia)"],
    z: ["https://vtcpoprad.sk/cennik/", "https://vtcpoprad.sk/"] },
  { id: "efectfit", m: "Poprad", n: "EfectFit Poprad (predtým Cvičisko)", typ: "Posilňovňa · tréneri · sauna · fyzio", a: "Fraňa Kráľa 14 (budova Klas, 1. poschodie), Poprad",
    tel: "+421905339959", mail: "info@efectfit.sk", web: "https://www.efectfit.sk/fitness-centrum/poprad-frana-krala", hod: [...tyz("7:00 – 21:00", "7:00 – 21:00").slice(0, 6), ""], hp: "Nedeľa podľa stránky zatvorené (v zozname pobočiek „len na objednávku“).", mes: 35,
    c: [["Jednorazový vstup", "6 €"], ["10 vstupov", "45 €", "platí 3 mesiace"], ["Mesačná celodenná", "35 €"], ["Mesačná ranná (do 15:00)", "30 €"], ["Úvodný tréning s trénerom 60 min", "0 €"],
      ["Tréner 60 min", "30 €"], ["Súkromná sauna 1–2 osoby / hod.", "od 10 €"]],
    cp: "Študenti, dôchodcovia a ZŤP −5 € z mesačnej permanentky. Stránka si protirečí, či sa dá cvičiť aj bez trénera – over si to.",
    v: ["Plocha 590 m², plne vybavená posilňovňa a funkčná zóna", "9 trénerov, 2 fyzioterapeuti, masáže", "Súkromná fínska a infra sauna", "Bezbariérový vstup, parkovanie pre klientov za budovou"],
    z: ["https://www.efectfit.sk/fitness-centrum/poprad-frana-krala"] }
];
// fitká, o ktorých vieme, ale ich údaje sa nepodarilo overiť (alebo skončili)
const FIT_NEOVERENE = { SNV: "IGLO GYM (Námestie Iglovia), FIT CENTRUM SYLVA (Gaštanová 10), FITNES-SPORT (Duklianska 29)",
  Poprad: "ABfit (Dostojevského), Active Gym (Nám. sv. Egídia 29), Oto Fitness (Kuzmányho 5, len MultiSport). Fitneska (Nám. sv. Egídia 16) podľa svojej stránky skončila 31. 10. 2026." };
const MESTA = { SNV: "Spišská Nová Ves", Poprad: "Poprad" };
const DNI7 = ["Po", "Ut", "St", "Št", "Pi", "So", "Ne"];
const dnesI = () => (new Date().getDay() + 6) % 7;                         // 0 = pondelok
const hodDnes = f => { const h = f.hod[dnesI()]; return h === null ? "hodiny neuvedené" : h === "" ? "dnes zatvorené" : "dnes " + h };

VIEWS.fitka = () => {
  const m = ST.fm || "SNV", L = FITKA.filter(f => f.m == m);
  return { t: "Fitká v okolí", h: `<div class="seg w">${Object.keys(MESTA).map(k => `<button class="${k == m ? "on" : ""}" data-a="fitMesto" data-i="${k}">${MESTA[k]}</button>`).join("")}</div>
    <div class="grp" style="margin-top:12px">${L.map(f => `<button class="rw" data-a="go" data-v="fitko" data-i="${f.id}"><div style="text-align:left;flex:1;min-width:0"><b>${esc(f.n)}</b>
      <div class="mu sm">${esc(f.typ)}</div><div class="mu sm">📍 ${esc(f.a.split(",")[0])} · 🕒 ${hodDnes(f)}</div></div>
      <span class="mu sm" style="white-space:nowrap;margin-left:8px">${f.mes ? f.mes + " €/mes." : "›"}</span></button>`).join("")}</div>
    <p class="mu sm snote">Údaje sú z oficiálnych stránok fitiek, overené ${FIT_OVERENE}. Ceny a hodiny sa môžu zmeniť – pri každom fitku je odkaz na zdroj. Cena vpravo = bežná mesačná permanentka.</p>
    <p class="mu sm snote">Nepodarilo sa overiť: ${esc(FIT_NEOVERENE[m])}</p>
    <p class="mu sm snote">Žiadne z týchto fitiek zatiaľ nie je pripojené k FORMA. Keď sa majiteľ zaregistruje v portáli FORMA, uvidíš tu permanentku, vstup cez turniket a obsadenosť naživo.</p>` }
};
VIEWS.fitko = id => {
  const f = FITKA.find(x => x.id == id); if (!f) return { t: "Fitko", h: '<div class="card mu">Fitko sa nenašlo.</div>' };
  const mapa = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(f.a);
  const hod = DNI7.map((d, i) => { const h = f.hod[i]; return `<div class="rw"><span>${i == dnesI() ? `<b>${d} (dnes)</b>` : d}</span><span class="${h === "" ? "bad" : "mu"}">${h === null ? "neuvedené" : h === "" ? "zatvorené" : h}</span></div>` }).join("");
  return { t: f.n, h: `<div class="card"><b style="font-size:19px">${esc(f.n)}</b><div class="mu sm" style="margin-top:4px">${esc(f.typ)}</div>
     <div class="sm" style="margin-top:8px;line-height:1.5">📍 ${esc(f.a)}<br>🕒 ${hodDnes(f)}</div>
     <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap;justify-content:flex-start"><button class="btn g" data-a="ext" data-i="${esc(mapa)}">🗺️ Mapa</button>${f.web ? `<button class="btn g" data-a="ext" data-i="${esc(f.web)}">🌐 Web</button>` : ""}${f.tel ? `<a class="btn g" style="text-decoration:none" href="tel:${f.tel}">📞 Zavolať</a>` : ""}</div></div>
    <div class="lab">Cenník</div>${f.c.length ? `<div class="grp">${f.c.map(c => `<div class="rw"><span style="flex:1;min-width:0">${esc(c[0])}${c[2] ? `<div class="mu sm">${esc(c[2])}</div>` : ""}</span><b style="white-space:nowrap;margin-left:8px">${esc(c[1])}</b></div>`).join("")}</div>` : ""}
    <p class="mu sm snote">${esc(f.cp)}</p>
    <div class="lab">Otváracie hodiny</div><div class="grp">${hod}</div>${f.hp ? `<p class="mu sm snote">${esc(f.hp)}</p>` : ""}
    <div class="lab">Vybavenie a služby</div><div class="grp">${f.v.map(x => `<div class="rw"><span style="flex:1;min-width:0">${esc(x)}</span></div>`).join("")}</div>
    <div class="lab">Kontakt</div><div class="grp">${f.tel ? `<a class="rw" style="text-decoration:none;color:inherit" href="tel:${f.tel}"><span>Telefón</span><span class="mu">${f.tel.replace(/^\+421(\d{3})(\d{3})(\d{3})$/, "0$1 $2 $3")}</span></a>` : ""}${f.mail ? `<a class="rw" style="text-decoration:none;color:inherit" href="mailto:${f.mail}"><span>E-mail</span><span class="mu">${esc(f.mail)}</span></a>` : ""}${f.web ? `<button class="rw" data-a="ext" data-i="${esc(f.web)}"><span>Web</span><span class="mu sm">${esc(f.web.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, ""))}</span></button>` : ""}<button class="rw" data-a="ext" data-i="${esc(mapa)}"><span>Mapa</span><span class="mu">›</span></button></div>
    <p class="mu sm snote">Zdroj: ${f.z.map(u => `<button class="lnk2" style="text-decoration:underline" data-a="ext" data-i="${esc(u)}">${esc(u.replace(/^https:\/\/(www\.)?/, ""))}</button>`).join(", ")} · overené ${FIT_OVERENE}. Toto fitko zatiaľ nie je pripojené k FORMA.</p>` }
};
ACT.fitMesto = m => { ST.fm = m; render() };
