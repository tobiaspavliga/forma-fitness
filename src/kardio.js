/* ============================================================
   KARDIO – aktivity, ktoré sa dajú pridať do splitu aj do tréningu ako cvik,
   a odhad spálených kalórií (tréning aj kardio idú do „spálené“ v Strave).
   Zápis: [názov, MET ľahko, MET stredne, MET naplno, vzdialenosť áno/nie, krátky popis].
   MET = koľkokrát viac energie ako v pokoji – orientačné hodnoty podľa
   Compendium of Physical Activities (Ainsworth a kol., 2011/2024). Veľký zoznam aktivít pre Stravu: aktivity.js.
   Načítava sa hneď po cviky.js (MU v mobile.js už pozná KARDIO).
   ============================================================ */
const KARDIO=[
 ["Beh vonku",7,9.8,11.8,1,"Behanie po ceste, v parku alebo na dráhe"],
 ["Beh na páse",7,9,11.5,1,"Bežiaci pás – rýchlosť a sklon si nastavíš"],
 ["Chôdza",3,3.8,5,1,"Svižná chôdza vonku alebo na páse"],
 ["Chôdza do kopca na páse",5,6.5,8,1,"Pás so sklonom 8–15 % (napr. „12-3-30“)"],
 ["Rotoped",4.8,6.8,8.8,1,"Stacionárny bicykel vo fitku"],
 ["Spinning",6.8,8.5,10.8,0,"Skupinová hodina na spinningových bicykloch"],
 ["Bicykel vonku",5.8,8,10,1,"Cyklistika po ceste alebo v teréne"],
 ["Eliptický trenažér",4.5,5.5,7,1,"Orbitrek – šetrný ku kolenám"],
 ["Veslovací trenažér",4.8,7,8.5,1,"Veslo – zapája nohy, chrbát aj ruky"],
 ["Stepper / schody",6.5,8.8,10,0,"Stairmaster alebo schodisko"],
 ["Air bike",6,8.5,12,0,"Bicykel s ventilátorom a pohyblivými rukoväťami (assault bike)"],
 ["SkiErg",6,8,10,1,"Trenažér na ťahy ako pri bežkovaní"],
 ["Švihadlo",8.3,11.8,12.3,0,"Skákanie cez švihadlo"],
 ["HIIT / intervaly",4.3,8,10,0,"Krátke intenzívne úseky striedané s oddychom"],
 ["Kruhový tréning",4.3,6,8,0,"Viac cvikov za sebou s minimom oddychu"],
 ["Battle ropes",6,8,10.3,0,"Vlnenie ťažkými lanami"],
 ["Tlačenie saní",6,8,10,0,"Sled push – tlačenie saní so záťažou"],
 ["Plyometria / skoky",6,8,9,0,"Skoky na debnu, výskoky, odrazy"],
 ["Box – vrece",5.5,7.8,9,0,"Údery do boxovacieho vreca"],
 ["Plávanie",5.8,8.3,9.8,1,"Plávanie v bazéne"],
 ["Aerobik",5,7.3,8.5,0,"Skupinová hodina aerobiku alebo step aerobiku"],
 ["Zumba",5.5,6.5,8.8,0,"Tanečná fitness hodina"],
 ["Turistika",5.3,6.5,7.8,1,"Chôdza po horách s prevýšením"],
 ["Nordic walking",4.8,5.7,6.8,1,"Chôdza s palicami"],
 ["Inline korčule",7.5,9.8,12.5,1,"Korčuľovanie na kolieskových korčuliach"],
 ["Bežky",6.8,9,12.5,1,"Bežecké lyžovanie"],
 ["Futbal",7,8,10,0,"Rekreačný futbal alebo zápas"],
 ["Basketbal",6,6.5,8,0,"Streľba na kôš alebo zápas"],
 ["Tenis",5,7.3,8,0,"Štvorhra až dvojhra"],
 ["Squash",7.3,9.5,12,0,"Rýchla raketová hra v hale"],
 ["Bedminton",5.5,7,8,0,"Rekreačne alebo súťažne"],
 ["Volejbal",3,4,6,0,"Rekreačný alebo plážový volejbal"],
 ["Lezenie / bouldering",5.8,7.5,8,0,"Lezecká stena alebo boulder"],
 ["Joga",2.5,3,4,0,"Joga – od pokojnej po power jogu"],
 ["Strečing / mobilita",2.3,2.5,3,0,"Naťahovanie a mobilita kĺbov"]];
const INT=["Ľahko","Stredne","Naplno"]; // intenzita kardia
/* Kardio je: 1) cvik zo zoznamu hore, 2) šport alebo stroj z veľkého zoznamu AKT (aktivity.js) – aj podľa iného názvu
   („treadmill“, „bežecký pás“), 3) vlastné kardio (DB.lib s partiou „Kardio“). Také cviky majú čas a nastavenia, nikdy kg, opakovania ani RIR. */
const kBez=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").trim();
const KSLOVA=[[/treadmill|be(zeck|ziac)\w* pas/,"Bežiaci pás"],[/stairmaster|stepmill|schodisk\w* stroj/,"Stairmaster (schody)"],[/rotoped|stacionarn\w* bic/,"Rotoped"],[/elipt|orbitr|crosstrain/,"Eliptický trenažér"],
 [/veslova\w* (trenaz|stroj)|rowerg|concept ?2|rowing machine/,"Veslovací trenažér"],[/air ?bike|assault/,"Air bike"],[/ski ?erg/,"SkiErg"],[/svihadl|jump rope/,"Švihadlo"]];
// šport áno; domáce práce, zamestnanie a posilňovanie (tam dávajú zmysel série) nie
const K_NIE=/^(Domácnosť|Záhrada|Práca)/,K_SILA=/^(Posilňovanie|Kulturistický|Silový|Vzpieranie|Kalistenika|Cvičenie s|Kettlebell|Brušáky|Elektrostim)/;
const kSport=a=>!K_NIE.test(a.c)&&!K_SILA.test(a.n);
let kMena=null;const kMemo={};
function kNajdi(n){if(n in kMemo)return kMemo[n];
 if(!kMena){kMena=new Map();const L=AKT.filter(kSport);L.forEach(a=>kMena.set(kBez(a.n),a));L.forEach(a=>a.s.split(",").map(kBez).forEach(s=>s&&!kMena.has(s)&&kMena.set(s,a)))}
 const q=kBez(n),r=KSLOVA.find(([re])=>re.test(q));return kMemo[n]=LIB.some(l=>l[0]==n)?null:kMena.get(q)||(r?aktF(r[1]):null)}
function kardio(n){const k=KARDIO.find(k=>k[0]==n);if(k)return k;if(!n)return;
 const a=kNajdi(n);if(a){const M=a.M;return[n,M[0],M.length==2?(M[0]+M[1])/2:M.at(M.length>>1),M.at(-1),0,a.c]}
 if(typeof DB!="undefined"&&DB.lib?.some(l=>l[0]==n&&l[1]=="Kardio"))return[n,4.5,6.5,9,0,"Vlastné kardio"]}
const isK=n=>!!kardio(n);

/* ---------- kalórie ----------
   Údaje o mne: váha (posledný zápis), výška, vek, pohlavie – chýbajúce nahradí priemer. */
const ja=()=>({w:+(DB.wt.at(-1)?.[1])||75,h:+DB.me.h||178,a:+DB.me.age||25,z:DB.me.sex=="z"});
// bazálny metabolizmus (Mifflin-St Jeor), kcal za deň
const bmr=()=>{const{w,h,a,z}=ja();return 10*w+6.25*h-5*a+(z?-161:5)};
/* Spotreba kyslíka (ml O₂ na kg za minútu) → kcal. Pokojová časť (3,5 ml) je priemer ľudí, preto ju nahradíme vlastným
   pokojovým výdajom z váhy, výšky, veku a pohlavia; energia samotného pohybu rastie s váhou (1 liter O₂ ≈ 5 kcal). */
function kcalO2(vo2,min){return Math.round(((vo2-3.5)*.005*ja().w+bmr()/1440)*min)}
// bez tepu: MET × 3,5 = spotreba kyslíka pri aktivite
const kcalMET=(met,min)=>kcalO2(met*3.5,min);
/* S tepom (hodinky): rovnica Keytel a kol. (2005) – z priemerného tepu, váhy, veku a pohlavia. */
function kcalHR(bpm,min){const{w,a,z}=ja();
 const zaMin=z?(-20.4022+.4472*bpm-.1263*w+.074*a)/4.184:(-55.0969+.6309*bpm+.1988*w+.2017*a)/4.184;
 return Math.max(0,Math.round(zaMin*min))}
// kardio cvik v tréningu: minúty × MET podľa intenzity
const kMin=e=>parseFloat(e.min)||0;
/* keď je zadaná rýchlosť, sklon, vzdialenosť alebo prevýšenie, ráta sa presnejšie – rovnako ako v Strave (aktivity.js) */
const KAKT={"Beh vonku":"Beh","Beh na páse":"Bežiaci pás","Chôdza do kopca na páse":"Bežiaci pás","Bicykel vonku":"Bicykel (cesta)","Plávanie":"Plávanie – kraul","Stepper / schody":"Stairmaster (schody)"};
const kAkt=n=>aktF(KAKT[n]||n)||kNajdi(n);
const kPol=n=>{const a=kAkt(n);return a?aktPol(a):[]}; // políčka kardia v tréningu
const kPres=e=>{const x=akX(e);return kPol(e.n).some(p=>x[p]>0&&p!="skl")}; // zadal niečo, z čoho sa dá rátať presnejšie?
const K_SK={skl:"Sklon",m:"Prevýšenie",W:"Výkon",kg:"Batoh",po:"Poschodia",sk:"Skoky"}; // kratší názov políčka na karte
const kNaz=p=>K_SK[p]||AKT_P[p][0],kJed=p=>p=="m"?"m ↑":AKT_P[p][1];
const kCis=v=>String(v??"").replace(".",","); // 5.5 → „5,5“ do políčka
// prázdne políčka doplní sivými hodnotami (minulý tréning alebo nastavenie v tréningu)
const kPln=e=>{const o={...e,min:e.min||e.ph?.[0]||""};for(const p of kPol(e.n))o[p]=e[p]||(p=="km"?e.ph?.[1]:e.pk?.[p])||"";return o};
// „20 min · 6 km/h · sklon 5 %“ – do zoznamu, súhrnu aj do Stravy
const kTxt=o=>[(+o.min||20)+" min",...kPol(o.n).filter(p=>cis(o[p])>0).map(p=>{const v=String(o[p]).replace(".",",");
 return p=="skl"?"sklon "+v+" %":p=="m"?"+"+v+" m":p=="kg"?"batoh "+v+" kg":p=="sk"?v+" skokov/min":v+" "+AKT_P[p][1]})].join(" · ");
const kcalK=e=>{const k=kardio(e.n),min=kMin(e);if(!k||!min)return 0;const a=kAkt(e.n),x=akX({...e,min});
 return a&&kPres(e)?kcalAkt(a,{...x,beh:e.n=="Beh na páse"&&x.kmh>6||undefined}).k:kcalMET(k[1+(e.int??1)],min)};
const MET_SILA=5; // silový tréning so sériami a oddychmi (Compendium: 3,5 mierne – 6 intenzívne)

/* ---------- detail kardia (namiesto animovanej postavičky pri silových cvikoch) ---------- */
// animácia kardia: aktivita → vzor pohybu v POHYB (cviky-popis.js)
const KANIM={"Beh vonku":"run","Beh na páse":"runt","Chôdza":"walk","Chôdza do kopca na páse":"walkt","Rotoped":"bike","Spinning":"spin","Bicykel vonku":"bikeo",
 "Eliptický trenažér":"ellip","Veslovací trenažér":"rower","Stepper / schody":"stair","Air bike":"airbike","SkiErg":"skierg","Švihadlo":"rope","HIIT / intervaly":"jacks",
 "Kruhový tréning":"thruster","Battle ropes":"battle","Tlačenie saní":"sled","Plyometria / skoky":"bjump","Box – vrece":"boxbag","Plávanie":"swim","Aerobik":"aero","Zumba":"zumba",
 "Turistika":"hike","Nordic walking":"nwalk","Inline korčule":"inline","Bežky":"xc","Futbal":"futbal","Basketbal":"basket","Tenis":"tenis","Squash":"squash","Bedminton":"badm",
 "Volejbal":"volley","Lezenie / bouldering":"climb","Joga":"joga","Strečing / mobilita":"stretch"};
// šport bez vlastnej animácie ukáže len svoju ikonu
const kVzor=x=>{const a=kAkt(x);return KANIM[x]||KANIM[Object.keys(KAKT).find(k=>KAKT[k]==a?.n)]||KANIM[a?.n]||{w:"walk",r:"run",p:"runt",b:"bikeo"}[a?.typ]};
function kSvg(x){const P=POHYB[kVzor(x)];if(!P)return `<div style="font-size:64px;text-align:center;padding:24px 0">${kAkt(x)?.e||"🏃"}</div>`;return cvKresli(P,P.pr??"","Ako vyzerá: "+x)}
function kHTML(x){const k=kardio(x);
 return `<div class="card cvan">${kSvg(x)}</div><div class="card"><h2 style="margin:0 0 2px">${esc(x)}</h2><div class="mu sm">Kardio · zapisuješ čas${kPol(x).map(p=>", "+kNaz(p).toLowerCase()).join("")}</div>
  <p class="sm" style="margin:10px 0 0">${esc(k[5])}</p></div>
 <div class="lab">Koľko spáliš za 30 minút</div><div class="grp">${INT.filter((_,i)=>!i||k[1+i]!=k[i]).map((t,i)=>`<div class="rw"><div><b>${t}</b><div class="mu sm">MET ${String(k[1+i]).replace(".",",")}</div></div><b>≈ ${kcalMET(k[1+i],30)} kcal</b></div>`).join("")}</div>
 <div class="mu sm" style="margin:8px 4px">Odhad podľa tvojej váhy, výšky, veku a pohlavia (MET hodnoty z Compendium of Physical Activities). S hodinkami sa ráta z tepu.</div>`}
