/* ============================================================
   PREDTRÉNINGOVKY A KOFEÍN OD ZNÁMYCH ZNAČIEK (s obsahom kofeínu a zložením na 1 dávku)
   Údaje z etikiet na stránkach výrobcov (GymBeam, Nutrend, BioTechUSA, Scitec, Myprotein)
   a z prehľadov Stack3d / PricePlow (Veiny Galaxy, Redcon1, Ghost, Gorilla Mode, Bucked Up,
   Kaged, žuvačky) – stav december 2026. Receptúry sa menia, pri konkrétnom balení platí etiketa.
   Ďalšie produkty nájde hľadanie v Open Food Facts (src/produkty.js).
   Obrázok = vlastná ilustrácia balenia vo farbe produktu (SVG), nie fotka – fotky obalov
   patria výrobcom (pravidlo projektu: nekopírovať cudziu grafiku).
   Riadok: [značka, produkt, typ balenia, farba, dávka g, kofeín mg/dávka, kcal/dávka, sacharidy g/dávka, zloženie, popis dávky]
   Typ: d = dóza (prášok), s = shot, t = tablety/kapsuly, z = žuvačky, v = vrecúška
   Načítava sa po src/kofein.js – dopĺňa POTR (a kategóriu Kofeínové žuvačky, tablety a vrecúška).
   ============================================================ */
(()=>{
 const PRE=[
  ["Veiny Galaxy","Reborn","d","#7c3aed",32,320,10,2,"citrulín malát 10 g, beta-alanín 3,6 g, arginín 3 g, glycerol (HydroPrime) 2 g, L-tyrozín 1,5 g, L-teanín 1,5 g, CDP-cholín 200 mg, Eria jarensis 200 mg, Senactiv 50 mg","1 dávka (320 mg)"],
  ["Veiny Galaxy","Hyperion X1","d","#2563eb",25,395,8,2,"citrulín 8 g, beta-alanín 3,2 g, teakrín, hordenín, DMAE, huperzín A, hliva (lion's mane) – časť v zmesi bez uvedeného množstva","1 dávka (395 mg)"],
  ["GymBeam","Thor","d","#dc2626",7,200,4,1,"beta-alanín 2,4 g, L-citrulín malát 1,4 g, AAKG 900 mg, taurín 350 mg, ženšen sibírsky 100 mg, synefrín 20 mg, niacín 35 mg","1 odmerka 7 g (200 mg)"],
  ["GymBeam","Thor Fuel + Vitargo","d","#b91c1c",20,200,34,8.5,"Vitargo (sacharidy) 8,5 g, L-citrulín malát 3 g, beta-alanín 2,4 g, AAKG 1,6 g, taurín 800 mg, ženšen sibírsky 140 mg, niacín 35 mg","1 odmerka 20 g (200 mg)"],
  ["GymBeam","Veinz","d","#0ea5e9",20,200,10,2,"citrulín malát 7 g, AAKG 4 g, beta-alanín 2,4 g, betaín 1,5 g, glycerol 1 g, výťažok z kôry borovice 100 mg, vitamín B12","1 odmerka 20 g (200 mg)"],
  ["GymBeam","Thor Shot","s","#dc2626",60,200,8,1.5,"beta-alanín 1,67 g, AAKG 1,25 g, L-citrulín 1,12 g, taurín 1 g, synefrín 10 mg, horčík 39 mg, vitamín B6","1 shot 60 ml (200 mg)"],
  ["Nutrend","N1 Pro","d","#16a34a",20,230,12,3,"L-citrulín malát 5 g, beta-alanín 3,5 g, kreatín 3 g, taurín 1 g, L-tyrozín 500 mg, zelený čaj 250 mg, cholín 200 mg","1 odmerka 20 g (230 mg); do 75 kg stačí 10 g"],
  ["BioTechUSA","Black Blood CAF+","d","#111827",7.5,200,5,1,"L-arginín 1 g, beta-alanín 1,05 g, L-citrulín 1 g, kyselina jablčná 900 mg, L-tyrozín 215 mg, inozitol 100 mg, horčík 96 mg","1 dávka 7,5 g (200 mg); max. 2 dávky denne"],
  ["Scitec Nutrition","Big Bang 3.0","d","#f97316",33,350,40,6,"kreatín 5,5 g, L-arginín 2,5 g, L-leucín 2,7 g, taurín 2 g, AAKG 1,6 g, L-tyrozín 1 g, horký pomaranč 400 mg (synefrín)","2,5 odmerky 33 g (350 mg)"],
  ["Myprotein","THE Pre-Workout","d","#1d4ed8",15.7,200,10,2,"L-citrulín 4 g, kreatín monohydrát 3 g, beta-alanín 2 g, betaín 1 g, L-tyrozín 750 mg, citikolín (Cognizin) 250 mg, Senactiv 50 mg","1 odmerka 15,7 g (200 mg)"],
  ["Myprotein","Pre-Workout gél","s","#1d4ed8",60,200,80,20,"sacharidy 20 g, kofeín 200 mg","1 gél (200 mg)"],
  ["Redcon1","Total War","d","#4d7c0f",14.5,320,5,1,"citrulín malát 6 g, beta-alanín 3,2 g, agmatín 1 g, taurín 1 g, kofeín 250 mg + dikofeín malát 100 mg, borievka 150 mg, teobromín 50 mg","1 odmerka (320 mg)"],
  ["Ghost","Legend","d","#e5e7eb",13,300,5,1,"L-citrulín, beta-alanín, betaín, taurín, výťažok z citrusov, kofeín 300 mg (podľa etikety verzie V4)","1 odmerka (300 mg)"],
  ["Gorilla Mode","Gorilla Mode","d","#7f1d1d",26,400,10,2,"citrulín, kreatín, glycerol, agmatín, beta-alanín, kofeín 400 mg v plnej dávke (2 odmerky)","2 odmerky (400 mg); 1 odmerka ~200 mg"],
  ["Bucked Up","Bucked Up","d","#be185d",13.5,200,5,1,"citrulín, beta-alanín, betaín, Ashwagandha, kofeín 200 mg","1 odmerka (200 mg)"],
  ["Bucked Up","Mother Bucker","d","#831843",14,400,5,1,"citrulín, beta-alanín, kofeín s dvojitým uvoľňovaním 400 mg","1 odmerka (400 mg)"],
  ["Kaged","Pre-Kaged","d","#0f766e",30,274,40,7,"citrulín, beta-alanín (CarnoSyn), kreatín, BCAA, organický kofeín (PurCaf) 274 mg","1 odmerka (274 mg)"],
  ["Cellucor","C4 Ultimate","d","#ea580c",14,300,5,1,"citrulín, beta-alanín (CarnoSyn), arginín AKG, kofeín 300 mg","1 odmerka (300 mg)"],
  // doplnené 18. 12. 2026 (Stack3d, etikety v e-shopoch); kcal pri práškoch orientačne – výrobca ich v článku neuvádza
  ["Veiny Galaxy","Morbidus","d","#4c1d95",19,400,10,2,"citrulín malát 9 g, beta-alanín 4 g, taurín 1 g, fenylalanín 1 g, uridín 0,5 g, fenyletylamín (PEA) 300 mg, orech kráľovský (Juglans regia) 200 mg, Eria jarensis 150 mg, kofeín 400 mg; ďalej rajské zrno, hordenín, huperzín A a synefrín (dávka neuvedená). 25 dávok v dóze 477 g – veľmi silná, nie pre začiatočníkov","1 dávka ≈19 g (400 mg)","3 príchute"],
  ["Applied Nutrition","ABE (All Black Everything)","d","#111827",10.5,200,10,2,"citrulín malát 2:1 4 g, kreatín 3–3,25 g, beta-alanín 2 g, taurín 200–400 mg (podľa verzie), kofeín 200 mg","1 odmerka 10,5 g (200 mg)","Cool Watermelon, Fruit Punch, Strawberry Mojito, Bubblegum Crush, Cherry Cola, Sour Gummy Bear, Candy Ice Blast, Sour Apple, Baddy Berry, Tropical, Icy Blue Raz, Slush Puppie Twisted Citrus, Energy"],
  ["Cobra Labs (JNX Sports)","The Curse","d","#15803d",5,155,5,1,"zmes beta-alanín + kreatín monohydrát 3 g, zmes L-citrulín + arginín AKG 900 mg, kofeín 155 mg, výťažok z olivových listov","1 odmerka 5 g (155 mg)","modrá malina, zelené jablko, pomaranč-mango"],
  ["Insane Labz","Psychotic","d","#7f1d1d",6,400,5,1,"Psychotic Blend (459 mg): kofeín bezvodý – výrobca uvádza spolu asi 400 mg (na etikete nie je presné číslo), AMPiberry, alfa-johimbín, beta-alanín","1 odmerka 6 g (~400 mg)",""]];
 const KOF=[
  ["Military Energy Gum","Kofeínová žuvačka","z","#3f6212",2,100,5,1.3,"kofeín 100 mg na kus","1 kus (100 mg)"],
  ["Run Gum","Energy Gum","z","#facc15",2,50,5,1.3,"kofeín 50 mg, taurín, vitamíny B","1 kus (50 mg)"],
  ["Run Gum","Extra Strength","z","#a16207",2,100,5,1.3,"kofeín 100 mg, taurín, vitamíny B","1 kus (100 mg)"],
  ["Neuro","Energy Gum","z","#0891b2",2,40,5,1.3,"kofeín 40 mg, L-teanín, vitamín B6 a B12","1 kus (40 mg)"],
  ["Neuro","Extra Strength Gum","z","#155e75",2,100,5,1.3,"kofeín 100 mg, L-teanín","1 kus (100 mg)"],
  ["GymBeam","Caffeine 200 mg","t","#dc2626",0.5,200,0,0,"kofeín bezvodý 200 mg; 1 tableta ~60 min pred tréningom","1 tableta (200 mg)"],
  ["GoNutrition","Caffeine 200","t","#0f172a",0.5,200,0,0,"kofeín 200 mg; max. 1 tableta za hodinu a 2 za deň","1 tableta (200 mg)"],
  ["Nutrend","Caffeine Boost","t","#16a34a",0.5,200,0,0,"kofeín 200 mg v kapsule","1 kapsula (200 mg)"],
  ["OstroVit","Kofeín 200 mg","t","#f59e0b",0.5,200,0,0,"kofeín 200 mg","1 tableta (200 mg)"],
  ["Veiny Galaxy","Morbidus kofeínové vrecúško","v","#4c1d95",1,200,0,0,"kofeín 200 mg vo vrecúšku pod peru (bez tabaku a nikotínu)","1 vrecúško (200 mg)","citrus, žuvačka (bubblegum)"],
  ["Veiny Galaxy","Hyperion kofeínové vrecúško","v","#2563eb",1,200,0,0,"kofeín 200 mg vo vrecúšku pod peru (bez tabaku a nikotínu)","1 vrecúško (200 mg)","mango, čučoriedka"],
  ["Veiny Galaxy","Fatality kofeínové vrecúško","v","#b91c1c",1,200,0,0,"kofeín 200 mg vo vrecúšku pod peru (bez tabaku a nikotínu)","1 vrecúško (200 mg)","Raspberry Mist (malina)"],
  ["GRINDS","Energy Pouches 80 mg","v","#111827",1,80,0,0,"80 mg prírodného kofeínu + vitamíny B, bez tabaku a nikotínu; 15–18 ks v plechovke","1 vrecúško (80 mg)","kyslé jablko, americká mäta, pikantné mango"],
  ["GRINDS","Coffee Pouches 25 mg","v","#78350f",1,25,0,0,"1 g mletej kávy ≈ 25 mg kofeínu vo vrecúšku","1 vrecúško (25 mg)","karamel, škoricový slimák (cinnamon roll)"],
  ["GRINDS","Coffee Pouches Whisky Cola 50 mg","v","#7c2d12",1,50,0,0,"mletá káva, 50 mg kofeínu vo vrecúšku","1 vrecúško (50 mg)","whisky cola"],
  ["GRINDS","Red Eye Espresso 100 mg","v","#450a0a",1,100,0,0,"1 g mletej kávy, 100 mg kofeínu vo vrecúšku; 12 ks v plechovke","1 vrecúško (100 mg)","espresso"],
  ["Mojo","Energy Pouches 50 mg","v","#f97316",1,50,0,0,"50 mg kofeínu, bez cukru a kalórií","1 vrecúško (50 mg)","Orange Cream (limitovaná) a ďalšie"],
  ["Mojo","Energy Pouches 100 mg","v","#ea580c",1,100,0,0,"100 mg kofeínu, bez cukru a kalórií; 15 ks v balení","1 vrecúško (100 mg)","ružová limonáda, sladká mäta, mango-marakuja-guava, melón"],
  ["Wip","Energy Pouches 200 mg","v","#0f172a",1,200,0,0,"200 mg kofeínu vo vrecúšku","1 vrecúško (200 mg)","kyslá čerešňa, mäta, pomaranč-citrus, jahoda-kiwi, ovocný punč, modrá malina"],
  ["G FUEL","Energy Pouches 50 mg","v","#16a34a",1,50,0,0,"50 mg kofeínu vo vrecúšku; 20 ks v plechovke","1 vrecúško (50 mg)",""],
  ["Muse","Focus 70 mg","v","#7c3aed",1,70,0,0,"70 mg kofeínu vo vrecúšku","1 vrecúško (70 mg)","Iron Brew, Blue Razz Lemonade"],
  ["Muse","Boost 140 mg","v","#6d28d9",1,140,0,0,"140 mg kofeínu vo vrecúšku","1 vrecúško (140 mg)","Iron Brew, Blue Razz Lemonade"],
  ["Muse","Surge 200 mg","v","#5b21b6",1,200,0,0,"200 mg kofeínu vo vrecúšku","1 vrecúško (200 mg)","Iron Brew, Blue Razz Lemonade"],
  ["X-Booster","Energy Pouches 40 mg","v","#0ea5e9",1,40,0,0,"40 mg kofeínu vo vrecúšku (aj 80 a 120 mg)","1 vrecúško (40 mg)","káva a karamel, žuvačka a ďalšie"],
  ["X-Booster","Energy Pouches 80 mg","v","#0284c7",1,80,0,0,"80 mg kofeínu vo vrecúšku","1 vrecúško (80 mg)","káva a karamel, žuvačka a ďalšie"],
  ["X-Booster","Energy Pouches 120 mg","v","#0369a1",1,120,0,0,"120 mg kofeínu vo vrecúšku","1 vrecúško (120 mg)","káva a karamel, žuvačka a ďalšie"],
  ["C4","Energy Pouches 100 mg","v","#ea580c",1,100,0,0,"100 mg kofeínu vo vrecúšku","1 vrecúško (100 mg)","Strawberry Blast (jahoda)"]];

 // súbor beží pred mobile.js – vlastné malé pomocné funkcie
 const r1=x=>Math.round(x*10)/10,html=t=>t.replace(/[&<>]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[c]));
 /* vlastná ilustrácia balenia: dóza s viečkom, shot, dózička tabliet, plátok žuvačky alebo plechovka vrecúšok */
 const lab=t=>t.length>12?t.slice(0,11)+"…":t;
 const ill=(typ,c,b)=>{const T=`<text x="50" y="66" text-anchor="middle" font-size="9" font-weight="700" fill="#fff" font-family="Arial,sans-serif">${html(lab(b))}</text>`;
  const svg={d:`<rect x="24" y="22" width="52" height="10" rx="3" fill="#111"/><rect x="20" y="30" width="60" height="58" rx="8" fill="${c}"/><rect x="20" y="52" width="60" height="22" fill="rgba(0,0,0,.28)"/>${T}`,
   s:`<rect x="40" y="12" width="20" height="12" rx="3" fill="#111"/><path d="M38 24h24l6 14v50a6 6 0 0 1-6 6H38a6 6 0 0 1-6-6V38z" fill="${c}"/><rect x="32" y="52" width="36" height="22" fill="rgba(0,0,0,.28)"/>${T.replace('font-size="9"','font-size="7"')}`,
   t:`<rect x="30" y="18" width="40" height="12" rx="3" fill="#e5e7eb"/><rect x="26" y="28" width="48" height="62" rx="8" fill="${c}"/><rect x="26" y="52" width="48" height="22" fill="rgba(255,255,255,.85)"/>${T.replace('fill="#fff"','fill="#111"').replace('font-size="9"','font-size="7.5"')}`,
   z:`<rect x="14" y="34" width="72" height="40" rx="6" fill="${c}"/><g fill="rgba(255,255,255,.75)">${[0,1,2,3].map(i=>`<rect x="${20+i*16}" y="40" width="12" height="7" rx="3"/>`).join("")}</g>${T.replace('y="66"','y="66"')}`,
   v:`<ellipse cx="50" cy="38" rx="34" ry="10" fill="#111"/><path d="M16 38v28c0 6 15 11 34 11s34-5 34-11V38" fill="${c}"/>${T.replace('y="66"','y="62"')}`}[typ];
  return `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">${svg}</svg>`};

 PKAT.push(["Kofeínové žuvačky, tablety a vrecúška","🍬"]);
 const add=(cat,e)=>([b,n,typ,col,g,mg,kc,sc,z,u,pr])=>POTR.push({n:`${b===n?b:b+" "+n}`,b,c:cat,e,pr:pr||"",
  k:Math.round(kc/g*100),p:0,s:r1(sc/g*100),f:0,fi:0,su:0,sa:0,caf:Math.round(mg/g*100), // na 100 g (prepočet z dávky)
  g,u,z,svg:ill(typ,col,b),w:""});
 // značkové predtréningovky dáme pred všeobecné (v kategórii budú hore)
 const pre=[];PRE.forEach(add("Predtréningovky","💥"));pre.push(...POTR.splice(POTR.length-PRE.length));
 POTR.splice(POTR.findIndex(x=>x.c=="Predtréningovky"),0,...pre);KOF.forEach(add("Kofeínové žuvačky, tablety a vrecúška","🍬"));
})();
