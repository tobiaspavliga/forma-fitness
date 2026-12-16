/* ============================================================
   PRENOS TRÉNINGOV Z INEJ APPKY (Strong, Hevy, FitNotes, Jefit, vlastná tabuľka…)
   Prečo: kto má v inej appke roky zápisov, kvôli nim neprejde. Tu nahrá exportovaný súbor (CSV / TSV) a má u nás
   rekordy, grafy sily, kalendár aj svoje tréningy ako šablóny.
   1. impCsv – prečíta súbor (oddeľovač , ; tabulátor, úvodzovky), stĺpce spozná podľa hlavičky (IMH), nie podľa appky
   2. impRiadky – riadky → tréningy [{id, d: dátum, n: názov, min, ex: {cvik: [[kg, opak., druh]]}}]
   3. impCvik – názov cviku → náš cvik z knižnice (presne → iné názvy → podobnosť slov), neznámy ostane ako vlastný
   4. náhľad (VIEWS.importTr) – počty, obdobie, jednotky, priradenie cvikov sa dá zmeniť
   5. impZapis – doplní DB.sess (graf a rekordy), rek, done (kalendár), trMin, ton0, prev, wks, ex (šablóny).
      Ten istý tréning sa druhýkrát nepridá (DB.impK), deň s tréningom zapísaným u nás sa neprepíše. Hneď po prenose sa dá vrátiť.
   Súbor sa spracuje len v telefóne, nikam sa neposiela. Načíta sa po settings.js a svaly-analytika.js.
   ============================================================ */
const IMH={d:/^(date|datum|dátum|start.?time|start|workout.?date|performed|day|logdate)$/i,n:/^(workout.?name|title|workout|názov tréningu|tréning|trening|routine|session|name of workout)$/i,
 x:/^(exercise.?name|exercise.?title|exercise|cvik|cvičenie|ename|movement|lift)$/i,kg:/^(weight|váha|vaha|weight.?\(?(kgs?|lbs?)\)?|load|hmotnosť|weight_?(kg|lbs?))$/i,r:/^(reps?|repetitions|opakovania|opak\.?|wdh)$/i,
 t:/^(set.?type|type|typ)$/i,o:/^(set.?order|set.?index|set|séria|set.?number)$/i,u:/^(weight.?unit|unit|jednotka)$/i,dur:/^(duration|workout.?duration|trvanie|dĺžka)$/i,end:/^(end.?time|end)$/i,
 sek:/^(seconds|duration.?seconds|time)$/i,km:/^(distance|distance.?(km|miles|meters)|vzdialenosť)$/i,c:/^(category|body.?part|muscle.?group|partia)$/i};
let IM=null,IMZ=null; // IM = načítaný súbor (náhľad), IMZ = záloha na „Vrátiť späť“ (len do zatvorenia appky)

/* ---------- súbor → tabuľka ---------- */
function impCsv(t){t=t.replace(/^\uFEFF/,"").replace(/^sep=.\r?\n/i,"");const h=t.split(/\r?\n/,1)[0],o=["\t",";",","].map(c=>[c,h.split(c).length]).sort((a,b)=>b[1]-a[1])[0][0];
 const R=[];let r=[],b="",q=false;
 for(let i=0;i<t.length;i++){const c=t[i];
  if(q){if(c=='"'){if(t[i+1]=='"'){b+='"';i++}else q=false}else b+=c}
  else if(c=='"'&&!b)q=true;else if(c==o){r.push(b);b=""}else if(c=="\n"){r.push(b.replace(/\r$/,""));R.push(r);r=[];b=""}else b+=c}
 if(b||r.length){r.push(b.replace(/\r$/,""));R.push(r)}
 return R.filter(x=>x.some(y=>y.trim()))}
const impC=v=>{v=String(v??"").trim();if(!v)return 0;v=/,\d{3}\b.*\./.test(v)?v.replace(/,/g,""):v.replace(",",".");return parseFloat(v)||0};
/* dátum v ľubovoľnom bežnom tvare → {d:"2025-01-31", t: čas} ; mdy = americké poradie mesiac/deň */
const IMM={jan:1,feb:2,mar:3,mär:3,bre:3,apr:4,máj:5,maj:5,may:5,mai:5,kvě:5,jun:6,jún:6,jul:7,júl:7,aug:8,sep:9,oct:10,okt:10,nov:11,dec:12,dez:12};
function impDat(s,mdy){s=String(s||"").trim();let m,y,o,d;
 if(m=s.match(/(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))[,y,o,d]=m;
 else if(m=s.match(/(\d{1,2})\.?\s+(\p{L}{3})\p{L}*\.?,?\s+(\d{4})/u))[,d,o,y]=m,o=IMM[o.toLowerCase()];
 else if(m=s.match(/(\p{L}{3})\p{L}*\.?\s+(\d{1,2}),?\s+(\d{4})/u))[,o,d,y]=m,o=IMM[o.toLowerCase()];
 else if(m=s.match(/(\d{1,2})[\/.\-]\s?(\d{1,2})[\/.\-]\s?(\d{4}|\d{2})/)){[,d,o,y]=m;if(mdy)[d,o]=[o,d];if(y.length==2)y="20"+y}
 if(!y||!(+o>=1&&+o<=12)||!(+d>=1&&+d<=31)||+y<1990)return null;
 const c=s.match(/(\d{1,2}):(\d{2})(?::\d{2})?\s*([ap]m)?/i);let h=c?+c[1]:-1;if(c?.[3])h=h%12+(/p/i.test(c[3])?12:0);
 return{d:`${y}-${String(o).padStart(2,0)}-${String(d).padStart(2,0)}`,t:c?h*60+ +c[2]:-1}}
// „1h 5m“, „65 min“, „1:05:00“ alebo sekundy → minúty
const impMin=s=>{s=String(s||"").trim();if(!s)return 0;let m=s.match(/^(\d+):(\d{2})(?::(\d{2}))?$/);if(m)return m[3]?+m[1]*60+ +m[2]:+m[1];
 const h=+(s.match(/(\d+)\s*h/i)||[])[1]||0,n=+(s.match(/(\d+)\s*m/i)||[])[1]||0;return h||n?h*60+n:/^\d+$/.test(s)?Math.round(s/60):0};

/* ---------- tabuľka → tréningy ---------- */
function impRiadky(R){const H=R[0].map(x=>x.trim().replace(/^"|"$/g,"")),S={};
 H.forEach((h,i)=>{for(const k in IMH)if(S[k]==null&&IMH[k].test(h)){S[k]=i;break}});
 if(S.d==null||S.x==null||S.r==null)throw new Error("V súbore nevidím stĺpce s dátumom, cvikom a opakovaniami. Nahraj export tréningov vo formáte CSV.");
 const hk=S.kg!=null?H[S.kg]:"",g=(r,k)=>S[k]==null?"":(r[S[k]]||"").trim();
 const uj=/lb/i.test(hk)?"lbs":/kg/i.test(hk)?"kg":S.u!=null?(/lb/i.test(R.slice(1,60).map(r=>g(r,"u")).join())?"lbs":"kg"):""; // jednotka podľa hlavičky alebo stĺpca
 // 13/2/2025 = deň vpredu, 2/13/2025 = mesiac vpredu
 const A=R.slice(1).map(r=>g(r,"d").match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-]/)).filter(Boolean),mdy=A.some(m=>+m[2]>12)&&!A.some(m=>+m[1]>12);
 const T=new Map();let vyn=0;
 for(const r of R.slice(1)){const D=impDat(g(r,"d"),mdy),x=g(r,"x");if(!D||!x||D.d>isoOf(TD)){vyn++;continue}
  const n=g(r,"n")||"Tréning",id=D.d+"|"+(S.n!=null?n:"")+"|"+(D.t>=0&&S.n!=null?D.t:"");
  if(!T.has(id)){const E=S.end!=null?impDat(g(r,"end"),mdy):null;T.set(id,{id,d:D.d,n:n.slice(0,40).replace(/\|/g," "),min:Math.min(600,E&&D.t>=0&&E.t>=0?((E.t-D.t)+1440)%1440:impMin(g(r,"dur"))),ex:{}})}
  const w=T.get(id),tp=(g(r,"t")+" "+g(r,"o")).toLowerCase(),dr=/warm|zahr|(^|\s)w\d*(\s|$)/.test(tp)?"w":/drop|(^|\s)d\d*(\s|$)/.test(tp)?"d":"";
  if(/rest timer|note/.test(tp))continue;
  const kg=impC(g(r,"kg")),op=Math.round(impC(g(r,"r")));
  const e=(w.ex[x]??=[]);if(op>0)e.push([kg,Math.min(op,999),dr]);else if(impC(g(r,"sek"))||impC(g(r,"km"))||impMin(g(r,"sek")))e.kar=1; // kardio: len deň v kalendári
  if(S.c!=null)(IM_K[x]??=g(r,"c"))}
 const L=[...T.values()].filter(w=>Object.keys(w.ex).length).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
 if(!L.length)throw new Error("V súbore som nenašiel žiadny tréning.");
 return{L,uj,vyn}}
let IM_K={}; // partie cvikov z cudzieho súboru (stĺpec Category)

/* ---------- názov cviku z inej appky → náš cvik ---------- */
const IMA={"shoulder press":"Overhead Press","military press":"Overhead Press","strict military press":"Overhead Press","chest supported incline row":"Chest Supported Row","butterfly":"Pec Deck","triceps pushdown":"Bar Pushdown","triceps rope pushdown":"Rope Pushdown","triceps extension":"Overhead Triceps Extension",
 "skullcrusher":"Skull Crusher","lying triceps extension":"Skull Crusher","seated cable row":"Seated Row","cable row":"Seated Row","seated cable row v grip":"Seated Row","iso lateral row":"Seated Row","barbell row":"Bent Over Row","row":"Bent Over Row","dumbbell row":"Single Arm Row","one arm dumbbell row":"Single Arm Row",
 "reverse fly":"Rear Delt Fly","rear delt reverse fly":"Rear Delt Fly","bicep curl":"Bicep Curl","ez bar biceps curl":"Bicep Curl","lat pull down":"Lat Pulldown","calf raise":"Standing Calf Raise","calf extension":"Calf Press","hip adductor":"Hip Adduction","hip abductor":"Hip Abduction","back squat":"Squat","full squat":"Squat","full":"Squat",
 "rdl":"Romanian Deadlift","chest dip":"Chest Dip","dips":"Chest Dip","dip":"Chest Dip","triceps dip":"Triceps Dip","leg curl":"Lying Leg Curl","hanging leg raise":"Hanging Leg Raise","pec fly":"Chest Fly","chest flyes":"Chest Fly","cable fly crossover":"Cable Crossover","cable fly crossovers":"Cable Crossover","bench press close grip":"Close Grip Bench Press","preacher curl":"Preacher Curl",
 "pull up":"Pull-Up","chin up":"Chin-Up","push up":"Push-Up","sit up":"Sit-Up","ab wheel":"Ab Wheel Rollout","glute kickback":"Glute Kickback","single leg hip thrust":"Single Leg Hip Thrust","good morning":"Good Morning","farmers walk":"Farmer's Walk","farmer s walk":"Farmer's Walk","back extension":"Back Extension","hyperextension":"Back Extension"};
const imN=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/flyes?|flies/g,"fly").replace(/tricep\b/g,"triceps").replace(/biceps/g,"bicep").replace(/raises/g,"raise").replace(/(curl|press|row|squat|lunge|dip|up|shrug|crunch|deadlift|extension|pushdown|kickback|thrust)e?s\b/g,"$1").replace(/[^a-z0-9]+/g," ").trim();
const IMEQ=[[/ez.?bar|ez.?curl/i,"EZ Bar"],[/barbell|olympic|\bbb\b/i,"Barbell"],[/dumbbell|\bdb\b/i,"Dumbbell"],[/smith/i,"Smith"],[/cable|rope/i,"Cable"],[/kettlebell|\bkb\b/i,"Kettlebell"],[/band/i,"Band"],[/trap|hex bar/i,"Trap Bar"],[/landmine/i,"Landmine"],[/assisted/i,"Assisted"],[/weighted/i,"Weighted"],[/machine|lever|hammer|iso.?lateral/i,"Machine"],[/plate/i,"Plate"],[/body.?weight/i,"Bodyweight"]];
let IMI=null; // index knižnice: [cvik, základ, vybavenie, množina slov]
function impCvik(x){if(LIB.some(l=>l[0]==x)||DB.lib.some(l=>l[0]==x))return[{x,s:1}];
 IMI??=LIB.map(l=>{const b=l[0].replace(/ \([^)]*\)$/,"");return{x:l[0],b:imN(b),eq:l[3],w:new Set(imN(b).split(" ")),sk:[NAZM[l[0]].SK,NAZM[l[0]].EN,NAZM[l[0]].CS].map(imN)}});
 const eq=IMEQ.find(([r])=>r.test(x))?.[1]||"",cs=imN(x),cis=imN(x.replace(/\([^)]*\)/g," ").replace(/\b(barbell|dumbbell|cable|machine|smith|kettlebell|band|ez.?bar|bodyweight|weighted|assisted|lever|plate.?loaded)\b/gi," ")),
  al=IMA[cs]||IMA[cis],ab=al?imN(al):"",W=new Set((ab||cis).split(" ").filter(w=>!/^(the|with|on|and|of|v|grip|to)$/.test(w)));
 return IMI.map(l=>{let s=l.sk.includes(cs)?1:0;if(!s){if(l.b==ab||l.b==cis)s=.96;else{let k=0;for(const w of W)if(l.w.has(w))k++;s=2*k/(W.size+l.w.size)*.94}
   s-=eq?(l.eq==eq?0:.16):({Barbell:0,Bodyweight:0,Cable:.01,Machine:.01,Dumbbell:.02}[l.eq]??.05)}return{x:l.x,s}}).sort((a,b)=>b.s-a.s).slice(0,6)}
// partia vlastného cviku: podľa stĺpca Category, inak podľa najpodobnejšieho cviku
const impPartia=(x,K)=>{const c=(IM_K[x]||"")+" "+x;return /abs|core|bruch|břich|crunch|plank/i.test(c)?"Core":/leg|quad|ham|glute|calf|calves|noh|squat|lunge/i.test(c)?"Nohy":/tricep/i.test(c)?"Triceps":/bicep|curl/i.test(c)?"Biceps":/shoulder|delt|ramen/i.test(c)?"Ramená":/back|lat|row|pull|chrb|zád/i.test(c)?"Chrbát":/chest|pec|hrud|bench/i.test(c)?"Dolný hrudník":/forearm|wrist|grip/i.test(c)?"Predlaktia":K[0]&&K[0].s>.35?MU(K[0].x):"Core"};

/* ---------- zápis ---------- */
const impLab=iso=>{const[y,m,d]=iso.split("-").map(Number);return d+"."+m+"."+(y==TD.getFullYear()?"":" "+String(y).slice(2))}; // starší rok aj s rokom
const impCiel=x=>IM.map[x]?IM.map[x]:x;
function impNove(){const K=new Set(DB.impK||[]),vz=new Set(Object.keys(DB.done).filter(k=>!(DB.impD||{})[k]));return IM.L.filter(w=>!K.has(w.id)&&!vz.has(w.d))}
const IMP_P=["sess","rek","done","trMin","ton0","prev","wks","ex","exc","lib","impK","impD","od"];
function impZapis(){const N=impNove();if(!N.length)return 0;IMZ=JSON.stringify(Object.fromEntries(IMP_P.map(k=>[k,DB[k]])));
 const lb=IM.uj=="lbs",kgv=v=>lb?Math.round(v/2.2046*10)/10:v,old=isoOf(new Date(TD-13*864e5)),Sx={},pos={};
 DB.od??=isoOf(TD);DB.impK??=[];DB.impD??={};DB.trMin??={};
 for(const w of N){DB.impK.push(w.id);DB.impD[w.d]=1;DB.done[w.d]=w.n;if(w.min)DB.trMin[w.d]=(DB.trMin[w.d]||0)+w.min;
  for(const x in w.ex){const S=w.ex[x],c=impCiel(x);if(!S.length)continue;
   if(!LIB.some(l=>l[0]==c)&&!DB.lib.some(l=>l[0]==c))DB.lib.push([c,impPartia(x,IM.K[x])]);
   const P=S.map(s=>[kgv(s[0]),s[1],s[2]]);P.forEach(s=>DB.ton0=(DB.ton0||0)+s[0]*s[1]);
   const pr=P.filter(s=>!s[2]);if(!pr.length)continue;
   const top=Math.max(...pr.map(s=>s[0]));if(top>0){const q=(Sx[c]??=[]);if(q.at(-1)?.[2]==w.d)q.at(-1)[1]=Math.max(q.at(-1)[1],top);else q.push([impLab(w.d),top,w.d]);
    const n=pr.reduce((a,s)=>e1rm(s[0],s[1])>e1rm(a[0],a[1])?s:a),r=DB.rek?.[c];if(e1rm(n[0],n[1])>(r?e1rm(...r):0))(DB.rek??={})[c]=[n[0],n[1]]}
   pos[c]=pr.map(s=>[s[0],s[1],null]);
   if(w.d>=old){(DB.wks[w.d]??={})[c]=(DB.wks[w.d][c]||0)+pr.length}}}
 // graf a rekordy: prenesené tréningy idú pred tie, ktoré už máš u nás
 for(const c in Sx)DB.sess[c]=[...Sx[c].map(s=>[s[0],s[1]]),...(DB.sess[c]||[])];
 for(const c in pos)DB.prev[c]??=pos[c];                        // sivé hodnoty v ďalšom tréningu = posledný tréning
 if(IM.sab)for(const s of IM.S)if(!DB.ex[s.n]){DB.ex[s.n]=s.x.map(impCiel).filter((x,i,A)=>A.indexOf(x)==i);DB.exc[s.n]=Object.fromEntries(s.x.map(x=>[impCiel(x),{s:Math.max(1,Math.min(10,s.p[x]))}]))}
 return N.length}
// opakujúce sa tréningy (aspoň 2×, posledných ~6 mesiacov súboru) → šablóny v Tréningoch
function impSablony(L){const kon=new Date(new Date(L.at(-1).d+"T12:00:00")-183*864e5).toISOString().slice(0,10),M={};
 for(const w of L)if(w.d>=kon&&w.n!="Tréning"&&!DEN_T.includes(w.n)){const X=Object.keys(w.ex).filter(x=>w.ex[x].some(s=>!s[2]));if(X.length)M[w.n]={n:w.n,k:(M[w.n]?.k||0)+1,x:X,p:Object.fromEntries(X.map(x=>[x,w.ex[x].filter(s=>!s[2]).length]))}}
 return Object.values(M).filter(s=>s.k>1).sort((a,b)=>b.k-a.k).slice(0,10)}
function impNacitaj(txt,meno=""){IM_K={};const R=impCsv(txt);if(R.length<2)throw new Error("Súbor je prázdny.");
 const{L,uj,vyn}=impRiadky(R),C={};L.forEach(w=>{for(const x in w.ex)if(w.ex[x].length)C[x]=(C[x]||0)+w.ex[x].length});
 IM={meno,L,vyn,uz:!!uj,uj:uj||(ST.unit=="lbs"?"lbs":"kg"),C,K:{},map:{},S:impSablony(L),sab:true,vs:false};
 for(const x in C){const K=IM.K[x]=impCvik(x);IM.map[x]=K[0]&&K[0].s>=.6?K[0].x:""}}

/* ---------- obrazovka ---------- */
const IM_AP=[["Hevy","Profil → Settings → Export & Import Data → Export Data → Export Workouts. Súbor príde aj na e-mail."],["Strong","Settings → Export Data (na konci nastavení) a ulož si súbor CSV."],
 ["FitNotes","Menu → Settings → Spreadsheet Export → Workout Data a ulož súbor CSV."],["Jefit","Progress → kalendár → export histórie do CSV."],["Iná appka alebo Excel","Stačí tabuľka uložená ako CSV so stĺpcami dátum, cvik, váha a opakovania."]];
const impTl=(v,t)=>`<div><b>${v}</b><span>${t}</span></div>`;
VIEWS.importTr=()=>{if(!IM)return{t:"Prenos tréningov",h:`<div class="card"><h2 style="margin:0 0 6px">Prines si svoje tréningy</h2><p class="mu sm" style="margin:0">Máš tréningy zapísané v inej appke? Nahraj z nej súbor a nadviaž na ne – prenesú sa rekordy, grafy sily, kalendár aj tvoje tréningy.</p>
  <label class="btn big" style="width:100%;margin-top:14px;display:block;text-align:center;box-sizing:border-box">Vybrať súbor CSV<input type="file" id="impF" accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain" hidden></label></div>
 <div class="lab">Kde nájdem súbor</div><div class="grp">${IM_AP.map(([a,t])=>`<details class="imd"><summary class="rw"><b>${a}</b><span class="mu">›</span></summary><p class="mu sm">${t}</p></details>`).join("")}</div>
 <p class="mu sm" style="margin:12px 4px">Súbor sa spracuje len v tvojom telefóne. Nič, čo už v NEXUS máš, sa neprepíše.</p>
 ${IMZ?`<button class="btn g big" style="width:100%;color:var(--bad)" data-a="impSpat">Vrátiť posledný prenos</button>`:""}`};
 const N=impNove(),ser=N.reduce((a,w)=>a+Object.values(w.ex).reduce((b,s)=>b+s.length,0),0),X=Object.keys(IM.C).sort((a,b)=>IM.C[b]-IM.C[a]),nez=X.filter(x=>!IM.map[x]),L=IM.vs?X:X.slice(0,8),
  kg=N.reduce((a,w)=>a+Object.values(w.ex).flat().reduce((b,s)=>b+s[0]*s[1],0),0)/(IM.uj=="lbs"?2.2046:1),dm=s=>s.split("-").reverse().map(Number).join(". ");
 return{t:"Prenos tréningov",h:`<div class="card wsh"><b style="word-break:break-all">${esc(IM.meno||"Súbor")}</b>${N.length?`<div class="mu sm">${dm(N[0].d)} – ${dm(N.at(-1).d)}</div>`:""}
   <div class="ftot">${impTl(N.length,"tréningov")}${impTl(ser,"sérií")}${impTl(X.length,"cvikov")}${impTl(kgS(kg/1000),"ton")}</div></div>
  ${IM.L.length>N.length?`<p class="mu sm" style="margin:8px 4px">${IM.L.length-N.length} tréningov už v NEXUS máš – preskočia sa.</p>`:""}
  ${IM.uz?"":`<div class="lab">V akých jednotkách sú váhy v súbore?</div>${seg("impU","",["kg","lbs"],IM.uj)}`}
  ${IM.S.length?`<button class="card rw" style="width:100%;margin-top:12px" data-a="impS"><span style="text-align:left"><b>Uložiť aj moje tréningy</b><span class="mu sm" style="display:block">${esc(IM.S.map(s=>s.n).join(", "))}</span></span><span class="sw ${IM.sab?"on":""}"></span></button>`:""}
  <div class="lab">Cviky${nez.length?` · ${nez.length} bez zhody ostane ako vlastné`:""}</div><div class="grp">${L.map(x=>{const K=IM.K[x],m=IM.map[x],O=[...new Set([m,...K.filter(k=>k.s>.2).map(k=>k.x)].filter(Boolean))];
   return `<div class="rw imc"><div><b translate="no" class="imx">${esc(x)}</b><span class="mu sm">${serS(IM.C[x])}</span></div><select data-imp="${esc(x)}" aria-label="Priradiť cvik">${O.map(o=>`<option value="${esc(o)}" ${o==m?"selected":""}>${esc(cvN(o))}</option>`).join("")}<option value="" ${m?"":"selected"}>Nechať ako vlastný cvik</option></select></div>`}).join("")}
   ${X.length>8?`<button class="rw rwc" data-a="impV"><b>${IM.vs?"Zobraziť menej":`Zobraziť všetky (${X.length})`}</b></button>`:""}</div>
  <button class="btn big" style="width:100%;margin-top:14px" data-a="impOk" ${N.length?"":"disabled"}>Preniesť ${N.length} tréningov</button>
  <button class="btn g big" style="width:100%;margin-top:8px" data-a="impX">Vybrať iný súbor</button>`}};
// nový účet bez jediného tréningu: ponuka prenosu priamo v záložke Tréningy
const imTr0=VIEWS.train;VIEWS.train=(...a)=>{const V=imTr0(...a);if(!DB.demo&&!Object.keys(DB.done).length&&!DB.impK)V.h+=`<button class="card rw" style="width:100%;margin-top:12px;text-align:left" data-a="go" data-v="importTr" data-i=""><span><b>Cvičíš už dlhšie?</b><span class="mu sm" style="display:block">Prenes si tréningy z inej appky aj s rekordmi</span></span><span class="mu">›</span></button>`;return V};
Object.assign(ACT,{
 impU:s=>{IM.uj=s;render()},impS:()=>{IM.sab=!IM.sab;render()},impV:()=>{IM.vs=!IM.vs;render()},impX:()=>{IM=null;render()},
 impOk:()=>{const n=impZapis();IM=null;save();goTrain();toast(`Hotovo – prenesených ${n} tréningov 💪`)},
 impSpat:()=>{if(!IMZ||!confirm("Vrátiť posledný prenos? Prenesené tréningy sa odstránia."))return;const z=JSON.parse(IMZ);IMZ=null;
  for(const k of IMP_P){const o=DB[k],v=z[k];if(Array.isArray(o)&&v)o.splice(0,o.length,...v);else if(o&&typeof o=="object"&&v){for(const x in o)delete o[x];Object.assign(o,v)}else if(v===undefined)delete DB[k];else DB[k]=v}
  save();render();toast("Prenos vrátený späť")}});
root.addEventListener("change",async e=>{const t=e.target;if(t.dataset?.imp!=null&&IM){IM.map[t.dataset.imp]=t.value;return}
 if(t.id!="impF"||!t.files?.[0])return;const f=t.files[0];
 try{if(f.size>4e7)throw new Error("Súbor je príliš veľký.");if(/\.(xlsx?|zip|fitnotes|pdf)$/i.test(f.name))throw new Error("Tento formát neviem prečítať. Ulož ho ako CSV a skús znova.");
  impNacitaj(await f.text(),f.name);render();$(".scr").scrollTop=0}catch(x){IM=null;t.value="";alert(x.message)}});
