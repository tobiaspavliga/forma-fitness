/* ============================================================
   FITKÁ V OKOLÍ – prehľad skutočných fitiek v Spišskej Novej Vsi a Poprade
   Ukáže sa po ťuknutí na kartu „Tvoje fitko · Nepripojené“ na Domove (fitko ešte nie je v NEXUS).
   Údaje sú prepísané z oficiálnych stránok fitiek (zdroj pri každom), overené 5. 12. 2026.
   Nič nie je vymyslené: čo stránka neuvádza, appka napíše „neuvedené“. Ceny sa môžu zmeniť –
   preto pri každom fitku je dátum overenia a odkaz na zdroj.
   Fitká bez vlastného cenníka na webe majú adresu, telefón a hodiny z Google Máp (zdroj = odkaz na mapu).
   MultiSport (ms): true = je na oficiálnej mape partnerov multi-sport.sk, false = nie je tam; msp = poznámka.
   Polia: m = mesto, n = názov, typ, a = adresa, tel, mail, web, hod = 7 dní Po…Ne (text, "" = zatvorené,
   null = neuvedené), hp = poznámka k hodinám, mes = najlacnejšia bežná mesačná (€), c = cenník
   [položka, cena, poznámka], cp = poznámky k cenám, v = vybavenie a služby, z = zdroje.
   ============================================================ */
const FIT_OVERENE = "5. 12. 2026";
const tyz = (pp, so, ne = so) => [pp, pp, pp, pp, pp, so, ne]; // Po–Pi rovnako, So, Ne
const NON = "nonstop 0:00 – 24:00", GM = `Hodiny podľa Google Máp (${FIT_OVERENE}).`;
const gmap = q => "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q); // odkaz na miesto v Google Mapách
const MS_ZDROJ = "https://multi-sport.sk/aktivity/";
const FITKA = [
  /* ---------- Spišská Nová Ves ---------- */
  { id: "mgym", ms: true, m: "SNV", n: "M GYM Fitness Madaras", typ: "Posilňovňa · kardio · crossfit zóna", a: "Mlynská 2047/39, OC Madaras, Spišská Nová Ves",
    mail: "mgymmadaras@gmail.com", web: "https://mgym.sk/", hod: tyz("6:00 – 22:00", "7:00 – 20:00"), hp: "Sviatky 7:00 – 20:00", mes: 35,
    c: [["Jednorazový vstup", "5 €"], ["Jednorazový zľavnený *", "3,50 €"], ["1-mesačná", "35 €"], ["1-mesačná zľavnená *", "30 €"],
      ["10-vstupová", "42 €", "platí 182 dní"], ["10-vstupová zľavnená *", "30 €", "platí 182 dní"], ["20-vstupová", "76 €", "platí 182 dní"], ["Ročná (365 dní)", "330 €"]],
    cp: "Cenník platný od 1. 8. 2026, len pre registrovaných klientov. * Študenti, ZŤP a ľudia nad 60 rokov (treba preukázať).",
    v: ["Plocha 2000+ m²", "Stroje Panatta, New Tech, Matrix, Hammer Strength, Arsenal Strength, Booty Builder, Glute Builder, Truesteel, Hoist, Max Pump", "Kardio zóna: bežiace pásy, orbitreky, bicykle, schody",
      "Crossfit zóna: 7 m rack, GHD, power racky, veslovacie trenažéry, rebrík, slam a wall balls, kettlebelly", "Osobní tréneri a poradenstvo", "Doplnky výživy", "Klimatizácia, Wi-Fi zadarmo", "Parkovanie zadarmo pred vchodom"],
    z: ["https://mgym.sk/"] },
  { id: "energym", ms: true, m: "SNV", n: "ENERGYM", typ: "Posilňovňa · skupinové a bojové tréningy", a: "Letná 26 (N centrum), 2. poschodie, Spišská Nová Ves",
    mail: "info@energymsnv.sk", web: "https://energymsnv.sk/", hod: tyz("6:00 – 22:00", "8:00 – 20:00"), mes: 40,
    c: [["Jednorazový vstup", "5 €"], ["Jednorazový zľavnený *", "4 €"], ["Denná zľava (Po–Pi 10:00 – 13:30)", "3 €"], ["10-vstupová", "40 €", "platí 2 mesiace"], ["Mesačná", "40 €", "1 vstup denne"], ["Mesačná zľavnená *", "32 €"]],
    cp: "* Študenti, dôchodcovia, ZŤP (platná ISIC/ITIC/ZŤP karta). Vstup cez registráciu v appke GYMIFY, najviac 2 hodiny. Berú MultiSport a UpBalansea. Cenník bez dátumu.",
    v: ["Skupinové aj individuálne tréningy", "Tréneri: silový tréning, sebaobrana, box a kickbox, kalistenika, funkčný tréning, HIIT, tréning v tehotenstve", "Oddychová zóna, proteínové smoothie", "Zázemie pre rodičov s deťmi"],
    z: ["https://energymsnv.sk/cennik/", "https://energymsnv.sk/kontakt/"] },
  { id: "365snv", ms: true, m: "SNV", n: "365 Fit&Co Spišská Nová Ves", typ: "Posilňovňa · sauna · skupinová sála", a: "Medza 15 (Hypermarket Tesco), Spišská Nová Ves",
    tel: "+421918042305", mail: "infosnv@365fitco.sk", web: "https://365fitco.sk/snv/", hod: tyz("6:00 – 22:00", "8:00 – 22:00"), hp: "Sviatky 8:00 – 22:00", mes: 60,
    c: [["Jednorazový vstup", "8 €"], ["Jednorazový Senior 60+", "4 €"], ["Jednorazový ZŤP", "3 €"], ["10 vstupov", "70 €", "platí 60 dní"], ["20 vstupov", "120 €", "platí 120 dní"],
      ["1 mesiac", "60 €", "Off-peak 50 €"], ["3 mesiace", "170 €", "Off-peak 140 €"], ["1 mesiac Senior 60+", "40 €"], ["1 mesiac ZŤP", "30 €"], ["Ročné členstvo", "650 €", "Off-peak 550 €"],
      ["Registrácia MultiSport / UpBalansea", "10 €", "jednorazovo"]],
    cp: "Off-peak = Po–Pi 9:00 – 15:00 (prekročenie 10 €). Pobyt po 22:00 = 10 €. Členstvo sa kupuje v ich appke. Ceny s DPH, cenník bez dátumu.",
    v: ["Plocha 1 770 m², 129 stanovíšť", "Kardio stroje Matrix, posilňovacie Hammer Strength a Glute Builder", "Funkčná zóna a fight zóna", "Veľká skupinová sála", "Fínska sauna s oddychovou zónou"],
    z: ["https://365fitco.sk/snv/"] },
  { id: "gym4fit", ms: false, m: "SNV", n: "Gym4fitness (predtým 4elements GYM)", typ: "Posilňovňa · kardio · funkčný tréning", a: "Lipová 20, OC Družba, Spišská Nová Ves",
    tel: "+421534489391", web: "https://gym4fitness.sk/", hod: tyz("6:00 – 24:00", "6:00 – 24:00"), hp: GM, mes: null, c: [],
    cp: "Cenník sa nepodarilo zistiť – stránka gym4fitness.sk má neplatný certifikát. Na rovnakej adrese katalóg fitnescentra.sk uvádza 4elements GYM.",
    v: ["Podľa katalógu (4elements GYM): stroje Daffe a Life Fitness", "Kardio: bežiace pásy, bicykle, veslá, stepper, orbitrek, stairmaster", "Multifunkčná telocvičňa (TRX, kettlebelly, kruhy, lano, pneumatiky…)", "Klimatizácia"],
    z: [gmap("Gym4fitness Lipová 20 Spišská Nová Ves"), "https://fitnescentra.sk/spisska-nova-ves/681/4elements-gym"] },
  { id: "rolinec", ms: false, m: "SNV", n: "Fitness Centrum Rolinec", typ: "Klubové fitko · nonstop", a: "Za Hornádom 15, Spišská Nová Ves",
    tel: "+421902435040", mail: "info@fitnessrolinec.sk", web: "https://www.fitnessrolinec.sk/", hod: tyz("nonstop 0:00 – 24:00", "nonstop 0:00 – 24:00"), mes: null, c: [],
    cp: "Vstup len pre členov klubu Spišskí Rytieri. Ceny na stránke fitka nie sú zrozumiteľné – informuj sa telefonicky.",
    v: ["Otvorené 24/7", "Silový tréning, kondícia, kardio", "Hlavný tréner Alexander Augustín"],
    z: ["https://www.fitnessrolinec.sk/"] },
  { id: "fithouse", ms: true, msp: "Na MultiSport najmä kondičné cvičenia.", m: "SNV", n: "FitHouse – športovo-relaxačné centrum", typ: "Wellness · športová hala · cvičenia (nie posilňovňa)", a: "Slnečné nábrežie 3447/1, Spišská Nová Ves",
    tel: "+421902251038", mail: "info@fithouse.sk", web: "https://fithouse.sk/", hod: [null, null, null, null, null, null, null], hp: "Otváracie hodiny stránka neuvádza.", mes: null,
    c: [["Wellness voľný vstup 60 min", "12 €"], ["Permanentka wellness 10 vstupov", "109 €"], ["SM / kondičné cvičenie skupinové 55 min", "5 €"], ["Skupinové cvičenia 10 vstupov", "45 €"],
      ["Fyziocvičenie skupinové 55 min", "6 €"], ["Senior cvičenie 55 min", "4 €"], ["Vstup do malej telocvične 60 min", "3 €"], ["Prenájom športovej haly 60 min", "28 €"], ["Bedminton 1 osoba 60 min", "4 €"], ["Klasická masáž 25 min", "19 €"]],
    cp: "ZŤP a seniori nad 70 rokov −25 % (neplatí pre permanentky a balíky). Cenník bez dátumu.",
    v: ["Wellness: sauny, vírivý bazén", "Športová hala (futbal, basketbal, volejbal, až 5 bedmintonových kurtov)", "Malá telocvičňa: SM systém, fyzio, senior, kondičné cvičenia", "Masáže, fyzioterapia, prístrojové terapie"],
    z: ["https://fithouse.sk/cennik/", "https://fithouse.sk/sport/"] },

  { id: "muscle", ms: true, m: "SNV", n: "TheMuscleFactory Gym", typ: "Posilňovňa · kardio na 2 poschodiach", a: "Duklianska 3336/19, Spišská Nová Ves",
    tel: "+421944948801", web: "https://themusclefactory.sk/", hod: tyz("6:00 – 22:00", "8:00 – 21:00"), hp: GM, mes: 45,
    c: [["Jednorazový vstup", "6 €"], ["Jednorazový študent", "4 €", "po kontrole ISIC"], ["10-vstupová", "50 €", "platí 2 mesiace"], ["Mesačné členstvo", "45 €"], ["Mesačné OFF PEAK (6:00 – 13:00)", "40 €"], ["Ročné členstvo", "470 €"]],
    cp: "Cenník z úvodnej stránky fitka (bez dátumu).",
    v: ["Stroje Hammer Strength, Arsenal Strength, NewTech, Rogue", "Kardio zóna na dvoch poschodiach", "Posing room", "Doplnky výživy"],
    z: ["https://themusclefactory.sk/", gmap("TheMuscleFactory Gym Duklianska 19 Spišská Nová Ves")] },
  { id: "vffit", ms: true, m: "SNV", n: "VF-fit", typ: "Posilňovňa · skupinové cvičenia", a: "Šafárikovo námestie 1, Spišská Nová Ves",
    tel: "+421918291959", web: "https://vf-fit.sk/", hod: tyz("6:00 – 12:00, 13:30 – 21:00", "7:00 – 12:00, 13:30 – 20:00", "13:30 – 20:00"), hp: GM, mes: null, c: [],
    cp: "Cenník je na stránke fitka len ako obrázok – pozri web.",
    v: ["Dve posilňovacie sály", "Skupinové cvičenia: tabata, kruhový tréning, pilates, crossfit", "Osobné tréningy"],
    z: ["https://vf-fit.sk/", gmap("VF-fit Šafárikovo námestie 1 Spišská Nová Ves")] },
  { id: "century", ms: true, m: "SNV", n: "Century Gym (Century Aréna)", typ: "Posilňovňa", a: "Drevárska 2, Spišská Nová Ves",
    web: "https://www.instagram.com/century_arena", hod: tyz("6:00 – 21:00", "6:00 – 21:00"), hp: GM, mes: null, c: [], msp: "Na mape MultiSport ako nové zariadenie Century Aréna.",
    cp: "Cenník fitko na webe neuvádza (len Instagram).", v: ["Nové fitko v Century Aréne"],
    z: [gmap("Century Gym Drevárska 2 Spišská Nová Ves")] },
  { id: "iglo", ms: false, m: "SNV", n: "IGLO GYM", typ: "Skupinové a individuálne tréningy · EMS", a: "Námestie Iglovia, Spišská Nová Ves",
    tel: "+421949134303", web: "https://iglogym.sk/", hod: tyz("6:00 – 22:00", "6:00 – 22:00"), hp: GM, mes: null, c: [],
    cp: "Ceny stránka fitka neuvádza.", v: ["Skupinové tréningy (aj box)", "XBEAT / XBODY EMS", "Individuálne tréningy", "Program „Schudni 6 kg za 30 dní“"],
    z: ["https://iglogym.sk/", gmap("IGLO GYM Námestie Iglovia Spišská Nová Ves")] },
  { id: "simple", ms: false, m: "SNV", n: "SimpleGym Spišská Nová Ves", typ: "Malé súkromné fitko · nonstop · rezervácia", a: "Nábrežie Hornádu 9, Spišská Nová Ves",
    tel: "+421948247247", web: "https://www.simplegym.sk/pobocky/spisska-nova-ves-nabrezie-hornadu.html", hod: tyz(NON, NON), hp: GM + " Vstup na rezerváciu cez app.simplegym.sk.", mes: null, c: [],
    cp: "Ceny pobočky stránka neuvádza – zobrazia sa pri rezervácii.", v: ["Multifunkčná veža", "Bežiaci pás", "Kettlebelly, TRX"],
    z: ["https://www.simplegym.sk/pobocky/spisska-nova-ves-nabrezie-hornadu.html", gmap("SimpleGym Nábrežie Hornádu 9 Spišská Nová Ves")] },
  { id: "ready", ms: false, m: "SNV", n: "Ready 24/7 GYM", typ: "Posilňovňa · nonstop (podľa názvu)", a: "Tehelná 2345/20, Spišská Nová Ves",
    tel: "+421949663747", hod: [null, null, null, null, null, null, null], hp: "Google Mapy hodiny neuvádzajú.", mes: null, c: [],
    cp: "Ceny ani web sa nepodarilo nájsť – informuj sa telefonicky.", v: ["neuvedené"],
    z: [gmap("Ready 24/7 GYM Tehelná 20 Spišská Nová Ves")] },
  { id: "activez", ms: false, m: "SNV", n: "Active Zone Fitness", typ: "Fitko s trénerom", a: "Štefánikovo námestie 21, Spišská Nová Ves",
    tel: "+421944609132", web: "https://www.facebook.com/adam.fitnesstrener", hod: tyz("5:00 – 21:00", "5:00 – 21:00", ""), hp: GM, mes: null, c: [],
    cp: "Ceny fitko na webe neuvádza (len Facebook).", v: ["Osobný tréner"],
    z: [gmap("Active Zone Fitness Štefánikovo námestie 21 Spišská Nová Ves")] },
  { id: "stylefit", ms: false, m: "SNV", n: "Stylefit", typ: "Fitko", a: "Stolárska 2678/3, Spišská Nová Ves",
    web: "http://stylefit.sk/", hod: tyz("7:00 – 21:00", "7:00 – 21:00"), hp: GM, mes: null, c: [],
    cp: "Stránka stylefit.sk nefunguje – ceny neuvedené.", v: ["neuvedené"],
    z: [gmap("Stylefit Stolárska 3 Spišská Nová Ves")] },
  { id: "sylva", ms: false, m: "SNV", n: "FIT CENTRUM SYLVA", typ: "Fitko (sídlisko Tarča)", a: "Gaštanová 10, Spišská Nová Ves",
    tel: "+421903277762", web: "http://www.facebook.com/FITCENTRUMSNV", hod: ["6:00 – 19:00", "6:00 – 19:00", "6:00 – 19:00", "6:00 – 19:00", "6:00 – 10:00", "", "8:00 – 9:00"], hp: GM + " Hodiny vyzerajú nezvyčajne – over si ich telefonicky.", mes: null, c: [],
    cp: "Ceny fitko na webe neuvádza (len Facebook).", v: ["neuvedené"],
    z: [gmap("FIT CENTRUM SYLVA Gaštanová 10 Spišská Nová Ves")] },
  { id: "fitsport", ms: false, m: "SNV", n: "FITNES-SPORT", typ: "Fitko", a: "Duklianska 1371/29, Spišská Nová Ves",
    tel: "+421915874686", hod: tyz("6:00 – 11:00, 15:00 – 20:00", "15:00 – 20:00"), hp: GM, mes: null, c: [],
    cp: "Web ani ceny sa nepodarilo nájsť – informuj sa telefonicky.", v: ["neuvedené"],
    z: [gmap("FITNES-SPORT Duklianska 29 Spišská Nová Ves")] },
  { id: "xbodysnv", ms: false, m: "SNV", n: "XBODY Spišská Nová Ves", typ: "EMS tréning s trénerom (20 min)", a: "Námestie Iglovia, Spišská Nová Ves",
    tel: "+421901709563", web: "https://www.xbodysnv.sk/", hod: tyz("7:00 – 17:30", "", ""), hp: GM, mes: null,
    c: [["Jednorazový vstup (s trénerom)", "35 €"], ["Balíček BASIC – 8 vstupov", "208 €"], ["Balíček PLUS – 16 vstupov", "399 €"], ["Balíček VIP – 50 vstupov", "1 300 €"], ["10 vstupov – skupinovka", "190 €"], ["10 vstupov – vo dvojici", "199 €"]],
    cp: "Ceny s DPH podľa cenníka na stránke (bez dátumu). EMS = elektrostimulácia svalov, odporúča sa 2× týždenne.", v: ["EMS tréning 20 minút", "Osobný tréner pri každom tréningu"],
    z: ["https://www.xbodysnv.sk/cennik", gmap("XBODY Spišská Nová Ves")] },
  { id: "emssnv", ms: false, m: "SNV", n: "EMS Training Center", typ: "EMS tréning s trénerom (20 min)", a: "Školská 2, Spišská Nová Ves",
    web: "https://www.emscenter.sk/", hod: [null, null, null, null, null, null, null], hp: "Na objednávku – Google Mapy uvádzajú otvorené od 8:00.", mes: null,
    c: [["Úvodný tréning (prvýkrát)", "10 €"], ["Jednorazový EMS tréning", "28 €"], ["5 vstupov", "130 €"], ["10 vstupov", "240 €"], ["20 vstupov", "420 €"]],
    cp: "Cenník z úvodnej stránky (bez dátumu).", v: ["EMS tréning 20 minút s osobným trénerom", "Občerstvenie po tréningu"],
    z: ["https://www.emscenter.sk/", gmap("EMS Training Center Školská 2 Spišská Nová Ves")] },

  /* ---------- Poprad ---------- */
  { id: "tatragym", ms: true, m: "Poprad", n: "TATRA GYM", typ: "Posilňovňa · kardio · box", a: "OC Virma, Suchoňova 4, Poprad",
    tel: "+421911777457", mail: "info@tatra-gym.sk", web: "https://www.tatra-gym.sk/", hod: tyz("5:00 – 22:00", "5:00 – 22:00"), mes: 45,
    c: [["Jednorazový vstup", "6 €"], ["Mesačná ALL time (5:00 – 22:00)", "45 €"], ["Mesačná HALF time (9:00 – 13:00)", "40 €"], ["10-vstupová", "55 €", "platí 12 mesiacov"],
      ["20-vstupová", "75 €", "platí 12 mesiacov"], ["Ročná ALL time", "450 €"], ["Ročná OFF time (9:00 – 13:00)", "400 €"], ["Požičanie uteráka", "1 €"]],
    cp: "Ceny zo stránky Cenník (bez dátumu). Úvodná stránka fitka uvádza nižšie ceny (mesačná 40 €, jednorazový 5 €) – pred kúpou si cenu over.",
    v: ["Plocha viac než 600 m², 50+ strojov", "Stroje Hammer Strength, Life Fitness, Booty Builder, Panatta", "Kardio, box, individuálne tréningy, jedálničky na mieru", "8 trénerov"],
    z: ["https://www.tatra-gym.sk/cennik/", "https://www.tatra-gym.sk/"] },
  { id: "golem", ms: false, m: "Poprad", n: "Golem Club Poprad (Forum)", typ: "Posilňovňa · kardio · skupinové cvičenia", a: "Námestie sv. Egídia 3290/124 (Forum), Poprad",
    tel: "+421917508655", mail: "poprad@golemclub.sk", web: "https://www.golemclub.sk/sk/prevadzky/poprad/poprad", hod: tyz("6:00 – 21:00", "8:00 – 21:00"), hp: "Sviatky 8:00 – 21:00", mes: 42,
    c: [["1 DAY PASS (1 vstup v deň kúpy)", "12 €"], ["VISIT PASS (7 dní)", "30 €"], ["ONE PASS – 1 mesiac (fitness + skupinové)", "42 €"], ["OFF PEAK ONE PASS – 1 mesiac", "36 €"],
      ["ONE PASS ročný", "462 €"], ["OFF PEAK ONE PASS ročný", "396 €"], ["Masáž 30 / 60 min", "25 / 32 €"], ["Požičanie uteráka", "2 €"]],
    cp: "Cenník platný od 23. 10. 2026. Off peak = Po–Pi 9:00 – 15:00, víkendy a sviatky celý deň. Odchod po 21:00 = 10 €.",
    v: ["40 silových stanovíšť, 24 kardio strojov", "2 vzpieračské pódiá, performance zóna", "Aerobiková sála – skupinové cvičenia", "Masáže"],
    z: ["https://www.golemclub.sk/sk/prevadzky/poprad/poprad", "https://www.golemclub.sk/sk/cennik"] },
  { id: "vtc", ms: true, m: "Poprad", n: "Veľké tréningové centrum (VTC) · Paga Gym", typ: "Posilňovňa · kickbox · box · MMA", a: "Karpatská 17, Poprad",
    tel: "+421903575951", mail: "info@vtcpoprad.sk", web: "https://vtcpoprad.sk/", hod: tyz("6:00 – 21:00", "6:00 – 21:00"), hp: "Cez víkend vstup len s permanentkou alebo MultiSport. Recepcia Po–Pi 7:00 – 13:00 a 14:00 – 20:00.", mes: 40,
    c: [["Jednorazový vstup", "6 €"], ["10 vstupov", "45 €", "platí 3 mesiace"], ["30 vstupov", "99 €", "platí 6 mesiacov"], ["Mesačná", "40 €"], ["Mesačná ranná (Po–Pi 6:00 – 14:00)", "35 €"],
      ["Mesačná obedová (Po–Pi 10:00 – 14:00)", "20 €"], ["Mesačná večerná (Po–Pi 18:30 – 21:00)", "30 €"], ["Ročná", "399 €"], ["VIP (mesačná + 2× týždenne box/kickbox)", "60 €"], ["Kickbox / box / MMA – 1 vstup", "8 €"], ["Záloha za kartu", "5 €"]],
    cp: "Pri rannej, obedovej a večernej permanentke je víkend celý deň. Berú MultiSport a Balansea. Cenník bez dátumu.",
    v: ["Silová zóna, funkčná zóna", "Zóna na kickbox, box a MMA – skupinové aj súkromné tréningy", "Joga a pilates (externá rezervácia)", "Paga Gym (box, kickbox, MMA) sídli v tom istom centre – prvý tréning 1 €"],
    z: ["https://vtcpoprad.sk/cennik/", "https://vtcpoprad.sk/", "https://pagagym.sk/"] },
  { id: "efectfit", ms: true, m: "Poprad", n: "EfectFit Poprad (predtým Cvičisko)", typ: "Posilňovňa · tréneri · sauna · fyzio", a: "Fraňa Kráľa 14 (budova Klas, 1. poschodie), Poprad",
    tel: "+421905339959", mail: "info@efectfit.sk", web: "https://www.efectfit.sk/fitness-centrum/poprad-frana-krala", hod: [...tyz("7:00 – 21:00", "7:00 – 21:00").slice(0, 6), ""], hp: "Nedeľa podľa stránky zatvorené (v zozname pobočiek „len na objednávku“).", mes: 35,
    c: [["Jednorazový vstup", "6 €"], ["10 vstupov", "45 €", "platí 3 mesiace"], ["Mesačná celodenná", "35 €"], ["Mesačná ranná (do 15:00)", "30 €"], ["Úvodný tréning s trénerom 60 min", "0 €"],
      ["Tréner 60 min", "30 €"], ["Súkromná sauna 1–2 osoby / hod.", "od 10 €"]],
    cp: "Študenti, dôchodcovia a ZŤP −5 € z mesačnej permanentky. Stránka si protirečí, či sa dá cvičiť aj bez trénera – over si to.",
    v: ["Plocha 590 m², plne vybavená posilňovňa a funkčná zóna", "9 trénerov, 2 fyzioterapeuti, masáže", "Súkromná fínska a infra sauna", "Bezbariérový vstup, parkovanie pre klientov za budovou"],
    z: ["https://www.efectfit.sk/fitness-centrum/poprad-frana-krala"] },
  { id: "tatra2", ms: true, m: "Poprad", n: "TATRA GYM II", typ: "Posilňovňa (pobočka TATRA GYM)", a: "Zimná 3/3235/7, Poprad",
    web: "https://www.tatra-gym.sk/", hod: tyz("5:00 – 22:00", "5:00 – 22:00"), hp: GM, mes: 45, c: [],
    cp: "Druhá pobočka TATRA GYM – cenník je spoločný, pozri TATRA GYM (OC Virma).", v: ["Posilňovňa"],
    z: [gmap("TATRA-GYM II Zimná 7 Poprad"), "https://www.tatra-gym.sk/cennik/"] },
  { id: "dojo", ms: true, m: "Poprad", n: "Dojo Fitnes", typ: "Posilňovňa · squash · bedminton · sauna", a: "Partizánska 3542, Poprad",
    tel: "+421903884454", web: "https://dojofit.sk/", hod: tyz("6:00 – 22:00", "8:00 – 20:00"), hp: GM, mes: 39,
    c: [["Jednorazový vstup", "5 €", "po 14:00 doplatok 1 €"], ["10-vstupová", "42 €"], ["20-vstupová", "67 €"], ["100-vstupová", "320 €"], ["Mesačná", "39 €"], ["Mesačná dopoludnia (do 14:00)", "34 €"],
      ["Mesačná viacvstupová", "41 €"], ["Polročná", "180 €"], ["Ročná", "360 €"], ["Squash 1 hod.", "8 / 9 €", "do 14:00 / po 14:00"], ["Fínska sauna 1–2 osoby, 2 hod.", "20 €"], ["Infra sauna 1 hod.", "6 €"]],
    cp: "„Aktuálny cenník 2025“ zo stránky fitka.", v: ["Posilňovňa", "Squash a bedminton", "Fínska a infra sauna"],
    z: ["https://dojofit.sk/cennik.html", gmap("Dojo Fitnes Partizánska Poprad")] },
  { id: "alfa", ms: true, m: "Poprad", n: "Fitnesscentrum ALFA", typ: "Posilňovňa", a: "Okružná 761/25, Poprad",
    tel: "+421908630615", hod: tyz("9:00 – 21:00", "14:00 – 20:00", ""), hp: GM, mes: null, c: [],
    cp: "Vlastný web ani ceny sa nepodarilo nájsť – informuj sa telefonicky.", v: ["Posilňovňa"],
    z: [gmap("Fitnesscentrum ALFA Okružná 761 Poprad")] },
  { id: "inspir", ms: true, m: "Poprad", n: "INSPIRIMATE", typ: "Posilňovňa · nonstop", a: "Námestie sv. Egídia 1, Poprad",
    tel: "+421910307395", web: "https://inspirimate.sk/", hod: tyz(NON, NON), hp: GM, mes: null, c: [], msp: "MultiSport len virtuálna karta (v appke MultiSport).",
    cp: "Ceny sa zo stránky nepodarilo prečítať – pozri web.", v: ["Otvorené 24/7"],
    z: ["https://inspirimate.sk/", gmap("INSPIRIMATE Námestie sv. Egídia 1 Poprad")] },
  { id: "oto", ms: true, m: "Poprad", n: "Oto Fitness", typ: "Posilňovňa · nonstop · kaviareň", a: "Kuzmányho 5, Poprad",
    tel: "+421918955719", web: "https://otofitness.sk/", hod: tyz(NON, NON), hp: GM, mes: 60,
    c: [["1 vstup", "5 €"], ["10 vstupov", "40 €"], ["20 vstupov", "80 €"], ["1 mesiac", "60 €"], ["3 mesiace", "120 €"], ["1 rok", "400 €"]],
    msp: "MultiSport kartu na mieste neoveria – treba ju mať overenú vopred a pripojiť v appke Gymify.",
    cp: "Cenník zo stránky fitka (bez dátumu).", v: ["21 posilňovacích strojov Sports Art", "9 kardio strojov", "Kaviareň", "Otvorené 24/7"],
    z: ["https://otofitness.sk/cennik", gmap("Oto Fitness Kuzmányho 5 Poprad")] },
  { id: "activegym", ms: true, m: "Poprad", n: "Active Gym Poprad", typ: "Skupinové a individuálne tréningy", a: "Námestie sv. Egídia 29/69, Poprad",
    tel: "+421944464074", web: "https://agpp.sk/", hod: [null, null, null, null, null, null, null], hp: "Tréningy podľa rozvrhu – hodiny Google Mapy neuvádzajú.", mes: 50,
    c: [["Prvý tréning", "1 €"], ["Jednorazový skupinový tréning", "8 €"], ["Mesačná permanentka (30 dní)", "50 €"], ["Jednorazový individuálny tréning", "25 €"]],
    msp: "MultiSport len na skupinové tréningy.", cp: "Pri 5- a 10-vstupových permanentkách uvádza stránka dve rôzne ceny – over si ich priamo. Káva v cene permanentky.",
    v: ["Skupinové tréningy: TRX, tabata, HIIT…", "Individuálny tréningový plán"],
    z: ["https://agpp.sk/cennik", gmap("Active Gym Poprad Námestie sv. Egídia 29")] },
  { id: "slimfit", ms: true, m: "Poprad", n: "SlimFit Štúdio", typ: "Štúdio na formovanie postavy (nie posilňovňa)", a: "Hraničná 12, Poprad",
    tel: "+421908316011", web: "https://slimfitstudio-poprad.sk/", hod: [...tyz("7:30 – 10:30, 14:00 – 18:00", "9:00 – 12:00").slice(0, 6), "12:00 – 17:00"], hp: GM, mes: null, c: [],
    cp: "Cenník je na stránke len ako obrázok – pozri web. Prvý vstup zadarmo.", v: ["Vacubike, Vacufit", "Infrasauna, lymfodrenáž", "Solárium"],
    z: ["https://slimfitstudio-poprad.sk/cennik", gmap("SlimFit Štúdio Hraničná 12 Poprad")] },
  { id: "abfit", ms: false, m: "Poprad", n: "ABfit", typ: "Fitko", a: "Dostojevského 3313, Poprad",
    tel: "+421904035700", web: "https://abfit.sk/", hod: [...tyz("6:30 – 21:00", "6:30 – 12:00, 16:00 – 21:00").slice(0, 6), "8:00 – 12:00, 16:00 – 21:00"], hp: GM, mes: null, c: [],
    cp: "Stránka abfit.sk sa nedá otvoriť (chyba zabezpečenia) – ceny neuvedené.", v: ["neuvedené"],
    z: [gmap("ABfit Dostojevského Poprad")] },
  { id: "gym247", ms: false, m: "Poprad", n: "Gym 24/7 Poprad", typ: "Posilňovňa · nonstop", a: "Mnoheľova 3 (Hotel SATEL), Poprad",
    tel: "+421903417832", web: "https://www.instagram.com/poprad_gym247", hod: tyz(NON, NON), hp: GM, mes: null, c: [],
    cp: "Ceny fitko na webe neuvádza (len Instagram).", v: ["Otvorené 24/7"],
    z: [gmap("Gym 24/7 Mnoheľova 3 Poprad")] },
  { id: "private", ms: false, m: "Poprad", n: "Private Gym Poprad", typ: "Súkromné fitko · nonstop", a: "Ludvíka Svobodu 2674/1, Poprad",
    tel: "+421949808857", web: "https://www.instagram.com/private_gym_poprad", hod: tyz(NON, NON), hp: GM, mes: null, c: [],
    cp: "Ceny fitko na webe neuvádza (len Instagram).", v: ["Otvorené 24/7"],
    z: [gmap("Private Gym Poprad Ludvíka Svobodu 1")] },
  { id: "kvital", ms: false, m: "Poprad", n: "K-vital", typ: "Fitko / štúdio", a: "Námestie sv. Egídia 41, Poprad",
    tel: "+421918889188", hod: ["", "10:00 – 20:00", "10:00 – 20:00", "10:00 – 20:00", "10:00 – 20:00", "10:00 – 20:00", ""], hp: GM, mes: null, c: [],
    cp: "Web ani ceny sa nepodarilo nájsť – informuj sa telefonicky.", v: ["neuvedené"],
    z: [gmap("K-vital Námestie sv. Egídia 41 Poprad")] },
  { id: "xbodypp", ms: false, m: "Poprad", n: "XBODY Poprad", typ: "EMS tréning s trénerom", a: "Scherffelova 1309/25, Poprad",
    tel: "+421948088738", web: "https://xbodypoprad.sk/", hod: tyz("8:00 – 20:00", "", ""), hp: GM, mes: null,
    c: [["1 tréning", "24 €"], ["5 tréningov", "115 €"], ["12 tréningov", "240 €"], ["15 tréningov", "285 €"], ["30 tréningov", "540 €"], ["2 × 5 tréningov (pre dvoch)", "220 €"]],
    cp: "Ceny s DPH zo stránky fitka (bez dátumu).", v: ["EMS tréning s trénerom"],
    z: ["https://xbodypoprad.sk/cennik", gmap("XBODY Poprad Scherffelova 25")] }
];
// fitká, o ktorých vieme, ale ich údaje sa nepodarilo overiť (alebo skončili)
/* ---------- všetky ostatné fitká SK + CZ z OpenStreetMap (src/fitka-osm.js, scripts/fitka-osm.js) ----------
   Len údaje zapísané v OSM: názov, adresa, hodiny, telefón, web, e-mail. Cenník a vybavenie v OSM nie sú → „neuvedené“.
   Fitká, ktoré už máme overené vyššie, sa nepridávajú druhýkrát. */
const OSM_D = { Mo: 0, Tu: 1, We: 2, Th: 3, Fr: 4, Sa: 5, Su: 6 };
// opening_hours z OSM („Mo-Fr 06:00-22:00; Sa,Su 08:00-20:00“) → 7 dní; čomu nerozumieme → null (ukáže sa pôvodný text)
function ohParse(s) {
  const H = Array(7).fill(null); if (!s) return { H };
  if (/^24\/7$/.test(s.trim())) return { H: H.fill(NON) };
  for (const r of s.split(";").map(x => x.trim()).filter(Boolean)) {
    const m = r.match(/^((?:Mo|Tu|We|Th|Fr|Sa|Su)(?:\s*[-,]\s*(?:Mo|Tu|We|Th|Fr|Sa|Su))*)?\s*(off|closed|(?:\d\d?:\d\d-\d\d?:\d\d(?:\s*,\s*)?)+)$/);
    if (!m) { if (/^(PH|SH)\b/.test(r)) continue; return { H: Array(7).fill(null), raw: s } }
    const dni = [];
    if (!m[1]) dni.push(0, 1, 2, 3, 4, 5, 6);
    else for (const c of m[1].replace(/\s/g, "").split(",")) {
      const [x, y] = c.split("-").map(d => OSM_D[d]);
      if (y == null) dni.push(x); else for (let i = x; ; i = (i + 1) % 7) { dni.push(i); if (i == y) break }
    }
    const cas = /off|closed/.test(m[2]) ? "" : m[2].split(",").map(t => t.trim().replace(/-/, " – ").replace(/(^|– )0(\d)/g, "$1$2")).join(", ");
    for (const d of dni) H[d] = cas == "0:00 – 24:00" ? NON : cas;
  }
  return { H };
}
// zdroj zoznamu: OpenStreetMap (scripts/fitka-osm.js) alebo Overture Maps (FITKA_OSM_ZDROJ)
const OSM_Z = typeof FITKA_OSM_ZDROJ != "undefined" ? FITKA_OSM_ZDROJ : { n: "OpenStreetMap", lic: "© prispievatelia OpenStreetMap, ODbL" };
if (typeof FITKA_OSM != "undefined") {
  const nz = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
  const MJ = { SNV: "Spišská Nová Ves", Poprad: "Poprad" }, uz = new Set(FITKA.map(f => nz(f.n.replace(/\(.*\)/, "")) + "|" + nz(MJ[f.m] || f.m)));
  for (const [id, n, K, mesto, a, lat, lon, oh, tel, web, mail] of FITKA_OSM) {
    if (uz.has(nz(n) + "|" + nz(mesto))) continue;   // už je medzi overenými (ostatné duplicity rieši scripts/fitka-zoznam.js)
    const { H, raw } = ohParse(oh), osm = id[0] == "v" ? OSM_Z.url : "https://www.openstreetmap.org/" + { n: "node", w: "way", r: "relation" }[id[0]] + "/" + id.slice(1);
    FITKA.push({ id: "o" + id, osm: 1, m: mesto, kr: K, n, typ: "Fitko · " + (K == "SK" ? "Slovensko" : "Česko"), a: a || mesto || "adresa neuvedená",
      ll: lat + "," + lon, tel, web, mail, hod: H, hp: raw ? "Otváracie hodiny v OpenStreetMap: " + raw : "", c: [],
      cp: `Cenník neuvedený – v ${OSM_Z.n} nie je.` + (web ? " Aktuálne ceny nájdeš na webe fitka." : ""), v: ["neuvedené"], z: [osm] });
  }
}
// M GYM v Spišskej bol v zozname 2× – kto mal vybraný duplikát, dostane ten overený
addEventListener("DOMContentLoaded", () => { if (DB.me.fitId == "ov26eadc69-85b") { DB.me.fitId = "mgym"; save() } });
const FIT_NEOVERENE = { SNV: "Do zoznamu nie sú zaradené plavárne, tanečné, jogové a bojové kluby bez posilňovne.",
  Poprad: "Do zoznamu nie sú zaradené plavárne a štúdiá bez posilňovne (AquaCity, IZI Shape, Flexity, Skill Lab…). P.O. Private Fitness (Zdravotnícka 5266) – Google Mapy o ňom nič neuvádzajú. Fitneska (Nám. sv. Egídia 16) podľa svojej stránky skončila 31. 10. 2026." };
const MESTA = { SNV: "Spišská Nová Ves", Poprad: "Poprad" };
const DNI7 = ["Po", "Ut", "St", "Št", "Pi", "So", "Ne"];
const dnesI = () => (new Date().getDay() + 6) % 7;                         // 0 = pondelok
const hodDnes = f => { const h = f.hod[dnesI()]; return h === null ? "hodiny neuvedené" : h === "" ? "dnes zatvorené" : "dnes " + h };

/* zoznam fitiek: hľadanie podľa názvu, mesta alebo adresy – znesie aj preklep (hFilter v mobile.js) */
let FITQ = "";                                                            // napísaný text (prežije prekreslenie)
const fitRiadok = f => `<button class="rw" data-a="go" data-v="fitko" data-i="${f.id}"><div style="text-align:left;flex:1;min-width:0"><b>${esc(f.n)}</b>${DB.me.fitId == f.id ? ` <span class="pill ok">Moje fitko</span>` : ""}
      <div class="mu sm">${esc(f.typ)}</div>${f.ms ? `<span class="pill ms">MultiSport</span>` : ""}<div class="mu sm">📍 ${esc(f.a)} · 🕒 ${hodDnes(f)}</div></div>
      <span class="mu sm" style="white-space:nowrap;margin-left:8px">${f.mes ? f.mes + " €/mes." : "›"}</span></button>`;
function fitZoznam() {
  const V = FITKA.filter(f => !ST.fms || f.ms), q = FITQ.trim();          // ST.fms = filter „Len s MultiSport“
  const L = q ? hFilter(V, q, f => f.n + " " + f.a + " " + (MESTA[f.m] || f.m || "")) : [...V].sort((a, b) => (b.id == DB.me.fitId) - (a.id == DB.me.fitId) || (a.osm || 0) - (b.osm || 0) || a.n.localeCompare(b.n, "sk"));
  return `<div class="mu sm" style="margin:2px 2px 8px">${L.length} ${L.length == 1 ? "fitko" : L.length > 1 && L.length < 5 ? "fitká" : "fitiek"}</div>
    ${L.length ? `<div class="grp">${L.slice(0, 80).map(fitRiadok).join("")}</div>${L.length > 80 ? `<p class="mu sm snote">…a ďalších ${L.length - 80}. Spresni hľadanie.</p>` : ""}` : `<div class="card mu sm">Žiadne fitko s takým názvom nepoznáme.</div>`}`;
}
VIEWS.fitka = () => {
  return { t: "Dostupné fitká", h: `<input id="fitq" class="srch" placeholder="🔍 Názov fitka alebo mesto" value="${esc(FITQ)}">
    <div class="chips" style="margin-top:10px"><button class="btn ${ST.fms ? "" : "g"}" data-a="fitMS">${ST.fms ? "✓ " : ""}Len s MultiSport</button></div>
    <div id="fitl">${fitZoznam()}</div>
    <p class="mu sm snote">Údaje sú z oficiálnych stránok fitiek, Google Máp a mapy partnerov MultiSport, overené ${FIT_OVERENE}. Ceny a hodiny sa môžu zmeniť – pri každom fitku je odkaz na zdroj. Cena vpravo = bežná mesačná permanentka.</p>${typeof FITKA_OSM != "undefined" && FITKA_OSM.length ? `<p class="mu sm snote">Ostatné fitká na Slovensku a v Česku: ${OSM_Z.n} (${OSM_Z.lic}), stiahnuté ${FITKA_OSM_DATUM}. Pri nich je len to, čo je zapísané v ${OSM_Z.n} – čo chýba, je „neuvedené“. Zo zoznamu sme vyradili duplicity, miesta bez posilňovne a fitká s nefunkčným webom, no nie všetky sú overené ručne – fitko mohlo skončiť alebo sa presťahovať. Chýba ti nejaké? Napíš nám cez Pomoc a podporu.</p>` : ""}
    <p class="mu sm snote">Pozn.: ${esc(Object.values(FIT_NEOVERENE).join(" "))}</p>
    <p class="mu sm snote">Žiadne z týchto fitiek zatiaľ nie je pripojené k NEXUS. Keď sa majiteľ zaregistruje v portáli NEXUS, uvidíš tu permanentku, vstup cez turniket a obsadenosť naživo.</p>` }
};
VIEWS.fitko = id => {
  const f = FITKA.find(x => x.id == id); if (!f) return { t: "Fitko", h: '<div class="card mu">Fitko sa nenašlo.</div>' };
  const mapa = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(f.ll || f.a);
  const hod = DNI7.map((d, i) => { const h = f.hod[i]; return `<div class="rw"><span>${i == dnesI() ? `<b>${d} (dnes)</b>` : d}</span><span class="${h === "" ? "bad" : "mu"}">${h === null ? "neuvedené" : h === "" ? "zatvorené" : h}</span></div>` }).join("");
  // gym pin (kolík na pridanie kotúčov k závažiu stroja): údaj od fitka z portálu (DB.fit.pin), inak f.pin = "ano" | "nie" v zozname FITKA
  const pin = (DB.me.fitId == f.id && DB.fit.on && DB.fit.pin) || f.pin || "";
  return { t: f.n, h: `<div class="card"><b style="font-size:19px">${esc(f.n)}</b><div class="mu sm" style="margin-top:4px">${esc(f.typ)}</div>
     <div class="sm" style="margin-top:8px;line-height:1.5">📍 ${esc(f.a)}<br>🕒 ${hodDnes(f)}${f.ms ? " · 💳 MultiSport" : ""}</div>
     ${DB.me.fitId == f.id ? `<button class="btn g fitmj" data-a="fitMoje" data-i="">✓ Moje fitko · zrušiť</button>` : `<button class="btn fitmj" data-a="fitMoje" data-i="${f.id}">Toto je moje fitko</button>`}
     <div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap;justify-content:flex-start"><button class="btn g" data-a="ext" data-i="${esc(mapa)}">🗺️ Mapa</button>${f.web ? `<button class="btn g" data-a="ext" data-i="${esc(f.web)}">🌐 Web</button>` : ""}${f.tel ? `<a class="btn g" style="text-decoration:none" href="tel:${f.tel}">📞 Zavolať</a>` : ""}</div></div>
    <div class="lab">Cenník</div>${f.c.length ? `<div class="grp">${f.c.map(c => `<div class="rw"><span style="flex:1;min-width:0">${esc(c[0])}${c[2] ? `<div class="mu sm">${esc(c[2])}</div>` : ""}</span><b style="white-space:nowrap;margin-left:8px">${esc(c[1])}</b></div>`).join("")}</div>` : ""}
    <p class="mu sm snote">${esc(f.cp)}</p>
    <div class="lab">MultiSport</div><div class="grp"><div class="rw"><span>Karta MultiSport</span><b class="${f.ms ? "" : "mu"}">${f.osm ? "neuvedené" : f.ms ? "✓ áno" : "nie"}</b></div></div>
    ${f.osm ? "" : `<p class="mu sm snote">${f.msp ? esc(f.msp) + " " : ""}${f.ms ? "Fitko je" : "Fitko nie je"} na mape partnerov multi-sport.sk (${FIT_OVERENE}).</p>`}
    <div class="lab">Gym pin</div><div class="grp"><div class="rw"><span>Vlastný gym pin na strojoch</span><b class="${pin == "ano" ? "" : "mu"}">${{ ano: "✓ povolený", nie: "nie je povolený" }[pin] || "neuvedené"}</b></div></div>
    <div class="lab">Otváracie hodiny</div><div class="grp">${hod}</div>${f.hp ? `<p class="mu sm snote">${esc(f.hp)}</p>` : ""}
    <div class="lab">Vybavenie a služby</div><div class="grp">${f.v.map(x => `<div class="rw"><span style="flex:1;min-width:0">${esc(x)}</span></div>`).join("")}</div>
    <div class="lab">Kontakt</div><div class="grp">${f.tel ? `<a class="rw" style="text-decoration:none;color:inherit" href="tel:${f.tel}"><span>Telefón</span><span class="mu">${f.tel.replace(/^\+421(\d{3})(\d{3})(\d{3})$/, "0$1 $2 $3")}</span></a>` : ""}${f.mail ? `<a class="rw" style="text-decoration:none;color:inherit" href="mailto:${f.mail}"><span>E-mail</span><span class="mu">${esc(f.mail)}</span></a>` : ""}${f.web ? `<button class="rw" data-a="ext" data-i="${esc(f.web)}"><span>Web</span><span class="mu sm">${esc(f.web.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, ""))}</span></button>` : ""}<button class="rw" data-a="ext" data-i="${esc(mapa)}"><span>Mapa</span><span class="mu">›</span></button></div>
    ${f.osm ? `<p class="mu sm snote">Zdroj: <button class="lnk2" style="text-decoration:underline" data-a="ext" data-i="${esc(f.z[0])}">${OSM_Z.n}</button> (${OSM_Z.lic}) · stiahnuté ${FITKA_OSM_DATUM}. Toto fitko zatiaľ nie je pripojené k NEXUS.</p>` : `<p class="mu sm snote">Zdroj: ${[...f.z, MS_ZDROJ].map(u => `<button class="lnk2" style="text-decoration:underline" data-a="ext" data-i="${esc(u)}">${esc(u.includes("google.com/maps") ? "Google Mapy" : u == MS_ZDROJ ? "mapa MultiSport" : u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""))}</button>`).join(", ")} · overené ${FIT_OVERENE}.${DB.me.fitId == f.id && DB.fit.on ? "" : " Toto fitko zatiaľ nie je pripojené k NEXUS."}</p>`}` }
};
ACT.fitMS = () => { ST.fms = !ST.fms; render() };
root.addEventListener("input", e => { if (e.target.id == "fitq") { FITQ = e.target.value; setT("fitl", fitZoznam(), 1) } });
/* moje fitko: appka sa spýta servera, či je fitko v NEXUS. Ak áno, na Domove sa ukáže permanentka, obsadenosť
   a Služby fitka (tréneri, masáže, skupinové lekcie – čo fitko ponúka, s cenou, voľnými termínmi a rezerváciou).
   Ak nie, zostane karta „Nepripojené“ a služby sa neukážu (nič vymyslené). */
ACT.fitMoje = id => {
  DB.me.fitId = id; DB.fit.on = false; DB.sluz = null; render();
  const f = FITKA.find(x => x.id == id);
  toast(f ? "Moje fitko: " + f.n : "Fitko zrušené");
  portalSync().then(() => { if (DB.fit.on) szNacitaj(1); else if (f) toast(f.n + " zatiaľ nie je pripojené k NEXUS") });
};                     // filter „Len s MultiSport“
