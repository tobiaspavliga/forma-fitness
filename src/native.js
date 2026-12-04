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
let maxH=0,lastW=0,wasKb=false;
// skutočný horný okraj (status bar) v px – env() sa dá prečítať len cez CSS
function satPx(){const d=document.createElement("div");d.style.cssText="position:fixed;top:0;visibility:hidden;padding-top:env(safe-area-inset-top,0px)";
 document.body.appendChild(d);const v=parseFloat(getComputedStyle(d).paddingTop)||0;d.remove();return v}
function fit(){
 const h=document.documentElement,vv=window.visualViewport,H=Math.round(vv?vv.height:innerHeight);
 h.classList.toggle("full",REAL||PHONE.matches&&TOUCH.matches);
 h.classList.toggle("m-app",mode=="app"); // dashboard sa normálne posúva, appka nie
 if(innerWidth!=lastW){lastW=innerWidth;maxH=0} // otočenie / iný displej → nová referenčná výška
 maxH=Math.max(maxH,H);
 const kb=H<maxH*.75; // výška klesla o štvrtinu → otvorila sa klávesnica
 h.classList.toggle("kb",kb);
 // Appka z plochy iPhonu: niektoré verzie iOS (chyba WebKit 301994) dajú stránke o ~62 px menšiu výšku než displej
 // a spodný pás dokreslí systém – doň sa nedá nič nakresliť. Appka preto ostane vysoká ako stránka (inak by pás
 // zakryl spodnú lištu); trieda gapb: lišta bez odsadenia pre čiaru iPhonu (tá je v páse) a pozadie vo farbe lišty.
 if(PLOCHA&&!kb){const S=innerWidth>innerHeight?Math.min(screen.width,screen.height):Math.max(screen.width,screen.height);
  h.classList.toggle("gapb",S-innerHeight>20&&satPx()>0)}
 h.style.setProperty("--app-h",H+"px");
 // rám iPhonu 17 Pro (402×874) na počítači: zmenšenie, aby sa celý zmestil do okna (16 px okraj)
 h.classList.toggle("ram",NATIVE&&!h.classList.contains("full")&&mode=="app"); // ?app na počítači: vzhľad iPhonu 17 Pro (CSS)
 h.style.setProperty("--ph-s",Math.min(1,(innerHeight-64)/874,(innerWidth-72)/402).toFixed(3)); // + rám a tlačidlá okolo
 // to isté na webe s prepínačom hore (rám pod ním, preto 80 px z výšky)
 h.style.setProperty("--ph-z",Math.min(1,(innerHeight-80)/874,(innerWidth-32)/402).toFixed(3));
 h.style.setProperty("--app-y",(vv?Math.max(0,vv.offsetTop):0)+"px"); // iOS pri klávesnici posúva stránku
 if(kb&&!wasKb)setTimeout(()=>document.activeElement?.scrollIntoView?.({block:"center"}),50);
 wasKb=kb}
addEventListener("resize",fit);addEventListener("orientationchange",fit);
window.visualViewport?.addEventListener("resize",fit);window.visualViewport?.addEventListener("scroll",fit);
PHONE.addEventListener?.("change",fit);TOUCH.addEventListener?.("change",fit);
fit();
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

// webová appka: service worker (sw.js) – po zmene na GitHube sa hneď načíta nová verzia, bez internetu posledná uložená
if(!(CAP&&CAP.isNativePlatform&&CAP.isNativePlatform())&&"serviceWorker" in navigator&&location.protocol=="https:")
 navigator.serviceWorker.register("sw.js").catch(()=>{});

/* ---------- ukladanie dát ---------- */
const KEY="forma.v2";
const plain=o=>o&&typeof o=="object"&&!Array.isArray(o);
// Objekty dopĺňame cez Object.assign (nie nahrádzame), lebo na ne vedú odkazy –
// napr. PLANS[0][1] je ten istý objekt ako DB.split.
const merge=(t,s)=>{for(const k in s)plain(t[k])&&plain(s[k])?Object.assign(t[k],s[k]):t[k]=s[k]};
function save(){
 const d={day:ISO,DB,ST,planIx,plans:PLANS.map(p=>p[1])};
 try{localStorage.setItem(KEY,JSON.stringify(d))}
 catch(e){ // plná pamäť (veľa fotiek) → ulož bez fotiek príspevkov (sú aj na serveri)
  try{d.DB={...DB,soc:{...SO,feed:SO.feed.map(f=>({...f,img:""}))}};localStorage.setItem(KEY,JSON.stringify(d))}catch(e2){}}}
function load(){let d;try{d=JSON.parse(localStorage.getItem(KEY)||"null")}catch(e){}
 if(!d)return;delete d.DB.users;delete d.DB.feed;delete d.DB.dm; // starý ukážkový sociál (vymyslení ľudia) sa už nenačíta
 merge(DB,d.DB);merge(ST,d.ST);planIx=d.planIx||0;(d.plans||[]).forEach((p,i)=>PLANS[i]&&Object.assign(PLANS[i][1],p));
 // splity: merge len dopĺňa kľúče – zmazané/premenované splity treba odstrániť aj z predvolených
 if(d.DB.ex)for(const k in DB.ex)if(!(k in d.DB.ex))delete DB.ex[k];
 // staršie uložené dáta: partia „Hrudník“ sa rozdelila na hornú (šikmé tlaky) a dolnú časť
 DB.mus=DB.mus.flatMap(m=>m[0]=="Hrudník"?[["Horný hrudník",m[1]],["Dolný hrudník",m[1]]]:[m]);
 DB.lib.forEach(l=>{if(l[1]=="Hrudník")l[1]=/šikm|incline/i.test(l[0])?"Horný hrudník":"Dolný hrudník"});
 if(d.day!=ISO){ // nový deň → denné počítadlá od nuly, história zostáva
  DB.ton0=(DB.ton0||0)+Object.values(DB.log).flat().reduce((a,s)=>a+s[0]*s[1],0);
  DB.water=0;DB.act=[];DB.log={};DB.supps.forEach(x=>x.done=false);for(const m in DB.fm)DB.fm[m]=[]}
 document.documentElement.dataset.theme=ST.theme=="Svetlý"?"light":"dark"}
load();
// po každom prekreslení obrazovky uložíme stav (render je globálna funkcia z mobile.js)
const render0=render;render=a=>{render0(a);save()};
ACT.reset=()=>{if(confirm("Vymazať všetky uložené zmeny a obnoviť ukážkové dáta?")){localStorage.removeItem(KEY);location.reload()}};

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
 PL.App?.addListener("backButton",()=>{if(KAM)kamClose();else if(SH){SH=null;render()}else if(S[tab].length>1)popN(1);else if(tab!="home"){tab="home";render()}else PL.App.exitApp()});
 PL.App?.addListener("pause",save);
}
