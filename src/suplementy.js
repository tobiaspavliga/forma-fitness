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
   o = olejové kapsuly: fľaštička + mäkké kapsuly · e = šumivé tablety: tuba + pohár so šumiacou tabletou
   f = kvapky: fľaštička s kvapkadlom + odmerka · l = nápoj: fľaša + pohár
   c = farba balenia, l = nápis na obale, x = farba obsahu (prášok, tablety, tekutina).
   Prechody farieb (gradienty) majú id podľa poradia obrázka, aby sa dva obrázky na stránke nebili. */
let SUP_N=0;
function supSvg(b,c,l,x){
 const id="sg"+(++SUP_N),u=k=>`url(#${id}${k})`;
 const sv=t=>t.replace(/[&<>]/g,z=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[z]));
 const jas=h=>{const n=parseInt(h.slice(1),16);return((n>>16)*299+((n>>8)&255)*587+(n&255)*114)/1000};
 const tmavy=h=>jas(h)>165?"#1f2937":h; // nápis na bielom štítku: farba balenia, pri svetlej farbe tmavý
 const T=(cx,cy,w,farba=tmavy(c),max=16)=>`<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" font-size="${Math.min(max,w/(.64*Math.max(2,l.length))).toFixed(1)}" font-weight="900" fill="${farba}" font-family="Arial,Helvetica,sans-serif" letter-spacing="-.3">${sv(l)}</text>`;
 const maly=(cx,cy,t,farba="#64748b",f=4.2)=>`<text x="${cx}" y="${cy}" text-anchor="middle" dominant-baseline="central" font-size="${f}" font-weight="700" fill="${farba}" font-family="Arial,Helvetica,sans-serif">${t}</text>`;
 const riadky=(X,Y,w,n=2)=>Array.from({length:n},(_,i)=>`<rect x="${X}" y="${Y+i*2.6}" width="${w-i*w*.3}" height="1.1" rx=".5" fill="#94a3b8" opacity=".6"/>`).join("");
 const tien=(cx,rx)=>`<ellipse cx="${cx}" cy="91.5" rx="${rx}" ry="3.6" fill="url(#${id}sh)"/>`;
 // spoločné prechody: tieň na zemi, balenie (svetlo zľava), sklo, obsah (tablety, kapsuly – guľatý odlesk)
 const defs=`<defs>
  <radialGradient id="${id}sh"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
  <linearGradient id="${id}b" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".35" stop-color="#fff" stop-opacity=".06"/><stop offset=".75" stop-color="#000" stop-opacity=".08"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>
  <linearGradient id="${id}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>
  <radialGradient id="${id}x" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="${x}"/><stop offset="1" stop-color="${x}"/></radialGradient>
  <radialGradient id="${id}g" cx=".35" cy=".3" r=".75"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".2" stop-color="${x}" stop-opacity=".95"/><stop offset="1" stop-color="${x}" stop-opacity=".75"/></radialGradient>
  <linearGradient id="${id}s" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity=".3"/></linearGradient>
  <linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${x}" stop-opacity=".75"/><stop offset="1" stop-color="${x}"/></linearGradient></defs>`;
 const lesk=(X,Y,H,w=3.5)=>`<rect x="${X}" y="${Y}" width="${w}" height="${H}" rx="${w/2}" fill="#fff" opacity=".35"/>`;
 // tableta: 3D (hrana, vrch s odleskom, deliaca ryha); pol = rozlomená
 const tableta=(X,Y,r=6.5,pol=0)=>pol?`<g><path d="M${X-r} ${Y} a${r} ${r*.62} 0 0 1 ${r} ${-r*.62} v${r*1.24} a${r} ${r*.62} 0 0 1 ${-r} ${-r*.62}z" fill="${x}" stroke="rgba(0,0,0,.2)" stroke-width=".7"/><path d="M${X} ${Y-r*.62} v${r*1.24}" stroke="rgba(0,0,0,.25)" stroke-width="1.2"/></g>`
  :`<g><ellipse cx="${X}" cy="${Y+2}" rx="${r}" ry="${r*.62}" fill="#000" opacity=".25"/><ellipse cx="${X}" cy="${Y+1.2}" rx="${r}" ry="${r*.62}" fill="${x}"/><ellipse cx="${X}" cy="${Y+1.2}" rx="${r}" ry="${r*.62}" fill="#000" opacity=".18"/><ellipse cx="${X}" cy="${Y}" rx="${r}" ry="${r*.62}" fill="url(#${id}x)" stroke="rgba(0,0,0,.15)" stroke-width=".6"/><path d="M${X-r*.65} ${Y+.2}h${r*1.3}" stroke="rgba(0,0,0,.22)" stroke-width="1"/></g>`;
 const kapsula=(X,Y,r)=>`<g transform="rotate(${r} ${X} ${Y})"><rect x="${X-10}" y="${Y-4.5}" width="20" height="9" rx="4.5" fill="url(#${id}x)"/><path d="M${X} ${Y-4.5}h5.5a4.5 4.5 0 0 1 0 9h-5.5z" fill="${c}"/><path d="M${X} ${Y-4.5}h5.5a4.5 4.5 0 0 1 0 9h-5.5z" fill="url(#${id}v)"/><path d="M${X-.4} ${Y-4.5}v9" stroke="#000" stroke-opacity=".2" stroke-width=".8"/><rect x="${X-8}" y="${Y-3}" width="14" height="1.6" rx=".8" fill="#fff" opacity=".6"/></g>`;
 const softgel=(X,Y,r)=>`<g transform="rotate(${r} ${X} ${Y})"><ellipse cx="${X}" cy="${Y+1.5}" rx="9.5" ry="5.5" fill="#000" opacity=".25"/><ellipse cx="${X}" cy="${Y}" rx="9.5" ry="6" fill="url(#${id}g)"/><path d="M${X-9.5} ${Y}h19" stroke="#000" stroke-opacity=".12" stroke-width=".7"/><ellipse cx="${X-3.5}" cy="${Y-2.3}" rx="3.6" ry="1.4" fill="#fff" opacity=".85"/></g>`;
 // krabička z lekárne: predná stena so štítkom, vrch s chlopňou, bok s čiarovým kódom
 const krab=(mn)=>`${tien(40,33)}<path d="M9 30 L20 20 H67 L56 30z" fill="${c}"/><path d="M9 30 L20 20 H67 L56 30z" fill="#fff" opacity=".3"/><path d="M14 30 L24 21" stroke="#000" stroke-opacity=".15" stroke-width=".8"/><path d="M22 26 H58" stroke="#000" stroke-opacity=".12" stroke-width=".8"/>
  <path d="M56 30 L67 20 V79 L56 89z" fill="${c}"/><path d="M56 30 L67 20 V79 L56 89z" fill="#000" opacity=".32"/><g fill="#fff" opacity=".75">${[0,1.6,2.6,4.4,5.4,7,8.4,9.2].map(d=>`<rect x="${58.5+d*.8}" y="${66-d*.8}" width=".6" height="12"/>`).join("")}</g>
  <rect x="9" y="30" width="47" height="59" fill="#f8fafc"/><rect x="9" y="30" width="47" height="59" fill="url(#${id}b)"/><rect x="9" y="30" width="47" height="16" fill="${c}"/><rect x="9" y="30" width="47" height="16" fill="url(#${id}v)"/>
  <circle cx="16" cy="38" r="3" fill="#fff" opacity=".9"/><path d="M14.6 38h2.8M16 36.6v2.8" stroke="${c}" stroke-width="1.1"/>${riadky(22,36.5,26)}
  ${T(32.5,57,41)}${riadky(18,66,29)}<rect x="9" y="76" width="47" height="5" fill="${c}" opacity=".85"/>${maly(32.5,84.5,mn)}`;
 const g={
  // dóza: vrúbkované viečko, tesniaci krúžok, štítok s názvom + odmerka s kôpkou prášku a zrnkami okolo
  p:`${tien(46,40)}<rect x="11" y="16" width="50" height="13" rx="3.5" fill="#1f2937"/><rect x="11" y="16" width="50" height="13" rx="3.5" fill="url(#${id}b)"/><g stroke="#000" stroke-opacity=".35" stroke-width=".8">${Array.from({length:15},(_,i)=>`<path d="M${14+i*3.2} 17.5v10"/>`).join("")}</g>
   <rect x="9" y="28" width="54" height="3.5" fill="#111827"/><rect x="8" y="31" width="56" height="58" rx="9" fill="${c}"/><rect x="8" y="31" width="56" height="58" rx="9" fill="url(#${id}b)"/>${lesk(13,36,46)}
   <rect x="8" y="44" width="56" height="30" fill="#fff" opacity=".95"/><rect x="8" y="44" width="56" height="3" fill="${c}" opacity=".5"/>${T(36,56,48)}${riadky(20,64.5,32)}${maly(36,70.5,"500 g")}
   <path d="M76 73 L96 58" stroke="${c}" stroke-width="5" stroke-linecap="round"/><path d="M76 73 L96 58" stroke="url(#${id}v)" stroke-width="5" stroke-linecap="round"/>
   <path d="M57 73 h28 v6 a10 10 0 0 1 -10 10 h-8 a10 10 0 0 1 -10 -10z" fill="${c}"/><path d="M57 73 h28 v6 a10 10 0 0 1 -10 10 h-8 a10 10 0 0 1 -10 -10z" fill="url(#${id}b)"/>
   <path d="M55.5 74 q15.5 -17 31 0z" fill="url(#${id}t)"/><g fill="#fff" opacity=".55"><circle cx="66" cy="68" r=".8"/><circle cx="71" cy="65" r=".7"/><circle cx="75" cy="69" r=".8"/><circle cx="69" cy="71" r=".6"/><circle cx="62" cy="72" r=".6"/></g>
   <ellipse cx="71" cy="74" rx="15.5" ry="1.6" fill="#000" opacity=".15"/><g fill="${x}"><circle cx="54" cy="90" r="1.1"/><circle cx="59" cy="91.5" r=".8"/><circle cx="88" cy="90.5" r="1"/><circle cx="92" cy="89" r=".7"/><ellipse cx="80" cy="92" rx="4" ry="1.1"/></g>`,
  t:`${krab("60 tbl")}${tableta(73,79)}${tableta(85,86,6)}${tableta(82,70.5,5.5)}${tableta(66,89,5,1)}${tableta(91,76,4.5)}`,
  k:`${krab("60 kaps")}${kapsula(76,78,-28)}${kapsula(86,87,12)}${kapsula(70,89.5,32)}${kapsula(89,72,-60)}`,
  // fľaštička z jantárového skla: vrúbkovaný uzáver, ramená, štítok s pásom + mäkké kapsuly
  o:`${tien(42,36)}<rect x="21" y="10" width="30" height="13" rx="3" fill="${c}"/><rect x="21" y="10" width="30" height="13" rx="3" fill="url(#${id}b)"/><g stroke="#000" stroke-opacity=".3" stroke-width=".8">${Array.from({length:9},(_,i)=>`<path d="M${24+i*3} 11.5v10"/>`).join("")}</g>
   <path d="M25 23 h22 v4 q11 2 11 11 v44 a8 8 0 0 1 -8 8 h-28 a8 8 0 0 1 -8 -8 v-44 q0 -9 11 -11z" fill="#7c2d12"/><path d="M25 23 h22 v4 q11 2 11 11 v44 a8 8 0 0 1 -8 8 h-28 a8 8 0 0 1 -8 -8 v-44 q0 -9 11 -11z" fill="url(#${id}b)"/>${lesk(18,36,46,3)}
   <rect x="14" y="44" width="44" height="31" fill="#fff" opacity=".95"/><rect x="14" y="44" width="44" height="6" fill="${c}"/><rect x="14" y="44" width="44" height="6" fill="url(#${id}v)"/>${T(36,59,38)}${riadky(23,66,26)}${maly(36,72,"90 kaps")}
   ${softgel(74,80,-22)}${softgel(86,87,14)}${softgel(70,90,4)}${softgel(87,72,-50)}`,
  // tuba šumivých tabliet + pohár: voda s farbou tablety, pena navrchu, bublinky stúpajú od tablety
  e:`${tien(48,40)}<rect x="11" y="8" width="28" height="13" rx="3" fill="#f1f5f9"/><g stroke="#94a3b8" stroke-width=".7">${Array.from({length:8},(_,i)=>`<path d="M${13.5+i*3.3} 9.5v10"/>`).join("")}</g>
   <rect x="11" y="20" width="28" height="70" rx="5" fill="${c}"/><rect x="11" y="20" width="28" height="70" rx="5" fill="url(#${id}b)"/>${lesk(14,24,62,3)}
   <rect x="11" y="40" width="28" height="34" fill="#fff" opacity=".95"/>${T(25,52,23)}${riadky(15,61,20)}${maly(25,69,"20 tbl")}
   <path d="M49 42 h38 l-4.5 47 h-29z" fill="url(#${id}s)" stroke="#e2e8f0" stroke-opacity=".8" stroke-width="1.2"/><path d="M50.6 54 h34.8 l-3.4 34 h-28z" fill="url(#${id}t)" opacity=".92"/>
   <path d="M50.6 54 h34.8 v3 h-34.8z" fill="#fff" opacity=".55"/><ellipse cx="68" cy="85" rx="8.5" ry="2.6" fill="${x}"/><ellipse cx="68" cy="84.3" rx="8.5" ry="2.4" fill="#fff" opacity=".4"/>
   <g fill="#fff" opacity=".85"><circle cx="63" cy="79" r="1.7"/><circle cx="72" cy="78" r="1.3"/><circle cx="66" cy="71" r="1.9"/><circle cx="74" cy="69" r="1.2"/><circle cx="61" cy="64" r="1.4"/><circle cx="70" cy="61" r="1.6"/><circle cx="77" cy="60" r="1"/><circle cx="58" cy="58" r="1"/></g><path d="M51 42.5 l4 46" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/>`,
  // fľaštička s gumovým kvapkadlom + odmerka so stupnicou a kvapka, ktorá padá
  f:`${tien(46,40)}<path d="M23 4 h14 v8 a7 7 0 0 1 -14 0z" fill="#111827"/><path d="M23 4 h14 v8 a7 7 0 0 1 -14 0z" fill="url(#${id}b)"/><rect x="21" y="17" width="18" height="10" rx="2" fill="#374151"/><g stroke="#000" stroke-opacity=".35" stroke-width=".7">${[0,1,2,3,4].map(i=>`<path d="M${23+i*3.5} 18v8"/>`).join("")}</g>
   <path d="M17 27 h26 q5 0 5 6 v48 a8 8 0 0 1 -8 8 h-20 a8 8 0 0 1 -8 -8 v-48 q0 -6 5 -6z" fill="${c}"/><path d="M17 27 h26 q5 0 5 6 v48 a8 8 0 0 1 -8 8 h-20 a8 8 0 0 1 -8 -8 v-48 q0 -6 5 -6z" fill="url(#${id}b)"/>${lesk(15,34,46,3)}
   <rect x="12" y="45" width="36" height="28" fill="#fff" opacity=".95"/>${T(30,56,31)}${riadky(18,63,24)}${maly(30,69.5,"30 ml")}
   <path d="M57 58 h30 l-3 31 h-24z" fill="url(#${id}s)" stroke="#e2e8f0" stroke-opacity=".8" stroke-width="1.2"/><path d="M58.4 70 h27.2 l-1.9 19 h-21.4z" fill="url(#${id}t)"/><ellipse cx="72" cy="70" rx="13.6" ry="1.4" fill="#fff" opacity=".35"/>
   <g stroke="#fff" stroke-opacity=".85" stroke-width=".9">${[64,70,76,82].map(y=>`<path d="M${80+(y-58)*.1} ${y}h4"/>`).join("")}</g>${maly(77,64,"10",'#e2e8f0',3.4)}${maly(77,76,"5",'#e2e8f0',3.4)}
   <path d="M72 46 q-3 5 0 7 q3 -2 0 -7z" fill="${x}"/><circle cx="71.2" cy="51.5" r=".6" fill="#fff" opacity=".8"/>`,
  // fľaša s nápojom (vidno hladinu) + pohár s penou a odleskom
  l:`${tien(46,40)}<rect x="22" y="4" width="15" height="9" rx="2" fill="${c}"/><g stroke="#000" stroke-opacity=".3" stroke-width=".7">${[0,1,2,3].map(i=>`<path d="M${24.5+i*3.3} 5v7"/>`).join("")}</g>
   <path d="M24 13 h11 v8 l9 11 v51 a6 6 0 0 1 -6 6 h-17 a6 6 0 0 1 -6 -6 v-51 l9 -11z" fill="url(#${id}s)" stroke="#e2e8f0" stroke-opacity=".6"/><path d="M16.5 36 h27 v47 a5.5 5.5 0 0 1 -5.5 5.5 h-16 a5.5 5.5 0 0 1 -5.5 -5.5z" fill="url(#${id}t)"/>${lesk(19,32,48,2.5)}
   <rect x="16" y="50" width="28" height="24" fill="#fff" opacity=".95"/>${T(30,59,23)}${riadky(20,66,20)}${maly(30,71,"500 ml")}
   <path d="M55 46 h32 l-3.5 43 h-25z" fill="url(#${id}s)" stroke="#e2e8f0" stroke-opacity=".8" stroke-width="1.2"/><path d="M56.5 57 h29 l-2.6 31.5 h-23.8z" fill="url(#${id}t)"/><ellipse cx="71" cy="57" rx="14.5" ry="1.8" fill="#fff" opacity=".3"/>
   <path d="M57 46.5 l3.5 42" stroke="#fff" stroke-opacity=".5" stroke-width="1.5"/>`}[b]||"";
 return `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">${defs}${g}</svg>`}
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
function suppList(q=""){q=q.trim();const L=hFilter(SUPL.map((s,ix)=>({...s,ix})),q,s=>s.n+" "+s.k+" "+s.o+" "+s.t); // aj s preklepmi a synonymami (hFilter v mobile.js)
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
