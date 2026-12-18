/* ============================================================
   SUPLEMENTY – databáza bežných doplnkov výživy s odporúčaným denným dávkovaním.
   Dávky sú orientačné pre dospelých podľa odporúčaní EFSA (horné bezpečné limity)
   a ISSN (Medzinárodná spoločnosť pre športovú výživu). Nie je to lekárska rada.
   Obrázky: vlastné ilustrácie balení v SVG (supSvg) – bez cudzích fotiek, fungujú aj bez internetu.
   V Strave sa pri každom suplemente len odfajkne, či si ho dnes užil (DB.supps[i].done).
   Načítava sa po strava.js (používa VIEWS, ACT, fimg, nrm).
   ============================================================ */
/* vlastná ilustrácia balenia (SVG, bez cudzích obrázkov): dóza, fľaštička kapsúl/tabliet, olejové kapsuly, tuba, kvapky.
   Na obale je krátky nápis (D3, Mg, Ω-3…) – písmo sa zmenší podľa dĺžky, na svetlej farbe je tmavé. */
function supSvg(b,c,l){
 const sv=t=>t.replace(/[&<>]/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[x]));
 const svetla=h=>{const n=parseInt(h.slice(1),16);return((n>>16)*299+((n>>8)&255)*587+(n&255)*114)/1000>170};
 const fs=l.length<=2?22:l.length<=4?16:l.length<=6?12.5:10;
 // nápis na bielom štítku vo farbe balenia (svetlé balenie → tmavý nápis)
 const T=(y,f=fs,farba=svetla(c)?"#1f2937":c)=>`<text x="50" y="${y}" text-anchor="middle" dominant-baseline="central" font-size="${f}" font-weight="800" fill="${farba}" font-family="Arial,Helvetica,sans-serif">${sv(l)}</text>`;
 const tien=`<ellipse cx="50" cy="93" rx="30" ry="3.5" fill="rgba(0,0,0,.35)"/>`;
 const g={
  p:`<rect x="22" y="16" width="56" height="13" rx="4" fill="#111827"/><rect x="18" y="27" width="64" height="64" rx="11" fill="${c}"/><rect x="18" y="45" width="64" height="28" fill="#fff" opacity=".93"/>${T(59)}`,
  k:`<rect x="35" y="10" width="30" height="15" rx="4" fill="#e5e7eb"/><rect x="38" y="23" width="24" height="6" fill="#cbd5e1"/><rect x="26" y="28" width="48" height="63" rx="11" fill="${c}"/><rect x="26" y="45" width="48" height="27" fill="#fff" opacity=".93"/>${T(58.5,Math.min(fs,14))}<g transform="rotate(-35 72 82)"><rect x="60" y="77" width="12" height="10" rx="5" fill="#fff"/><rect x="66" y="77" width="12" height="10" rx="5" fill="${c}"/><rect x="66" y="77" width="6" height="10" fill="${c}"/></g>`,
  t:`<rect x="35" y="10" width="30" height="15" rx="4" fill="${c}"/><rect x="38" y="23" width="24" height="6" fill="#cbd5e1"/><rect x="26" y="28" width="48" height="63" rx="11" fill="#f1f5f9"/><rect x="26" y="45" width="48" height="27" fill="${c}"/>${T(58.5,Math.min(fs,14),svetla(c)?"#1f2937":"#fff")}<circle cx="72" cy="84" r="8" fill="#fff" stroke="#cbd5e1"/><path d="M66 84h12" stroke="#cbd5e1" stroke-width="1.5"/>`,
  o:`<rect x="35" y="10" width="30" height="15" rx="4" fill="#111827"/><rect x="26" y="25" width="48" height="66" rx="11" fill="#7c2d12"/><rect x="26" y="43" width="48" height="29" fill="#fff" opacity=".93"/>${T(57.5,Math.min(fs,14),svetla(c)?"#92400e":c)}<ellipse cx="71" cy="83" rx="11" ry="7" fill="${c}"/><ellipse cx="68" cy="81" rx="4" ry="2" fill="#fff" opacity=".55"/>`,
  e:`<rect x="33" y="8" width="34" height="13" rx="4" fill="#fff"/><rect x="33" y="19" width="34" height="72" rx="6" fill="${c}"/><rect x="33" y="40" width="34" height="30" fill="#fff" opacity=".93"/>${T(55,Math.min(fs,13))}<g fill="rgba(255,255,255,.55)"><circle cx="42" cy="80" r="2"/><circle cx="52" cy="84" r="1.6"/><circle cx="58" cy="78" r="2.2"/><circle cx="46" cy="30" r="1.8"/><circle cx="56" cy="27" r="1.4"/></g>`,
  f:`<rect x="42" y="6" width="16" height="16" rx="8" fill="#111827"/><rect x="40" y="20" width="20" height="10" rx="2" fill="#1f2937"/><rect x="28" y="29" width="44" height="62" rx="12" fill="${c}"/><rect x="28" y="47" width="44" height="26" fill="#fff" opacity=".93"/>${T(60,Math.min(fs,13),svetla(c)?"#1f2937":c)}`}[b]||"";
 return `<svg viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">${tien}${g}</svg>`}
/* [názov (bežný, ako ho ľudia volajú), odporúčaná denná dávka, kedy, poznámka, balenie, farba, nápis na obale, ďalšie slová na hľadanie]
   balenie: p = dóza s práškom, k = fľaštička kapsúl, t = fľaštička tabliet, o = olejové kapsuly, e = tuba šumivých tabliet, f = kvapky */
const SUPL=[
 ["Kreatín","3–5 g","Denne, kedykoľvek","Viac sily pri krátkych intenzívnych sériách. Netreba nasycovaciu fázu.","p","#2563eb","Kreatín","kreatín monohydrát creatine"],
 ["Proteín","25–30 g","Po tréningu alebo medzi jedlami","Doplní bielkoviny, keď ich nezješ dosť zo stravy.","p","#0e7490","Whey","srvátkový proteín srvátka whey"],
 ["Kazeín","30–40 g","Pred spaním","Pomaly sa vstrebáva – bielkoviny počas noci.","p","#4338ca","Kazeín","proteín kazeín casein"],
 ["Rastlinný proteín","25–30 g","Po tréningu","Hrachový / ryžový – vhodný pre vegánov a pri laktóze.","p","#15803d","Vegan","proteín rastlinný vegan hrachový"],
 ["Gainer","1 dávka (~100 g)","Medzi jedlami","Veľa kalórií pre priberanie – zapíš si ho aj do stravy.","p","#b45309","Gainer","mass priberanie"],
 ["Vitamín D","1000–2000 IU","Ráno s jedlom","Hlavne v zime. Bezpečný limit EFSA: 4000 IU denne.","o","#f59e0b","D3","vitamín d3 cholekalciferol"],
 ["Vitamín C","200–500 mg","Ráno","Imunita, tvorba kolagénu. Viac ako 1000 mg denne nemá zmysel.","e","#f97316","C","askorbová"],
 ["Horčík","250 mg","Večer","Svaly a nervy, menej kŕčov. Z doplnkov max. 250 mg denne (EFSA).","t","#7c3aed","Mg","magnézium magnesium"],
 ["Zinok","10–15 mg","Večer, nie spolu s vápnikom","Imunita a hormóny. Max. 25 mg denne.","t","#64748b","Zn","zinc"],
 ["Omega-3","1–2 g (250–500 mg EPA+DHA)","S jedlom","Srdce, mozog, zápaly. Keď nejete rybu 2× týždenne.","o","#0284c7","Ω-3","rybí olej omega 3 epa dha"],
 ["Multivitamín","1 tableta","Ráno s jedlom","Poistka pri jednotvárnej strave.","t","#db2777","Multi","vitamíny"],
 ["Vitamín B12","25–100 µg","Ráno","Dôležitý hlavne pre vegánov a vegetariánov.","t","#dc2626","B12","kobalamín"],
 ["B-komplex","1 tableta","Ráno s jedlom","Energetický metabolizmus.","t","#ea580c","B","vitamíny b"],
 ["Vitamín K2","100 µg","S jedlom, spolu s D3","Vápnik do kostí, nie do ciev.","o","#16a34a","K2","mk-7"],
 ["Kyselina listová","400 µg","Ráno","Krvotvorba a delenie buniek.","t","#65a30d","B9","folát"],
 ["Železo","14 mg","Nalačno s vitamínom C","Len pri zistenom nedostatku (krvný test).","t","#991b1b","Fe","iron"],
 ["Vápnik","500 mg","S jedlom","Keď nepiješ mlieko a nejete mliečne výrobky. Nie spolu so zinkom a železom.","t","#94a3b8","Ca","kalcium calcium"],
 ["Selén","55 µg","S jedlom","Štítna žľaza a antioxidant. Max. 255 µg denne.","t","#0f766e","Se","selenium"],
 ["Beta-alanín","3,2–6,4 g","Rozdelené do 2–4 dávok","Vytrvalosť v sériách 1–4 min. Mravčenie kože je neškodné.","p","#e11d48","β-Ala","beta alanin"],
 ["Citrulín","6–8 g","30–60 min pred tréningom","Lepšie prekrvenie a „pump“.","p","#be123c","Citrulín","citrulín malát pump"],
 ["Kofeín","100–200 mg","30–60 min pred tréningom","Zarátaj si ho aj do denného limitu kofeínu. Nie večer.","t","#422006","Kofeín","kofeín tablety caffeine"],
 ["Predtréningovka","1 dávka","20–30 min pred tréningom","Obsahuje kofeín – sleduj denný limit.","p","#c026d3","Pre","pre-workout booster"],
 ["BCAA","5–10 g","Počas tréningu","Pri dostatku bielkovín zo stravy zbytočné.","p","#0891b2","BCAA","aminokyseliny"],
 ["EAA","10 g","Počas alebo po tréningu","Všetkých 9 esenciálnych aminokyselín.","p","#0d9488","EAA","esenciálne aminokyseliny"],
 ["Glutamín","5 g","Po tréningu","Črevá a regenerácia.","p","#6366f1","Glutamín","l-glutamín"],
 ["HMB","3 g","Rozdelené do 3 dávok","Ochrana svalov pri chudnutí a začiatočníkoch.","k","#1d4ed8","HMB",""],
 ["ZMA","1 dávka","Pred spaním, nalačno","Zinok + horčík + vitamín B6.","k","#312e81","ZMA","zinok horčík b6"],
 ["Kolagén","10 g","Ráno, s vitamínom C","Kĺby, šľachy, pokožka.","p","#f472b6","Kolagén","collagen kĺby"],
 ["Glukozamín","1500 mg","S jedlom","Kĺbová chrupavka.","t","#0369a1","Gluko","kĺby"],
 ["Elektrolyty","1 dávka do 500 ml vody","Počas dlhého tréningu","Sodík, draslík, horčík – keď sa veľa potíš.","e","#06b6d4","Na K","ióny iontový nápoj"],
 ["L-karnitín","1–2 g","S jedlom","Prenos tukov do mitochondrií.","f","#9333ea","Karnitín","karnitín carnitine"],
 ["Taurín","1–3 g","Pred tréningom","Často v energetických nápojoch.","k","#0ea5e9","Taurín","taurine"],
 ["L-arginín","3–6 g","Pred tréningom","Prekrvenie (citrulín funguje lepšie).","k","#b91c1c","Arginín","arginín"],
 ["Koenzým Q10","100–200 mg","S jedlom","Energia v bunkách, srdce.","o","#d97706","Q10","ubichinón"],
 ["Ashwagandha","300–600 mg extraktu","Večer","Stres a spánok. Nie pre tehotné.","k","#78350f","Ashwa","stres spánok"],
 ["Melatonín","0,5–1 mg","30 min pred spaním","Len krátkodobo (jet lag, posun spánku).","f","#1e3a8a","Mela","spánok"],
 ["Kurkumín","500–1000 mg","S jedlom a čiernym korením","Proti zápalom.","k","#ca8a04","Kurkuma","kurkuma"],
 ["Probiotiká","1 kapsula","Ráno nalačno","Črevná mikroflóra, po antibiotikách.","k","#059669","Bio","črevá probiotikum"],
 ["Psyllium","5–10 g","S veľkým pohárom vody","Trávenie a sýtosť.","p","#a16207","Psyllium","vláknina"],
 ["Spirulina","3–5 g","Ráno","Riasa s bielkovinami a železom.","t","#166534","Spirulina","riasa chlorella"],
 // ďalšie bežné suplementy (dávky a limity podľa EFSA a ISSN)
 ["Vitamín A","700–900 µg","Ráno s jedlom","Zrak a imunita. Max. 3000 µg denne, tehotné len po porade s lekárom.","o","#f59e0b","A","retinol"],
 ["Vitamín E","12–15 mg","S jedlom","Antioxidant. Max. 300 mg denne.","o","#eab308","E","tokoferol"],
 ["Vitamín B6","1,5–2 mg","Ráno","Nervy a bielkoviny. Max. 12 mg denne.","t","#f97316","B6","pyridoxín"],
 ["Biotín","50 µg","Ráno","Vlasy a nechty – pomôže len pri nedostatku. Pred krvným testom vynechaj.","t","#ec4899","B7","vlasy nechty"],
 ["Jód","150 µg","Ráno","Štítna žľaza. Max. 600 µg denne.","f","#7e22ce","I","jod"],
 ["Draslík","do 1000 mg","S jedlom","Lepšie z ovocia a zeleniny. Pri chorobách obličiek len po porade s lekárom.","t","#ea580c","K","kálium potassium"],
 ["Chróm","40 µg","S jedlom","Metabolizmus cukrov.","t","#475569","Cr","chrom"],
 ["Kyselina hyalurónová","120–240 mg","Ráno","Kĺby a pokožka.","k","#38bdf8","HA","hyaluron kĺby pokožka"],
 ["MSM","1,5–3 g","S jedlom","Kĺby a šľachy.","p","#64748b","MSM","metylsulfonylmetán kĺby"],
 ["Luteín","10 mg","S jedlom s tukom","Zrak (sietnica).","o","#ca8a04","Luteín","oči zrak zeaxantín"],
 ["Ginkgo biloba","120–240 mg extraktu","Ráno","Prekrvenie a pamäť. Nie s liekmi na riedenie krvi.","t","#4d7c0f","Ginkgo","pamäť"],
 ["Ženšeň","200–400 mg extraktu","Ráno","Energia a únava. Nie večer.","k","#9a3412","Ženšeň","ginseng"],
 ["Maca","1,5–3 g","Ráno","Energia a libido.","p","#a16207","Maca",""],
 ["Kotvičník","250–750 mg","Ráno","Libido. Testosterón u zdravých mužov nezvyšuje.","k","#65a30d","Tribulus","tribulus"],
 ["Rhodiola","200–400 mg","Ráno","Stres a únava.","k","#be185d","Rhodiola","rozchodnica"],
 ["L-teanín","100–200 mg","Kedykoľvek, aj s kofeínom","Pokoj bez ospalosti.","k","#22c55e","Teanín","teanín"],
 ["Glycín","3 g","Pred spaním","Kvalita spánku.","p","#3b82f6","Glycín","spánok"],
 ["CLA","3 g","S jedlom","Účinok na tuk je malý.","o","#f43f5e","CLA","chudnutie"],
 ["Zelený čaj","250–500 mg extraktu","S jedlom, nie nalačno","Obsahuje kofeín. Max. 800 mg EGCG denne (EFSA).","k","#16a34a","Green","egcg extrakt"],
 ["L-tyrozín","0,5–2 g","Pred tréningom","Sústredenie pri strese a nedostatku spánku.","k","#7c2d12","Tyrozín","tyrozín"],
 ["Kyselina alfa-lipoová","300–600 mg","Nalačno","Antioxidant, citlivosť na inzulín.","k","#d946ef","ALA","ala"],
 ["NAC","600 mg","Ráno","Antioxidant (glutatión).","k","#0f766e","NAC","acetylcysteín"],
 ["Betaín","2,5 g","Pred tréningom","Sila a výkon – výsledky štúdií sú zmiešané.","p","#7c3aed","Betaín","tmg"],
 ["Cviklová šťava","70–140 ml koncentrátu","2–3 h pred tréningom","Nitráty – vytrvalosť a prekrvenie.","f","#9f1239","Cvikla","nitráty repa"],
 ["Sóda bikarbóna","0,2–0,3 g/kg","1–3 h pred tréningom","Výkon pri záťaži 1–7 min. Môže spôsobiť tráviace ťažkosti.","p","#e2e8f0","NaHCO₃","bikarbonát jedlá sóda"]
].map(([n,d,t,o,b,c,l,k])=>({n,d,t,o,b,c,l,k,e:"💊",svg:supSvg(b,c,l)}));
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
