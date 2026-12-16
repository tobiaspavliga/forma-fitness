/* ============================================================
   HODINKY A NÁRAMKY cez Health Connect (Android)
   Náramok → jeho appka (Samsung Health, Fitbit, Garmin…) → Health Connect v telefóne → NEXUS.
   NEXUS len číta, nič nezapisuje. Plugin @capgo/capacitor-health (PL.Health), len v nainštalovanej appke.
   Čo s údajmi robíme:
   • tréningy z hodiniek → spálené kalórie v Strave (DB.act so značkou zid = id záznamu)
   • tep počas tréningu zapísaného v NEXUS → presnejšie kalórie (kcalHR), priemerný a najvyšší tep v DB.tren
   • spánok → návyk „Spánok“ (DB.spanok), ručný zápis má prednosť
   • kroky a denný výdaj → len informácia. K limitu kalórií sa NEpripočítavajú: bežný pohyb už je v dennom cieli
     (aktivita v tdeeOf), inak by sa počítal dvakrát.
   DB.zdr = {d: deň, kr: kroky, kc: aktívne kcal, hr: [tep, čas], cas: posledné načítanie, sp: {deň: spánok z hodiniek},
             x: [odstránené záznamy], st: staršie tréningy na doplnenie do kalendára} – ostáva len v telefóne (cloud.js ho vynechá).
   Načíta sa po native.js, navyky.js a aktivity.js.
   ============================================================ */
const ZDP=window.Capacitor?.getPlatform?.()=="android"?PL.Health:null;
const ZD_CO=["workouts","heartRate","calories","totalCalories","distance","steps","sleep"]; // o čo žiadame (len čítanie)
const ZD={bez:false,t:0,stav:"",chyba:""};      // bez = práve načítava, t = kedy naposledy, stav = "" | ok | chyba | nie (Health Connect chýba)
DB.zdr??={};if(!ST.w3){ST.watch=false;ST.w3=1} // stará simulácia hodiniek sa jednorazovo vypne
// typ tréningu z Health Connect → aktivita v NEXUS (aktivity.js)
const ZD_TYP={running:"Beh",runningTreadmill:"Bežiaci pás",walking:"Chôdza",hiking:"Turistika",cycling:"Bicykel (cesta)",bikingStationary:"Rotoped",
 strengthTraining:"Posilňovanie",weightlifting:"Posilňovanie",calisthenics:"Kalistenika",bootCamp:"Bootcamp",crossTraining:"HIIT / intervaly",exerciseClass:"Skupinová fitness hodina",
 elliptical:"Eliptický trenažér",rowingMachine:"Veslovací trenažér",rowing:"Veslovanie na vode",stairClimbing:"Schody – chôdza hore",stairClimbingMachine:"Stairmaster (schody)",
 swimmingPool:"Plávanie rekreačné",swimmingOpenWater:"Plávanie v otvorenej vode",waterPolo:"Vodné pólo",surfing:"Surfovanie",paddling:"Kajak",sailing:"Plachtenie",scubaDiving:"Potápanie s prístrojom",
 soccer:"Futbal",basketball:"Basketbal",volleyball:"Volejbal",handball:"Hádzaná",rugby:"Rugby",americanFootball:"Americký futbal",baseball:"Bejzbal / softbal",softball:"Bejzbal / softbal",cricket:"Kriket",frisbeedisc:"Frisbee",
 tennis:"Tenis – dvojhra",tableTennis:"Stolný tenis",badminton:"Bedminton",squash:"Squash",racquetball:"Racquetball",boxing:"Box – vrece",martialArts:"MMA",
 iceHockey:"Ľadový hokej",iceSkating:"Korčuľovanie na ľade",skating:"Inline korčule",skiing:"Lyžovanie (zjazdové)",snowboarding:"Snowboard",snowshoeing:"Snežnice",
 dancing:"Tanec",yoga:"Joga",pilates:"Pilates",stretching:"Strečing / mobilita",guidedBreathing:"Dychové cvičenia / meditácia"};
const zdMeno=w=>ZD_TYP[w.workoutType]||"Tréning z hodiniek";
// pokojné činnosti a chôdza nie sú „odcvičený deň“ v kalendári
const ZD_POKOJ=["walking","stretching","guidedBreathing"];

/* ---------- výpočty (bez telefónu, dajú sa skúšať samostatne) ---------- */
const zdMs=x=>+new Date(x);
// koľko z kratšieho tréningu sa prekrýva s druhým (0–1)
const zdPrekryv=(a,b)=>{const p=Math.min(a[1],b[1])-Math.max(a[0],b[0]);return p<=0?0:p/Math.max(1,Math.min(a[1]-a[0],b[1]-b[0]))};
// ten istý tréning zapísaný dvoma appkami (Samsung Health aj Strava) → nechaj ten s kalóriami, potom dlhší
function zdBezDvojic(L){const V=[];
 for(const w of [...L].sort((a,b)=>(b.totalEnergyBurned>0)-(a.totalEnergyBurned>0)||b.duration-a.duration))
  if(!V.some(v=>zdPrekryv([zdMs(v.startDate),zdMs(v.endDate)],[zdMs(w.startDate),zdMs(w.endDate)])>.5))V.push(w);
 return V.sort((a,b)=>zdMs(a.startDate)-zdMs(b.startDate))}
/* tep z tréningu: najprv priemer za každú minútu, až potom celkový – hodinky merajú nerovnomerne.
   Keď je tep známy v menej ako polovici minút, priemer by klamal → nič. */
function zdTep(S,t0,t1){const M={};let mx=0;
 for(const s of S){const t=zdMs(s.startDate),v=+s.value;if(t<t0||t>t1||!(v>30&&v<240))continue;(M[Math.floor((t-t0)/6e4)]??=[]).push(v);mx=Math.max(mx,v)}
 const P=Object.values(M).map(a=>a.reduce((x,y)=>x+y,0)/a.length),min=(t1-t0)/6e4;
 return P.length>=5&&P.length>=min/2?{avg:Math.round(P.reduce((a,b)=>a+b,0)/P.length),max:Math.round(mx)}:null}
// spánok podľa dňa prebudenia: hodiny bez bdenia; dve appky s tou istou nocou sa nesčítajú (platí tá s dlhším záznamom)
function zdSpanok(S){const D={};
 for(const s of S){const k=isoOf(new Date(s.endDate)),F=(s.stages||[]).filter(f=>f.stage!="awake");
  const m=F.length?F.reduce((a,f)=>a+f.durationMinutes,0):+s.value||0;((D[k]??={})[s.sourceId||""]??=[]).push(m)}
 return Object.fromEntries(Object.entries(D).map(([k,Z])=>[k,Math.round(Math.max(...Object.values(Z).map(L=>L.reduce((a,b)=>a+b,0)))/60*100)/100]).filter(([,h])=>h>=1&&h<=16))}
// spánok do návykov; čo si človek zapísal sám, neprepíše
function zdSpanokZapis(D){const Z=DB.zdr.sp??={};let n=0;
 for(const k in D){if(DB.spanok[k]!=null&&DB.spanok[k]!==Z[k])continue;if(DB.spanok[k]!==D[k])n++;DB.spanok[k]=Z[k]=D[k]}
 for(const k in Z)if(k<isoOf(new Date(TD-40*864e5)))delete Z[k];return n}
// kalórie tréningu z hodiniek: ich vlastný údaj, inak z tepu, inak odhad podľa aktivity
function zdKcal(w,tep){const min=Math.round(w.duration/60);if(w.totalEnergyBurned>0)return Math.round(w.totalEnergyBurned);
 if(tep)return kcalHR(tep.avg,min);const a=aktF(zdMeno(w));return a?kcalAkt(a,{min,km:(w.totalDistance||0)/1000||""}).k:kcalMET(4,min)}

/* dnešné tréningy z hodiniek → DB.act. Tréning, ktorý je už zapísaný v NEXUS (prekrýva sa, alebo rovnakú aktivitu
   si zapísal ručne), sa nepridá druhýkrát. Záznamy so zid sa zakaždým poskladajú nanovo (hodinky ich môžu opraviť). */
function zdAkt(L){const nase=DB.tren.filter(t=>t.t).map(t=>t.t).concat(DB.wo?[[DB.wo.t0,Date.now()]]:[]),rucne=DB.act.filter(a=>!a.zid),X=DB.zdr.x||[];
 const N=L.filter(w=>w.duration>=300&&!X.includes(w.platformId)&&!nase.some(t=>zdPrekryv(t,[zdMs(w.startDate),zdMs(w.endDate)])>.5)&&!rucne.some(a=>a.t==null&&a.n.split(" · ")[0]==zdMeno(w)))
  .map(w=>({n:zdMeno(w)+" · "+Math.round(w.duration/60)+" min",k:zdKcal(w,w.tep),zid:w.platformId,...(w.tep?{hr:w.tep.avg}:{})}));
 DB.act.splice(0,DB.act.length,...rucne,...N)}
/* tréning uložený v NEXUS skôr, než hodinky poslali tep: doplní sa tep a kalórie sa prerátajú
   (záznamy v DB.act s rovnakým začiatkom t sa zmenia v pomere, aby sedel nový súčet) */
function zdDopln(t,tep,w){const k=w?.totalEnergyBurned>0?Math.round(w.totalEnergyBurned):tep?kcalHR(tep.avg,t.m):0;if(!k)return false;
 if(tep){t.hr=tep.avg;t.hm=tep.max}t.kc=k;
 const A=DB.act.filter(a=>a.t===t.t[0]),s=A.reduce((a,x)=>a+x.k,0);A.forEach(a=>a.k=Math.round(s?a.k/s*k:k/A.length));return true}

/* ---------- čítanie z telefónu ---------- */
const zdOd=()=>{const d=new Date();d.setHours(0,0,0,0);return d};
const zdVz=async(dataType,a,b,limit)=>(await ZDP.readSamples({dataType,startDate:new Date(a).toISOString(),endDate:new Date(b).toISOString(),limit})).samples||[];
const zdSuc=async(dataType,a,b)=>((await ZDP.queryAggregated({dataType,startDate:new Date(a).toISOString(),endDate:new Date(b).toISOString(),bucket:"day",aggregation:"sum"})).samples||[]).reduce((x,s)=>x+s.value,0);
const zdTr=async(a,b,limit=50)=>zdBezDvojic((await ZDP.queryWorkouts({startDate:new Date(a).toISOString(),endDate:new Date(b).toISOString(),limit})).workouts||[]);
/* načíta všetko naraz; čo nie je povolené alebo zlyhá, sa vynechá. Najviac raz za minútu (Health Connect má limit čítaní). */
async function zdNacitaj(hned){if(!ZDP||!ST.watch||window.ONB||ZD.bez||!hned&&Date.now()-ZD.t<6e4)return;
 ZD.bez=true;ZD.t=Date.now();
 try{const P=(await ZDP.checkAuthorization({read:ZD_CO,write:[]})).readAuthorized||[];
  if(!P.length){ST.watch=false;ZD.stav="";save();return zdKresli()} // povolenia zrušené v nastaveniach telefónu
  let zle=0;const skus=async(p,f)=>{if(!P.includes(p))return null;try{return await f()}catch(e){zle++;console.warn("NEXUS zdravie:",p,e?.message||e);return null}};
  denKontrola(true);const od=+zdOd(),ted=Date.now();
  const kr=await skus("steps",()=>zdSuc("steps",od,ted)),kc=await skus("calories",()=>zdSuc("calories",od,ted)),
   sp=await skus("sleep",()=>zdVz("sleep",od-14*864e5,ted,100)),W=await skus("workouts",()=>zdTr(od,ted)),
   hp=await skus("heartRate",()=>zdVz("heartRate",ted-36e5,ted,1));
  const cita=P.includes("heartRate"),tepOd=async(a,b)=>cita?zdTep(await skus("heartRate",()=>zdVz("heartRate",a,b,5000))||[],a,b):null;
  for(const w of W||[])if(w.duration>=300)w.tep=await tepOd(zdMs(w.startDate),zdMs(w.endDate));
  const dopl=[];for(const t of DB.tren.filter(t=>t.t&&t.d==ISO&&!t.kc&&!t.hr)){
   const w=(W||[]).find(w=>zdPrekryv(t.t,[zdMs(w.startDate),zdMs(w.endDate)])>.5);if(zdDopln(t,await tepOd(...t.t),w))dopl.push(t)}
  const WO=DB.wo;if(WO?.t1&&WO.hrT!==WO.t1){const T1=WO.t1,h=await tepOd(WO.t0,T1);if(h&&DB.wo===WO&&WO.t1===T1){WO.hr=h.avg;WO.hm=h.max;WO.hrT=T1}} // otvorený súhrn tréningu
  const Z=DB.zdr;if(Z.d!=ISO){Z.d=ISO;Z.x=[];Z.kr=Z.kc=0;Z.hr=null}
  if(kr!=null)Z.kr=Math.round(kr);if(kc!=null)Z.kc=Math.round(kc);if(hp?.length)Z.hr=[Math.round(hp[0].value),zdMs(hp[0].startDate)];
  if(W)zdAkt(W);if(sp)zdSpanokZapis(zdSpanok(sp));
  Z.cas=Date.now();ZD.stav=zle?"chyba":"ok";ZD.chyba=zle?"Časť údajov sa nepodarilo načítať. Skús to o chvíľu znova.":"";
  save();zdKresli();dopl.forEach(t=>toast(`Z hodiniek: ${t.n}${t.hr?` · priemerný tep ${t.hr}`:""} · ${t.kc} kcal`))}
 catch(e){ZD.stav="chyba";ZD.chyba="Health Connect neodpovedá. Skús to o chvíľu znova.";console.warn("NEXUS zdravie:",e?.message||e);zdKresli()}
 finally{ZD.bez=false}}
// prekreslí len obrazovky, kde sú tieto údaje, a nikdy nie počas písania alebo otvoreného panela
function zdKresli(){if(mode!="app"||SH||window.ONB||document.activeElement?.matches?.("input,textarea,select"))return;
 if(["food","activity","prog","prof","zdravie","wsum","navyky","navDet"].includes(S[tab].at(-1).v)){const s=$(".scr")?.scrollTop||0;render();const n=$(".scr");if(n)n.scrollTop=s}}
if(ZDP){setTimeout(zdNacitaj,2500);setInterval(()=>{if(!document.hidden)zdNacitaj()},3e5);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)setTimeout(zdNacitaj,800)})}

/* ---------- obrazovka Nastavenia → Hodinky a náramok ---------- */
const zdCas=t=>new Date(t).toLocaleTimeString("sk-SK",{hour:"2-digit",minute:"2-digit"});
const zdPodpis=()=>ST.watch?ZDP?`Pripojené${DB.zdr.cas?" · "+zdCas(DB.zdr.cas):""}`:"Pripojené v appke na Androide":"Tep, kalórie a spánok z hodiniek";
// riadok do Stravy a Nastavení
const zdRiadok=()=>srow("zdravie",IC.watch,"Hodinky a náramok",zdPodpis());
const ZD_AP=[["Samsung (Galaxy Watch, Fit)","Samsung Health → ⋮ → Nastavenia → Health Connect → povoľ zapisovanie."],
 ["Fitbit, Pixel Watch","Appka Fitbit (Google Health) → nastavenia → Health Connect → zapni synchronizáciu."],
 ["Garmin","Garmin Connect → Viac → Nastavenia → Health Connect."],
 ["Iná značka","V appke náramku hľadaj „Health Connect“. Keď ho tam nemá, údaje sa do NEXUS nedostanú."]];
VIEWS.zdravie=()=>{const Z=DB.zdr,dnes=Z.d==ISO,r=(t,v)=>`<div class="rw"><span>${t}</span><b>${v}</b></div>`,
  navod=`<div class="lab">Kde to zapnúť v appke náramku</div><div class="grp">${ZD_AP.map(([a,t])=>`<details class="imd"><summary class="rw"><b>${a}</b><span class="mu">›</span></summary><p class="mu sm">${t}</p></details>`).join("")}</div>`,
  uvod=`<div class="card"><h2 style="margin:0 0 6px">Tréningy z hodiniek rovno v NEXUS</h2><p class="mu sm" style="margin:0">Hodinky alebo náramok posielajú údaje do Health Connect v telefóne a NEXUS si ich odtiaľ prečíta: tréningy, tep, kalórie, kroky a spánok. Nič tam nezapisuje.</p>`;
 if(!ZDP)return{t:"Hodinky a náramok",h:uvod+`<p class="sm" style="margin:12px 0 0"><b>Funguje len v appke nainštalovanej na Androide.</b> Webová verzia k hodinkám prístup nemá a iPhone zatiaľ nepodporujeme.</p></div>`};
 if(!ST.watch)return{t:"Hodinky a náramok",h:uvod+(ZD.stav=="nie"
   ?`<p class="sm" style="margin:12px 0 0"><b>V telefóne chýba Health Connect alebo potrebuje aktualizáciu.</b></p><button class="btn big" style="width:100%;margin-top:12px" data-a="ext" data-i="https://play.google.com/store/apps/details?id=com.google.android.apps.healthdata">Otvoriť v Google Play</button><button class="btn g big" style="width:100%;margin-top:8px" data-a="zdOn">Skúsiť znova</button></div>`
   :`<button class="btn big" style="width:100%;margin-top:14px" data-a="zdOn">Pripojiť</button></div>`)+navod};
 const A=DB.act.filter(a=>a.zid),sp=Z.sp?.[ISO];
 return{t:"Hodinky a náramok",h:`${ZD.chyba?`<div class="card sm" style="border-color:var(--ac)">${ZD.chyba}</div>`:""}
  <div class="lab">Dnes</div><div class="grp">${r("Kroky",dnes?(Z.kr||0).toLocaleString("sk-SK"):"–")}${r("Spálené pohybom",dnes?`${Z.kc||0} kcal`:"–")}${r("Posledný tep",dnes&&Z.hr?`${Z.hr[0]} BPM · ${zdCas(Z.hr[1])}`:"–")}${r("Spánok",sp!=null?spF(sp)+" h":"–")}</div>
  <p class="mu sm snote">Kroky a bežný pohyb už sú v tvojom dennom cieli kalórií. Limit zvyšujú len tréningy.</p>
  <div class="lab">Tréningy z hodiniek</div><div class="grp">${A.map(a=>`<div class="rw"><div><b>${esc(a.n)}</b>${a.hr?`<div class="mu sm">priemerný tep ${a.hr}</div>`:""}</div><b>${a.k} kcal</b></div>`).join("")||'<div class="rw mu">Dnes zatiaľ žiadny</div>'}</div>
  <button class="btn big" style="width:100%;margin-top:12px" data-a="zdTed">Načítať teraz</button>
  <button class="btn g big" style="width:100%;margin-top:8px" data-a="zdHist">Doplniť posledných 30 dní do kalendára</button>
  <p class="mu sm snote" style="margin-top:12px">${Z.cas?`Naposledy načítané ${zdCas(Z.cas)}. `:""}Hodinky posielajú údaje s oneskorením – najprv sa musia spojiť so svojou appkou.</p>
  <div class="grp"><button class="rw" data-a="zdNast"><span>Povolenia v Health Connect</span><span class="mu">›</span></button><button class="rw" data-a="zdOff" style="color:var(--bad)"><span>Odpojiť</span></button></div>${navod}`}};
const zdDela=ACT.dela; // odstránený tréning z hodiniek sa dnes už nevráti
Object.assign(ACT,{
 dela:s=>{const a=DB.act[+s];if(a?.zid)(DB.zdr.x??=[]).push(a.zid);zdDela(s)},
 zdOn:async()=>{if(!ZDP)return;try{
   if(!(await ZDP.isAvailable()).available){ZD.stav="nie";return render()}
   const P=(await ZDP.requestAuthorization({read:ZD_CO,write:[]})).readAuthorized||[];
   if(!P.length)return toast("Bez povolenia sa hodinky pripojiť nedajú");
   ST.watch=true;ZD.stav="";save();render();await zdNacitaj(true);toast("Hodinky sú pripojené")}
  catch(e){console.warn("NEXUS zdravie:",e?.message||e);toast("Health Connect sa nepodarilo otvoriť")}},
 zdOff:()=>{ST.watch=false;DB.act.splice(0,DB.act.length,...DB.act.filter(a=>!a.zid));const x=DB.zdr.x;DB.zdr={d:ISO,x};save();render();toast("Hodinky odpojené – povolenie zrušíš v Health Connect")},
 zdTed:async()=>{toast("Načítavam…");await zdNacitaj(true);if(ZD.stav=="ok")toast("Údaje z hodiniek sú aktuálne")},
 zdNast:()=>ZDP?.openHealthConnectSettings().catch(()=>toast("Health Connect sa nepodarilo otvoriť")),
 /* staršie tréningy do kalendára: len dni, kde ešte nič nie je; bez sérií a kíl (tie Health Connect neposiela) */
 zdHist:async()=>{if(!ZDP)return;let L;try{L=await zdTr(+zdOd()-30*864e5,+zdOd(),200)}catch(e){return toast("Health Connect neodpovedá. Skús to o chvíľu znova.")}
  const D=zdDni(L),n=Object.keys(D).length;if(!n)return toast("Nie je čo doplniť");
  if(!confirm(`Doplniť do kalendára ${n} dní s tréningom? Tvoje zapísané dni sa nezmenia.`))return;
  for(const k in D){DB.done[k]=D[k].n;DB.trMin[k]=(DB.trMin[k]||0)+D[k].m}save();render();toast(`Doplnené do kalendára: ${n}`)}});
// {deň: {n: názvy, m: minúty}} pre dni bez tréningu
function zdDni(L){const D={};for(const w of L){const k=isoOf(new Date(w.startDate));if(w.duration<600||ZD_POKOJ.includes(w.workoutType)||DB.done[k])continue;
 const d=D[k]??={n:"",m:0},x=zdMeno(w);d.m+=Math.round(w.duration/60);if(!d.n.split(" + ").includes(x))d.n+=(d.n?" + ":"")+x}return D}
// súhrn tréningu a uloženie: pokus o tep z hodiniek hneď
{const we=ACT.wend,ws=ACT.wsave;ACT.wend=(...a)=>{we(...a);if(DB.wo?.t1)zdNacitaj(true)};ACT.wsave=(...a)=>{ws(...a);zdNacitaj(true)}}
