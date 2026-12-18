/* ============================================================
   SILA PARTIÍ (Progres) – ktorá časť tela je najsilnejšia
   Postava sa farbí podľa sily (čím silnejšia partia, tým tmavšia) a okno silPartie ukáže poradie.

   Kilá z rôznych cvikov sa nedajú porovnať priamo: 40 kg jednoručky na benchi sú ťažšie než 80 kg os.
   Preto má každý cvik svoju náročnosť a výkon sa prepočíta na percentá:
     1. odhad maxima na 1 opakovanie (Epley) z najlepšej série – DB.rek[cvik] = [kg, opakovania],
     2. delené silnou hodnotou pre ten istý cvik, moju váhu a pohlavie (= 100 %).
   100 % pri benchi, drepe a mŕtvom ťahu = 90. percentil súťažiacich (z 10 silových trojbojárov je lepší 1):
   van den Hoek a kol. 2024, 809 986 výkonov. Ostatné cviky sú podiel z týchto troch (SIL_T).
   Z merania je jednoručkový bench (−17 %) a multipress (−3 %) – Saeterbakken a kol. 2011 – a biceps s osou (asi
   tretina benchu) – Wong a kol. 2013. Zvyšok tabuľky je náš odhad, preto je výsledok orientačný.
   Partia má toľko, koľko jej najlepší cvik. Načíta sa po progres.js a svaly-analytika.js.
   ============================================================ */
// násobok telesnej váhy na 90. percentile [muži, ženy]: b = bench, s = drep, d = mŕtvy ťah
const SIL_REF={b:[1.95,1.35],s:[2.83,2.26],d:[3.25,2.66]};
/* Názov cviku:ku ktorému zdvihu|vybavenie (písmená ako EQ v cviky.js) a podiel. Jednoručky, kettlebell a jedna kladka = váha v JEDNEJ ruke.
   *f/k = cvik s vlastnou váhou: dvíhaš f × telesná váha (+ záťaž, − dopomoc);  #n = cvik na opakovania, n = 100 % */
const SIL_T=Object.fromEntries(`
Incline Bench Press:b|B.8 D.35 S.78 M.85
Incline Chest Press:b|M.85 P.85
Incline Chest Fly:b|D.19 C.14 M.66
Low-to-High Cable Fly:b|C.12
Incline Squeeze Press:b|D.27
Landmine Press:b|L.45
Reverse Grip Bench Press:b|B.85 D.34
Decline Push-Up:b|W*.74/1
Guillotine Press:b|B.75 S.73
Bench Press:b|B1 D.415 S.97 M1
Decline Bench Press:b|B1.05 D.43 S1.02 M1.05
Chest Press:b|M1 C.35
Chest Fly:b|D.22 C.17 M.72
Decline Chest Fly:b|D.22
Pec Deck:b|M.72
Cable Crossover:b|C.2
High-to-Low Cable Fly:b|C.2
Chest Dip:b|W*1/1.25
Push-Up:b|W*.64/1
Wide Push-Up:b|W*.64/1
Deficit Push-Up:b|W*.64/.95
Archer Push-Up:b|W*.64/.7
Floor Press:b|B.9 D.38
Pullover:b|D.35 C.35
Hex Press:b|D.3
Svend Press:b|P.15
Paused Bench Press:b|B.95
Spoto Press:b|B.93
Larsen Press:b|B.92
Overhead Press:b|B.62 D.26 S.65 M.7
Seated Shoulder Press:b|B.65 D.28 M.72
Shoulder Press:b|M.72 P.7
Arnold Press:b|D.23
Push Press:b|B.78 D.32
Z Press:b|B.5 D.2
Behind-the-Neck Press:b|B.55 S.57
Lateral Raise:b|D.14 C.09 M.47
Lean-Away Lateral Raise:b|D.12 C.09
Seated Lateral Raise:b|D.12
Front Raise:b|D.13 C.13 B.24 P.22
Rear Delt Fly:b|D.14 C.09 M.57
Reverse Pec Deck:b|M.57
Face Pull:b|C.36
Rear Delt Row:b|D.22 C.2
Upright Row:b|B.45 D.19 C.42 E.43
Y Raise:b|D.08 C.07
Cuban Press:b|D.11
Bradford Press:b|B.42
Handstand Push-Up:b|W*.95/.8
Pike Push-Up:b|W*.7/.8
External Rotation:b|C.11 D.09
Landmine Lateral Raise:b|L.14
Pull-Up:b|W*1/1.05
Chin-Up:b|W*1/1.08
Neutral Grip Pull-Up:b|W*1/1.08
Wide Grip Pull-Up:b|W*1/1
Lat Pulldown:b|C.85 M.9
Close Grip Lat Pulldown:b|C.85
Neutral Grip Lat Pulldown:b|C.87
Reverse Grip Lat Pulldown:b|C.83
Single Arm Lat Pulldown:b|C.42
Straight Arm Pulldown:b|C.42
Bent Over Row:b|B.85 D.38 S.85
Pendlay Row:b|B.8
Yates Row:b|B.95
Seated Row:b|C.9 M.95
Wide Grip Seated Row:b|C.8
Chest Supported Row:b|D.34 M.85
T-Bar Row:b|L.85 M.9
Chest Supported T-Bar Row:b|M.85
Single Arm Row:b|D.45 C.42
Kroc Row:b|D.5
Meadows Row:b|L.4
Seal Row:b|B.72 D.32
Inverted Row:b|W*.6/.8
High Row:b|M.95
Low Row:b|M.95
Renegade Row:b|D.25
Pullover Machine:b|M.7
Deadlift:d|B1 T1.05 D.35
Sumo Deadlift:d|B1
Deficit Deadlift:d|B.9
Rack Pull:d|B1.2
Back Extension:d|W*.5/.35 M.45
Reverse Hyperextension:d|M.45
Jefferson Curl:d|B.2 D.09
Shrug:d|B.85 D.3 S.85 M.85 C.5 T.9
Behind-the-Back Shrug:d|B.7 S.7
Snatch Grip High Pull:d|B.5
Bicep Curl:b|B.48 D.2 C.46 M.48 E.48
Hammer Curl:b|D.23 C.48
Cross Body Hammer Curl:b|D.23
Preacher Curl:b|E.42 D.18 M.44 C.4
Incline Curl:b|D.17
Concentration Curl:b|D.17
Spider Curl:b|D.16 E.38
Bayesian Curl:b|C.17
Drag Curl:b|B.42
Reverse Curl:b|B.34 E.34 C.31
Zottman Curl:b|D.14
High Cable Curl:b|C.17
21s:b|B.34 E.34
Waiter Curl:b|D.24
Machine Curl:b|M.48
Rope Pushdown:b|C.4
Bar Pushdown:b|C.46
Reverse Grip Pushdown:b|C.35
Single Arm Pushdown:b|C.17
Overhead Triceps Extension:b|D.29 C.37 E.4 M.46
Skull Crusher:b|E.46 B.46 D.18
Close Grip Bench Press:b|B.88 S.86
JM Press:b|B.55 S.55
Triceps Dip:b|W*1/1.25
Bench Dip:b|W*.5/.75
Triceps Kickback:b|D.1 C.1
Diamond Push-Up:b|W*.64/.9
Tate Press:b|D.15
Triceps Extension:b|M.46
Cross Body Triceps Extension:b|C.14
Dip Machine:b|M1
Katana Extension:b|C.13
Crunch:b|W#60 V.35 M.55
Cable Crunch:b|C.6
Hanging Leg Raise:b|W#25
Hanging Knee Raise:b|W#35
Lying Leg Raise:b|W#45
Captain's Chair Leg Raise:b|M#35
Toes to Bar:b|W#20
Ab Wheel Rollout:b|W#25
Russian Twist:b|D.25 P.25 W#80
Bicycle Crunch:b|W#80
Sit-Up:b|W#60 V.35
Decline Sit-Up:b|W#40 V.35
V-Up:b|W#40
Reverse Crunch:b|W#45
Oblique Crunch:b|W#60
Dragon Flag:b|W#12
Pallof Press:b|C.25
Woodchopper:b|C.35 D.2
Side Bend:b|D.35 C.4
Torso Rotation:b|M.55
Ab Crunch Machine:b|M.6
Suitcase Carry:b|D.45 K.45
Landmine Rotation:b|L.3
Squat:s|B1 S1 D.22
Front Squat:s|B.82 S.85 K.2
Goblet Squat:s|D.35 K.35
Hack Squat:s|M1.15 B.75
Box Squat:s|B.95
Pause Squat:s|B.92
Zercher Squat:s|B.75
Overhead Squat:s|B.6
Safety Bar Squat:s|B.92
Belt Squat:s|M1
Pendulum Squat:s|M.8
V-Squat:s|M1.2
Leg Press:s|M2
Single Leg Press:s|M.95
Leg Extension:s|M.65
Single Leg Extension:s|M.32
Bulgarian Split Squat:s|D.2 B.5 S.5 K.2
Split Squat:s|D.21 B.55 S.55
Lunge:s|D.2 B.55 S.55
Walking Lunge:s|D.2 B.5
Reverse Lunge:s|D.2 B.55 S.55
Step-Up:s|D.19 B.5
Pistol Squat:s|W*.85/.65
Jump Squat:s|B.4
Romanian Deadlift:d|B.8 D.3 S.8 K.3
Stiff Leg Deadlift:d|B.75 D.28
Single Leg Romanian Deadlift:d|D.18 K.18
Good Morning:d|B.45 S.45
Lying Leg Curl:s|M.45
Seated Leg Curl:s|M.5
Standing Leg Curl:s|M.23 C.12
Nordic Curl:s|W#12
Glute Ham Raise:s|M#20
Kettlebell Swing:d|K.25
Hip Thrust:d|B1.05 M1.05 S1.05 D.35
Single Leg Hip Thrust:d|D.2
Glute Bridge:d|B1.05 D.35
Glute Kickback:s|C.15 M.4
Cable Pull-Through:d|C.35
Frog Pump:d|D.25
Hip Abduction:s|M.65 C.1
Hip Adduction:s|M.65 C.1
Cossack Squat:s|D.15 K.15
Sumo Squat:s|D.4 K.4
Standing Calf Raise:s|M1 S.95 D.3 B.9
Seated Calf Raise:s|M.6 D.25
Calf Press:s|M1.6
Donkey Calf Raise:s|M1
Single Leg Calf Raise:s|D.25
Tibialis Raise:s|M.2
Wrist Curl:b|B.48 D.2 C.46
Reverse Wrist Curl:b|B.26 D.11
Farmer's Walk:b|D.5 T1.5 K.5
Plate Pinch:b|P.2
Wrist Roller:b|P.1
`.trim().split("\n").map(r=>{const[n,z]=r.split(":"),[l,t]=z.split("|"),o={};
 for(const c of t.split(" ")){const q=c.slice(1);o[EQ[c[0]]]=q[0]=="*"?{f:+q.slice(1).split("/")[0],k:+q.split("/")[1]}:q[0]=="#"?{n:+q.slice(1)}:{k:+q}}
 for(const v of["Weighted","Assisted"])if(o.Bodyweight?.f&&!o[v])o[v]=o.Bodyweight; // opasok so záťažou a dopomoc = tá istá náročnosť
 return[n,{l,o}]}));
// náročnosť cviku {l: zdvih, k, f, n} alebo undefined (kardio, výdrže, gumy a vlastné cviky sa porovnať nedajú)
function silNar(x){if(isK(x))return;const I=cvInfo(x),T=SIL_T[I.b],c=T?.o[I.eq||"Bodyweight"];return c&&{...c,l:T.l,as:I.eq=="Assisted",ch:/Walk|Carry/.test(I.b)}}
/* 100 % v kg pre moju váhu. Sila nerastie rovno s váhou, ale asi s jej 2/3 mocninou (ťažší človek zdvihne viac kíl,
   ale menší násobok seba) – násobky z tabuľky platia pri 80 kg (muži) a 65 kg (ženy). */
const sil100=l=>{const{w,z}=ja(),b=z?65:80;return SIL_REF[l][z?1:0]*b*(w/b)**(2/3)};
// maximum na 1 opakovanie: Epley; nad 12 opakovaní rastie pomalšie (vzorec tam nadhodnocuje)
const silMax=(kg,r)=>r>12?kg*(1+(12+(Math.min(r,40)-12)/2)/30):e1rm(kg,r);
// výkon série v % (kg = zapísaná váha, r = opakovania)
function silPct(x,kg,r){const c=silNar(x);if(!c||!(r>0))return 0;
 if(c.n)return Math.round(r/c.n*100);
 const zat=c.f?c.f*ja().w+(c.as?-1:1)*kg:kg;                         // skutočne dvíhaná záťaž
 return zat>0?Math.round(silMax(zat,c.ch?1:r)/(c.k*sil100(c.l))*100):0} // chôdza so záťažou: „opakovania“ sú kroky, neráta sa

/* ---------- rekordy ----------
   DB.log sa každý deň vynuluje a DB.prev drží len posledný tréning, preto si najlepšiu sériu každého cviku pamätáme zvlášť. */
DB.rek??={};
function rekZapis(){const skus=(x,kg,r)=>{const p=silPct(x,kg,r),s=DB.rek[x];
  if(p>0&&p<=200&&(!s||p>silPct(x,s[0],s[1])))DB.rek[x]=[kg,r]}; // nad 200 % = preklep v zápise
 for(const x in DB.log)DB.log[x].forEach(s=>skus(x,+s[0]||0,+s[1]));
 for(const x in DB.prev)DB.prev[x].forEach(s=>skus(x,+s[0]||0,+s[1]));
 for(const x in DB.sess)DB.sess[x].forEach(s=>+s[1]>0&&skus(x,+s[1],1))}
save=(s0=>function(){try{rekZapis()}catch(e){}return s0.apply(this,arguments)})(save);

/* ---------- poradie ---------- */
// ukážka (vymyslený Marek) má skutočné čísla len pri troch cvikoch – doplníme pár ďalších
const SIL_DEMO={"Šikmý bench":[60,8],"Tlaky na ramená":[20,10],"Biceps":[14,10],"Francúzsky tlak":[30,10],"Cable Crunch (Cable)":[35,12],"Wrist Curl (Dumbbell)":[10,15],"Zhyby":[0,9]};
const silCviky=()=>Object.entries({...(DB.demo?SIL_DEMO:{}),...DB.rek}).map(([x,[kg,r]])=>({x,kg,r,p:silPct(x,kg,r),z:zasah(x)})).filter(c=>c.p>0).sort((a,b)=>b.p-a.p);
/* partia = jej najlepší priamy cvik; keď žiadny nemá, odhad z cviku, kde aspoň z polovice pomáha (bench → triceps), o 10 % nižší */
function silPoradie(){rekZapis();const C=silCviky();
 return PARTIE.map(m=>{const pr=C.filter(c=>c.z[m]>=1),po=C.filter(c=>c.z[m]>=.5&&c.z[m]<1),L=pr.length?pr:po;
  return{m,L,od:!pr.length&&po.length>0,p:pr.length?pr[0].p:po.length?Math.round(po[0].p*.9):0}}).sort((a,b)=>b.p-a.p)}
const SIL_U=[[90,"Elita"],[70,"Veľmi silný"],[50,"Pokročilý"],[30,"Mierne pokročilý"],[0,"Začiatočník"]];
const silUr=p=>SIL_U.find(u=>p>=u[0])[1];
/* farba: porovnáva moje partie medzi sebou – najsilnejšia je najtmavšia (#0799a5), najslabšia najsvetlejšia.
   Rozdiel sa delí aspoň 20 %, aby pri vyrovnanom tele nevyzeral malý rozdiel ako veľký. */
function silFarba(R){const P=R.filter(r=>r.p).map(r=>r.p),mx=Math.max(...P),d=Math.max(20,mx-Math.min(...P));
 const f=Object.fromEntries(R.map(r=>[r.m,r.p?pcol(Math.round(100-(mx-r.p)/d*88)):""]));return m=>f[m]}
const silSeria=c=>{const n=silNar(c.x);return n.n||n.f&&!c.kg?c.r+" opak.":(n.f&&!n.as?"+":n.as?"−":"")+wt(c.kg)+" × "+c.r};
const silLeg=`<div class="silg"><span>slabšia</span><i style="background:linear-gradient(90deg,${[12,40,70,100].map(pcol).join(",")})"></i><span>silnejšia</span></div>`;
const silMiesto=i=>["🥇","🥈","🥉"][i]||i+1+".";

const silPartieKarta=()=>{const R=silPoradie(),T=R.filter(r=>r.p);
 return `<div class="card">${grH("Sila partií","","silPartie")}<div class="gk" data-a="go" data-v="silPartie" data-i="" style="margin-top:8px">${bodyZ(silFarba(R))}${T.length?silLeg:""}</div>
 ${T.length?`<div class="sil3">${T.slice(0,3).map((r,i)=>`<div><span class="mu sm">${silMiesto(i)} ${r.p} %</span><b>${r.m}</b></div>`).join("")}</div>`:`<div class="mu sm">Zatiaľ žiadne výkony – odcvič prvý tréning a tu uvidíš, ktorá partia je najsilnejšia.</div>`}</div>`};

let SILO="";                                                          // rozbalená partia
VIEWS.silPartie=()=>{const R=silPoradie(),T=R.filter(r=>r.p),f=silFarba(R),C=silCviky(),N=R.filter(r=>!r.p),sl=T.at(-1),tip=T.length>1&&tipCviky(sl.m,1)[0];
 const neda=Object.keys(DB.sess).filter(x=>!isK(x)&&!silNar(x));
 return{t:"Sila partií",h:`<div class="card">${bodyZ(f)}${T.length?silLeg:""}</div>
 ${T.length?`<div class="lab">Poradie partií</div><div class="grp">${T.map((r,i)=>`<button class="rw" style="display:block" data-a="silO" data-i="${r.m}" aria-expanded="${SILO==r.m}">
  <div class="row"><b><span class="silm">${silMiesto(i)}</span>${r.m}</b><span class="sm"><span class="mu">${silUr(r.p)}</span> · <b>${r.p} %</b></span></div>
  <div class="bar" style="margin:7px 0 5px"><b style="width:${Math.min(100,r.p)}%;background:${f(r.m)}"></b></div>
  ${(SILO==r.m?r.L:r.L.slice(0,1)).map(c=>`<div class="row mu sm"><span>${esc(c.x)}</span><span>${silSeria(c)}${SILO==r.m?` · ${c.p} %`:""}</span></div>`).join("")}
  ${r.od?`<div class="mu sm">odhad z cviku, kde partia len pomáha</div>`:""}</button>`).join("")}</div>`:`<div class="card"><b>Zatiaľ žiadne výkony</b><div class="mu sm">Odcvič tréning s váhami alebo zapíš rekord v karte Sila.</div></div>`}
 ${N.length?`<div class="card"><div class="mu sm up">Zatiaľ bez zápisu</div><div style="margin-top:4px">${N.map(r=>r.m).join(", ")}</div></div>`:""}
 ${tip?`<div class="card"><div class="mu sm up">Najslabšia partia</div><b>${sl.m}</b><div class="mu sm" style="margin:2px 0 8px">Skús pridať cvik:</div><button class="lnk2" style="text-align:left" data-a="cvOpen" data-i="${esc(tip[0])}"><b>${esc(tip[0])}</b></button></div>`:""}
 ${C.length?`<div class="lab">Tvoje cviky podľa náročnosti</div><div class="grp">${C.map((c,i)=>`<button class="rw" data-a="cvOpen" data-i="${esc(c.x)}"><span class="stx"><b>${i+1}. ${esc(c.x)}</b><span class="mu sm">${silSeria(c)}</span></span><b>${c.p} %</b></button>`).join("")}</div>`:""}
 ${neda.length?`<div class="mu sm" style="margin:0 4px 10px">Neporovnané (vlastné cviky a cviky bez kíl): ${neda.map(esc).join(", ")}</div>`:""}
 <div class="card"><b>Ako sa to počíta</b><p class="mu sm" style="margin:6px 0 0">Každý cvik má inú náročnosť, preto sa kilá prepočítajú na percentá podľa cviku, vybavenia, tvojej váhy a pohlavia. Jednoručkový bench s menšou váhou tak môže mať viac percent ako bench s osou.</p>
  <p class="mu sm" style="margin:8px 0 0">100 % = úroveň, ktorú prekoná 1 z 10 súťažných silových trojbojárov (van den Hoek a kol. 2024). Jednoručky sa rátajú ako váha jednej činky. Pri ostatných cvikoch je náročnosť odhad a stroje sa medzi fitkami líšia – ber to orientačne.</p></div>`}};
ACT.silO=m=>{SILO=SILO==m?"":m;render()};
