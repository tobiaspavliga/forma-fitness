/* ============================================================
   SÚHRN TRÉNINGU – obrazovka po ťuknutí na „Ukončiť“ (VIEWS.wsum)
   • hore čas, celkový objem (kg × opakovania), počet sérií, spálené kalórie a nové rekordy (PR),
   • postava s partiami, ktoré dnes dostali zabrať,
   • cviky v poradí, ako si ich cvičil – váhy a opakovania sa dajú opraviť,
   • tipy: vynechané cviky z plánu a partie pod týždenným cieľom (＋ do splitu),
   • „Uložiť a ukončiť“ zapíše históriu, „‹ Tréning“ vráti späť do tréningu (nič sa nestratí).
   Kalórie: s hodinkami z priemerného tepu (kcalHR), inak MET × váha × čas opravené podľa
   výšky, veku a pohlavia (kcalMET) – oboje v src/kardio.js. Načíta sa po svaly-analytika.js.
   ============================================================ */
const kgS=n=>Math.round(n).toLocaleString("sk-SK"); // 12 450 → „12 450“

// čo sa v tréningu naozaj odcvičilo (len odfajknuté série; do zdvihnutých kíl idú aj zahrievacie a drop série, pri Ľ/P obe strany)
function woStats(W){const min=Math.max(1,Math.round(((W.t1||Date.now())-W.t0)/6e4));
 let ton=0,ser=0,kmin=0,kk=0;const pr=[],nove=[],g={};
 W.ex.forEach(e=>{
  if(e.k){if(e.done){kmin+=kMin(e);kk+=kcalK(e)}return}
  const P=e.sets.filter(s=>s.done),pw=P.filter(s=>!s.d&&!s.w);
  ser+=pw.length;P.forEach(s=>ton+=objS(s,e.uni));addSets(g,e.n,pw.length); // drop séria = objem, nie nová séria
  const top=Math.max(0,...pw.map(s=>Math.max(+s.kg||0,e.uni?+s.kg2||0:0))),b=best(e.n); // best = doteraz najťažšia séria (DB.sess)
  if(top>0&&b>0&&top>b)pr.push([e.n,top,b]);else if(top>0&&!b)nove.push([e.n,top])});
 const hr=W.t1&&W.hrT===W.t1&&W.hr||0,silaMin=Math.min(180,Math.max(0,min-kmin)),
  ks=ser?kcalMET(MET_SILA,silaMin):0,kcal=hr?kcalHR(hr,min):ks+kk;
 return{min,ton,ser,pr,nove,g,kmin,kk,hr,silaMin,ks,kcal}}

// jeden riadok série v súhrne – rovnaké polia ako v tréningu (data-wk), takže oprava sa zapíše rovno do DB.wo
// pr = rekord (zlatá séria, sPR vo workout.js)
const sRow=(e,i,s,j,n,pr)=>`<div class="srow ${e.uni?"un":""} ${pr?"pr":""} ${s.w?"w":""} ${s.d?"d":""}"><span class="wn">${s.w?"Z":s.d?"D":n}</span>
 ${wPol(e,i,j,s)}${!s.w&&!s.d?rirI(i,j,s):"<span></span>"}${e.uni?wPol(e,i,j,s,"2")+(!s.w&&!s.d?rirI(i,j,s,"2"):"<span></span>"):""}
 <button class="ib sm2" data-a="wsDel" data-i="${i}:${j}" aria-label="Odstrániť sériu">✕</button></div>`;

function sCvik(e,i){
 if(e.k){if(!e.done)return "";const K=kardio(e.n);
  return `<div class="card"><div class="row"><b>${esc(e.n)}</b><span class="mu sm">${kPres(e)||K[1]==K[3]?"":INT[e.int??1]+" · "}≈ ${kcalK(e)} kcal</span></div>
   <div class="srow k"><div class="kgr">${["min",...kPol(e.n)].map(p=>`<label class="wi"><input inputmode="decimal" data-wk="${i}:c:${p}" value="${kCis(e[p])}" placeholder="0" aria-label="${p=="min"?"Minúty":kNaz(p)}"><span>${p=="min"?"min":p=="skl"?"% sklon":kJed(p)}</span></label>`).join("")}</div>
   <button class="ib sm2" data-a="wsDel" data-i="${i}:c" aria-label="Odstrániť">✕</button></div></div>`}
 const D=e.sets.map((s,j)=>[s,j]).filter(([s])=>s.done);if(!D.length)return "";let n=0;
 const ob=D.reduce((a,[s])=>a+objS(s,e.uni),0),H=prHist(e.n);
 return `<div class="card"><div class="row"><button class="lnk2" style="text-align:left" data-a="cvOpen" data-i="${esc(e.n)}"><b>${esc(e.n)}</b></button><span class="mu sm">${kgS(jLb()?ob*2.2046:ob)} ${jU()}</span></div>
  ${D.map(([s,j])=>sRow(e,i,s,j,s.w||s.d?0:++n,sPR(e,s,H))).join("")}</div>`}

VIEWS.wsum=()=>{const W=DB.wo;if(!W)return{t:"Súhrn tréningu",h:`<p class="mu">Tréning už je uložený.</p>`};
 const X=woStats(W),spl=Object.keys(DB.ex);
 // do ktorého splitu partia patrí: dnešný split, ak ju precvičuje, inak split s najviac cvikmi na ňu
 // (hrudník → Push, nie Legs). Bez splitu, ktorý ju má, ostane dnešný.
 const pocet=(s,m)=>exs(s).filter(x=>zasah(x)[m]>=1).length,
  kam=m=>DB.ex[W.n]&&pocet(W.n,m)?W.n:[...spl].sort((a,b)=>pocet(b,m)-pocet(a,m)).find(s=>pocet(s,m))||(DB.ex[W.n]?W.n:spl[0]||"");
 // týždeň vrátane dnešného tréningu → partie pod cieľom; najprv tie, ktoré patria do dnešného splitu
 const tyz=W.ex.reduce((G,e)=>addSets(G,e.n,e.sets.filter(s=>s.done&&!s.w&&!s.d).length),weekSets()),dnes=m=>DB.ex[W.n]&&pocet(W.n,m)?0:1;
 const slabe=PARTIE.map(m=>({m,s:tyz[m]||0,p:wpct(tyz,m),k:kam(m)})).filter(r=>r.p<100).sort((a,b)=>dnes(a.m)-dnes(b.m)||a.p-b.p).slice(0,3);
 // cviky z plánu dňa, ktoré dnes neboli odcvičené
 const vyn=W.ex.filter(e=>e.k?!e.done:!e.sets.some(s=>s.done&&!s.w)).map(e=>e.n);
 const tile=(v,t)=>`<div><b>${v}</b><span>${t}</span></div>`;
 // stručne: čísla, rekordy, postava, cviky na opravu, tipy – bez dlhých vysvetlení
 const tP=PARTIE.filter(m=>X.g[m]>=1); // hlavné partie dneška → na ne sa postava priblíži
 return{t:"Súhrn tréningu",h:`<div class="card wsh"><h2 style="margin:0">${esc(W.n)}</h2>
  <div class="ftot">${tile(X.min+" min","čas")}${tile(kgS(jLb()?X.ton*2.2046:X.ton),jU()+" spolu")}${tile(X.ser,X.ser==1?"séria":X.ser>1&&X.ser<5?"série":"sérií")}${tile(X.kcal,"kcal")}</div>${X.hr?`<div class="mu sm" style="margin-top:10px">❤️ Priemerný tep ${X.hr} · najvyšší ${W.hm} · z hodiniek</div>`:""}</div>
 ${X.pr.length||X.nove.length?`<div class="lab">Rekordy 🏆</div><div class="grp">${X.pr.map(([n,t,b])=>`<div class="rw"><b>${esc(n)}</b><span class="pill ok">${wt(t)} · +${wt(t-b)}</span></div>`).join("")}
  ${X.nove.map(([n,t])=>`<div class="rw"><b>${esc(n)}</b><span class="mu sm">prvýkrát · ${wt(t)}</span></div>`).join("")}</div>`:""}
 ${Object.keys(X.g).some(m=>PARTIE.includes(m))?`<div class="card zcard">${bodyZ(m=>X.g[m]?pcol(Math.min(100,Math.round(X.g[m]/6*100))):"",tP.length?tP:PARTIE.filter(m=>X.g[m]),1.35)}</div>`:""}
 <div class="lab">Cviky</div>${W.ex.map(sCvik).join("")}
 ${vyn.length?`<div class="lab">Vynechal si</div><div class="card sm">${vyn.map(esc).join(", ")}</div>`:""}
 ${slabe.length?`<div class="lab">Odporúčané pridať</div>`:""}
 ${slabe.map(r=>`<div class="card"><div class="row"><b>${r.m}</b><span class="mu sm">${r.p} % týždňa</span></div>
  ${tipCviky(r.m,2).map(l=>`<div class="row" style="padding:6px 0;border-top:1px solid var(--line);margin-top:6px"><button class="lnk2" style="text-align:left;flex:1" data-a="cvOpen" data-i="${esc(l[0])}"><b>${esc(l[0])}</b></button>${r.k?`<button class="btn g sm2" data-a="wsAdd" data-i="${esc(r.k+"|"+l[0])}" aria-label="Pridať do tréningu ${esc(r.k)}">＋ ${esc(r.k)}</button>`:""}</div>`).join("")}</div>`).join("")}
 <button class="btn big" style="width:100%;margin-top:6px" data-a="wsave">Uložiť a ukončiť tréning</button>
 <button class="btn g big" style="width:100%;margin-top:8px" data-a="back">‹ Späť do tréningu</button>`}};

Object.assign(ACT,{
 // odstráni sériu zo súhrnu (zruší odfajknutie – v tréningu ostane prázdna)
 // tip → pridať cvik do splitu, kam partia patrí („Push|Bench Press (Barbell)“)
 wsAdd:s=>{const[sp,c]=s.split("|");ST.svs=sp;ACT.svAdd(c)},
 wsDel:s=>{const[i,j]=s.split(":"),e=DB.wo.ex[+i];if(j=="c")e.done=false;else e.sets[+j].done=false;render()},
 /* uloženie: pracovné série → história (DB.log, DB.sess, DB.prev aj s RIR; pri Ľ/P silnejšia strana),
    zahrievacie, drop série a druhá strana → celková tonáž DB.ton0,
    kardio → DB.prevK, kalórie → DB.act (Strava „spálené“), deň sa označí ako odcvičený */
 wsave:()=>{const W=DB.wo,X=woStats(W),k=isoOf(W.t0),dnes=k==isoOf(TD),H={};let drop=0;   // k = deň, keď sa tréning začal (aj keď skončil po polnoci)
  W.ex.forEach(e=>{if(e.k){if(e.done)H[e.n]=[[kMin(e),+e.km||0,"k"]],DB.prevK[e.n]=[kMin(e),+e.km||0,e.int??1,Object.fromEntries(["kmh","skl","m","W","po","sk","kg"].filter(p=>+e[p]).map(p=>[p,e[p]]))];return}
   e.sets.filter(s=>s.done).forEach(s=>{drop+=objS(s,e.uni);(H[e.n]??=[]).push([+s.kg||0,+s.r||0,s.w?"w":s.d?"d":s.rir??null,...(e.uni?[+s.kg2||0,+s.r2||0]:[])])});
   const P=e.sets.filter(s=>s.done&&!s.w&&!s.d),L=P.map(s=>{const a=[+s.kg||0,+s.r||0],b=[+s.kg2||0,+s.r2||0];return e.uni&&(b[0]-a[0]||b[1]-a[1])>0?b:a});if(!L.length)return;
   if(dnes){L.forEach(s=>drop-=s[0]*s[1]);(DB.log[e.n]??=[]).push(...L)}   // kilá v DB.log sa do tonáže pripočítajú zajtra
   logSets(e.n,L.length,k);/* svalová mapa */DB.prev[e.n]=P.map(s=>[+s.kg||0,+s.r||0,s.rir??null,...(e.uni?[+s.kg2||0,+s.r2||0]:[])]);
   const top=Math.max(...L.map(s=>s[0]));
   if(top>0)zapSila(e.n,top,k)});
  DB.ton0=(DB.ton0||0)+drop;
  (DB.tren??=[]).push({d:k,n:W.n,m:X.min,kg:Math.round(X.ton),sr:X.ser,pr:X.pr.length,kc:X.kcal,x:H,t:[W.t0,W.t1||Date.now()],...(X.hr?{hr:X.hr,hm:W.hm,kc:X.kcal}:{})}); // celý tréning so sériami [kg, opak., RIR | "w" | "d" | "k"]
  const bol=DB.done[k];DB.done[k]=bol&&!bol.split(" + ").includes(W.n)?bol+" + "+W.n:bol||W.n; // druhý tréning v ten istý deň prvý neprepíše
  DB.trMin[k]=(DB.trMin[k]||0)+X.min; // dĺžka → hodiny v gyme na profile
  if(!dnes){if(DB.kcalD?.[k])DB.kcalD[k][1]+=X.kcal}   // včerajší tréning → spálené kalórie patria včerajšku
  else if(X.hr)DB.act.push({n:W.n+" · "+X.min+" min",k:X.kcal,hr:X.hr,t:W.t0}); // kalórie z tepu (zdravie.js)
  else{ // t = začiatok tréningu: keď hodinky pošlú tep neskôr, kalórie sa spresnia (zdDopln)
   if(X.ks)DB.act.push({n:"Silový tréning "+W.n+" · "+X.silaMin+" min",k:X.ks,t:W.t0});
   W.ex.filter(e=>e.k&&e.done).forEach(e=>DB.act.push({n:e.n+" · "+kTxt(e),k:kcalK(e),t:W.t0}))}
  DB.wo=null;RT.run=false;goTrain();toast(`Tréning uložený 💪 ${X.min} min · ${kgS(X.ton)} kg · ${X.kcal} kcal${X.pr.length?` · ${X.pr.length} PR 🏆`:""}`)}});
