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
 exc:{},    // nastavenie cvikov v splite {split:{cvik:{wu: zahrievacie, ds: drop série, min: minúty kardia}}}
 prevK:{},  // posledné kardio {cvik:[min, km, intenzita]} → sivé predvyplnené hodnoty
 rirOn:true,// pýtať sa po sérii na opakovania v zálohe (RIR)
 rut:{on:false,start:isoOf(TD),days:["Push","Pull","Voľno","Legs","Upper","Lower","Voľno"]}
});
let SD={old:"",n:"",ex:[],cfg:{}};   // rozpracovaný split (uloží sa až tlačidlom Uložiť); cfg = zahrievacie/drop série cvikov
let RD={on:false,start:"",days:[]};  // rozpracovaná rutina
const SDO=new Set();                  // cviky v editore splitu s rozbaleným nastavením sérií
let SPT="Splity";                      // okno v obrazovke Split: "Splity" alebo "Rutiny"
let PK={to:"split"},PKg="",PKe="",PKq="";   // výber cviku: kam pridávame, filter partie, vybavenia a hľadaný text
const RT={left:0,run:false};         // odpočet oddychu

/* ---------- pomocné funkcie ---------- */
const WOPTS=()=>[...Object.keys(DB.ex),"Voľno"];
const mvIn=(L,i,d)=>{const j=i+d;if(j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]]}; // posun položky v zozname
// premenovanie / zmazanie splitu – opraví aj týždenné plány, rutinu a naplánované dni
function swapName(a,b){PLANS.forEach(p=>{for(const d in p[1])if(p[1][d]==a)p[1][d]=b});
 DB.rut.days=DB.rut.days.map(x=>x==a?b:x);RD.days=RD.days.map(x=>x==a?b:x);for(const k in DB.plan)if(DB.plan[k]==a)DB.plan[k]=b}
const r25k=x=>Math.round(x/2.5)*2.5; // zaokrúhlenie na kotúče 2,5 kg
/* nový cvik do tréningu: začína JEDNOU pracovnou sériou (ďalšie pridáš ＋), pred ňou zahrievacie
   a za ňou drop série podľa nastavenia v splite (c = DB.exc[split][cvik]).
   Sivé hodnoty = minulý tréning. Ak ti minule ostali 3+ opakovania v zálohe (RIR), navrhne o 2,5 kg viac
   (postupné zvyšovanie záťaže – progressive overload). */
function newEx(x,c={}){
 if(isK(x)){const p=DB.prevK[x]||[];return{n:x,k:1,sets:[],min:"",km:"",int:p[2]??1,done:false,ph:[c.min||p[0]||20,p[1]||""]}}
 const L=DB.prev[x]||(DB.log[x]?.length?DB.log[x]:null),b=best(x),p=L?[...L[0]]:[b||"",parseInt(c.op)||10];
 const viac=L&&p[2]>=3&&+p[0]>0,ph=[viac?r25k(+p[0]+2.5):p[0],p[1]],top=+ph[0]||0,wu=c.wu||0,ds=c.ds||0,ps=c.s||1;
 // pracovné série: počet zo splitu (predvolene 1), sivé hodnoty zo zodpovedajúcej minulej série
 const prac=[...Array(ps)].map((_,j)=>({w:0,kg:"",r:"",done:false,rir:null,ph:j&&L?.[j]?[L[j][0],L[j][1]]:[...ph]}));
 // zahrievacie: 1 → 50 %, 2 → 40 a 70 %, 3 → 40, 60, 80 % pracovnej váhy, menej opakovaní
 const warm=[...Array(wu)].map((_,k)=>({w:1,kg:"",r:"",done:false,ph:[top?r25k(top*(wu<2?.5:.4+.4*k/(wu-1))):"",Math.max(3,10-3*k)]}));
 // drop série: každá o ~20 % ľahšia než predošlá, opakovania „do zlyhania“
 const drop=[...Array(ds)].map((_,k)=>({d:1,kg:"",r:"",done:false,ph:[top?r25k(top*.8**(k+1)):"",ph[1]]}));
 return{n:x,uni:false,tip:viac?`Minule ti ostali ${p[2]}+ opak. v zálohe → skús ${wt(ph[0])}`:"",sets:[...warm,...prac,...drop]}}
const exCfg=(w,x)=>DB.exc[w]?.[x]||{};

/* ---------- odhad dĺžky tréningu ----------
   Série a opakovania sú tie isté, aké tréning ponúkne po „Začať“ (newEx – minulé opakovania, inak 10).
   Jedna séria = opakovania × 4 s (2 s hore, 2 s dole) + 20 s príprava (nabrať váhu, nastaviť stroj).
   Po pracovnej sérii oddych podľa nastavenia (DB.rest), po zahrievacej 60 s, drop séria ide hneď.
   Prechod na ďalší cvik 2 min, kardio podľa minút v splite. Výsledok zaokrúhlený nahor na 5 min (v gyme to skôr trvá dlhšie). */
const T_OPAK=4,T_PRIP=20,T_ZAHR=60,T_PRESUN=120;
function trvanie(w){const E=exs(w).map(x=>newEx(x,exCfg(w,x)));let cv=0,od=0,pr=0;
 E.forEach((e,i)=>{if(i)pr+=T_PRESUN;
  if(e.k){cv+=(+e.ph[0]||20)*60;return}
  e.sets.forEach((s,j)=>{cv+=(+s.ph[1]||10)*T_OPAK+T_PRIP;const n=e.sets[j+1];if(n&&!n.d)od+=s.w?T_ZAHR:DB.rest})});
 const m=x=>Math.round(x/60);return{min:Math.max(5,Math.ceil((cv+od+pr)/300)*5),cv:m(cv),od:m(od),pr:m(pr),E}}
// „3 série × 10 · 1 zahr. · 1 drop“
const serS=n=>n+(n==1?" séria":n>1&&n<5?" série":" sérií");
function exSum(e){if(e.k)return `${e.ph[0]} min`;const P=e.sets.filter(s=>!s.w&&!s.d),r=[...new Set(P.map(s=>s.ph[1]||10))].join("/"),
  wu=e.sets.filter(s=>s.w).length,ds=e.sets.filter(s=>s.d).length;
 return [serS(P.length)+" × "+r,wu?wu+" zahr.":"",ds?ds+" drop":""].filter(Boolean).join(" · ")}
/* obrazovka pod okom na karte tréningu: čo sa v daný deň cvičí, koľko sérií a ako dlho to potrvá */
// veľký názov tréningu v obsahu (lišta hore je bez nadpisu), postava so svalmi tréningu, dĺžka, cviky
/* ťuk na postavu alebo oko v karte tréningu → okno denTr s plynulým ODDIALENÍM postavy, Späť → znova PRIBLÍŽENIE.
   Postava na karte je priblížená (obrázok .tz vo výreze .tzc), v okne je celá (.telo.f). Pre každú polovicu (predná, zadná):
   - otvorenie: nová celá postava začne presne tam a tak veľká ako priblížená na karte (transform) a orezaná na výrez karty
     (clip-path v %), potom sa zmenší na svoje miesto a výrez sa otvorí → vyzerá to ako plynulé oddialenie kamery,
   - návrat: kópia celej postavy z okna (v <body>) sa naopak zväčší do priblíženia na karte a oreže na výrez.
   Okno sa zároveň roztiahne z obdĺžnika karty (pri návrate zmrští späť). Pri „obmedziť pohyb“ bez animácie. */
const DZ_O={duration:560,easing:"cubic-bezier(.3,.7,.2,1)",fill:"both"};
const dzKarta=()=>{const h=$(".hero.hz");if(!h)return null;
 return{C:h.getBoundingClientRect(),T:[...h.querySelectorAll(".hzf .tz")].map(e=>e.getBoundingClientRect()),W:[...h.querySelectorAll(".hzf .tzc")].map(e=>e.getBoundingClientRect()),f:h.querySelector(".hzf")}};
// transform a výrez, ktoré položia celú polovicu postavy (obdĺžnik B) na priblížený obrázok T orezaný na výrez W
const dzStav=(B,T,W)=>{const p=(x,y)=>Math.max(0,x/y*100).toFixed(2)+"%";
 return{transform:`translate(${T.left-B.left}px,${T.top-B.top}px) scale(${T.width/B.width})`,
  clipPath:`inset(${p(W.top-T.top,T.height)} ${p(T.right-W.right,T.width)} ${p(T.bottom-W.bottom,T.height)} ${p(W.left-T.left,T.width)})`}};
const dzPlno={transform:"none",clipPath:"inset(0% 0% 0% 0%)"};
const dzBezPohybu=()=>matchMedia("(prefers-reduced-motion: reduce)").matches||!Element.prototype.animate;
// okno: z obdĺžnika karty na celú plochu (m = mierka rámu iPhonu – getBoundingClientRect je už zmenšený)
function dzOkno(pg,C,spat){const P=pg.getBoundingClientRect(),m=P.width/pg.offsetWidth||1;
 const k=`inset(${(C.top-P.top)/m}px ${(P.right-C.right)/m}px ${(P.bottom-C.bottom)/m}px ${(C.left-P.left)/m}px round 28px)`,c="inset(0px 0px 0px 0px round 0px)";
 return pg.animate(spat?[{clipPath:c,opacity:1},{clipPath:k,opacity:1,offset:.8},{clipPath:k,opacity:0}]:[{clipPath:k},{clipPath:c}],DZ_O)}
function denZoom(k){const K=dzKarta();S[tab].push({v:"denTr",p:k,bt:curT,z:1});
 if(!K||K.T.length<2||dzBezPohybu())return render("push");
 render("zoom");const pg=$(".pg"),H=[...document.querySelectorAll(".dtb .telo2>.telo")];if(H.length<2)return;
 dzOkno(pg,K.C).onfinish=e=>e.target.cancel();
 H.forEach((h,i)=>{h.style.transformOrigin="0 0";h.animate([dzStav(h.getBoundingClientRect(),K.T[i],K.W[i]),dzPlno],DZ_O).onfinish=e=>e.target.cancel()})}
function denZoomSpat(){const H=[...document.querySelectorAll(".dtb .telo2>.telo")],R=H.map(h=>h.getBoundingClientRect()),stare=$(".pg"),sc=$(".scr")?.scrollTop||0;
 const kop=H.map((h,i)=>{const c=h.cloneNode(true);c.classList.add("dzk");Object.assign(c.style,{left:R[i].left+"px",top:R[i].top+"px",width:R[i].width+"px"});return c});
 const okno=stare?.cloneNode(true);S[tab].length-=1;render();const K=dzKarta(); // bez posunu (pop by kartu práve posúval a zle by sa zmerala)
 if(!K||K.T.length<2||H.length<2)return;
 // staré okno (kópia) sa zmrští do karty a stratí, kópie postavy sa priblížia do výrezu karty; skutočná postava karty počká
 if(okno){okno.style.cssText="position:absolute;inset:0;z-index:5";$(".phone").appendChild(okno);okno.querySelector(".scr").scrollTop=sc;
  okno.querySelectorAll(".dtb .telo2>.telo").forEach(h=>h.style.visibility="hidden");dzOkno(okno,K.C,1).onfinish=()=>okno.remove()}
 K.f.style.opacity=0;kop.forEach((c,i)=>{document.body.appendChild(c);
  c.animate([dzPlno,dzStav(R[i],K.T[i],K.W[i])],DZ_O).onfinish=()=>{c.remove();if(i)K.f.style.opacity=""}})}
Object.assign(ACT,{denZoom:k=>denZoom(k),
 // Späť z okna otvoreného cez kartu = priblíženie; inak obyčajný návrat
 back:(b0=>()=>{const t=S[tab].at(-1);if(t?.v=="denTr"&&t.z&&S[tab].at(-2)?.v=="train"&&!dzBezPohybu())return denZoomSpat();b0()})(ACT.back)});
VIEWS.denTr=k=>{const d=new Date(k+"T12:00:00"),w=wOf(d),T=trvanie(w),st=dstate(d),done=st=="d"||k==isoOf(TD);
 return{t:"",h:`<h1 class="dth">${esc(w)}</h1><div class="card dtb">${bodyZ(dayMap(w))}</div>
  <div class="card dtr"><div class="dtm">${T.min}<small> min</small></div>
  <div class="dts"><span><b>${T.cv} min</b>cvičenie</span><span><b>${T.od} min</b>oddych</span><span><b>${T.pr} min</b>presuny</span></div></div>
  <div class="grp sdl" data-l="den" data-w="${esc(w)}">${T.E.map((e,i)=>{const n=done&&!e.k?(k==isoOf(TD)?(DB.log[e.n]||[]).length:DB.wks[k]?.[e.n]||0):0;
   return `<div class="rw sdr"><div class="sdt"><span class="sdh" aria-label="Potiahni a zmeň poradie">≡</span>
    <button class="dtn" data-a="go" data-v="exercise" data-i="${esc(e.n)}"><b>${esc(e.n)}</b><span class="mu sm">${esc(MU(e.n))} · ${exSum(e)}${n?" · "+serS(n)+" ✓":""}</span></button>
    <button class="ib sm2" data-a="sheet" data-v="denMenu" data-i="${k}|${i}" aria-label="Možnosti cviku">⋯</button></div></div>`}).join("")}
   ${row("libOpen","day",w,"Pridať cvik","","＋")}</div>`}};
/* cviky splitu ako jeden zoznam: pridané cviky (DB.extra) sa pri prvej úprave presunú na koniec splitu DB.ex[w] */
const denL=w=>{const L=DB.ex[w]??=[],X=DB.extra[w];if(X?.length){L.push(...X.filter(x=>!L.includes(x)));X.length=0}return L};
// ⋯ pri cviku: vymeniť za iný (knižnica cvikov) alebo odstrániť zo splitu
SHEETS.denMenu=p=>{const[k,i]=p.split("|"),w=wOf(new Date(k+"T12:00:00")),x=exs(w)[+i];if(!x)return "";
 return hdl(esc(x))+`<div class="shc"><div class="grp"><button class="rw" data-a="denSwap" data-i="${p}"><b>Vymeniť cvik</b><span class="mu">⇄</span></button>
  <button class="rw" data-a="denDel" data-i="${p}"><b style="color:var(--bad)">Odstrániť cvik</b></button></div></div>`};
Object.assign(ACT,{
 denSwap:p=>{const[k,i]=p.split("|"),w=wOf(new Date(k+"T12:00:00")),x=exs(w)[+i];SH=null;
  PK={to:"denswap",w,i:+i};PKg=MU(x);PKe="";PKq="";S[tab].push({v:"lib",bt:curT});render("push")},
 denDel:p=>{const[k,i]=p.split("|"),w=wOf(new Date(k+"T12:00:00")),L=denL(w),[x]=L.splice(+i,1);if(DB.exc[w])delete DB.exc[w][x];SH=null;render();toast("Odstránené: "+x)}});
const goTrain=()=>{S.train=[{v:"train"}];tab="train";render("pop")};

/* ---------- knižnica cvikov (výber) ----------
   ťuk na názov = detail cviku (src/cviky-popis.js), ťuk na ＋ = rovno pridať */
function libHTML(q=""){q=q.toLowerCase().trim();
 const have=PK.to=="split"?SD.ex:PK.to=="wo"?DB.wo.ex.map(e=>e.n):PK.to=="day"?exs(PK.w):[];
 const all=[...DB.lib.map(l=>[l[0],l[1],"vlastný cvik",""]),...LIB,...KARDIO.map(k=>[k[0],"Kardio",k[5],"Kardio"])]
  .filter(l=>(!PKg||l[1]==PKg)&&(!PKe||l[3]==PKe));
 if(q)all.splice(0,all.length,...hFilter(all,q,l=>l[0]+" "+l[2])); // aj s preklepmi (hFilter v mobile.js)
 const own=q&&!all.some(l=>l[0].toLowerCase()==q)?`<button class="rw" data-a="pkCustom"><div><b>＋ Vlastný cvik „${esc(q)}“</b><div class="mu sm">${PKg||"Core"}</div></div></button>`:"";
 return `<div class="grp">${all.slice(0,150).map(l=>`<div class="rw cvrw"><button class="cvr" data-a="cvOpen" data-i="${esc(l[0])}" aria-label="Popis cviku ${esc(l[0])}"><b>${esc(l[0])}</b><div class="mu sm">${l[1]} · ${l[2]} <span class="cvi">· popis ›</span></div></button><button class="pkb ${have.includes(l[0])?"pkok":"mu"}" data-a="pkAdd" data-i="${esc(l[0])}" aria-label="${have.includes(l[0])?"Odobrať":"Pridať"}">${have.includes(l[0])?"✓":"＋"}</button></div>`).join("")||(own?"":'<div class="rw mu">Nič sa nenašlo</div>')}${own}</div>${all.length>150?`<div class="mu sm" style="text-align:center">…a ďalších ${all.length-150}. Spresni hľadanie.</div>`:""}`}
const chips=(a,L,cur)=>`<div class="chips">${["",...L].map(x=>`<button class="btn ${cur==x?"":"g"}" data-a="${a}" data-i="${esc(x)}">${x||"Všetko"}</button>`).join("")}</div>`;

/* ---------- obrazovka tréningu: jedna karta = jeden cvik ---------- */
/* opakovania v zálohe (RIR = reps in reserve): koľko opakovaní by si ešte zvládol pred zlyhaním.
   RPE = 10 − RIR (námaha 1–10). Políčko je hneď vedľa opakovaní; keď ho necháš prázdne a odfajkneš
   sériu, zapíše sa 0 (do zlyhania). Z toho appka navrhne váhu nabudúce. Vypína sa v menu ⋯ (DB.rirOn). */
const RIRS=[0,1,2,3,4];
const rirI=(i,j,s)=>`<label class="wi wrr"><input inputmode="numeric" data-wk="${i}:${j}:rir" value="${s.rir??""}" placeholder="0" aria-label="Opakovania v zálohe"><span>RIR</span></label>`;
const wHead=(e,i)=>`<div class="wh"><button class="wnm" data-a="cvOpen" data-i="${esc(e.n)}" aria-label="Popis cviku"><b>${esc(e.n)}</b><span class="cvi">ⓘ</span></button><button class="ib" data-a="sheet" data-v="wmenu" data-i="${i}" aria-label="Možnosti cviku">⋯</button></div>`;
function wCard(e,i){if(e.k)return kCard(e,i);const W=DB.wo,g=MU(e.n);let k=0;const cur=e.sets.findIndex(s=>!s.done&&!s.w&&!s.d);
 // týždenné série partie = uložené (weekSets) + odfajknuté v tomto tréningu; zahrievacie a drop sa nerátajú
 const n=W.ex.reduce((G,x)=>addSets(G,x.n,x.sets.filter(s=>s.done&&!s.w&&!s.d).length),weekSets())[g]||0,T=Math.round(GOAL*1.5);
 return `<div class="wcard">${wHead(e,i)}
 ${e.uni?`<div class="wuni">Unilaterálne · opakovania na každú stranu</div>`:""}${e.tip?`<div class="wuni">↑ ${esc(e.tip)}</div>`:""}
 <div class="wsets"><div class="wplus"><button class="wwarm" data-a="wwarm" data-i="${i}">＋ Zahrievacia séria</button><button class="wwarm wdrop" data-a="wdrop" data-i="${i}">＋ Drop séria</button></div>
 ${e.sets.map((s,j)=>`<div class="wrow ${DB.rirOn?"rr":""} ${s.done?"ok":""} ${s.w?"w":""} ${s.d?"d":""} ${j==cur?"cur":""}"><span class="wn">${s.w?"Z":s.d?"D":++k}</span>
  <label class="wi"><input inputmode="decimal" data-wk="${i}:${j}:kg" value="${s.kg}" placeholder="${s.ph[0]||0}" aria-label="Váha"><span>kg</span></label><span class="mu">×</span>
  <label class="wi"><input inputmode="numeric" data-wk="${i}:${j}:r" value="${s.r}" placeholder="${s.ph[1]||0}" aria-label="Opakovania"><span>${e.uni?"/str.":"opak."}</span></label>
  ${DB.rirOn?s.w||s.d?"<span></span>":rirI(i,j,s):""}<button class="wc" data-a="wchk" data-i="${i}:${j}" aria-label="Séria hotová">✓</button></div>`).join("")}
 <div class="wpm"><button data-a="wdel" data-i="${i}" aria-label="Odobrať sériu">−</button><button data-a="wadd" data-i="${i}" aria-label="Pridať sériu">＋</button></div></div>
 <div class="wweek"><div class="row"><span class="mu up">Týždenné série · ${g}</span><b>${n}<span class="mu">/${GOAL}</span></b></div>
  <div class="wseg">${[...Array(T)].map((_,q)=>`<i class="${q<6?"":q<GOAL?"gr":"pk"} ${q<n?"on":""}"></i>`).join("")}</div>
  <div class="row sm mu" style="justify-content:flex-start;gap:12px"><span><i class="dot" style="background:var(--ac)"></i>Rastová zóna</span><span><i class="dot" style="background:var(--today)"></i>Maximálny rast</span></div></div></div>`}
/* kardio v tréningu: čas, (vzdialenosť), intenzita → spálené kalórie hneď počas zadávania */
function kCard(e,i){const K=kardio(e.n);
 return `<div class="wcard ${e.done?"kok":""}">${wHead(e,i)}<div class="wuni">Kardio · ${esc(K[5])}</div>
 <div class="wsets"><div class="kgr${K[4]?"":" k1"}"><label class="wi"><input inputmode="numeric" data-wk="${i}:c:min" value="${e.min}" placeholder="${e.ph[0]}" aria-label="Minúty"><span>min</span></label>
  ${K[4]?`<label class="wi"><input inputmode="decimal" data-wk="${i}:c:km" value="${e.km}" placeholder="${e.ph[1]||0}" aria-label="Vzdialenosť"><span>km</span></label>`:""}</div>
  <div class="seg w" style="margin:10px 0">${INT.map((t,k)=>`<button class="${k==(e.int??1)?"on":""}" data-a="kint" data-i="${i}:${k}">${t}</button>`).join("")}</div>
  <button class="btn big kchk" data-a="kchk" data-i="${i}">${e.done?"✓ Hotovo":"Odfajknúť"}</button></div>
 <div class="wweek"><div class="row"><span class="mu up">Spálené kalórie</span><b>≈ <span id="kc${i}">${kcalK({...e,min:e.min||e.ph[0]})}</span> kcal</b></div>
  <div class="mu sm">MET ${String(K[1+(e.int??1)]).replace(".",",")} · podľa tvojej váhy, výšky a veku${ST.watch?" · s hodinkami z tepu":""}</div></div></div>`}
// po vykreslení posunie karty na aktuálny cvik (vykreslenie inak vráti posun na začiatok)
function wScroll(){const c=$(".wcar");if(c&&c.children[DB.wo.i])c.scrollLeft=c.children[DB.wo.i].offsetLeft-c.children[0].offsetLeft}
// lišta oddychu: Reset · čas s ikonou upraviť (✎ otvorí panel s dĺžkou oddychu) · Štart/Pauza
const restBar=()=>`<div class="wrest" id="wrest" style="--p:${RT.run?1-RT.left/(DB.rest||1):0}"><button class="wrl" data-a="rt" data-i="reset">Reset</button>
 <button class="wrt" data-a="sheet" data-v="rest" aria-label="Upraviť dĺžku oddychu"><b id="rtT" class="${RT.run?"run":""}">${fmt(RT.run?RT.left:DB.rest)}</b></button>
 <button class="wrs" data-a="rt" data-i="go">${RT.run?"Pauza":"Štart"}</button></div>`;
/* panel „Oddych medzi sériami“: − ubere a ＋ pridá 10 s, čas sa dá aj napísať (sekundy alebo m:ss, aj 0) */
SHEETS.rest=()=>hdl("")+`<div class="shc rtc"><b>Oddych medzi sériami</b><div class="rtv"><button class="ib" data-a="rt" data-i="-" aria-label="O 10 sekúnd menej">−</button>
 <input id="rtIn" inputmode="numeric" value="${fmt(DB.rest)}" aria-label="Dĺžka oddychu"><button class="ib" data-a="rt" data-i="+" aria-label="O 10 sekúnd viac">＋</button></div></div>`;
// „90“ → 90 s, „1:30“ → 90 s
const rtParse=v=>{const t=String(v).trim().split(":").map(x=>parseInt(x)||0);return Math.max(0,Math.min(3600,t.length>1?t[0]*60+t[1]:t[0]))};

Object.assign(VIEWS,{
 /* Split: dve okná – Splity (pomenované tréningy) a Rutiny (poradie dní) */
 splits:()=>({t:"Split",w:SPT,r:SPT=="Rutiny"?`<button class="btn" data-a="rdSave">Uložiť</button>`:"",h:seg("spt","",["Splity","Rutiny"],SPT)+(SPT=="Rutiny"?rutHTML():`<p class="mu" style="margin:12px 0">Split je pomenovaný tréning s cvikmi v poradí, v akom ich cvičíš.</p>
  <div class="grp">${Object.keys(DB.ex).map(n=>row("splEdit","",n,esc(n),esc(DB.ex[n].slice(0,3).join(", ")+(DB.ex[n].length>3?"…":"")))).join("")||'<div class="rw mu">Zatiaľ žiadny split</div>'}</div>
  <button class="btn big" style="width:100%" data-a="splEdit" data-i="">＋ Nový split</button>
  <button class="btn big g aib" style="width:100%;margin-top:8px" data-a="go" data-v="aisplit">✨ Vygenerovať split pomocou AI</button>`)}),
 /* úprava splitu: názov, cviky, poradie */
 split:()=>({t:SD.old?"Upraviť split":"Nový split",r:`<button class="btn" data-a="sdSave">Uložiť</button>`,h:`<div class="lab">Názov</div><input id="sdn" value="${esc(SD.n)}" placeholder="napr. Push, Nohy, Chrbát + biceps" maxlength="30">
  <div class="lab">Cviky · poradie</div><div class="mu sm" style="margin:-2px 4px 8px">Ťukni na cvik a uvidíš, ako sa robí. Poradie zmeníš potiahnutím za ≡, cvik vymeníš cez ⇄. Šípkou rozbalíš pracovné, zahrievacie a drop série cviku.</div>
  <div class="grp sdl">${SD.ex.map((x,i)=>{const c=SD.cfg[x]||{},k=isK(x),o=SDO.has(x);
   // zbalený riadok ukazuje súhrn nastavenia, napr. „Nohy · 3 série · 1 zahr. · 1 drop“
   const sum=k?`Kardio · ${c.min||20} min`:[MU(x),(n=>n+(n==1?" séria":n<5?" série":" sérií"))(c.s||1),c.wu?c.wu+" zahr.":"",c.ds?c.ds+" drop":""].filter(Boolean).join(" · ");
   return `<div class="rw sdr ${o?"open":""}" data-i="${i}"><div class="sdt"><span class="sdh" aria-label="Potiahni a zmeň poradie">≡</span><span class="mu sdn">${i+1}</span><button class="dtn" data-a="cvOpen" data-i="${esc(x)}" aria-label="Popis cviku ${esc(x)}"><b>${esc(x)} <span class="cvi">ⓘ</span></b><span class="mu sm">${esc(sum)}</span></button>
   <span class="row" style="gap:4px;flex:none"><button class="ib sm2" data-a="sdSwap" data-i="${i}" aria-label="Vymeniť cvik">⇄</button><button class="ib sm2" data-a="sdDel" data-i="${i}" aria-label="Odstrániť">✕</button><button class="ib sm2 sdo" data-a="sdOpen" data-i="${esc(x)}" aria-expanded="${o}" aria-label="Nastavenie sérií"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></span></div>
   ${o?`<div class="sdc">${k?stp(i,"min",c.min||20,"Čas","min"):stp(i,"s",c.s||1,"Pracovné série")+stp(i,"wu",c.wu||0,"Zahrievacie")+stp(i,"ds",c.ds||0,"Drop série")}</div>`:""}</div>`}).join("")||'<div class="rw mu">Zatiaľ žiadne cviky</div>'}
   ${row("libOpen","split","","＋ Pridať cvik","Viac ako 370 cvikov aj s variáciami (kladka, stroj, činky…) a kardio")}</div>
  <button class="btn big" style="width:100%" data-a="sdSave">Uložiť split</button>${SD.old?`<button class="btn g" style="width:100%;margin-top:8px;color:var(--bad)" data-a="sdRm">Zmazať split</button>`:""}`}),
 /* výber cviku z knižnice */
 lib:()=>({t:"Pridať cvik",r:`<button class="btn" data-a="back">Hotovo</button>`,h:`<input id="lq" value="${esc(PKq)}" placeholder="Hľadať cvik… (napr. cable, row, curl)" style="margin-bottom:10px">
  ${chips("pkG",[...LIBG,"Kardio"],PKg)}${PKg=="Kardio"?"":chips("pkE",Object.values(EQ),PKe)}<div id="llst">${libHTML(PKq)}</div>`}),
 /* prebiehajúci tréning – bez hornej lišty, karty cvikov sa posúvajú do strán */
 wo:()=>{const W=DB.wo;if(!W)return{t:"Tréning",h:`<p class="mu">Žiadny prebiehajúci tréning.</p>`};delete W.t1; // návrat zo súhrnu = tréning pokračuje
  return{t:W.n,nohd:true,after:wScroll,h:`<div class="wo"><div class="wtop"><div><div class="mu" id="wclock">${fmt((Date.now()-W.t0)/1000)}</div><h1>${esc(W.n)}</h1></div>
   <button class="wx" data-a="wx" aria-label="Zrušiť tréning">✕</button><button class="wend" data-a="wend">Ukončiť</button></div>
   <div class="wcar">${W.ex.map(wCard).join("")}<div class="wcard wadd"><b style="font-size:19px">Ďalší cvik</b><div class="mu sm">Pridaj cvik z knižnice – aj variácie na kladke či stroji.</div><button class="btn big" data-a="libOpen" data-v="wo" data-i="">＋ Pridať cvik</button></div></div>
   <div class="wdots">${[...W.ex,0].map((_,k)=>`<i data-a="wgo" data-i="${k}" class="${k==W.i?"on":""}"></i>`).join("")}</div>${restBar()}</div>`}}
});
// stepper v editore splitu: − hodnota +  (k = wu / ds / min)
const stp=(i,k,v,t,u="")=>`<span class="stp"><span class="mu">${t}</span><button data-a="sdCfg" data-i="${i}:${k}:-1" aria-label="Menej">−</button><b>${v}${u?" "+u:""}</b><button data-a="sdCfg" data-i="${i}:${k}:1" aria-label="Viac">＋</button></span>`;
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
 return hdl(esc(e.n))+`<div class="shc"><div class="grp">${e.k?"":`<button class="rw" data-a="wuni" data-i="${i}"><b>Unilaterálne</b><span class="sw ${e.uni?"on":""}"></span></button>
  <button class="rw" data-a="rirOn"><b>RIR</b><span class="sw ${DB.rirOn?"on":""}"></span></button>`}
  <button class="rw" data-a="wswap" data-i="${i}"><b>Vymeniť cvik</b><span class="mu">⇄</span></button>
  ${DB.wo.ex.length>1?`<button class="rw" data-a="sheet" data-v="wporadie" data-i="${i}"><b>Zmeniť poradie</b><span class="mu">≡</span></button>`:""}
  <button class="rw" data-a="wrem" data-i="${i}"><b style="color:var(--bad)">Odstrániť cvik</b></button></div></div>`};
/* okno „Zmeniť poradie“: cviky tréningu pod sebou, presúvajú sa potiahnutím za ≡ (rovnako ako v editore splitu) */
SHEETS.wporadie=()=>{const W=DB.wo;if(!W)return "";
 return hdl("Poradie cvikov")+`<div class="shc"><div class="grp sdl" data-l="wo">${W.ex.map((e,k)=>`<div class="rw sdr"><div class="sdt"><span class="sdh" aria-label="Potiahni a zmeň poradie">≡</span><span class="mu sdn">${k+1}</span><div style="flex:1;min-width:0"><b>${esc(e.n)}</b><div class="mu sm">${esc(MU(e.n))}</div></div></div></div>`).join("")}</div></div>`};

/* ---------- akcie ---------- */
const pair=s=>String(s).split(":").map(Number);
Object.assign(ACT,{
 /* splity */
 splEdit:s=>{SD={old:s||"",n:s||"",ex:[...(DB.ex[s]||[])],cfg:JSON.parse(JSON.stringify(DB.exc[s]||{}))};S[tab].push({v:"split",bt:curT});render("push")},
 sdMv:s=>{const[i,d]=pair(s);mvIn(SD.ex,i,d);render()},sdDel:s=>{SD.ex.splice(s,1);render()},
 // pracovné série (1–10), zahrievacie (0–4), drop série (0–3), minúty kardia (po 5)
 sdCfg:s=>{const[i,k,d]=s.split(":"),x=SD.ex[+i],c=(SD.cfg[x]??={}),M={s:[1,10,1],wu:[0,4,1],ds:[0,3,1],min:[5,180,5]}[k];
  c[k]=Math.max(M[0],Math.min(M[1],(c[k]??(k=="min"?20:k=="s"?1:0))+d*M[2]));render()},
 sdOpen:x=>{SDO.has(x)?SDO.delete(x):SDO.add(x);render()},
 sdSwap:i=>{PK={to:"sdswap",i:+i};PKg=MU(SD.ex[i]);PKe="";PKq="";S[tab].push({v:"lib",bt:curT});render("push")},
 sdSave:()=>{const n=SD.n.trim();if(!n)return toast("Zadaj názov splitu");if(n=="Voľno")return toast("Názov „Voľno“ patrí dňu voľna");
  if(n!=SD.old&&DB.ex[n])return toast("Split s týmto názvom už existuje");if(!SD.ex.length)return toast("Pridaj aspoň jeden cvik");
  if(SD.old&&SD.old!=n){delete DB.ex[SD.old];if(DB.extra[SD.old]){DB.extra[n]=DB.extra[SD.old];delete DB.extra[SD.old]}swapName(SD.old,n)}
  DB.ex[n]=[...SD.ex];DB.exc[n]=Object.fromEntries(SD.ex.filter(x=>SD.cfg[x]).map(x=>[x,SD.cfg[x]]));
  if(SD.old&&SD.old!=n)delete DB.exc[SD.old];popN(1);toast("Split uložený: "+n)},
 sdRm:()=>{if(!confirm(`Zmazať split „${SD.old}“? Dni s týmto splitom budú voľné.`))return;delete DB.ex[SD.old];swapName(SD.old,"Voľno");popN(1);toast("Split zmazaný")},
 /* výber cviku */
 libOpen:(s,t)=>{PK={to:t.dataset.v,w:s};PKg="";PKe="";PKq="";S[tab].push({v:"lib",bt:curT});render("push")},
 pkG:s=>{PKg=s;render()},pkE:s=>{PKe=s;render()},
 pkAdd:x=>{const tog=L=>{const i=L.indexOf(x);i<0?L.push(x):L.splice(i,1)};
  if(PK.to=="split")tog(SD.ex);
  else if(PK.to=="day")tog(DB.extra[PK.w]??=[]);
  else if(PK.to=="swap"){const e=DB.wo.ex[PK.i];DB.wo.ex[PK.i]={...newEx(x),uni:!!e.uni};popN(1);return toast("Cvik vymenený: "+x)}
  else if(PK.to=="sdswap"){const o=SD.ex[PK.i];if(o!=x&&SD.ex.includes(x))return toast(x+" už v splite je");SD.ex[PK.i]=x;
   if(SD.cfg[o]&&!isK(o)==!isK(x))SD.cfg[x]=SD.cfg[o];delete SD.cfg[o];popN(1);return toast("Cvik vymenený: "+x)}
  else if(PK.to=="denswap"){const L=denL(PK.w),o=L[PK.i],C=DB.exc[PK.w];if(o!=x&&L.includes(x))return toast(x+" už v tréningu je");L[PK.i]=x;
   if(C?.[o]){if(!isK(o)==!isK(x))C[x]=C[o];delete C[o]}popN(1);return toast("Cvik vymenený: "+x)}   // nastavenie sérií prejde na nový cvik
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
 wstart:w=>{if(!DB.wo)DB.wo={n:w,t0:Date.now(),i:0,ex:exs(w).map(x=>newEx(x,exCfg(w,x)))};S[tab].push({v:"wo",bt:curT});render("push")},
 wgo:k=>{const c=$(".wcar");c?.scrollTo({left:c.children[k].offsetLeft-c.children[0].offsetLeft,behavior:"smooth"})},
 wchk:s=>{const[i,j]=pair(s),x=DB.wo.ex[i].sets[j];
  if(!x.done){x.kg=x.kg||String(x.ph[0]||0);x.r=x.r||String(x.ph[1]||"");if(!(+x.r>0))return toast("Zadaj počet opakovaní");
   if(!x.w&&!x.d&&DB.rirOn&&x.rir==null)x.rir=0;   // prázdne „v zálohe“ = 0 (do zlyhania)
   x.done=true;if(!x.w&&!x.d&&DB.rest>0){RT.left=DB.rest;RT.run=true;   // drop séria ide hneď bez oddychu
    DB.wo.ex[i].sets.slice(j+1).forEach(y=>{if(!y.w&&!y.d&&!y.done&&!y.kg&&!(+y.ph[0]))y.ph=[x.kg,x.r]})}}else x.done=false   // po pracovnej sérii sa spustí oddych; ďalšie prázdne série dostanú rovnakú váhu ako návrh
  DB.wo.i=i;render()},
 wwarm:i=>{const e=DB.wo.ex[i],w=e.sets.filter(s=>s.w).length,top=+(e.sets.find(s=>!s.w)?.ph[0])||0;
  e.sets.splice(w,0,{w:1,kg:"",r:"",done:false,ph:[top?r25k(top*.5):"",10]});DB.wo.i=i;render()},  // zahrievacia ≈ 50 % váhy
 // drop séria na koniec: o 20 % ľahšia než posledná séria, hneď bez oddychu
 wdrop:i=>{const e=DB.wo.ex[i],l=e.sets.filter(s=>!s.w).at(-1),kg=+(l?.kg||l?.ph[0])||0;
  e.sets.push({d:1,kg:"",r:"",done:false,ph:[kg?r25k(kg*.8):"",l?.r||l?.ph[1]||10]});DB.wo.i=i;render()},
 // nová pracovná séria – pred drop série (tie idú vždy na koniec)
 wadd:i=>{const e=DB.wo.ex[i],l=e.sets.filter(s=>!s.w&&!s.d).at(-1),j=e.sets.findIndex(s=>s.d);
  e.sets.splice(j<0?e.sets.length:j,0,{w:0,kg:"",r:"",done:false,rir:null,ph:l?[l.kg||l.ph[0],l.r||l.ph[1]]:["",10]});DB.wo.i=i;render()},
 rirOn:()=>{DB.rirOn=!DB.rirOn;SH=null;render()},
 /* kardio */
 kint:s=>{const[i,k]=pair(s);DB.wo.ex[i].int=k;DB.wo.i=i;render()},
 kchk:i=>{const e=DB.wo.ex[i];if(!e.done){e.min=e.min||String(e.ph[0]||"");if(!(+e.min>0))return toast("Zadaj čas v minútach");if(!e.km&&+e.ph[1])e.km=String(e.ph[1])}
  e.done=!e.done;DB.wo.i=+i;render()},
 wdel:i=>{const e=DB.wo.ex[i];if(e.sets.length)e.sets.pop();DB.wo.i=i;render()},
 wswap:i=>{SH=null;PK={to:"swap",i};PKg=MU(DB.wo.ex[i].n);PKe="";PKq="";S[tab].push({v:"lib",bt:curT});render("push")},
 wuni:i=>{const e=DB.wo.ex[i];e.uni=!e.uni;SH=null;render()},
 wrem:i=>{DB.wo.ex.splice(i,1);DB.wo.i=Math.max(0,Math.min(DB.wo.i,DB.wo.ex.length-1));SH=null;render()},
 rt:s=>{if(s=="go"){if(!RT.run&&RT.left<=0)RT.left=DB.rest;RT.run=!RT.run}else if(s=="reset"){RT.run=false;RT.left=DB.rest}
  else{const d=s=="+"?10:-10;DB.rest=Math.max(0,Math.min(3600,DB.rest+d));if(RT.run)RT.left=Math.max(0,RT.left+d);const q=$("#rtIn");if(q)q.value=fmt(DB.rest)}setT("wrest",restBar().replace(/^<div[^>]*>|<\/div>$/g,""),1);$("#wrest")?.style.setProperty("--p",RT.run?1-RT.left/(DB.rest||1):0)},
 wx:()=>{if(!confirm("Zrušiť tréning? Odfajknuté série sa neuložia."))return;DB.wo=null;RT.run=false;goTrain()},
 /* Ukončiť → najprv súhrn tréningu (src/trening-suhrn.js): tam sa dá opraviť a až potom uložiť,
    alebo sa vrátiť späť do tréningu. Čas sa zastaví v momente ťuknutia na Ukončiť (W.t1). */
 wend:()=>{const W=DB.wo,cnt=W.ex.reduce((a,e)=>a+e.sets.filter(s=>s.done&&!s.w).length+(e.k&&e.done?1:0),0);
  if(!cnt){if(confirm("Nie je odfajknutá žiadna séria. Ukončiť bez uloženia?")){DB.wo=null;RT.run=false;goTrain()}return}
  W.t1=Date.now();RT.run=false;S[tab].push({v:"wsum",bt:"Tréning"});render("push")}
});

/* ---------- vstupy bez prekreslenia (aby neskákal kurzor) ---------- */
root.addEventListener("input",e=>{if(mode!="app")return;const t=e.target;
 if(t.dataset.wk&&DB.wo){const[i,j,f]=t.dataset.wk.split(":"),e=DB.wo.ex[i],v=t.value.replace(",",".");
  if(j=="c"){e[f]=v;setT("kc"+i,kcalK({...e,min:e.min||e.ph[0]}))}   // kardio: minúty / km → hneď prepočíta kalórie
  else e.sets[j][f]=f=="rir"?(v===""?null:+v):v}
 if(t.id=="lq"){PKq=t.value;setT("llst",libHTML(PKq),1)}if(t.id=="sdn")SD.n=t.value});
root.addEventListener("change",e=>{if(mode!="app")return;const t=e.target;
 if(t.dataset.rd!==undefined){RD.days[+t.dataset.rd]=t.value;render()}
 if(t.dataset.wk&&S[tab].at(-1).v=="wsum")render();   // oprava v súhrne → prepočíta objem, rekordy a kalórie
 if(t.id=="rtIn"){DB.rest=rtParse(t.value);t.value=fmt(DB.rest);if(!RT.run)RT.left=DB.rest;setT("wrest",restBar().replace(/^<div[^>]*>|</div>$/g,""),1)}   // napísaný čas oddychu
 if(t.id=="rds"&&t.value){RD.start=t.value;render()}});
// posun kariet prstom → zapamätáme aktuálny cvik a posunieme bodky
root.addEventListener("scroll",e=>{const c=e.target;if(!c.classList?.contains("wcar")||!DB.wo||c.children.length<2)return;
 const k=Math.round(c.scrollLeft/(c.children[1].offsetLeft-c.children[0].offsetLeft));if(k==DB.wo.i)return;DB.wo.i=k;
 document.querySelectorAll(".wdots i").forEach((d,j)=>d.classList.toggle("on",j==k))},true);

/* ---------- editor splitu: zmena poradia potiahnutím za ≡ ----------
   Riadok ide za prstom, ostatné sa odsúvajú; po pustení sa cvik presunie v SD.ex.
   Rám iPhonu na počítači je zmenšený (--ph-s), preto posun prstu delíme mierkou. */
root.addEventListener("pointerdown",e=>{const h=e.target.closest?.(".sdh");if(!h)return;
 const row=h.closest(".sdr"),rows=[...row.parentNode.querySelectorAll(".sdr")],i=rows.indexOf(row),
  sc=row.getBoundingClientRect().height/row.offsetHeight||1,mid=rows.map(r=>r.offsetTop+r.offsetHeight/2),y0=e.clientY;
 let to=i;e.preventDefault();h.setPointerCapture(e.pointerId);row.classList.add("drag");
 const mv=ev=>{const dy=(ev.clientY-y0)/sc,c=mid[i]+dy;to=mid.reduce((b,m,k)=>Math.abs(m-c)<Math.abs(mid[b]-c)?k:b,0);
  row.style.transform=`translateY(${dy}px)`;
  rows.forEach((r,k)=>{if(r==row)return;const s=i<to&&k>i&&k<=to?-row.offsetHeight:i>to&&k<i&&k>=to?row.offsetHeight:0;r.style.transform=s?`translateY(${s}px)`:""})};
 const up=()=>{h.removeEventListener("pointermove",mv);h.removeEventListener("pointerup",up);h.removeEventListener("pointercancel",up);
  const P=row.parentNode.dataset,L=P.l=="wo"?DB.wo.ex:P.l=="den"?denL(P.w):SD.ex,cur=L[DB.wo?.i];   // cur = cvik, na ktorom práve som
  if(to!=i){const[x]=L.splice(i,1);L.splice(to,0,x);if(L==DB.wo?.ex)DB.wo.i=Math.max(0,L.indexOf(cur));window.Capacitor?.Plugins?.Haptics?.impact({style:"MEDIUM"}).catch(()=>{})}render()};
 h.addEventListener("pointermove",mv);h.addEventListener("pointerup",up);h.addEventListener("pointercancel",up)});

/* ---------- sekundový tik: čas tréningu a odpočet oddychu ---------- */
setInterval(()=>{if(!DB.wo)return;setT("wclock",fmt((Date.now()-DB.wo.t0)/1000));
 if(ST.watch&&!DB.wo.t1){DB.wo.hs=(DB.wo.hs||0)+HR.v;DB.wo.hn=(DB.wo.hn||0)+1}   // tep z hodiniek počas tréningu → priemer pre kalórie
 if(!RT.run)return;RT.left--;const b=$("#wrest");b?.style.setProperty("--p",1-RT.left/(DB.rest||1));setT("rtT",fmt(Math.max(0,RT.left)));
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
