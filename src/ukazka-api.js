/* ============================================================
   UKÁŽKY FITIEK – M GYM Fitness Madaras, TATRA GYM Poprad, Century Gym Spišská Nová Ves
   Neoficiálne ukážky, ako by NEXUS vyzerala v konkrétnom fitku: rovnaká appka, ale
   • vlastné úložisko (NEXUS_KLUC) – nezmieša sa so skutočnými dátami appky
   • fitko, cenník, obsadenosť a Gym sociál beží priamo v prehliadači (bez servera):
     požiadavky na /api/app/* a /api/social vybaví táto „falošná“ sieť (fetch nižšie),
     sociál používa tú istú logiku ako server (src/social-jadro.js)
   • AI fotka jedla, recepty a výrobky idú na skutočný server NEXUS
   Ľudia, príspevky a čísla sú vymyslené (na prezentáciu). Profilovky aj fotky posilňovne =
   Wikimedia Commons (voľné licencie, autori v Nastaveniach → O ukážke / Účet fitka) – nie fotky skutočných členov ani fitiek.
   Ktoré fitko (UK_ID): window.NEXUS_FITKO (stránky ukazka*.html), uložený účet (DB.ufit, staršie DB.mgym)
   alebo adresa ?mgym / ?tatragym / ?century. Všetko o fitku je v UK_FITKA[id].
   Kde to beží:
   • ukazka.html (M GYM), ukazka-tatragym.html, ukazka-century.html – vždy (vyrába scripts/ukazka-html.js)
   • bežná appka (index.html) – len pre ukážkový účet fitka (src/mgym.js: DB.ufit) alebo adresa ?mgym / ?tatragym / ?century bez prihlásenia
     → skutočné prihlásenie a databáza (src/cloud.js), ale fitko a Gym sociál sú len v tomto prehliadači
   Načíta sa hneď po config.js a social-jadro.js – pred všetkými ostatnými skriptami.
   ============================================================ */
const UK_ULOZ = (() => { try { return JSON.parse(localStorage.getItem(window.NEXUS_KLUC || "nexus.v2")) || {} } catch (e) { return {} } })(); // uložené údaje appky
const UK_IDS = ["mgym", "tatragym", "century"];
const UK_ADR = UK_IDS.find(k => new RegExp(`[?&]${k}\\b`).test(location.search)); // ?mgym / ?tatragym / ?century v adrese
const UK_UCET = UK_ULOZ.DB?.ufit || (UK_ULOZ.DB?.mgym ? "mgym" : ""); // účet fitka uložený v telefóne
const UK_ID = window.NEXUS_FITKO || UK_UCET || UK_ADR || "mgym";
const UK_ZAP = !!window.NEXUS_UKAZKA || !!UK_UCET || !!UK_ADR && !UK_ULOZ.ST?.prihl;
// fotka z Wikimedia Commons: náhľad v danej šírke + autor, licencia a stránka súboru (uvedené v Nastaveniach)
function UK_FOTO(f, a, l, w) { const n = f.split("/")[2]; return { u: `https://upload.wikimedia.org/wikipedia/commons/thumb/${f}/${w}px-${n}`, a, l, s: "https://commons.wikimedia.org/wiki/File:" + decodeURIComponent(n) } }
const UK_CB = "CC BY 2.0", UK_NS = "Nenad Stojkovic", UK_SX = "Shixart1985";

/* ---------- fitká ----------
   fitko: verejné údaje · hod: otváracie hodiny (pp = Po–Pi, vk = So–Ne) · cennik: [názov, €, dni platnosti] · plany: názvy pre staršie uložené permanentky
   foto: 9 fotiek posilňovne + 5 ľudí pri tréningu (F[9]–F[13]) · ludia: profilovky členov u1–u8 · clenovia: [meno, prezývka, poznámka]
   logo: vlastný nápis (nie logo fitka) · ucet: ukážkový účet v bežnej appke (src/mgym.js) · sluzby: ukážka služieb (fitko si ich nastaví v portáli) */
const UK_FITKA = {
  mgym: {
    fitko: { n: "M GYM Fitness Madaras", kod: "MGYM-SNV", adresa: "Mlynská 39, OC Madaras, Spišská Nová Ves", kap: 180, m2: 2000,
      hod: "Po – Pi 6:00 – 22:00 · So – Ne a sviatky 7:00 – 20:00", stroje: "Panatta, Hammer Strength, Matrix, Hoist a ďalšie" },
    kratko: "M GYM", web: "mgym.sk", handle: "mgym.madaras",
    hodiny: { pp: "6:00 – 22:00", vk: "7:00 – 20:00", riadky: "Po – Pi: 6:00 – 22:00\nSo – Ne a sviatky: 7:00 – 20:00" },
    // skutočný cenník M GYM (mgym.sk, platný od 1. 8. 2026); zľavnené = študenti, ZŤP, nad 60 rokov; vstupové platia 182 dní (appka vstupy nepočíta)
    cennik: [["Jednorazový vstup", 5, 1], ["Jednorazový zľavnený", 3.5, 1], ["1-mesačná", 35, 30], ["1-mesačná zľavnená", 30, 30],
      ["10-vstupová", 42, 182], ["10-vstupová zľavnená", 30, 182], ["20-vstupová", 76, 182], ["Ročná", 330, 365]],
    cennikPozn: "Cenník a otváracie hodiny podľa mgym.sk (platné od 1. 8. 2026). Zľavnené: študenti, ZŤP a ľudia nad 60 rokov.",
    plany: { m: "1-mesačná", mz: "1-mesačná zľavnená", r: "Ročná", d10: "10-vstupová", d10z: "10-vstupová zľavnená", j: "Jednorazový vstup" },
    foto: [
      ["5/55/Gym_Fitness_Center_%2822370915258%29.jpg", "Carl Lender", UK_CB],
      ["1/17/Dumbbells_on_rack_20180112.jpg", "Santeri Viinamäki", "CC BY-SA 4.0"],
      ["b/b1/Bench_Press.jpg", "Aditya Oberai", "CC BY-SA 4.0"],
      ["7/72/Multifunctional_cable_and_row_machines_in_a_gym.jpg", "San Francisco Foghorn", UK_CB],
      ["9/9f/Power_Rack.JPG", "Wissembourg", "CC BY-SA 3.0"],
      ["3/3d/Pair_of_kettlebells_on_a_shelf%2C_Results_Gym.jpg", "Ser Amantio di Nicolao", "CC BY-SA 4.0"],
      ["8/84/Health_club_in_Gothenburg_Sweden_in_March_2025.jpg", "R. Henrik Nilsson", "CC BY 4.0"],
      ["2/2e/Interior_of_new_modern_gym_with_equipment.jpg", UK_SX, UK_CB],
      ["d/d8/Interior_of_a_Gym.jpg", "IrishMalcolm", "CC BY-SA 4.0"],
      ["1/1d/Woman_performing_strength_training_exercises_in_a_fitness_center.jpg", UK_SX, UK_CB],
      ["6/6b/Young_man_using_a_leg_press_machine_at_the_gym.jpg", UK_NS, UK_CB],
      ["7/73/Person_preparing_to_lift_a_barbell_at_a_gym_with_water_bottle_nearby_during_a_workout_session.jpg", UK_SX, UK_CB],
      ["e/e3/Individuals_focus_on_their_workouts_in_a_busy_gym%2C_using_specialized_air_resistance_machines.jpg", UK_SX, UK_CB],
      ["3/30/Design_and_equipment_in_modern_gym.jpg", UK_SX, UK_CB]],
    ludia: [["f/f9/Woman_doing_squat_workout_in_gym_with_barbell%2C_back_view.jpg", UK_NS], ["5/51/Young_attractive_man_athlete_doing_exercise_with_the_barbell_in_the_gym.jpg", UK_NS],
      ["e/ec/Woman_in_the_gym_with_a_bar_with_weights_on_her_back.jpg", UK_SX], ["7/7c/Fit_young_man_doing_deadlift_exercise_in_gym.jpg", UK_NS],
      ["0/0f/Woman_doing_dumbbell_curls_in_front_of_a_mirror.jpg", UK_SX], ["0/01/Young_man_running_on_treadmill_during_sports_training_in_a_gym.jpg", UK_NS],
      ["f/f2/Young_attractive_man_doing_leg_with_machine_in_gym._Back_view_closeup.jpg", UK_NS], ["e/e0/Young_blonde_woman_running_on_a_treadmill_in_the_gym_closeup.jpg", UK_SX]],
    clenovia: [["Lucia Kováčová", "lucia.fit", "Nohy dnes 🦵"], ["Tomáš Hudák", "tomas_lifts", "Cut týždeň 3/8"], ["Simona Horváthová", "simi.moves", ""], ["Martin Petrík", "martin.petrik", "Nový PR v drepe 🎉"],
      ["Natália Bérešová", "nati.gym", ""], ["Patrik Šimko", "patres", ""], ["Erik Novotný", "erik.strong", "Powerlifting 🏋️"], ["Kristína Jurčová", "kika.fit", ""]],
    texty: { rano: "Ráno 6:00 a celé činky len pre mňa 😎", najlepsie: "Najlepšie fitko na Spiši ❤️", fitko: "Nové stroje Panatta a Prime postupne pribúdajú – príďte ich vyskúšať! 💪", ja: "Ranný tréning v M GYM – skoro prázdno 😎" },
    logo: { a: "M", b: "GYM", f: "#0799a5", fa: 44 },
    ucet: { n: "MGYM", u: "mgym", kod: "NXS-24680-MG" },
    // typický deň veľkého fitka (ľudia o hh:30)
    profil: [0, 0, 0, 0, 0, 0, 22, 38, 30, 24, 20, 22, 30, 28, 32, 52, 88, 112, 104, 80, 54, 30, 0, 0],
    vikend: [0, 0, 0, 0, 0, 0, 0, 18, 34, 46, 52, 48, 40, 34, 30, 34, 42, 46, 38, 26, 0, 0, 0, 0],
    sluzby: {
      zam: [{ id: "t1", meno: "Tréner M GYM" }, { id: "t2", meno: "Trénerka M GYM" }, { id: "m1", meno: "Masér (externý)" }],
      lekcie: [["Kruhový tréning", "t1", 0, "18:00", 50, 14, "Funkčná zóna"], ["Mobilita a strečing", "t2", 1, "19:00", 45, 12, "Funkčná zóna"], ["Kruhový tréning", "t1", 2, "18:00", 50, 14, "Funkčná zóna"],
        ["Core a brucho", "t2", 3, "19:00", 40, 12, "Funkčná zóna"], ["Funkčný tréning", "t1", 5, "10:00", 60, 14, "Funkčná zóna"]],
      sluzby: [{ id: "s1", typ: "trener", n: "Osobný tréning 60 min", popis: "Technika, plán a motivácia – ukážka, cenu nastaví fitko", min: 60, cena: 25, z: "t1", dni: [0, 1, 2, 3, 4], od: "07:00", do: "20:00" },
        { id: "s2", typ: "trener", n: "Osobný tréning 60 min", popis: "Chudnutie, formovanie postavy – ukážka", min: 60, cena: 25, z: "t2", dni: [1, 3, 5], od: "09:00", do: "18:00" },
        { id: "s3", typ: "trener", n: "Tréningový plán na mieru", popis: "Vstupné meranie a plán na 4 týždne – ukážka", min: 45, cena: 20, z: "t1", dni: [5], od: "09:00", do: "12:00" },
        { id: "s4", typ: "masaz", n: "Športová masáž 60 min", popis: "Regenerácia po tréningu – ukážka", min: 60, cena: 30, z: "m1", dni: [1, 3, 4], od: "14:00", do: "20:00" },
        { id: "s5", typ: "masaz", n: "Masáž šije a chrbta 30 min", popis: "Ukážka", min: 30, cena: 18, z: "m1", dni: [5], od: "10:00", do: "14:00" }] }
  },
  tatragym: {
    // tatra-gym.sk (overené 8. 12. 2026): OC Virma, otvorené každý deň 5:00 – 22:00, viac než 600 m², 50+ strojov
    fitko: { n: "TATRA GYM", kod: "TATRA-PP", adresa: "OC Virma, Suchoňova 4, Poprad", kap: 90, m2: 600,
      hod: "Po – Ne 5:00 – 22:00", stroje: "Hammer Strength, Life Fitness, Booty Builder, Panatta" },
    kratko: "TATRA GYM", web: "tatra-gym.sk", handle: "tatragym.poprad",
    hodiny: { pp: "5:00 – 22:00", vk: "5:00 – 22:00", riadky: "Po – Ne: 5:00 – 22:00" },
    // cenník zo stránky tatra-gym.sk/cennik (bez dátumu); ALL time 5:00 – 22:00, HALF / OFF time 9:00 – 13:00; vstupové platia 12 mesiacov
    cennik: [["Jednorazový vstup", 6, 1], ["Mesačná ALL time", 45, 30], ["Mesačná HALF time (9:00 – 13:00)", 40, 30], ["10-vstupová", 55, 365],
      ["20-vstupová", 75, 365], ["Ročná ALL time", 450, 365], ["Ročná OFF time (9:00 – 13:00)", 400, 365]],
    cennikPozn: "Cenník podľa stránky Cenník na tatra-gym.sk (overené 8. 12. 2026). Úvodná stránka fitka uvádza nižšie ceny (mesačná 40 €, jednorazový 5 €) – platný cenník potvrdí fitko. Vstupové permanentky platia 12 mesiacov.",
    plany: { m: "Mesačná ALL time", mz: "Mesačná HALF time (9:00 – 13:00)", r: "Ročná ALL time", d10: "10-vstupová", d10z: "10-vstupová", j: "Jednorazový vstup" },
    foto: [
      ["f/fa/Health_Club_Main_Workout_Area.JPG", "www.localfitness.com.au", "CC BY-SA 3.0"],
      ["0/02/GymNation_gym_interior_2024.jpg", "GymNation", "CC BY-SA 4.0"],
      ["9/99/Pent-Inteam.jpg", "Leonard8888", "CC BY-SA 4.0"],
      ["f/f5/Las_Vegas%2C_Nevada_-_Silver_Sevens_health_club_gym_Inflight_fitness_selectorized_gym_2.jpg", "Alexis Jazz", "CC BY 4.0"],
      ["c/cd/Las_Vegas%2C_Nevada_-_Silver_Sevens_health_club_gym_threadmills.jpg", "Alexis Jazz", "CC BY 4.0"],
      ["7/74/Commando_After_Hours_Fitness_140408-F-RS318-116.jpg", "Staff Sgt. John Bainter (U.S. Air Force)", "Public domain"],
      ["1/17/Marines%27_voices_echo%2C_prompt_new_gym_hours_150927-M-AI083-061.jpg", "Jason Jimenez (U.S. Marine Corps)", "Public domain"],
      ["d/d0/Marines%27_voices_echo%2C_prompt_new_gym_hours_150927-M-AI083-067.jpg", "Jason Jimenez (U.S. Marine Corps)", "Public domain"],
      ["d/db/USMC-100602-M-1394J-002.jpg", "U.S. Marine Corps", "Public domain"],
      ["e/e3/Strong_woman_lifting_weights_in_a_gym_focused_on_fitness_and_strength_training.jpg", UK_SX, UK_CB],
      ["0/0e/Woman_standing_and_concentrating_in_gym_in_the_middle_of_the_workout.jpg", UK_NS, UK_CB],
      ["e/ee/Fitness_enthusiast_performing_a_lunge_exercise_with_a_weight_plate_in_a_gym_environment.jpg", UK_SX, UK_CB],
      ["5/5e/Young_blonde_woman_working_out_in_the_gym_while_holding_kettlebell.jpg", UK_NS, UK_CB],
      ["a/ae/Woman_in_a_gym_doing_exercises.jpg", UK_SX, UK_CB]],
    ludia: [["a/a6/Blonde_woman_working_out_in_the_gym.jpg", UK_NS], ["1/14/Attractive_man_lifting_dumbbell_weight_for_exercise_in_fitness_gym.jpg", UK_NS],
      ["1/12/Woman_in_a_gym_sitting_on_the_floor_and_doing_dumbbell_curls.jpg", UK_SX], ["a/a5/Fit_young_man_caucasian_running_on_machine_treadmill_workout_in_gym.jpg", UK_NS],
      ["0/09/Woman_in_a_gym_doing_bodyweight_rows.jpg", UK_SX], ["5/56/Young_man_doing_leg_with_machine_in_gym.jpg", UK_NS],
      ["5/51/Young_attractive_man_practicing_on_exercise_bike_during_cross_training_in_a_gym.jpg", UK_NS], ["2/20/Young_woman_using_a_smartphone_in_the_gym.jpg", UK_SX]],
    clenovia: [["Veronika Gallová", "veve.fit", "Glute day 🍑"], ["Jakub Kollár", "kubo_lifts", "Cut týždeň 2/10"], ["Petra Šoltésová", "peti.moves", ""], ["Michal Dudáš", "michal.dudas", "Nové PR na benchi 🎉"],
      ["Barbora Halková", "barbi.gym", ""], ["Adam Kubík", "adamko.pp", ""], ["Dávid Kriššák", "david.strong", "Box + silovka 🥊"], ["Ema Lorincová", "ema.fit", ""]],
    texty: { rano: "Ráno o 5:00 a celé fitko len pre mňa 😎", najlepsie: "Najlepšie fitko pod Tatrami ❤️🏔️", fitko: "Hammer Strength, Life Fitness, Panatta – viac než 50 strojov na 600 m² v OC Virma. Otvorené každý deň 5:00 – 22:00 💪", ja: "Ranný tréning v TATRA GYM – skoro prázdno 😎" },
    logo: { a: "TATRA", b: "GYM", f: "#38bdf8", fa: 30 },
    ucet: { n: "TATRAGYM", u: "tatragym", kod: "NXS-35791-TG" },
    profil: [0, 0, 0, 0, 0, 8, 20, 26, 20, 16, 14, 16, 22, 20, 24, 38, 64, 80, 74, 56, 38, 22, 0, 0],
    vikend: [0, 0, 0, 0, 0, 4, 8, 14, 20, 24, 26, 24, 20, 18, 18, 22, 26, 28, 24, 18, 12, 6, 0, 0],
    // tatra-gym.sk: silové a individuálne tréningy, kardio, box, jedálničky na mieru (masáže neuvádza)
    sluzby: {
      zam: [{ id: "t1", meno: "Tréner TATRA GYM" }, { id: "t2", meno: "Trénerka TATRA GYM" }, { id: "t3", meno: "Tréner boxu" }],
      lekcie: [["Box – skupinový tréning", "t3", 0, "18:30", 60, 12, "Box zóna"], ["Kruhový tréning", "t2", 1, "18:00", 50, 14, "Funkčná zóna"], ["Box – skupinový tréning", "t3", 2, "18:30", 60, 12, "Box zóna"],
        ["Kruhový tréning", "t2", 3, "18:00", 50, 14, "Funkčná zóna"], ["Box pre začiatočníkov", "t3", 5, "10:00", 60, 12, "Box zóna"]],
      sluzby: [{ id: "s1", typ: "trener", n: "Individuálny tréning 60 min", popis: "Silový tréning, technika a plán – ukážka, cenu nastaví fitko", min: 60, cena: 25, z: "t1", dni: [0, 1, 2, 3, 4, 5], od: "06:00", do: "20:00" },
        { id: "s2", typ: "trener", n: "Individuálny tréning 60 min", popis: "Chudnutie a formovanie postavy – ukážka", min: 60, cena: 25, z: "t2", dni: [0, 2, 4], od: "08:00", do: "17:00" },
        { id: "s3", typ: "trener", n: "Box – osobný tréning 45 min", popis: "Technika, lapy a kondícia – ukážka", min: 45, cena: 20, z: "t3", dni: [1, 3], od: "15:00", do: "18:00" },
        { id: "s4", typ: "ine", n: "Jedálniček na mieru", popis: "Konzultácia a jedálniček podľa cieľa – ukážka", min: 45, cena: 30, z: "t2", dni: [1, 3], od: "09:00", do: "12:00" }] }
  },
  century: {
    // Google Mapy (overené 5. 12. 2026): Drevárska 2, každý deň 6:00 – 21:00; nové fitko v Century Aréne, cenník na webe nie je
    fitko: { n: "Century Gym", kod: "CENTURY-SNV", adresa: "Century Aréna, Drevárska 2, Spišská Nová Ves", kap: 100, m2: 0,
      hod: "Po – Ne 6:00 – 21:00", stroje: "", zony: "fitness, HYROX, CrossFit, Fight Zone, Recovery Room" },
    kratko: "CENTURY GYM", web: "Google Mapy a instagram Century Arény", handle: "century.gym",
    hodiny: { pp: "6:00 – 21:00", vk: "6:00 – 21:00", riadky: "Po – Ne: 6:00 – 21:00" },
    // cenník Century Arény (od majiteľa appky, 8. 12. 2026): PRIME = fitness + HYROX, CrossFit, Fight Zone; HYBRID = bez fitness; VITALITY = aj Recovery Room
    cennik: [["Vstup PRIME", 8, 1], ["Vstup PRIME – študent, dôchodca, ZŤP", 5, 1], ["Vstup HYBRID", 5, 1],
      ["Mesačná PRIME", 49, 30], ["Mesačná PRIME – študent, dôchodca, ZŤP", 42, 30], ["Mesačná HYBRID", 35, 30], ["Mesačná VITALITY", 59, 30],
      ["3-mesačná PRIME", 130, 90], ["Ročná PRIME", 450, 365], ["PRIME, 10 vstupov", 59, 60]],
    cennikPozn: "Cenník Century Arény. PRIME = fitness, HYROX, CrossFit a Fight Zone · HYBRID = HYROX, CrossFit a Fight Zone · VITALITY = PRIME a Recovery Room. Zľava pre študentov, dôchodcov a ZŤP. 10 vstupov platí 60 dní. Hodiny podľa Google Máp.",
    plany: { m: "Mesačná PRIME", mz: "Mesačná PRIME – študent, dôchodca, ZŤP", r: "Ročná PRIME", d10: "PRIME, 10 vstupov", d10z: "PRIME, 10 vstupov", j: "Vstup PRIME" },
    foto: [
      ["7/7d/Fitness_Center_Equipment.jpg", "Teddyhtsai", "CC0"],
      ["2/25/Las_Vegas%2C_Nevada_-_Silver_Sevens_health_club_gym_Inflight_fitness_selectorized_gym_1.jpg", "Alexis Jazz", "CC BY 4.0"],
      ["a/ab/Chest_Fly_Machine_1.jpg", "SAgbley", "CC BY-SA 4.0"],
      ["f/f0/Salle_de_musculation_de_l%27%C3%89cole_polytechnique.jpg", "Jérémy Barande", "CC BY-SA 3.0"],
      ["2/2c/Posilnovna.jpg", "Abrnky", "CC BY-SA 4.0"],
      ["0/01/Devil_Dog_gym_begins_new_year_with_new_gear_120105-M-FL266-150.jpg", "Glen Santy (U.S. Marine Corps)", "Public domain"],
      ["f/fd/USMC-120106-M-FL266-007.jpg", "U.S. Marine Corps", "Public domain"],
      ["a/ae/World_Gym_workout_%28Unsplash%29.jpg", "Scott Webb", "CC0"],
      ["7/71/Weight_benche_15761311874.jpg", "Lusokapevy", "CC BY-SA 4.0"],
      ["9/9c/Attractive_sporty_woman_doing_overhead_press_in_gym_with_barbell.jpg", UK_NS, UK_CB],
      ["f/fb/Strong_woman_using_cable_machine_for_upper_body_workout_in_gym.jpg", UK_SX, UK_CB],
      ["e/e0/Strong_woman_performs_shoulder_press_exercise_in_fitness_gym_during_afternoon_workout_session.jpg", UK_SX, UK_CB],
      ["a/ad/Close-up_Hand_holding_dumbbell_in_gym.jpg", UK_NS, UK_CB],
      ["4/43/Woman_with_curly_hair_sits_on_a_gym_floor%2C_preparing_to_take_a_sip_from_her_water_bottle.jpg", UK_SX, UK_CB]],
    ludia: [["2/2e/Woman_exercising_in_the_gym.jpg", UK_NS], ["c/c1/Young_man_lifting_dumbbell_weight_for_exercise_in_fitness_gym.jpg", UK_NS],
      ["f/fa/Young_attractive_woman_relax_at_gym_standing_by_fitness_machine.jpg", UK_NS], ["0/02/Man_performs_push-ups_in_a_gym_during_a_fitness_session_in_the_early_evening%2C_demonstrating_strength_and_determination.jpg", UK_SX],
      ["3/3f/Woman_working_out_in_the_gym.jpg", UK_NS], ["9/9c/Back_view_of_young_and_attractive_man_doing_leg_with_machine_in_gym.jpg", UK_NS],
      ["9/98/Fit_woman_wearing_sportswear_doing_cardio_in_gym_on_a_treadmill.jpg", UK_NS], ["4/47/Girl_in_the_gym_doing_exercises_next_to_a_rack_full_of_various_equipment.jpg", UK_NS]],
    clenovia: [["Kristína Bodnárová", "kika.bodnar", "Leg day 🦵"], ["Samuel Mikuláš", "samo_lifts", "Bulk týždeň 5 💪"], ["Alžbeta Kováčiková", "betka.fit", ""], ["Lukáš Gondek", "lukas.gondek", "Nový PR v mŕtvom ťahu 🎉"],
      ["Nikola Fabianová", "niki.gym", ""], ["Richard Šterbák", "riso.snv", ""], ["Zuzana Holubová", "zuzka.strong", "Powerlifting 🏋️‍♀️"], ["Diana Krajňáková", "dia.fit", ""]],
    texty: { rano: "Ráno 6:00 a celé činky len pre mňa 😎", najlepsie: "Nové fitko v Spišskej a hneď moje obľúbené ❤️", fitko: "Vitajte v Century Gym v Century Aréne! Otvorené každý deň 6:00 – 21:00 💪", ja: "Ranný tréning v Century Gym – skoro prázdno 😎" },
    logo: { a: "CENTURY", b: "GYM", f: "#f59e0b", fa: 22 },
    ucet: { n: "CENTURY", u: "centurygym", kod: "NXS-46802-CG" },
    profil: [0, 0, 0, 0, 0, 0, 14, 24, 18, 14, 12, 14, 20, 18, 22, 36, 60, 74, 68, 50, 32, 0, 0, 0],
    vikend: [0, 0, 0, 0, 0, 0, 6, 12, 20, 26, 28, 26, 22, 18, 18, 22, 26, 26, 20, 14, 8, 0, 0, 0],
    sluzby: {
      zam: [{ id: "t1", meno: "Tréner Century Gym" }, { id: "t2", meno: "Trénerka Century Gym" }],
      lekcie: [["HYROX tréning", "t1", 0, "18:00", 60, 14, "HYROX zóna"], ["CrossFit WOD", "t2", 1, "17:30", 60, 12, "CrossFit"], ["Fight Zone – kickbox", "t1", 2, "18:30", 60, 12, "Fight Zone"],
        ["CrossFit WOD", "t2", 3, "17:30", 60, 12, "CrossFit"], ["HYROX tréning", "t1", 5, "09:00", 60, 14, "HYROX zóna"]],
      sluzby: [{ id: "s1", typ: "trener", n: "Osobný tréning 60 min", popis: "Technika, plán a motivácia – ukážka, cenu nastaví fitko", min: 60, cena: 25, z: "t1", dni: [0, 1, 2, 3, 4], od: "07:00", do: "20:00" },
        { id: "s2", typ: "trener", n: "Osobný tréning 60 min", popis: "Chudnutie, formovanie postavy – ukážka", min: 60, cena: 25, z: "t2", dni: [1, 3, 5], od: "09:00", do: "18:00" },
        { id: "s3", typ: "trener", n: "Tréningový plán na mieru", popis: "Vstupné meranie a plán na 4 týždne – ukážka", min: 45, cena: 20, z: "t1", dni: [5], od: "09:00", do: "12:00" }] }
  }
};
const UKF = UK_FITKA[UK_ID] || UK_FITKA.mgym;
const UK = { ...UKF, id: UK_ID,
  foto: UKF.foto.map(([f, a, l]) => UK_FOTO(f, a, l, 960)),
  ludia: UKF.ludia.map(([f, a]) => UK_FOTO(f, a, UK_CB, 330)) };
// skutočné fotky z fitka: súbory v src/img/<id>/ (vlastné fotky alebo so súhlasom fitka) – [súbor, autor]
// idú v príspevkoch pred fotkami z Commons; prázdny zoznam = len Commons
UK.vlastne = { mgym: [], tatragym: [], century: [] }[UK_ID] || [];
UK.foto.unshift(...UK.vlastne.map(([f, a]) => ({ u: `src/img/${UK_ID}/` + f, a: a || UK.fitko.n, l: "so súhlasom fitka", s: "" })));
UK.mgym = UK.vlastne; // staršie meno

/* ---------- obsadenosť: typický deň (ľudia o hh:30), aktuálne číslo s malým kolísaním ---------- */
UK.teraz = () => {
  const d = new Date(), P = d.getDay() % 6 ? UK.profil : UK.vikend, h = d.getHours(), m = d.getMinutes() / 60;
  const a = P[h] || 0, b = P[h + 1] || 0, v = m < .5 ? (P[h - 1] || 0) + (a - (P[h - 1] || 0)) * (m + .5) : a + (b - a) * (m - .5);
  return a || b ? Math.max(0, Math.round(v + Math.sin(Date.now() / 9e5) * 4)) : 0; // plynulá zmena počas dňa, v noci zatvorené
};

/* ---------- profilovka fitka: vlastný jednoduchý nápis (SVG), nie logo fitka ---------- */
UK.logoSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#0b0b0c"/>
  <text x="50" y="58" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="900" font-size="${UK.logo.fa}" fill="${UK.logo.f}">${UK.logo.a}</text>
  <text x="50" y="80" text-anchor="middle" font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="17" letter-spacing="3" fill="#fff">${UK.logo.b}</text></svg>`;
UK.logo.img = "data:image/svg+xml;base64," + btoa(UK.logoSvg);
// zdroje fotiek (licencie CC vyžadujú uviesť autora) – Nastavenia → O ukážke aj → Účet fitka
UK.zdroje = () => [["Fotky posilňovne", UK.foto], ["Profilovky členov", UK.ludia]].map(([t, L]) => `<div class="lab">${t}${L == UK.foto && UK.vlastne.length ? "" : " (Wikimedia Commons)"}</div><div class="grp">${L.map(f => `<button class="rw" data-a="ext" data-i="${esc(f.s)}"><span class="row" style="justify-content:flex-start;gap:10px"><img src="${f.u}" alt="" loading="lazy" style="width:44px;height:44px;border-radius:8px;object-fit:cover"><span class="sm">${esc(f.a)}<div class="mu">${esc(f.l)}</div></span></span><span class="mu">›</span></button>`).join("")}</div>`).join("")
  + `<p class="mu sm">Fotky nie sú z ${esc(UK.fitko.n)}${UK.vlastne.length ? " (okrem fotiek so súhlasom fitka)" : ""}. Ľudia na fotkách sú modelky a modely z voľných fotobánk – nie členovia ${esc(UK.fitko.n)}. Mená, príspevky a správy sú vymyslené.</p>`;
// oznam fitka: dnešné otváracie hodiny – banner navrchu Domova ukáže len dnešok (kratko = ""),
// celý týždeň je až po rozkliknutí (obrazovka Oznamy fitka). Do Gym sociálu sa nedáva.
UK.otvorenie = () => { const h = new Date().getDay() % 6 ? UK.hodiny.pp : UK.hodiny.vk, [od, dok] = h.split(" – ");
  return { id: "o1", ikona: "⏰", nadpis: `Otvorenie gymu – dnes ${h}`, dolezite: true, kratko: "",
    text: `${UK.fitko.n} je dnes otvorený od ${od} do ${dok}.\n\n${UK.hodiny.riadky}\n\nTešíme sa na teba! 💪` } };

/* ---------- Gym sociál v prehliadači (každé fitko a ukážka zvlášť) ---------- */
const UK_K = (ukazka, co) => UK_ID == "mgym" ? `nexus.${ukazka ? "ukazka" : "mgym"}.${co}` : `nexus.${ukazka ? "ukazka." + UK_ID : UK_ID}.${co}`;
const UKS = UK_K(!!window.NEXUS_UKAZKA, "social");
let UKD = null;
try { UKD = JSON.parse(localStorage.getItem(UKS) || "null") } catch (e) {}
const ukUloz = () => { try { localStorage.setItem(UKS, JSON.stringify(UKD)) } catch (e) {} };
// staršia verzia ukážky mala vymyslený oznam o vianočných hodinách a oznam o otvorení v sociáli – odstránime ich
if (UKD?.posts?.some(p => p.uid == "fitko" && /Vianočné otváracie hodiny|Otvorenie gymu/.test(p.txt))) { UKD.posts = UKD.posts.filter(p => !(p.uid == "fitko" && /Vianočné otváracie hodiny|Otvorenie gymu/.test(p.txt))); ukUloz() }
// staršia ukážka mala kreslené profilovky – vymeníme ich za fotky (UK.ludia) a nápis pri fitku
if (UKD?.users) { let z = 0;
  for (const [id, x] of Object.entries(UKD.users)) { const i = /^u([1-8])$/.exec(id)?.[1], nova = i ? UK.ludia[i - 1].u : id == "fitko" ? UK.logo.img : "";
    if (nova && x.img != nova && (!x.img || /^data:image\/svg/.test(x.img))) { x.img = nova; z = 1 } }
  if (z) ukUloz() }
// prvé spustenie: vymyslení členovia fitka, ich príspevky, komentáre a správy (me = id tohto telefónu)
function ukSocial(me) {
  const H = 36e5, now = Date.now(), F = UK.foto.map(f => f.u), jedlo = n => (typeof POBR == "object" && POBR[n]) || F[0], T = UK.texty;
  const L = UK.clenovia.map((c, i) => [`u${i + 1}`, ...c, ...[ // sleduje ma, vo fitku, split, posledné tréningy
    [1, 1, "Glute,Voľno,Upper,Voľno,Glute,Cardio,Voľno", [["Glute", "Hip thrust 100 kg × 8"], ["Upper", "Lat pulldown 45 kg"]]],
    [1, 1, "Push,Pull,Legs,Push,Pull,Legs,Voľno", [["Push", "Bench 110 kg × 5"], ["Legs", "Drep 140 kg × 6"]]],
    [1, 0, "Full,Voľno,Full,Voľno,Full,Voľno,Voľno", [["Full", "Mŕtvy ťah 90 kg"]]],
    [1, 0, "Upper,Lower,Voľno,Upper,Lower,Voľno,Voľno", [["Lower", "Drep 160 kg × 3"]]],
    [1, 1, "Push,Pull,Legs,Voľno,Push,Pull,Voľno", [["Pull", "Zhyby 4×8"]]],
    [0, 0, null, []], [0, 1, null, []], [0, 0, null, []]][i]]);
  const D = { users: {}, posts: [], dm: {} };
  D.users.fitko = { id: "fitko", n: UK.fitko.n, u: UK.handle, fitko: true, fol: [], img: UK.logo.img };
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
  P("u7", F[1], T.rano, "Push", 20, ["u2", "u4"], [["u2", "Ranné vtáča 🐦"]]);
  P("u1", F[6], T.najlepsie, "Glute", 27, ["u2", "u3", "u4", "u5", "u8"]);
  P("u8", jedlo("Smoothie"), "Po tréningu smoothie 🍓", "", 33, ["u1", "u5"]);
  P("u2", F[0], "Kardio zóna – 30 min na páse po tréningu", "Legs", 45, ["u5"]);
  P("u5", F[5], "Kettlebell výzva: 100 swingov 💥", "Full", 60, ["u1", "u3", "u7"], [["u3", "Idem do toho zajtra!"]]);
  P("fitko", F[7], T.fitko, "", 50, ["u2", "u4", "u7", "u8"]);
  P("u3", F[9], "Dnes technika 👌 pomaly a poriadne", "Full", 7, ["u1", "u5"]);
  P("u6", F[10], "Nohy hotové, teraz už len domov ležať 😅", "Legs", 16, ["u4", "u7"], [["u4", "Nohy sa neodpúšťajú 💪"]]);
  P("u8", F[12], "Poobede plno, ale atmoška top 🔥", "", 24, ["u1", "u2", "u5"]);
  if (!window.NEXUS_UKAZKA) { // účet fitka: aj vlastné príspevky
    P(me, F[11], "Upper day hotový ✅ bench išiel dobre", "Upper", 4, ["u1", "u2", "u4", "u5"], [["u2", "Pekne! Koľko si dal? 💪"]]);
    P(me, F[13], T.ja, "Lower", 30, ["u3", "u7"]);
  }
  const k = (a, b) => [a, b].sort().join("|");
  D.dm[k(me, "u1")] = [{ f: "u1", t: "Ahoj! Ideš dnes večer na nohy? 🦵", ts: now - 2 * H }, { f: me, t: "Jasné, o 18:00 som tam", ts: now - 1.8 * H }, { f: "u1", t: "Super, vidíme sa pri drepoch 💪", ts: now - 1.7 * H }];
  D.dm[k(me, "u2")] = [{ f: "u2", t: "Pozri môj bench 😎", ts: now - H, p: "p0" }];
  return D;
}

/* ---------- služby a rezervácie v ukážke (src/sluzby-jadro.js – rovnaké pravidlá ako na serveri) ----------
   Skutočnú ponuku fitka (trénerov, masáže, lekcie) nepoznáme – je to UKÁŽKA (UK.sluzby), ktorú si fitko upraví v portáli.
   Ľudia sú bez mien (žiadni vymyslení zamestnanci fitka). Obsadenosť robia vymyslení členovia u1 – u8. */
const UKSL = UK_K(!!window.NEXUS_UKAZKA, "sluzby");
const UK_ZAM = UK.sluzby.zam, ukMenoZ = id => UK_ZAM.find(z => z.id === id)?.meno || "";
let UKG = null;
function ukSluzby() {
  const dnes = SLJ.iso();
  if (!UKG) try { UKG = JSON.parse(localStorage.getItem(UKSL) || "null") } catch (e) {}
  if (UKG?.v === 1 && UKG.den === dnes) return UKG;
  const moje = (UKG?.rezervacie || []).filter(r => r.c === "ja" && r.stav !== "zrusena" && r.d >= dnes); // moje rezervácie prežijú nový deň
  const g = UKG = { v: 1, den: dnes, zam: UK_ZAM, nast: { storno: 2 }, rezervacie: [],
    // [názov, tréner, deň 0 = Po, čas, minút, kapacita, sála]
    lekcie: UK.sluzby.lekcie.map(([n, z, den, cas, min, kap, sala], i) => ({ id: "l" + i, n, z, den, cas, min, kap, sala })),
    sluzby: UK.sluzby.sluzby.map(s => ({ ...s, aktivna: true })) };
  // obsadenosť od vymyslených členov – náhoda podľa dňa, aby sa pri každom načítaní nemenila
  let s = +dnes.replace(/-/g, ""); const rnd = () => (s = (s * 9301 + 49297) % 233280) / 233280;
  const o = { menoZ: ukMenoZ, novyId: () => Math.random().toString(36).slice(2, 9), platnaPerm: true };
  for (let i = 0; i < SLJ.DNI; i++) {
    const d = SLJ.plus(dnes, i), now = Date.now();
    for (const l of g.lekcie.filter(l => l.den === SLJ.wd(d))) for (let k = Math.round(l.kap * (.35 + rnd() * .55)); k > 0; k--) try { SLJ.rezervuj(g, { id: "u" + (1 + k % 8) + "-" + k, meno: "Člen", kod: "" }, { typ: "lekcia", id: l.id, d }, { ...o, now }) } catch (e) {}
    for (const sv of g.sluzby) for (const [c, vol] of SLJ.terminy(g, sv, d, now)) if (vol && rnd() < .3) try { SLJ.rezervuj(g, { id: "u" + Math.ceil(rnd() * 8), meno: "Člen", kod: "" }, { typ: "sluzba", id: sv.id, d, cas: c }, { ...o, now }) } catch (e) {}
  }
  g.rezervacie.push(...moje.filter(r => !g.rezervacie.some(x => x.ref === r.ref && x.d === r.d && x.cas === r.cas && r.typ === "sluzba"))); // termín nemôže mať 2 ľudia
  ukSlUloz(); return g;
}
const ukSlUloz = () => { try { localStorage.setItem(UKSL, JSON.stringify(UKG)) } catch (e) {} };

/* ---------- „sieť“ ukážky: odpovede na požiadavky appky (len keď je fitko zapnuté – UK_ZAP) ---------- */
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
    hodiny: new Date().getDay() % 6 ? UK.profil : UK.vikend, otv: (new Date().getDay() % 6 ? UK.hodiny.pp : UK.hodiny.vk).split(" – "), cennik: UK.cennik.map(([n, cena, dni], i) => ({ id: "c" + i, n, cena, dni })), oznam: null,
    oznamy: [], platba: "ukazka", clen: null }); // otváracie hodiny sú v rohu karty fitka (otv), nie ako oznam
  if (p == "/api/app/nakup") { const d = new Date(Math.max(new Date(DB.me.until), Date.now())); d.setDate(d.getDate() + UK.cennik[+b.planId.slice(1)][2]); return ukOdp({ ok: true, do: isoOf(d), kod: UK.fitko.kod }) }
  if (p == "/api/app/kluc") return ukOdp({ kluc: Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2, "0")).join(""), kod: UK.fitko.kod, clen: DB.me.code });
  if (p == "/api/app/vstup-stav") return ukOdp({ cas: Date.now(), posl: null });
  if (p == "/api/app/vstup") return ukOdp({ ok: true, meno: "", turniket: "Hlavný vchod", obsadenost: UK.teraz() + 1 });
  // služby a rezervácie (v ukážke som vždy člen „ja“; permanentka podľa appky)
  if (p == "/api/app/sluzby") { const g = ukSluzby(); return ukOdp({ ...SLJ.ponuka(g, "ja", ukMenoZ), clen: true, perm: left() > 0 }) }
  if (p == "/api/app/rezervacia") {
    try {
      const g = ukSluzby(), ja = { id: "ja", meno: DB.me.name, kod: DB.me.code };
      if (b.op == "zrus") { SLJ.zrus(g, ja, b.id); ukSlUloz(); return ukOdp({ ok: true }) }
      const r = SLJ.rezervuj(g, ja, b, { menoZ: ukMenoZ, novyId: () => Math.random().toString(36).slice(2, 9), platnaPerm: left() > 0 });
      ukSlUloz(); return ukOdp({ ok: true, id: r.id, n: r.n, d: r.d, cas: r.cas, cena: r.cena });
    } catch (e) { return ukOdp({ error: e.message }, e.code || 400) }
  }
  return ukFetch(u, o); // AI fotka, recepty, výrobky → skutočný server NEXUS
};
