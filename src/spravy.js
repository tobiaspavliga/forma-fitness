/* ============================================================
   SPRÁVY medzi kamarátmi (chat) – text, fotky, nálepky, zdieľané príspevky, srdiečka
   • obrazovka inbox = zoznam chatov (neprečítané tučne s bodkou), chat = bubliny, dole panel na písanie
   • správa: {m: 1 moja, t: text, ts: čas, p: id príspevku, s: id nálepky, o: id fotky, h: počet srdiečok}
   • moja správa sa ukáže hneď (PEND) a server ju potvrdí; keď sa nepodarí, dá sa poslať znova
   • neprečítané: DB.prec[id] = čas poslednej prečítanej; aj na serveri (op cit), preto druhý vidí „Videné“
   • upozornenia: v appke lišta hore, na pozadí systémová notifikácia, pri zatvorenej webovej appke
     Web Push (server/push.js + sw.js). Natívna appka zatvorená úplne by potrebovala Firebase/APNs – zatiaľ nie.
   Načíta sa po social.js (soc, SO, SHEETS, usr) a nalepky.js.
   ============================================================ */
const PEND={},CHD={};                          // PEND[id] = odosielané správy, CHD[id] = rozpísaný text
DB.prec={};
// správy staršie ako prvé spustenie tejto verzie sa berú ako prečítané
const precT=id=>Math.max((SO.dm[id]||[]).findLast(m=>m.m)?.ts||0,SO.me?.cit?.[id]||0,DB.prec[id]||0,UK_ZAP?0:DB.precOd??=Date.now());
const sprN=id=>{const t=precT(id);return(SO.dm[id]||[]).filter(m=>!m.m&&m.ts>t).length};
const sprPocet=()=>SO.users.reduce((a,u)=>a+(blokL().includes(u.id)?0:sprN(u.id)),0);
// otvorený chat = prečítané (u mňa hneď, serveru sa pošle raz)
function precitaj(id){if(!sprN(id))return;DB.prec[id]=SO.dm[id].at(-1).ts;save();soc("cit",{id})}
const sprTxt=m=>m.o||m.img?"📷 Fotka":m.s?"Nálepka":m.t;

/* ---------- fotka zo správy: z pamäte, inak sa raz stiahne zo servera ---------- */
const FOTC={};
const fotUrl=o=>OM.get("o:"+o)?.img;
async function fotNacitaj(o){if(FOTC[o])return;FOTC[o]=1;
 try{await omNacitaj;if(!fotUrl(o)){const r=await fetch(API+"/api/social",{method:"POST",headers:{"Content-Type":"application/json",...await socHl()},body:JSON.stringify({op:"foto",me:myId(),kl:AU.user?undefined:ST.skl,o})}),j=await r.json();
   if(!r.ok)throw 0;if(j.img)omDaj("o:"+o,j.img);else FOTC[o]=2}
  if(topIs("chat"))chObnov()}
 catch(e){setTimeout(()=>{delete FOTC[o];if(topIs("chat"))chObnov()},8000)}}

/* ---------- zoznam chatov ---------- */
VIEWS.inbox=()=>{const dm=id=>[...(SO.dm[id]||[]),...(PEND[id]||[])],cas=u=>dm(u.id).at(-1)?.ts||0,
  V=SO.users.filter(u=>!u.fitko&&!blokL().includes(u.id)&&(iFol(u.id)||dm(u.id).length)).sort((a,b)=>cas(b)-cas(a)),
  zi=u=>!iFol(u.id)&&dm(u.id).length&&!dm(u.id).some(m=>m.m), // žiadosť = píše mi niekto, koho nesledujem a neodpísal som
  rad=L=>L.map(u=>{u=usr(u.id);const m=dm(u.id).at(-1),n=sprN(u.id);
   return `<button class="chr ${n?"nov":""}" data-a="go" data-v="chat" data-i="${u.id}">${av(u,56,true)}<span class="chrt"><b>${esc(u.u)}</b><span class="chrp">${m?(m.m?"Ty: ":"")+esc(sprTxt(m)):"Napíš prvú správu"}</span></span>${n?`<i class="chbo" role="img" aria-label="Neprečítaná správa"></i>`:""}</button>`}).join(""),
  Z=V.filter(zi),L=V.filter(u=>!zi(u)),S0=L.filter(u=>dm(u.id).length),N=L.filter(u=>!dm(u.id).length);
 const up=upozStav();
 return{t:"Správy",si:true,r:`<button data-a="go" data-v="find" data-i="" aria-label="Nájsť ľudí">${svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',"none","currentColor",20)}</button>`,
  h:`${up?`<div class="card chup"><span style="font-size:24px">🔔</span><div style="flex:1"><b>Upozornenia na správy</b><div class="mu sm">${up}</div></div><button class="btn sm" data-a="upozZap">Zapnúť</button></div>`:""}
  ${Z.length?`<div class="lab">Žiadosti o správu</div><div class="chl">${rad(Z)}</div>`:""}
  ${S0.length?`${Z.length?'<div class="lab">Chaty</div>':""}<div class="chl">${rad(S0)}</div>`:""}
  ${N.length?`<div class="lab">Kamaráti</div><div class="chl">${rad(N)}</div>`:""}
  ${V.length?"":`<div class="chprazd">${I.send(44)}<b>Zatiaľ žiadne chaty</b><p class="mu sm">Nájdi kamaráta a na jeho profile ťukni na Napísať správu.</p></div>`}`}};

/* ---------- chat ---------- */
const denTxt=ts=>{const d=new Date(ts),h=d.toLocaleTimeString("sk-SK",{hour:"2-digit",minute:"2-digit"}),k=Math.round((new Date(new Date().toDateString())-new Date(d.toDateString()))/864e5);
 return(k<1?"Dnes":k==1?"Včera":k<7?d.toLocaleDateString("sk-SK",{weekday:"long"}):d.toLocaleDateString("sk-SK",{day:"numeric",month:"long",...(d.getFullYear()!=new Date().getFullYear()?{year:"numeric"}:{})}))+" "+h};
// samotný emoji text (1 – 3 znaky) sa ukáže veľký bez bubliny
const lenEmo=t=>/^(\p{Extended_Pictographic}|\p{Emoji_Component}|\s){1,12}$/u.test(t)&&/\p{Extended_Pictographic}/u.test(t)&&[...new Intl.Segmenter().segment(t.trim())].length<4;
function bubl(m,id,kr){const k=`${id}|${m.ts}|${m.m}`,h=m.h?`<i class="chh" aria-label="Páči sa mi">❤️</i>`:"",cl=`msg ${m.m?"me":"them"} ${kr}${m.wait?" wt":""}${m.err?" er":""}`,at=m.wait||m.err?"":`data-msg="${k}"`;
 if(m.s&&NALEPKY[m.s])return `<div class="${cl} ms" ${at}>${nalepka(m.s,124)}${h}</div>`;
 if(m.o||m.img){const u=m.img||fotUrl(m.o);if(!u&&!FOTC[m.o])fotNacitaj(m.o);
  return `<div class="${cl} mf" ${at}>${u?`<img src="${u}" alt="Fotka" data-fot="1">`:FOTC[m.o]==2?'<span class="mu sm">Fotka už nie je dostupná</span>':'<i class="chld"></i>'}${h}</div>`}
 if(m.p){const p=pst(m.p),a=p&&usr(p.uid);
  return `<div class="${cl} mp" ${at}><button data-a="go" data-v="post" data-i="${m.p}">${p&&a?`<span class="mph">${av(a,24)}<b>${esc(a.u)}</b></span>${p.img?`<img src="${p.img}" alt="">`:""}${p.txt?`<span class="mpt">${esc(p.txt.slice(0,80))}</span>`:""}`:`<span class="mpt">${esc(m.t)} ›</span>`}</button>${h}</div>`}
 return `<div class="${cl}${lenEmo(m.t)?" me1":""}" ${at}>${esc(m.t)}${h}</div>`}
// zoznam správ: oddelenie časom po 30 min, zoskupené bubliny, stav poslednej mojej správy
function chHTML(id){const u=usr(id),L=[...(SO.dm[id]||[]),...(PEND[id]||[])];
 if(!L.length)return `<div class="chuv">${av(u,92,true)}<b>${esc(u.n||u.u)}</b><span class="mu sm">@${esc(u.u)}</span><button class="btn g sm" data-a="go" data-v="user" data-i="${id}">Zobraziť profil</button><p class="mu sm">Napíš @${esc(u.u)} prvú správu 👋</p></div>`;
 const pm=L.findLastIndex(m=>m.m),c=SO.cit?.[id]||0;
 return L.map((m,i)=>{const a=L[i-1],b=L[i+1],novy=!a||m.ts-a.ts>18e5,zac=novy||a.m!=m.m,kon=!b||b.m!=m.m||b.ts-m.ts>18e5;
  return `${novy?`<div class="chd">${denTxt(m.ts)}</div>`:""}<div class="chg ${m.m?"me":""}">${m.m?"":`<span class="cha">${kon?av(u,28):""}</span>`}${bubl(m,id,(zac?"z ":"")+(kon?"k":""))}</div>${
   i==pm?`<div class="chs">${m.err?`<button class="lnk" style="color:var(--bad)" data-a="znova" data-i="${id}|${m.ts}">Neodoslané – skúsiť znova</button>`:m.wait?"Odosiela sa…":c>=m.ts?"Videné":"Odoslané"}</div>`:""}`}).join("")}
// prekreslí len správy – text v políčku aj klávesnica ostanú
let chSig="";
function chObnov(){const e=$("#chat");if(!e)return;const id=S[tab].at(-1).p;if(!usr(id))return;const h=chHTML(id);if(h!=chSig){chSig=h;const s=$(".scr"),dole=s.scrollHeight-s.scrollTop-s.clientHeight<140;e.innerHTML=h;if(dole)chDole()}
 if(!document.hidden)precitaj(id)}
const chDole=()=>{const s=$(".scr");if(s)s.scrollTop=1e7;document.querySelectorAll("#chat .mf img").forEach(i=>{if(!i.complete)i.onload=()=>{s.scrollTop=1e7}})};
// otvorenie klávesnice chat zmenší: keď som bol na konci správ, ostanem na konci; keď čítam staršie, nič sa neposunie
let chKon=true;
root.addEventListener("scroll",e=>{const s=e.target;if(s.classList?.contains("scr")&&topIs("chat"))chKon=s.scrollHeight-s.scrollTop-s.clientHeight<90},true);
window.visualViewport?.addEventListener("resize",()=>{if(topIs("chat")&&chKon)for(const ms of [0,120,350])setTimeout(()=>topIs("chat")&&chDole(),ms)});
const CHI={foto:svg('<path d="M4 8h3l1.6-2.5h6.8L17 8h3a1.5 1.5 0 0 1 1.5 1.5v8A1.5 1.5 0 0 1 20 19H4a1.5 1.5 0 0 1-1.5-1.5v-8A1.5 1.5 0 0 1 4 8z"/><circle cx="12" cy="13" r="3.6"/>',"none","currentColor",22),
 gal:svg('<rect x="3.5" y="4" width="17" height="16" rx="3.5"/><circle cx="9" cy="9.5" r="1.6"/><path d="M4 17l5-4.5 3.5 3 3-2.5 5 4.5"/>',"none","currentColor",24),
 nal:svg('<path d="M20.5 12.5A8.5 8.5 0 1 0 12 20.5c0-5 3.5-8 8.5-8zM12 20.5l8.5-8"/><path d="M8.5 12.5a4 4 0 0 0 4 2.5M9 9.200v.1M14 9.200v.1"/>',"none","currentColor",24)};
const chPrazdne=id=>!(CHD[id]||"").trim();
VIEWS.chat=id=>{const u=usr(id),L=SO.dm[id]||[],cudzi=u&&L.length&&!iFol(id)&&!L.some(m=>m.m);if(!u)return{t:"Správy",h:'<div class="card mu">Profil sa nenašiel.</div>'};
 const bl=blokL().includes(id);
 return{t:"@"+u.u,si:true,end:true,after:()=>{chSig=$("#chat").innerHTML;chKon=true;chDole();precitaj(id)},
  tt:`<button class="tt ttc" data-a="go" data-v="user" data-i="${id}">${av(u,40)}<span><b>${esc(u.u)}</b><small>${u.gym?"vo fitku":esc(u.n||"")}</small></span></button>`,
  h:`<div id="chat" class="chat">${chHTML(id)}</div>${cudzi?`<div class="card sm" style="margin-top:14px"><b>@${esc(u.u)}</b> ti píše prvýkrát. Keď odpíšeš, začnete si písať. <button class="lnk" style="color:var(--bad)" data-a="blok" data-i="${id}">Zablokovať</button></div>`:""}`,
  bar:bl?`<div class="chb"><p class="mu sm" style="margin:8px auto">Tohto človeka máš zablokovaného.</p></div>`
   :`<div class="chb ${chPrazdne(id)?"":"pis"}" id="chb"><div class="chin"><label class="chk" aria-label="Odfotiť">${CHI.foto}<input type="file" accept="image/*" capture="environment" data-chf="${id}" hidden></label>
    <input id="msg" placeholder="Správa…" maxlength="500" autocomplete="off" enterkeyhint="send" value="${esc(CHD[id]||"")}" data-enter="msg" data-ei="${id}">
    <label class="chi v0" aria-label="Poslať fotku">${CHI.gal}<input type="file" accept="image/*" data-chf="${id}" hidden></label><button class="chi v0" data-a="sheet" data-v="nalepky" data-i="${id}" aria-label="Poslať nálepku">${CHI.nal}</button>
    <button class="chp v1" data-a="msg" data-i="${id}">Poslať</button></div></div>`}};

/* ---------- odosielanie ---------- */
async function posliSpr(id,d){const m={m:1,ts:Math.max(Date.now(),(SO.dm[id]?.at(-1)?.ts||0)+1),t:d.t||"",s:d.s,img:d.img,p:d.p,wait:1};(PEND[id]??=[]).push(m);
 if(topIs("chat",id)){chObnov();chDole()}
 return odosli(id,m)}
async function odosli(id,m){m.wait=1;m.err=0;m.bolo=new Set((SO.dm[id]||[]).map(x=>x.ts));if(topIs("chat",id))chObnov();
 const ok=await soc("msg",{id,t:m.t||undefined,s:m.s,img:m.img,p:m.p});
 if(!ok){m.wait=0;m.err=1}if(topIs("chat",id))chObnov();return ok}
// zo servera prišla skutočná správa → dočasná (PEND) už netreba
function pendHotovo(dm){for(const id in PEND)PEND[id]=PEND[id].filter(m=>{const n=(dm[id]||[]).find(x=>x.m&&!m.bolo?.has(x.ts)&&(m.img?x.o:m.s?x.s==m.s:x.t==m.t&&!x.s&&!x.o));
 if(n){if(m.img)omDaj("o:"+n.o,m.img);PEND[id].forEach(y=>y.bolo?.add(n.ts))}return!n})}

/* ---------- nové správy: soc() sem pošle čerstvé konverzácie ---------- */
let sprPosl=null;                              // čas poslednej známej správy v každom chate
function sprNove(dm){const P=sprPosl,N={};pendHotovo(dm);
 for(const id in dm){const m=dm[id].at(-1);if(!m)continue;N[id]=m.ts;
  if(P&&!m.m&&m.ts>(P[id]||0)&&m.ts>precT(id)&&!blokL().includes(id)&&!(topIs("chat",id)&&!document.hidden))setTimeout(()=>novaSpr(id,m))}
 sprPosl=N;setTimeout(()=>{const n=sprPocet();document.querySelectorAll(".ibs").forEach(b=>b.outerHTML=inboxBtn());(n?navigator.setAppBadge?.(n):navigator.clearAppBadge?.())?.catch?.(()=>{})})} // číslo aj na ikone appky (kde to ide)
function novaSpr(id,m){const u=usr(id);if(!u||ST.n["správy"]===false)return;
 if(!document.hidden){const p=$(".phone");if(!p||window.ONB)return;$(".toast")?.remove(); // appka je otvorená → lišta hore, ťuk otvorí chat
  const t=el(`<button class="toast tsp" data-a="go" data-v="chat" data-i="${id}">${av(u,38)}<span><b>${esc(u.u)}</b><span>${esc(sprTxt(m)).slice(0,90)}</span></span></button>`);p.appendChild(t);setTimeout(()=>t.remove(),5000);
  PL.Haptics?.notification({type:"SUCCESS"}).catch(()=>{});return}
 if(LN)return void LN.schedule({notifications:[{id:9e5+[...id].reduce((a,c)=>(a*31+c.charCodeAt(0))%99999,7),title:u.u,body:sprTxt(m),extra:{chat:id},schedule:{at:new Date(Date.now()+200),allowWhileIdle:true}}]}).catch(()=>{});
 if("Notification" in window&&Notification.permission=="granted")navigator.serviceWorker?.getRegistration().then(r=>r?.showNotification(u.u,{body:sprTxt(m),tag:"dm-"+id,icon:"src/ikony/ikona-192.png",data:{id}})).catch(()=>{})}

/* ---------- povolenie upozornení + odber Web Push ---------- */
// text výzvy v zozname chatov, alebo "" keď netreba nič zapínať
let lnPov="";LN0()?.checkPermissions().then(p=>lnPov=p.display).catch(()=>{});
function LN0(){return window.Capacitor?.Plugins?.LocalNotifications}
const upozStav=()=>{if(ST.n["správy"]===false||DB.demo&&!UK_ZAP)return"";
 const s=LN0()?lnPov:"Notification" in window?Notification.permission:"";
 if(s=="default"||/^prompt/.test(s))return"Keď ti kamarát napíše, príde ti notifikácia.";
 return""};
async function pushOdber(von){ // zapíše toto zariadenie na serveri (len webová appka so service workerom)
 try{const r=await navigator.serviceWorker?.getRegistration();if(!r?.pushManager||UK_ZAP||DB.demo||window.ONB)return;
  if(Notification.permission!="granted"||!SO.vk)return;
  let o=await r.pushManager.getSubscription();const k=Uint8Array.from(atob(SO.vk.replace(/-/g,"+").replace(/_/g,"/")),c=>c.charCodeAt(0));
  if(o&&o.options.applicationServerKey&&String(new Uint8Array(o.options.applicationServerKey))!=String(k)){await o.unsubscribe();o=null} // server má nový kľúč
  if(!o&&!von)o=await r.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:k});
  if(o)await fetch(API+"/api/social",{method:"POST",headers:{"Content-Type":"application/json",...await socHl()},body:JSON.stringify({op:"push",me:myId(),kl:AU.user?undefined:ST.skl,odber:o.toJSON(),von:!!von})})}
 catch(e){console.warn("push",e)}}
async function upozPovol(){
 if(LN0()){const p=await LN0().requestPermissions().catch(()=>({}));lnPov=p.display;return p.display=="granted"}
 if(!("Notification" in window))return false;
 const p=Notification.permission=="default"?await Notification.requestPermission():Notification.permission;if(p=="granted")pushOdber();return p=="granted"}
let pushPrv=0; // po spustení obnoviť odber (server ho mohol zabudnúť)
setInterval(()=>{if(!pushPrv&&SO.vk&&socWho){pushPrv=1;if(ST.n["správy"]!==false)pushOdber()}},4000);
// otvorený chat alebo zoznam správ sa obnovuje častejšie ako ostatné obrazovky
setInterval(()=>{if(!document.hidden&&mode=="app"&&!window.ONB&&(topIs("chat")||topIs("inbox"))&&!SH)soc("stav")},5000);
// ťuk na notifikáciu → rovno chat
const otvorChat=id=>{if(window.ONB||!usr(id))return;SH=null;tab="home";S.home.length=1;S.home.push({v:"inbox",bt:tx("home")},{v:"chat",p:id,bt:"Správy"});render();soc("stav")};
navigator.serviceWorker?.addEventListener("message",e=>{if(e.data?.chat)otvorChat(e.data.chat);else if(e.data?.novaSprava)soc("stav")});
addEventListener("DOMContentLoaded",()=>{LN0()?.addListener("localNotificationActionPerformed",a=>{const id=a.notification?.extra?.chat;if(id)otvorChat(id)});
 const c=new URLSearchParams(location.search).get("chat");if(c){history.replaceState(null,"",location.pathname+location.search.replace(/[?&]chat=[^&]*/,"").replace(/^&/,"?"));const t=setInterval(()=>{if(SO.me&&usr(c)){clearInterval(t);otvorChat(c)}},500);setTimeout(()=>clearInterval(t),20000)}});

/* ---------- panely: nálepky, náhľad fotky, fotka na celú obrazovku ---------- */
SHEETS.nalepky=id=>hdl("Nálepky")+`<div class="shc"><div class="nalg">${Object.keys(NALEPKY).map(k=>`<button data-a="nal" data-v="${k}" data-i="${id}" aria-label="${NALEPKY[k][0]}">${nalepka(k,96)}</button>`).join("")}</div></div>`;
SHEETS.chfoto=id=>hdl("Poslať fotku")+`<div class="shc" style="display:grid;place-items:center"><img src="${CHF}" alt="Vybraná fotka" style="max-width:100%;max-height:50vh;border-radius:18px"></div><div style="padding:10px 16px 14px"><button class="btn big" style="width:100%" data-a="chfPosli" data-i="${id}">Poslať @${esc(usr(id)?.u||"")}</button></div>`;
let CHF="";
Object.assign(ACT,{
 msg:async s=>{const t=val("msg").trim();if(!t)return;CHD[s]="";const i=$("#msg");i.value="";$("#chb")?.classList.remove("pis");i.focus();
  if(!SO.upoz){SO.upoz=1;if(upozStav())upozPovol()}             // pri prvej správe sa spýtame na povolenie upozornení
  posliSpr(s,{t})},
 nal:(s,b)=>{SH=null;render();posliSpr(s,{s:b.dataset.v})},
 chfPosli:s=>{const img=CHF;CHF="";SH=null;render();posliSpr(s,{img})},
 znova:s=>{const[id,ts]=s.split("|"),m=(PEND[id]||[]).find(x=>x.ts==ts);if(m)odosli(id,m)},
 srdce:s=>{const[id,ts,m]=s.split("|"),x=(SO.dm[id]||[]).find(x=>x.ts==ts&&x.m==m);if(!x)return;x.h=x.h?0:1;chObnov();PL.Haptics?.impact({style:"LIGHT"}).catch(()=>{});soc("srdce",{id,ts:+ts,m:+m})},
 fotZavri:()=>$(".fotv")?.remove(),
 upozZap:async()=>{const ok=await upozPovol();toast(ok?"Upozornenia na správy sú zapnuté":"Upozornenia sú zakázané – povoľ ich v nastaveniach telefónu alebo prehliadača");render()}});
root.addEventListener("input",e=>{const t=e.target;if(t.id=="msg"){CHD[t.dataset.ei]=t.value;$("#chb")?.classList.toggle("pis",!!t.value.trim())}});
// vybraná fotka → zmenšiť (do ~650 kB) a ukázať náhľad
root.addEventListener("change",e=>{const t=e.target,f=t.dataset?.chf&&t.files?.[0];if(!f)return;const id=t.dataset.chf;t.value="";
 const hot=d=>{CHF=d;SH={v:"chfoto",p:id,fresh:true};render()};shrink(f,1280,d=>d.length<85e4?hot(d):shrink(f,900,hot))});
// ťuk na fotku = celá obrazovka; dvojité ťuknutie na správu = ❤️
let tukT=0,tukK="";
root.addEventListener("click",e=>{const b=e.target.closest(".msg[data-msg]");if(!b)return;const k=b.dataset.msg,n=Date.now();
 if(k==tukK&&n-tukT<320){tukK="";ACT.srdce(k);return}tukK=k;tukT=n;
 if(e.target.dataset.fot)setTimeout(()=>{if(tukK==k&&tukT==n)$(".phone").appendChild(el(`<button class="fotv" data-a="fotZavri" aria-label="Zavrieť fotku"><img src="${e.target.src}" alt="Fotka"></button>`))},330)});

/* ---------- späť z chatu a potiahnutie doprava ----------
   Z chatu sa ide vždy na zoznam správ (aj keď sa otvoril z profilu). */
function chSpat(){const st=S[tab];if(st.at(-1).v=="chat"&&st.at(-2)?.v!="inbox")st.splice(1,st.length-2,{v:"inbox",p:"",bt:tab=="home"?tx("home"):"Späť"})}
ACT.back=(b0=>()=>{chSpat();b0()})(ACT.back);
/* Potiahnutie prstom doprava = späť: v chate odkiaľkoľvek, na ostatných podstránkach od ľavého okraja (inde sa ťahajú karty a posuvníky).
   Obrazovka ide za prstom a pod ňou už vidno predošlú; po pustení za tretinou šírky alebo pri rýchlom pohybe sa vráti späť. */
let SW=null;
const swEl=()=>[$(".phone>.pg"),$("#chb")||$(".phone>.chb")].filter(Boolean);
root.addEventListener("touchstart",e=>{SW=null;if(e.touches.length!=1||mode!="app"||window.ONB||SH||KAM||S[tab].length<2)return;
 const p=$(".phone"),r=p?.getBoundingClientRect(),t=e.touches[0],z=r&&r.width/p.offsetWidth||1,x=r?(t.clientX-r.left)/z:0;
 if(!p||!$(".phone>.pg .hd")||!e.target.closest(".phone>.pg,.phone>.chb")||e.target.closest("input[type=range],.sdh"))return;
 if(x>(topIs("chat")?1e4:28))return;SW={x:t.clientX,y:t.clientY,z,w:p.offsetWidth,d:0,t:e.timeStamp,v:0}},{passive:true});
root.addEventListener("touchmove",e=>{const s=SW;if(!s)return;const t=e.touches[0],dx=(t.clientX-s.x)/s.z,dy=(t.clientY-s.y)/s.z;
 if(!s.on){if(Math.abs(dy)>10&&Math.abs(dy)>dx||dx<-10||e.touches.length>1){SW=null;return}if(dx<10||dx<Math.abs(dy)*1.3)return;
  if(topIs("chat"))chSpat();const pr=S[tab].at(-2);let h="";try{h=strana0(VIEWS[pr.v](pr.p),pr,S[tab].length>2)}catch(err){}
  s.on=1;s.pg=swEl();s.pod=el(`<div class="pg swp" aria-hidden="true">${h}</div>`);s.pg[0].after(s.pod);$(".phone").classList.add("swi")}
 if(!s.pg[0].isConnected){SW=null;return}
 e.preventDefault();const d=Math.max(0,dx-10);s.v=(d-s.d)/Math.max(1,e.timeStamp-s.t);s.t=e.timeStamp;s.d=d;swKresli(s,0)},{passive:false});
function swKresli(s,ms){const k=s.d/s.w;for(const x of s.pg){x.style.transition=ms?`transform ${ms}ms cubic-bezier(.2,.8,.2,1)`:"none";x.style.transform=`translateX(${s.d}px)`}
 s.pod.style.transition=ms?`transform ${ms}ms cubic-bezier(.2,.8,.2,1)`:"none";s.pod.style.transform=`translateX(${(k-1)*28}%)`}
function swKoniec(e){const s=SW;SW=null;if(!s?.on||!s.pg[0].isConnected)return;
 const spat=e.type=="touchend"&&(s.d>s.w*.33||s.v>.5&&s.d>30),ms=matchMedia("(prefers-reduced-motion:reduce)").matches?0:240;s.d=spat?s.w:0;swKresli(s,ms);
 setTimeout(()=>{if(!s.pg[0].isConnected)return;
  if(spat){ACT.back();$(".phone>.pg")?.classList.remove("pop")}
  else{s.pod.remove();$(".phone")?.classList.remove("swi");for(const x of s.pg)x.style.transition=x.style.transform=""}},ms)}
root.addEventListener("touchend",swKoniec);root.addEventListener("touchcancel",swKoniec);
