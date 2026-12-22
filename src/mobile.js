/* ============================================================
   3) MOBILNÁ APLIKÁCIA – 5 záložiek: Domov · Tréningy · Strava · Progres · Profil
   Každá záložka má vlastný zásobník obrazoviek S[tab]; go() = push, back() = pop.
   Obrazovka = VIEWS[názov](param) → {t:titulok, h:html, r:pravé tlačidlo}
   ============================================================ */
// dnešok: pri otvorenej appke ho po polnoci posunie denKontrola (den.js); ISO je miestny dátum, nie UTC
let ISO=(d=>new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10))(new Date());
const TD=new Date(),WD=["Ne","Po","Ut","St","Št","Pi","So"],FN={Po:"Pondelok",Ut:"Utorok",St:"Streda",Št:"Štvrtok",Pi:"Piatok",So:"Sobota",Ne:"Nedeľa"};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const fmt=s=>Math.floor(s/60)+":"+String(Math.floor(s)%60).padStart(2,"0");
const ico=p=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
/* --- nastavenia, jazyk a jednotky --- */
const ST={theme:"Tmavý",lang:"SK",unit:"kg",n:{voda:true,tréningy:true,suplementy:false,správy:true},watch:false,del:false}; // watch: hodinky sú zatiaľ simulované (skutočné cez Apple Zdravie / Health Connect až v natívnej appke)
const TX={SK:{home:"Domov",train:"Tréningy",food:"Strava",prog:"Progres",prof:"Nastavenia"},EN:{home:"Home",train:"Workouts",food:"Nutrition",prog:"Progress",prof:"Settings"},CS:{home:"Domů",train:"Tréninky",food:"Strava",prog:"Pokrok",prof:"Nastavení"}};
const tx=k=>(TX[ST.lang]||TX.SK)[k],wt=kg=>ST.unit=="kg"?f1(kg)+" kg":Math.round(kg*2.2046)+" lb";
/* Spodná lišta – vlastné minimalistické ikony v štýle Apple (mriežka 24×24, zaoblené ťahy):
   [kľúč, text, obrys (nevybraná), vyplnená (vybraná záložka)]. Ozubené koliesko sa vyrába funkciou kolieskoP(). */
const kolieskoP=(()=>{let d="";for(let i=0;i<8;i++){const a=i*45,p=(r,u)=>{const t=(a+u-90)*Math.PI/180;return(12+r*Math.cos(t)).toFixed(2)+" "+(12+r*Math.sin(t)).toFixed(2)};
 d+=(i?"L":"M")+p(7.3,-16)+"L"+p(9.6,-9)+"L"+p(9.6,9)+"L"+p(7.3,16)}return d+"Z"})(),
 KRUH3="M15 12a3 3 0 1 0-6 0a3 3 0 1 0 6 0z",
 DOM="M4 10.3 12 4l8 6.3V19a1.2 1.2 0 0 1-1.2 1.2H15v-5.3H9v5.3H5.2A1.2 1.2 0 0 1 4 19z",
 CINKA='<rect x="2.6" y="9" width="2.6" height="6" rx="1.1"/><rect x="5.7" y="6.5" width="3" height="11" rx="1.3"/><rect x="15.3" y="6.5" width="3" height="11" rx="1.3"/><rect x="18.8" y="9" width="2.6" height="6" rx="1.1"/>',
 JABLKO="M12 7.6c-1.5-1.2-5.6-1.7-6.7 1.9-1.1 3.5.7 8 3.1 9.9 1.2.9 2.4.7 3.6.1 1.2.6 2.4.8 3.6-.1 2.4-1.9 4.2-6.4 3.1-9.9C17.6 5.9 13.5 6.4 12 7.6z",LIST='<path fill="none" d="M12 7.6c0-1.9.9-3.3 2.8-3.9"/>',
 STLPCE='<rect x="4" y="13" width="4" height="7" rx="1.4"/><rect x="10" y="9" width="4" height="11" rx="1.4"/><rect x="16" y="4.5" width="4" height="15.5" rx="1.4"/>';
const NAV=[["home","home",`<path d="${DOM}"/>`,`<path d="${DOM}"/>`],
 ["train","train",CINKA+'<path d="M8.7 12h6.6"/>',CINKA+'<rect x="8.7" y="11" width="6.6" height="2" rx=".6"/>'],
 ["food","food",`<path d="${JABLKO}"/>${LIST}`,`<path d="${JABLKO}"/>${LIST}`],
 ["prog","prog",STLPCE,STLPCE],
 ["prof","prof",`<path d="${kolieskoP}"/><path d="${KRUH3}"/>`,`<path fill-rule="evenodd" d="${kolieskoP}${KRUH3}"/>`]]; // ozubené koliesko = Nastavenia
const icoF=p=>`<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`; // vyplnená ikona
/* --- dáta --- */
Object.assign(DB.me,{user:"marek.fit",age:17,h:181});
DB.lib=[]; // vlastné cviky (mimo knižnice LIB); staré slovenské názvy prevedie cvStare() v cviky-popis.js
DB.ex.Full=["Squat (Barbell)","Bench Press (Barbell)","Bent Over Row (Barbell)"];DB.extra={};
/* potraviny: [názov, kategória, kcal, B, S, T, vláknina, cukor, soľ, jednotka, suroviny, postup, hmotnosť porcie v g] */
DB.fdb=[["Ovsená kaša s proteínom","Moje jedlá",520,38,62,12,8,9,.4,"1 porcia",,,400],["Tvaroh s ovocím","Moje jedlá",310,34,28,6,3,14,.3,"1 porcia",,,300],["Kuracie s ryžou a brokolicou","Moje jedlá",640,52,70,14,7,3,1.2,"1 porcia",,,450],
 ["Proteínové palacinky","Recepty",430,36,46,10,5,8,.6,"15 min","50 g ovsené vločky, 1 scoop proteín, 2 vajcia, banán","Rozmixuj, smaž po 2 min z každej strany.",280],["Losos s batátmi","Recepty",710,46,55,32,9,10,1,"30 min","150 g losos, 250 g batáty, špenát","Batáty peč 25 min na 200 °C, losos pridaj na posledných 10 min.",450],["Tuniakový wrap","Recepty",480,41,44,14,5,4,1.5,"8 min","tortilla, tuniak, jogurt, uhorka","Zmiešaj tuniaka s jogurtom, naplň tortillu a zroluj.",250],
 ["Kuracie prsia","Potraviny",165,31,0,4,0,0,.2,"100 g"],["Ryža varená","Potraviny",130,3,28,0,.4,0,0,"100 g"],["Banán","Potraviny",89,1,23,0,2.6,12,0,"100 g"],["Vajce","Potraviny",143,13,1,10,0,.4,.3,"100 g"],["Ovsené vločky","Potraviny",372,13,68,7,10,1,0,"100 g"],["Mandle","Potraviny",579,21,22,50,12,4,0,"100 g"]]
 .map(a=>({n:a[0],c:a[1],k:a[2],p:a[3],s:a[4],f:a[5],fi:a[6],su:a[7],sa:a[8],u:a[9],i:a[10],r:a[11],gp:a[12]||100}));
const MEALS=["Raňajky","Desiata","Obed","Olovrant","Večera","Druhá večera"];
DB.fm={"Raňajky":[0,1],"Desiata":[],"Obed":[2],"Olovrant":[],"Večera":[],"Druhá večera":[]};DB.fmPlan={};DB.g2={fi:30,su:50,sa:6};DB.glass=250;
DB.water=1250;DB.waterGoal=2500;DB.act=[{n:"Beh 20 min",k:210}];
DB.wt=[["T1",78.2,33.1],["T2",78.6,33.4],["T3",79.1,33.8],["T4",79.0,34],["T5",79.8,34.3],["T6",80.1,34.6],["T7",80.4,34.8],["T8",80.9,35.2]];
DB.freq=[3,4,5,4,5,3,5,4];DB.demo=true; // demo = vymyslená história (prezentácia); nový používateľ (src/start.js) má false
// tréningy za posledných 8 týždňov (T8 = tento týždeň) – zo skutočne odcvičených dní DB.done
function freq8(){if(DB.demo)return DB.freq;const mon=new Date(TD);mon.setDate(TD.getDate()-((TD.getDay()+6)%7));mon.setHours(0,0,0,0);
 const F=Array(8).fill(0);for(const k in DB.done){const d=Math.round((mon-new Date(k+"T00:00:00"))/864e5),w=d<=0?0:Math.ceil(d/7); // w = koľko týždňov dozadu
  if(w<8)F[7-w]++}return F}
// séria dní: odcvičené dni a voľná podľa plánu idú za sebou; vynechaný tréning sériu preruší (dnešok ešte nie)
function streak(){if(DB.demo)return DB.me.streak;let n=0;const d=new Date(TD);if(!DB.done[isoOf(d)])d.setDate(d.getDate()-1);
 for(let i=0;i<400;i++){const k=isoOf(d);if(DB.od&&k<DB.od)break;const s=dstate(d);if(s=="d"||s=="r"&&Object.keys(DB.done).length)n++;else break;d.setDate(d.getDate()-1)}return n}
DB.sess={"Bench Press (Barbell)":[["12.9.",70],["19.9.",72.5],["26.9.",75],["3.10.",75],["10.10.",77.5],["17.10.",80]],"Squat (Barbell)":[["13.9.",90],["20.9.",95],["27.9.",100],["4.10.",100],["11.10.",105]],"Deadlift (Barbell)":[["14.9.",110],["21.9.",115],["28.9.",120],["5.10.",125]]};
DB.mus=[["Horný hrudník","peak"],["Dolný hrudník","peak"],["Chrbát","growth"],["Ramená","growth"],["Biceps","rest"],["Triceps","peak"],["Core","growth"],["Nohy","rest"]];
const PRICES=[["Mesačná Basic",29,30],["Mesačná Premium",39,30],["10-vstupová",45,60],["Ročná",349,365]];
const PLANS=[["Push/Pull/Legs + Upper/Lower",DB.split],["Upper/Lower 4×",{Po:"Upper",Ut:"Lower",St:"Voľno",Št:"Upper",Pi:"Lower",So:"Voľno",Ne:"Voľno"}],["Full Body 3×",{Po:"Full",Ut:"Voľno",St:"Full",Št:"Voľno",Pi:"Full",So:"Voľno",Ne:"Voľno"}]];
/* --- stav --- */
const S={home:[{v:"home"}],train:[{v:"train"}],food:[{v:"food"}],prog:[{v:"prog"}],prof:[{v:"prof"}]};
let ADDM="Raňajky",curT="",planIx=0,buy=false,sx="Bench Press (Barbell)",wI;
const R={on:false,t:0};
const split=()=>PLANS[planIx][1],MU=n=>isK(n)?"Kardio":(DB.lib.find(l=>l[0]==n)||LIB.find(l=>l[0]==n)||[0,"Core"])[1],exs=w=>[...(DB.ex[w]||[]),...(DB.extra[w]||[])];
const fe=x=>typeof x=="number"?{...DB.fdb[x],g:0,x:1,e:DB.fdb[x].c=="Recepty"?"📖":"⭐"}:x; // záznam zjedeného jedla (staršie údaje = index do DB.fdb)
const sum=k=>Object.values(DB.fm).flat().reduce((a,x)=>{x=fe(x);return a+(k=="caf"?cafX(x):x[k]||0)},0),burn=()=>DB.act.reduce((a,x)=>a+x.k,0);
const left=()=>Math.ceil((new Date(DB.me.until)-TD)/864e5),best=x=>Math.max(0,...(DB.sess[x]||[]).map(s=>s[1]));
const ton=()=>(DB.demo?128400:0)+(DB.ton0||0)+Object.values(DB.log).flat().reduce((a,s)=>a+s[0]*s[1],0);
/* --- svalová mapa: predný + zadný pohľad ---
   Podklad je obrázok postavy (src/img/telo.webp, vygenerovaný v Gemini). Na neho sa kladú farebné vrstvy:
   každá partia má masku (src/img/sval-*.png), ktorá prepustí farbu len na jej svaly (CSS mask-image).
   Masky vyrába skript scripts/svaly.js. fn(partia) vráti farbu, alebo "" = sval ostane sivý ako na obrázku. */
const vrstvy=fn=>`<img src="src/img/telo.webp" alt="" decoding="sync">`+TELO.parts.map(([g,f])=>{const c=fn(g),u=`url(src/img/sval-${f}.png)`;return c?`<i style="background:${c};-webkit-mask-image:${u};mask-image:${u}"></i>`:""}).join("");
// obrázky postavy a masiek držíme načítané v pamäti od štartu – pri prekreslení obrazovky sa nemusia sťahovať znova
const TELO_IMG=["src/img/telo.webp",...TELO.parts.map(p=>`src/img/sval-${p[1]}.png`)].map(src=>{const i=new Image();i.src=src;i.decode?.().catch(()=>{});return i});
const body=(fn,w=300)=>`<div class="telo" style="width:${typeof w=="number"?w+"px":w}" role="img" aria-label="Svalová mapa"><div>${vrstvy(fn)}</div></div>`;
// len predná postava = ľavá časť obrázka (TELO.fx), napr. na karte tréningu
const fbody=fn=>`<div class="telo f" style="aspect-ratio:${TELO.w*TELO.fx}/${TELO.h}" aria-hidden="true"><div style="width:${100/TELO.fx}%">${vrstvy(fn)}</div></div>`;
/* --- priblíženie postavy na partie, ktoré sa dnes cvičia (ako detail v iných fitness appkách) ---
   Predná a zadná postava vedľa seba od kraja po kraj karty. TELO.bb = obdĺžnik každej partie na prednej (0)
   a zadnej (1) polovici obrázka. Spojíme obdĺžniky partií P a zväčšíme tak, aby partie vyplnili šírku
   (malá partia sa ráta aspoň ako 60 % šírky, aby nebol obrázok príliš priblížený; kraje postupne zmiznú – CSS maska), no aspoň 3/4 ich výšky ostali vidno.
   Výška okna sa prispôsobí partii (hrudník = nižšie okno, nohy = vyššie). */
const bbP=(P,s)=>{const B=P.map(m=>TELO.bb?.[m]?.[s]).filter(Boolean);return B.length?[Math.min(...B.map(b=>b[0])),Math.min(...B.map(b=>b[1])),Math.max(...B.map(b=>b[2])),Math.max(...B.map(b=>b[3]))]:null};
function zoomP(P,m=2.1){const R=TELO.h/(TELO.w*TELO.fx),U=[bbP(P,0),bbP(P,1)].filter(Boolean); // R = výška/šírka polovice obrázka
 if(!U.length)return null;const x0=Math.min(...U.map(b=>b[0])),y0=Math.min(...U.map(b=>b[1])),x1=Math.max(...U.map(b=>b[2])),y1=Math.max(...U.map(b=>b[3])),hy=(y1-y0)*R;
 const k=Math.min(m,1.1/Math.max(.6,x1-x0),1.3/(.75*hy)),a=Math.min(1.35,Math.max(1,k*hy*1.4)); // k = zväčšenie, a = výška okna / šírka
 // posun pre jednu stranu: stred jej partií do stredu okna, okraj obrázka nesmie vojsť dovnútra
 const pos=s=>{const b=bbP(P,s)||[x0,y0,x1,y1],H=k*R/a,c=(v,m)=>m>=1?Math.min(0,Math.max(1-m,v)):(1-m)/2;
  return[c(.5-k*(b[0]+b[2])/2,k),c(.5-H*(b[1]+b[3])/2,H)]};
 return{k,a,pos}}
// polovica obrázka: s = 0 predná, 1 zadná postava; Z = výsledok zoomP (alebo null = celá postava)
const pol=(fn,s,Z)=>{const f=TELO.fx,w=s?1-f:f,inner=`<div style="width:${f1(100/w)}%${s?`;margin-left:-${f1(f/w*100)}%`:""}">${vrstvy(fn)}</div>`;
 if(!Z)return `<div class="telo f" style="aspect-ratio:${TELO.w*w}/${TELO.h}" aria-hidden="true">${inner}</div>`;
 const[tx,ty]=Z.pos(s);return `<div class="telo tzc" style="aspect-ratio:1/${f1(Z.a*100)/100}" aria-hidden="true"><div class="tz" style="left:${f1(tx*100)}%;top:${f1(ty*100)}%;width:${f1(Z.k*100)}%">${inner}</div></div>`};
const fbodyZ=(fn,P)=>pol(fn,0,P?.length?zoomP(P):null);
const bodyZ=(fn,P,m)=>{const Z=P?.length?zoomP(P,m):null;return `<div class="telo2${Z?" zz":""}" role="img" aria-label="Svalová mapa">${pol(fn,0,Z)}${pol(fn,1,Z)}</div>`};
// hlavné partie tréningu (bez pomocných svalov) – na ne sa postava priblíži
const dayP=w=>[...new Set(exs(w).flatMap(x=>{const z=zasah(x);return Object.keys(z).filter(m=>z[m]>=1)}))];
const SIVA="#414c51"; // farba svalov na obrázku (pre legendu)
const MC="var(--ac)"; // akcent appky (tyrkysová) = dnešný tréning / vybraný sval
const hl=set=>m=>set.includes(m)?MC:"";
/* farba podľa % odcvičenia partie: 0 % = sivá (bez vrstvy), málo = svetlá modrá,
   čím viac sérií, tým tmavšia a sýtejšia – najtmavšia (100 % = cieľ splnený) je akcent appky ≈ #0799a5 */
const pcol=p=>p?`hsl(185 ${Math.round(75+p*.15)}% ${Math.round(82-p*.46)}%)`:"";
/* týždenné série na partiu: skutočne odcvičené série od pondelka (DB.wks[dátum][cvik] = počet sérií).
   Cieľ je GOAL sérií na partiu za týždeň (bežné odporúčanie pre rast svalov je 10–20). */
const SER=3,GOAL=10;
DB.wks={}; // odcvičené série po dňoch – zapisuje koniec tréningu (workout.js) a zápis série v detaile cviku
/* čo cvik precvičí: hlavná partia = celá séria, pomocné svaly (synergisti) = časť série.
   Pri počítaní objemu sa pomocným svalom bežne ráta ~0,5 série (napr. bench → triceps a predné ramená).
   Pravidlá podľa partie cviku a slov v názve (anglické aj slovenské názvy), prvé zhodné platí. */
const SYN=[
 [/hrudník/i,/fly|crossover|pec deck|pullover|rozpaž/i,{"Ramená":.25}],
 [/Horný hrudník/,/./,{"Dolný hrudník":.5,"Triceps":.5,"Ramená":.5}],         // tlaky na šikmej lavici, kliky…
 [/Dolný hrudník/,/./,{"Horný hrudník":.5,"Triceps":.5,"Ramená":.5}],         // bench, dipy, kliky…
 [/Ramená/,/press|tlak|arnold/i,{"Triceps":.5,"Horný hrudník":.25}],
 [/Ramená/,/rear|face pull|reverse|zadn|upright|shrug/i,{"Chrbát":.25}],
 [/Chrbát|Nohy/,/romanian|rumun|rdl|stiff|good morning/i,{"Nohy":.5,"Chrbát":.5,"Core":.25}], // zadná strana stehien + vzpriamovače
 [/Chrbát/,/deadlift|mŕtvy|rack pull/i,{"Nohy":1,"Core":.5,"Predlaktia":.25}],
 [/Chrbát/,/shrug|farmer/i,{"Predlaktia":.5}],
 [/Chrbát/,/row|pull|chin|zhyb|veslov|stiah|lat/i,{"Biceps":.5,"Ramená":.25,"Predlaktia":.25}],
 [/Chrbát/,/hyperext|back ext|superman/i,{"Nohy":.5,"Core":.25}],
 [/Triceps/,/dip|close|bench|push|klik|tlak/i,{"Dolný hrudník":.5,"Ramená":.25}],
 [/Biceps/,/chin/i,{"Chrbát":.5,"Predlaktia":.25}],
 [/Biceps/,/hammer|kladiv|reverse|reverz|zottman/i,{"Predlaktia":.5}],
 [/Biceps/,/./,{"Predlaktia":.25}],
 [/Nohy/,/squat|drep|lunge|výpad|split|step|press|hack|thrust|bridge|deadlift|mŕtvy/i,{"Core":.25}]];
const zasah=x=>{const m=MU(x),r=SYN.find(([g,re])=>g.test(m)&&re.test(x));return{...(r?r[2]:{}),[m]:1}}; // {partia: podiel série}
// pridá n sérií cviku x do súčtu g (hlavná partia celé, pomocné časť)
const addSets=(g,x,n)=>{const z=zasah(x);for(const m in z)g[m]=(g[m]||0)+n*z[m];return g};
/* aký tréning je v daný deň: ručne naplánovaný (DB.plan) > zapnutá rutina (DB.rut, cyklus dní) > týždenný plán */
const isoOf=d=>{const x=new Date(d);x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,10)};
function wOf(d){const k=isoOf(d);if(DB.plan[k])return DB.plan[k];
 if(DB.rut.on&&DB.rut.days.length){const n=DB.rut.days.length,i=Math.round((day0(d)-day0(DB.rut.start+"T12:00:00"))/864e5);return DB.rut.days[((i%n)+n)%n]}
 return ""}   // bez aktívneho splitu deň nemá plán (týždenný plán PLANS sa pri prvom spustení zmení na split – spInit)
function weekSets(){const mon=new Date(TD);mon.setDate(TD.getDate()-((TD.getDay()+6)%7));const g={};
 for(let d=new Date(mon);day0(d)<=day0(TD);d.setDate(d.getDate()+1)){const k=isoOf(d),r=DB.wks[k];
  if(r)for(const x in r)addSets(g,x,r[x]);
  else if(DB.done[k])exs(DB.done[k]).forEach(x=>addSets(g,x,SER))
  else if(DB.demo&&dstate(d)=="d")exs(wOf(d)).forEach(x=>addSets(g,x,SER))}  // ukážka: vymyslený odcvičený deň // starší tréning bez zápisu sérií: SER sérií na cvik
 return g}
// zapíše odcvičené série cviku x do dňa t (predvolene dnes) (staré dni nad 2 týždne sa zmažú)
function logSets(x,n,t=isoOf(TD)){const old=isoOf(new Date(TD-14*864e5));for(const k in DB.wks)if(k<old)delete DB.wks[k];
 const r=(DB.wks[t]??={});r[x]=(r[x]||0)+n}
// karta dňa: koľko sérií dostane ktorá partia v tomto tréningu (6 sérií = najtmavšia)
const dayMap=w=>{const g={};exs(w).forEach(x=>addSets(g,x,SER));return m=>g[m]?pcol(Math.min(100,Math.round(g[m]/6*100))):""};
const wpct=(g,m)=>Math.min(100,Math.round((g[m]||0)/GOAL*100)); // % odcvičenia partie m
const wk=g=>m=>pcol(wpct(g,m));
/* --- grafy v čistom SVG --- */
function lines(ser,labels){const W=360,H=150,n=labels.length;return `<svg viewBox="0 0 ${W} ${H+22}" width="100%" role="img">${ser.map(([v,c])=>{const mn=Math.min(...v),mx=Math.max(...v)||1,px=i=>14+i*(W-28)/Math.max(1,n-1),py=y=>H-10-(mx==mn?.5:(y-mn)/(mx-mn))*(H-30);return `<polyline fill="none" stroke="${c}" stroke-width="2.5" stroke-linejoin="round" points="${v.map((y,i)=>px(i)+","+py(y)).join(" ")}"/>${v.map((y,i)=>`<circle cx="${px(i)}" cy="${py(y)}" r="3.2" fill="${c}"><title>${labels[i]}: ${y}</title></circle>`).join("")}`}).join("")}${labels.map((l,i)=>(n-1-i)%Math.ceil(n/8)?"":`<text x="${14+i*(W-28)/Math.max(1,n-1)}" y="${H+14}" text-anchor="${n>1&&i==n-1?"end":l.length>6&&i==0?"start":"middle"}" font-size="10" fill="var(--mu)">${l}</text>`).join("")}</svg>`}
/* --- pomocné UI --- */
const row=(a,v,i,l,sub,r="")=>`<button class="rw" data-a="${a}" data-v="${v||""}" data-i="${esc(i)}"><div><b>${l}</b>${sub?`<div class="mu sm">${sub}</div>`:""}</div><span class="mu">${r||"›"}</span></button>`;
const ring=(v,max,txt,sub,col)=>{ // col = vlastná farba kruhu (Strava: zelená/oranžová/červená podľa pc3)
const c=2*Math.PI*42,p=Math.max(0,Math.min(1,v/max));return `<div style="position:relative;width:150px;height:150px;margin:0 auto"><svg viewBox="0 0 100 100" width="150" height="150"><circle cx="50" cy="50" r="42" fill="none" stroke="var(--line)" stroke-width="8"/><circle cx="50" cy="50" r="42" fill="none" stroke="${col||(v>max?"var(--bad)":"var(--ac)")}" stroke-width="8" stroke-linecap="round" stroke-dasharray="${p*c} ${c}" transform="rotate(-90 50 50)"/></svg><div style="position:absolute;inset:0;display:grid;place-items:center;text-align:center"><div><b style="font-size:30px">${txt}</b><div class="mu sm">${sub}</div></div></div></div>`};
const seg=(a,key,opts,cur)=>`<div class="seg w">${opts.map(o=>`<button class="${o==cur?"on":""}" data-a="${a}" data-i="${key?key+":":""}${o}">${o}</button>`).join("")}</div>`;
const sw=(k,on)=>`<button class="sw ${on?"on":""}" role="switch" aria-checked="${on}" data-a="tg" data-i="${k}"></button>`;
/* obsadenosť fitka: koľko ľudí je práve vo fitku podľa pípnutí turniketu cez appku (DB.occ – rovnaký údaj
   vidí majiteľ v portáli). Vstupy za hotovosť a jednorazové vstupy sa nerátajú. Farba karty plynule od
   zelenej (voľno) cez oranžovú po červenú (plno) – bez percent. Najlepší čas = hodina s najnižšou obvyklou
   obsadenosťou do konca dňa podľa priemeru z databázy (DB.hourly pre hodiny DB.hours). */
// skutočné fitko z portálu NEXUS (src/portal-link.js): on = prepojené, n = názov, prof = máme históriu vstupov pre graf
DB.fit={on:false,n:"",prof:false};
const occP=()=>Math.min(1,DB.occ/DB.cap),occCol=(a=1)=>`hsl(${Math.round(130*(1-occP()))} 72% 46% / ${a})`;
const occTxt=()=>{const p=occP();return p<.45?["Voľno",""]:p<.7?["Stredne plno",""]:["Plno",""]};
// otváracie hodiny dnes (DB.fit.otv = ["6:00","22:00"] z portálu) → odznak v rohu karty
const hMin=t=>{const[h,m]=String(t).split(":").map(Number);return h*60+(m||0)};
function fitOtv(){const o=DB.fit.otv;if(!o?.[0]||!o?.[1])return"";const n=new Date(),t=n.getHours()*60+n.getMinutes(),od=hMin(o[0]),dok=hMin(o[1]),c=x=>String(x).replace(/^0(\d)/,"$1");
 return t>=od&&t<dok?`<span class="otv on">Otvorené · do ${c(o[1])}</span>`:`<span class="otv">Zatvorené · otvára ${c(o[0])}</span>`}
// najvoľnejšia hodina zvyšku dňa; 0 ľudí = zvyčajne zatvorené (napr. cez víkend skôr), tá sa nepočíta
const bestHour=()=>{const h=new Date().getHours();let b=-1;DB.hours.forEach((x,i)=>{if(+x>h&&DB.hourly[i]>0&&(b<0||DB.hourly[i]<DB.hourly[b]))b=i});return b};
const occStyle=()=>`border-color:${occCol(.55)};background:linear-gradient(135deg,${occCol(.16)},transparent 70%),var(--card)`;
const occHTML=()=>{const[t,s]=occTxt(),h=new Date().getHours(),b=bestHour(),m=Math.max(1,...DB.hourly);
 return `<div class="row"><b>${esc(DB.fit.n)}</b>${fitOtv()}</div>
 <div class="occb"><b style="color:${occCol()}">${DB.occ}</b><div><b>${t}</b><div class="mu sm">${DB.occ==1?"človek":DB.occ>1&&DB.occ<5?"ľudia":"ľudí"} vo fitku${s?" · "+s:""}</div></div></div>
 ${DB.fit.prof?`<div class="occh" aria-hidden="true">${DB.hourly.map((v,i)=>`<i class="${+DB.hours[i]==h?"now":""} ${i==b?"best":""}" style="height:${Math.round(v/m*100)}%"></i>`).join("")}</div>
 <div class="occl">${DB.hours.map((x,i)=>+x==h?`<span class="now">teraz</span>`:`<span>${i%3==0&&Math.abs(+x-h)>1?x+":00":""}</span>`).join("")}</div>
 `:`<div class="mu sm" style="margin-top:8px">Graf obvyklej obsadenosti sa ukáže, keď sa nazbierajú vstupy za pár týždňov.</div>`}`};
// fitko ešte nie je prepojené s NEXUS → žiadne vymyslené čísla, len vysvetlenie
// ťuk na kartu = prehľad skutočných fitiek v okolí (src/fitka.js)
const fitOff=()=>`<button class="card" data-a="go" data-v="fitka" data-i="" style="display:block;width:100%;text-align:left"><div class="row"><b>Tvoje fitko</b><span class="pill no">Nepripojené</span></div>
 <p class="mu sm" style="margin:8px 0 0;line-height:1.5">${DB.me.fitId&&typeof FITKA!="undefined"&&FITKA.find(f=>f.id==DB.me.fitId)?esc(FITKA.find(f=>f.id==DB.me.fitId).n)+" zatiaľ nie je pripojené k NEXUS.":"Tvoje fitko zatiaľ nie je pripojené k NEXUS."} Keď ho majiteľ zaregistruje v portáli NEXUS, uvidíš tu svoju permanentku, kúpiš ju priamo v appke, vstúpiš cez turniket a uvidíš naživo, koľko ľudí práve cvičí.</p>
 <div style="margin-top:10px;color:var(--ac);font-weight:600">Prezrieť si fitká ›</div></button>`;
const restHTML=()=>R.on?`<div class="timer">${fmt(Math.max(0,DB.rest-R.t))}</div><div class="bar"><b style="width:${Math.min(100,R.t/(DB.rest||1)*100)}%"></b></div><button class="btn g" style="margin-top:10px" data-a="skip">Preskočiť</button>`:`<div class="mu sm">Po zapísaní série sa spustí odpočet oddychu.</div>`;
const buyHTML=()=>`<div style="margin-top:6px">${PRICES.map((p,i)=>`<div class="set" style="grid-template-columns:1fr auto"><span>${p[0]}<span class="mu sm"> · +${p[2]} dní</span></span><button class="btn" data-a="plan" data-i="${i}">${String(p[1]).replace(".",",")} €</button></div>`).join("")}<div class="mu sm" style="margin-top:8px">${DB.fit.plat=="recepcia"?"Zaplatíš na recepcii – potom začne permanentka platiť.":`Platba: ${payLabel()} · <button class="lnk2" data-a="go" data-v="cards" data-i="">zmeniť</button>`}</div></div>`;
/* kalórie: v strede koláčový graf – koľko máme zjesť (cieľ + aktivita), v ňom zjedené a percento;
   naľavo zjedené (ťuknutím zapíšeš jedlo), napravo spálené (ťuknutím zapíšeš spálené kalórie);
   dole vľavo kamera (AI fotka jedla), vpravo ＋ = rovno výber jedla do jedla dňa podľa času (ACT.jedloDo v strava.js) */
const calorieHTML=()=>{const e=Math.round(sum("k")),b=burn(),g=DB.goal.kcal+b,p=Math.round(e/g*100);
 return `<div class="kc3"><button class="kcs" data-a="go" data-v="add" data-i="${mealNow()}" aria-label="Zapísať jedlo"><span class="kci">🍽️</span><b>${e}</b><span>zjedené kcal</span></button>${ring(e,g,e,p+" % z "+g,pc3(p,PRESAH.kcal))}
 <button class="kcs" data-a="go" data-v="activity" data-i="" aria-label="Zapísať spálené kalórie"><span class="kci">🔥</span><b>${b}</b><span>spálené kcal</span></button></div>
 <div class="kcb"><button class="cam" data-a="foto" aria-label="Odfotiť jedlo – AI ho rozpozná">${CAM}</button><button class="cam" data-a="jedloDo" data-i="${mealNow()}" aria-label="Pridať jedlo">${ico('<path d="M12 5v14M5 12h14"/>')}</button></div>`};
const hist=d=>dstate(new Date(TD.getFullYear(),TD.getMonth(),d,12));
/* kalendár po mesiacoch: calM = posun od aktuálneho mesiaca (0 = teraz, −1 = minulý…)
   dozadu najďalej po mesiac prvého zápisu (DB.od alebo najstarší odcvičený deň), dopredu 2 mesiace na plánovanie */
let calM=0;
// v ukážke (DB.demo) je história vymyslená cez dstate – berie sa ako 4 mesiace dozadu
const demoOd=()=>DB.demo?isoOf(new Date(TD-120*864e5)):"";
const calPrvy=()=>{const k=[demoOd(),DB.od,...Object.keys(DB.done),...Object.keys(DB.wks||{})].filter(Boolean).sort()[0];if(!k)return 0;
 const d=new Date(k+"T12:00:00");return Math.min(0,(d.getFullYear()-TD.getFullYear())*12+d.getMonth()-TD.getMonth())};
const MES=["Január","Február","Marec","Apríl","Máj","Jún","Júl","August","September","Október","November","December"];
// súčty dní v rozsahu [od, do] (len od prvého zápisu po dnešok): odcvičené, vynechané, voľno
function calSum(a,b){const o={d:0,s:0,r:0},d=new Date(a);const k0=[demoOd(),DB.od,...Object.keys(DB.done)].filter(Boolean).sort()[0]||isoOf(TD);
 for(;d<=b&&day0(d)<=day0(TD);d.setDate(d.getDate()+1)){if(isoOf(d)<k0)continue;const x=dstate(d);if(x=="d"||x=="s"||x=="r")o[x]++}return o}
function calHTML(full){const m0=calPrvy();calM=Math.max(m0,Math.min(2,calM));const z=new Date(TD.getFullYear(),TD.getMonth()+calM,1,12),y=z.getFullYear(),mo=z.getMonth(),
 n=new Date(y,mo+1,0).getDate(),off=(z.getDay()+6)%7;
 let c=["Po","Ut","St","Št","Pi","So","Ne"].map(d=>`<span class="h">${d}</span>`).join("")+"<span></span>".repeat(off);
 for(let d=1;d<=n;d++){const x=new Date(y,mo,d,12),now=x.toDateString()==TD.toDateString(),sel=x.toDateString()==selDt.toDateString();
  c+=`<button class="${now?"t":dstate(x)}${full&&sel?" sel":""}" data-a="calDen" data-i="${isoOf(x)}" aria-label="${d}. ${mo+1}.">${d}</button>`} // ťuk na deň = detail dňa (historia.js)
 return `<div class="calh"><button class="ar" data-a="calM" data-i="-1" ${calM<=m0?"disabled":""} aria-label="Predošlý mesiac">‹</button><b>${MES[mo]} ${y}</b><button class="ar" data-a="calM" data-i="1" ${calM>=2?"disabled":""} aria-label="Nasledujúci mesiac">›</button></div><div class="cal${full?" big":""}">${c}</div>`}
// celá obrazovka kalendára: mesiac + koľkokrát som cvičil, vynechal a mal voľno (mesiac aj celkovo)
const kalView=()=>{calHTML(1);const z=new Date(TD.getFullYear(),TD.getMonth()+calM,1,12),M=calSum(z,new Date(z.getFullYear(),z.getMonth()+1,0,12)),
 V=calSum(new Date((([demoOd(),DB.od,...Object.keys(DB.done)].filter(Boolean).sort()[0])||isoOf(TD))+"T12:00:00"),TD),
 t=(o,h)=>`<div class="lab">${h}</div><div class="card"><div class="ftot cals"><div><b style="color:var(--done)">${o.d}</b><span>odcvičené</span></div><div><b style="color:var(--skip)">${o.s}</b><span>vynechané</span></div><div><b>${o.r}</b><span>voľno</span></div></div></div>`;
 return{t:"Kalendár",h:`<div class="card">${calHTML(1)}<div class="row sm" style="margin-top:12px;justify-content:center;gap:12px"><span><i class="dot" style="background:var(--done)"></i>Odcvičené</span><span><i class="dot" style="background:var(--skip)"></i>Vynechané</span></div></div>
 ${t(M,MES[z.getMonth()]+" "+z.getFullYear())}${t(V,"Celkovo od začiatku")}`}};
/* ============================================================
   OBRAZOVKY
   ============================================================ */
// percentá v Strave: len 3 pevné farby (žiadny prechod) – zelená = okolo cieľa, oranžová = trochu mimo, červená = ďaleko
/* 3 farby percent (Strava, voda): pod cieľom zelená od 75 %, oranžová 40–75 %, červená menej.
   NAD cieľom niet oranžovej – prekročenie je rovno červené, hranica podľa toho, ako veľmi presah vadí (PRESAH):
   viac bielkovín či vlákniny neuškodí tak ako viac tukov, cukru alebo kalórií. */
const PRESAH={kcal:110,p:130,s:115,f:110,fi:150,su:110,sa:110,voda:150};
const pc3=(p,hor=115)=>p<40||p>hor?"#ef4444":p<75?"#f59e0b":"#22c55e";
const pc=p=>{let h=p<=50?p:p<=100?50+(p-50)*1.6:p<=105?130:p<=115?130*(115-p)/10:0;return `hsl(${Math.max(0,Math.min(130,h))} 72% 52%)`};
const gi=(l,k,v,u)=>`<div class="rw"><span>${l}</span><span class="row" style="gap:6px"><input data-k="${k}" type="number" value="${v}" style="width:88px;text-align:right" aria-label="${l}"><span class="mu sm" style="width:28px">${u}</span></span></div>`;
const day0=d=>new Date(d).setHours(0,0,0,0);
/* stav dňa: d = odcvičený, s = vynechaný, t = dnes, f = budúci, r = voľno.
   Skutočne odcvičené dni sú v DB.done; staršie dni bez záznamu sú ukážkové (každý ~5. „vynechaný“). */
function dstate(d){const k=isoOf(d),a=day0(d),b=day0(TD);if(DB.done[k])return"d";const w=wOf(d);if(w=="Voľno")return"r";
 return a>b?"f":a==b?"t":!DB.demo?(DB.od&&k<DB.od?"n":"s"):DB.skip[k]||(d.getDate()*7)%5==0?"s":"d"}
const VIEWS={
/* ===== 1) DOMOV: permanentka · vstup (môj QR kód · naskenovať QR fitka) · Gym komunita: poznámky + správy ===== */
/* warn = permanentka končí o menej ako 5 dní alebo už skončila → červená karta s výkričníkom */
home:()=>{const l=left(),warn=l<5,no=DB.me.plan=="Bez permanentky"; // no = nový používateľ, ešte nič nekúpil
 return{t:tx("home"),h:`${TD.getMonth()==0?wrKartaBtn():""/* v januári: zhrnutie minulého roka (wrapped.js) */}${DB.fit.on?`<div class="card ${warn?"warn":""}"><div class="row"><b>${warn?'<span class="exc">!</span>':""}Permanentka</b><span class="pill ${l>0&&!warn?"ok":"no"}">${no?"Žiadna":l<=0?"Expirovaná":warn?"Končí čoskoro":"Aktívna"}</span></div>
 <div class="row" style="margin-top:8px"><div><h2>${esc(DB.me.plan)}</h2><div class="sm ${warn?"bad":"mu"}">${no?"Zatiaľ nemáš permanentku – kúp si ju tu v appke.":`Platí do ${new Date(DB.me.until).toLocaleDateString("sk-SK")}${l>0?` · ešte ${l} ${l==1?"deň":l<5?"dni":"dní"}`:""}`}</div>${DB.fit.obj?`<div class="sm mu" style="margin-top:4px">Objednané: ${esc(DB.fit.obj)} – čaká na zaplatenie na recepcii</div>`:""}</div><button class="btn pillb" data-a="renew">${buy?"Skryť":"Kúpiť"}</button></div>${buy?buyHTML():""}</div>
 <div class="card"><b>Vstup</b><div class="vstd">${vKlucik()?`<button data-a="sheet" data-v="qr" data-i="" aria-label="Ukázať QR kód na vstup">${ico('<rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><path d="M14 14h3v3M21 14v3M14 21h3M21 20v1"/>')}<span>Môj QR kód</span></button>`:`<button data-a="sheet" data-v="paruj" data-i="">${ico('<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M9.5 12l2 2 3.5-4"/>')}<span>Spárovať telefón</span></button>`}<button data-a="vstupQR"><svg viewBox="0 0 24 24" width="52" height="52" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3"/><rect x="7" y="7" width="4" height="4" rx=".6"/><rect x="13" y="7" width="4" height="4" rx=".6"/><rect x="7" y="13" width="4" height="4" rx=".6"/><path d="M13 13h1.5M16.5 13H17v1.5M13 16v1h4"/><path d="M2 12h20" stroke="var(--ac)" stroke-width="2.2"/></svg><span>Naskenovať QR fitka</span></button></div></div>
 <div class="card occ" id="occ" style="${occStyle()}">${occHTML()}</div>`:fitOff()}
 <div class="sech"><h2>Gym komunita</h2>${inboxBtn()}</div>${stories()}`}}, // poznámky (moja + kamaráti), vedľa nadpisu tlačidlo na správy
/* Gym sociál (príbehy, príspevky, profily, správy) je v src/social.js */
/* ===== 2) TRÉNINGY: horizontálne dni · svalová mapa (oko = cviky dňa, src/workout.js denTr) · kalendár ===== */
train:()=>{const wg=weekSets(),w=wOf(selDt),ex=exs(w),ms=[...new Set(ex.map(MU))],st=dstate(selDt),isT=selDt.toDateString()==TD.toDateString(),dl=`${FN[selDay]} ${selDt.getDate()}.${selDt.getMonth()+1}.`,mon=new Date(selDt);mon.setDate(selDt.getDate()-((selDt.getDay()+6)%7));
 const strip=[...Array(7)].map((_,k)=>{const d=new Date(mon);d.setDate(mon.getDate()+k);const sel=d.toDateString()==selDt.toDateString(),now=d.toDateString()==TD.toDateString();return `<button class="dc ${dstate(d)} ${sel?"sel":""} ${now?"now":""}" data-a="day" data-i="${d.toISOString().slice(0,10)}" aria-label="${FN[WD[d.getDay()]]} ${d.getDate()}"><b>${d.getDate()}</b><span>${[...({EN:"SMTWTFS",CS:"NPÚSČPS"}[ST.lang]||"NPUSŠPS")][d.getDay()]}</span></button>`}).join("");
 return{t:tx("train"),r:`<button class="btn" data-a="splOpen">Split</button>`,h:`<div class="wkn"><button class="ar" data-a="wk" data-i="-1" aria-label="Predošlý týždeň">‹</button><div class="ds">${strip}</div><button class="ar" data-a="wk" data-i="1" aria-label="Nasledujúci týždeň">›</button></div>
 <div style="height:6px"></div>
 ${w=="Kardio"?kdHero(isT,dl):ex.length?`<div class="hero hz"><button class="exp hzeye" data-a="denZoom" data-i="${isoOf(selDt)}" aria-label="Cviky a série tréningu"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></button><div class="hzf" data-a="denZoom" data-i="${isoOf(selDt)}" role="button" aria-label="Cviky a série tréningu">${bodyZ(dayMap(w),dayP(w))}</div><div class="hzr"><div><h2 class="hn">${esc(w)}</h2><div class="mu sm hzt">${trvanie(w).min} min</div></div><button class="btn big" data-a="wstart" data-i="${esc(w)}">${DB.wo?"Pokračovať":"Začať"}</button></div></div>`:`<div class="hero" style="cursor:pointer" data-a="sheet" data-v="bezPlan" data-i="${isoOf(selDt)}" role="button" aria-label="Vybrať split alebo voľný tréning"><div class="hl"><div class="mu sm up">🌙 ${isT?"DNES":dl.toUpperCase()}</div><h2 class="hn">Bez plánu</h2>${DB.wo?`<button class="btn big" data-a="free">Pokračovať</button>`:""}</div><div class="hf">${fbody(hl([]))}</div></div>`}
 ${st!="d"&&(ex.length||w=="Kardio")?`<button class="btn g big chg" data-a="sheet" data-v="dplan" data-i="${isoOf(selDt)}">${ex.length||w=="Kardio"?"⇄ "+(isT?"Zmeniť dnešný plán":"Zmeniť plán dňa"):""}</button>`:""}
 <div class="card" style="margin-top:14px;cursor:pointer" data-a="go" data-v="bodyfull" data-i=""><div class="row"><b>Svaly tento týždeň</b><span class="exp" aria-label="Nahliadnuť do analytiky svalov"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg></span></div><div style="text-align:center;margin-top:6px">${body(wk(wg),"100%")}</div></div>
 <div class="lab">Kalendár</div><div class="card" style="cursor:pointer" data-a="go" data-v="kalendar" data-i="">${calHTML()}<div class="row sm" style="margin-top:12px;justify-content:center;gap:12px"><span><i class="dot" style="background:var(--done)"></i>Odcvičené</span><span><i class="dot" style="background:var(--skip)"></i>Vynechané</span></div></div>`}},
/* detail svalov: len väčšia postava (bez legendy a čísel) */
/* bodyfull = analytika svalov (src/svaly-analytika.js) */
exercise:x=>{if(isK(x)){const p=DB.prevK[x],a=kAkt(x); // kardio: čas a nastavenia, nie série s kilami
 return{t:x,h:`${kHTML(x)}${p?`<div class="lab">Naposledy</div><div class="card"><b>${kTxt({n:x,min:p[0],km:p[1],...p[3]})}</b></div>`:""}${a?`<button class="btn big" style="width:100%" data-a="go" data-v="akt" data-i="${esc(a.n)}">Zapísať aktivitu</button>`:""}`}}
 const L=DB.log[x]||[],last=L.at(-1)||[60,8];return{t:x,h:`${cvHTML(x)}<div class="lab">Zapísať sériu</div><div class="card"><b>Série</b>${L.map((s,j)=>`<div class="set"><span class="mu">${j+1}</span><span>${wt(s[0])}</span><span>${s[1]}×</span><span style="color:var(--ac)">${j&&s[0]>L[j-1][0]?"▲":""}</span></div>`).join("")||'<div class="mu sm" style="margin-top:6px">Zatiaľ žiadna séria.</div>'}<div class="row" style="gap:6px;margin-top:10px"><input type="number" step=".5" id="kg" value="${last[0]}" aria-label="kg"><input type="number" id="rp" value="${last[1]}" aria-label="opakovania"><button class="btn" data-a="setadd" data-i="${esc(x)}">Zapísať</button></div></div><div class="card"><b>Oddych</b><div style="margin:8px 0"><div class="mu sm">Dĺžka (s)</div><input id="mx" type="number" min="0" max="900" value="${DB.rest}" aria-label="Dĺžka oddychu v sekundách"></div><div id="rest">${restHTML()}</div></div>`}},
/* ===== 3) STRAVA: kruh · makrá · voda · aktivita + hodinky ===== */
food:()=>{/* percentá aj pruhy makier a vody majú 3 pevné farby podľa pc3() – farba pruhu = farba percent */kcalZapis();/* dnešné kalórie do kalendára Stravy (strava.js) */const wp=Math.round(DB.water/DB.waterGoal*100),wc=pc3(wp,PRESAH.voda);
 return{t:tx("food"),h:`<div class="card"><b>Kalórie</b><div id="ringb" style="margin-top:8px">${calorieHTML()}</div></div>
 ${zivKarta()}
 <div class="lab">Zjedené jedlá</div>${fmPlanTxt()}${MEALS.map(m=>{const L=DB.fm[m]||[];return `${(o=>`<div class="grp"><div class="rw mrow"><button class="mh ${o?"open":""}" data-a="mfold" data-i="${m}" aria-expanded="${o}"><span class="chev2" aria-hidden="true">›</span><span class="mt"><b>${m}</b><span class="mkc">${Math.round(L.reduce((a,x)=>a+fe(x).k,0))} kcal</span></span></button><button class="btn g" data-a="go" data-v="add" data-i="${m}" aria-label="Pridať jedlo: ${m}">＋</button></div>${o?L.map((x,j)=>{x=fe(x);return `<div class="rw fr"><button class="frb" data-a="go" data-v="zjed" data-i="${m}|${j}" aria-label="Detail: ${esc(x.n)}">${fimg(x)}<div style="flex:1;min-width:0"><b>${esc(x.n)}</b><div class="mu sm">${mnZapis(x)} · ${Math.round(x.k)} kcal</div></div></button><button class="ib sm2" data-a="jaOpen" data-v="${m}" data-i="${j}" aria-label="Kopírovať alebo presunúť">⋯</button><button class="ib sm2" data-a="delf" data-v="${m}" data-i="${j}" aria-label="Odstrániť">✕</button></div>`}).join(""):""}</div>`)(!!ST.mo?.[m])}`}).join("")}
 <div class="card" style="cursor:pointer" data-a="go" data-v="voda" data-i=""><div class="row"><b>Pitný režim <span class="mu">›</span></b><span class="mu sm">${DB.water} / ${DB.waterGoal} ml · <b style="color:${pc3(wp,PRESAH.voda)}">${wp} %</b></span></div><div class="row" style="margin-top:12px;gap:14px"><div class="bar" style="flex:1"><b style="width:${Math.min(100,wp)}%;background:${wc}"></b></div><button class="btn g" style="width:44px;height:44px;border-radius:50%;font-size:22px;padding:0" data-a="wa" data-i="-${DB.glass}" ${DB.water>0?"":"disabled"} aria-label="Ubrať vodu">−</button><button class="btn" style="width:44px;height:44px;border-radius:50%;font-size:22px;padding:0" data-a="wa" data-i="${DB.glass}" aria-label="Pridať vodu">＋</button></div></div>
 ${suppHTML()}
 ${stKalKarta()}
 <p class="mu sm snote" style="text-align:center">Cieľ kalórií, makrá, pitný režim aj denný limit kofeínu si upravíš v <b>Nastavenia →</b> <button class="lnk2 und" data-a="goals">Ciele a parametre</button>.</p>`}}, // pod vodou suplementy, potom kalendár (ako v Tréningoch), úplne dole poznámka o nastaveniach
/* activity (spálené kalórie, hľadanie aktivít) a akt sú v src/aktivity-ui.js */
/* Progres (prog) a okná grafov sú v src/progres.js, denné návyky v src/navyky.js */
/* ===== 5) NASTAVENIA sú v src/settings.js ===== */
};
VIEWS.kalendar=kalView;
selDay=WD[TD.getDay()];let selDt=new Date(TD);selDt.setHours(12,0,0,0);
/* ============================================================
   ROUTER
   ============================================================ */
/* posun obsahu: pri prekreslení tej istej obrazovky ostane, pri prechode na inú obrazovku, záložku
   alebo okno (V.w, napr. Splity/Rutiny) začneme hore. lastV = naposledy zobrazená obrazovka. */
let lastV="";
/* keď zmazanie starej obrazovky vyvolá blur → change → render (napr. písané pole a ťuk na tlačidlo),
   vnorené prekreslenie počká, inak by prehliadač hlásil chybu pri innerHTML */
let RNDR=0;
// obsah obrazovky aj s lištou; V.si = v lište len malá šípka a nadpis v strede (chat)
const SIPKA='<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4.5 7.5 12l7.5 7.5"/></svg>';
const strana0=(V,top,deep)=>`<div class="scr${deep&&!V.nohd?"":" nohd"}">${V.nohd?"":deep // podstránka: lišta so Späť; hlavná obrazovka: bez lišty, len nadpis (+ tlačidlo vedľa neho)
  ?`<div class="hd ${V.si?"hdc":""}"><button class="bk" data-a="back" ${V.si?`aria-label="Späť">${SIPKA}`:`>‹ ${esc(top.bt||"Späť")}`}</button>${V.tt||`<b class="tt">${esc(V.t)}</b>`}<span class="rt">${V.r||""}</span></div>`
  :`<div class="h1r"><h1>${V.t}</h1>${V.r||""}</div>`}${V.h}</div>`;
function render(anim){if(RNDR)return void setTimeout(()=>render(anim));const ni=NAV.findIndex(n=>n[0]==tab);const cur=S[tab],top=cur.at(-1),V=VIEWS[top.v](top.p),deep=cur.length>1,key=[tab,cur.length,top.v,top.p,V.w].join("|"),sc=anim||key!=lastV?0:$(".scr")?.scrollTop||0;lastV=key;curT=V.t;
 RNDR=1;try{$("#root").innerHTML=`<div class="phone${V.bar?" sbr":""}"><div class="pg ${anim||""}">${strana0(V,top,deep)}</div>${V.bar||""}<nav class="nav"><i class="navl"></i><div class="navb">${NAV.map(n=>`<button data-a="tab" data-i="${n[0]}" class="${tab==n[0]?"on":""}">${ico(n[2])}<span>${tx(n[1])}</span></button>`).join("")}</div><div class="navm" aria-hidden="true">${NAV.map(n=>`<b>${icoF(n[3])}<span>${tx(n[1])}</span></b>`).join("")}</div></nav>${sheetHTML()}</div>`;}finally{RNDR=0}
 $(".scr").scrollTop=V.end?1e6:sc;
 navSync(ni);
 V.after?.();clearInterval(wI);wI=setInterval(tick,1000)}
/* ============================================================
   LIQUID GLASS – sklenená šošovka v spodnej lište (ako App Store na iOS 26/27)
   Vybraná záložka má sivú kapsulu. Pri ťuknutí na inú záložku sa kapsula „zdvihne“ – zväčší sa nad lištu,
   zmení sa na číre sklo s dúhovým okrajom, ikony pod ňou zväčší a zafarbí (.navm) – a pružne prejde na novú
   záložku (pri rýchlom pohybe sa natiahne), tam sa zmenší späť na kapsulu. Šošovku sa dá aj chytiť a ťahať prstom.
   Pohyb počíta pružina (fyzika: zrýchlenie = tuhosť × vzdialenosť − tlmenie × rýchlosť) v requestAnimationFrame;
   stav NL prežije aj prekreslenie obrazovky, každý snímok si lištu nájde nanovo.
   ============================================================ */
const NL={x:null,v:0,lift:0,ni:0,hore:0,tah:null,raf:0,last:0,bezKlik:false};
const navGeo=()=>{const n=$(".phone>.nav");if(!n)return null;const b=n.querySelector(".navb"),w=b.clientWidth,h=b.clientHeight;return{n,b,m:n.querySelector(".navm"),L:n.querySelector(".navl"),c:w/NAV.length,h}};
function navSync(ni){const g=navGeo();if(!g)return;if(NL.x===null)NL.x=ni*g.c;
 if(ni!=NL.ni){NL.ni=ni;NL.hore=performance.now()+260}   // nová záložka → šošovka sa na chvíľu zdvihne
 navDraw();navRun()}
function navRun(){if(!NL.raf){NL.last=performance.now();NL.raf=requestAnimationFrame(navStep)}}
function navStep(t){NL.raf=0;const g=navGeo();if(!g)return;const dt=Math.min(.032,(t-NL.last)/1000);NL.last=t;
 const ciel=NL.tah?NL.tah.x:NL.ni*g.c,k=NL.tah?900:340,c=2*Math.sqrt(k)*(NL.tah?.9:.62); // tuhosť a tlmenie (pod 1 = mierny prekmit)
 if(matchMedia("(prefers-reduced-motion:reduce)").matches){NL.x=ciel;NL.v=0;NL.lift=0}
 else{NL.v+=(k*(ciel-NL.x)-c*NL.v)*dt;NL.x+=NL.v*dt;
  const lt=NL.tah||t<NL.hore?1:0;NL.lift+=(lt-NL.lift)*Math.min(1,dt*(lt?16:9))}
 navDraw();
 const pokoj=Math.abs(ciel-NL.x)<.3&&Math.abs(NL.v)<6&&NL.lift<.004&&!NL.tah&&t>=NL.hore;
 if(pokoj){NL.x=ciel;NL.v=0;NL.lift=0;navDraw()}else navRun()}
function navDraw(){const g=navGeo();if(!g||NL.x===null)return;const l=NL.lift,rv=Math.abs(NL.v),
  sx=1+.34*l+Math.min(.3,rv/2600),sy=1+.42*l-Math.min(.12,rv/7000),cx=NL.x+g.c/2,cy=g.h/2,rx=g.c/2*sx,ry=g.h/2*sy;
 g.L.style.width=g.c+"px";g.L.style.transform=`translateX(${NL.x}px) scale(${sx},${sy})`;g.L.style.setProperty("--lift",l.toFixed(3));
 // pod zdvihnutou šošovkou: pôvodné ikony sa vystrihnú (maska) a namiesto nich sú zväčšené farebné (.navm)
 // farebná (vybraná) ikona je LEN tam, kde je šošovka: v pokoji výrez v tvare sivej kapsuly, zdvihnutá = elipsa
 const on=l>.02,w=g.c*NAV.length;g.m.style.opacity=1;
 g.m.style.clipPath=on?`ellipse(${rx}px ${ry}px at ${cx}px ${cy}px)`:`inset(0 ${w-NL.x-g.c}px 0 ${NL.x}px round ${g.h/2}px)`;
 [...g.b.children].forEach((b,i)=>b.style.opacity=!on&&Math.abs(NL.x-i*g.c)<g.c/2?0:"");   // sivá ikona pod kapsulou sa skryjeg.m.style.transformOrigin=`${cx}px ${cy}px`;g.m.style.transform=`scale(${1+.16*l})`;
 const mk=on?`radial-gradient(${rx}px ${ry}px at ${cx}px ${cy}px,transparent 94%,#000 100%)`:"none";g.b.style.maskImage=g.b.style.webkitMaskImage=mk}
// ťahanie prstom po lište: šošovka ide za prstom, po pustení sa vyberie najbližšia záložka
document.addEventListener("pointerdown",e=>{const n=e.target.closest?.(".phone>.nav");if(!n||mode!="app")return;NL.stlac={x0:e.clientX,id:e.pointerId}});
document.addEventListener("pointermove",e=>{const s=NL.stlac;if(!s||s.id!=e.pointerId)return;const g=navGeo();if(!g)return;
 if(!NL.tah&&Math.abs(e.clientX-s.x0)<8)return;
 const r=g.b.getBoundingClientRect();NL.tah={x:Math.max(0,Math.min((NAV.length-1)*g.c,e.clientX-r.left-g.c/2))};navRun()});
const navPusti=e=>{const s=NL.stlac;if(!s||s.id!=e.pointerId)return;NL.stlac=null;if(!NL.tah)return;
 const g=navGeo(),i=Math.max(0,Math.min(NAV.length-1,Math.round(NL.tah.x/g.c)));NL.tah=null;NL.bezKlik=true;setTimeout(()=>NL.bezKlik=false,350);
 NL.hore=performance.now()+120;if(NAV[i][0]!=tab)ACT.tab(NAV[i][0]);else navRun()};
document.addEventListener("pointerup",navPusti);document.addEventListener("pointercancel",navPusti);
document.addEventListener("click",e=>{if(NL.bezKlik&&e.target.closest?.(".phone>.nav")){e.stopPropagation();e.preventDefault();NL.bezKlik=false}},true); // po ťahaní nie je ťuknutie
const mobile=()=>render();
function toast(m,beep){const p=$(".phone");if(!p)return;$(".toast")?.remove();const t=el(`<div class="toast" role="status">${esc(m)}</div>`);p.appendChild(t);setTimeout(()=>t.remove(),3500);
 if(beep)koniecOddychu()} // hlas (src/hlas.js)
/* ---------- hľadanie s preklepmi (kamaráti, cviky, potraviny, produkty) ----------
   „matiiinex“ nájde „martinex“, „bencpres“ nájde „Bench Press“, „jogrt“ nájde „Jogurt“.
   Každé hľadané slovo musí sedieť na niektoré slovo textu: presne / ako časť, alebo s pár preklepmi
   (Damerau-Levenshtein – chýbajúce, navyše, iné alebo prehodené písmeno; zdvojené písmená sa berú ako jedno).
   Povolený počet preklepov rastie s dĺžkou slova, krátke slová (do 3 písmen) musia sedieť presne. */
const hNrm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
const hZdv=s=>s.replace(/(.)\1+/g,"$1");                    // „matiiinex“ → „matinex“
const hTol=n=>n<4?0:n<6?1:n<10?2:3;                         // koľko preklepov je povolených
function hLev(a,b,max){if(Math.abs(a.length-b.length)>max)return max+1;
 let p2=[],p=[...Array(b.length+1).keys()];
 for(let i=1;i<=a.length;i++){const r=[i];let mn=i;
  for(let j=1;j<=b.length;j++){const c=a[i-1]==b[j-1]?0:1;r[j]=Math.min(p[j]+1,r[j-1]+1,p[j-1]+c);
   if(i>1&&j>1&&a[i-1]==b[j-2]&&a[i-2]==b[j-1])r[j]=Math.min(r[j],p2[j-2]+1); // prehodené písmená „ab“ ↔ „ba“
   mn=Math.min(mn,r[j])}
  if(mn>max)return max+1;p2=p;p=r}
 return p[b.length]}
/* KONTEXT: slovo nemusí sedieť ani s preklepmi a predsa ide o to isté –
   • iný tvar slova (pády, množné číslo): porovná sa koreň bez koncovky (hKmen: „kuracieho“ ~ „kuracie“, „vajcia“ ~ „vajce“),
   • iné slovo pre tú istú vec (HSYN, po slovensky, česky, anglicky aj hovorovo): „drep“ ~ „squat“, „kura“ ~ „chicken“,
   • poradie slov je jedno („prsia kuracie“ = „kuracie prsia“) – každé slovo sa hľadá samostatne.
   Zhoda cez koreň alebo synonymum má o niečo horšie skóre než priama zhoda (výsledky idú za ňou). */
const hKmen=w=>w.length<5?w:w.replace(/(ovia|ami|ach|ami|ovi|ieho|iemu|eho|emu|ych|ymi|ich|imi|om|ou|ov|ia|ie|iu|ej|y|a|e|i|o|u)$/,"");
const HSYN=[["drep","squat","drepy"],["bench","tlak na lavici","benchpress"],["mrtvy tah","deadlift","mrtvak"],["zhyb","pull up","pullup","chin up"],
 ["klik","push up","pushup"],["biceps","bicak","bicepsovy zdvih","curl"],["triceps","tricak","pushdown"],["ramena","shoulder","ramenny","delty"],
 ["hrudnik","chest","prsia"],["chrbat","back","lat"],["nohy","legs","leg"],["brucho","abs","core"],["vypad","lunge","vypady"],["beh","run","running","behanie","jogging"],
 ["bicykel","cycling","bike","rotoped"],["kura","kurca","kuracie","chicken","kurci"],["hovadzie","beef"],["bravcove","pork"],["ryba","fish","losos","tuniak"],
 ["vajce","vajcia","vajicko","egg","vejce"],["mlieko","milk","mleko"],["jogurt","yogurt","jogurty"],["tvaroh","quark","cottage"],["syr","cheese","syry"],
 ["chlieb","chleba","bread","pecivo"],["ryza","rice","ryzu"],["zemiaky","zemiak","brambory","potato","krumple"],["cestoviny","pasta","testoviny","spagety"],
 ["ovsene vlocky","ovsene","oats","ovsenka","ovsena kasa"],["banan","banana"],["jablko","apple","jablka"],["protein","proteinovy","whey","srvatkovy","bielkoviny"],
 ["kreatin","creatine"],["kofein","caffeine","kava","coffee"],["horcik","magnesium","magnezium"],["vitamin d","d3","vitamin d3"],["omega 3","rybi olej","fish oil"],
 ["spanok","sleep","melatonin","zaspavanie"],["klby","kolagen","joints","kolena"],["predtreningovka","pre workout","preworkout","booster"],
 ["korenie","korenia","spice","koreni"],["maso","meat","steak","kurca","bravcove","hovadzie","gyros","kebab","grilovacie","kridelka"],["skorica","cinnamon","skorice"],["cesnak","garlic","cesnek"],["cibula","onion","cibule"],["sol","salt"],["cukor","sugar","cukr"]]
 .map(g=>g.map(hNrm));
const hSyn=w=>{const k=hKmen(w);return HSYN.filter(g=>g.some(x=>x==w||hKmen(x)==k)).flat().filter(x=>x!=w)};
// skóre zhody: 0 = presne, vyššie = viac preklepov, -1 = nesedí (podľa skóre sa výsledky zoradia)
function hSkore(q,t){const W=hNrm(q).trim().split(/\s+/).filter(Boolean);if(!W.length)return 0;
 const T=hNrm(t),ws=T.split(/[^a-z0-9]+/).filter(Boolean).map(hZdv),spolu=hZdv(T.replace(/[^a-z0-9]/g,""));let s=0;
 for(const w of W){if(T.includes(w))continue;
  const k=hKmen(w);if(k.length>=3&&ws.some(x=>hKmen(x)==k||x.startsWith(k))){s+=.6;continue}    // iný tvar toho istého slova
  if(hSyn(w).some(x=>x.length<4?ws.includes(x):T.includes(x)||ws.some(y=>hKmen(y)==hKmen(x)))){s+=.8;continue} // synonymum (krátke len ako celé slovo)
  const w2=hZdv(w),d=hTol(w2.length);if(!d)return -1;
  let b=hLev(w2,spolu.slice(0,w2.length),d)+.5;               // začiatok textu bez medzier („benchpres“)
  for(const x of ws)b=Math.min(b,hLev(w2,x,d),x.length>w2.length?hLev(w2,x.slice(0,w2.length),d)+.5:9); // celé slovo alebo jeho začiatok
  if(b>d+.5)return -1;s+=b}
 return s}
// vyfiltruje a zoradí zoznam podľa zhody (pri rovnakom skóre ostane pôvodné poradie)
const hFilter=(L,q,txt)=>{if(!q.trim())return L;return L.map((x,i)=>[x,hSkore(q,txt(x)),i]).filter(a=>a[1]>=0).sort((a,b)=>a[1]-b[1]||a[2]-b[2]).map(a=>a[0])};
const setT=(id,v,h)=>{const e=document.getElementById(id);if(e)h?e.innerHTML=v:e.textContent=v};
const startRest=()=>{R.on=true;R.t=0};
/* sekundový tik: odpočet oddychu na obrazovke cviku, živé kalórie (hodinky: zdravie.js) */
function tick(){
 if(R.on&&++R.t>=DB.rest){R.on=false;toast("Oddych skončil – ďalšia séria 💪",true)}
 setT("rest",restHTML(),1);setT("ringb",calorieHTML(),1);setT("burnT","+"+burn()+" kcal");setT("burnT2","+"+burn()+" kcal");
}
/* ---------- akcie ---------- */
const num=id=>parseFloat(document.getElementById(id)?.value)||0,val=id=>(document.getElementById(id)?.value||"").trim(),popN=n=>{S[tab].length-=n;render("pop")};
const ACT={
 // záložka sa vždy otvorí od začiatku (hlavná obrazovka, hore) – rozbehnutý tréning (obrazovka "wo") ostane otvorený
 tab:s=>{const st=S[s],w=st.findIndex(e=>e.v=="wo");st.length=w>0&&DB.wo?w+1:1;tab=s;render()},go:(s,t)=>{S[tab].push({v:t.dataset.v,p:s,bt:curT});render("push")},back:()=>popN(1),
 day:s=>{selDt=new Date(s+"T12:00:00");selDay=WD[selDt.getDay()];render()},calM:s=>{calM+=+s;render()},calDay:s=>{ACT.day(s);S.train=[{v:"train"}];render()},wk:s=>{selDt.setDate(selDt.getDate()+7*s);selDay=WD[selDt.getDay()];render()},
 
 sx:s=>{sx=s;render()},
   setadd:s=>{const kg=medza("kg",num("kg")),rp=medza("r",num("rp"));if(kg>0&&rp>0){(DB.log[s]??=[]).push([kg,rp]);logSets(s,1);zapSila(s,kg);startRest();render()}},skip:()=>{R.on=false;render()},
 delf:(s,t)=>{DB.fm[t.dataset.v].splice(s,1);render()},
 suppadd:()=>{const n=val("sn");if(n){DB.supps.push({n,d:val("sd")||"1 dávka",t:val("sh")||"Denne",left:30,cap:30,done:false});render()}},suppdel:s=>{DB.supps.splice(s,1);render()},wa:s=>{DB.water=Math.max(0,DB.water+s);render()},
 tg:s=>{const k=s.split(":")[1];ST.n[k]=!ST.n[k];render()},
 set:s=>{const[k,v]=s.split(":");ST[k]=v;if(k=="theme")document.documentElement.dataset.theme=v=="Svetlý"?"light":"dark";render()},
 // nfc a vstupQR (vstup do fitka) sú v src/vstup.js
 renew:()=>{buy=!buy;render()}, // vstup: ostatní uvidia zelenú bodku „vo fitku“
 plan:s=>{const p=PRICES[s],b=new Date(Math.max(new Date(DB.me.until),TD));b.setDate(b.getDate()+p[2]);const u=isoOf(b);Object.assign(DB.me,{until:u,plan:p[0]});Object.assign(DB.members[0],{1:p[0],2:u,3:true});DB.tx.unshift([DB.members[0][0],p[0],p[1],ISO]);buy=false;render();toast("Zakúpené: "+p[0]+" – zapísané aj v portáli fitka")},
 take:s=>{DB.supps[s].done=!DB.supps[s].done;render()},
 mfold:m=>{(ST.mo??={})[m]=!ST.mo[m];render()}, // šípka pri jedle dňa: skryť / ukázať zjedené
 wtadd:()=>{const v=f1(num("nw")/(ST.unit=="kg"?1:2.2046));if(!(v>30&&v<300))return toast("Zadaj váhu v kg (napr. 78.5)"); // váha (pôvodne „wadd“ – kolidovalo s pridaním série v tréningu)
  dnesVaha()[1]=v;render();toast("Váha zapísaná: "+wt(v))},
 info:s=>{if(s=="out")toast("Odhlásenie – v ostrej verzii ukončí reláciu");else toast(s=="Podpora"?"Podpora: support@nexus.example":"Zásady sa otvoria v prehliadači")}};
const root=$("#root");
root.addEventListener("click",e=>{if(mode!="app")return;const t=e.target.closest("[data-a]");if(!t||!ACT[t.dataset.a])return;const i=t.dataset.i;ACT[t.dataset.a](/^-?\d+$/.test(i||"")?+i:i,t)});
root.addEventListener("input",e=>{if(mode!="app")return});
root.addEventListener("change",e=>{if(mode!="app")return;const t=e.target;if(t.dataset.k){const v=Math.max(0,parseFloat(t.value)||0),[a,b]=t.dataset.k.split(".");if(a=="water"){if(b=="goal")DB.waterGoal=v||2500;else DB.glass=v||250}else DB[a][b]=v;if(t.dataset.k=="g2.caf")render()}if(t.id=="mx"){DB.rest=Math.max(0,Math.min(900,Math.round(+t.value)||0));save()}});
try{document.documentElement.dataset.theme="dark"}catch(e){}
