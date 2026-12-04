/* ============================================================
   TRÉNINGY – splity, rutiny, knižnica cvikov a obrazovka tréningu
   • Split  = pomenovaný tréning so zoznamom cvikov v poradí (DB.ex[názov]).
   • Rutina = poradie dní, ktoré sa opakuje dookola (DB.rut) → samo vyplní kalendár (wOf v mobile.js).
   • Tréning = práve prebiehajúci tréning (DB.wo): série kg × opakovania, zahrievacie série,
     unilaterálne cviky, odfajknutie série a odpočet oddychu dole.
   Načítava sa po mobile.js a social.js (dopĺňa VIEWS, ACT a SHEETS).
   ============================================================ */

/* predvolené údaje – uložené údaje z telefónu ich pri štarte prepíšu (native.js) */
Object.assign(DB,{
 plan:{},   // ručne naplánované dni {"2026-12-01":"Push"} – majú prednosť pred rutinou
 skip:{},   // vynechané dni
 done:{},   // odcvičené dni {"2026-11-30":"Push"}
 prev:{},   // série z posledného tréningu každého cviku → sivé predvyplnené hodnoty
 wo:null,   // prebiehajúci tréning
 rest:120,  // dĺžka oddychu v sekundách
 rut:{on:false,start:isoOf(TD),days:["Push","Pull","Voľno","Legs","Upper","Lower","Voľno"]}
});
let SD={old:"",n:"",ex:[]};          // rozpracovaný split (uloží sa až tlačidlom Uložiť)
let RD={on:false,start:"",days:[]};  // rozpracovaná rutina
let SPT="Splity";                      // okno v obrazovke Split: "Splity" alebo "Rutiny"
let PK={to:"split"},PKg="",PKe="",PKq="";   // výber cviku: kam pridávame, filter partie, vybavenia a hľadaný text
const RT={left:0,run:false};         // odpočet oddychu

/* ---------- pomocné funkcie ---------- */
const WOPTS=()=>[...Object.keys(DB.ex),"Voľno"];
const mvIn=(L,i,d)=>{const j=i+d;if(j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]]}; // posun položky v zozname
// premenovanie / zmazanie splitu – opraví aj týždenné plány, rutinu a naplánované dni
function swapName(a,b){PLANS.forEach(p=>{for(const d in p[1])if(p[1][d]==a)p[1][d]=b});
 DB.rut.days=DB.rut.days.map(x=>x==a?b:x);RD.days=RD.days.map(x=>x==a?b:x);for(const k in DB.plan)if(DB.plan[k]==a)DB.plan[k]=b}
// nový cvik do tréningu: počet sérií a sivé hodnoty podľa minulého tréningu
function newEx(x){const L=DB.prev[x]||(DB.log[x]?.length?DB.log[x]:null),n=L?Math.min(5,Math.max(3,L.length)):3,b=best(x);
 return{n:x,uni:false,sets:[...Array(n)].map((_,j)=>({w:0,kg:"",r:"",done:false,ph:L?[...(L[j]||L.at(-1))]:[b||"",10]}))}}
const goTrain=()=>{S.train=[{v:"train"}];tab="train";render("pop")};

/* ---------- knižnica cvikov (výber) ----------
   ťuk na názov = detail cviku (src/cviky-popis.js), ťuk na ＋ = rovno pridať */
function libHTML(q=""){q=q.toLowerCase().trim();
 const have=PK.to=="split"?SD.ex:PK.to=="wo"?DB.wo.ex.map(e=>e.n):PK.to=="day"?exs(PK.w):[];
 const all=[...DB.lib.map(l=>[l[0],l[1],"vlastný cvik",""]),...LIB]
  .filter(l=>(!PKg||l[1]==PKg)&&(!PKe||l[3]==PKe)&&(!q||(l[0]+" "+l[2]).toLowerCase().includes(q)));
 const own=q&&!all.some(l=>l[0].toLowerCase()==q)?`<button class="rw" data-a="pkCustom"><div><b>＋ Vlastný cvik „${esc(q)}“</b><div class="mu sm">${PKg||"Core"}</div></div></button>`:"";
 return `<div class="grp">${own}${all.slice(0,150).map(l=>`<div class="rw cvrw"><button class="cvr" data-a="cvOpen" data-i="${esc(l[0])}" aria-label="Popis cviku ${esc(l[0])}"><b>${esc(l[0])}</b><div class="mu sm">${l[1]} · ${l[2]} <span class="cvi">· popis ›</span></div></button><button class="pkb ${have.includes(l[0])?"pkok":"mu"}" data-a="pkAdd" data-i="${esc(l[0])}" aria-label="${have.includes(l[0])?"Odobrať":"Pridať"}">${have.includes(l[0])?"✓":"＋"}</button></div>`).join("")||'<div class="rw mu">Nič sa nenašlo</div>'}</div>${all.length>150?`<div class="mu sm" style="text-align:center">…a ďalších ${all.length-150}. Spresni hľadanie.</div>`:""}`}
const chips=(a,L,cur)=>`<div class="chips">${["",...L].map(x=>`<button class="btn ${cur==x?"":"g"}" data-a="${a}" data-i="${esc(x)}">${x||"Všetko"}</button>`).join("")}</div>`;

/* ---------- obrazovka tréningu: jedna karta = jeden cvik ---------- */
function wCard(e,i){const W=DB.wo,g=MU(e.n);let k=0;const cur=e.sets.findIndex(s=>!s.done&&!s.w);
 // týždenné série partie = uložené (weekSets) + odfajknuté v tomto tréningu; zahrievacie sa nerátajú
 const n=W.ex.reduce((G,x)=>addSets(G,x.n,x.sets.filter(s=>s.done&&!s.w).length),weekSets())[g]||0,T=Math.round(GOAL*1.5);
 return `<div class="wcard"><div class="wh"><button class="wnm" data-a="cvOpen" data-i="${esc(e.n)}" aria-label="Popis cviku"><b>${esc(e.n)}</b><span class="cvi">ⓘ</span></button><button class="ib" data-a="wswap" data-i="${i}" aria-label="Vymeniť cvik">⇄</button><button class="ib" data-a="sheet" data-v="wmenu" data-i="${i}" aria-label="Možnosti cviku">⋯</button></div>
 ${e.uni?`<div class="wuni">Unilaterálne · opakovania na každú stranu</div>`:""}
 <div class="wsets"><button class="wwarm" data-a="wwarm" data-i="${i}">＋ Zahrievacia séria</button>
 ${e.sets.map((s,j)=>`<div class="wrow ${s.done?"ok":""} ${s.w?"w":""} ${j==cur?"cur":""}"><span class="wn">${s.w?"Z":++k}</span>
  <label class="wi"><input inputmode="decimal" data-wk="${i}:${j}:kg" value="${s.kg}" placeholder="${s.ph[0]||0}" aria-label="Váha"><span>kg</span></label><span class="mu">×</span>
  <label class="wi"><input inputmode="numeric" data-wk="${i}:${j}:r" value="${s.r}" placeholder="${s.ph[1]||0}" aria-label="Opakovania"><span>${e.uni?"/str.":"opak."}</span></label>
  <button class="wc" data-a="wchk" data-i="${i}:${j}" aria-label="Séria hotová">✓</button></div>`).join("")}
 <div class="wpm"><button data-a="wdel" data-i="${i}" aria-label="Odobrať sériu">−</button><button data-a="wadd" data-i="${i}" aria-label="Pridať sériu">＋</button></div></div>
 <div class="wweek"><div class="row"><span class="mu up">Týždenné série · ${g}</span><b>${n}<span class="mu">/${GOAL}</span></b></div>
  <div class="wseg">${[...Array(T)].map((_,q)=>`<i class="${q<6?"":q<GOAL?"gr":"pk"} ${q<n?"on":""}"></i>`).join("")}</div>
  <div class="row sm mu" style="justify-content:flex-start;gap:12px"><span><i class="dot" style="background:var(--ac)"></i>Rastová zóna</span><span><i class="dot" style="background:var(--today)"></i>Maximálny rast</span></div></div></div>`}
// po vykreslení posunie karty na aktuálny cvik (vykreslenie inak vráti posun na začiatok)
function wScroll(){const c=$(".wcar");if(c&&c.children[DB.wo.i])c.scrollLeft=c.children[DB.wo.i].offsetLeft-c.children[0].offsetLeft}
const restBar=()=>`<div class="wrest" id="wrest" style="--p:${RT.run?1-RT.left/DB.rest:0}"><button class="ib" data-a="rt" data-i="-" aria-label="Kratší oddych">−</button><button class="wrl" data-a="rt" data-i="reset">Reset</button>
 <b id="rtT" class="${RT.run?"run":""}">${fmt(RT.run?RT.left:DB.rest)}</b><button class="wrs" data-a="rt" data-i="go">${RT.run?"Pauza":"Štart"}</button><button class="ib" data-a="rt" data-i="+" aria-label="Dlhší oddych">＋</button></div>`;

Object.assign(VIEWS,{
 /* Split: dve okná – Splity (pomenované tréningy) a Rutiny (poradie dní) */
 splits:()=>({t:"Split",w:SPT,r:SPT=="Rutiny"?`<button class="btn" data-a="rdSave">Uložiť</button>`:"",h:seg("spt","",["Splity","Rutiny"],SPT)+(SPT=="Rutiny"?rutHTML():`<p class="mu" style="margin:12px 0">Split je pomenovaný tréning s cvikmi v poradí, v akom ich cvičíš.</p>
  <div class="grp">${Object.keys(DB.ex).map(n=>row("splEdit","",n,esc(n),esc(DB.ex[n].slice(0,3).join(", ")+(DB.ex[n].length>3?"…":"")))).join("")||'<div class="rw mu">Zatiaľ žiadny split</div>'}</div>
  <button class="btn big" style="width:100%" data-a="splEdit" data-i="">＋ Nový split</button>`)}),
 /* úprava splitu: názov, cviky, poradie */
 split:()=>({t:SD.old?"Upraviť split":"Nový split",r:`<button class="btn" data-a="sdSave">Uložiť</button>`,h:`<div class="lab">Názov</div><input id="sdn" value="${esc(SD.n)}" placeholder="napr. Push, Nohy, Chrbát + biceps" maxlength="30">
  <div class="lab">Cviky · poradie</div><div class="grp">${SD.ex.map((x,i)=>`<div class="rw"><span class="mu" style="width:20px;flex:none">${i+1}</span><div style="flex:1;min-width:0"><b>${esc(x)}</b><div class="mu sm">${MU(x)}</div></div>
   <span class="row" style="gap:4px;flex:none"><button class="ib sm2" data-a="sdMv" data-i="${i}:-1" ${i?"":"disabled"} aria-label="Vyššie">↑</button><button class="ib sm2" data-a="sdMv" data-i="${i}:1" ${i<SD.ex.length-1?"":"disabled"} aria-label="Nižšie">↓</button><button class="ib sm2" data-a="sdDel" data-i="${i}" aria-label="Odstrániť">✕</button></span></div>`).join("")||'<div class="rw mu">Zatiaľ žiadne cviky</div>'}
   ${row("libOpen","split","","＋ Pridať cvik","Viac ako 370 cvikov aj s variáciami (kladka, stroj, činky…)")}</div>
  <button class="btn big" style="width:100%" data-a="sdSave">Uložiť split</button>${SD.old?`<button class="btn g" style="width:100%;margin-top:8px;color:var(--bad)" data-a="sdRm">Zmazať split</button>`:""}`}),
 /* výber cviku z knižnice */
 lib:()=>({t:"Pridať cvik",r:`<button class="btn" data-a="back">Hotovo</button>`,h:`<input id="lq" value="${esc(PKq)}" placeholder="Hľadať cvik… (napr. cable, row, curl)" style="margin-bottom:10px">
  ${chips("pkG",LIBG,PKg)}${chips("pkE",Object.values(EQ),PKe)}<div id="llst">${libHTML(PKq)}</div>`}),
 /* prebiehajúci tréning – bez hornej lišty, karty cvikov sa posúvajú do strán */
 wo:()=>{const W=DB.wo;if(!W)return{t:"Tréning",h:`<p class="mu">Žiadny prebiehajúci tréning.</p>`};
  return{t:W.n,nohd:true,after:wScroll,h:`<div class="wo"><div class="wtop"><div><div class="mu" id="wclock">${fmt((Date.now()-W.t0)/1000)}</div><h1>${esc(W.n)}</h1></div>
   <button class="wx" data-a="wx" aria-label="Zrušiť tréning">✕</button><button class="wend" data-a="wend">Ukončiť</button></div>
   <div class="wcar">${W.ex.map(wCard).join("")}<div class="wcard wadd"><b style="font-size:19px">Ďalší cvik</b><div class="mu sm">Pridaj cvik z knižnice – aj variácie na kladke či stroji.</div><button class="btn big" data-a="libOpen" data-v="wo" data-i="">＋ Pridať cvik</button></div></div>
   <div class="wdots">${[...W.ex,0].map((_,k)=>`<i data-a="wgo" data-i="${k}" class="${k==W.i?"on":""}"></i>`).join("")}</div>${restBar()}</div>`}}
});
/* obsah okna Rutiny: zapnutie, začiatok, poradie dní a náhľad na 14 dní */
function rutHTML(){const n=RD.days.length,prev=[...Array(14)].map((_,k)=>{const d=new Date(TD);d.setDate(TD.getDate()+k);const i=Math.round((day0(d)-day0(RD.start+"T12:00:00"))/864e5),w=n?RD.days[((i%n)+n)%n]:"–";
   return `<div class="${w=="Voľno"?"off":""}"><span>${k?["Ne","Po","Ut","St","Št","Pi","So"][d.getDay()]+" "+d.getDate()+".":"Dnes"}</span><b>${esc(w)}</b></div>`}).join("");
  return `<div class="card" style="margin-top:12px"><div class="row"><div><b>Zapnúť rutinu</b><div class="mu sm">Dni pôjdu za sebou dookola a samé sa zapíšu do kalendára – nemusíš nič vyberať.</div></div><button class="sw ${RD.on?"on":""}" role="switch" aria-checked="${RD.on}" data-a="rdOn" aria-label="Zapnúť rutinu"></button></div>
   <div class="row" style="margin-top:12px"><span>Začiatok (deň 1)</span><input type="date" id="rds" value="${RD.start}" style="width:auto"></div></div>
  <div class="lab">Poradie dní</div><div class="grp">${RD.days.map((d,i)=>`<div class="rw"><span class="mu" style="width:46px;flex:none">Deň ${i+1}</span><select data-rd="${i}" style="flex:1;margin-right:6px">${WOPTS().map(o=>`<option ${o==d?"selected":""}>${esc(o)}</option>`).join("")}</select>
   <span class="row" style="gap:4px;flex:none"><button class="ib sm2" data-a="rdMv" data-i="${i}:-1" ${i?"":"disabled"} aria-label="Skôr">↑</button><button class="ib sm2" data-a="rdMv" data-i="${i}:1" ${i<n-1?"":"disabled"} aria-label="Neskôr">↓</button><button class="ib sm2" data-a="rdDel" data-i="${i}" aria-label="Odstrániť deň">✕</button></span></div>`).join("")}
   <button class="rw" data-a="rdAdd"><b style="color:var(--ac)">＋ Pridať deň</b></button></div>
  <div class="lab">Takto to pôjde</div><div class="card"><div class="rprev">${prev}</div></div>
  <button class="btn big" style="width:100%" data-a="rdSave">Uložiť rutinu</button>`}

/* menu cviku (⋯) – panel zdola */
SHEETS.wmenu=i=>{const e=DB.wo?.ex[i];if(!e)return "";
 return hdl(esc(e.n))+`<div class="shc"><div class="grp"><button class="rw" data-a="wuni" data-i="${i}"><div><b>Unilaterálne</b><div class="mu sm">Každá strana zvlášť – jednoručky, kladka, výpady…</div></div><span class="sw ${e.uni?"on":""}"></span></button>
  <button class="rw" data-a="wswap" data-i="${i}"><b>Vymeniť cvik</b><span class="mu">⇄</span></button>
  <button class="rw" data-a="wmove" data-i="${i}:-1" ${i?"":"disabled"}><b>Posunúť skôr</b><span class="mu">←</span></button>
  <button class="rw" data-a="wmove" data-i="${i}:1" ${i<DB.wo.ex.length-1?"":"disabled"}><b>Posunúť neskôr</b><span class="mu">→</span></button>
  <button class="rw" data-a="wrem" data-i="${i}"><b style="color:var(--bad)">Odstrániť cvik</b></button></div></div>`};

/* ---------- akcie ---------- */
const pair=s=>String(s).split(":").map(Number);
Object.assign(ACT,{
 /* splity */
 splEdit:s=>{SD={old:s||"",n:s||"",ex:[...(DB.ex[s]||[])]};S[tab].push({v:"split",bt:curT});render("push")},
 sdMv:s=>{const[i,d]=pair(s);mvIn(SD.ex,i,d);render()},sdDel:s=>{SD.ex.splice(s,1);render()},
 sdSave:()=>{const n=SD.n.trim();if(!n)return toast("Zadaj názov splitu");if(n=="Voľno")return toast("Názov „Voľno“ patrí dňu voľna");
  if(n!=SD.old&&DB.ex[n])return toast("Split s týmto názvom už existuje");if(!SD.ex.length)return toast("Pridaj aspoň jeden cvik");
  if(SD.old&&SD.old!=n){delete DB.ex[SD.old];if(DB.extra[SD.old]){DB.extra[n]=DB.extra[SD.old];delete DB.extra[SD.old]}swapName(SD.old,n)}
  DB.ex[n]=[...SD.ex];popN(1);toast("Split uložený: "+n)},
 sdRm:()=>{if(!confirm(`Zmazať split „${SD.old}“? Dni s týmto splitom budú voľné.`))return;delete DB.ex[SD.old];swapName(SD.old,"Voľno");popN(1);toast("Split zmazaný")},
 /* výber cviku */
 libOpen:(s,t)=>{PK={to:t.dataset.v,w:s};PKg="";PKe="";PKq="";S[tab].push({v:"lib",bt:curT});render("push")},
 pkG:s=>{PKg=s;render()},pkE:s=>{PKe=s;render()},
 pkAdd:x=>{const tog=L=>{const i=L.indexOf(x);i<0?L.push(x):L.splice(i,1)};
  if(PK.to=="split")tog(SD.ex);
  else if(PK.to=="day")tog(DB.extra[PK.w]??=[]);
  else if(PK.to=="swap"){const e=DB.wo.ex[PK.i];Object.assign(e,newEx(x),{uni:e.uni});popN(1);return toast("Cvik vymenený: "+x)}
  else if(PK.to=="wo"){const L=DB.wo.ex,i=L.findIndex(e=>e.n==x);if(i<0){L.push(newEx(x));DB.wo.i=L.length-1}else if(!L[i].sets.some(s=>s.done))L.splice(i,1)}
  setT("llst",libHTML(val("lq")),1)},
 pkCustom:()=>{const n=val("lq");if(!n)return;if(!DB.lib.some(l=>l[0]==n))DB.lib.push([n,PKg&&PKg!="Predlaktia"?PKg:"Core"]);ACT.pkAdd(n)},
 /* rutiny */
 splOpen:()=>{SPT="Splity";RD={on:DB.rut.on,start:DB.rut.start,days:[...DB.rut.days]};S[tab].push({v:"splits",bt:curT});render("push")},
 spt:s=>{SPT=s;render()},
 rdOn:()=>{RD.on=!RD.on;render()},rdAdd:()=>{RD.days.push(Object.keys(DB.ex)[0]||"Voľno");render()},
 rdMv:s=>{const[i,d]=pair(s);mvIn(RD.days,i,d);render()},rdDel:s=>{RD.days.splice(s,1);render()},
 rdSave:()=>{if(RD.on&&!RD.days.length)return toast("Pridaj aspoň jeden deň");
  Object.assign(DB.rut,{on:RD.on,start:RD.start||isoOf(TD),days:[...RD.days]});
  if(RD.on)for(const k in DB.plan)if(k>=isoOf(TD))delete DB.plan[k]; // rutina prepíše ručne naplánované budúce dni
  render();toast(RD.on?"Rutina zapnutá – kalendár sa vyplnil sám":"Rutina uložená (vypnutá)")},
 /* tréning */
 free:()=>{if(!DB.wo)DB.wo={n:"Tréning",t0:Date.now(),i:0,ex:[]};S[tab].push({v:"wo",bt:curT});render("push")}, // aj v deň voľna – cviky si pridáš počas tréningu
 wstart:w=>{if(!DB.wo)DB.wo={n:w,t0:Date.now(),i:0,ex:exs(w).map(newEx)};S[tab].push({v:"wo",bt:curT});render("push")},
 wgo:k=>{const c=$(".wcar");c?.scrollTo({left:c.children[k].offsetLeft-c.children[0].offsetLeft,behavior:"smooth"})},
 wchk:s=>{const[i,j]=pair(s),x=DB.wo.ex[i].sets[j];
  if(!x.done){x.kg=x.kg||String(x.ph[0]||0);x.r=x.r||String(x.ph[1]||"");if(!(+x.r>0))return toast("Zadaj počet opakovaní");
   x.done=true;if(!x.w){RT.left=DB.rest;RT.run=true;
    DB.wo.ex[i].sets.slice(j+1).forEach(y=>{if(!y.w&&!y.done&&!y.kg&&!(+y.ph[0]))y.ph=[x.kg,x.r]})}}else x.done=false;   // po pracovnej sérii sa spustí oddych; ďalšie prázdne série dostanú rovnakú váhu ako návrh
  DB.wo.i=i;render()},
 wwarm:i=>{const e=DB.wo.ex[i],w=e.sets.filter(s=>s.w).length,top=+(e.sets.find(s=>!s.w)?.ph[0])||0;
  e.sets.splice(w,0,{w:1,kg:"",r:"",done:false,ph:[top?Math.round(top*.5/2.5)*2.5:"",10]});DB.wo.i=i;render()},  // zahrievacia ≈ 50 % váhy
 wadd:i=>{const e=DB.wo.ex[i],l=e.sets.filter(s=>!s.w).at(-1);e.sets.push({w:0,kg:"",r:"",done:false,ph:l?[l.kg||l.ph[0],l.r||l.ph[1]]:["",10]});DB.wo.i=i;render()},
 wdel:i=>{const e=DB.wo.ex[i];if(e.sets.length)e.sets.pop();DB.wo.i=i;render()},
 wswap:i=>{SH=null;PK={to:"swap",i};PKg=MU(DB.wo.ex[i].n);PKe="";PKq="";S[tab].push({v:"lib",bt:curT});render("push")},
 wuni:i=>{const e=DB.wo.ex[i];e.uni=!e.uni;SH=null;render()},
 wmove:s=>{const[i,d]=pair(s);mvIn(DB.wo.ex,i,d);DB.wo.i=Math.max(0,Math.min(DB.wo.ex.length-1,i+d));SH=null;render()},
 wrem:i=>{DB.wo.ex.splice(i,1);DB.wo.i=Math.max(0,Math.min(DB.wo.i,DB.wo.ex.length-1));SH=null;render()},
 rt:s=>{if(s=="go"){if(!RT.run&&RT.left<=0)RT.left=DB.rest;RT.run=!RT.run}else if(s=="reset"){RT.run=false;RT.left=DB.rest}
  else{const d=s=="+"?15:-15;DB.rest=Math.max(15,Math.min(600,DB.rest+d));if(RT.run)RT.left=Math.max(1,RT.left+d)}setT("wrest",restBar().replace(/^<div[^>]*>|<\/div>$/g,""),1);$("#wrest")?.style.setProperty("--p",RT.run?1-RT.left/DB.rest:0)},
 wx:()=>{if(!confirm("Zrušiť tréning? Odfajknuté série sa neuložia."))return;DB.wo=null;RT.run=false;goTrain()},
 /* ukončenie: odfajknuté pracovné série → história (DB.log, DB.sess, DB.prev), deň sa označí ako odcvičený */
 wend:()=>{const W=DB.wo,cnt=W.ex.reduce((a,e)=>a+e.sets.filter(s=>s.done&&!s.w).length,0);
  if(!cnt){if(confirm("Nie je odfajknutá žiadna séria. Ukončiť bez uloženia?")){DB.wo=null;RT.run=false;goTrain()}return}
  const d=TD.getDate()+"."+(TD.getMonth()+1)+".";
  W.ex.forEach(e=>{const L=e.sets.filter(s=>s.done&&!s.w).map(s=>[+s.kg||0,+s.r||0]);if(!L.length)return;
   (DB.log[e.n]??=[]).push(...L);logSets(e.n,L.length);/* svalová mapa */DB.prev[e.n]=L;const top=Math.max(...L.map(s=>s[0]));
   if(top>0){const H=(DB.sess[e.n]??=[]);if(H.length&&H.at(-1)[0]==d)H.at(-1)[1]=Math.max(H.at(-1)[1],top);else H.push([d,top])}});
  DB.done[isoOf(TD)]=W.n;const min=Math.max(1,Math.round((Date.now()-W.t0)/6e4));
  // spálené kalórie silového tréningu ≈ MET 5 × váha (kg) × hodiny (max. 3 h) → Strava, Aktivita
  DB.act.push({n:"Silový tréning "+W.n+" · "+min+" min",k:Math.round(5*(DB.wt.at(-1)?.[1]||75)*Math.min(min,180)/60)});DB.wo=null;RT.run=false;goTrain();toast(`Tréning uložený 💪 ${cnt} ${cnt==1?"séria":cnt<5?"série":"sérií"} · ${min} min`)}
});

/* ---------- vstupy bez prekreslenia (aby neskákal kurzor) ---------- */
root.addEventListener("input",e=>{if(mode!="app")return;const t=e.target;
 if(t.dataset.wk&&DB.wo){const[i,j,f]=t.dataset.wk.split(":");DB.wo.ex[i].sets[j][f]=t.value.replace(",",".")}
 if(t.id=="lq"){PKq=t.value;setT("llst",libHTML(PKq),1)}if(t.id=="sdn")SD.n=t.value});
root.addEventListener("change",e=>{if(mode!="app")return;const t=e.target;
 if(t.dataset.rd!==undefined){RD.days[+t.dataset.rd]=t.value;render()}if(t.id=="rds"&&t.value){RD.start=t.value;render()}});
// posun kariet prstom → zapamätáme aktuálny cvik a posunieme bodky
root.addEventListener("scroll",e=>{const c=e.target;if(!c.classList?.contains("wcar")||!DB.wo||c.children.length<2)return;
 const k=Math.round(c.scrollLeft/(c.children[1].offsetLeft-c.children[0].offsetLeft));if(k==DB.wo.i)return;DB.wo.i=k;
 document.querySelectorAll(".wdots i").forEach((d,j)=>d.classList.toggle("on",j==k))},true);

/* ---------- sekundový tik: čas tréningu a odpočet oddychu ---------- */
setInterval(()=>{if(!DB.wo)return;setT("wclock",fmt((Date.now()-DB.wo.t0)/1000));
 if(!RT.run)return;RT.left--;const b=$("#wrest");b?.style.setProperty("--p",1-RT.left/DB.rest);setT("rtT",fmt(Math.max(0,RT.left)));
 if(RT.left<=0){RT.run=false;RT.left=0;toast("Oddych skončil – ďalšia séria 💪",true);if(b)setT("wrest",restBar().replace(/^<div[^>]*>|<\/div>$/g,""),1)}},1000);

/* ============================================================
   ZMENA PLÁNU DŇA – panel zdola z tlačidla „Zmeniť dnešný plán“ na Tréningoch.
   Ponúkne moje splity (DB.ex) a deň voľna; výber sa zapíše do DB.plan[dátum]
   (prednosť pred rutinou aj týždenným plánom, pozri wOf v mobile.js).
   ============================================================ */
// tréning dňa bez ručnej zmeny (rutina alebo týždenný plán)
const dpDef=d=>{const k=isoOf(d),o=DB.plan[k];delete DB.plan[k];const w=wOf(d);if(o)DB.plan[k]=o;return w};
SHEETS.dplan=k=>{const d=new Date(k+"T12:00:00"),cur=wOf(d),p0=dpDef(d),isT=k==isoOf(TD);
 const opt=(n,sub)=>`<button class="dpo ${n==cur?"on":""}" data-a="dpset" data-i="${esc(k+"|"+n)}"><b>${n=="Voľno"?"🌙 Voľno":esc(n)}</b><span>${n==p0?"podľa plánu":sub}</span></button>`;
 return hdl(isT?"Čo dnes cvičíš?":FN[WD[d.getDay()]]+" "+d.getDate()+"."+(d.getMonth()+1)+".")+`<div class="shc"><div class="dpg">
  ${Object.keys(DB.ex).map(n=>opt(n,[...new Set(exs(n).map(MU))].slice(0,3).join(", "))).join("")}${opt("Voľno","oddych")}</div>
  <button class="lnk2" style="display:block;margin:14px auto" data-a="dpspl">Upraviť splity</button></div>`};
Object.assign(ACT,{
 dpset:s=>{const[k,n]=s.split("|"),d=new Date(k+"T12:00:00");if(n==dpDef(d))delete DB.plan[k];else DB.plan[k]=n;SH=null;render();toast(n=="Voľno"?"Deň voľna":"Plán: "+n)},
 dpspl:()=>{SH=null;ACT.splOpen()}});
