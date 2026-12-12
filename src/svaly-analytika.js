/* ============================================================
   SVALY TENTO TÝŽDEŇ – súhrn na karte v Tréningoch + analytika (obrazovka bodyfull)
   Počíta sa zo skutočne odcvičených sérií od pondelka (DB.wks, weekSets v mobile.js):
   hlavná partia cviku dostane celú sériu, pomocné svaly časť (SYN, zasah) – napr. Lat pulldown
   = chrbát 1 séria, biceps ½, predlaktia a ramená ¼. Cieľ GOAL = 10 sérií na partiu za týždeň.
   Tipy: partie pod cieľom + cviky z knižnice LIB, ktoré sa dajú jedným ťuknutím pridať do splitu.
   Načíta sa po cviky-popis.js (CVP) a workout.js.
   ============================================================ */
const PARTIE=TELO.parts.map(p=>p[0]);
const cz=n=>String(f1(n)).replace(".",","); // 1.5 → „1,5“
// série po partiách aj s tým, ktoré cviky ich priniesli: {partia: {s: série, ex: {cvik: série}}}
function weekDetail(){const mon=new Date(TD);mon.setDate(TD.getDate()-((TD.getDay()+6)%7));const D={};weekDetail.n=0; // n = všetky pracovné série od pondelka
 const pridaj=(x,n)=>{weekDetail.n+=n;const z=zasah(x);for(const m in z){const o=(D[m]??={s:0,ex:{}});o.s+=n*z[m];o.ex[x]=(o.ex[x]||0)+n*z[m]}};
 for(let d=new Date(mon);day0(d)<=day0(TD);d.setDate(d.getDate()+1)){const k=isoOf(d),r=DB.wks[k];
  if(r)for(const x in r)pridaj(x,r[x]);else if(DB.done[k])exs(DB.done[k]).forEach(x=>pridaj(x,SER));
  else if(DB.demo&&dstate(d)=="d")exs(wOf(d)).forEach(x=>pridaj(x,SER))}  // ukážka: vymyslený odcvičený deň
 return D}
// súhrn pod postavou na karte: koľko partií je odcvičených a koľko v cieli
function svSum(g){const P=PARTIE.map(m=>wpct(g,m)),od=P.filter(p=>p>0).length,ok=P.filter(p=>p>=100).length,avg=Math.round(P.reduce((a,b)=>a+b,0)/P.length);
 return `<div class="row sm" style="margin-top:8px;gap:8px;flex-wrap:wrap"><span><b>${od}/${P.length}</b> <span class="mu">partií odcvičených</span></span><span><b>${ok}</b> <span class="mu">v cieli</span></span><span><b>${avg} %</b> <span class="mu">týždenného cieľa</span></span><span class="mu">Analytika ›</span></div>`}
// najúčinnejšie základné cviky pre každú partiu (poradie = odporúčanie); zvyšok knižnice LIB ako záloha
const TOP={"Horný hrudník":["Incline Bench Press (Dumbbell)","Incline Bench Press (Barbell)","Low-to-High Cable Fly (Cable)","Incline Chest Press (Machine)"],
 "Dolný hrudník":["Bench Press (Barbell)","Bench Press (Dumbbell)","Chest Dip (Bodyweight)","High-to-Low Cable Fly (Cable)","Pec Deck (Machine)"],
 "Chrbát":["Lat Pulldown (Cable)","Pull-Up (Bodyweight)","Seated Row (Cable)","Bent Over Row (Barbell)","T-Bar Row (Machine)"],
 "Ramená":["Lateral Raise (Dumbbell)","Overhead Press (Dumbbell)","Lateral Raise (Cable)","Rear Delt Fly (Machine)","Face Pull (Cable)"],
 "Biceps":["Bicep Curl (Dumbbell)","Hammer Curl (Dumbbell)","Bicep Curl (Cable)","Preacher Curl (EZ Bar)","Incline Curl (Dumbbell)"],
 "Triceps":["Rope Pushdown (Cable)","Overhead Triceps Extension (Cable)","Skull Crusher (EZ Bar)","Close Grip Bench Press (Barbell)","Triceps Dip (Bodyweight)"],
 "Predlaktia":["Wrist Curl (Dumbbell)","Reverse Wrist Curl (Dumbbell)","Farmer's Walk (Dumbbell)","Hammer Curl (Dumbbell)","Dead Hang"],
 "Core":["Cable Crunch (Cable)","Hanging Leg Raise","Plank (Bodyweight)","Ab Wheel Rollout"],
 "Nohy":["Squat (Barbell)","Leg Press (Machine)","Romanian Deadlift (Barbell)","Lying Leg Curl (Machine)","Leg Extension (Machine)","Standing Calf Raise (Machine)"]};
// cviky na doplnenie partie, ktoré ešte nemáš v žiadnom splite
function tipCviky(m,n=3){const moje=new Set(Object.values(DB.ex).flat()),ok=x=>!moje.has(x)&&LIB.some(l=>l[0]==x);
 return [...new Set([...(TOP[m]||[]).filter(ok),...LIB.filter(l=>l[1]==m).map(l=>l[0]).filter(ok)])].slice(0,n).map(x=>LIB.find(l=>l[0]==x))}

VIEWS.bodyfull=()=>{const D=weekDetail(),g=Object.fromEntries(PARTIE.map(m=>[m,D[m]?.s||0])),spl=Object.keys(DB.ex);
 const R=PARTIE.map(m=>({m,s:g[m],p:wpct(g,m),ex:Object.entries(D[m]?.ex||{}).sort((a,b)=>b[1]-a[1])})).sort((a,b)=>a.p-b.p);
 const spolu=Math.round(weekDetail.n);   // weekDetail() už prebehol na začiatku obrazovky
 if(!ST.svs||!DB.ex[ST.svs])ST.svs=spl[0]||"";
 const tipy=R.filter(r=>r.p<100).slice(0,4);
 return{t:"Svaly tento týždeň",h:`<div class="card" style="text-align:center">${body(wk(g),"100%")}
  <div class="row sm" style="justify-content:center;gap:12px;margin-top:6px"><span><i class="dot" style="background:${pcol(15)}"></i>málo</span><span><i class="dot" style="background:${pcol(55)}"></i>polovica</span><span><i class="dot" style="background:${pcol(100)}"></i>cieľ ${GOAL} sérií</span></div></div>
 <div class="card">${svSum(g).replace(/<span class="mu">Analytika ›<\/span>/,"")}<div class="mu sm" style="margin-top:6px">${spolu} pracovných sérií od pondelka · cieľ ${GOAL} sérií na partiu za týždeň (pre rast svalov sa odporúča 10–20). Pomocné svaly sa rátajú ako ½ alebo ¼ série.</div></div>
 <div class="lab">Série po partiách</div><div class="grp">${R.map(r=>`<div class="rw" style="display:block">
  <div class="row"><b><i class="dot" style="background:${pcol(r.p)||SIVA}"></i>${r.m}</b><span class="sm"><b>${cz(r.s)}</b>/${GOAL} sérií · <b>${r.p} %</b></span></div>
  <div class="bar" style="margin:6px 0 4px"><b style="width:${r.p}%;background:${pcol(Math.max(r.p,15))}"></b></div>
  <div class="mu sm">${r.ex.length?r.ex.map(([x,n])=>`${esc(x)} ${cz(n)}`).join(" · "):"Tento týždeň zatiaľ nič"}</div></div>`).join("")}</div>
 ${tipy.length?`<div class="lab">Tipy – čo pridať</div>
 <div class="card">${spl.length?`<div class="row" style="gap:8px"><span class="sm">Pridávať do tréningu</span><select id="svs" style="flex:1">${spl.map(s=>`<option ${s==ST.svs?"selected":""}>${esc(s)}</option>`).join("")}</select></div>`:`<div class="mu sm">Najprv si vytvor tréning (Tréningy → Split → Tréningy).</div>`}</div>
 ${tipy.map(r=>`<div class="card"><b>${r.m}</b> <span class="mu sm">· ${r.p} % · ${r.s?`chýba ${cz(GOAL-r.s)} sérií do cieľa`:"tento týždeň necvičené"}</span>
  <div class="mu sm" style="margin:4px 0 6px">${r.s?(k=>`Pridaj ${k} ${k==1?"sériu":"série"} niektorého z týchto cvikov do najbližšieho tréningu:`)(Math.min(4,Math.ceil(GOAL-r.s))):"Zaraď aspoň jeden z týchto cvikov (3 série) do niektorého tréningu:"}</div>
  ${tipCviky(r.m).map(l=>`<div class="row" style="padding:6px 0;border-top:1px solid var(--line)"><button class="lnk2" style="text-align:left;flex:1" data-a="cvOpen" data-i="${esc(l[0])}"><b>${esc(l[0])}</b><div class="mu sm">${esc(l[2]||"")}</div></button>${spl.length?`<button class="btn g sm2" data-a="svAdd" data-i="${esc(l[0])}" aria-label="Pridať do tréningu">＋ ${esc(ST.svs)}</button>`:""}</div>`).join("")}</div>`).join("")}`:`<div class="card"><b>Všetky partie sú v cieli 💪</b><div class="mu sm">Tento týždeň máš každú partiu aspoň na ${GOAL} sériách.</div></div>`}`}};

Object.assign(ACT,{

 // pridá cvik do vybraného splitu (DB.ex – meníme len obsah poľa)
 svAdd:c=>{const s=ST.svs,L=DB.ex[s];if(!L)return toast("Vyber tréning");if(L.includes(c))return toast(`${c} už v tréningu ${s} je`);
  L.push(c);render();toast(`Pridané do tréningu ${s}: ${c}`)}});
// výber splitu sa zapamätá hneď pri zmene
document.addEventListener("change",e=>{if(e.target.id=="svs"){ST.svs=e.target.value;render()}});
