/* ============================================================
   PRIPOMIENKY (Nastavenia → Notifikácie): voda, tréningy, suplementy
   • natívna appka: plugin @capacitor/local-notifications naplánuje notifikácie na 7 dní dopredu
     (prídu aj pri zatvorenej appke); plán sa obnoví pri každej zmene údajov
   • web / appka z plochy: Notification API – upozornenie príde, kým je appka otvorená
   Pripomienka sa vynechá, keď je už splnená (voda vypitá, tréning odcvičený, suplement užitý).
   Načíta sa po native.js a workout.js (potrebuje render, wOf, exs, DB.supps).
   ============================================================ */
const LN=PL.LocalNotifications; // natívny plugin (na webe chýba)
// čas suplementu z textu „08:00“ / „Ráno…“ / „Po tréningu“ / „Pred spaním“ → [hodina, minúta]
function supCas(t){const m=String(t).match(/(\d{1,2})[:.](\d{2})/);if(m)return[+m[1],+m[2]];
 const s=nrm(t);return /span|vecer/.test(s)?[21,30]:/trening/.test(s)?[18,30]:/obed/.test(s)?[12,0]:[8,0]}
// zoznam pripomienok na deň d (Date): {id, h, m, t: nadpis, b: text}
function pripDen(d,k){const L=[],dnes=isoOf(d)==isoOf(TD),iso=isoOf(d);
 if(ST.n.voda)[10,12,14,16,18,20].forEach((h,i)=>{if(!(dnes&&DB.water>=DB.waterGoal))L.push({id:k*100+i,h,m:0,t:"💧 Napi sa",b:"Pohár vody (250 ml) ťa posunie k dennému cieľu "+DB.waterGoal+" ml."})});
 const w=wOf(d);if(ST.n["tréningy"]&&exs(w).length&&!DB.done[iso])L.push({id:k*100+10,h:17,m:0,t:"🏋️ Dnes: "+w,b:exs(w).slice(0,3).join(", ")+(exs(w).length>3?"…":"")+" – otvor NEXUS a začni tréning."});
 if(ST.n.suplementy)DB.supps.forEach((x,i)=>{if(!(dnes&&x.done)){const[h,m]=supCas(x.t);L.push({id:k*100+20+i,h,m,t:"💊 "+x.n,b:"Dávka: "+x.d+" ("+x.t+")"})}});
 return L}

/* natívna appka: zruší staré a naplánuje 7 dní dopredu (id = deň*100 + poradie) */
let pripT;
async function pripPlan(){if(!LN)return;
 try{const p=await LN.checkPermissions();if(p.display!="granted")return;
  const old=await LN.getPending();if(old.notifications.length)await LN.cancel({notifications:old.notifications.map(n=>({id:n.id}))});
  const N=[],now=Date.now();
  for(let k=0;k<7;k++){const d=new Date(TD);d.setDate(d.getDate()+k);
   for(const x of pripDen(d,k)){const at=new Date(d);at.setHours(x.h,x.m,0,0);if(+at>now+30000)N.push({id:x.id+1,title:x.t,body:x.b,schedule:{at,allowWhileIdle:true}})}}
  if(N.length)await LN.schedule({notifications:N.slice(0,60)})} // iOS dovolí najviac 64 čakajúcich
 catch(e){console.warn("pripomienky",e)}}

/* web: kontrola každú minútu, kým je appka otvorená */
function pripWeb(){if(LN||!("Notification" in window)||Notification.permission!="granted")return;
 const n=new Date(),hm=n.getHours()*60+n.getMinutes();
 for(const x of pripDen(TD,0))if(x.h*60+x.m==hm){const key=ISO+":"+x.id;if(ST.nOk==key)continue;ST.nOk=key;
  (navigator.serviceWorker?.ready||Promise.reject()).then(r=>r.showNotification(x.t,{body:x.b,icon:"src/ikony/ikona-192.png"})).catch(()=>{try{new Notification(x.t,{body:x.b})}catch(e){}})}}
setInterval(pripWeb,60000);

/* zapnutie pripomienky = žiadosť o povolenie notifikácií (raz) */
async function pripPovol(){
 if(LN){const p=await LN.requestPermissions().catch(()=>({}));if(p.display!="granted")toast("Notifikácie sú v telefóne zakázané – povoľ ich v Nastaveniach systému.");else pripPlan()}
 else if("Notification" in window){if(Notification.permission=="default")await Notification.requestPermission();
  if(Notification.permission!="granted")toast("Prehliadač notifikácie nepovolil – povoľ ich pri adrese stránky.");
  else toast("Pripomienky zapnuté – na webe prídu, kým je NEXUS otvorená.")}
 else toast("Toto zariadenie notifikácie nepodporuje.")}
const tgPrip=ACT.tg;
ACT.tg=s=>{tgPrip(s);if(s=="n:správy"){ST.n["správy"]?ACT.upozZap():pushOdber(true);return} // správy majú vlastný odber (spravy.js)
 if(/^n:/.test(s)&&ST.n[s.slice(2)])pripPovol()};

// po každej zmene (prekreslení) obnovíme plán – s oneskorením, aby sa neplánovalo pri každom ťuknutí
const renderPrip=render;render=a=>{renderPrip(a);clearTimeout(pripT);pripT=setTimeout(pripPlan,4000)};
pripPlan();
