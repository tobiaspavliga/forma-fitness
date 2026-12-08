/* ============================================================
   UKÁŽKA – M GYM Fitness Madaras (ukazka.html)
   Neoficiálna ukážka, ako by NEXUS vyzerala v konkrétnom fitku: rovnaká appka, ale
   • vlastné úložisko (NEXUS_KLUC) – nezmieša sa so skutočnými dátami appky
   • fitko, cenník, obsadenosť a Gym sociál beží priamo v prehliadači (bez servera):
     požiadavky na /api/app/* a /api/social vybaví táto „falošná“ sieť (fetch nižšie),
     sociál používa tú istú logiku ako server (src/social-jadro.js)
   • AI fotka jedla, recepty a výrobky idú na skutočný server NEXUS
   Ľudia, príspevky a čísla sú vymyslené (na prezentáciu). Profilovky aj fotky posilňovne =
   Wikimedia Commons (voľné licencie CC, autori v Nastaveniach → O ukážke / Účet M GYM) – nie fotky skutočných členov M GYM.
   Kde to beží:
   • ukazka.html – vždy (window.NEXUS_UKAZKA a vlastné úložisko nastaví stránka, scripts/ukazka-html.js)
   • bežná appka (index.html) – len pre ukážkový účet M GYM (src/mgym.js: DB.mgym) alebo adresa ?mgym bez prihlásenia
     → skutočné prihlásenie a databáza (src/cloud.js), ale fitko a Gym sociál M GYM sú len v tomto prehliadači
   Načíta sa hneď po config.js a social-jadro.js – pred všetkými ostatnými skriptami.
   ============================================================ */
const UK_ULOZ = (() => { try { return JSON.parse(localStorage.getItem(window.NEXUS_KLUC || "nexus.v2")) || {} } catch (e) { return {} } })(); // uložené údaje appky
const UK_ZAP = !!window.NEXUS_UKAZKA || !!UK_ULOZ.DB?.mgym || /[?&]mgym\b/.test(location.search) && !UK_ULOZ.ST?.prihl;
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
    ["d/d8/Interior_of_a_Gym.jpg", "IrishMalcolm", "CC BY-SA 4.0"],
    // ľudia pri tréningu (voľné fotobanky na Commons) – F[9] až F[13]
    ["1/1d/Woman_performing_strength_training_exercises_in_a_fitness_center.jpg", "Shixart1985", "CC BY 2.0"],
    ["6/6b/Young_man_using_a_leg_press_machine_at_the_gym.jpg", "Nenad Stojkovic", "CC BY 2.0"],
    ["7/73/Person_preparing_to_lift_a_barbell_at_a_gym_with_water_bottle_nearby_during_a_workout_session.jpg", "Shixart1985", "CC BY 2.0"],
    ["e/e3/Individuals_focus_on_their_workouts_in_a_busy_gym%2C_using_specialized_air_resistance_machines.jpg", "Shixart1985", "CC BY 2.0"],
    ["3/30/Design_and_equipment_in_modern_gym.jpg", "Shixart1985", "CC BY 2.0"]
  ].map(([f, a, l]) => UK_FOTO(f, a, l, 960)),
  // profilovky členov: fotky z fotobánk (CC BY 2.0), nie fotky skutočných členov M GYM – poradie = u1 až u8 v ukSocial
  ludia: [
    ["f/f9/Woman_doing_squat_workout_in_gym_with_barbell%2C_back_view.jpg", "Nenad Stojkovic"],
    ["5/51/Young_attractive_man_athlete_doing_exercise_with_the_barbell_in_the_gym.jpg", "Nenad Stojkovic"],
    ["e/ec/Woman_in_the_gym_with_a_bar_with_weights_on_her_back.jpg", "Shixart1985"],
    ["7/7c/Fit_young_man_doing_deadlift_exercise_in_gym.jpg", "Nenad Stojkovic"],
    ["0/0f/Woman_doing_dumbbell_curls_in_front_of_a_mirror.jpg", "Shixart1985"],
    ["0/01/Young_man_running_on_treadmill_during_sports_training_in_a_gym.jpg", "Nenad Stojkovic"],
    ["f/f2/Young_attractive_man_doing_leg_with_machine_in_gym._Back_view_closeup.jpg", "Nenad Stojkovic"],
    ["e/e0/Young_blonde_woman_running_on_a_treadmill_in_the_gym_closeup.jpg", "Shixart1985"]
  ].map(([f, a]) => UK_FOTO(f, a, "CC BY 2.0", 330))
};
// fotka z Wikimedia Commons: náhľad v danej šírke + autor, licencia a stránka súboru (uvedené v Nastaveniach)
function UK_FOTO(f, a, l, w) { const n = f.split("/")[2]; return { u: `https://upload.wikimedia.org/wikipedia/commons/thumb/${f}/${w}px-${n}`, a, l, s: "https://commons.wikimedia.org/wiki/File:" + decodeURIComponent(n) } }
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

/* ---------- profilovka fitka: vlastný jednoduchý nápis „M GYM“ (SVG), nie logo fitka ---------- */
UK.logo = "data:image/svg+xml;base64," + btoa(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#0b0b0c"/>
  <text x="50" y="58" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="44" fill="#0799a5">M</text>
  <text x="50" y="80" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="17" letter-spacing="3" fill="#fff">GYM</text></svg>`);
// zdroje fotiek (licencie CC vyžadujú uviesť autora) – Nastavenia → O ukážke aj → Účet M GYM
UK.zdroje = () => [["Fotky posilňovne", UK.foto], ["Profilovky členov", UK.ludia]].map(([t, L]) => `<div class="lab">${t}${L == UK.foto && UK.mgym.length ? "" : " (Wikimedia Commons)"}</div><div class="grp">${L.map(f => `<button class="rw" data-a="ext" data-i="${esc(f.s)}"><span class="row" style="justify-content:flex-start;gap:10px"><img src="${f.u}" alt="" loading="lazy" style="width:44px;height:44px;border-radius:8px;object-fit:cover"><span class="sm">${esc(f.a)}<div class="mu">${esc(f.l)}</div></span></span><span class="mu">›</span></button>`).join("")}</div>`).join("")
  + `<p class="mu sm">Ľudia na fotkách sú modelky a modely z voľných fotobánk – nie členovia ${esc(UK.fitko.n)}. Mená, príspevky a správy sú vymyslené.</p>`;
// oznam fitka: dnešné otváracie hodiny (z UK.fitko.hod) – banner navrchu Domova ukáže len dnešok (kratko = ""),
// celý týždeň je až po rozkliknutí (obrazovka Oznamy fitka). Do Gym sociálu sa nedáva.
UK.otvorenie = () => { const vikend = !(new Date().getDay() % 6);
  return { id: "o1", ikona: "⏰", nadpis: `Otvorenie gymu – dnes ${vikend ? "7:00 – 20:00" : "6:00 – 22:00"}`, dolezite: true, kratko: "",
    text: `${UK.fitko.n} je dnes otvorený ${vikend ? "od 7:00 do 20:00" : "od 6:00 do 22:00"}.

Po – Pi: 6:00 – 22:00
So – Ne a sviatky: 7:00 – 20:00

Tešíme sa na teba! 💪` } };

/* ---------- Gym sociál v prehliadači ---------- */
const UKS = window.NEXUS_UKAZKA ? "nexus.ukazka.social" : "nexus.mgym.social"; // ukážka a účet M GYM majú sociál zvlášť
let UKD = null;
try { UKD = JSON.parse(localStorage.getItem(UKS) || "null") } catch (e) {}
const ukUloz = () => { try { localStorage.setItem(UKS, JSON.stringify(UKD)) } catch (e) {} };
// staršia verzia ukážky mala vymyslený oznam o vianočných hodinách – z uloženého sociálu ho odstránime
if (UKD?.posts?.some(p => p.uid == "fitko" && /Vianočné otváracie hodiny/.test(p.txt))) { UKD.posts = UKD.posts.filter(p => !(p.uid == "fitko" && /Vianočné otváracie hodiny/.test(p.txt))); ukUloz() }
// oznam o otváracích hodinách už v Gym sociáli nie je (je len navrchu Domova) – zo staršieho uloženého sociálu ho odstránime
if (UKD?.posts?.some(p => p.uid == "fitko" && /Otvorenie gymu/.test(p.txt))) { UKD.posts = UKD.posts.filter(p => !(p.uid == "fitko" && /Otvorenie gymu/.test(p.txt))); ukUloz() }
// staršia ukážka mala kreslené profilovky – vymeníme ich za fotky (UK.ludia) a nápis M GYM pri fitku
if (UKD?.users) { let z = 0;
  for (const [id, x] of Object.entries(UKD.users)) { const i = /^u([1-8])$/.exec(id)?.[1], nova = i ? UK.ludia[i - 1].u : id == "fitko" ? UK.logo : "";
    if (nova && x.img != nova && (!x.img || /^data:image\/svg/.test(x.img))) { x.img = nova; z = 1 } }
  if (z) ukUloz() }
// prvé spustenie: vymyslení členovia M GYM, ich príspevky, komentáre a správy (me = id tohto telefónu)
function ukSocial(me) {
  const H = 36e5, now = Date.now(), F = UK.foto.map(f => f.u), jedlo = n => (typeof POBR == "object" && POBR[n]) || F[0];
  const L = [ // id, meno, prezývka, poznámka, sleduje ma, vo fitku, split, posledné tréningy (profilovka = UK.ludia v rovnakom poradí)
    ["u1", "Lucia Kováčová", "lucia.fit", "Nohy dnes 🦵", 1, 1, "Glute,Voľno,Upper,Voľno,Glute,Cardio,Voľno", [["Glute", "Hip thrust 100 kg × 8"], ["Upper", "Lat pulldown 45 kg"]]],
    ["u2", "Tomáš Hudák", "tomas_lifts", "Cut týždeň 3/8", 1, 1, "Push,Pull,Legs,Push,Pull,Legs,Voľno", [["Push", "Bench 110 kg × 5"], ["Legs", "Drep 140 kg × 6"]]],
    ["u3", "Simona Horváthová", "simi.moves", "", 1, 0, "Full,Voľno,Full,Voľno,Full,Voľno,Voľno", [["Full", "Mŕtvy ťah 90 kg"]]],
    ["u4", "Martin Petrík", "martin.petrik", "Nový PR v drepe 🎉", 1, 0, "Upper,Lower,Voľno,Upper,Lower,Voľno,Voľno", [["Lower", "Drep 160 kg × 3"]]],
    ["u5", "Natália Bérešová", "nati.gym", "", 1, 1, "Push,Pull,Legs,Voľno,Push,Pull,Voľno", [["Pull", "Zhyby 4×8"]]],
    ["u6", "Patrik Šimko", "patres", "", 0, 0, null, []],
    ["u7", "Erik Novotný", "erik.strong", "Powerlifting 🏋️", 0, 1, null, []],
    ["u8", "Kristína Jurčová", "kika.fit", "", 0, 0, null, []]
  ];
  const D = { users: {}, posts: [], dm: {} };
  D.users.fitko = { id: "fitko", n: UK.fitko.n, u: "mgym.madaras", fitko: true, fol: [], img: UK.logo };
  D.users[me] = { id: me, fol: L.map(x => x[0]), n: "", u: "", note: "" };
  for (const [i, [id, n, u, note, fme, gym, sp, tr]] of L.entries()) D.users[id] = { id, n, u, note, img: UK.ludia[i].u, fol: fme ? [me] : [], gymTs: gym ? now - 40 * 6e4 : 0,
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
  P("fitko", F[7], "Nové stroje Panatta a Prime postupne pribúdajú – príďte ich vyskúšať! 💪", "", 50, ["u2", "u4", "u7", "u8"]);
  P("u3", F[9], "Dnes technika 👌 pomaly a poriadne", "Full", 7, ["u1", "u5"]);
  P("u6", F[10], "Leg press, potom už len domov ležať 😅", "Legs", 16, ["u4", "u7"], [["u4", "Nohy sa neodpúšťajú 💪"]]);
  P("u8", F[12], "Poobede plno, ale atmoška top 🔥", "", 24, ["u1", "u2", "u5"]);
  if (!window.NEXUS_UKAZKA) { // účet M GYM: aj vlastné príspevky
    P(me, F[11], "Upper day hotový ✅ bench išiel dobre", "Upper", 4, ["u1", "u2", "u4", "u5"], [["u2", "Pekne! Koľko si dal? 💪"]]);
    P(me, F[13], "Ranný tréning v M GYM – skoro prázdno 😎", "Lower", 30, ["u3", "u7"]);
  }
  const k = (a, b) => [a, b].sort().join("|");
  D.dm[k(me, "u1")] = [{ f: "u1", t: "Ahoj! Ideš dnes večer na nohy? 🦵", ts: now - 2 * H }, { f: me, t: "Jasné, o 18:00 som tam", ts: now - 1.8 * H }, { f: "u1", t: "Super, vidíme sa pri drepoch 💪", ts: now - 1.7 * H }];
  D.dm[k(me, "u2")] = [{ f: "u2", t: "Pozri môj bench 😎", ts: now - H, p: "p0" }];
  return D;
}

/* ---------- služby a rezervácie v ukážke (src/sluzby-jadro.js – rovnaké pravidlá ako na serveri) ----------
   Skutočnú ponuku M GYM (trénerov, masáže, lekcie) nepoznáme – je to UKÁŽKA, ktorú si fitko upraví v portáli.
   Ľudia sú bez mien (žiadni vymyslení zamestnanci fitka). Obsadenosť robia vymyslení členovia u1 – u8. */
const UKSL = window.NEXUS_UKAZKA ? "nexus.ukazka.sluzby" : "nexus.mgym.sluzby";
const UK_ZAM = [{ id: "t1", meno: "Tréner M GYM" }, { id: "t2", meno: "Trénerka M GYM" }, { id: "m1", meno: "Masér (externý)" }];
let UKG = null;
function ukSluzby() {
  const dnes = SLJ.iso();
  if (!UKG) try { UKG = JSON.parse(localStorage.getItem(UKSL) || "null") } catch (e) {}
  if (UKG?.v === 1 && UKG.den === dnes) return UKG;
  const moje = (UKG?.rezervacie || []).filter(r => r.c === "ja" && r.stav !== "zrusena" && r.d >= dnes); // moje rezervácie prežijú nový deň
  const g = UKG = { v: 1, den: dnes, zam: UK_ZAM, nast: { storno: 2 }, rezervacie: [],
    // [názov, tréner, deň 0 = Po, čas, minút, kapacita, sála]
    lekcie: [["Kruhový tréning", "t1", 0, "18:00", 50, 14, "Funkčná zóna"], ["Mobilita a strečing", "t2", 1, "19:00", 45, 12, "Funkčná zóna"], ["Kruhový tréning", "t1", 2, "18:00", 50, 14, "Funkčná zóna"],
      ["Core a brucho", "t2", 3, "19:00", 40, 12, "Funkčná zóna"], ["Funkčný tréning", "t1", 5, "10:00", 60, 14, "Funkčná zóna"]]
      .map(([n, z, den, cas, min, kap, sala], i) => ({ id: "l" + i, n, z, den, cas, min, kap, sala })),
    sluzby: [{ id: "s1", typ: "trener", n: "Osobný tréning 60 min", popis: "Technika, plán a motivácia – ukážka, cenu nastaví fitko", min: 60, cena: 25, z: "t1", dni: [0, 1, 2, 3, 4], od: "07:00", do: "20:00", aktivna: true },
      { id: "s2", typ: "trener", n: "Osobný tréning 60 min", popis: "Chudnutie, formovanie postavy – ukážka", min: 60, cena: 25, z: "t2", dni: [1, 3, 5], od: "09:00", do: "18:00", aktivna: true },
      { id: "s3", typ: "trener", n: "Tréningový plán na mieru", popis: "Vstupné meranie a plán na 4 týždne – ukážka", min: 45, cena: 20, z: "t1", dni: [5], od: "09:00", do: "12:00", aktivna: true },
      { id: "s4", typ: "masaz", n: "Športová masáž 60 min", popis: "Regenerácia po tréningu – ukážka", min: 60, cena: 30, z: "m1", dni: [1, 3, 4], od: "14:00", do: "20:00", aktivna: true },
      { id: "s5", typ: "masaz", n: "Masáž šije a chrbta 30 min", popis: "Ukážka", min: 30, cena: 18, z: "m1", dni: [5], od: "10:00", do: "14:00", aktivna: true }] };
  // obsadenosť od vymyslených členov – náhoda podľa dňa, aby sa pri každom načítaní nemenila
  let s = +dnes.replace(/-/g, ""); const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const o = { menoZ: id => UK_ZAM.find(z => z.id === id)?.meno || "", novyId: () => Math.random().toString(36).slice(2, 9), platnaPerm: true };
  for (let i = 0; i < SLJ.DNI; i++) {
    const d = SLJ.plus(dnes, i), now = Date.now();
    for (const l of g.lekcie.filter(l => l.den === SLJ.wd(d))) for (let k = Math.round(l.kap * (.35 + rnd() * .55)); k > 0; k--) try { SLJ.rezervuj(g, { id: "u" + (1 + k % 8) + "-" + k, meno: "Člen", kod: "" }, { typ: "lekcia", id: l.id, d }, { ...o, now }) } catch (e) {}
    for (const sv of g.sluzby) for (const [c, vol] of SLJ.terminy(g, sv, d, now)) if (vol && rnd() < .3) try { SLJ.rezervuj(g, { id: "u" + Math.ceil(rnd() * 8), meno: "Člen", kod: "" }, { typ: "sluzba", id: sv.id, d, cas: c }, { ...o, now }) } catch (e) {}
  }
  g.rezervacie.push(...moje.filter(r => !g.rezervacie.some(x => x.ref === r.ref && x.d === r.d && x.cas === r.cas && r.typ === "sluzba"))); // termín nemôže mať 2 ľudia
  ukSlUloz(); return g;
}
const ukSlUloz = () => { try { localStorage.setItem(UKSL, JSON.stringify(UKG)) } catch (e) {} };

/* ---------- „sieť“ ukážky: odpovede na požiadavky appky (len keď je M GYM zapnutý – UK_ZAP) ---------- */
const ukFetch = window.fetch.bind(window);
const ukOdp = (d, s = 200) => Promise.resolve(new Response(JSON.stringify(d), { status: s, headers: { "Content-Type": "application/json" } }));
if (UK_ZAP) window.fetch = (u, o = {}) => {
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
    oznamy: [UK.otvorenie()], clen: null });
  if (p == "/api/app/nakup") return ukOdp({ ok: true, do: DB.me.until, kod: UK.fitko.kod }); // permanentku už zapísala appka (ACT.plan)
  if (p == "/api/app/kluc") return ukOdp({ kluc: Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2, "0")).join(""), kod: UK.fitko.kod });
  if (p == "/api/app/vstup") return ukOdp({ ok: true, meno: "", turniket: "Hlavný vchod", obsadenost: UK.teraz() + 1 });
  // služby a rezervácie (v ukážke som vždy člen „ja“; permanentka podľa appky)
  if (p == "/api/app/sluzby") { const g = ukSluzby(); return ukOdp({ ...SLJ.ponuka(g, "ja", id => UK_ZAM.find(z => z.id === id)?.meno || ""), clen: true, perm: left() > 0 }) }
  if (p == "/api/app/rezervacia") {
    try {
      const g = ukSluzby(), ja = { id: "ja", meno: DB.me.name, kod: DB.me.code };
      if (b.op == "zrus") { SLJ.zrus(g, ja, b.id); ukSlUloz(); return ukOdp({ ok: true }) }
      const r = SLJ.rezervuj(g, ja, b, { menoZ: id => UK_ZAM.find(z => z.id === id)?.meno || "", novyId: () => Math.random().toString(36).slice(2, 9), platnaPerm: left() > 0 });
      ukSlUloz(); return ukOdp({ ok: true, id: r.id, n: r.n, d: r.d, cas: r.cas, cena: r.cena });
    } catch (e) { return ukOdp({ error: e.message }, e.code || 400) }
  }
  return ukFetch(u, o); // AI fotka, recepty, výrobky → skutočný server NEXUS
};
