/* ============================================================
   6) MOBILNÁ APPKA (Android / iOS cez Capacitor)
   - NATIVE = beží v natívnom obale (alebo v prehliadači s ?app na test)
   - ukladanie dát v telefóne (localStorage), nový deň vynuluje denné údaje
   - hardvérové tlačidlo Späť (Android), haptika, farba status baru
   Pluginy berieme z window.Capacitor.Plugins – netreba bundler.
   ============================================================ */
const CAP=window.Capacitor,PL=(CAP&&CAP.Plugins)||{};
// webová appka spustená z ikony na ploche (iPhone: navigator.standalone, Android: display-mode) – správa sa ako natívna
const PLOCHA=!!navigator.standalone||matchMedia("(display-mode: standalone)").matches;
const NATIVE=!!(CAP&&CAP.isNativePlatform&&CAP.isNativePlatform())||PLOCHA||/[?&]app\b/.test(location.search);
if(PLOCHA)document.documentElement.classList.add("plocha"); // CSS: appka z plochy vyplní okno sama (top:0; bottom:0)
if(NATIVE){document.documentElement.classList.add("native");
 // vypne zoom pri ťuknutí do políčka (iOS) – appka sa má správať ako natívna
 $('meta[name=viewport]').content="width=device-width, initial-scale=1, maximum-scale=1, viewport-fit=cover, interactive-widget=resizes-content"}

/* ---------- celá obrazovka: veľkosť sa nastaví podľa displeja telefónu ----------
   Appka vyplní celý displej v natívnej appke vždy a v prehliadači, keď je obrazovka
   úzka ako telefón (≤ 600 px). Výšku berieme z visualViewport – je to skutočne viditeľná
   časť (bez lišty prehliadača a klávesnice), presnejšie než CSS 100vh. */
const PHONE=matchMedia("(max-width:600px)");
// skutočná natívna appka (nie test ?app v prehliadači) – na počítači s ?app ostane rám iPhonu
const REAL=!!(CAP&&CAP.isNativePlatform&&CAP.isNativePlatform())||PLOCHA; // aj appka z plochy ide na celú obrazovku
// dotyková obrazovka (telefón, tablet); na počítači s myšou ostane aj v úzkom okne rám iPhonu celý viditeľný
const TOUCH=matchMedia("(pointer:coarse)");
let maxH=0,lastW=0,wasKb=false,kbW=false,plnaH=0;
/* Tréning: klávesnica obrazovku len prekryje, nič sa neposunie ani neskryje (html.kbw). Telefón ostane vysoký ako predtým
   (plnaH, zmerané pri ťuknutí do poľa) a zoznam sérií dostane dole miesto (--kbo), aby sa dal doscrollovať nad klávesnicu. */
document.addEventListener("focusin",e=>{if(!wasKb&&e.target.closest?.(".wo .wsets"))plnaH=$(".phone")?.offsetHeight||0});
// píše sa do série; kým sa klávesnica zatvára (pole už nie je aktívne), ostáva to tak, aby obrazovka neskočila
const vTren=()=>{const a=document.activeElement;return !!$(".wo .wsets")&&plnaH>0&&(a?.matches?.("input,textarea,select")?!!a.closest(".wo .wsets"):kbW)};
// skutočný horný okraj (status bar) v px – env() sa dá prečítať len cez CSS
function satPx(){const d=document.createElement("div");d.style.cssText="position:fixed;top:0;visibility:hidden;padding-top:env(safe-area-inset-top,0px)";
 document.body.appendChild(d);const v=parseFloat(getComputedStyle(d).paddingTop)||0;d.remove();return v}
function fit(){
 const h=document.documentElement,vv=window.visualViewport,H=Math.round(vv?vv.height:innerHeight);
 h.classList.toggle("full",REAL||PHONE.matches&&TOUCH.matches);
 h.classList.toggle("m-app",mode=="app"); // appka sa neposúva celá (posúva sa obsah obrazovky)
 if(innerWidth!=lastW){lastW=innerWidth;maxH=0} // otočenie / iný displej → nová referenčná výška
 maxH=Math.max(maxH,H);
 const kb=H<maxH*.75; // výška klesla o štvrtinu → otvorila sa klávesnica
 kbW=kb&&h.classList.contains("full")&&vTren();h.classList.toggle("kbw",kbW);h.classList.toggle("kb",kb&&!kbW);
 // Appka z plochy iPhonu: niektoré verzie iOS (chyba WebKit 301994) dajú stránke o ~62 px menšiu výšku než displej
 // a spodný pás dokreslí systém – doň sa nedá nič nakresliť. Appka preto ostane vysoká ako stránka (inak by pás
 // zakryl spodnú lištu); trieda gapb: lišta bez odsadenia pre čiaru iPhonu (tá je v páse) a pozadie vo farbe lišty.
 if(PLOCHA&&!kb){const S=innerWidth>innerHeight?Math.min(screen.width,screen.height):Math.max(screen.width,screen.height);
  h.classList.toggle("gapb",S-innerHeight>20&&satPx()>0)}
 h.style.setProperty("--app-h",(kbW?plnaH:H)+"px");
 // rám iPhonu 17 Pro (402×874) na počítači: zmenšenie, aby sa celý zmestil do okna (16 px okraj)
 h.classList.toggle("ram",NATIVE&&!h.classList.contains("full")&&mode=="app"); // ?app na počítači: vzhľad iPhonu 17 Pro (CSS)
 h.style.setProperty("--ph-s",Math.min(1,(innerHeight-32)/1074,(innerWidth-32)/530).toFixed(3)); // celé okno simulátora (530×1074) aj s telefónom
 if(h.classList.contains("ram"))simOkno();
 // to isté na webe s prepínačom hore (rám pod ním, preto 80 px z výšky)
 h.style.setProperty("--ph-z",Math.min(1,(innerHeight-80)/874,(innerWidth-32)/402).toFixed(3));
 h.style.setProperty("--app-y",(vv?Math.max(0,vv.offsetTop):0)+"px"); // iOS pri klávesnici posúva stránku
 if(kbW){const dno=(vv?vv.offsetTop:0)+H;   // o koľko klávesnica zakrýva zoznam sérií
  h.style.setProperty("--kbo",Math.max(0,...[...document.querySelectorAll(".wo .wsets")].map(w=>Math.round(w.getBoundingClientRect().bottom-dno)))+"px")}
 if(kb&&!wasKb)setTimeout(kbUkaz,50);
 wasKb=kb}
/* po otvorení klávesnice ukáž políčko, do ktorého sa píše. V tréningu sa nič nehýbe; len keď je políčko
   celkom pod klávesnicou, zoznam sérií (.wsets) sa posunie o toľko, aby bolo vidno, čo sa píše. Inde políčko do stredu. */
function kbUkaz(){const a=document.activeElement,w=a?.closest?.(".wsets");if(!a?.scrollIntoView)return;
 if(!w)return a.scrollIntoView({block:"center"});
 const r=a.getBoundingClientRect(),q=w.getBoundingClientRect(),m=q.height/w.offsetHeight||1,vv=window.visualViewport,dno=Math.min(q.bottom,vv?vv.offsetTop+vv.height:innerHeight);
 for(let p=w.parentElement;p;p=p.parentElement)if(p.scrollTop)p.scrollTop=0; // prehliadač pri písaní sám posúva aj okolie
 if(r.top<q.top)w.scrollTop-=(q.top-r.top)/m+8;else if(r.bottom>dno)w.scrollTop+=(r.bottom-dno)/m+8;
 const s=document.querySelector(".scr");if(s&&document.querySelector(".wo"))s.scrollTop=0} // obrazovka tréningu ostane hore
// Okno ako iOS Simulátor v Xcode (len ?app na počítači): lišta s názvom zariadenia hore, ovládacie tlačidlá dole.
// Je to len vzhľad – telefón (appka) je v strede okna, okno sa zmenšuje spolu s ním (--ph-s).
function simOkno(){
 if(document.getElementById("sim"))return;
 const ic=d=>`<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
 const s=document.createElement("div");s.id="sim";
 s.innerHTML=`<div class="sb"><span class="ic">${ic('<rect x="3" y="5" width="18" height="14" rx="3"/><path d="M9 5v14"/>')}</span>
  <span><b>iPhone 17 Pro</b><small>iOS 26.5</small></span>
  <span class="r">${ic('<path d="m6 7 5 5-5 5M13 7l5 5-5 5"/>')}${ic('<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>')}${ic('<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/>')}${ic('<path d="M12 10v10" stroke-width="2.2"/><circle cx="12" cy="5" r="1.4" fill="currentColor" stroke="none"/>')}</span></div>
  <div class="tb">${ic('<path d="M5 5h2v2H5zM11 5h2v2h-2zM17 5h2v2h-2zM5 11h2v2H5zM11 11h2v2h-2zM17 11h2v2h-2zM5 17h2v2H5zM11 17h2v2h-2zM17 17h2v2h-2z"/>')}${ic('<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3"/><rect x="8" y="8" width="8" height="8" rx="2"/>')}${ic('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5" fill="currentColor"/>')}${ic('<rect x="7" y="9" width="10" height="12" rx="2"/><path d="M9 4h7a3 3 0 0 1 3 3v1M17 4l-1.5-1.5M17 4l-1.5 1.5"/>')}</div>`;
 document.body.prepend(s)}
addEventListener("resize",fit);addEventListener("orientationchange",fit);
window.visualViewport?.addEventListener("resize",fit);window.visualViewport?.addEventListener("scroll",fit);
PHONE.addEventListener?.("change",fit);TOUCH.addEventListener?.("change",fit);
fit();
/* ---------- status bar v ráme iPhonu (?app na počítači) ----------
   čas ako na telefóne (09:14), signál 3 zo 4 čiarok, 5G a batéria s percentami vyrezanými z výplne (iOS).
   Batériu berieme z počítača, ak ju prehliadač prezradí (getBattery), inak 100 %. */
let BAT=100;
function sbar(){const h=document.documentElement;
 h.style.setProperty("--cas",`"${new Date().toLocaleTimeString("sk-SK",{hour:"2-digit",minute:"2-digit"})}"`);
 const L=Math.max(0,Math.min(100,Math.round(BAT))),w=Math.max(2.5,23*L/100);
 const svg=`<svg xmlns='http://www.w3.org/2000/svg' width='74' height='14'><defs><mask id='m'><rect width='74' height='14' fill='white'/>`+
  `<text x='49.5' y='10.6' font-family='-apple-system,Segoe UI,Arial,sans-serif' font-size='9.5' font-weight='700' text-anchor='middle' fill='black'>${L}</text></mask></defs>`+
  `<rect x='0' y='8.5' width='3.2' height='4.5' rx='1'/><rect x='4.6' y='6.3' width='3.2' height='6.7' rx='1'/><rect x='9.2' y='4' width='3.2' height='9' rx='1'/><rect x='13.8' y='1.5' width='3.2' height='11.5' rx='1' opacity='.35'/>`+
  `<text x='20.5' y='12.4' font-family='-apple-system,Segoe UI,Arial,sans-serif' font-size='12.5' font-weight='700'>5G</text>`+
  `<g mask='url(#m)'><rect x='37' y='.5' width='25' height='13' rx='4.2' opacity='.4'/><rect x='38' y='1.5' width='${w}' height='11' rx='3.4'/></g><rect x='63' y='4.8' width='1.6' height='4.4' rx='.8' opacity='.4'/></svg>`;
 h.style.setProperty("--sbi",`url("data:image/svg+xml,${encodeURIComponent(svg)}")`)}
sbar();setInterval(sbar,15000);
navigator.getBattery?.().then(b=>{const f=()=>{BAT=b.level*100;sbar()};f();b.addEventListener("levelchange",f)}).catch(()=>{});
// iPhone pri spúšťaní z plochy a pri návrate z pozadia niekedy zmení výšku bez udalosti resize → prepočítame znova
addEventListener("pageshow",fit);addEventListener("focus",fit);
document.addEventListener("visibilitychange",()=>{if(!document.hidden){fit();setTimeout(fit,300)}});
setTimeout(fit,300);setTimeout(fit,1000);
// Appka z plochy iPhonu: po zatvorení klávesnice iOS niekedy nechá zmenšenú výšku (tmavý pás dole, kým sa appka nezavrie).
// Krátke skrytie a zobrazenie appky prinúti iOS výšku prepočítať (posun obsahu ostane).
if(PLOCHA)document.addEventListener("focusout",()=>setTimeout(()=>{
 if(document.activeElement?.matches?.("input,textarea,select")||maxH-innerHeight<=4)return; // klávesnica stále hore / nič sa nezmenšilo
 const p=$(".phone"),s=$(".scr"),y=s?.scrollTop;if(!p)return;
 p.style.display="none";void p.offsetHeight;p.style.display="";if(s)s.scrollTop=y;fit()},140));

/* iPhone appka (Capacitor): plugin @capacitor/keyboard skryje lištu s fajkou nad klávesnicou. Číselná klávesnica
   nemá Enter, preto ju zavrie ťuknutie mimo poľa a tlačidiel. Na webe lištu kreslí Safari a skryť sa nedá. */
function tukMimo(e){const a=document.activeElement;
 if(a?.matches?.("input,textarea")&&!e.target.closest?.("input,textarea,select,label,button,a,[data-a]"))a.blur()}
if(CAP?.getPlatform?.()=="ios")document.addEventListener("click",tukMimo);

// webová appka: service worker (sw.js) – po zmene na GitHube sa hneď načíta nová verzia, bez internetu posledná uložená
if(!(CAP&&CAP.isNativePlatform&&CAP.isNativePlatform())&&"serviceWorker" in navigator&&location.protocol=="https:")
 navigator.serviceWorker.register("sw.js").catch(()=>{});

/* ---------- ukladanie dát ---------- */
const KEY=window.NEXUS_KLUC||"nexus.v2"; // ukážka (ukazka.html) má vlastné úložisko – nezmieša sa so skutočnými dátami
const plain=o=>o&&typeof o=="object"&&!Array.isArray(o);
// Objekty dopĺňame cez Object.assign (nie nahrádzame), lebo na ne vedú odkazy –
// napr. PLANS[0][1] je ten istý objekt ako DB.split.
const merge=(t,s)=>{for(const k in s)plain(t[k])&&plain(s[k])?Object.assign(t[k],s[k]):t[k]=s[k]};
/* Ukladanie je najviac raz za 0,35 s (predtým pri každom ťuknutí celá databáza aj s fotkami – appka na telefóne sekala).
   Pri odchode z appky (prepnutie, zatvorenie, obnovenie stránky) sa posledná zmena zapíše hneď. Fotky zo sociálu sa do
   localStorage nedávajú (má len ~5 MB): keď sa zaplnil, neuložilo sa ani prihlásenie a appka chcela prihlásiť znova. */
let saveT=0,saveStop=false; // saveStop = appka sa ide načítať znova s inými údajmi, staré už nezapisovať
function save(){if(!saveT&&!saveStop)saveT=setTimeout(uloz,350)}
const bezFotky=x=>/^data:/.test(x?.img||"")?{...x,img:""}:x;
function uloz(){clearTimeout(saveT);saveT=0;if(saveStop)return;
 const d={day:ISO,DB:{...DB,soc:{...SO,users:SO.users.map(bezFotky),feed:SO.feed.map(bezFotky)}},ST,planIx,plans:PLANS.map(p=>p[1])};
 try{localStorage.setItem(KEY,JSON.stringify(d))}
 catch(e){ // plná pamäť → sociál sa dá kedykoľvek stiahnuť zo servera, tréningy a jedlo majú prednosť
  try{d.DB.soc={me:null,users:[],feed:[],dm:{}};localStorage.setItem(KEY,JSON.stringify(d))}catch(e2){if(!uloz.ch){uloz.ch=1;toast("Pamäť prehliadača je plná – údaje sa nedajú uložiť do telefónu")}}}}
const ulozHned=()=>{if(saveT)uloz()};
addEventListener("pagehide",ulozHned);document.addEventListener("visibilitychange",()=>{if(document.hidden)ulozHned()});
navigator.storage?.persist?.().catch(()=>{}); // prosba, aby prehliadač údaje appky sám nemazal
function load(){let d;try{d=JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){}
 if(!d)return;delete d.DB.users;delete d.DB.feed;delete d.DB.dm; // starý ukážkový sociál (vymyslení ľudia) sa už nenačíta
 // ST.w2: simulované hodinky (Apple Watch) sú po novom predvolene vypnuté – staršie uložené nastavenie jednorazovo vypneme
 // vlastné údaje (nie ukážka): história sa nedopĺňa z ukážkových dát Mareka – zmazané záznamy ostanú zmazané
 if(d.DB.demo===false)for(const k of ["log","sess","prev","done","skip","plan","wks"])for(const x in DB[k])delete DB[k][x];
 merge(DB,d.DB);merge(ST,d.ST);if(!ST.w2){ST.watch=false;ST.w2=1}planIx=d.planIx||0;(d.plans||[]).forEach((p,i)=>PLANS[i]&&Object.assign(PLANS[i][1],p));
 if(!DB.wt?.length)DB.wt=[[TD.getDate()+"."+(TD.getMonth()+1)+".",+DB.me.w||75,0]];DB.rut??={on:false,start:ISO,days:[]}; // poistka: bez nich by Progres a Tréningy spadli
 // splity: merge len dopĺňa kľúče – zmazané/premenované splity treba odstrániť aj z predvolených
 if(d.DB.ex)for(const k in DB.ex)if(!(k in d.DB.ex))delete DB.ex[k];
 // staršie uložené dáta: partia „Hrudník“ sa rozdelila na hornú (šikmé tlaky) a dolnú časť
 DB.mus=DB.mus.flatMap(m=>m[0]=="Hrudník"?[["Horný hrudník",m[1]],["Dolný hrudník",m[1]]]:[m]);
 DB.lib.forEach(l=>{if(l[1]=="Hrudník")l[1]=/šikm|incline/i.test(l[0])?"Horný hrudník":"Dolný hrudník"});
 if(d.day!=ISO)denNuluj(d.day); // nový deň (den.js) – včerajšie jedlá idú do histórie
 denPlanJedla();
 document.documentElement.dataset.theme=ST.theme=="Svetlý"?"light":"dark"}
load();cvStare();DB.tren??=[];DB.supps.forEach(x=>{x.n=SUP_STARE[x.n]||x.n}); // suplementy: staré názvy → bežné (Vitamín D3 → Vitamín D)
rokyVsetko();
// po každom prekreslení obrazovky uložíme stav (render je globálna funkcia z mobile.js)
const render0=render;render=a=>{render0(a);save()};
ACT.reset=()=>{if(confirm("Vymazať všetky uložené zmeny a obnoviť ukážkové dáta?")){saveStop=true;localStorage.removeItem(KEY);location.reload()}};

/* ---------- natívne funkcie (len v appke) ---------- */
function bars0(){const dark=document.documentElement.dataset.theme!="light";
 PL.StatusBar?.setStyle({style:dark?"DARK":"LIGHT"}).catch(()=>{})} // DARK = svetlý text na tmavom pozadí
if(NATIVE&&CAP){
 bars0();PL.SplashScreen?.hide().catch(()=>{});
 // jemná haptika pri každom ťuknutí na tlačidlo appky
 root.addEventListener("click",e=>{if(mode=="app"&&e.target.closest("[data-a]"))PL.Haptics?.impact({style:"LIGHT"}).catch(()=>{})},true);
 // toast s pípnutím (koniec oddychu) → silnejšia vibrácia, funguje aj na iPhone
 const toast0=toast;toast=(m,beep)=>{toast0(m,beep);if(beep)PL.Haptics?.notification({type:"SUCCESS"}).catch(()=>{})};
 const set0=ACT.set;ACT.set=s=>{set0(s);bars0()};
 // Android tlačidlo Späť: najprv panel zdola, potom vnorená obrazovka, potom Domov, potom zavrieť appku
 PL.App?.addListener("backButton",()=>{if(KAM)kamClose();else if(SH){SH=null;render()}else if(S[tab].length>1)ACT.back();else if(tab!="home"){tab="home";render()}else PL.App.exitApp()});
 PL.App?.addListener("pause",ulozHned);
}

/* len na výšku: kde to prehliadač dovolí (Android – appka z plochy / celá obrazovka), zamkneme otočenie;
   inak zostane výzva „Otoč telefón na výšku“ zo styles.css. Natívna appka je zamknutá v manifeste. */
try{screen.orientation?.lock?.("portrait").catch(()=>{})}catch(e){}
