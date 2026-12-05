/* ============================================================
   UKÁŽKA – M GYM Fitness Madaras (ukazka.html)
   Neoficiálna ukážka, ako by FORMA vyzerala v konkrétnom fitku: rovnaká appka, ale
   • vlastné úložisko (FORMA_KLUC) – nezmieša sa so skutočnými dátami appky
   • fitko, cenník, obsadenosť a Gym sociál beží priamo v prehliadači (bez servera):
     požiadavky na /api/app/* a /api/social vybaví táto „falošná“ sieť (fetch nižšie),
     sociál používa tú istú logiku ako server (src/social-jadro.js)
   • AI fotka jedla, recepty a výrobky idú na skutočný server FORMA
   Ľudia, príspevky a čísla sú vymyslené (na prezentáciu). Profilovky = vlastné kreslené SVG,
   fotky posilňovne = Wikimedia Commons (voľné licencie, autori v Nastaveniach → O ukážke).
   Načíta sa hneď po config.js a social-jadro.js – pred všetkými ostatnými skriptami.
   ============================================================ */
window.FORMA_UKAZKA = true;
window.FORMA_KLUC = "forma.ukazka.v1";
const UK = {
  // údaje o fitku: verejné informácie (adresa, plocha, otváracie hodiny), ceny podľa zadania ukážky
  fitko: { n: "M GYM Fitness Madaras", kod: "MGYM-SNV", adresa: "Mlynská 39, OC Madaras, Spišská Nová Ves", kap: 180, m2: 2000,
    hod: "Po – Pi 6:00 – 22:00 · So – Ne a sviatky 7:00 – 20:00", stroje: "Panatta, Hammer Strength, Matrix, Hoist a ďalšie" },
  // skutočný cenník M GYM (mgym.sk, platný od 1. 8. 2026): [názov, €, dni platnosti]; zľavnené = študenti, ZŤP, nad 60 rokov
  // vstupové permanentky platia 182 dní (appka zatiaľ nepočíta vstupy, len dni platnosti)
  cennik: [["Jednorazový vstup", 5, 1], ["Jednorazový zľavnený", 3.5, 1], ["1-mesačná", 35, 30], ["1-mesačná zľavnená", 30, 30],
    ["10-vstupová", 42, 182], ["10-vstupová zľavnená", 30, 182], ["20-vstupová", 76, 182], ["Ročná", 330, 365]],
  // fotky posilňovne (Wikimedia Commons): [adresa, autor, licencia, stránka súboru]
  foto: [
    ["5/55/Gym_Fitness_Center_%2822370915258%29.jpg", "Carl Lender", "CC BY 2.0"],
    ["1/17/Dumbbells_on_rack_20180112.jpg", "Santeri Viinamäki", "CC BY-SA 4.0"],
    ["b/b1/Bench_Press.jpg", "Aditya Oberai", "CC BY-SA 4.0"],
    ["7/72/Multifunctional_cable_and_row_machines_in_a_gym.jpg", "San Francisco Foghorn", "CC BY 2.0"],
    ["9/9f/Power_Rack.JPG", "Wissembourg", "CC BY-SA 3.0"],
    ["3/3d/Pair_of_kettlebells_on_a_shelf%2C_Results_Gym.jpg", "Ser Amantio di Nicolao", "CC BY-SA 4.0"],
    ["8/84/Health_club_in_Gothenburg_Sweden_in_March_2025.jpg", "R. Henrik Nilsson", "CC BY 4.0"],
    ["2/2e/Interior_of_new_modern_gym_with_equipment.jpg", "Shixart1985", "CC BY 2.0"],
    ["d/d8/Interior_of_a_Gym.jpg", "IrishMalcolm", "CC BY-SA 4.0"]
  ].map(([f, a, l]) => { const n = f.split("/")[2]; return { u: `https://upload.wikimedia.org/wikipedia/commons/thumb/${f}/960px-${n}`, a, l, s: "https://commons.wikimedia.org/wiki/File:" + decodeURIComponent(n) } })
};
// skutočné fotky z M GYM: súbory v src/img/mgym/ (vlastné fotky alebo so súhlasom fitka) – [súbor, autor]
// idú v príspevkoch pred fotkami z Commons; prázdny zoznam = len Commons
UK.mgym = [];
UK.foto.unshift(...UK.mgym.map(([f, a]) => ({ u: "src/img/mgym/" + f, a: a || "M GYM Fitness Madaras", l: "so súhlasom fitka", s: "" })));

/* ---------- obsadenosť: typický deň veľkého fitka (ľudia o hh:30), aktuálne číslo s malým kolísaním ---------- */
UK.profil = [0, 0, 0, 0, 0, 0, 22, 38, 30, 24, 20, 22, 30, 28, 32, 52, 88, 112, 104, 80, 54, 30, 0, 0];
UK.vikend = [0, 0, 0, 0, 0, 0, 0, 18, 34, 46, 52, 48, 40, 34, 30, 34, 42, 46, 38, 26, 0, 0, 0, 0]; // cez víkend do 20:00
UK.teraz = () => {
  const d = new Date(), P = d.getDay() % 6 ? UK.profil : UK.vikend, h = d.getHours(), m = d.getMinutes() / 60;
  const a = P[h] || 0, b = P[h + 1] || 0, v = m < .5 ? (P[h - 1] || 0) + (a - (P[h - 1] || 0)) * (m + .5) : a + (b - a) * (m - .5);
  return a || b ? Math.max(0, Math.round(v + Math.sin(Date.now() / 9e5) * 4)) : 0; // plynulá zmena počas dňa, v noci zatvorené
};

/* ---------- kreslené profilovky (vlastné SVG – žiadne fotky skutočných ľudí) ---------- */
UK.avatar = (pozadie, plet, vlasy, uces, tricko) => {
  const H = { kratke: `<path d="M30 46c0-16 9-24 20-24s20 8 20 24c-4-8-10-11-20-11s-16 3-20 11z" fill="${vlasy}"/>`,
    dlhe: `<path d="M27 50c0-19 10-28 23-28s23 9 23 28v28H62V50c-4-8-8-11-12-11s-9 3-12 11v28H27z" fill="${vlasy}"/>`,
    cop: `<path d="M30 48c0-17 9-26 20-26s20 9 20 26c-4-9-10-12-20-12s-16 3-20 12z" fill="${vlasy}"/><circle cx="50" cy="20" r="8" fill="${vlasy}"/>`,
    plesina: `<path d="M31 44c2-13 10-19 19-19s17 6 19 19c-4-6-11-8-19-8s-15 2-19 8z" fill="${vlasy}" opacity=".35"/>`,
    kucery: `<g fill="${vlasy}"><circle cx="35" cy="38" r="8"/><circle cx="45" cy="30" r="9"/><circle cx="57" cy="30" r="9"/><circle cx="66" cy="39" r="8"/></g>` }[uces];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${pozadie}"/>
    <path d="M18 100c2-20 15-30 32-30s30 10 32 30z" fill="${tricko}"/><rect x="44" y="60" width="12" height="14" rx="5" fill="${plet}"/>
    ${uces === "dlhe" ? H : ""}<ellipse cx="50" cy="48" rx="19" ry="22" fill="${plet}"/>${uces === "dlhe" ? "" : H}
    <circle cx="43" cy="49" r="2.2" fill="#2b2118"/><circle cx="57" cy="49" r="2.2" fill="#2b2118"/>
    <path d="M44 59c4 3 8 3 12 0" stroke="#7a4a3a" stroke-width="2.2" fill="none" stroke-linecap="round"/></svg>`;
  return "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(svg)));
};

/* ---------- Gym sociál v prehliadači ---------- */
const UKS = "forma.ukazka.social";
let UKD = null;
try { UKD = JSON.parse(localStorage.getItem(UKS) || "null") } catch (e) {}
const ukUloz = () => { try { localStorage.setItem(UKS, JSON.stringify(UKD)) } catch (e) {} };
// prvé spustenie: vymyslení členovia M GYM, ich príspevky, komentáre a správy (me = id tohto telefónu)
function ukSocial(me) {
  const H = 36e5, now = Date.now(), F = UK.foto.map(f => f.u), jedlo = n => (typeof POBR == "object" && POBR[n]) || F[0];
  const L = [ // id, meno, prezývka, poznámka, avatar, sleduje ma, vo fitku, split, posledné tréningy
    ["u1", "Lucia Kováčová", "lucia.fit", "Nohy dnes 🦵", ["#ffd6e0", "#f1c7a6", "#5a3825", "dlhe", "#ff375f"], 1, 1, "Glute,Voľno,Upper,Voľno,Glute,Cardio,Voľno", [["Glute", "Hip thrust 100 kg × 8"], ["Upper", "Lat pulldown 45 kg"]]],
    ["u2", "Tomáš Hudák", "tomas_lifts", "Cut týždeň 3/8", ["#d6e8ff", "#e9b98f", "#2b2118", "kratke", "#0799a5"], 1, 1, "Push,Pull,Legs,Push,Pull,Legs,Voľno", [["Push", "Bench 110 kg × 5"], ["Legs", "Drep 140 kg × 6"]]],
    ["u3", "Simona Horváthová", "simi.moves", "", ["#e5ffd6", "#f3d2b6", "#c48a3a", "cop", "#30d158"], 1, 0, "Full,Voľno,Full,Voľno,Full,Voľno,Voľno", [["Full", "Mŕtvy ťah 90 kg"]]],
    ["u4", "Martin Petrík", "martin.petrik", "Nový PR v drepe 🎉", ["#fff1d6", "#d9a47c", "#3b2a1e", "plesina", "#ff9f0a"], 1, 0, "Upper,Lower,Voľno,Upper,Lower,Voľno,Voľno", [["Lower", "Drep 160 kg × 3"]]],
    ["u5", "Natália Bérešová", "nati.gym", "", ["#ecdcff", "#f0c9a8", "#1d1712", "dlhe", "#5e5ce6"], 1, 1, "Push,Pull,Legs,Voľno,Push,Pull,Voľno", [["Pull", "Zhyby 4×8"]]],
    ["u6", "Patrik Šimko", "patres", "", ["#d6fff6", "#e2b18a", "#6b4426", "kucery", "#64d2ff"], 0, 0, null, []],
    ["u7", "Erik Novotný", "erik.strong", "Powerlifting 🏋️", ["#ffe0d6", "#c98d68", "#2b2118", "kratke", "#ff375f"], 0, 1, null, []],
    ["u8", "Kristína Jurčová", "kika.fit", "", ["#fff6d6", "#f6d6bf", "#a0522d", "cop", "#30d158"], 0, 0, null, []]
  ];
  const D = { users: {}, posts: [], dm: {} };
  D.users.fitko = { id: "fitko", n: UK.fitko.n, u: "mgym.madaras", fitko: true, fol: [], img: UK.avatar("#0799a5", "#0799a5", "#fff", "plesina", "#044d55") };
  D.users[me] = { id: me, fol: L.map(x => x[0]), n: "", u: "", note: "" };
  for (const [id, n, u, note, a, fme, gym, sp, tr] of L) D.users[id] = { id, n, u, note, img: UK.avatar(...a), fol: fme ? [me] : [], gymTs: gym ? now - 40 * 6e4 : 0,
    split: sp && Object.fromEntries(["Po", "Ut", "St", "Št", "Pi", "So", "Ne"].map((d, i) => [d, sp.split(",")[i]])),
    tr: tr.map((t, i) => [new Date(now - (i + 1) * 2 * 864e5).toLocaleDateString("sk-SK"), t[0], t[1]]) };
  const P = (uid, img, txt, w, h, lk, cm = []) => D.posts.push({ id: "p" + D.posts.length, uid, img, txt, w, ts: now - h * H, likes: lk, sh: 0,
    cm: cm.map(([u, t], i) => ({ uid: u, t, ts: now - (h - .3 - i * .2) * H, likes: [] })) });
  P("u2", F[2], "Bench 110 × 5 🔥 konečne!", "Push", 1.2, ["u1", "u4", "u5", "u7"], [["u4", "Mašina 💪"], ["u1", "Gratulujem!"]]);
  P("u1", jedlo("Kuracie prsia pečené"), "Meal prep na celý týždeň 🍗🍚", "", 3, ["u3", "u5"], [["u5", "Recept? 😍"], ["u1", "Kura, ryža, brokolica – nič zložité 😄"]]);
  P("u5", F[3], "Pull day na nových kladkách 👌", "Pull", 5, ["u1", "u2"]);
  P("u4", F[4], "Drep 160 kg × 3 – nové PR!", "Lower", 9, ["u2", "u7", "u1", "u3", "u8"], [["u7", "Silné! Ďalej 180 🏋️"]]);
  P("u3", jedlo("Ovsené vločky"), "Raňajky šampiónov – ovsená kaša s proteínom", "", 14, ["u1"]);
  P("u7", F[1], "Ráno 6:00 a celé činky len pre mňa 😎", "Push", 20, ["u2", "u4"], [["u2", "Ranné vtáča 🐦"]]);
  P("u1", F[6], "Najlepšie fitko na Spiši ❤️", "Glute", 27, ["u2", "u3", "u4", "u5", "u8"]);
  P("u8", jedlo("Smoothie"), "Po tréningu smoothie 🍓", "", 33, ["u1", "u5"]);
  P("u2", F[0], "Kardio zóna – 30 min na páse po tréningu", "Legs", 45, ["u5"]);
  P("u5", F[5], "Kettlebell výzva: 100 swingov 💥", "Full", 60, ["u1", "u3", "u7"], [["u3", "Idem do toho zajtra!"]]);
  P("fitko", "", "🎄 Vianočné otváracie hodiny: 24. 12. 7:00 – 12:00, 25. 12. zatvorené, 26. 12. 9:00 – 18:00. Pekné sviatky prajú tréneri M GYM!", "", 6, ["u1", "u2", "u5"]);
  P("fitko", F[7], "Nové stroje Panatta a Prime postupne pribúdajú – príďte ich vyskúšať! 💪", "", 50, ["u2", "u4", "u7", "u8"]);
  const k = (a, b) => [a, b].sort().join("|");
  D.dm[k(me, "u1")] = [{ f: "u1", t: "Ahoj! Ideš dnes večer na nohy? 🦵", ts: now - 2 * H }, { f: me, t: "Jasné, o 18:00 som tam", ts: now - 1.8 * H }, { f: "u1", t: "Super, vidíme sa pri drepoch 💪", ts: now - 1.7 * H }];
  D.dm[k(me, "u2")] = [{ f: "u2", t: "Pozri môj bench 😎", ts: now - H, p: "p0" }];
  return D;
}

/* ---------- „sieť“ ukážky: odpovede na požiadavky appky ---------- */
const ukFetch = window.fetch.bind(window);
const ukOdp = (d, s = 200) => Promise.resolve(new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } }));
window.fetch = (u, o = {}) => {
  const p = String(typeof u == "string" ? u : u.url).replace(/^https?:\/\/[^/]+/, "").split("?")[0], b = (() => { try { return JSON.parse(o.body || "{}") } catch (e) { return {} } })();
  if (p == "/api/social") {
    try {
      if (!UKD) UKD = ukSocial(b.me);
      if (!UKD.users[b.me]) { const D = ukSocial(b.me); UKD = D } // nové id telefónu → nová ukážka
      const r = SOCJ.akcia(UKD, b); if (b.op != "stav" && b.op != "prezyvka") ukUloz(); return ukOdp(r);
    } catch (e) { return ukOdp({ error: e.message }, e.code || 500) }
  }
  if (p == "/api/app/fitko") return ukOdp({ cas: Date.now(), nazov: UK.fitko.n, kod: UK.fitko.kod, kapacita: UK.fitko.kap, obsadenost: UK.teraz(),
    hodiny: new Date().getDay() % 6 ? UK.profil : UK.vikend, cennik: UK.cennik.map(([n, cena, dni], i) => ({ id: "c" + i, n, cena, dni })), oznam: null,
    oznamy: [{ id: "o1", ikona: "🕒", nadpis: "Vianočné otváracie hodiny", text: "24. 12. 7:00 – 12:00 · 25. 12. zatvorené · 26. 12. 9:00 – 18:00", dolezite: true },
      { id: "o2", ikona: "🏷️", nadpis: "Zľavnená mesačná 30 €", text: "Pre študentov, ZŤP a ľudí nad 60 rokov – kúpiš ju priamo tu v appke.", dolezite: false }], clen: null });
  if (p == "/api/app/nakup") return ukOdp({ ok: true, do: DB.me.until, kod: UK.fitko.kod }); // permanentku už zapísala appka (ACT.plan)
  if (p == "/api/app/kluc") return ukOdp({ kluc: Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2, "0")).join(""), kod: UK.fitko.kod });
  if (p == "/api/app/vstup") return ukOdp({ ok: true, meno: "", turniket: "Hlavný vchod", obsadenost: UK.teraz() + 1 });
  return ukFetch(u, o); // AI fotka, recepty, výrobky → skutočný server FORMA
};
