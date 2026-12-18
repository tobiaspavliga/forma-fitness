/* ============================================================
   SUPLEMENTY – databáza bežných doplnkov výživy s odporúčaným denným dávkovaním.
   Dávky sú orientačné pre dospelých podľa odporúčaní EFSA (horné bezpečné limity)
   a ISSN (Medzinárodná spoločnosť pre športovú výživu). Nie je to lekárska rada.
   Obrázky: vlastné kreslené obrázky v SVG (supSvg: dóza s odmerkou, krabička s tabletami…) – bez cudzích fotiek, fungujú aj bez internetu.
   V Strave sa pri každom suplemente len odfajkne, či si ho dnes užil (DB.supps[i].done).
   Načítava sa po strava.js (používa VIEWS, ACT, fimg, nrm).
   ============================================================ */
/* vlastné kreslené obrázky suplementov (SVG, bez cudzích fotiek) – podľa toho, ako sa suplement predáva:
   p = prášok: dóza + odmerka s práškom · t = tablety: krabička + vysypané tablety · k = kapsuly: krabička + kapsuly
   o = olejové kapsuly: fľaštička + zlaté kapsuly · e = šumivé tablety: tuba + pohár so šumiacou tabletou
   f = kvapky: fľaštička s kvapkadlom + odmerka · l = nápoj: fľaša + pohár
   c = farba balenia, l = nápis na obale, x = farba obsahu (prášok, tablety, tekutina) */
function supSvg(b,c,l,x){
 const sv=t=>t.replace(/[&<>]/g,z=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[z]));
 const jas=h=>{const n=parseInt(h.slice(1),16);return((n>>16)*299+((n>>8)&255)*587+(n&255)*114)/1000};
 const tmavy=h=>jas(h)>165?"#1f2937":h; // nápis na bielom štítku: farba balenia, pri svetlej farbe tmavý
 // nápis: písmo sa zmenší podľa šírky štítku a dĺžky textu
 const T=(cx,cy,w,farba=tmavy(c),max=18)=>`<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" font-size="${Math.min(max,w/(.64*Math.max(2,l.length))).toFixed(1)}" font-weight="800" fill="${farba}" font-family="Arial,Helvetica,sans-serif">${sv(l)}</text>`;
 const tien=(cx,rx)=>`<ellipse cx="${cx}" cy="91" rx="${rx}" ry="3.2" fill="rgba(0,0,0,.35)"/>`;
 const lesk=(X,Y,H)=>`<rect x="${X}" y="${Y}" width="4" height="${H}" rx="2" fill="#fff" opacity=".22"/>`;
 // krabička (krabica z lekárne) – predná stena, vrch a bok pre 3D dojem
 const krab=`${tien(38,32)}<path d="M10 30 L20 21 H66 L56 30z" fill="${c}" opacity=".75"/><path d="M56 30 L66 21 V80 L56 89z" fill="${c}"/><path d="M56 30 L66 21 V80 L56 89z" fill="#000" opacity=".28"/>
  <rect x="10" y="30" width="46" height="59" fill="#f8fafc"/><rect x="10" y="30" width="46" height="15" fill="${c}"/><rect x="10" y="75" width="46" height="6" fill="${c}" opacity=".85"/>${T(33,60,40)}`;
 const tableta=(X,Y,r=6.5)=>`<g><ellipse cx="${X}" cy="${Y+1.5}" rx="${r}" ry="${r*.55}" fill="rgba(0,0,0,.25)"/><ellipse cx="${X}" cy="${Y}" rx="${r}" ry="${r*.62}" fill="${x}" stroke="rgba(0,0,0,.18)" stroke-width=".8"/><path d="M${X-r*.6} ${Y}h${r*1.2}" stroke="rgba(0,0,0,.2)" stroke-width="1"/><ellipse cx="${X-r*.3}" cy="${Y-r*.25}" rx="${r*.35}" ry="${r*.15}" fill="#fff" opacity=".5"/></g>`;
 const kapsula=(X,Y,u)=>`<g transform="rotate(${u} ${X} ${Y})"><rect x="${X-9}" y="${Y-4}" width="18" height="8" rx="4" fill="${x}"/><path d="M${X} ${Y-4}h5a4 4 0 0 1 0 8h-5z" fill="${c}"/><rect x="${X-7}" y="${Y-2.6}" width="12" height="1.6" rx=".8" fill="#fff" opacity=".45"/></g>`;
 const softgel=(X,Y,u)=>`<g transform="rotate(${u} ${X} ${Y})"><ellipse cx="${X}" cy="${Y}" rx="9" ry="5.5" fill="${x}" opacity=".95"/><ellipse cx="${X}" cy="${Y}" rx="9" ry="5.5" fill="none" stroke="rgba(0,0,0,.18)"/><ellipse cx="${X-3}" cy="${Y-2}" rx="3.5" ry="1.4" fill="#fff" opacity=".7"/></g>`;
 const g={
  // dóza s viečkom a štítkom + odmerka s kôpkou prášku
  p:`${tien(44,38)}<rect x="12" y="20" width="48" height="11" rx="4" fill="#1f2937"/><rect x="12" y="26" width="48" height="3" fill="#000" opacity=".3"/>
   <rect x="9" y="29" width="54" height="60" rx="9" fill="${c}"/>${lesk(14,34,48)}<rect x="9" y="45" width="54" height="27" fill="#fff" opacity=".94"/>${T(36,58.5,48)}
   <path d="M76 72 L95 58" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/><path d="M58 72 h26 v7 a9 9 0 0 1 -9 9 h-8 a9 9 0 0 1 -9 -9z" fill="${c}"/><path d="M58 72 h26 v7 a9 9 0 0 1 -9 9 h-8 a9 9 0 0 1 -9 -9z" fill="#000" opacity=".15"/><path d="M58 72 h26 v3 h-26z" fill="#000" opacity=".25"/>
   <path d="M57 73 q14 -15 28 0z" fill="${x}"/><circle cx="64" cy="91" r="1.2" fill="${x}"/><circle cx="90" cy="90" r="1" fill="${x}"/><circle cx="54" cy="90" r=".9" fill="${x}"/>`,
  t:`${krab}${tableta(74,80)}${tableta(88,87,6)}${tableta(83,71,5.5)}${tableta(66,90,5)}`,
  k:`${krab}${kapsula(76,79,-25)}${kapsula(87,88,10)}${kapsula(70,90,30)}`,
  // tmavá fľaštička (jantárové sklo) + mäkké olejové kapsuly
  o:`${tien(42,34)}<rect x="22" y="12" width="28" height="12" rx="3" fill="${c}"/><rect x="25" y="22" width="22" height="6" fill="#3f1d0b"/><rect x="14" y="27" width="44" height="62" rx="11" fill="#7c2d12"/>${lesk(19,33,48)}
   <rect x="14" y="44" width="44" height="28" fill="#fff" opacity=".94"/><rect x="14" y="44" width="44" height="5" fill="${c}"/>${T(36,61,38)}${softgel(73,80,-20)}${softgel(87,87,15)}${softgel(70,90,5)}`,
  // tuba šumivých tabliet + pohár s vodou, v ňom tableta a bublinky
  e:`${tien(46,38)}<rect x="12" y="10" width="26" height="12" rx="3" fill="#f8fafc"/><rect x="12" y="20" width="26" height="69" rx="5" fill="${c}"/>${lesk(15,24,60)}<rect x="12" y="42" width="26" height="30" fill="#fff" opacity=".94"/>${T(25,57,22)}
   <path d="M50 44 h36 l-4 45 h-28z" fill="#fff" opacity=".12" stroke="#e2e8f0" stroke-width="1.5"/><path d="M51.5 55 h33 l-3 32 h-27z" fill="${x}" opacity=".88"/><ellipse cx="68" cy="55" rx="16.5" ry="1.6" fill="#fff" opacity=".35"/>
   <ellipse cx="68" cy="83" rx="8" ry="2.5" fill="${x}"/><g fill="#fff" opacity=".8"><circle cx="62" cy="74" r="1.6"/><circle cx="70" cy="66" r="1.3"/><circle cx="66" cy="60" r="1.8"/><circle cx="75" cy="71" r="1.2"/><circle cx="72" cy="58" r="1"/></g>`,
  // fľaštička s kvapkadlom + odmerka s tekutinou
  f:`${tien(46,38)}<rect x="22" y="6" width="16" height="15" rx="7.5" fill="#111827"/><rect x="21" y="19" width="18" height="9" rx="2" fill="#374151"/><rect x="12" y="27" width="36" height="62" rx="10" fill="${c}"/>${lesk(16,33,48)}
   <rect x="12" y="45" width="36" height="26" fill="#fff" opacity=".94"/>${T(30,58,30)}
   <path d="M58 62 h28 l-3 27 h-22z" fill="#e2e8f0" opacity=".55" stroke="#f1f5f9" stroke-width="1.5"/><path d="M59.3 72 h25.4 l-2 17 h-21.4z" fill="${x}"/><g stroke="#fff" stroke-width="1" opacity=".8"><path d="M80 68h4"/><path d="M80 74h4"/><path d="M80 80h4"/></g>`,
  // fľaša s nápojom + pohár
  l:`${tien(44,38)}<rect x="22" y="6" width="14" height="9" rx="2" fill="${c}"/><path d="M24 14 h10 v8 l8 10 v52 a5 5 0 0 1 -5 5 h-16 a5 5 0 0 1 -5 -5 v-52 l8 -10z" fill="${x}"/>${lesk(19,36,44)}
   <rect x="16" y="48" width="26" height="24" fill="#fff" opacity=".94"/>${T(29,60,22)}
   <path d="M56 50 h30 l-3 39 h-24z" fill="#e2e8f0" opacity=".35" stroke="#f1f5f9" stroke-width="1.5"/><path d="M57.3 60 h27.4 l-2.3 29 h-22.8z" fill="${x}"/><ellipse cx="71" cy="60" rx="13.7" ry="1.6" fill="#fff" opacity=".25"/>`}[b]||"";
 return `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">${g}</svg>`}
/* [názov (bežný, ako ho ľudia volajú), odporúčaná denná dávka, kedy, poznámka, balenie, farba balenia, nápis na obale, ďalšie slová na hľadanie, farba obsahu]
   balenie: p, t, k, o, e, f, l (popis pri supSvg), farba obsahu x */
const SUPL=[
 ["Kreatín","3–5 g","Denne, kedykoľvek","Viac sily pri krátkych intenzívnych sériách. Netreba nasycovaciu fázu.","p","#2563eb","Kreatín","kreatín monohydrát creatine","#f8fafc"],
 ["Proteín","25–30 g","Po tréningu alebo medzi jedlami","Doplní bielkoviny, keď ich nezješ dosť zo stravy.","p","#0e7490","Whey","srvátkový proteín srvátka whey","#e7d3b0"],
 ["Kazeín","30–40 g","Pred spaním","Pomaly sa vstrebáva – bielkoviny počas noci.","p","#4338ca","Kazeín","proteín kazeín casein","#f1e6cf"],
 ["Rastlinný proteín","25–30 g","Po tréningu","Hrachový / ryžový – vhodný pre vegánov a pri laktóze.","p","#15803d","Vegan","proteín rastlinný vegan hrachový","#c9c08f"],
 ["Gainer","1 dávka (~100 g)","Medzi jedlami","Veľa kalórií pre priberanie – zapíš si ho aj do stravy.","p","#b45309","Gainer","mass priberanie","#7b4a2d"],
 ["Vitamín D","1000–2000 IU","Ráno s jedlom","Hlavne v zime. Bezpečný limit EFSA: 4000 IU denne.","o","#f59e0b","D3","vitamín d3 cholekalciferol","#facc15"],
 ["Vitamín C","200–500 mg","Ráno","Imunita, tvorba kolagénu. Viac ako 1000 mg denne nemá zmysel.","e","#f97316","C","askorbová","#fed7aa"],
 ["Horčík","250 mg","Večer","Svaly a nervy, menej kŕčov. Z doplnkov max. 250 mg denne (EFSA).","t","#7c3aed","Mg","magnézium magnesium","#f8fafc"],
 ["Zinok","10–15 mg","Večer, nie spolu s vápnikom","Imunita a hormóny. Max. 25 mg denne.","t","#64748b","Zn","zinc","#e5e7eb"],
 ["Omega-3","1–2 g (250–500 mg EPA+DHA)","S jedlom","Srdce, mozog, zápaly. Keď nejete rybu 2× týždenne.","o","#0284c7","Ω-3","rybí olej omega 3 epa dha","#f59e0b"],
 ["Multivitamín","1 tableta","Ráno s jedlom","Poistka pri jednotvárnej strave.","t","#db2777","Multi","vitamíny","#f472b6"],
 ["Vitamín B12","25–100 µg","Ráno","Dôležitý hlavne pre vegánov a vegetariánov.","t","#dc2626","B12","kobalamín","#f87171"],
 ["B-komplex","1 tableta","Ráno s jedlom","Energetický metabolizmus.","t","#ea580c","B","vitamíny b","#fdba74"],
 ["Vitamín K2","100 µg","S jedlom, spolu s D3","Vápnik do kostí, nie do ciev.","o","#16a34a","K2","mk-7","#fde047"],
 ["Kyselina listová","400 µg","Ráno","Krvotvorba a delenie buniek.","t","#65a30d","B9","folát","#fef08a"],
 ["Železo","14 mg","Nalačno s vitamínom C","Len pri zistenom nedostatku (krvný test).","t","#991b1b","Fe","iron","#9f1239"],
 ["Vápnik","500 mg","S jedlom","Keď nepiješ mlieko a nejete mliečne výrobky. Nie spolu so zinkom a železom.","t","#94a3b8","Ca","kalcium calcium","#f8fafc"],
 ["Selén","55 µg","S jedlom","Štítna žľaza a antioxidant. Max. 255 µg denne.","t","#0f766e","Se","selenium","#e2e8f0"],
 ["Beta-alanín","3,2–6,4 g","Rozdelené do 2–4 dávok","Vytrvalosť v sériách 1–4 min. Mravčenie kože je neškodné.","p","#e11d48","β-Ala","beta alanin","#f8fafc"],
 ["Citrulín","6–8 g","30–60 min pred tréningom","Lepšie prekrvenie a „pump“.","p","#be123c","Citrulín","citrulín malát pump","#fecaca"],
 ["Kofeín","100–200 mg","30–60 min pred tréningom","Zarátaj si ho aj do denného limitu kofeínu. Nie večer.","t","#422006","Kofeín","kofeín tablety caffeine","#f8fafc"],
 ["Predtréningovka","1 dávka","20–30 min pred tréningom","Obsahuje kofeín – sleduj denný limit.","p","#c026d3","Pre","pre-workout booster","#f472b6"],
 ["BCAA","5–10 g","Počas tréningu","Pri dostatku bielkovín zo stravy zbytočné.","p","#0891b2","BCAA","aminokyseliny","#93c5fd"],
 ["EAA","10 g","Počas alebo po tréningu","Všetkých 9 esenciálnych aminokyselín.","p","#0d9488","EAA","esenciálne aminokyseliny","#99f6e4"],
 ["Glutamín","5 g","Po tréningu","Črevá a regenerácia.","p","#6366f1","Glutamín","l-glutamín","#f8fafc"],
 ["HMB","3 g","Rozdelené do 3 dávok","Ochrana svalov pri chudnutí a začiatočníkoch.","k","#1d4ed8","HMB","","#f8fafc"],
 ["ZMA","1 dávka","Pred spaním, nalačno","Zinok + horčík + vitamín B6.","k","#312e81","ZMA","zinok horčík b6","#cbd5e1"],
 ["Kolagén","10 g","Ráno, s vitamínom C","Kĺby, šľachy, pokožka.","p","#f472b6","Kolagén","collagen kĺby","#fdf2f8"],
 ["Glukozamín","1500 mg","S jedlom","Kĺbová chrupavka.","t","#0369a1","Gluko","kĺby","#f8fafc"],
 ["Elektrolyty","1 dávka do 500 ml vody","Počas dlhého tréningu","Sodík, draslík, horčík – keď sa veľa potíš.","e","#06b6d4","Na K","ióny iontový nápoj","#a5f3fc"],
 ["L-karnitín","1–2 g","S jedlom","Prenos tukov do mitochondrií.","l","#9333ea","Karnitín","karnitín carnitine","#f0abfc"],
 ["Taurín","1–3 g","Pred tréningom","Často v energetických nápojoch.","p","#0ea5e9","Taurín","taurine","#f8fafc"],
 ["L-arginín","3–6 g","Pred tréningom","Prekrvenie (citrulín funguje lepšie).","k","#b91c1c","Arginín","arginín","#f8fafc"],
 ["Koenzým Q10","100–200 mg","S jedlom","Energia v bunkách, srdce.","o","#d97706","Q10","ubichinón","#fb923c"],
 ["Ashwagandha","300–600 mg extraktu","Večer","Stres a spánok. Nie pre tehotné.","k","#78350f","Ashwa","stres spánok","#d6b98c"],
 ["Melatonín","0,5–1 mg","30 min pred spaním","Len krátkodobo (jet lag, posun spánku).","f","#1e3a8a","Mela","spánok","#c7d2fe"],
 ["Kurkumín","500–1000 mg","S jedlom a čiernym korením","Proti zápalom.","k","#ca8a04","Kurkuma","kurkuma","#facc15"],
 ["Probiotiká","1 kapsula","Ráno nalačno","Črevná mikroflóra, po antibiotikách.","k","#059669","Bio","črevá probiotikum","#f8fafc"],
 ["Psyllium","5–10 g","S veľkým pohárom vody","Trávenie a sýtosť.","p","#a16207","Psyllium","vláknina","#d6c7a1"],
 ["Spirulina","3–5 g","Ráno","Riasa s bielkovinami a železom.","t","#166534","Spirulina","riasa chlorella","#14532d"],
 // ďalšie bežné suplementy (dávky a limity podľa EFSA a ISSN)
 ["Vitamín A","700–900 µg","Ráno s jedlom","Zrak a imunita. Max. 3000 µg denne, tehotné len po porade s lekárom.","o","#f59e0b","A","retinol","#fde047"],
 ["Vitamín E","12–15 mg","S jedlom","Antioxidant. Max. 300 mg denne.","o","#eab308","E","tokoferol","#fbbf24"],
 ["Vitamín B6","1,5–2 mg","Ráno","Nervy a bielkoviny. Max. 12 mg denne.","t","#f97316","B6","pyridoxín","#fef3c7"],
 ["Biotín","50 µg","Ráno","Vlasy a nechty – pomôže len pri nedostatku. Pred krvným testom vynechaj.","t","#ec4899","B7","vlasy nechty","#fbcfe8"],
 ["Jód","150 µg","Ráno","Štítna žľaza. Max. 600 µg denne.","f","#7e22ce","I","jod","#fde68a"],
 ["Draslík","do 1000 mg","S jedlom","Lepšie z ovocia a zeleniny. Pri chorobách obličiek len po porade s lekárom.","t","#ea580c","K","kálium potassium","#f8fafc"],
 ["Chróm","40 µg","S jedlom","Metabolizmus cukrov.","t","#475569","Cr","chrom","#e5e7eb"],
 ["Kyselina hyalurónová","120–240 mg","Ráno","Kĺby a pokožka.","k","#38bdf8","HA","hyaluron kĺby pokožka","#e0f2fe"],
 ["MSM","1,5–3 g","S jedlom","Kĺby a šľachy.","p","#64748b","MSM","metylsulfonylmetán kĺby","#f8fafc"],
 ["Luteín","10 mg","S jedlom s tukom","Zrak (sietnica).","o","#ca8a04","Luteín","oči zrak zeaxantín","#f97316"],
 ["Ginkgo biloba","120–240 mg extraktu","Ráno","Prekrvenie a pamäť. Nie s liekmi na riedenie krvi.","t","#4d7c0f","Ginkgo","pamäť","#a3e635"],
 ["Ženšeň","200–400 mg extraktu","Ráno","Energia a únava. Nie večer.","k","#9a3412","Ženšeň","ginseng","#d6a86a"],
 ["Maca","1,5–3 g","Ráno","Energia a libido.","p","#a16207","Maca","","#e8d6a8"],
 ["Kotvičník","250–750 mg","Ráno","Libido. Testosterón u zdravých mužov nezvyšuje.","k","#65a30d","Tribulus","tribulus","#bef264"],
 ["Rhodiola","200–400 mg","Ráno","Stres a únava.","k","#be185d","Rhodiola","rozchodnica","#fbcfe8"],
 ["L-teanín","100–200 mg","Kedykoľvek, aj s kofeínom","Pokoj bez ospalosti.","k","#22c55e","Teanín","teanín","#bbf7d0"],
 ["Glycín","3 g","Pred spaním","Kvalita spánku.","p","#3b82f6","Glycín","spánok","#f8fafc"],
 ["CLA","3 g","S jedlom","Účinok na tuk je malý.","o","#f43f5e","CLA","chudnutie","#fef08a"],
 ["Zelený čaj","250–500 mg extraktu","S jedlom, nie nalačno","Obsahuje kofeín. Max. 800 mg EGCG denne (EFSA).","k","#16a34a","Green","egcg extrakt","#86efac"],
 ["L-tyrozín","0,5–2 g","Pred tréningom","Sústredenie pri strese a nedostatku spánku.","k","#7c2d12","Tyrozín","tyrozín","#f8fafc"],
 ["Kyselina alfa-lipoová","300–600 mg","Nalačno","Antioxidant, citlivosť na inzulín.","k","#d946ef","ALA","ala","#fde047"],
 ["NAC","600 mg","Ráno","Antioxidant (glutatión).","k","#0f766e","NAC","acetylcysteín","#f8fafc"],
 ["Betaín","2,5 g","Pred tréningom","Sila a výkon – výsledky štúdií sú zmiešané.","p","#7c3aed","Betaín","tmg","#f8fafc"],
 ["Cviklová šťava","70–140 ml koncentrátu","2–3 h pred tréningom","Nitráty – vytrvalosť a prekrvenie.","l","#9f1239","Cvikla","nitráty repa","#881337"],
 ["Sóda bikarbóna","0,2–0,3 g/kg","1–3 h pred tréningom","Výkon pri záťaži 1–7 min. Môže spôsobiť tráviace ťažkosti.","p","#e2e8f0","NaHCO₃","bikarbonát jedlá sóda","#f8fafc"]
].map(([n,d,t,o,b,c,l,k,x])=>({n,d,t,o,b,c,l,k,e:"💊",svg:supSvg(b,c,l,x)}));
// staré názvy (uložené v telefóne aj v účte) → nové bežné názvy; prevedie ich load() v native.js
const SUP_STARE={"Kreatín monohydrát":"Kreatín","Proteín (srvátka)":"Proteín","Proteín (kazeín)":"Kazeín","Proteín (rastlinný)":"Rastlinný proteín",
 "Vitamín D3":"Vitamín D","Omega-3 (rybí olej)":"Omega-3","Citrulín malát":"Citrulín","Kofeín (tablety)":"Kofeín","EAA (esenciálne aminokyseliny)":"EAA",
 "L-glutamín":"Glutamín","Psyllium (vláknina)":"Psyllium"};
const supF=x=>SUPL.find(s=>s.n==(SUP_STARE[x.n]||x.n))||{e:"💊"};    // údaje suplementu podľa názvu (aj pre staršie záznamy)
const supImg=(s,cls)=>s.svg?`<span class="${cls} fsvg">${s.svg}</span>`:`<span class="${cls} femo">💊</span>`; // vlastná ilustrácia balenia

/* moje množstvo suplementu: číslo + jednotka podľa toho, čo to je (g, mg, tableta, kapsula, ml…) – x.q, x.u;
   staršie záznamy majú len text dávky x.d („3–5 g“, „1 tableta“) → prečíta sa z neho prvé číslo a jednotka */
const SUP_J=["g","mg","µg","IU","tableta","kapsula","ml","dávka","odmerka","vrecúško"];
function supMn(x){if(x.q!=null&&x.u)return{q:x.q,u:x.u};const t=String(x.d||"");
 const m=t.match(/(\d+(?:[.,]\d+)?)\s*(?:[–-]\s*\d+(?:[.,]\d+)?\s*)?(g|mg|µg|ug|IU|ml|tablet\w*|kapsul\w*|dávk\w*|odmerk\w*|vrecúšk\w*)?/i);
 if(!m)return{q:1,u:"dávka"};const u=(m[2]||"dávka").toLowerCase().replace(/^ug$/,"µg").replace(/^iu$/,"IU");
 return{q:+m[1].replace(",","."),u:SUP_J.find(j=>u.toLowerCase().startsWith(j.slice(0,4).toLowerCase()))||"dávka"}}
const supTxt=x=>{const{q,u}=supMn(x);return String(q).replace(".",",")+" "+u};
// krok tlačidiel − / ＋ podľa jednotky
const supKrok=(u,q)=>u=="mg"?(q>=500?100:q>=100?50:10):u=="µg"?(q>=100?25:5):u=="IU"?500:u=="ml"?5:u=="g"?(q>=10?5:1):1;
/* riadky v Strave: obrázok · názov · fajka „dnes užité“ – dávka, čas a popis sú až v detaile (ťuknutie) */
const suppHTML=()=>`<div class="lab">Suplementy</div><div class="grp">${DB.supps.map((x,i)=>`<div class="rw fr"><button class="frb" data-a="go" data-v="supdet" data-i="${i}" aria-label="Detail: ${esc(x.n)}">${supImg(supF(x),"fth sup")}<div style="flex:1;min-width:0"><b>${esc(x.n)}</b></div></button>
 <button class="tk ${x.done?"on":""}" data-a="take" data-i="${i}" role="checkbox" aria-checked="${!!x.done}" aria-label="Dnes užité: ${esc(x.n)}">✓</button></div>`).join("")}
 <button class="rw spadd" data-a="go" data-v="suppick" data-i=""><span class="spl">＋</span><b>Pridať suplement</b></button></div>`;

/* zoznam na výber (hľadanie bez diakritiky aj v poznámke, napr. „spanok“) */
function suppList(q=""){q=nrm(q.trim());const L=SUPL.map((s,ix)=>({...s,ix})).filter(s=>!q||nrm(s.n+" "+s.k+" "+s.o+" "+s.t).includes(q));
 const has=n=>DB.supps.some(x=>x.n==n);
 return `<div class="grp">${L.map(s=>`<div class="rw fr"><button class="frb" data-a="go" data-v="supinfo" data-i="${s.ix}" aria-label="Viac o: ${esc(s.n)}">${supImg(s,"fth sup")}<div style="flex:1;min-width:0"><b>${esc(s.n)}</b></div></button>
  ${has(s.n)?'<span class="tk on" aria-label="Už pridané">✓</span>':`<button class="btn g sm2" data-a="suppick" data-i="${s.ix}" aria-label="Pridať ${esc(s.n)}">＋</button>`}</div>`).join("")
  ||'<div class="rw mu">V databáze nie je – pridaj ho ako vlastný nižšie.</div>'}</div>`}

/* popis suplementu z databázy (odporúčaná dávka, kedy, na čo je) */
const supInfoH=s=>s?.o?`<div class="lab">O suplemente</div><div class="card sm">${esc(s.o)}<div class="mu" style="margin-top:8px">Odporúčaná denná dávka: <b style="color:var(--tx)">${esc(s.d)}</b> · ${esc(s.t)}</div></div>`:"";
Object.assign(VIEWS,{
 supinfo:i=>{const s=SUPL[+i];if(!s)return{t:"Suplement",h:""};const has=DB.supps.some(x=>x.n==s.n);
  return{t:s.n,h:`<div class="fhero">${supImg(s,"fbig")}</div><h2 style="margin:12px 0 2px">${esc(s.n)}</h2>${supInfoH(s)}
   ${has?'<div class="card sm" style="text-align:center">✓ Už ho máš v Strave</div>':`<button class="btn big" style="width:100%;margin-top:14px" data-a="suppick" data-i="${i}">＋ Pridať do Stravy</button>`}`}},
 // môj suplement: koľko beriem (číslo + jednotka), kedy, popis
 supdet:i=>{const x=DB.supps[+i];if(!x){setTimeout(()=>popN(1));return{t:"Suplement",h:""}}const{q,u}=supMn(x),s=supF(x);
  return{t:x.n,h:`<div class="fhero">${supImg(s,"fbig")}</div><h2 style="margin:12px 0 2px">${esc(x.n)}</h2>
   <div class="lab">Koľko beriem</div><div class="card"><div class="mnp"><button class="ib" data-a="supK" data-i="${i}|-1" aria-label="Menej">−</button>
    <label class="wi"><input id="supq" data-sup="${i}" inputmode="decimal" value="${String(q).replace(".",",")}" aria-label="Množstvo"></label><button class="ib" data-a="supK" data-i="${i}|1" aria-label="Viac">＋</button></div>
    <div class="chips" style="margin:10px 0 0">${SUP_J.map(j=>`<button class="btn ${j==u?"":"g"}" data-a="supJ" data-i="${i}|${j}">${j}</button>`).join("")}</div></div>
   <div class="lab">Kedy</div><input id="supt" data-sup="${i}" value="${esc(x.t||"")}" placeholder="napr. ráno, po tréningu, 08:00" aria-label="Kedy">
   ${supInfoH(s)}
   <button class="btn g big dng" style="width:100%;margin-top:14px" data-a="supZmaz" data-i="${i}">Odstrániť zo Stravy</button>`}},
 suppick:()=>({t:"Pridať suplement",h:`<input id="sq" placeholder="Hľadať (napr. kreatín, spánok, kĺby)…" style="margin-bottom:10px">
  <div id="sql">${suppList()}</div>
  <div class="lab">Vlastný suplement</div><div class="card"><div class="row" style="gap:6px"><input id="sn" placeholder="Názov"><input id="sd" placeholder="Dávka" style="width:96px"></div><div class="row" style="gap:6px;margin-top:6px"><input id="sh" placeholder="Kedy (napr. ráno)"><button class="btn" data-a="suppadd">Pridať</button></div></div>
  <p class="mu sm snote">Dávky sú orientačné pre dospelých (EFSA, ISSN). Ak máš menej ako 18 rokov, berieš lieky alebo máš zdravotné problémy, poraď sa s lekárom.</p>`})
});
Object.assign(ACT,{
 // pridanie z databázy: dávka a čas sa vyplnia podľa odporúčania (dajú sa zmeniť v Nastaveniach)
 suppick:i=>{const s=SUPL[i];if(DB.supps.some(x=>x.n==s.n))return;const o={n:s.n,d:s.d,t:s.t,done:false};Object.assign(o,supMn(o));o.d=supTxt(o);DB.supps.push(o);render();toast("Pridané: "+s.n)},
 supK:p=>{const[i,s]=p.split("|"),x=DB.supps[+i];if(!x)return;const m=supMn(x),k=supKrok(m.u,m.q);x.q=Math.max(0,Math.round((m.q+ +s*k)*100)/100);x.u=m.u;x.d=supTxt(x);save();render()},
 supJ:p=>{const[i,u]=p.split("|"),x=DB.supps[+i];if(!x)return;const m=supMn(x);x.q=m.q;x.u=u;x.d=supTxt(x);save();render()},
 supZmaz:i=>{const x=DB.supps[+i];if(!x||!confirm("Odstrániť "+x.n+" zo Stravy?"))return;DB.supps.splice(+i,1);save();popN(1)}
});
// písanie množstva a času bez prekreslenia (kurzor ostane v políčku)
root.addEventListener("input",e=>{if(mode!="app")return;const t=e.target,x=DB.supps[+t.dataset.sup];if(!x||!t.dataset.sup)return;
 if(t.id=="supq"){const m=supMn(x);x.q=Math.max(0,parseFloat(t.value.replace(",","."))||0);x.u=m.u;x.d=supTxt(x)}else if(t.id=="supt")x.t=t.value;save()});
root.addEventListener("input",e=>{if(mode!="app")return;if(e.target.id=="sq")setT("sql",suppList(e.target.value),1)});
