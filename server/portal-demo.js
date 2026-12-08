/* ============================================================
   UKÁŽKOVÉ DÁTA PORTÁLU – realistické fitko na vyskúšanie a prezentáciu
   Počet členov sa odvodí od kapacity (kapacita 90 → ~750 členov v databáze),
   ~15 mesiacov histórie platieb, 5 mesiacov vstupov cez turniket, zamestnanci,
   výplaty, stroje so servisom, rozvrh, shop, záujemcovia a kampane.
   Náhoda je „deterministická“ (rovnaké semienko) → pri každom spustení rovnaké dáta.
   Členovia z appky (Marek Novák, Tomáš Kováč…) majú rovnaké kódy ako v src/data.js,
   takže nákup v appke sa pripíše správnemu človeku.
   ============================================================ */
module.exports.napln = function napln(g, H) {
  const { iso, plusDni, novyId, vypocitajMzdu, hodinyMesiac, r2, PLANY0 } = H;
  let seed = 20261201; // generátor náhody mulberry32
  const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const vyber = L => L[Math.floor(rnd() * L.length)], medzi = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const vaha = L => { let x = rnd() * L.reduce((a, b) => a + b[1], 0); for (const [v, w] of L) if ((x -= w) < 0) return v; return L[0][0] };
  const DNES = iso(), NOW = Date.now(), ROK = +DNES.slice(0, 4), OKNO = plusDni(DNES, -460); // platby za ~15 mesiacov
  const ts = (d, h, m) => new Date(`${d}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`).getTime(); // miestny čas
  const rozdiel = (a, b) => Math.round((new Date(b + "T12:00:00") - new Date(a + "T12:00:00")) / 864e5);
  const bezDia = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

  Object.assign(g, { demo: true, plany: PLANY0(), cenyHist: [], kody: [], clenovia: [], tx: [], vstupy: [], stroje: [], servis: [], zam: [], smeny: [], vyplaty: [], lekcie: [], sluzby: [], rezervacie: [], produkty: [], leady: [], kampane: [] });
  const P = Object.fromEntries(g.plany.map(p => [p.n, p]));
  // zmeny cien v minulosti (história cenníka)
  const ZMENY = [["Mesačná Basic", 27, 29, plusDni(DNES, -150)], ["Ročná", 329, 349, plusDni(DNES, -95)]];
  const cenaV = (p, d) => { const z = ZMENY.find(z => z[0] === p.n && d < z[3]); return z ? z[1] : p.cena };
  for (const [n, a, b, d] of ZMENY) g.cenyHist.push({ t: ts(d, 9, 12), plan: P[n].id, n, stara: a, nova: b, u: "Majiteľ" });

  /* ---------- členovia ---------- */
  const MM = ["Marek", "Tomáš", "Peter", "Martin", "Jakub", "Michal", "Lukáš", "Adam", "Dávid", "Filip", "Samuel", "Matej", "Patrik", "Róbert", "Juraj", "Ján", "Jozef", "Andrej", "Erik", "Daniel", "Richard", "Viktor", "Oliver", "Šimon", "Matúš", "Branislav", "Roman", "Igor", "Stanislav", "Dominik"];
  const ZM = ["Lucia", "Petra", "Zuzana", "Katarína", "Simona", "Martina", "Veronika", "Barbora", "Nikola", "Kristína", "Monika", "Lenka", "Ivana", "Eva", "Natália", "Michaela", "Jana", "Andrea", "Dominika", "Laura", "Tamara", "Sofia", "Ema", "Alexandra", "Diana", "Silvia", "Klaudia", "Paulína", "Viktória", "Soňa"];
  const PR = ["Novák", "Kováč", "Horváth", "Varga", "Tóth", "Nagy", "Baláž", "Molnár", "Lukáč", "Kollár", "Polák", "Hudák", "Gajdoš", "Šimko", "Mráz", "Rusnák", "Štefan", "Kučera", "Benko", "Hudec", "Sloboda", "Krajčír", "Bartoš", "Oravec", "Kováčik", "Michalík", "Urban", "Kráľ", "Jurík", "Blaho", "Pavlík", "Holub", "Cibuľa", "Mikuš", "Vlček", "Šebo", "Zeman", "Ďurica", "Valent", "Bednár"];
  const MENA = new Set(), INT = new Map(); // INT: člen → obdobia platnosti permanentky [od, do]
  const appPodiel = d => { const a = rozdiel(d, DNES); return a > 270 ? 0 : .22 + .36 * (1 - a / 270) }; // appka beží ~9 mesiacov, podiel rastie
  function novyClen(meno, poh, nar, od, extra = {}) {
    MENA.add(meno);
    const [k, pr] = meno.split(" "), kod = extra.kod || bezDia(`NXS-${medzi(10000, 99999)}-${k[0]}${pr[0]}`).toUpperCase();
    const c = { id: novyId(), meno, email: `${bezDia(k)}.${bezDia(pr)}${MENA.size % 7 ? "" : medzi(1, 99)}@example.com`, tel: `+421 9${medzi(0, 4)}${medzi(0, 9)} ${medzi(100, 999)} ${medzi(100, 999)}`,
      nar, poh, tagy: [], pozn: "", kod, od, zdroj: rnd() < appPodiel(od) ? "app" : rnd() < .12 ? "web" : "recepcia", do: null, planId: null, planN: "", vstupyZost: null, zmraz: null, ...extra };
    if (rnd() < .12) c.tagy.push(vyber(["PT klient", "firemný", "ráno", "VIP", "po zranení"]));
    if (ROK - nar <= 25 && rnd() < .5) c.tagy.push("študent");
    g.clenovia.push(c); return c;
  }
  // jeden nákup permanentky v minulosti (dátum d)
  function kupa(c, p, d) {
    const a = appPodiel(d), r = rnd(), kanal = r < a ? "app" : r < a + .1 ? "web" : "recepcia";
    const platba = kanal === "app" ? vyber(["karta", "applepay", "googlepay"]) : kanal === "web" ? "karta" : rnd() < .7 ? "karta" : "hotovost";
    if (d >= OKNO) g.tx.push({ id: novyId(), d, t: ts(d, medzi(7, 20), medzi(0, 59)), typ: "P", kat: "Permanentky", suma: cenaV(p, d), popis: p.n, clen: c.id, plan: p.id, kanal, platba });
    const end = plusDni(d, p.dni - 1); (INT.get(c.id) || INT.set(c.id, []).get(c.id)).push([d, end]);
    Object.assign(c, { planId: p.id, planN: p.n, do: end, vstupyZost: p.vstupy ? medzi(1, p.vstupy - 1) : null });
    return end;
  }
  // celý „život“ člena: kupuje, predlžuje, niekedy zmení permanentku, niekedy odíde
  function zivot(c, p, d) {
    for (;;) {
      const end = kupa(c, p, d); if (end >= DNES) return;
      const ostane = p.n === "Ročná" ? .72 : p.n === "10-vstupová" ? .8 : .95;
      if (rnd() > ostane) return; // odišiel – permanentka vyprší
      d = plusDni(end, 1 + (rnd() < .15 ? medzi(1, 20) : 0)); if (d > DNES) return;
      if (rnd() < .07) p = vyber([P["Mesačná Basic"], P["Mesačná Premium"], P["Ročná"], P["10-vstupová"]]);
    }
  }
  // členovia z mobilnej appky (src/data.js) – rovnaké kódy, posledná permanentka končí o `o` dní
  for (const [meno, kod, pn, o, poh, nar, f] of [["Marek Novák", "NXS-48213-MK", "Mesačná Premium", 2, "M", 2009, 4.6], ["Tomáš Kováč", "NXS-77120-TK", "Ročná", 107, "M", 1996, 4], ["Lucia Mráz", "NXS-30981-LM", "Mesačná Basic", -1, "Z", 1999, 3],
    ["Dávid Rusnák", "NXS-55102-DR", "Mesačná Basic", -41, "M", 2001, 2.5], ["Petra Hudecová", "NXS-90417-PH", "10-vstupová", 19, "Z", 1994, 1.5], ["Adam Štefan", "NXS-12874-AS", "Mesačná Premium", -62, "M", 1990, 2]]) {
    const p = P[pn], n = p.n === "Ročná" ? 2 : medzi(4, 9), koniec = plusDni(DNES, o), zac = plusDni(koniec, -(p.dni * n) + 1);
    const c = novyClen(meno, poh, nar, zac, { kod, zdroj: "app", f, pref: vyber([7, 16, 17, 18]) });
    for (let i = 0; i < n; i++) kupa(c, p, plusDni(zac, p.dni * i));
    if (p.vstupy) c.vstupyZost = 6;
  }
  const N = Math.min(2000, Math.max(120, Math.round(g.kapacita * 8.8)));
  while (g.clenovia.length < N) {
    const poh = rnd() < .58 ? "M" : "Z", meno = `${vyber(poh === "M" ? MM : ZM)} ${poh === "M" ? vyber(PR) : vyber(PR).replace(/[ao]$/, "") + "ová"}`;
    if (MENA.has(meno)) continue;
    const vek = Math.min(68, 16 + Math.round(Math.abs(rnd() + rnd() + rnd() - 1.5) * 18 + rnd() * 6)), od = plusDni(DNES, -Math.floor(Math.pow(rnd(), 1.15) * 700));
    const c = novyClen(meno, poh, ROK - vek, od, { f: rnd() < .09 ? .12 : 1.4 + rnd() * 3.4, pref: vaha([[7, 20], [12, 14], [16, 22], [17, 24], [18, 20]]) });
    zivot(c, vek <= 25 && rnd() < .5 ? P["Študentská mesačná"] : vaha([[P["Mesačná Basic"], 34], [P["Mesačná Premium"], 30], [P["10-vstupová"], 12], [P["Ročná"], 10]]), od);
  }

  /* ---------- vstupy cez turniket za posledných 150 dní (+ kto je vo fitku práve teraz) ---------- */
  const WDF = [1.2, 1.1, 1.1, 1.05, .85, .65, .5], OD150 = plusDni(DNES, -150);
  for (const c of g.clenovia) {
    for (const [a, b] of INT.get(c.id) || []) {
      for (let d = a < OD150 ? OD150 : a; d <= b && d <= DNES; d = plusDni(d, 1)) {
        const wd = (new Date(d + "T12:00:00").getDay() + 6) % 7, [o1, o2] = g.nast.otv[wd].map(x => +x.slice(0, 2));
        if (rnd() > c.f / 7 * WDF[wd]) continue;
        const h = Math.max(o1, Math.min(o2 - 2, c.pref + medzi(-1, 1) + (wd > 4 ? -6 : 0))), dur = medzi(50, 110), i = ts(d, h, medzi(0, 59));
        if (i > NOW) continue;
        if (c.vstupyZost != null && d === DNES && c.vstupyZost > 0) c.vstupyZost--;
        g.vstupy.push({ id: novyId(), c: c.id, i, o: i + dur * 6e4 > NOW ? null : i + dur * 6e4, k: dur });
      }
    }
    delete c.f; delete c.pref; // pomocné údaje generátora
  }
  g.vstupy.sort((a, b) => a.i - b.i);
  // pár zmrazených permanentiek (choroba, dovolenka) – dni zmrazenia sa pripočítajú ku koncu
  for (const c of g.clenovia.filter(c => !c.tagy.includes("appka") && c.do > plusDni(DNES, 10) && c.zdroj !== "app").slice(5, 8)) { c.zmraz = { od: plusDni(DNES, -3), do: plusDni(DNES, 11) }; c.do = plusDni(c.do, 15); c.pozn = "Zmrazené – " + vyber(["choroba", "dovolenka", "pracovná cesta"]) }

  /* ---------- zamestnanci, týždenný rozpis smien a výplaty ---------- */
  const Z = [["Martina Kollárová", "Manažérka", "TPP", "mes", 1650, 1300], ["Jakub Hudák", "Recepčný", "TPP", "mes", 1050, 800], ["Simona Baláková", "Recepčná", "TPP", "mes", 1050, 600],
    ["Peter Gajdoš", "Recepčný (víkendy)", "Dohoda", "hod", 6.5, 150], ["Michal Šimko", "Osobný tréner", "Živnosť", "mes", 900, 1000], ["Zuzana Lukáčová", "Trénerka lekcií", "Dohoda", "hod", 15, 500],
    ["Tomáš Benko", "Osobný tréner", "Živnosť", "mes", 750, 420], ["Mária Poláková", "Upratovanie", "Dohoda", "hod", 7, 900]]
    .map(([meno, poz, uvazok, typ, sadzba, dni], i) => { const z = { id: novyId(), meno, poz, uvazok, typ, sadzba, tel: `+421 90${i} ${medzi(100, 999)} ${medzi(100, 999)}`, email: bezDia(meno).replace(" ", ".") + "@example.com", od: plusDni(DNES, -dni), aktivny: true, farba: i }; g.zam.push(z); return z });
  const sm = (z, dni, od, dok) => dni.forEach(den => g.smeny.push({ id: novyId(), z: z.id, den, od, do: dok }));
  sm(Z[0], [0, 1, 2, 3, 4], "09:00", "17:00"); sm(Z[1], [0, 2, 4], "06:00", "14:00"); sm(Z[1], [1, 3], "14:00", "22:00"); sm(Z[2], [1, 3], "06:00", "14:00"); sm(Z[2], [0, 2, 4], "14:00", "22:00");
  sm(Z[3], [5, 6], "08:00", "14:00"); sm(Z[2], [5], "14:00", "20:00"); sm(Z[1], [6], "14:00", "20:00"); sm(Z[4], [0, 1, 2, 3, 4], "15:00", "20:00"); sm(Z[6], [1, 3, 5], "07:00", "12:00");
  sm(Z[5], [0, 2], "17:30", "19:30"); sm(Z[5], [4], "16:30", "18:30"); sm(Z[5], [5], "08:30", "10:30"); sm(Z[7], [0, 1, 2, 3, 4, 5], "05:00", "07:00");
  const mesiac = k => { const d = new Date(DNES.slice(0, 7) + "-15T12:00:00"); d.setMonth(d.getMonth() + k); return iso(d).slice(0, 7) };
  for (let k = -15; k <= -1; k++) {
    const m = mesiac(k), dv = mesiac(k + 1) + "-10"; // výplata 10. dňa nasledujúceho mesiaca
    for (const z of Z) {
      if (z.od > m + "-28") continue;
      const hod = hodinyMesiac(g, z.id, m), bonus = z.uvazok === "TPP" && m.endsWith("-12") ? 150 : 0, v = { id: novyId(), m, z: z.id, meno: z.meno, uvazok: z.uvazok, hod, bonus, ...vypocitajMzdu(z, hod, bonus, g.nast.sadzby), vypl: dv <= DNES };
      if (v.vypl) { v.dv = dv; g.tx.push({ id: novyId(), d: dv, t: ts(dv, 10, 0), typ: "V", kat: "Mzdy", suma: v.cena, popis: `Mzda ${m}: ${z.meno} (čistá ${v.cista} €)`, vyp: v.id }) }
      g.vyplaty.push(v);
    }
  }

  /* ---------- stroje a vybavenie (servisná história, odpisy) ---------- */
  const S = [["Bežecký pás", "Kardio", 6, "Technogym", 6900, 90], ["Eliptický trenažér", "Kardio", 3, "Life Fitness", 4200, 120], ["Rotoped", "Kardio", 4, "Matrix", 1900, 120], ["Veslovací trenažér", "Kardio", 3, "Concept2", 1050, 180],
    ["Schodový trenažér", "Kardio", 2, "StairMaster", 5800, 120], ["Air bike", "Kardio", 2, "Assault", 1100, 180], ["Bench press lavica", "Voľné váhy", 4, "Hammer Strength", 890, 365], ["Polohovateľná lavica", "Voľné váhy", 6, "Eleiko", 520, 365],
    ["Squat rack (klietka)", "Voľné váhy", 3, "Rogue", 1850, 365], ["Jednoručky 2,5–50 kg (sada)", "Voľné váhy", 1, "Eleiko", 7800, 365], ["Olympijská os 20 kg", "Voľné váhy", 10, "Eleiko", 340, 365], ["Leg press 45°", "Posilňovacie stroje", 2, "Hammer Strength", 5400, 180],
    ["Hack drep", "Posilňovacie stroje", 1, "Hammer Strength", 4900, 180], ["Predkopávanie / zakopávanie", "Posilňovacie stroje", 2, "Technogym", 3600, 180], ["Kladkový stroj (crossover)", "Posilňovacie stroje", 3, "Life Fitness", 4800, 120],
    ["Horná kladka", "Posilňovacie stroje", 2, "Technogym", 3200, 180], ["Veslovanie v sede", "Posilňovacie stroje", 2, "Technogym", 3100, 180], ["Chest press", "Posilňovacie stroje", 2, "Matrix", 3900, 180], ["Butterfly / reverse fly", "Posilňovacie stroje", 1, "Matrix", 3700, 180],
    ["Tlaky na ramená (stroj)", "Posilňovacie stroje", 1, "Matrix", 3600, 180], ["Smithov stroj", "Posilňovacie stroje", 1, "Life Fitness", 4100, 180], ["Abdukcia / addukcia", "Posilňovacie stroje", 1, "Technogym", 3300, 180], ["Lýtkový stroj", "Posilňovacie stroje", 1, "Hammer Strength", 2600, 365],
    ["Kettlebelly 4–32 kg (sada)", "Funkčný tréning", 1, "Rogue", 900, 365], ["TRX závesný systém", "Funkčný tréning", 6, "TRX", 180, 365], ["Plyometrické boxy", "Funkčný tréning", 4, "Rogue", 150, 730], ["Fínska sauna", "Ostatné", 1, "Harvia", 9500, 180]];
  S.forEach(([n, kat, ks, znacka, cena, interval], i) => {
    const kupaD = n === "Air bike" ? plusDni(DNES, -210) : n === "TRX závesný systém" ? plusDni(DNES, -120) : plusDni(DNES, -medzi(500, 1400));
    const x = { id: novyId(), n, kat, ks, znacka, kupa: kupaD, cena, interval, servis: plusDni(DNES, -medzi(5, interval - 3)), stav: "ok", pozn: "" };
    if (i === 2) { x.stav = "porucha"; x.pozn = "2 ks – nesvieti displej, nahlásené členmi cez appku" }
    if (i === 11) { x.stav = "servis"; x.pozn = "Výmena ložísk saní, technik príde vo štvrtok" }
    if (i === 0 || i === 14) x.servis = plusDni(DNES, -(interval + medzi(4, 20))); // po termíne servisu
    g.stroje.push(x);
    if (kupaD >= OKNO) g.tx.push({ id: novyId(), d: kupaD, t: ts(kupaD, 11, 0), typ: "V", kat: "Vybavenie", suma: r2(cena * ks), popis: `Nákup: ${n} × ${ks}`, rucne: true });
    for (let d = plusDni(x.servis, -interval); d > OKNO && d > kupaD; d = plusDni(d, -interval)) { // servisná história
      const sc = vyber([0, 45, 80, 120, 190, 260]); g.servis.push({ id: novyId(), s: x.id, d, popis: vyber(["Pravidelná prehliadka", "Mazanie a kalibrácia", "Výmena lanka", "Napnutie pásu", "Kontrola bŕzd a ložísk"]), cena: sc });
      if (sc) g.tx.push({ id: novyId(), d, t: ts(d, 13, 0), typ: "V", kat: "Servis strojov", suma: sc, popis: "Servis: " + n, rucne: true });
    }
    g.servis.push({ id: novyId(), s: x.id, d: x.servis, popis: "Pravidelná prehliadka", cena: 0 });
  });

  /* ---------- rozvrh skupinových lekcií ---------- */
  [["Ranný HIIT", 5, 0, "07:00", 45, 16, "Veľká sála"], ["Jóga", 5, 0, "18:00", 60, 20, "Malá sála"], ["Spinning", 4, 1, "07:00", 45, 14, "Spinning"], ["Kruhový tréning", 4, 1, "18:30", 50, 14, "Veľká sála"],
    ["Ranný HIIT", 5, 2, "07:00", 45, 16, "Veľká sála"], ["Pilates", 5, 2, "18:00", 55, 18, "Malá sála"], ["Spinning", 4, 3, "07:00", 45, 14, "Spinning"], ["Kruhový tréning", 4, 3, "18:30", 50, 14, "Veľká sála"],
    ["Mobilita a strečing", 6, 3, "19:30", 45, 18, "Malá sála"], ["Body pump", 5, 4, "17:00", 55, 20, "Veľká sála"], ["Jóga", 5, 5, "09:00", 60, 20, "Malá sála"], ["CrossTraining", 6, 5, "10:30", 60, 12, "Veľká sála"], ["Strečing", 6, 6, "10:00", 45, 18, "Malá sála"]]
    .forEach(([n, zi, den, cas, min, kap, sala]) => g.lekcie.push({ id: novyId(), n, z: Z[zi].id, den, cas, min, kap, prihl: Math.min(kap, Math.round(kap * (.45 + rnd() * .6))), sala }));

  /* ---------- bar a shop ---------- */
  [["Proteínová tyčinka", "Tyčinky", 2.5, 1.2, 64, 20], ["Proteínový nápoj 0,5 l", "Nápoje", 3.5, 1.6, 38, 15], ["Voda 0,5 l", "Nápoje", 1, .35, 120, 40], ["Iontový nápoj 0,5 l", "Nápoje", 1.8, .8, 8, 24],
    ["Energetický nápoj 0,25 l", "Nápoje", 2.2, .9, 45, 20], ["Proteínový šejk (bar)", "Bar", 3, .9, 200, 30], ["Espresso", "Bar", 1.5, .3, 300, 50], ["Kreatín 300 g", "Suplementy", 24.9, 13, 12, 5],
    ["Srvátkový proteín 1 kg", "Suplementy", 34.9, 19, 9, 5], ["Šejker", "Doplnky", 6.9, 2.2, 25, 8], ["Zámok na skrinku", "Doplnky", 5.9, 2, 3, 5], ["Požičanie uteráka", "Služby", 1.5, .2, 500, 0]]
    .forEach(([n, kat, cena, nakup, sklad, min]) => g.produkty.push({ id: novyId(), n, kat, cena, nakup, sklad, min }));

  /* ---------- denné a mesačné príjmy / výdavky ---------- */
  const hodTeraz = new Date().getHours(), shopM = {};
  for (let d = OKNO; d <= DNES; d = plusDni(d, 1)) {
    const wd = (new Date(d + "T12:00:00").getDay() + 6) % 7, dnes = d === DNES, cast = dnes ? Math.max(0, Math.min(1, (hodTeraz - 6) / 16)) : 1;
    const n = Math.round(medzi(1, 5) * (wd > 4 ? 1.6 : 1) * cast);
    if (n) g.tx.push({ id: novyId(), d, t: ts(d, dnes ? Math.max(6, hodTeraz - 1) : 21, 50), typ: "P", kat: "Permanentky", suma: n * P["Jednorazový vstup"].cena, popis: `Jednorazové vstupy (${n}×)`, plan: P["Jednorazový vstup"].id, kanal: "recepcia", platba: "hotovost" });
    const bar = r2(medzi(55, 150) * WDF[wd] * cast);
    if (bar > 0) { g.tx.push({ id: novyId(), d, t: ts(d, dnes ? Math.max(6, hodTeraz - 1) : 21, 55), typ: "P", kat: "Bar a shop", suma: bar, popis: "Tržba baru a shopu", kanal: "recepcia", platba: "karta" }); shopM[d.slice(0, 7)] = (shopM[d.slice(0, 7)] || 0) + bar }
  }
  const V = (d, kat, suma, popis, platba = "prevod") => { if (d >= OKNO && d <= DNES) g.tx.push({ id: novyId(), d, t: ts(d, 9, 30), typ: "V", kat, suma: r2(suma), popis, platba, rucne: true }) };
  const PRI = (d, kat, suma, popis) => { if (d >= OKNO && d <= DNES) g.tx.push({ id: novyId(), d, t: ts(d, 18, 0), typ: "P", kat, suma: r2(suma), popis, kanal: "recepcia", platba: "prevod", rucne: true }) };
  for (let k = -15; k <= 0; k++) {
    const m = mesiac(k), mi = +m.slice(5) - 1, zima = Math.cos(mi / 12 * 2 * Math.PI); // január = najvyššie energie
    V(m + "-01", "Nájom", 2900, "Nájom priestorov (1 200 m²)"); V(m + "-01", "Softvér", 49, "NEXUS platforma – mesačné predplatné"); V(m + "-01", "Iné", 35, "Hudobná licencia SOZA");
    V(m + "-03", "Poistenie", 140, "Poistenie zodpovednosti a majetku"); V(m + "-05", "Upratovanie", medzi(90, 160), "Čistiace a hygienické potreby");
    V(m + "-08", "Marketing", medzi(250, 650) + (m.endsWith("-11") ? 400 : 0), m.endsWith("-11") ? "Reklama Instagram/Facebook + Black Friday" : "Reklama Instagram/Facebook");
    V(m + "-12", "Účtovníctvo", 250, "Účtovná kancelária"); V(m + "-18", "Energie", 1080 + 380 * zima + medzi(-60, 60), "Elektrina, plyn, voda");
    V(m + "-20", "Iné", medzi(40, 220), vyber(["Drobné opravy", "Kancelárske potreby", "Bankové poplatky", "Odpad"]));
    const t = (shopM[m] || 2500) * .44; V(m + "-06", "Nákup tovaru", t * .55, "Naskladnenie baru a shopu"); V(m + "-21", "Nákup tovaru", t * .45, "Naskladnenie baru a shopu");
    if (k < 0) { PRI(m + "-02", "Prenájom", 300, "Prenájom malej sály – jóga štúdio"); PRI(m + "-28", "Osobné tréningy", medzi(18, 30) * 30, `Osobné tréningy – ${Z[4].meno}`); PRI(m + "-28", "Osobné tréningy", medzi(12, 22) * 30, `Osobné tréningy – ${Z[6].meno}`) }
  }
  g.tx.sort((a, b) => a.t - b.t);

  /* ---------- marketing: záujemcovia, kampane, zľavové kódy ---------- */
  [["Natália Vlčková", "natalia.v@example.com", "Instagram", "novy", 1], ["Richard Holub", "+421 905 221 874", "Odporúčanie", "kontakt", 3], ["Ema Mikušová", "ema.m@example.com", "Web", "skusobny", 5], ["Filip Zeman", "+421 911 450 120", "Google", "novy", 0],
    ["Klaudia Valentová", "klaudia.v@example.com", "Facebook", "kontakt", 6], ["Oliver Bednár", "+421 948 300 511", "Leták", "strateny", 21], ["Sofia Ďuricová", "sofia.d@example.com", "Instagram", "clen", 12], ["Viktor Jurík", "+421 902 777 141", "Web", "skusobny", 2],
    ["Diana Pavlíková", "diana.p@example.com", "Odporúčanie", "novy", 1], ["Roman Šebo", "+421 917 640 228", "Google", "kontakt", 9], ["Tamara Blahová", "tamara.b@example.com", "Instagram", "clen", 18], ["Igor Urban", "+421 903 125 690", "Facebook", "strateny", 30]]
    .forEach(([meno, kontakt, zdroj, stav, ago]) => g.leady.push({ id: novyId(), meno, kontakt, zdroj, stav, pozn: stav === "skusobny" ? "Skúšobný tréning dohodnutý" : "", d: plusDni(DNES, -ago) }));
  [["Black Friday: −20 % na ročnú permanentku", "Len do nedele! Ročná permanentka so zľavou 20 % s kódom BLACKFRIDAY. 💪", "vsetci", "push", 4, .62], ["Chýbaš nám!", "Nevideli sme ťa vyše mesiaca. Príď tento týždeň – proteínový šejk máš od nás zadarmo.", "neaktivni", "email", 19, .38],
    ["Nová lekcia: Mobilita a strečing", "Každý štvrtok 19:30 v malej sále. Prihlás sa v appke NEXUS.", "aktivni", "push", 34, .55]]
    .forEach(([n, text, ciel, kanal, ago, o]) => { const poc = ciel === "vsetci" ? g.clenovia.length : Math.round(g.clenovia.length * (ciel === "aktivni" ? .55 : .12)); g.kampane.push({ id: novyId(), n, text, ciel, kanal, d: plusDni(DNES, -ago), t: ts(plusDni(DNES, -ago), 10, 0), poc, otv: Math.round(poc * o) }) });
  g.kody.push({ id: novyId(), kod: "BLACKFRIDAY", zlava: 20, do: plusDni(DNES, 5), max: 150, plany: [], pouz: 37 }, { id: novyId(), kod: "STUDENT10", zlava: 10, do: "", max: 0, plany: [], pouz: 64 }, { id: novyId(), kod: "LETO2026", zlava: 15, do: plusDni(DNES, -70), max: 100, plany: [], pouz: 81 });

  /* ---------- rozpočet ---------- */
  g.rozpocet = { "Nájom": 2900, "Energie": 1300, "Mzdy": 8600, "Servis strojov": 350, "Nákup tovaru": 1300, "Marketing": 500, "Upratovanie": 150, "Poistenie": 140, "Účtovníctvo": 250, "Softvér": 60, "Vybavenie": 500, "Iné": 250 };
  g.nast.cielPrijem = Math.round(N * 27 / 100) * 100;
  sluzbyDemo(g, H); // služby na termín a rezervácie (funkcia nižšie)

  g.log.push({ t: NOW, u: "Systém", a: `Načítané ukážkové dáta (${g.clenovia.length} členov, ${g.tx.length} platieb, ${g.vstupy.length} vstupov)` });
};

/* ---------- služby na termín (osobný tréner, masáž) a rezervácie z appky: posledné 2 týždne + najbližší týždeň ----------
   Samostatne, aby ich dostalo aj staršie ukážkové fitko bez mazania ostatných dát (portal.js pri načítaní).
   Rezervácie robí to isté jadro ako appka (src/sluzby-jadro.js) – rovnaké pravidlá (kapacita, voľný tréner…). */
function sluzbyDemo(g, H) {
  const J = require("../src/sluzby-jadro.js"), { iso, plusDni, novyId } = H;
  let seed = 20261208; const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const vyber = L => L[Math.floor(rnd() * L.length)], medzi = (a, b) => a + Math.floor(rnd() * (b - a + 1)), DNES = iso(), NOW = Date.now();
  const T = g.zam.filter(z => /osobn/i.test(z.poz)), t1 = T[0]?.id || "", t2 = T[1]?.id || t1;
  g.sluzby = []; g.rezervacie = [];
  // [typ, názov, popis, minút, €, kto (id zamestnanca), dni (0 = Po), od, do]
  [["trener", "Osobný tréning 60 min", "Tréning na mieru – technika, plán a motivácia", 60, 30, t1, [0, 1, 2, 3, 4], "07:00", "20:00"],
    ["trener", "Osobný tréning 60 min", "Silový tréning, chudnutie, návrat po zranení", 60, 28, t2, [0, 2, 4, 5], "08:00", "18:00"],
    ["trener", "Konzultácia a tréningový plán", "Vstupné meranie, ciele a plán na 4 týždne", 45, 25, t1, [5], "09:00", "13:00"],
    ["masaz", "Športová masáž 60 min", "Regenerácia po tréningu (externý masér)", 60, 35, "", [1, 3], "14:00", "20:00"],
    ["masaz", "Relaxačná masáž 30 min", "Šija a chrbát (externý masér)", 30, 20, "", [5], "10:00", "16:00"]]
    .forEach(([typ, n, popis, min, cena, z, dni, od, dok]) => g.sluzby.push({ id: novyId(), typ, n, popis, min, cena, z, dni, od, do: dok, aktivna: true }));
  const menoZ = id => g.zam.find(z => z.id === id)?.meno || "", akt = g.clenovia.filter(c => c.do && c.do >= DNES), mes1 = DNES.slice(0, 8) + "01";
  if (!akt.length) return;
  for (let d = plusDni(DNES, -14); d <= plusDni(DNES, 6); d = plusDni(d, 1)) {
    const o = { menoZ, novyId, platnaPerm: true, now: J.kedy(d, "00:00") - 1 }, minule = d < DNES;
    for (const l of g.lekcie.filter(l => l.den === J.wd(d))) for (let i = Math.round(l.kap * (.45 + rnd() * .55)); i > 0; i--)
      try { J.rezervuj(g, vyber(akt), { typ: "lekcia", id: l.id, d }, o) } catch (e) {} // plná lekcia / člen už prihlásený → preskočiť
    for (const s of g.sluzby) for (const [c, vol] of J.terminy(g, s, d, o.now)) if (vol && rnd() < (minule ? .4 : .28))
      try { J.rezervuj(g, vyber(akt), { typ: "sluzba", id: s.id, d, cas: c }, { ...o, kto: rnd() < .7 ? "app" : "recepcia" }) } catch (e) {}
  }
  for (const r of g.rezervacie) {
    r.t = J.kedy(r.d, r.cas) - medzi(2, 120) * 36e5; // rezervované 2 h až 5 dní vopred
    if (r.d >= DNES) continue;
    r.prisiel = rnd() < .9; // minulé: väčšina prišla a služby zaplatila na recepcii
    if (r.cena && r.prisiel) { r.zapl = true; if (r.d >= mes1) g.tx.push({ id: novyId(), d: r.d, t: J.kedy(r.d, r.cas) + r.min * 6e4, typ: "P", kat: r.styp === "trener" ? "Osobné tréningy" : "Iné", suma: r.cena, popis: `${r.n} – ${r.meno}${r.tr ? " (" + r.tr + ")" : ""}`, clen: r.c, kanal: "recepcia", platba: rnd() < .6 ? "karta" : "hotovost" }) }
  }
  for (const r of g.rezervacie.filter(r => r.d >= DNES && rnd() < .06)) Object.assign(r, { stav: "zrusena", zrus: NOW - medzi(1, 40) * 36e5, zrusKto: "člen" }); // pár zrušených
}
module.exports.sluzbyDemo = sluzbyDemo;
