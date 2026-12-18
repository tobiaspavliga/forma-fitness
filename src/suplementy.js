/* ============================================================
   SUPLEMENTY – databáza bežných doplnkov výživy s odporúčaným denným dávkovaním.
   Dávky sú orientačné pre dospelých podľa odporúčaní EFSA (horné bezpečné limity)
   a ISSN (Medzinárodná spoločnosť pre športovú výživu). Nie je to lekárska rada.
   Obrázky: Wikipédia / Wikimedia Commons (voľné licencie) – adresy v POBR,
   pole „w“ = názov článku na anglickej Wikipédii (vyrába node scripts/obrazky.js).
   V Strave sa pri každom suplemente len odfajkne, či si ho dnes užil (DB.supps[i].done).
   Načítava sa po strava.js (používa VIEWS, ACT, fimg, nrm).
   ============================================================ */
/* [názov, odporúčaná denná dávka, kedy, poznámka (o), obrázok (w): článok Wikipédie alebo „File:…“ = fotka z Wikimedia Commons] */
const SUPL=[
 ["Kreatín monohydrát","3–5 g","Denne, kedykoľvek","Viac sily pri krátkych intenzívnych sériách. Netreba nasycovaciu fázu.","File:Creatine monohydrate powder.jpg"],
 ["Proteín (srvátka)","25–30 g","Po tréningu alebo medzi jedlami","Doplní bielkoviny, keď ich nezješ dosť zo stravy.","File:Protein shake.jpg"],
 ["Proteín (kazeín)","30–40 g","Pred spaním","Pomaly sa vstrebáva – bielkoviny počas noci.","File:Organiccaseinproteinbag.jpg"],
 ["Proteín (rastlinný)","25–30 g","Po tréningu","Hrachový / ryžový – vhodný pre vegánov a pri laktóze.","File:Chocolate Pea Protein Powder.jpg"],
 ["Gainer","1 dávka (~100 g)","Medzi jedlami","Veľa kalórií pre priberanie – zapíš si ho aj do stravy.","File:Bodybuilding supplement high protein drink mix 700g.jpg"],
 ["Vitamín D3","1000–2000 IU","Ráno s jedlom","Hlavne v zime. Bezpečný limit EFSA: 4000 IU denne.","Cholecalciferol"],
 ["Vitamín C","200–500 mg","Ráno","Imunita, tvorba kolagénu. Viac ako 1000 mg denne nemá zmysel.","File:Vitamin C supplements 1.jpg"],
 ["Horčík","250 mg","Večer","Svaly a nervy, menej kŕčov. Z doplnkov max. 250 mg denne (EFSA).","File:2023 Magne-B6 Max (suplement diety).jpg"],
 ["Zinok","10–15 mg","Večer, nie spolu s vápnikom","Imunita a hormóny. Max. 25 mg denne.","File:HMB Bern zinc tablet.jpg"],
 ["Omega-3 (rybí olej)","1–2 g (250–500 mg EPA+DHA)","S jedlom","Srdce, mozog, zápaly. Keď nejete rybu 2× týždenne.","File:Omega 3 Fish oil softgel capsules.jpg"],
 ["Multivitamín","1 tableta","Ráno s jedlom","Poistka pri jednotvárnej strave.","File:Multivitamins complete a to z 250 tablets.jpg"],
 ["Vitamín B12","25–100 µg","Ráno","Dôležitý hlavne pre vegánov a vegetariánov.","File:Mecobalamin tablets.jpg"],
 ["B-komplex","1 tableta","Ráno s jedlom","Energetický metabolizmus.","File:B vitamin supplement tablets.jpg"],
 ["Vitamín K2","100 µg","S jedlom, spolu s D3","Vápnik do kostí, nie do ciev.","Vitamin K2"],
 ["Kyselina listová","400 µg","Ráno","Krvotvorba a delenie buniek.","File:Prenatal vitamin tablets.jpg"],
 ["Železo","14 mg","Nalačno s vitamínom C","Len pri zistenom nedostatku (krvný test).","Iron supplement"],
 ["Vápnik","500 mg","S jedlom","Keď nepiješ mlieko a nejete mliečne výrobky. Nie spolu so zinkom a železom.","File:Calcium-Tablets-2007.jpg"],
 ["Selén","55 µg","S jedlom","Štítna žľaza a antioxidant. Max. 255 µg denne.","Selenium"],
 ["Beta-alanín","3,2–6,4 g","Rozdelené do 2–4 dávok","Vytrvalosť v sériách 1–4 min. Mravčenie kože je neškodné.","Beta-Alanine"],
 ["Citrulín malát","6–8 g","30–60 min pred tréningom","Lepšie prekrvenie a „pump“.","Citrulline"],
 ["Kofeín (tablety)","100–200 mg","30–60 min pred tréningom","Zarátaj si ho aj do denného limitu kofeínu. Nie večer.","File:Caffeine USP.jpg"],
 ["Predtréningovka","1 dávka","20–30 min pred tréningom","Obsahuje kofeín – sleduj denný limit.","File:Ryse Pre-Workout.jpg"],
 ["BCAA","5–10 g","Počas tréningu","Pri dostatku bielkovín zo stravy zbytočné.","Branched-chain amino acid"],
 ["EAA (esenciálne aminokyseliny)","10 g","Počas alebo po tréningu","Všetkých 9 esenciálnych aminokyselín.","File:Essential amino complex pills.jpg"],
 ["L-glutamín","5 g","Po tréningu","Črevá a regenerácia.","Glutamine"],
 ["HMB","3 g","Rozdelené do 3 dávok","Ochrana svalov pri chudnutí a začiatočníkoch.","File:Calcium β-hydroxy β-methylbutyrate monohydrate.jpg"],
 ["ZMA","1 dávka","Pred spaním, nalačno","Zinok + horčík + vitamín B6.","Zinc gluconate"],
 ["Kolagén","10 g","Ráno, s vitamínom C","Kĺby, šľachy, pokožka.","File:COLLAGEN PROTIEN.png"],
 ["Glukozamín","1500 mg","S jedlom","Kĺbová chrupavka.","Glucosamine"],
 ["Elektrolyty","1 dávka do 500 ml vody","Počas dlhého tréningu","Sodík, draslík, horčík – keď sa veľa potíš.","Effervescent tablet"],
 ["L-karnitín","1–2 g","S jedlom","Prenos tukov do mitochondrií.","Carnitine"],
 ["Taurín","1–3 g","Pred tréningom","Často v energetických nápojoch.","Taurine"],
 ["L-arginín","3–6 g","Pred tréningom","Prekrvenie (citrulín funguje lepšie).","Arginine"],
 ["Koenzým Q10","100–200 mg","S jedlom","Energia v bunkách, srdce.","Coenzyme Q10"],
 ["Ashwagandha","300–600 mg extraktu","Večer","Stres a spánok. Nie pre tehotné.","File:Ashwagandha Powder and Root on Spoons - 50191697031.jpg"],
 ["Melatonín","0,5–1 mg","30 min pred spaním","Len krátkodobo (jet lag, posun spánku).","File:Walgreens Melatonin.jpg"],
 ["Kurkumín","500–1000 mg","S jedlom a čiernym korením","Proti zápalom.","Curcumin"],
 ["Probiotiká","1 kapsula","Ráno nalačno","Črevná mikroflóra, po antibiotikách.","File:Probiotic with FOS.jpg"],
 ["Psyllium (vláknina)","5–10 g","S veľkým pohárom vody","Trávenie a sýtosť.","File:Psyllium seed husks.JPG"],
 ["Spirulina","3–5 g","Ráno","Riasa s bielkovinami a železom.","File:Spirulina Tablets.jpg"]
].map(([n,d,t,o,w])=>({n,d,t,o,w,e:"💊"}));
const supF=x=>SUPL.find(s=>s.n==x.n)||{e:"💊"};    // obrázok/údaje suplementu podľa názvu (aj pre staršie záznamy)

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
const suppHTML=()=>`<div class="lab">Suplementy</div><div class="grp">${DB.supps.map((x,i)=>`<div class="rw fr"><button class="frb" data-a="go" data-v="supdet" data-i="${i}" aria-label="Detail: ${esc(x.n)}">${fimg(supF(x),"fth sup")}<div style="flex:1;min-width:0"><b>${esc(x.n)}</b></div></button>
 <button class="tk ${x.done?"on":""}" data-a="take" data-i="${i}" role="checkbox" aria-checked="${!!x.done}" aria-label="Dnes užité: ${esc(x.n)}">✓</button></div>`).join("")}
 <button class="rw spadd" data-a="go" data-v="suppick" data-i=""><span class="spl">＋</span><b>Pridať suplement</b></button></div>`;

/* zoznam na výber (hľadanie bez diakritiky aj v poznámke, napr. „spanok“) */
function suppList(q=""){q=nrm(q.trim());const L=SUPL.map((s,ix)=>({...s,ix})).filter(s=>!q||nrm(s.n+" "+s.o+" "+s.t).includes(q));
 const has=n=>DB.supps.some(x=>x.n==n);
 return `<div class="grp">${L.map(s=>`<div class="rw fr"><button class="frb" data-a="go" data-v="supinfo" data-i="${s.ix}" aria-label="Viac o: ${esc(s.n)}">${fimg(s,"fth sup")}<div style="flex:1;min-width:0"><b>${esc(s.n)}</b></div></button>
  ${has(s.n)?'<span class="tk on" aria-label="Už pridané">✓</span>':`<button class="btn g sm2" data-a="suppick" data-i="${s.ix}" aria-label="Pridať ${esc(s.n)}">＋</button>`}</div>`).join("")
  ||'<div class="rw mu">V databáze nie je – pridaj ho ako vlastný nižšie.</div>'}</div>`}

/* popis suplementu z databázy (odporúčaná dávka, kedy, na čo je) */
const supInfoH=s=>s?.o?`<div class="lab">O suplemente</div><div class="card sm">${esc(s.o)}<div class="mu" style="margin-top:8px">Odporúčaná denná dávka: <b style="color:var(--tx)">${esc(s.d)}</b> · ${esc(s.t)}</div></div>`:"";
Object.assign(VIEWS,{
 supinfo:i=>{const s=SUPL[+i];if(!s)return{t:"Suplement",h:""};const has=DB.supps.some(x=>x.n==s.n);
  return{t:s.n,h:`<div class="fhero">${fimg(s,"fbig")}</div><h2 style="margin:12px 0 2px">${esc(s.n)}</h2>${supInfoH(s)}
   ${has?'<div class="card sm" style="text-align:center">✓ Už ho máš v Strave</div>':`<button class="btn big" style="width:100%;margin-top:14px" data-a="suppick" data-i="${i}">＋ Pridať do Stravy</button>`}`}},
 // môj suplement: koľko beriem (číslo + jednotka), kedy, popis
 supdet:i=>{const x=DB.supps[+i];if(!x){setTimeout(()=>popN(1));return{t:"Suplement",h:""}}const{q,u}=supMn(x),s=supF(x);
  return{t:x.n,h:`<div class="fhero">${fimg(s,"fbig")}</div><h2 style="margin:12px 0 2px">${esc(x.n)}</h2>
   <div class="lab">Koľko beriem</div><div class="card"><div class="mnp"><button class="ib" data-a="supK" data-i="${i}|-1" aria-label="Menej">−</button>
    <label class="wi"><input id="supq" data-sup="${i}" inputmode="decimal" value="${String(q).replace(".",",")}" aria-label="Množstvo"></label><button class="ib" data-a="supK" data-i="${i}|1" aria-label="Viac">＋</button></div>
    <div class="chips" style="margin:10px 0 0">${SUP_J.map(j=>`<button class="btn ${j==u?"":"g"}" data-a="supJ" data-i="${i}|${j}">${j}</button>`).join("")}</div></div>
   <div class="lab">Kedy</div><input id="supt" data-sup="${i}" value="${esc(x.t||"")}" placeholder="napr. ráno, po tréningu, 08:00" aria-label="Kedy">
   ${supInfoH(s)}
   <button class="btn g big dng" style="width:100%;margin-top:14px" data-a="supZmaz" data-i="${i}">Odstrániť zo Stravy</button>`}},
 suppick:()=>({t:"Pridať suplement",h:`<input id="sq" placeholder="Hľadať (napr. kreatín, spánok, kĺby)…" style="margin-bottom:10px">
  <div id="sql">${suppList()}</div>
  <div class="lab">Vlastný suplement</div><div class="card"><div class="row" style="gap:6px"><input id="sn" placeholder="Názov"><input id="sd" placeholder="Dávka" style="width:96px"></div><div class="row" style="gap:6px;margin-top:6px"><input id="sh" placeholder="Kedy (napr. ráno)"><button class="btn" data-a="suppadd">Pridať</button></div></div>
  <p class="mu sm snote">Dávky sú orientačné pre dospelých (EFSA, ISSN). Ak máš menej ako 18 rokov, berieš lieky alebo máš zdravotné problémy, poraď sa s lekárom. Obrázky: Wikipédia / Wikimedia Commons.</p>`})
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
