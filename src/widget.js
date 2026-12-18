/* widget.js – widgety na ploche telefónu (iPhone: WidgetKit, Android: AppWidget)
   • „Strava dnes“: zjedené kcal z cieľa (krúžok) + bielkoviny / sacharidy / tuky
   • „Dnešný tréning“: názov tréningu zo splitu, počet cvikov, odhad času – ťuk otvorí Tréningy
   Appka po každom uložení (save) pošle widgetom hotové texty v jazyku appky cez plugin NexusWidget
   (Android: NexusWidgetPlugin.java → SharedPreferences, iPhone: NexusWidgetPlugin.swift → App Group).
   Posiela aj zajtrajší tréning, aby widget po polnoci ukázal správny deň aj bez otvorenia appky.
   Ťuk na widget otvorí odkaz sk.nexus.fitness://widget/food alebo …/train. */
const WG_PM={EN:["P","C","F"],CS:["B","S","T"]},WG_PMSK=["B","S","T"];
const wgT=s=>typeof jzT=="function"?jzT(s):s;
const wgCv=n=>wgT(n+(n==1?" cvik":n>1&&n<5?" cviky":" cvikov"));
// tréning daného dňa: {n: názov, s: stav (t tréning, d odcvičené, r voľno, x bez plánu), i: podrobnosti}
function wgTren(d){const k=isoOf(d),w=wOf(d);
 if(DB.done[k])return{n:wgT(DB.done[k]),s:"d",i:wgT("Odcvičené")+" ✓"};
 if(!w)return{n:wgT("Bez plánu"),s:"x",i:""};
 if(w=="Voľno")return{n:wgT("Voľno"),s:"r",i:""};
 const n=exs(w).length;let m=0;try{m=trvanie(w).min}catch(e){}
 return{n:wgT(w),s:"t",i:n?wgCv(n)+(m?` · ~${m} min`:""):""}}
function wgData(){const e=Math.round(sum("k")),g=Math.round(DB.goal.kcal+burn()),z=g-e,M=WG_PM[ST.lang]||WG_PMSK,r=x=>Math.round(sum(x));
 const zaj=new Date(TD);zaj.setDate(zaj.getDate()+1);
 return{v:1,d:isoOf(TD),d2:isoOf(zaj),
  k:e,kg:g,kg0:Math.round(DB.goal.kcal),
  zost:z>=0?wgT(`Zostáva ${z} kcal`):wgT(`Nad cieľom ${-z} kcal`),zost0:wgT(`Zostáva ${Math.round(DB.goal.kcal)} kcal`),
  m:[[M[0],r("p"),DB.goal.p],[M[1],r("s"),DB.goal.c],[M[2],r("f"),DB.goal.f]].map(([l,v,c])=>({l,v,c:Math.round(c||0)})),
  t:wgTren(TD),t2:wgTren(zaj),
  L:{strava:wgT("Strava dnes"),tren:wgT("Dnešný tréning"),kcal:"kcal",zajtra:wgT("Zajtra"),otvor:wgT("Otvor NEXUS")}}}
let WG_T=0,WG_POSL="";
function wgPosli(){clearTimeout(WG_T);WG_T=0;const P=window.Capacitor?.Plugins?.NexusWidget;if(!P||window.ONB)return;
 let s;try{s=JSON.stringify(wgData())}catch(e){return}
 if(s==WG_POSL)return;WG_POSL=s;P.uloz({data:s}).catch(()=>{WG_POSL=""})}
save=(s0=>function(){if(!WG_T)WG_T=setTimeout(wgPosli,1500);return s0.apply(this,arguments)})(save);
document.addEventListener("visibilitychange",()=>{if(document.hidden)wgPosli()});
// ťuk na widget: sk.nexus.fitness://widget/train → záložka Tréningy
function wgOdkaz(u){const m=/^sk\.nexus\.fitness:\/\/widget\/(\w+)/.exec(u||"");if(!m||window.ONB)return;
 if(["home","train","food","prog","prof"].includes(m[1]))ACT.tab(m[1])}
{const A=window.Capacitor?.Plugins?.App;if(A&&window.Capacitor.isNativePlatform?.()){
 A.addListener("appUrlOpen",e=>wgOdkaz(e.url));
 A.getLaunchUrl?.().then(r=>r&&setTimeout(()=>wgOdkaz(r.url),400)).catch(()=>{});
 setTimeout(wgPosli,2500)}}
