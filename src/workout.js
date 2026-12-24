/* ============================================================
   TRÉNINGY – editor tréningov, knižnica cvikov a obrazovka tréningu
   • Tréning = pomenovaný zoznam cvikov v poradí (DB.ex[názov]), napr. Push, Pull, Legs.
   • Split   = poradie dní (tréning / kardio / voľno), ktoré sa opakuje dookola → src/splity.js;
     aktívny split je v DB.rut a samo vyplní kalendár (wOf v mobile.js).
   • Prebiehajúci tréning (DB.wo): série kg × opakovania, zahrievacie série,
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
const SDO=new Set();                  // cviky v editore splitu s rozbaleným nastavením sérií
let PK={to:"split"},PKg="",PKe="",PKq="";   // výber cviku: kam pridávame, filter partie, vybavenia a hľadaný text
const RT={left:0,run:false};         // odpočet oddychu

/* ---------- pomocné funkcie ---------- */
const mvIn=(L,i,d)=>{const j=i+d;if(j<0||j>=L.length)return;[L[i],L[j]]=[L[j],L[i]]}; // posun položky v zozname
// premenovanie / zmazanie splitu – opraví aj týždenné plány, rutinu a naplánované dni
function swapName(a,b){PLANS.forEach(p=>{for(const d in p[1])if(p[1][d]==a)p[1][d]=b});
 DB.rut.days=DB.rut.days.map(x=>x==a?b:x);for(const k in DB.plan)if(DB.plan[k]==a)DB.plan[k]=b}
const r25k=x=>Math.round(x/2.5)*2.5; // zaokrúhlenie na kotúče 2,5 kg
/* nový cvik do tréningu: začína JEDNOU pracovnou sériou (ďalšie pridáš ＋), pred ňou zahrievacie
   a za ňou drop série podľa nastavenia v splite (c = DB.exc[split][cvik]).
   Sivé hodnoty v poliach = presne to, čo si dal minule (len na pozretie – keď napíšeš novú váhu, zmiznú).
   Návrh na dnes:
   • progresívne preťaženie zapnuté (poOn): cieľ je rovno v poliach (farebné predvyplnené číslo, bez textu) – keď si minule
     vo všetkých sériách dal cieľové opakovania, o krok viac (veľká činka a Smith +2,5 kg, inak +1 kg), inak tá istá váha,
   • vypnuté: riadok pod názvom cviku (e.tip) – ak ti minule ostali 3+ opakovania v zálohe (RIR), navrhne o 2,5 kg viac. */
/* RIR a progresívne preťaženie platia VŠADE: prepnutie pri jednom cviku ich prepne pri všetkých cvikoch a tréningoch (vsade).
   DB.rirOn / DB.poOn = spoločné nastavenie; DB.rirC, DB.po[x].on, c.rir a c.po sú len staré voľby po cvikoch, pri prepnutí sa zmažú. */
DB.poOn=false;
DB.po={};   // {cvik:{r cieľové opakovania}} – cieľ má každý cvik vlastný
DB.rirC={};
function vsade(k,v){const c0=k=="rir"?"rir":"po";DB[k=="rir"?"rirOn":"poOn"]=v;if(k=="rir")DB.rirC={};else for(const x in DB.po)delete DB.po[x].on;
 for(const C of[...Object.values(DB.exc),SD.cfg])for(const x in C)delete C[x][c0];
 for(const e of DB.wo?.ex||[])if(!e.k){if(k=="rir")e.ri=v;else{e.po=v;poNastav(e)}}
 toast((k=="rir"?"RIR":"Progresívne preťaženie")+(v?" zapnuté pri všetkých cvikoch":" vypnuté pri všetkých cvikoch"))}
DB.pozn={}; // poznámky ku cvikom {cvik:"text"}
const poOn=(x,c={})=>!isK(x)&&!!(c.po??DB.po[x]?.on??DB.poOn);
const poCiel=(x,c={})=>Math.max(1,parseInt(c.por??DB.po[x]?.r)||{viac:10,izo:12,core:15}[odpTyp(x)]||8);
const poKrok=x=>/^(Barbell|Smith|EZ Bar|Trap Bar)$/.test(cvInfo(x).eq)?2.5:1;
const rirX=(x,c={})=>!!(c.rir??DB.rirC[x]??DB.rirOn);
const rirE=e=>e.ri??DB.rirOn;   // RIR v rozbehnutom cviku (staršie tréningy bez e.ri → všeobecné nastavenie)
// cieľ progresívneho preťaženia na dnes z minulých sérií L: {top minulá najvyššia váha, kg, r} alebo null (cvik bez váhy či histórie)
function poDnes(x,c,L){const P=(L||[]).filter(s=>+s[0]>0),top=Math.max(0,...P.map(s=>+s[0]));if(!poOn(x,c)||!top)return null;
 const r=poCiel(x,c);return{top,r,kg:P.filter(s=>+s[0]>=top).every(s=>+s[1]>=r)?+(top+poKrok(x)).toFixed(2):top}}
// cieľ do predvyplnených polí: série s minulou najvyššou váhou dostanú kg × r (s.cl = farebne), ľahšie ostanú ako minule; s.p0 = pôvodné hodnoty
function poPh(x,c,L,sets){const D=poDnes(x,c,L);for(const s of sets){if(s.w||s.d||s.done)continue;s.p0??=[s.ph,s.ph2];[s.ph,s.ph2]=s.p0;s.cl=0;
  if(D&&+s.ph[0]>=D.top){s.ph=[D.kg,D.r];if(s.ph2)s.ph2=[D.kg,D.r];s.cl=1}}
 wuPh(sets)}
const minule=x=>DB.prev[x]||(DB.log[x]?.length?DB.log[x]:null);
const poNastav=e=>{const c={...DB.exc[DB.wo?.n]?.[e.n],po:e.po};e.tip=poTip(e.n,c,minule(e.n));poPh(e.n,c,minule(e.n),e.sets)};
/* navrhnutá rozcvička podľa počtu zahrievacích sérií: [podiel pracovnej váhy, opakovania] – váha rastie, opakovania klesajú,
   aby sval pred pracovnou sériou nebol unavený. Pracovná váha = napísaná v prvej pracovnej sérii, inak predvyplnená. */
const WUP=[[],[[.5,10]],[[.5,10],[.75,5]],[[.4,10],[.6,6],[.8,3]],[[.4,10],[.55,6],[.7,4],[.85,2]]];
const wuPlan=n=>n<5?WUP[n]:[...Array(n-4).fill(WUP[4][0]),...WUP[4]];
const wuTxt=n=>wuPlan(n).map(([p,r])=>`${Math.round(p*100)} % × ${r}`).join(" · ");
function wuPh(sets){const W=sets.filter(s=>s.w),p=sets.find(s=>!s.w&&!s.d),top=+(p?.kg||p?.ph?.[0])||0;
 wuPlan(W.length).forEach(([k,r],i)=>{if(!W[i].done)W[i].ph=[top?Math.min(top,Math.max(2.5,r25k(top*k))):"",r]})}
// návrh váhy na dnes z minulých sérií L (len keď je progresívne preťaženie vypnuté)
function poTip(x,c,L){if(!L?.length||poOn(x,c))return "";
 return L[0][2]>=3&&+L[0][0]>0?`Minule ti ostali ${L[0][2]}+ opak. v zálohe → skús ${wt(r25k(+L[0][0]+2.5))}`:""}
function newEx(x,c={}){
 if(isK(x)){const p=DB.prevK[x]||[],{min,km,...ck}=c;return{n:x,k:1,sets:[],min:"",km:"",int:p[2]??1,done:false,kmh:"",skl:"",m:"",W:"",po:"",sk:"",kg:"",ph:[min||p[0]||20,km||p[1]||""],pk:{...p[3],...ck}}} // nastavenie z tréningu má prednosť pred minulým razom
 const L=minule(x),b=best(x),p=L?[...L[0]]:[b||"",parseInt(c.op)||10];
 const ph=[p[0],p[1]],wu=c.wu||0,ds=c.ds||0,ps=c.s||1;
 // pracovné série: počet zo splitu (predvolene 1), sivé hodnoty zo zodpovedajúcej minulej série
 const prac=[...Array(ps)].map((_,j)=>({w:0,kg:"",r:"",done:false,rir:null,ph:j&&L?.[j]?[L[j][0],L[j][1]]:[...ph],ph2:L?.[j]?.[4]?[L[j][3],L[j][4]]:undefined}));
 const warm=[...Array(wu)].map(()=>({w:1,kg:"",r:"",done:false,ph:["",10]}));poPh(x,c,L,[...warm,...prac]); // cieľ dneška a navrhnutá rozcvička
 const top=+prac[0].ph[0]||0;
 // drop série: každá o ~20 % ľahšia než predošlá, opakovania „do zlyhania“
 const drop=[...Array(ds)].map((_,k)=>({d:1,kg:"",r:"",done:false,ph:[top?r25k(top*.8**(k+1)):"",ph[1]]}));
 return{n:x,uni:jeUni(x,c),ri:rirX(x,c),po:poOn(x,c),rest:c.rest??null,tip:poTip(x,c,L),sets:[...warm,...prac,...drop]}}
const exCfg=(w,x)=>DB.exc[w]?.[x]||{};
/* Unilaterálny cvik = každá strana zvlášť: jedna séria má dva riadky polí (Ľ: kg, r, rir · P: kg2, r2, rir2).
   Zapnúť sa dá pri každom cviku – v úprave tréningu (cfg.uni) aj počas tréningu (⋯); voľba sa pamätá v DB.uni[cvik].
   Cviky „Single Arm/Leg …“ ho majú zapnutý samy. */
DB.uni={};
const jeUni=(x,c={})=>!isK(x)&&!!(c.uni??DB.uni[x]??/Single (Arm|Leg)/.test(x));
const STRANA={SK:["Ľ","P"],EN:["L","R"],CS:["L","P"]},strana=k=>`<i class="wstr">${(STRANA[ST.lang]||STRANA.SK)[k]}</i>`;
// objem série v kg – pri unilaterálnom cviku obe strany spolu
const objS=(s,uni)=>(+s.kg||0)*(+s.r||0)+(uni?(+s.kg2||0)*(+s.r2||0):0);
// sivé hodnoty pravej strany: minulý tréning, inak to isté čo ľavá
const ph2=s=>s.ph2||s.ph||[];

/* ---------- odhad dĺžky tréningu ----------
   Série a opakovania sú tie isté, aké tréning ponúkne po „Začať“ (newEx – minulé opakovania, inak 10).
   Jedna séria = opakovania × 4 s (2 s hore, 2 s dole) + 20 s príprava (nabrať váhu, nastaviť stroj).
   Po pracovnej sérii oddych podľa nastavenia (DB.rest), po zahrievacej 60 s, drop séria ide hneď.
   Prechod na ďalší cvik 2 min, kardio podľa minút v splite. Výsledok zaokrúhlený nahor na 5 min (v gyme to skôr trvá dlhšie). */
const T_OPAK=4,T_PRIP=20,T_ZAHR=60,T_PRESUN=120;
function trvanie(w){const E=exs(w).map(x=>newEx(x,exCfg(w,x)));let cv=0,od=0,pr=0;
 E.forEach((e,i)=>{if(i)pr+=T_PRESUN;
  if(e.k){cv+=(+e.ph[0]||20)*60;return}
  e.sets.forEach((s,j)=>{cv+=(+s.ph[1]||10)*T_OPAK*(e.uni?2:1)+T_PRIP;const n=e.sets[j+1];if(n&&!n.d)od+=s.w?T_ZAHR:(e.rest??DB.rest)})});
 const m=x=>Math.round(x/60);return{min:Math.max(5,Math.ceil((cv+od+pr)/300)*5),cv:m(cv),od:m(od),pr:m(pr),E}}
// „3 série × 10 · 1 zahr. · 1 drop“
const serS=n=>n+(n==1?" séria":n>1&&n<5?" série":" sérií");
function exSum(e){if(e.k)return kTxt(kPln(e));const P=e.sets.filter(s=>!s.w&&!s.d),r=[...new Set(P.map(s=>s.ph[1]||10))].join("/"),
  wu=e.sets.filter(s=>s.w).length,ds=e.sets.filter(s=>s.d).length;
 return [serS(P.length)+" × "+r,wu?wu+" zahr.":"",ds?ds+" drop":"",e.uni?"Ľ/P":""].filter(Boolean).join(" · ")}
/* obrazovka pod okom na karte tréningu: čo sa v daný deň cvičí, koľko sérií a ako dlho to potrvá */
// veľký názov tréningu v obsahu (lišta hore je bez nadpisu), postava so svalmi tréningu, dĺžka, cviky
/* ťuk na postavu alebo oko v karte tréningu → okno denTr s plynulým ODDIALENÍM postavy, Späť → znova PRIBLÍŽENIE.
   Postava na karte je priblížená (obrázok .tz vo výreze .tzc), v okne je celá (.telo.f). Pre každú polovicu (predná, zadná):
   - otvorenie: nová celá postava začne presne tam a tak veľká ako priblížená na karte (transform) a orezaná na výrez karty
     (clip-path v %), potom sa zmenší na svoje miesto a výrez sa otvorí → vyzerá to ako plynulé oddialenie kamery,
   - návrat: kópia celej postavy z okna (v <body>) sa naopak zväčší do priblíženia na karte a oreže na výrez.
   Okno sa zároveň roztiahne z obdĺžnika karty (pri návrate zmrští späť). Pri „obmedziť pohyb“ bez animácie. */
const DZ_O={duration:720,easing:"cubic-bezier(.32,.72,0,1)",fill:"both"}; // dlhší a mäkší dobeh (krivka ako animácie v iOS)
// obsah okna okrem postavy (názov, dĺžka, cviky) – pri otvorení sa plynulo objaví, nech nevyskočí naraz
const dzObsah=pg=>[...pg.querySelectorAll(".dth,.dtr,.sdl,.hd")];
const dzFade=(L,spat)=>L.forEach(e=>e.animate(spat?[{opacity:1},{opacity:0,offset:.45},{opacity:0}]:[{opacity:0},{opacity:0,offset:.35},{opacity:1}],{...DZ_O,easing:"ease-out"}).onfinish=a=>a.target.cancel());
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
 dzOkno(pg,K.C).onfinish=e=>e.target.cancel();dzFade(dzObsah(pg));
 H.forEach((h,i)=>{h.style.transformOrigin="0 0";h.animate([dzStav(h.getBoundingClientRect(),K.T[i],K.W[i]),dzPlno],DZ_O).onfinish=e=>e.target.cancel()})}
function denZoomSpat(){const H=[...document.querySelectorAll(".dtb .telo2>.telo")],R=H.map(h=>h.getBoundingClientRect()),stare=$(".pg"),sc=$(".scr")?.scrollTop||0;
 const kop=H.map((h,i)=>{const c=h.cloneNode(true);c.classList.add("dzk");Object.assign(c.style,{left:R[i].left+"px",top:R[i].top+"px",width:R[i].width+"px"});return c});
 const okno=stare?.cloneNode(true);S[tab].length-=1;render();const K=dzKarta(); // bez posunu (pop by kartu práve posúval a zle by sa zmerala)
 if(!K||K.T.length<2||H.length<2)return;
 // staré okno (kópia) sa zmrští do karty a stratí, kópie postavy sa priblížia do výrezu karty; skutočná postava karty počká
 if(okno){okno.style.cssText="position:absolute;inset:0;z-index:5";$(".phone").appendChild(okno);okno.querySelector(".scr").scrollTop=sc;
  okno.querySelectorAll(".dtb .telo2>.telo").forEach(h=>h.style.visibility="hidden");dzFade(dzObsah(okno),1);dzOkno(okno,K.C,1).onfinish=()=>okno.remove()}
 K.f.style.opacity=0;kop.forEach((c,i)=>{document.body.appendChild(c);
  c.animate([dzPlno,dzStav(R[i],K.T[i],K.W[i])],DZ_O).onfinish=()=>{c.remove();if(i)K.f.style.opacity=""}})}
Object.assign(ACT,{denZoom:k=>denZoom(k),
 // Späť z okna otvoreného cez kartu = priblíženie; inak obyčajný návrat
 back:(b0=>()=>{const t=S[tab].at(-1);if(t?.v=="denTr"&&t.z&&S[tab].at(-2)?.v=="train"&&!dzBezPohybu())return denZoomSpat();b0()})(ACT.back)});
VIEWS.denTr=k=>{const d=new Date(k+"T12:00:00"),w=wOf(d),T=trvanie(w),st=dstate(d),done=st=="d"||k==isoOf(TD);
 return{t:"",h:`<h1 class="dth">${esc(w)}</h1><div class="card dtb">${bodyZ(dayMap(w))}</div>
  <div class="card dtr"><div class="dtm">${T.min}<small> min</small></div>
  <div class="dts"><span><b>${T.cv} min</b>cvičenie</span><span><b>${T.od} min</b>oddych</span><span><b>${T.pr} min</b>presuny</span></div></div>
  <div class="row sdhd"><div class="lab">Cviky${T.E.length?" · "+T.E.length:""}</div></div>
  <div class="grp sdl" data-l="den" data-w="${esc(w)}">${T.E.map((e,i)=>{const n=done&&!e.k?(k==isoOf(TD)?(DB.log[e.n]||[]).length:DB.wks[k]?.[e.n]||0):0;
   return `<div class="rw sdr"><div class="sdt"><span class="sdh" aria-label="Potiahni a zmeň poradie">≡</span>
    <button class="dtn" data-a="go" data-v="exercise" data-i="${esc(e.n)}"><b>${esc(e.n)}</b><span class="mu sm">${esc(MU(e.n))} · ${exSum(e)}${n?" · "+serS(n)+" ✓":""}</span></button>
    <button class="ib sm2" data-a="sheet" data-v="denMenu" data-i="${k}|${i}" aria-label="Možnosti cviku">⋯</button></div></div>`}).join("")||'<div class="rw mu">Zatiaľ žiadne cviky</div>'}</div>
  <button class="btn sdadd" data-a="libOpen" data-v="day" data-i="${esc(w)}">＋ Pridať cvik</button>`}}; // pridanie cviku pod zoznamom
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
 const all=[...DB.lib.map(l=>isK(l[0])?[l[0],"Kardio","vlastné kardio","Kardio"]:[l[0],l[1],"vlastný cvik",""]),...LIB,
  ...KARDIO.map(k=>[k[0],"Kardio",k[5],"Kardio",kAkt(k[0])?.s]),
  ...AKT.filter(a=>kSport(a)&&!KARDIO.some(k=>k[0]==a.n)&&!DB.lib.some(l=>l[0]==a.n)).map(a=>[a.n,"Kardio",a.c,"Kardio",a.s])] // všetky športy zo Stravy
  .filter(l=>(!PKg||l[1]==PKg)&&(!PKe||l[3]==PKe));
 if(q)all.splice(0,all.length,...hFilter(all,q,l=>cvQ(l[0])+" "+l[1]+" "+l[2]+" "+(l[4]||""))); // aj s preklepmi (hFilter v mobile.js)
 const own=q&&!all.some(l=>l[0].toLowerCase()==q)?(PKg=="Kardio"?"":`<button class="rw" data-a="pkCustom" data-i=""><div><b>＋ Vlastný cvik „${esc(q)}“</b><div class="mu sm">${PKg||"Core"}</div></div></button>`)
  +`<button class="rw" data-a="pkCustom" data-i="Kardio"><div><b>＋ Vlastné kardio „${esc(q)}“</b><div class="mu sm">čas a intenzita</div></div></button>`:"";
 return `<div class="grp">${all.slice(0,150).map(l=>`<div class="rw cvrw"><button class="cvr" data-a="cvOpen" data-i="${esc(l[0])}" aria-label="Popis cviku ${esc(l[0])}"><b>${esc(l[0])}</b><div class="mu sm">${l[1]} · ${l[2]} <span class="cvi">· popis ›</span></div></button><button class="pkb ${have.includes(l[0])?"pkok":"mu"}" data-a="pkAdd" data-i="${esc(l[0])}" aria-label="${have.includes(l[0])?"Odobrať":"Pridať"}">${have.includes(l[0])?"✓":"＋"}</button></div>`).join("")||(own?"":'<div class="rw mu">Nič sa nenašlo</div>')}${own}</div>${all.length>150?`<div class="mu sm" style="text-align:center">…a ďalších ${all.length-150}. Spresni hľadanie.</div>`:""}`}
const chips=(a,L,cur)=>`<div class="chips">${["",...L].map(x=>`<button class="btn ${cur==x?"":"g"}" data-a="${a}" data-i="${esc(x)}">${x||"Všetko"}</button>`).join("")}</div>`;

/* ---------- obrazovka tréningu: jedna karta = jeden cvik ---------- */
/* opakovania v zálohe (RIR = reps in reserve): koľko opakovaní by si ešte zvládol pred zlyhaním.
   RPE = 10 − RIR (námaha 1–10). Políčko je hneď vedľa opakovaní; keď ho necháš prázdne a odfajkneš
   sériu, zapíše sa 0 (do zlyhania). Z toho appka navrhne váhu nabudúce. Vypína sa v menu ⋯ (DB.rirOn). */
const RIRS=[0,1,2,3,4];
/* jednotky v tréningu: ukladá sa vždy v kg, pri nastavení „lbs“ sa ukazuje a píše v librách */
const jLb=()=>ST.unit=="lbs",jU=()=>jLb()?"lb":"kg",
 vU=kg=>kg===""||kg==null?"":jLb()?+(kg*2.2046).toFixed(1):kg,           // kg → to, čo vidno v poli
 vK=v=>v===""||!jLb()?v:String(+(v/2.2046).toFixed(3));                   // napísané → kg
const rirI=(i,j,s,q="")=>`<label class="wi wrr"><input inputmode="numeric" data-wk="${i}:${j}:rir${q}" value="${s["rir"+q]??""}" placeholder="0" aria-label="Opakovania v zálohe"><span>RIR</span></label>`;
// polia jednej strany série (q = "" ľavá alebo obe naraz, "2" = pravá)
const wPol=(e,i,j,s,q="")=>{const p=q?ph2(s):s.ph||[],st=e.uni?strana(q?1:0):"",naz=e.uni?(q?" pravá":" ľavá"):"";
 return `<label class="wi">${st}<input inputmode="decimal" data-wk="${i}:${j}:kg${q}" value="${vU(s["kg"+q]??"")}" placeholder="${vU(p[0])||0}" class="${s.cl?"cl":""}" aria-label="Váha${naz}"><span>${jU()}</span></label><span class="mu">×</span>
  <label class="wi"><input inputmode="numeric" data-wk="${i}:${j}:r${q}" value="${s["r"+q]??""}" placeholder="${p[1]||0}" class="${s.cl?"cl":""}" aria-label="Opakovania${naz}"><span>opak.</span></label>`};
// ikona poznámky (list s čiarami) – pri cviku v tréningu aj v úprave tréningu; vyplnená poznámka = farebná
const IK_POZN=`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h5"/></svg>`;
const poznBtn=x=>`<button class="ib pzb ${DB.pozn[x]?"on":""}" data-a="sheet" data-v="pozn" data-i="${esc(x)}" aria-label="Poznámka ku cviku">${IK_POZN}</button>`;
const wHead=(e,i)=>`<div class="wh"><button class="wnm" data-a="cvOpen" data-i="${esc(e.n)}" aria-label="Popis cviku"><b>${esc(e.n)}</b><span class="cvi">ⓘ</span></button>${e.k?"":poznBtn(e.n)}<button class="ib" data-a="sheet" data-v="wmenu" data-i="${i}" aria-label="Možnosti cviku">⋯</button></div>`;
/* okno s poznámkou ku cviku (nie na celú obrazovku): píše sa rovno do DB.pozn, ukladá sa pri písaní */
SHEETS.pozn=x=>hdl("Poznámka")+`<div class="shc"><div class="mu sm" style="margin:0 2px 8px">${esc(x)}</div>
 <textarea id="poznT" data-x="${esc(x)}" rows="5" maxlength="600" placeholder="Napr. sedadlo na 4, úzky úchop, pozor na lakeť…">${esc(DB.pozn[x]||"")}</textarea>
 <button class="btn big" style="width:100%;margin-top:10px" data-a="poznOk">Hotovo</button></div>`;
/* rekord v sérii (PR): viac kíl než kedykoľvek, alebo viac opakovaní s rovnakou či väčšou váhou než doteraz.
   Ľahšie série, než bola minule najťažšia (napr. zníženie váhy na konci), sa nerátajú. Porovnáva sa s históriou
   pred dnešným tréningom: DB.tren (celé tréningy), DB.prev (minulý tréning), DB.sess (najťažšie série po dňoch). */
function prHist(x){const H=[];(DB.tren||[]).forEach(t=>(t.x?.[x]||[]).forEach(s=>{if(typeof s[2]!="string"||s[2]==="")H.push([+s[0]||0,+s[1]||0]);if(s[4])H.push([+s[3]||0,+s[4]||0])}));
 (DB.prev[x]||[]).forEach(s=>{H.push([+s[0]||0,+s[1]||0]);if(s[4])H.push([+s[3]||0,+s[4]||0])});(DB.sess[x]||[]).forEach(s=>H.push([+s[1]||0,1]));return H}
function jePR(x,kg,r,H=prHist(x)){kg=+kg||0;r=+r||0;if(!H.length||r<=0)return false;
 const minule=Math.max(0,...(DB.prev[x]||[]).map(s=>+s[0]||0));if(kg<minule)return false;
 return !H.some(h=>h[0]>=kg&&h[1]>=r)}
// odfajknutá pracovná séria je rekord? (pri Ľ/P stačí jedna strana)
const sPR=(e,s,H)=>!!(s.done&&!s.w&&!s.d&&!e.k&&(jePR(e.n,s.kg,s.r,H)||e.uni&&jePR(e.n,s.kg2,s.r2,H)));
/* týždenné série svalov, ktoré cvik naozaj precvičí: hlavný sval a pomocné s aspoň polovicou série (bench → hrudník, triceps, ramená).
   Série = uložené od pondelka (weekSets) + odfajknuté teraz; zahrievacie a drop sa nerátajú. Pomocný sval dostane za sériu ½ (SYN v mobile.js),
   preto vyjdú aj polovice: číslo ukazuje len celé série, rozrobená je napoly vyplnený dielik. Ťuk → z ktorých cvikov série sú. */
const cvSv=x=>{const z=zasah(x),h=MU(x);return Object.keys(z).filter(m=>z[m]>=.5).sort((a,b)=>(b==h)-(a==h)||z[b]-z[a])};
const tuSer=x=>x.k?0:x.sets.filter(s=>s.done&&!s.w&&!s.d).length;
const serZona=q=>q<6?"":q<GOAL?"zr":"pk";
function wTyz(e,i){const G=DB.wo.ex.reduce((g,x)=>x.k?g:addSets(g,x.n,tuSer(x)),weekSets()),T=Math.round(GOAL*1.5);
 return `<button class="wweek" data-a="sheet" data-v="wser" data-i="${i}" aria-label="Týždenné série podľa svalov"><span class="mu up">Týždenné série</span>
  ${cvSv(e.n).map(m=>{const n=G[m]||0;return `<span class="wsv"><span>${m}</span><span class="wseg">${[...Array(T)].map((_,q)=>`<i class="${serZona(q)} ${q+1<=n+.01?"on":q<n-.01?"on pol":""}"></i>`).join("")}</span><b>${Math.floor(n+.01)}<span class="mu">/${GOAL}</span></b></span>`}).join("")}
</button>`}
// odkiaľ sú série: cviky od pondelka vrátane tohto tréningu
SHEETS.wser=i=>{const e=DB.wo?.ex[i];if(!e)return "";const P={},p=(x,n)=>{if(n>0)P[x]=(P[x]||0)+n};
 const D=weekDetail();for(const m in D)if(m)for(const x in D[m].ex)if(MU(x)==m)p(x,D[m].ex[x]);DB.wo.ex.forEach(x=>p(x.n,tuSer(x))); // hlavný sval = celé série, teda ich počet
 return hdl("Týždenné série")+`<div class="shc">${cvSv(e.n).map(m=>{const L=Object.entries(P).map(([x,n])=>[x,n,zasah(x)[m]||0]).filter(r=>r[2]).sort((a,b)=>b[1]*b[2]-a[1]*a[2]),s=L.reduce((a,r)=>a+r[1]*r[2],0);
  return `<div class="lab">${m} · ${cz(s)}/${GOAL}</div><div class="grp">${L.map(([x,n,d])=>`<div class="rw"><span>${esc(x)}</span><span class="mu sm" style="white-space:nowrap">${d==1?n:`${n} × ${d==.5?"½":d==.25?"¼":cz(d)}`}</span></div>`).join("")||'<div class="rw mu">Tento týždeň zatiaľ nič</div>'}</div>`}).join("")}
  <p class="mu sm snote" style="margin-top:12px">Keď je sval v cviku hlavný, ráta sa mu celá séria. Keď len pomáha, ráta sa polovica alebo štvrtina.</p></div>`};
function wCard(e,i){
 if(!e.k&&isK(e.n)&&!e.sets.some(s=>s.done))DB.wo.ex[i]=e=newEx(e.n,exCfg(DB.wo.n,e.n)); // rozbehnutý tréning zo staršej verzie
 if(e.k)return kCard(e,i);const W=DB.wo,R=rirE(e),H=prHist(e.n);let k=0;const cur=e.sets.findIndex(s=>!s.done&&!s.w&&!s.d);
 // séria = riadok, ktorý sa dá potiahnuť doľava → červený ✕ ju zmaže (pracovná, zahrievacia aj drop)
 return `<div class="wcard">${wHead(e,i)}
 ${DB.pozn[e.n]?`<button class="wpz" data-a="sheet" data-v="pozn" data-i="${esc(e.n)}">${esc(DB.pozn[e.n])}</button>`:""}${e.tip&&!e.po?`<div class="wuni">↑ ${esc(e.tip)}</div>`:""}
 <div class="wsets"><div class="wplus"><button class="wwarm" data-a="wwarm" data-i="${i}">＋ Zahrievacia séria</button><button class="wwarm wdrop" data-a="wdrop" data-i="${i}">＋ Drop séria</button></div>
 ${e.sets.map((s,j)=>`<div class="wsw"><button class="wsx" data-a="wsetDel" data-i="${i}:${j}" aria-label="Zmazať sériu" tabindex="-1">✕<span>Vymazať</span></button><div class="wrow ${e.uni?"un":""} ${R?"rr":""} ${s.done?"ok":""} ${sPR(e,s,H)?"pr":""} ${s.w?"w":""} ${s.d?"d":""} ${j==cur?"cur":""}"><span class="wn">${s.w?"Z":s.d?"D":++k}</span>
  ${wPol(e,i,j,s)}
  ${R?s.w||s.d?"<span></span>":rirI(i,j,s):""}${e.uni?wPol(e,i,j,s,"2")+(R?s.w||s.d?"<span></span>":rirI(i,j,s,"2"):""):""}<button class="wc" data-a="wchk" data-i="${i}:${j}" aria-label="Séria hotová">✓</button></div></div>`).join("")}
 <div class="wpm"><button data-a="wdel" data-i="${i}" aria-label="Odobrať sériu">−</button><button data-a="wadd" data-i="${i}" aria-label="Pridať sériu">＋</button></div></div>
 ${wTyz(e,i)}</div>`}
/* kardio v tréningu: čas + nastavenia podľa športu (rýchlosť, sklon, watty, poschodia…) a intenzita → kalórie hneď počas zadávania */
const kcPopis=e=>{const p=kPln(e),K=kardio(e.n);return `${kPres(p)?"Podľa zadaných údajov":`MET ${String(f1(K[1+(e.int??1)])).replace(".",",")}`} · podľa tvojej váhy, výšky a veku${ST.watch?" · s hodinkami z tepu":""}`};
function kCard(e,i){const K=kardio(e.n),F=kPol(e.n),pole=(p,naz,j,ph)=>`<div><div class="mu sm kgl">${naz}</div><label class="wi"><input inputmode="decimal" data-wk="${i}:c:${p}" value="${kCis(e[p])}" placeholder="${kCis(ph)||0}" aria-label="${naz}"><span>${j}</span></label></div>`;
 return `<div class="wcard ${e.done?"kok":""}">${wHead(e,i)}<div class="wuni">Kardio · ${esc(K[5])}</div>
 <div class="wsets"><div class="kgr${F.length?"":" k1"}">${pole("min","Čas","min",e.ph[0])}${F.map(p=>pole(p,kNaz(p),kJed(p),p=="km"?e.ph[1]:e.pk?.[p])).join("")}</div>
  ${K[1]==K[3]?"":`<div class="mu sm kgl" style="margin-top:12px">Intenzita${F.length?" · ráta sa, keď nevyplníš údaje vyššie":""}</div><div class="seg w" style="margin:0 0 10px">${INT.map((t,k)=>`<button class="${k==(e.int??1)?"on":""}" data-a="kint" data-i="${i}:${k}">${t}</button>`).join("")}</div>`}
  <button class="btn big kchk" data-a="kchk" data-i="${i}">${e.done?"✓ Hotovo":"Odfajknúť"}</button></div>
 <div class="wweek"><div class="row"><span class="mu up">Spálené kalórie</span><b>≈ <span id="kc${i}">${kcalK(kPln(e))}</span> kcal</b></div>
  <div class="mu sm" id="kp${i}">${kcPopis(e)}</div></div></div>`}
// po vykreslení posunie karty na aktuálny cvik (vykreslenie inak vráti posun na začiatok)
function wScroll(){const c=$(".wcar");if(c&&c.children[DB.wo.i])c.scrollLeft=c.children[DB.wo.i].offsetLeft-c.children[0].offsetLeft}
// lišta oddychu: Reset · čas s ikonou upraviť (✎ otvorí panel s dĺžkou oddychu) · Štart/Pauza
const restBar=()=>`<div class="wrest" id="wrest" style="--p:${RT.run?1-RT.left/(RT.max||DB.rest||1):0}"><button class="wrl" data-a="rt" data-i="reset">Reset</button>
 <button class="wrt" data-a="sheet" data-v="rest" aria-label="Upraviť dĺžku oddychu"><b id="rtT" class="${RT.run?"run":""}">${fmt(RT.run?RT.left:DB.rest)}</b></button>
 <button class="wrs" data-a="rt" data-i="go">${RT.run?"Pauza":"Štart"}</button></div>`;
/* panel „Oddych medzi sériami“: − ubere a ＋ pridá 10 s, čas sa dá aj napísať (sekundy alebo m:ss, aj 0) */
SHEETS.rest=()=>hdl("")+`<div class="shc rtc"><b>Oddych medzi sériami</b><div class="rtv"><button class="ib" data-a="rt" data-i="-" aria-label="O 10 sekúnd menej">−</button>
 <input id="rtIn" inputmode="numeric" value="${fmt(DB.rest)}" aria-label="Dĺžka oddychu"><button class="ib" data-a="rt" data-i="+" aria-label="O 10 sekúnd viac">＋</button></div>
 <div class="grp rth"><button class="rw" data-a="hlasOn"><b>Oznámiť koniec oddychu</b><span class="sw ${DB.hlas!==false?"on":""}"></span></button></div><p class="mu sm" style="margin:8px 4px 0">Keď hrá hudba, hlas sa nespustí – len zavibruje.</p></div>`;
// „90“ → 90 s, „1:30“ → 90 s
const rtParse=v=>{const t=String(v).trim().split(":").map(x=>parseInt(x)||0);return Math.max(0,Math.min(3600,t.length>1?t[0]*60+t[1]:t[0]))};

Object.assign(VIEWS,{
 /* úprava splitu: názov, cviky, poradie */
 split:()=>({t:SD.old?"Upraviť tréning":"Nový tréning",r:`<button class="btn" data-a="sdSave">Uložiť</button>`,h:`<div class="nzr"><button class="nze" data-a="sheet" data-v="emo" data-i="sd" aria-label="Pridať emoji k názvu">${denIk(SD.n)}</button><input id="sdn" class="spnm" value="${esc(SD.n)}" placeholder="Názov tréningu" maxlength="40" aria-label="Názov tréningu"></div>
  <div class="row sdhd"><div class="lab">Cviky${SD.ex.length?" · "+SD.ex.length:""}</div></div>
  <div class="grp sdl">${SD.ex.map((x,i)=>{const c=SD.cfg[x]||{},k=isK(x),o=SDO.has(x);
   // zbalený riadok: len názov cviku a šípka; nastavenie, popis a odporúčanie sú po rozbalení (sdDetail)
   return `<div class="rw sdr ${o?"open":""}" data-i="${i}"><div class="sdt"><span class="sdh" aria-label="Potiahni a zmeň poradie">≡</span><button class="dtn" data-a="sdOpen" data-i="${esc(x)}" aria-expanded="${o}"><b>${esc(x)}</b></button>
   <span class="row" style="gap:4px;flex:none">${k?"":poznBtn(x)}<button class="ib sm2 sdo" data-a="sdOpen" data-i="${esc(x)}" aria-expanded="${o}" aria-label="Nastavenie cviku"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button></span></div>
   ${o?`<div class="sdc">${sdDetail(x,i,c)}${k?stp(i,"min",c.min||20,"Čas","min")+kPol(x).map(p=>stp(i,p,c[p]?String(c[p]).replace(".",","):"–",kNaz(p),c[p]?kJed(p):"")).join(""):`<div class="sdg">${stl(i,"s",c.s||1,"Série")+stl(i,"wu",c.wu||0,"Zahrievacie")+stl(i,"ds",c.ds||0,"Drop série")+stl(i,"rest",fmt(c.rest??DB.rest),"Oddych")}</div>${c.wu?`<div class="mu sm wupt">Rozcvička: ${wuTxt(c.wu)}</div>`:""}<button class="stp stu" data-a="sdUni" data-i="${i}"><span class="mu">Unilaterálne (Ľ/P)</span><span class="sw ${jeUni(x,c)?"on":""}"></span></button>
    <button class="stp stu" data-a="sdRir" data-i="${i}"><span class="mu">RIR (opak. v zálohe)</span><span class="sw ${rirX(x,c)?"on":""}"></span></button>
    <button class="stp stu" data-a="sdPo" data-i="${i}"><span class="mu">Progresívne preťaženie</span><span class="sw ${poOn(x,c)?"on":""}"></span></button>
    ${poOn(x,c)?stp(i,"por",poCiel(x,c),"Cieľ opakovaní"):""}`+sdOdp(x,i)}
    <div class="sdb"><button data-a="cvOpen" data-i="${esc(x)}">ⓘ Ako sa cvičí</button><button data-a="sdSwap" data-i="${i}">⇄ Vymeniť</button><button class="zle" data-a="sdDel" data-i="${i}">✕ Odstrániť</button></div></div>`:""}</div>`}).join("")||'<button class="rw sdpr" data-a="libOpen" data-v="split" data-i=""><b>Zatiaľ žiadne cviky</b><span class="mu sm">Ťukni a vyber ich z knižnice</span></button>'}</div>
  ${SD.ex.length?`<button class="btn sdadd" data-a="libOpen" data-v="split" data-i="">＋ Pridať cvik</button>`:""}
  ${SD.ex.length?`<div class="lab">Čo precvičíš</div>${sdNahlad()}`:""}
  <div class="grp" style="margin-top:12px"><button class="rw" data-a="hlasOn"><b>Oznámiť koniec oddychu</b><span class="sw ${DB.hlas!==false?"on":""}"></span></button></div>
  <button class="btn big" style="width:100%" data-a="sdSave">Uložiť tréning</button>${SD.old?`<button class="btn g" style="width:100%;margin-top:8px;color:var(--bad)" data-a="sdRm">Zmazať tréning</button>`:""}`}),
 /* výber cviku z knižnice */
 lib:()=>({t:"Pridať cvik",r:`<button class="btn" data-a="back">Hotovo</button>`,h:`<input id="lq" value="${esc(PKq)}" placeholder="Hľadať cvik… (napr. bench, drep, zhyby)" style="margin-bottom:10px">
  ${chips("pkG",[...LIBG,"Kardio"],PKg)}${PKg=="Kardio"?"":chips("pkE",Object.values(EQ),PKe)}<div id="llst">${libHTML(PKq)}</div>`}),
 /* prebiehajúci tréning – bez hornej lišty, karty cvikov sa posúvajú do strán */
 wo:()=>{const W=DB.wo;if(!W)return{t:"Tréning",h:`<p class="mu">Žiadny prebiehajúci tréning.</p>`};delete W.t1; // návrat zo súhrnu = tréning pokračuje
  return{t:W.n,nohd:true,after:wScroll,h:`<div class="wo"><div class="wtop"><div><div class="mu" id="wclock">${fmt((Date.now()-W.t0)/1000)}</div><h1>${esc(W.n)}</h1></div>
   <button class="wx" data-a="wx" aria-label="Zrušiť tréning">✕</button><button class="wend" data-a="wend">Ukončiť</button></div>
   <div class="wcar">${W.ex.map(wCard).join("")}<div class="wcard wadd"><b style="font-size:19px">Ďalší cvik</b><div class="mu sm">Pridaj cvik z knižnice – aj variácie na kladke či stroji.</div><button class="btn big" data-a="libOpen" data-v="wo" data-i="">＋ Pridať cvik</button></div></div>
   <div class="wdots">${[...W.ex,0].map((_,k)=>`<i data-a="wgo" data-i="${k}" class="${k==W.i?"on":""}"></i>`).join("")}</div>${restBar()}</div>`}}
});
// dlaždica v editore splitu (2 × 2): názov hore, pod ním − hodnota +
const stl=(i,k,v,t)=>`<div class="stl"><span class="mu">${t}</span><div><button data-a="sdCfg" data-i="${i}:${k}:-1" aria-label="Menej">−</button><b>${v}</b><button data-a="sdCfg" data-i="${i}:${k}:1" aria-label="Viac">＋</button></div></div>`;
// stepper v editore splitu: − hodnota +  (k = wu / ds / min)
const stp=(i,k,v,t,u="")=>`<span class="stp"><span class="mu">${t}</span><button data-a="sdCfg" data-i="${i}:${k}:-1" aria-label="Menej">−</button><b>${v}${u?" "+u:""}</b><button data-a="sdCfg" data-i="${i}:${k}:1" aria-label="Viac">＋</button></span>`;
/* ---------- editor splitu: rozbalený cvik ----------
   sdDetail = čo je to za cvik (štítky sval a typ),
   sdOdp = odporúčané série, zahrievacie, drop série a oddych podľa typu cviku (bežné trénerské zásady, nie presné pravidlo)
   + tlačidlo „Použiť odporúčanie“ (ACT.sdOdp). */
const ODP_TECH_VIAC=["tlak_lez","stroj_tlak","tlak_hore","klik","dip","vzpriam","zhyb","stahovanie","veslov","veslov_sed","rdl","gm","lisy","vypad","vystup","most","swing","skok","nosenie","drep","mrtvy"],
 ODP_TECH_CORE=["plank","crunch","zdvih_nohy","roll","rotacia_trup","staticke","vis"];
// sil = ťažké základy s veľkou činkou: drep, mŕtvy ťah, bench a tlak nad hlavu (nie jednoručky, stroj ani varianty na jednu nohu)
function odpTyp(x){if(isK(x))return "";const I=cvInfo(x),f=I.cvp[1];
 if(ODP_TECH_CORE.includes(f))return "core";
 if((f=="drep"||f=="mrtvy")&&/^(Barbell|Trap Bar)$/.test(I.eq)||/^(Bench Press|Overhead Press) \(Barbell\)$/.test(I.n))return "sil";
 if(ODP_TECH_VIAC.includes(f))return "viac";
 return MU(x)=="Core"?"core":"izo"}
const ODP={sil:{n:"Základný silový cvik",s:3,op:"5–8",wu:2,ds:0,rest:180,t:"Ťažká váha a menej opakovaní. Pred pracovnými sériami 2 zahrievacie, drop série radšej nie – pri únave trpí technika."},
 viac:{n:"Viackĺbový cvik",s:3,op:"8–12",wu:1,ds:0,rest:120,t:"Zapája viac svalov naraz. Stačí 1 zahrievacia séria; drop sériu daj najviac na koniec."},
 izo:{n:"Izolovaný cvik",s:3,op:"10–15",wu:0,ds:1,rest:75,t:"Precvičí jeden sval menšou váhou. Zahrievať netreba, jedna drop séria na konci sval dobre dobije."},
 core:{n:"Cvik na brucho a stred tela",s:3,op:"12–20",wu:0,ds:0,rest:60,t:"Pomaly a kontrolovane, s krátkym oddychom. Zahrievacie ani drop série netreba."}};
function sdDetail(x,i,c){const t=odpTyp(x); // len štítky sval + typ cviku (popis je v detaile cviku – Ako sa cvičí)
 return `<div class="sdi"><div class="sdch"><span class="pill">${esc(MU(x))}</span>${t?`<span class="pill">${ODP[t].n}</span>`:`<span class="pill">Kardio</span>`}</div></div>`}
function sdOdp(x,i){const t=odpTyp(x);if(!t)return "";const o=ODP[t];
 return `<div class="sdod"><span class="sdoh">💡</span><div class="sdov"><span><b>${o.s} × ${o.op}</b></span>${o.wu?`<span><b>${o.wu}</b> zahr.</span>`:""}${o.ds?`<span><b>${o.ds}</b> drop</span>`:""}<span><b>${fmt(o.rest)}</b> oddych</span></div><button class="lnk2" data-a="sdOdp" data-i="${i}">Použiť</button></div>`}
/* náhľad rozpracovaného tréningu v editore: postava so svalmi podľa cvikov + koľko cvikov, sérií a minút.
   Počíta sa rovnakými funkciami ako karta dňa (dayMap, dayP, trvanie) – cez dočasný kľúč v DB.ex, ktorý sa hneď zmaže. */
function sdNahlad(){const K="\u0000sd";DB.ex[K]=SD.ex;DB.exc[K]=SD.cfg;
 try{const T=trvanie(K),P=T.E.reduce((a,e)=>a+(e.k?0:e.sets.filter(x=>!x.w&&!x.d).length),0),wu=T.E.reduce((a,e)=>a+(e.k?0:e.sets.filter(x=>x.w).length),0),n=SD.ex.length;
  return `<div class="card sdv">${bodyZ(n?dayMap(K):()=>"",dayP(K))}
  <div class="sdst"><span><b>${n}</b>${n==1?"cvik":n>1&&n<5?"cviky":"cvikov"}</span><span><b>${P}</b>${P==1?"séria":P>1&&P<5?"série":"sérií"}${wu?` <small class="mu">+ ${wu} zahr.</small>`:""}</span><span><b>${n?T.min:0}</b>min</span></div></div>`}
 finally{delete DB.ex[K];delete DB.exc[K]}}
/* menu cviku (⋯) – panel zdola */
SHEETS.wmenu=i=>{const e=DB.wo?.ex[i];if(!e)return "";
 return hdl(esc(e.n))+`<div class="shc"><div class="grp">${e.k?"":`<button class="rw" data-a="wuni" data-i="${i}"><b>Unilaterálne</b><span class="sw ${e.uni?"on":""}"></span></button>
  <button class="rw" data-a="rirOn" data-i="${i}"><b>RIR</b><span class="sw ${rirE(e)?"on":""}"></span></button>
  <button class="rw" data-a="wpo" data-i="${i}"><b>Progresívne preťaženie</b><span class="sw ${e.po?"on":""}"></span></button>
  ${e.po?`<div class="rw"><span>Cieľ opakovaní</span><span class="stp"><button data-a="wpoR" data-i="${i}:-1" aria-label="Menej">−</button><b>${poCiel(e.n,DB.exc[DB.wo.n]?.[e.n])}</b><button data-a="wpoR" data-i="${i}:1" aria-label="Viac">＋</button></span></div>`:""}
  <button class="rw" data-a="sheet" data-v="pozn" data-i="${esc(e.n)}"><b>Poznámka</b><span class="mu">${DB.pozn[e.n]?"upraviť":"＋"}</span></button>`}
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
 sdCfg:s=>{const[i,k,d]=s.split(":"),x=SD.ex[+i],c=(SD.cfg[x]??={}),M={s:[1,10,1],wu:[0,4,1],ds:[0,3,1],min:[5,180,5],rest:[0,600,15],por:[1,50,1]}[k]||[0,AKT_MAX[k],AKT_P[k][2]]; // nastavenia kardia: rýchlosť, sklon, watty…
  c[k]=Math.max(M[0],Math.min(M[1],(c[k]??(k=="min"?20:k=="s"?1:k=="rest"?DB.rest:k=="por"?poCiel(x):0))+d*M[2]));if(AKT_P[k]){c[k]=Math.round(c[k]*10)/10;if(!c[k])delete c[k]}render()},
 sdOpen:x=>{SDO.has(x)?SDO.delete(x):SDO.add(x);render()},
 sdOdp:i=>{const x=SD.ex[+i],o=ODP[odpTyp(x)];if(!o)return;Object.assign(SD.cfg[x]??={},{s:o.s,wu:o.wu,ds:o.ds,rest:o.rest});render();toast("Nastavené podľa odporúčania")},
 sdUni:i=>{const x=SD.ex[+i],c=(SD.cfg[x]??={});c.uni=!jeUni(x,c);render()},
 sdRir:i=>{const x=SD.ex[+i];vsade("rir",!rirX(x,SD.cfg[x]));render()},
 sdPo:i=>{const x=SD.ex[+i];vsade("po",!poOn(x,SD.cfg[x]));render()},
 hlasOn:()=>{DB.hlas=DB.hlas===false;save();if(SH)SH.fresh=false;render();if(DB.hlas)povedz()},
 sdSwap:i=>{PK={to:"sdswap",i:+i};PKg=MU(SD.ex[i]);PKe="";PKq="";S[tab].push({v:"lib",bt:curT});render("push")},
 sdSave:()=>{const n=SD.n.trim();if(!n)return toast("Zadaj názov tréningu");if(n=="Voľno"||n=="Kardio")return toast(`Názov „${n}“ patrí typu dňa – vyber iný`);
  if(n!=SD.old&&DB.ex[n])return toast("Tréning s týmto názvom už existuje");if(!SD.ex.length)return toast("Pridaj aspoň jeden cvik");
  if(SD.old&&SD.old!=n){delete DB.ex[SD.old];if(DB.extra[SD.old]){DB.extra[n]=DB.extra[SD.old];delete DB.extra[SD.old]}swapName(SD.old,n)}
  DB.ex[n]=[...SD.ex];DB.exc[n]=Object.fromEntries(SD.ex.filter(x=>SD.cfg[x]).map(x=>[x,SD.cfg[x]]));
  if(SD.old&&SD.old!=n)delete DB.exc[SD.old];popN(1);toast("Tréning uložený: "+n)},
 sdRm:()=>{if(!confirm(`Zmazať tréning „${SD.old}“? Dni s týmto tréningom budú voľné.`))return;delete DB.ex[SD.old];swapName(SD.old,"Voľno");popN(1);toast("Tréning zmazaný")},
 /* výber cviku */
 libOpen:(s,t)=>{PK={to:t.dataset.v,w:s};PKg="";PKe="";PKq="";S[tab].push({v:"lib",bt:curT});render("push")},
 pkG:s=>{PKg=s;render()},pkE:s=>{PKe=s;render()},
 pkAdd:x=>{const tog=L=>{const i=L.indexOf(x);i<0?L.push(x):L.splice(i,1)};
  if(PK.to=="split")tog(SD.ex);
  else if(PK.to=="day")tog(DB.extra[PK.w]??=[]);
  else if(PK.to=="swap"){const e=DB.wo.ex[PK.i];DB.wo.ex[PK.i]=newEx(x);popN(1);return toast("Cvik vymenený: "+x)}
  else if(PK.to=="sdswap"){const o=SD.ex[PK.i];if(o!=x&&SD.ex.includes(x))return toast(x+" už v tréningu je");SD.ex[PK.i]=x;
   if(SD.cfg[o]&&!isK(o)==!isK(x))SD.cfg[x]=SD.cfg[o];delete SD.cfg[o];popN(1);return toast("Cvik vymenený: "+x)}
  else if(PK.to=="denswap"){const L=denL(PK.w),o=L[PK.i],C=DB.exc[PK.w];if(o!=x&&L.includes(x))return toast(x+" už v tréningu je");L[PK.i]=x;
   if(C?.[o]){if(!isK(o)==!isK(x))C[x]=C[o];delete C[o]}popN(1);return toast("Cvik vymenený: "+x)}   // nastavenie sérií prejde na nový cvik
  else if(PK.to=="wo"){const L=DB.wo.ex,i=L.findIndex(e=>e.n==x);if(i<0){L.push(newEx(x));DB.wo.i=L.length-1}else if(!L[i].sets.some(s=>s.done))L.splice(i,1)}
  setT("llst",libHTML(val("lq")),1)},
 pkCustom:g=>{const n=val("lq");if(!n)return;const l=DB.lib.find(l=>l[0]==n);if(!l)DB.lib.push([n,g||(PKg&&PKg!="Predlaktia"?PKg:"Core")]);else if(g)l[1]=g;ACT.pkAdd(n)},
 /* tréning */
 free:()=>{if(!DB.wo)DB.wo={n:"Tréning",t0:Date.now(),i:0,ex:[]};S[tab].push({v:"wo",bt:curT});render("push")}, // aj v deň voľna – cviky si pridáš počas tréningu
 wstart:w=>{if(!DB.wo)DB.wo={n:w,t0:Date.now(),i:0,ex:exs(w).map(x=>newEx(x,exCfg(w,x)))};S[tab].push({v:"wo",bt:curT});render("push")},
 wgo:k=>{const c=$(".wcar");c?.scrollTo({left:c.children[k].offsetLeft-c.children[0].offsetLeft,behavior:"smooth"})},
 wchk:s=>{const[i,j]=pair(s),x=DB.wo.ex[i].sets[j];DB.wo.tl=Date.now();   // tl = posledná aktivita (zabudnutý tréning, wend)
  if(!x.done){x.kg=x.kg||String(x.ph[0]||0);x.r=x.r||String(x.ph[1]||"");for(const f of["kg","r","kg2","r2"])if(x[f])x[f]=String(medza(f,x[f]));if(!(+x.r>0))return toast("Zadaj počet opakovaní");
   if(!x.w&&!vahaOk(DB.wo.ex[i].n,Math.max(+x.kg||0,+x.kg2||0),+x.r))return;
   if(DB.wo.ex[i].uni){const p=ph2(x),zh=x.ph2||[];x.kg2=x.kg2||String(zh[0]??x.kg??p[0]??0);x.r2=x.r2||String(zh[1]||x.r);if(!x.w&&!x.d&&rirE(DB.wo.ex[i]))x.rir2??=x.rir??0} // pravá strana prázdna = ako minule, inak ako ľavá
   if(!x.w&&!x.d&&rirE(DB.wo.ex[i])&&x.rir==null)x.rir=0;   // prázdne „v zálohe“ = 0 (do zlyhania)
   const rr=DB.wo.ex[i].rest??DB.rest;x.done=true;if(x.w){RT.left=RT.max=T_ZAHR;RT.run=true}   // po zahrievacej sérii vždy 1 min oddych
   else if(!x.d&&rr>0){RT.left=RT.max=rr;RT.run=true;   // oddych cviku zo splitu, inak všeobecný
      // drop séria ide hneď bez oddychu
    DB.wo.ex[i].sets.slice(j+1).forEach(y=>{if(!y.w&&!y.d&&!y.done&&!y.kg&&!(+y.ph[0]))y.ph=[x.kg,x.r]})}}else x.done=false   // po pracovnej sérii sa spustí oddych; ďalšie prázdne série dostanú rovnakú váhu ako návrh
  DB.wo.i=i;render()},
 // ďalšia zahrievacia → navrhnutá rozcvička sa rozloží nanovo (wuPh)
 wwarm:i=>{const e=DB.wo.ex[i],w=e.sets.filter(s=>s.w).length;e.sets.splice(w,0,{w:1,kg:"",r:"",done:false,ph:["",10]});wuPh(e.sets);DB.wo.i=i;render()},
 // drop séria na koniec: o 20 % ľahšia než posledná séria, hneď bez oddychu
 wdrop:i=>{const e=DB.wo.ex[i],l=e.sets.filter(s=>!s.w).at(-1),kg=+(l?.kg||l?.ph[0])||0;
  e.sets.push({d:1,kg:"",r:"",done:false,ph:[kg?r25k(kg*.8):"",l?.r||l?.ph[1]||10]});DB.wo.i=i;render()},
 // nová pracovná séria – pred drop série (tie idú vždy na koniec)
 wadd:i=>{const e=DB.wo.ex[i],l=e.sets.filter(s=>!s.w&&!s.d).at(-1),j=e.sets.findIndex(s=>s.d);
  e.sets.splice(j<0?e.sets.length:j,0,{w:0,kg:"",r:"",done:false,rir:null,ph:l?[l.kg||l.ph[0],l.r||l.ph[1]]:["",10]});DB.wo.i=i;render()},
 // RIR, progresívne preťaženie: prepne sa naraz pri všetkých cvikoch (vsade); cieľ opakovaní je pri každom cviku vlastný
 rirOn:i=>{vsade("rir",!rirE(DB.wo.ex[i]));SH.fresh=false;render()},
 wpo:i=>{vsade("po",!DB.wo.ex[i].po);SH.fresh=false;render()},
 wpoR:s=>{const[i,d]=pair(s),e=DB.wo.ex[i],c=DB.exc[DB.wo.n]?.[e.n],o=(DB.po[e.n]??={});o.r=Math.max(1,Math.min(50,poCiel(e.n,c)+d));if(c)delete c.por;poNastav(e);SH.fresh=false;render()},
 poznOk:()=>{SH=null;render()},
 // zmazanie série potiahnutím doľava a ťuknutím na ✕
 wsetDel:s=>{const[i,j]=pair(s),e=DB.wo?.ex[i];if(!e?.sets[j])return;e.sets.splice(j,1);wuPh(e.sets);DB.wo.i=i;render();window.Capacitor?.Plugins?.Haptics?.impact({style:"LIGHT"}).catch(()=>{})},
 /* kardio */
 kint:s=>{const[i,k]=pair(s);DB.wo.ex[i].int=k;DB.wo.i=i;render()},
 kchk:i=>{const e=DB.wo.ex[i];if(!e.done){const o=kPln(e);if(!(+o.min>0))return toast("Zadaj čas v minútach");for(const p of["min",...kPol(e.n)])e[p]=String(o[p]??"")} // sivé hodnoty sa zapíšu
  e.done=!e.done;DB.wo.tl=Date.now();DB.wo.i=+i;render()},
 wdel:i=>{const e=DB.wo.ex[i];if(e.sets.length)e.sets.pop();DB.wo.i=i;render()},
 wswap:i=>{SH=null;PK={to:"swap",i};PKg=MU(DB.wo.ex[i].n);PKe="";PKq="";S[tab].push({v:"lib",bt:curT});render("push")},
 wuni:i=>{const e=DB.wo.ex[i],c=DB.exc[DB.wo.n]?.[e.n];e.uni=!e.uni;DB.uni[e.n]=e.uni;if(c)delete c.uni;SH=null;render()}, // zapamätá sa aj nabudúce
 wrem:i=>{DB.wo.ex.splice(i,1);DB.wo.i=Math.max(0,Math.min(DB.wo.i,DB.wo.ex.length-1));SH=null;render()},
 rt:s=>{if(s=="go"){if(!RT.run&&RT.left<=0){RT.left=DB.rest;RT.max=0}RT.run=!RT.run}else if(s=="reset"){RT.run=false;RT.left=DB.rest;RT.max=0}
  else{const d=s=="+"?10:-10;DB.rest=Math.max(0,Math.min(3600,DB.rest+d));if(RT.run)RT.left=Math.max(0,RT.left+d);RT.max=0;const q=$("#rtIn");if(q)q.value=fmt(DB.rest)}setT("wrest",restBar().replace(/^<div[^>]*>|<\/div>$/g,""),1);$("#wrest")?.style.setProperty("--p",RT.run?1-RT.left/(RT.max||DB.rest||1):0)},
 wx:()=>{if(!confirm("Zrušiť tréning? Odfajknuté série sa neuložia."))return;DB.wo=null;RT.run=false;goTrain()},
 /* Ukončiť → najprv súhrn tréningu (src/trening-suhrn.js): tam sa dá opraviť a až potom uložiť,
    alebo sa vrátiť späť do tréningu. Čas sa zastaví v momente ťuknutia na Ukončiť (W.t1). */
 wend:()=>{const W=DB.wo,cnt=woHot(W);
  if(!cnt){if(confirm("Nie je odfajknutá žiadna séria. Ukončiť bez uloženia?")){DB.wo=null;RT.run=false;goTrain()}return}
  // zabudnutý tréning: od poslednej série prešlo vyše 45 min → čas sa ráta len po ňu (inak by pribudli hodiny a stovky kcal)
  if(woKon(W)){setTimeout(()=>toast(`Čas rátam po poslednú sériu: ${Math.round((W.t1-W.t0)/6e4)} min`),500)}
  RT.run=false;S[tab].push({v:"wsum",bt:"Tréning"});render("push")}
});

/* ---------- zabudnutý tréning: po 4 hodinách sa sám ukončí a uloží do histórie ----------
   Čas sa ráta len po poslednú sériu (woKon). Bez odfajknutej série sa nič neuloží. Keď bola appka zatvorená,
   uloží sa hneď po otvorení (volá sekundový tik nižšie). */
const WO_MAX=4*36e5;
const woHot=W=>W.ex.reduce((a,e)=>a+e.sets.filter(s=>s.done&&!s.w).length+(e.k&&e.done?1:0),0); // koľko je odcvičené
// koniec tréningu W.t1; true = od poslednej série prešlo vyše 45 min, čas je skrátený po ňu
function woKon(W){W.t1=Date.now();const tl=W.tl||(W.t1-W.t0>WO_MAX?W.t0+90*6e4:W.t1);
 if(W.t1-tl<=45*6e4)return false;W.t1=Math.max(W.t0+6e4,tl);return true}
function woAuto(){const W=DB.wo;if(!W||Date.now()-W.t0<WO_MAX||mode!="app"||window.ONB)return;
 let tu=false;for(const k in S){const j=S[k].findIndex(e=>e.v=="wo");if(j>=0){S[k].length=Math.max(1,j);if(k==tab)tu=true}} // zavrieť obrazovku tréningu, ostatné nechať
 const u=woHot(W)>0;RT.run=false;if(tu)SH=null;
 if(u){if(!W.t1)woKon(W);ACT.wsave("auto")}else DB.wo=null;
 save();if(tu||S[tab].length==1&&!SH&&!document.activeElement?.matches?.("input,textarea,select"))render();
 toast(u?"Tréning bežal vyše 4 hodín – uložil sa do histórie":"Tréning bežal vyše 4 hodín bez odfajknutej série – ukončil sa")}

/* ---------- vstupy bez prekreslenia (aby neskákal kurzor) ---------- */
root.addEventListener("input",e=>{if(mode!="app")return;const t=e.target;
 if(t.dataset.wk&&DB.wo){const[i,j,f]=t.dataset.wk.split(":"),e=DB.wo.ex[i],v=t.value.replace(",",".");
  if(j=="c"){e[f]=v;setT("kc"+i,kcalK(kPln(e)));setT("kp"+i,kcPopis(e))}   // kardio: minúty / km → hneď prepočíta kalórie
  else e.sets[j][f]=f.startsWith("rir")?(v===""?null:+v):f.startsWith("kg")?vK(v):v;
  // napísaná pracovná váha → hneď prepočíta navrhnutú rozcvičku (len sivé čísla, bez prekreslenia)
  if(j!="c"&&f=="kg"&&!e.sets[j].w&&!e.sets[j].d){wuPh(e.sets);e.sets.forEach((s,q)=>{if(s.w)for(const[p,h]of[["kg",vU(s.ph[0])||0],["r",s.ph[1]],["kg2",vU(s.ph[0])||0],["r2",s.ph[1]]]){const n=$(`[data-wk="${i}:${q}:${p}"]`);if(n)n.placeholder=h}})}}
 if(t.id=="poznT"){const x=t.dataset.x,v=t.value.slice(0,600);if(v.trim())DB.pozn[x]=v;else delete DB.pozn[x];save()}
 if(t.id=="lq"){PKq=t.value;setT("llst",libHTML(PKq),1)}if(t.id=="sdn"){t.value=SD.n=t.value.replace(/\|/g,"");const b=$(".nze");if(b)b.textContent=denIk(SD.n)}}); // „|“ oddeľuje údaje v tlačidlách
root.addEventListener("change",e=>{if(mode!="app")return;const t=e.target;
 if(t.dataset.wk&&DB.wo&&t.value.trim()){const[i,j,f]=t.dataset.wk.split(":"),x=DB.wo.ex[i];   // záporné a nezmyselne veľké čísla opraviť
  if(j=="c"){const m=f=="min"?600:AKT_MAX[f]||1e4,v=Math.max(0,Math.min(m,cis(t.value)));if(v!=cis(t.value)){x[f]=String(v);t.value=kCis(x[f]);toast("Najviac "+kCis(m))}}
  else{const s=x.sets[j],o=s[f],v=medza(f,o??"");if(v!==""&&+o>v)toast(f.startsWith("kg")?"Najviac 1000 kg – skontroluj, či to nie je preklep":"Najviac "+v);
   s[f]=f.startsWith("rir")?(v===""?null:v):v===""?"":String(v);t.value=f.startsWith("kg")?vU(s[f]):s[f]??""}}
 if(t.dataset.wk&&S[tab].at(-1).v=="wsum")render();   // oprava v súhrne → prepočíta objem, rekordy a kalórie
 if(t.id=="rtIn"){DB.rest=rtParse(t.value);t.value=fmt(DB.rest);if(!RT.run)RT.left=DB.rest;setT("wrest",restBar().replace(/^<div[^>]*>|<\/div>$/g,""),1)}});   // napísaný čas oddychu
// posun kariet prstom → zapamätáme aktuálny cvik a posunieme bodky
root.addEventListener("scroll",e=>{const c=e.target;if(!c.classList?.contains("wcar")||!DB.wo||c.children.length<2)return;
 const k=Math.round(c.scrollLeft/(c.children[1].offsetLeft-c.children[0].offsetLeft));if(k==DB.wo.i)return;DB.wo.i=k;
 document.querySelectorAll(".wdots i").forEach((d,j)=>d.classList.toggle("on",j==k))},true);

/* ---------- séria v tréningu: potiahnutie doľava ukáže červené ✕, podržanie červené „✕ Vymazať“ (ťuk = zmazať) ----------
   Riadok má touch-action: pan-y – zvislé posúvanie sérií ostáva prehliadaču, vodorovný pohyb je náš
   (preto sa z riadku séria neprepne na ďalší cvik; karty sa posúvajú za nadpis a okolie). */
const WSW=74,WSH=132,WST=500; // o koľko px sa riadok odsunie, aby bolo vidno ✕ (WSH = „✕ Vymazať“); WST = ms podržania
const wswZavri=ok=>document.querySelectorAll(".wsw.open").forEach(w=>{if(w!=ok){w.classList.remove("open","hold");w.querySelector(".wrow").style.transform=""}});
root.addEventListener("pointerdown",e=>{const row=e.target.closest?.(".wsw>.wrow");if(e.target.closest?.(".wsx"))return;wswZavri(row?.parentNode);if(!row||e.button>0)return;
 const w=row.parentNode,x0=e.clientX,y0=e.clientY,sc=row.getBoundingClientRect().width/row.offsetWidth||1,z=w.classList.contains("hold")?-WSH:w.classList.contains("open")?-WSW:0;let ide=null,dx=0,drz=false;
 const tm=setTimeout(()=>{if(ide!=null||!row.isConnected)return;drz=true;ide=false;wswZavri();document.activeElement?.blur?.();w.classList.add("open","hold");row.style.transform=`translateX(-${WSH}px)`;
  window.Capacitor?.Plugins?.Haptics?.impact({style:"MEDIUM"}).catch(()=>{})},WST);
 const mv=ev=>{const mx=(ev.clientX-x0)/sc,my=(ev.clientY-y0)/sc;
  if(ide==null){if(Math.abs(mx)<8&&Math.abs(my)<8)return;clearTimeout(tm);ide=Math.abs(mx)>Math.abs(my);if(ide){w.classList.remove("hold");row.setPointerCapture?.(ev.pointerId);row.style.transition="none"}}
  if(!ide)return;ev.preventDefault();dx=Math.max(-WSW-30,Math.min(0,z+mx));row.style.transform=`translateX(${dx}px)`;w.querySelector(".wsx").style.opacity=Math.min(1,-dx/WSW)};
 const stop=k=>{k.stopPropagation();k.preventDefault()},ticho=()=>{for(const t of["mousedown","click"]){addEventListener(t,stop,true);setTimeout(()=>removeEventListener(t,stop,true),60)}}; // klik hneď po potiahnutí či podržaní neodfajkne sériu ani neotvorí klávesnicu
 const up=ev=>{clearTimeout(tm);removeEventListener("pointermove",mv);removeEventListener("pointerup",up);removeEventListener("pointercancel",up);if(drz)return ticho();if(ide==null&&z&&ev.type=="pointerup"){wswZavri();return ticho()}if(!ide)return;   // ťuk na odsunutý riadok ho len zavrie
  row.style.transition="";const o=dx<-WSW/2;w.classList.toggle("open",o);row.style.transform=o?`translateX(-${WSW}px)`:"";w.querySelector(".wsx").style.opacity="";ticho()};
 addEventListener("pointermove",mv,{passive:false});addEventListener("pointerup",up);addEventListener("pointercancel",up)});

// podržanie série: bez ponuky prehliadača (kopírovať, vložiť…) cez červené „Vymazať“
root.addEventListener("contextmenu",e=>{if(e.target.closest?.(".wsw,.sdt,.wcard>.wh"))e.preventDefault()});

/* ---------- cvik: podržať a potiahnuť doľava → Upraviť / Vymazať ----------
   Funguje v zozname cvikov dňa (denTr), v úprave tréningu a na nadpise karty v rozbehnutom tréningu.
   Po CVH ms bez pohybu sa riadok „chytí“ (zavibruje); odvtedy ide za prstom a stránka sa neposúva. Stačí aj podržať a pustiť. */
const CVH=260,CVW=176;let CVO=null; // CVO = otvorený cvik {t riadok, p obal, a tlačidlá}
function cvZavri(){const o=CVO;if(!o)return;CVO=null;o.t.style.transform="";setTimeout(()=>{o.a.remove();o.p.classList.remove("cvo");o.t.classList.remove("cvt")},220)}
// čo sa pri riadku upraví a zmaže: [akcia, parameter, …]
function cvAkcie(t){const g=t.closest(".sdl"),v=S[tab].at(-1);
 if(t.matches(".wh")){const i=[...t.closest(".wcar").children].indexOf(t.parentNode);return[["cvUprW",i],["wrem",i]]}
 const i=[...g.children].indexOf(t.parentNode);return g.dataset.l=="den"?[["cvUprD",v.p+"|"+i],["denDel",v.p+"|"+i]]:[["cvUprS",i],["sdDel",i]]}
function cvOtvor(t){if(CVO?.t==t)return CVO;cvZavri();const p=t.parentNode,[u,d]=cvAkcie(t),a=document.createElement("div");a.className="cva";
 a.innerHTML=`<button data-a="${u[0]}" data-i="${esc(String(u[1]))}">Upraviť</button><button class="zle" data-a="${d[0]}" data-i="${esc(String(d[1]))}">Vymazať</button>`;
 p.classList.add("cvo");t.classList.add("cvt");Object.assign(a.style,{top:t.offsetTop+"px",height:t.offsetHeight+"px",width:CVW-8+"px"});p.append(a);return CVO={t,p,a}}
root.addEventListener("pointerdown",e=>{if(e.target.closest?.(".cva"))return;
 const t=e.target.closest?.(".sdl:not([data-l=wo])>.sdr>.sdt,.wcard>.wh"),bol=CVO?.t;if(bol)cvZavri();
 if(!t||e.button>0||e.target.closest(".sdh"))return;
 const x0=e.clientX,y0=e.clientY,sc=t.getBoundingClientRect().width/t.offsetWidth||1;let on=false,dx=0,ide=false;
 const tm=setTimeout(()=>{if(!t.isConnected)return;on=true;window.Capacitor?.Plugins?.Haptics?.impact({style:"MEDIUM"}).catch(()=>{});cvOtvor(t);t.style.transition="none";t.style.transform="translateX(-10px)"},CVH);
 const mv=ev=>{const mx=(ev.clientX-x0)/sc,my=(ev.clientY-y0)/sc;if(!on){if(Math.hypot(mx,my)>8)koniec();return}
  if(Math.abs(mx)>6)ide=true;dx=Math.max(-CVW-24,Math.min(0,mx));t.style.transform=`translateX(${Math.min(-10,dx)}px)`};
 const tmv=ev=>{if(on)ev.preventDefault()};   // chytený riadok: karta ani stránka sa neposunie
 const stop=k=>{k.stopPropagation();k.preventDefault()};
 function koniec(){clearTimeout(tm);removeEventListener("pointermove",mv);removeEventListener("pointerup",up);removeEventListener("pointercancel",up);t.removeEventListener("touchmove",tmv)}
 const up=()=>{koniec();if(!on&&!bol)return;for(const k of["mousedown","click"]){addEventListener(k,stop,true);setTimeout(()=>removeEventListener(k,stop,true),60)}
  if(!on)return;t.style.transition="";if(!ide||dx<-CVW/3)t.style.transform=`translateX(-${CVW}px)`;else cvZavri()};
 addEventListener("pointermove",mv);addEventListener("pointerup",up);addEventListener("pointercancel",up);t.addEventListener("touchmove",tmv,{passive:false})});
Object.assign(ACT,{
 cvUprW:i=>{CVO=null;ACT.sheet("wmenu",{dataset:{v:"wmenu",i}})},
 // zo zoznamu dňa → úprava tréningu s rozbaleným cvikom
 cvUprD:p=>{const[k,i]=p.split("|"),w=wOf(new Date(k+"T12:00:00")),x=denL(w)[+i];CVO=null;SDO.clear();SDO.add(x);ACT.splEdit(w)},
 cvUprS:i=>{CVO=null;SDO.add(SD.ex[+i]);render()}});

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
setInterval(()=>{woAuto();if(!DB.wo)return;setT("wclock",fmt((Date.now()-DB.wo.t0)/1000));
 if(!RT.run){RT.t=0;return}
 const uply=RT.t?Math.max(0,Math.round((Date.now()-RT.t)/1000)):1;RT.t=RT.t?RT.t+uply*1000:Date.now();RT.left-=uply;   // podľa hodín – telefón na pozadí časovače spomaľuje
 const b=$("#wrest");b?.style.setProperty("--p",1-RT.left/(RT.max||DB.rest||1));setT("rtT",fmt(Math.max(0,RT.left)));
 if(RT.left<=0){const nes=RT.left<-20;RT.run=false;RT.left=0;RT.t=0;toast("Oddych skončil – ďalšia séria 💪",!nes);   // dávno skončený oddych (appka bola zatvorená) už nehlásiť nahlas
  if(b)setT("wrest",restBar().replace(/^<div[^>]*>|<\/div>$/g,""),1)}},1000);

/* ============================================================
   ZMENA PLÁNU DŇA – panel zdola z tlačidla „Zmeniť dnešný plán“ na Tréningoch.
   Ponúkne moje tréningy (DB.ex), kardio a deň voľna; výber sa zapíše do DB.plan[dátum]
   (prednosť pred rutinou aj týždenným plánom, pozri wOf v mobile.js).
   ============================================================ */
// tréning dňa bez ručnej zmeny (rutina alebo týždenný plán)
const dpDef=d=>{const k=isoOf(d),o=DB.plan[k];delete DB.plan[k];const w=wOf(d);if(o)DB.plan[k]=o;return w};
SHEETS.dplan=k=>{const d=new Date(k+"T12:00:00"),cur=wOf(d),p0=dpDef(d),isT=k==isoOf(TD);
 const opt=(n,sub)=>`<button class="dpo ${n==cur?"on":""}" data-a="dpset" data-i="${esc(k+"|"+n)}"><b>${denIk(n)} ${esc(denTx(n))}</b><span>${n==p0?"podľa plánu":sub}</span></button>`;
 return hdl(isT?"Čo dnes cvičíš?":FN[WD[d.getDay()]]+" "+d.getDate()+"."+(d.getMonth()+1)+".")+`<div class="shc"><div class="dpg">
  ${Object.keys(DB.ex).map(n=>opt(n,[...new Set(exs(n).map(MU))].slice(0,3).join(", "))).join("")}${opt("Kardio","beh, bicykel…")}${opt("Voľno","oddych")}</div>
  <button class="lnk2" style="display:block;margin:14px auto" data-a="dpspl">Upraviť tréningy a split</button></div>`};
Object.assign(ACT,{
 dpset:s=>{const[k,n]=s.split("|"),d=new Date(k+"T12:00:00");if(n==dpDef(d))delete DB.plan[k];else DB.plan[k]=n;SH=null;render();toast(n=="Voľno"?"Deň voľna":"Plán: "+n)},
 dpspl:()=>{SH=null;ACT.splOpen()}});
