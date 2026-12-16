/* ============================================================
   3b) GYM SOCIÁL – skutoční ľudia z appky + oznamy fitka
   Dáta sú na serveri (/api/social, server/social.js) – čo pridám ja, uvidí aj kamarát.
   Nikto vymyslený: v rade hore som ja a ľudia, ktorých sledujem; nových nájdeš cez lupu.
   Oznamy píše fitko v portáli majiteľa (/portal/, sekcia Oznamy) a vidí ich každý.
   Súkromie: pri súkromnom účte (predvolené, Nastavenia → Súkromie) pošle server split, tréningy, príspevky
   a zoznam sledovaných len pri VZÁJOMNOM sledovaní; pri verejnom každému. Písať si môže každý s každým.
   Kamaráti a chaty sa zálohujú aj v telefóne a v účte (DB.kam), takže prežijú reštart servera.
   Panely zdola (komentáre, zdieľanie, menu „+“, QR) = SH + SHEETS.
   V appke som vždy "me"; skutočné id (prihlásenie Supabase alebo id zariadenia) pozná len soc().
   ============================================================ */
const MIN=6e4;
// posledný stav zo servera – uloží sa v telefóne, takže feed sa ukáže hneď aj bez internetu
DB.soc={me:null,users:[],feed:[],dm:{}};const SO=DB.soc;
Object.assign(DB.me,{fol:[],note:"",gym:false});
const SOCV=["home","user","fl","post","inbox","chat","find"]; // obrazovky, ktoré sa obnovujú zo servera
const EMO=["❤️","🙌","🔥","👏","💪","😍","😮","😂"];
let NP={},   // rozpracovaný nový príspevok (fotka)
    SH=null; // otvorený panel zdola: {v:"comments"|"share"|"me"|"qr"|"note"|"dplan", p:parameter, fresh:animovať}

/* --- záloha kamarátov a chatov: DB.kam[moje id] = {t: čas poslednej zmeny sledovaných, fol, blok, dm: {id: správy}, u: {id: vizitka}} --- */
DB.kam={};
const kamOf=id=>{let k=DB.kam[id];if(!k){k=DB.kam[id]={t:0,fol:[],blok:[],dm:{},u:{}};
 const z=ST.sid&&id!=ST.sid&&DB.kam[ST.sid];if(z){Object.assign(k,JSON.parse(JSON.stringify(z)));k.t=Math.min(1,k.t);delete DB.kam[ST.sid]}} // prvé prihlásenie → kamaráti z telefónu bez účtu prejdú do účtu
 return k};
// spojí správy zo servera so zálohou (rovnaká správa len raz, podľa času), najviac 300 na chat
const spojDm=(a=[],b=[])=>{const v=new Set();return[...a,...b].filter(x=>{const k=x.m+"|"+x.ts+"|"+x.t;return!v.has(k)&&v.add(k)}).sort((x,y)=>x.ts-y.ts).slice(-300)};
// odpoveď servera → doplní zálohu; vráti true, keď serveru niečo chýba (zabudol po reštarte) a treba mu to poslať
function kamSpoj(x,id){const k=kamOf(id),pred=JSON.stringify(k);let chyba=k.t>(x.me.folT||0);
 if(!chyba)Object.assign(k,{t:x.me.folT||0,fol:x.me.fol,blok:x.me.blok||[]});else{x.me.fol=k.fol;x.me.blok=k.blok}
 for(const i of new Set([...Object.keys(k.dm),...Object.keys(x.dm)])){if(k.blok.includes(i)){delete x.dm[i];continue} // zablokovaný: chat sa neukáže
  const S0=x.dm[i]||[];if((k.dm[i]||[]).some(m=>m.m&&!S0.some(y=>y.m&&y.ts==m.ts&&y.t==m.t)))chyba=true;k.dm[i]=x.dm[i]=spojDm(k.dm[i],S0)}
 const chcem=new Set([...k.fol,...Object.keys(k.dm)]);   // vizitky ľudí, aby ostali v zozname, aj keď ich server práve nepozná
 for(const u of x.users)if(chcem.has(u.id))k.u[u.id]={id:u.id,n:u.n,u:u.u,fme:u.fme,img:u.img?.length<600?u.img:""};
 for(const i in k.u)if(!chcem.has(i))delete k.u[i];else if(!x.users.some(u=>u.id==i))x.users.push({...k.u[i],nfo:0,nfl:0,np:0,fol:[],fl:[],note:"",st:null,priv:true,otv:false});
 if(JSON.stringify(k)!=pred)save();return chyba}
// čo sa posiela serveru na obnovu: sledovaní, zablokovaní a len moje vlastné správy
const kamZaloha=id=>{const k=kamOf(id);return{t:k.t,fol:k.fol,blok:k.blok,dm:Object.fromEntries(Object.entries(k.dm).map(([i,L])=>[i,L.filter(m=>m.m).map(({t,ts,p})=>({t,ts,p}))]).filter(([,L])=>L.length))}};
let obnT=0;

/* --- spojenie so serverom --- */
// moje id: prihlásený účet, inak náhodné id tohto telefónu (uloží sa v ST)
const myId=()=>AU.user?.id||(ST.sid??="u"+Math.random().toString(36).slice(2,12)+Date.now().toString(36));
// server pozná moje skutočné id, appka všade používa "me"
const loc=(x,id)=>JSON.parse(JSON.stringify(x).split(`"${id}"`).join('"me"'));
// môj profil pre ostatných: meno, prezývka, fotka, poznámka, plán na tento týždeň a posledné tréningy
function prof(){const mon=new Date(TD);mon.setDate(TD.getDate()-((TD.getDay()+6)%7));
 const split=Object.fromEntries(SPLIT_D.map((d,i)=>{const x=new Date(mon);x.setDate(mon.getDate()+i);return [d,wOf(x)]}));
 const tr=Object.keys(DB.done).sort().reverse().slice(0,5).map(k=>[new Date(k+"T12:00:00").toLocaleDateString("sk-SK"),DB.done[k],""]);
 // splity s cvikmi a sériami – kamarát (len pri vzájomnom sledovaní) si ich môže skopírovať
 const sx=Object.fromEntries(Object.keys(DB.ex).map(w=>[w,exs(w).map(x=>{const c=exCfg(w,x);return[x,c.s||1,c.wu||0,c.ds||0,c.min||0]})]));
 return{n:DB.me.name,u:DB.me.user,img:/^(data:image\/jpeg|https:)/.test(DB.me.img||"")?DB.me.img:"",note:DB.me.note,split,tr,st:staty(),sx,priv:DB.me.priv!==false}} // st = hodiny v gyme, počet tréningov, kg – verejné
// dôkaz totožnosti: prihlásený = token zo Supabase, telefón bez účtu = jeho náhodný tajný kľúč (ST.skl)
const socHl=async()=>{const t=AU.user&&(await SB.auth.getSession()).data.session?.access_token;return t?{Authorization:"Bearer "+t}:{}};
const kluc32=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,"0")).join("");
// jedna požiadavka na server; odpoveď = aktuálny stav (ľudia, feed, správy)
async function soc(op,data={}){if(window.ONB)return false;
 // ukážka (?demo) má vymyslený profil Mareka – na skutočný server ho neposielame, inak by každé otvorenie ukážky
 // pridalo ďalšieho „marek.fitNN“ medzi skutočných ľudí (ukazka.html a M GYM majú vlastný sociál v prehliadači – UK_ZAP)
 if(DB.demo&&!UK_ZAP){SO.ld=false;if(op!="stav"&&op!="profil")toast("V ukážke sa Gym sociál neposiela na server – prihlás sa vlastným účtom");return false}
 const id=myId();
 try{const r=await fetch(API+"/api/social",{method:"POST",headers:{"Content-Type":"application/json",...await socHl()},body:JSON.stringify({op,me:id,kl:AU.user?undefined:ST.skl||=kluc32(),...(topIs("user")?{kto:S[tab].at(-1).p}:{}),...(op=="profil"?{kam:kamZaloha(id)}:{}),...data})}),j=await r.json();
  if(id!=myId())return false; // medzitým sa prihlásil niekto iný
  if(!r.ok){if(r.status==404&&j.error=="Profil neexistuje"&&op!="profil")return await soc("profil",prof())&&soc(op,data); // server ma ešte nepozná
   throw new Error(j.error)}
  const x=loc(j,id);if(kamSpoj(x,id)&&Date.now()-obnT>2e4){obnT=Date.now();setTimeout(()=>soc("obnov",{kam:kamZaloha(id)}))}
  Object.assign(SO,{me:x.me,users:x.users,feed:x.feed,dm:x.dm,err:false});if(DB.me.user!=x.me.u){DB.me.user=x.me.u;save()}DB.me.fol=x.me.fol; // prezývku mohol server zmeniť (obsadená) → hneď uložiť v telefóne
  SO.ld=false;
  if(mode=="app"&&S[tab].at(-1).v=="find"&&!SH){setT("fl",findL(FQ),1);return true}   // hľadanie: len zoznam, kurzor a text ostanú
  if(op=="stav"?socIdle():mode=="app"&&SOCV.includes(S[tab].at(-1).v))render();return true}
 catch(e){SO.err=true;SO.ld=false;if(mode=="app"&&S[tab].at(-1).v=="find")setT("fl",findL(FQ),1);if(op!="stav"&&op!="profil")toast(e.message&&!/fetch|network/i.test(e.message)?e.message:"Nie si pripojený na internet");
  else if(mode=="app"&&tab=="home")render();return false}}
// obnova na pozadí len vtedy, keď používateľ práve nepíše ani nevyberá
const socIdle=()=>mode=="app"&&SOCV.includes(S[tab].at(-1).v)&&!/INPUT|TEXTAREA/.test(document.activeElement?.tagName)&&!SH?.sel?.length;
let socWho="";
// po spustení appky a po prihlásení/odhlásení: pošli profil a stiahni stav
function socStart(){if(window.ONB||socWho==myId())return;socWho=myId();soc("profil",prof())} // počas úvodnej obrazovky (src/start.js) ešte nie
// až keď sú načítané všetky skripty (ucet.js s prihlásením je za týmto súborom)
addEventListener("DOMContentLoaded",async()=>{try{await SB?.auth.getSession()}catch(e){}socStart()});
// každých 15 s čerstvý stav; ak sa môj profil zmenil (nový split, tréning…), pošle sa aj on – kamaráti vidia aktuálne splity
let profPosl="";
// Mimo obrazoviek sociálu sa raz za minútu pošle aspoň „stav“ – Render Free pri reštarte zabudne používateľov
// (bez Supabase zálohy), server vtedy odpovie 404 a soc() pošle profil znova → kamaráti ťa hneď znova nájdu.
let socTik=0;
setInterval(()=>{if(document.hidden)return;socTik++;if(!socIdle()){if(socTik%4==0&&!window.ONB)soc("stav");return}
 const p=prof(),j=JSON.stringify(p);if(j!=profPosl){profPosl=j;soc("profil",p)}else soc("stav")},15000);
// návrat do appky (z pozadia) → čerstvý stav
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!window.ONB)soc("stav")});

/* --- pomocné funkcie --- */
const COL=["#0799a5,#0b3d46","#5e5ce6,#1c1c3a","#ff9f0a,#3a2a0b","#ff375f,#3a0b17","#30d158,#0b3a17","#64d2ff,#0b2a3a"];
const col=id=>COL[[...id].reduce((a,c)=>a+c.charCodeAt(0),0)%COL.length]; // farba avatara podľa id
const usr=id=>{if(id=="me"){const m=SO.me||{};return{...m,id:"me",n:DB.me.name,u:DB.me.user,c:COL[0],img:DB.me.img,note:DB.me.note||"",gym:!!m.gym,fol:DB.me.fol,fl:m.fl||[],nfo:DB.me.fol.length,nfl:m.nfl||0}}
 const u=SO.users.find(u=>u.id==id);return u&&{...u,c:col(u.id)}};
const pst=id=>SO.feed.find(f=>f.id==id);
const grad=c=>`linear-gradient(135deg,${c||"#0799a5,#0d5f7a"})`; // bez farby zo servera = akcent appky
const iFol=id=>DB.me.fol.includes(id);                       // ja sledujem jeho
const fMe=id=>!!usr(id)?.fme;                                // on sleduje mňa
const blokL=()=>SO.me?.blok||[];                             // koho som zablokoval
const mutual=id=>id=="me"||iFol(id)&&fMe(id);                // vzájomné sledovanie
const ago=ts=>{const m=Math.floor((Date.now()-ts)/MIN);return m<1?"teraz":m<60?`pred ${m} min`:m<1440?`pred ${Math.floor(m/60)} h`:`pred ${Math.floor(m/1440)} d`};
/* avatar: fotka alebo farebný kruh s iniciálou; dot = zelená bodka, keď je vo fitku */
const av=(u,s,dot)=>{const a=`<span class="av" style="width:${s}px;height:${s}px;font-size:${Math.round(s*.4)}px;background:${u.img?`center/cover url(${u.img})`:grad(u.c)}">${u.img?"":esc((u.n||"?")[0])}</span>`;
 return dot&&u.gym&&!u.fitko?`<span class="avw">${a}<i class="gd" style="width:${Math.round(s*.3)}px;height:${Math.round(s*.3)}px"></i></span>`:a};
/* vlastné SVG ikony */
const svg=(p,fill="none",col="currentColor",w=26)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="${fill}" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I={heart:(on,w)=>svg('<path d="M12 20s-7.5-4.6-9.4-9.3A5 5 0 0 1 12 6.2a5 5 0 0 1 9.4 4.5C19.5 15.4 12 20 12 20z"/>',on?"#ff3040":"none",on?"#ff3040":"currentColor",w),
 cm:svg('<path d="M20.5 11.5a8.5 8.5 0 0 1-12.4 7.6L3.5 20.5l1.4-4.4a8.5 8.5 0 1 1 15.6-4.6z"/>'),
 send:(w=26)=>svg('<path d="M21.5 2.5L10.5 13.5M21.5 2.5l-7 19-4-8-8-4z"/>',"none","currentColor",w),
 up:svg('<path d="M12 15V3M7 8l5-5 5 5M5 13v7h14v-7"/>'),
 find:svg('<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',"none","currentColor",30)};
// plusko ako SVG – znak „+“ v písme nie je v kruhu presne v strede
const PLUS='<svg viewBox="0 0 24 24" width="62%" height="62%" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
const inboxBtn=()=>`<button class="ib" data-a="go" data-v="inbox" data-i="" aria-label="Správy">${I.send(28)}</button>`;
/* zmenší fotku pred odoslaním (menej dát) */
function shrink(file,max,cb){const im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(im.src);cb(c.toDataURL("image/jpeg",.82))};im.src=URL.createObjectURL(file)}

/* --- rad hore: ja (plusko = nový príspevok) · koho sledujem (vo fitku prví) · lupa = nájsť ľudí --- */
function stories(){const L=[usr("me"),...DB.me.fol.map(usr).filter(u=>u&&!u.fitko).sort((a,b)=>b.gym-a.gym)];
 return `<div class="sto">${L.map(u=>{const m=u.id=="me";return `<div class="st"><div class="stw">
  ${m||u.note?(u.note // klik na poznámku = zväčšená celá poznámka; prázdna moja = písanie novej
   ?`<button class="nt" data-a="sheet" data-v="note" data-i="${u.id}"><span>${esc(u.note)}</span></button>`
   :`<button class="nt ph0" data-a="go" data-v="note" data-i=""><span>Poznámka…</span></button>`):""}
  <button class="stb" data-a="go" data-v="user" data-i="${u.id}" aria-label="Profil ${esc(u.u)}">${av(u,70)}</button>
  ${m?`<button class="plus" data-a="go" data-v="newpost" data-i="" aria-label="Pridať príspevok">${PLUS}</button>`:u.gym?`<i class="gd" title="Vo fitku"></i>`:""}
  </div><div class="stn">${m?"Tvoja poznámka":esc(u.u)}</div></div>`}).join("")}
  <div class="st"><div class="stw"><button class="stb sfind" data-a="go" data-v="find" data-i="" aria-label="Nájsť ľudí">${I.find}</button></div><div class="stn">Nájsť</div></div></div>`}

/* --- jeden príspevok: profilovka + meno · fotka · like/komentár/zdieľanie · popis --- */
function postHTML(f){if(!f)return '<p class="mu">Príspevok už neexistuje.</p>';const u=usr(f.uid)||{id:"?",n:"?",u:"neznámy",c:COL[0]},me=f.uid=="me",lb=f.lb&&usr(f.lb);
 return `<article class="po ${u.fitko?"oz":""}"><div class="poh"><button class="stb" data-a="go" data-v="user" data-i="${u.id}">${av(u,38,true)}</button><button class="pon" data-a="go" data-v="user" data-i="${u.id}"><b>${esc(u.fitko?u.n:u.u)}</b>${u.fitko?' <span class="pill ok">Oznam</span>':""}${f.w?`<div class="sm mu">🏋️ ${esc(f.w)}</div>`:""}</button>${me?`<button class="pmn" data-a="pdel" data-i="${f.id}" aria-label="Zmazať príspevok">⋯</button>`:""}</div>
 ${f.img?`<div class="pom" style="background-image:url(${f.img})"></div>`:f.txt?`<div class="potx">${esc(f.txt)}</div>`:""}
 <div class="poa"><button data-a="like" data-i="${f.id}" aria-label="Páči sa mi">${I.heart(f.liked)}<span>${f.likes}</span></button><button data-a="sheet" data-v="comments" data-i="${f.id}" aria-label="Komentáre">${I.cm}<span>${f.cm.length}</span></button><button data-a="sheet" data-v="share" data-i="${f.id}" aria-label="Zdieľať">${I.send()}<span>${f.sh||0}</span></button></div>
 <div class="poc">${f.likes&&lb?`<div>Páči sa to <b>${esc(lb.u)}</b>${f.likes>1?" a ďalším":""}</div>`:""}${f.likes&&!lb?`<div>Páči sa to <b>${f.likes}</b> ľuďom</div>`:""}${f.img&&f.txt?`<div><b>${esc(u.u)}</b> ${esc(f.txt)}</div>`:""}${f.cm.length?`<button class="lnk" data-a="sheet" data-v="comments" data-i="${f.id}">Zobraziť komentáre (${f.cm.length})</button>`:""}<div class="mu sm">${ago(f.ts)}</div></div></article>`}
/* feed na Domove: fotky moje a tých, ktorých sledujem, plus oznamy fitka (zoradí server).
   Krátky text bez fotky patrí do poznámky nad profilovkou, nie medzi príspevky. */
const feedHTML=()=>SO.feed.filter(f=>f.img||f.uid=="fitko").map(postHTML).join("")||`<div class="card mu">${SO.err&&!SO.me?"Gym sociál sa nepodarilo načítať. Skontroluj internet.":"Zatiaľ nič. Nájdi kamarátov cez lupu v rade hore a uvidíš ich príspevky."}</div>`;
// riadok človeka; meno = vo výsledkoch hľadania aj celé meno
const urow=(u,meno)=>`<button class="rw" data-a="go" data-v="user" data-i="${u.id}"><span class="row" style="justify-content:flex-start;gap:12px">${av(u,42,true)}<span><b>${esc(u.u)}</b>${meno&&u.n&&u.n!=u.u?`<div class="mu sm">${esc(u.n)}</div>`:""}${u.gym?`<div class="mu sm">vo fitku</div>`:""}</span></span><span class="mu sm">${iFol(u.id)?"Sleduješ":"›"}</span></button>`;
const SPLIT_D=["Po","Ut","St","Št","Pi","So","Ne"];
// hľadanie ľudí podľa prezývky alebo celého mena (bez diakritiky, @ na začiatku sa ignoruje, slová v ľubovoľnom poradí)
// aj s preklepmi („matiiinex“ → martinex, hFilter v mobile.js); bez hľadania najprv tí, ktorých sledujem
const findL=q=>{q=q.trim().replace(/^@/,"");
 const L=(q?hFilter(SO.users.filter(u=>!u.fitko),q,u=>u.u+" "+(u.n||"")):SO.users.filter(u=>!u.fitko).sort((a,b)=>iFol(b.id)-iFol(a.id))).slice(0,60);
 if(DB.demo&&!UK_ZAP&&!L.length)return `<div class="card mu sm">V ukážke sa ľudia nehľadajú – prihlás sa vlastným účtom a nájdeš všetkých v appke.</div>`;
 if(L.length)return `<div class="grp">${L.map(u=>urow(u,1)).join("")}</div>`;
 if(SO.ld)return `<div class="card mu sm">Hľadám medzi všetkými používateľmi…</div>`;
 if(SO.err)return `<div class="card mu sm">Server teraz neodpovedá – bezplatný server sa po chvíli nečinnosti prebúdza asi minútu.<button class="btn g" style="width:100%;margin-top:10px" data-a="findZnova">Skúsiť znova</button></div>`;
 return `<div class="card mu sm">${SO.users.length>1?"Nikoho takého nepoznáme. Skús prezývku alebo meno a priezvisko – kamarát musí mať appku aspoň raz otvorenú s účtom.":"Zatiaľ tu nikto ďalší nie je. Pošli kamarátovi appku."}</div>`};
let FQ=""; // text v hľadaní ľudí (prežije obnovu zo servera)

// skopíruje split kamaráta do DB.ex / DB.exc; vráti názov, pod ktorým je u mňa
function kopSplit(u,n){const L=u?.sx?.[n];if(!L?.length)return null;const ex=L.map(e=>e[0]);let m=n;
 if(DB.ex[m]&&JSON.stringify(DB.ex[m])!=JSON.stringify(ex))m=(n+" · "+u.u).slice(0,30);
 DB.ex[m]=ex;DB.exc[m]=Object.fromEntries(L.map(e=>[e[0],{s:e[1]||1,wu:e[2]||0,ds:e[3]||0,...(e[4]?{min:e[4]}:{})}]));return m}

/* ============ OBRAZOVKY ============ */
Object.assign(VIEWS,{
/* profil používateľa (aj môj vlastný – id "me") */
user:id=>{const u=usr(id),me=id=="me";if(!u)return{t:"Profil",h:'<div class="card mu">Profil sa nenašiel.</div>'};
 const mu=me||u.otv||u.fitko,bl=blokL().includes(id),Ps=SO.feed.filter(f=>f.uid==id&&(f.img||u.fitko)),lk=mu?"go":"lockd";
 const tile=f=>`<button class="gt" data-a="go" data-v="post" data-i="${f.id}" style="background:${f.img?`center/cover url(${f.img})`:grad(u.c)}" aria-label="Príspevok">${f.img?"":`<span>${esc(f.txt.slice(0,40))}</span>`}</button>`;
 const pic=`<div class="pfa">${av(u,86)}${me?`<button class="plus" data-a="sheet" data-v="me" data-i="" aria-label="Pridať">${PLUS}</button>`:u.gym&&!u.fitko?'<i class="gd"></i>':""}</div>`;
 const btns=me||u.fitko?"":bl?`<div class="pfb"><button class="btn g" data-a="blok" data-i="${id}">Odblokovať</button></div>`:`<div class="pfb"><button class="btn ${iFol(id)?"g":""}" data-a="fol" data-i="${id}">${iFol(id)?"Sledované ✓":fMe(id)?"Sledovať späť":"Sledovať"}</button><button class="btn g" data-a="go" data-v="chat" data-i="${id}">💬 Napísať správu</button></div>`;
 const priv=me||u.fitko?"":mu?`${u.split?`<div class="lab">Tento týždeň</div><div class="spl">${SPLIT_D.map(d=>{const w=u.split[d]||"Voľno";return `<div class="${w=="Voľno"?"off":""} ${d==WD[TD.getDay()]?"now":""}"><span>${d}</span><b>${w=="Voľno"?"—":esc(w)}</b></div>`}).join("")}</div>`:""}
   ${u.split&&u.sx?`<button class="btn g" style="width:100%;margin-top:10px" data-a="kopTyz" data-i="${id}">⧉ Skopírovať celý týždeň</button>`:""}
   ${u.sx&&Object.keys(u.sx).length?`<div class="lab">Tréningy</div><div class="grp">${Object.entries(u.sx).map(([n,L])=>`<div class="rw"><div style="min-width:0"><b>${esc(n)}</b><div class="mu sm">${esc(L.map(e=>(e[1]>1?e[1]+"× ":"")+e[0]).join(", "))}</div></div><button class="btn g sm" data-a="kopSpl" data-i="${id}|${esc(n)}">Skopírovať</button></div>`).join("")}</div>`:""}
   ${u.tr.length?`<div class="lab">Posledné tréningy</div><div class="grp">${u.tr.map(t=>`<div class="rw"><b>${esc(t[1])}</b><span class="mu sm">${esc(t[0])}</span></div>`).join("")}</div>`:""}`
  :`<div class="card lock">🔒 <div><b>Súkromný účet</b><div class="mu sm">${iFol(id)?`Čaká sa, kým ťa <b>@${esc(u.u)}</b> začne sledovať späť. Potom`:`Sleduj <b>@${esc(u.u)}</b> – keď ťa začne sledovať späť,`} uvidíš split, tréningy, príspevky a koho sleduje. Napísať správu mu môžeš aj teraz.</div></div></div>`;
 return{t:u.fitko?u.n:"@"+u.u,h:`<div class="pf">${pic}<div class="pfs"><div><b>${me?Ps.length:Math.max(Ps.length,u.np||0)}</b><span>príspevky</span></div><button data-a="${lk}" data-v="fl" data-i="${id}:in"><b>${u.nfl}</b><span>sledovatelia</span></button><button data-a="${lk}" data-v="fl" data-i="${id}:out"><b>${u.nfo}</b><span>sleduje</span></button></div></div>
  <div style="margin:10px 2px 12px"><b>${esc(u.fitko?u.n:u.u)}</b>${u.gym&&!u.fitko?` <span class="pill ok">Vo fitku</span>`:""}${!me&&fMe(id)&&!iFol(id)?` <span class="pill wa">Sleduje ťa</span>`:""}${u.fitko?"":`<div class="mu sm">${esc(u.n)}</div>`}${u.note?`<div class="mu sm" style="margin-top:4px">💭 ${esc(u.note)}</div>`:""}</div>
  ${u.fitko?"":statyHTML(me?staty():u.st)}
  ${btns}${priv}<div class="lab">Príspevky</div>${Ps.length?`<div class="gr">${Ps.map(tile).join("")}</div>`:`<div class="card mu">${!mu&&u.np?"Príspevky uvidíš, keď sa budete sledovať navzájom.":"Zatiaľ žiadne príspevky."}</div>`}${me||u.fitko||bl?"":`<button class="lnk" style="display:block;margin:18px auto 0;color:var(--bad)" data-a="blok" data-i="${id}">Zablokovať @${esc(u.u)}</button>`}`}},
/* zoznam sledovateľov / sledovaných – parameter "id:in" alebo "id:out" */
fl:p=>{const[id,k]=p.split(":"),u=usr(id),L=(k=="in"?u.fl:u.fol).map(usr).filter(Boolean);
 return{t:k=="in"?"Sledovatelia":"Sleduje",h:`<div class="grp">${L.map(urow).join("")||'<div class="rw mu">Zatiaľ nikto</div>'}</div>`}},
find:()=>({t:"Nájsť ľudí",after:()=>{if(Date.now()-(SO.tf||0)>3000){SO.tf=Date.now();SO.ld=true;setT("fl",findL(FQ),1);soc("stav")}},   // pri otvorení vždy čerstvý zoznam všetkých ľudí
  h:`<input id="fq" class="srch" placeholder="🔍 Prezývka alebo meno a priezvisko" value="${esc(FQ)}" style="margin-bottom:12px"><div id="fl">${findL(FQ)}</div>`}),
post:id=>({t:"Príspevok",h:postHTML(pst(id))}),
inbox:()=>{const dm=id=>SO.dm[id]||[],cas=u=>dm(u.id).at(-1)?.ts||0, // chaty od najnovšieho, pod nimi kamaráti, s ktorými som ešte nepísal
  V=SO.users.filter(u=>!u.fitko&&!blokL().includes(u.id)&&(iFol(u.id)||dm(u.id).length)).sort((a,b)=>cas(b)-cas(a)),
  zi=u=>!iFol(u.id)&&dm(u.id).length&&!dm(u.id).some(m=>m.m), // žiadosť = píše mi niekto, koho nesledujem a neodpísal som
  L=V.filter(u=>!zi(u)),Z=V.filter(zi),rad=L=>L.map(u=>{u=usr(u.id);const m=dm(u.id).at(-1);return `<button class="rw" data-a="go" data-v="chat" data-i="${u.id}"><span class="row" style="justify-content:flex-start;gap:12px">${av(u,46,true)}<span><b>${esc(u.u)}</b><div class="mu sm">${m?(m.m?"Ty: ":"")+esc(m.t):"Napíš prvú správu"}</div></span></span><span class="mu sm">${m?ago(m.ts):"›"}</span></button>`}).join("");
  return{t:"Správy",h:`${Z.length?`<div class="lab">Žiadosti o správu</div><div class="grp">${rad(Z)}</div><div class="lab">Chaty</div>`:""}<div class="grp">${rad(L)||'<div class="rw mu sm">Zatiaľ žiadne chaty. Nájdi kamaráta a na jeho profile ťukni na Napísať správu.</div>'}</div>
   <button class="btn g" style="width:100%;margin-top:12px" data-a="go" data-v="find" data-i="">🔍 Nájsť ľudí</button>`}},
chat:id=>{const u=usr(id),L=SO.dm[id]||[],cudzi=u&&L.length&&!iFol(id)&&!L.some(m=>m.m);if(!u)return{t:"Správy",h:""};
 return{t:"@"+u.u,end:true,h:`<div class="chat">${L.map(m=>m.p?`<button class="msg ${m.m?"me":"them"}" data-a="go" data-v="post" data-i="${m.p}">${esc(m.t)} ›</button>`:`<div class="msg ${m.m?"me":"them"}">${esc(m.t)}</div>`).join("")||`<p class="mu sm" style="text-align:center">Napíš @${esc(u.u)} prvú správu 👋</p>`}</div>
  ${cudzi?`<div class="card sm"><b>@${esc(u.u)}</b> ti píše prvýkrát. Keď odpíšeš, začnete si písať. <button class="lnk" style="color:var(--bad)" data-a="blok" data-i="${id}">Zablokovať</button></div>`:""}
  ${!blokL().includes(id)?`<div class="row" style="gap:8px;margin-top:12px"><input id="msg" placeholder="Správa…" maxlength="500" data-enter="msg" data-ei="${id}"><button class="btn" data-a="msg" data-i="${id}">Poslať</button></div>`:'<p class="mu sm">Tohto človeka máš zablokovaného.</p>'}`}},
note:()=>({t:"Poznámka",h:`<div class="card"><p class="mu sm" style="margin-top:0">Krátka poznámka sa ukáže nad tvojou fotkou (max. 60 znakov).</p><input id="nte" maxlength="60" value="${esc(DB.me.note||"")}" placeholder="Na čo myslíš?" data-enter="ntsave"><div class="row" style="margin-top:10px"><button class="btn g" data-a="ntdel">Zmazať</button><button class="btn" data-a="ntsave">Zdieľať</button></div></div>`}),
newpost:()=>({t:"Nový príspevok",h:`<label for="npf" id="npv" class="pom npk">${npPrev()}</label><input id="npf" type="file" accept="image/*" hidden>
 <input id="npt" placeholder="Napíš popis…" maxlength="200" style="margin:12px 0 8px"><input id="npw" placeholder="Tréning (napr. Push · Bench 100 kg)" maxlength="40"><button class="btn big" style="width:100%;margin-top:12px" data-a="npub">Zdieľať</button>`})});
const npPrev=()=>NP.img?`<img src="${NP.img}" alt="">`:`<span class="mu" style="font-size:15px;text-align:center">📷<br>Ťukni a vyber fotku</span>`;

/* ============ PANELY ZDOLA (bottom sheet) ============ */
const hdl=t=>`<div class="shh"><i class="hdl" data-a="shx"></i>${t?`<b>${t}</b>`:""}</div>`;
const SHEETS={
 /* komentáre: zoznam · rýchle emoji · políčko na písanie */
 comments:id=>{const f=pst(id);if(!f)return hdl("Komentáre");
  return hdl("Komentáre")+`<div class="shc">${f.cm.map((c,j)=>{const u=usr(c.uid)||{id:"?",n:"?",u:"neznámy",c:COL[0]};return `<div class="cmi"><button class="stb" data-a="go" data-v="user" data-i="${u.id}">${av(u,40,true)}</button><div class="tx"><div class="sm"><b>${esc(u.u)}</b> <span class="mu">${ago(c.ts)}</span></div><div>${esc(c.t)}</div><button class="rp" data-a="reply" data-i="${esc(u.u)}">Odpovedať</button></div><button class="clk" data-a="cml" data-i="${f.id}|${j}" aria-label="Páči sa mi">${I.heart(c.liked,20)}<span>${c.likes||0}</span></button></div>`}).join("")||'<p class="mu" style="text-align:center;margin:30px 0">Zatiaľ žiadne komentáre.<br>Buď prvý!</p>'}</div>
   <div class="emo">${EMO.map(e=>`<button data-a="emo" data-i="${e}">${e}</button>`).join("")}</div>
   <div class="cbar">${av(usr("me"),38)}<div class="cin"><input id="cm" placeholder="Pridaj sa ku konverzácii…" maxlength="200" data-enter="send" data-ei="${f.id}"><button data-a="send" data-i="${f.id}" aria-label="Odoslať">${I.send(22)}</button></div></div>`},
 /* zdieľanie: vzájomní kamaráti v mriežke · hľadanie · systémové zdieľanie */
 share:id=>{const L=SO.users.filter(u=>mutual(u.id)).map(u=>usr(u.id));
  return hdl("")+`${L.length>6?'<div style="padding:0 16px 10px"><input id="shq" class="srch" placeholder="🔍 Hľadať"></div>':""}<div class="shc"><div class="shg">${L.map(u=>`<button class="shu" data-a="shsel" data-i="${u.id}" data-n="${esc(nrm(u.u))}"><span class="stw">${av(u,72)}<i class="ck">✓</i></span><span>${esc(u.u)}</span></button>`).join("")}</div>${L.length?"":'<p class="mu" style="text-align:center">Zdieľať môžeš kamarátom, ktorí sa s tebou sledujú navzájom.</p>'}</div>
   <div class="shgo hide" id="shgo"><button class="btn big" data-a="shsend" data-i="${id}">Poslať</button></div>
   <div class="sha"><button data-a="shsys" data-i="${id}"><i>${I.up}</i>Zdieľať do…</button></div>`},
 /* menu z plusika na mojom profile */
 me:()=>hdl("Pridať")+`<div class="shc"><div class="grp">${row("go","newpost","","＋ Nový príspevok","Fotka a popis")}${row("go","note","","💭 Poznámka",DB.me.note?esc(DB.me.note):"Krátky text nad tvojou fotkou")}<label class="rw" style="cursor:pointer"><div><b>🖼️ Zmeniť profilovú fotku</b><div class="mu sm">Z galérie alebo fotoaparátu</div></div><span class="mu">›</span><input id="avf" type="file" accept="image/*" hidden></label></div></div>`,
 /* zväčšená poznámka; ťuknutie mimo tlačidiel zatvorí */
 note:id=>{const u=usr(id);if(!u)return "";const m=id=="me";
  return `<div class="ntbig">${av(u,96)}<div class="ntb"><span>${esc(u.note)}</span></div><b>${esc(m?"Tvoja poznámka":u.u)}</b>
   <button class="btn g" data-a="go" data-v="${m?"note":"user"}" data-i="${m?"":u.id}">${m?"Upraviť poznámku":"Zobraziť profil"}</button>
   <div class="sm" style="opacity:.7">Ťukni kamkoľvek pre zatvorenie</div></div>`},
 /* zväčšený QR kód na turnikete */
 qr:()=>`<div class="qrbig">${qrV(280)}<b style="font-size:18px;margin-top:14px">${esc(DB.me.name)} · ${esc(DB.me.plan)}</b><div class="sm" style="opacity:.7">${DB.me.code}</div><div class="sm" style="opacity:.7;margin-top:6px">${DB.me.qk?"Kód sa mení každých 30 s – screenshot u kamaráta nefunguje.":"Kód pre recepciu. Po kúpe permanentky v appke ťa pustí aj turniket."}</div><div class="sm" style="opacity:.7;margin-top:18px">Ťukni kamkoľvek pre zatvorenie</div></div>`};
function sheetHTML(){if(!SH||!SHEETS[SH.v])return "";const f=SH.fresh;SH.fresh=false;
 // QR a poznámka sa zväčšia do stredu obrazovky (modal), ostatné vyjdú zdola
 return SH.v=="qr"||SH.v=="note"?`<div class="shb dk ${f?"fin":""}" data-a="shx"></div><div class="modal ${f?"up":""}" data-a="shx">${SHEETS[SH.v](SH.p)}</div>`
  :`<div class="shb ${f?"fin":""}" data-a="shx"></div><div class="sh ${f?"up":""}">${SHEETS[SH.v](SH.p)}</div>`}

/* ============ AKCIE ============ */
const topIs=(v,p)=>{const t=S[tab].at(-1);return mode=="app"&&t.v==v&&(p===undefined||t.p==p)};
const go0=ACT.go,tab0=ACT.tab; // pri navigácii zavri otvorený panel
Object.assign(ACT,{
 go:(s,t)=>{SH=null;go0(s,t);if(SOCV.includes(t.dataset.v))soc("stav")}, // otvorená obrazovka sociálu = čerstvé dáta
 tab:s=>{SH=null;tab0(s);if(s=="home")soc("stav")},
 findZnova:()=>{SO.tf=0;SO.err=false;render()},   // render → after() obrazovky find znova stiahne zoznam
 sheet:(s,t)=>{SH={v:t.dataset.v,p:s,fresh:true,sel:[]};render()},shx:()=>{SH=null;render()},
 // srdiečko sa zmení hneď, server potom pošle presný počet
 like:s=>{const f=pst(s);f.liked=!f.liked;f.likes+=f.liked?1:-1;render();soc("like",{id:s})},
 send:async s=>{const t=val("cm");if(!t)return;$("#cm").value="";await soc("cm",{id:s,t});const c=$(".shc");if(c)c.scrollTop=1e6},
 cml:s=>{const[id,j]=s.split("|"),c=pst(id).cm[j];c.liked=!c.liked;c.likes+=c.liked?1:-1;render();soc("cml",{id,j})},
 reply:s=>{const i=$("#cm");i.value="@"+s+" ";i.focus()},
 emo:s=>{const i=$("#cm");i.value+=s;i.focus()},
 pdel:async s=>{if(!confirm("Zmazať príspevok?"))return;if(await soc("pdel",{id:s})){topIs("post",s)?popN(1):render();toast("Príspevok zmazaný")}},
 fol:async s=>{const was=iFol(s);if(await soc("fol",{id:s})&&!was)toast("Sleduješ @"+usr(s).u+(usr(s).otv?" – vidíš jeho split a tréningy":""))},
 // kopírovanie splitu kamaráta k sebe (Tréningy → Split); rovnaký názov s inými cvikmi dostane jeho prezývku
 kopSpl:s=>{const i=s.indexOf("|"),u=usr(s.slice(0,i)),m=kopSplit(u,s.slice(i+1));if(m){save();toast(`Tréning „${m}“ je v tvojich tréningoch`)}},
 kopTyz:s=>{const u=usr(s);if(!u?.split)return;if(!confirm(`Nastaviť si týždeň ako @${u.u}? Jeho tréningy sa skopírujú a jeho týždeň bude tvoj aktívny split.`))return;
  const mon=new Date(TD);mon.setDate(TD.getDate()-((TD.getDay()+6)%7));
  const dni=SPLIT_D.map(d=>{const w=u.split[d]||"Voľno";return w=="Voľno"?w:kopSplit(u,w)||w});
  Object.assign(DB.rut,{on:true,start:isoOf(mon),days:dni});spPridaj("Týždeň @"+u.u);save();render();toast("Týždeň skopírovaný – pozri Tréningy")},
 blok:async s=>{const u=usr(s),b=blokL().includes(s);if(!b&&!confirm(`Zablokovať @${u.u}? Nebude ti môcť písať ani vidieť tvoj profil a prestanete sa sledovať.`))return;
  if(await soc("blok",{id:s}))toast(b?"Odblokované":"Zablokované")},
 lockd:()=>toast("Zoznam uvidíš, keď sa budete sledovať navzájom"),
 // keď sa správa neodošle (bez internetu), text sa vráti do políčka
 msg:async s=>{const t=val("msg");if(!t.trim())return;$("#msg").value="";if(!await soc("msg",{id:s,t})){const i=$("#msg");if(i&&!i.value)i.value=t}},
 // zdieľanie: výber kamarátov bez prekreslenia (aby nezmizol text v hľadaní)
 shsel:(s,t)=>{t.classList.toggle("on");SH.sel=t.classList.contains("on")?[...SH.sel,s]:SH.sel.filter(x=>x!=s);
  const b=$("#shgo");b.classList.toggle("hide",!SH.sel.length);b.firstElementChild.textContent=SH.sel.length>1?`Poslať (${SH.sel.length})`:"Poslať"},
 shsend:async s=>{const f=pst(s),L=SH.sel;SH=null;render();
  for(const id of L)await soc("msg",{id,t:"📎 Príspevok od @"+usr(f.uid).u,p:s});toast("Odoslané: "+L.map(x=>"@"+usr(x).u).join(", "))},
 shsys:async s=>{const f=pst(s),d={title:"NEXUS",text:f.txt||"Pozri môj tréning v NEXUS"};
  try{if(PL.Share)await PL.Share.share(d);else if(navigator.share)await navigator.share(d);else{await navigator.clipboard.writeText(d.text);toast("Skopírované")}}catch(e){}},
 ntsave:()=>{DB.me.note=val("nte");popN(1);toast(DB.me.note?"Poznámka zdieľaná":"Poznámka zmazaná");soc("profil",prof())},ntdel:()=>{DB.me.note="";popN(1);soc("profil",prof())},
 npub:async()=>{const txt=val("npt");if(!NP.img)return toast("Pridaj fotku");
  if(await soc("post",{txt,w:val("npw"),img:NP.img})){NP={};popN(1);toast("Príspevok zverejnený")}}});
/* Enter v políčku = odoslať (komentár, správa, poznámka) */
root.addEventListener("keydown",e=>{const t=e.target;if(mode=="app"&&e.key=="Enter"&&t.dataset.enter){e.preventDefault();ACT[t.dataset.enter](t.dataset.ei)}});
/* hľadanie: ľudia (Nájsť) a kamaráti v zdieľaní */
root.addEventListener("input",e=>{const t=e.target;if(t.id=="fq"){FQ=t.value;setT("fl",findL(FQ),1)}
 if(t.id=="shq"){const q=nrm(t.value.trim());document.querySelectorAll(".shu").forEach(b=>b.classList.toggle("hide",!b.dataset.n.includes(q)))}});
/* kontrola prezývky pri písaní (úvod ob_u, Nastavenia → Profil pm_u): obsadená = červené políčko + voľné návrhy.
   Server nič neukladá (op prezyvka); bez internetu sa nekontroluje a obsadenú prezývku server pri uložení doplní číslom. */
async function prezKontrola(id){const e=document.getElementById(id),h=document.getElementById(id+"h");if(!e||!h)return null;
 const u=nrm(e.value.trim()).replace(/^@/,""),n=(id=="ob_u"?["ob_n","ob_p"]:["pm_n","pm_p"]).map(val).join(" "),zly=(c,html)=>{e.classList.toggle("zla",c=="zla");e.classList.toggle("okp",c=="okp");h.innerHTML=html};
 if(!u){zly("","");return null}
 if(!/^[a-z0-9._]{3,24}$/.test(u)){zly("zla","Prezývka: 3 – 24 znakov, len písmená bez diakritiky, čísla, bodka a podčiarkovník.");return{volna:false,zla:true}}
 let r=null;try{const x=await fetch(API+"/api/social",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({op:"prezyvka",me:myId(),u,n})});if(x.ok)r=await x.json()}catch(err){}
 if(nrm(e.value.trim()).replace(/^@/,"")!=u)return r;   // medzitým písal ďalej – výsledok už neplatí
 if(!r)zly("","");else if(r.volna)zly("okp",`<span style="color:#30d158">✓ @${esc(u)} je voľná</span>`);
 else zly("zla",`<b style="color:#ff453a">@${esc(u)} už má niekto iný.</b> Vyber si voľnú:<div class="pzn">${r.navrhy.map(x=>`<button data-a="prezPick" data-v="${id}" data-i="${esc(x)}">@${esc(x)}</button>`).join("")}</div>`);
 return r}
let prezT;
root.addEventListener("input",e=>{const t=e.target;if(t.id=="ob_u"||t.id=="pm_u"){clearTimeout(prezT);prezT=setTimeout(()=>prezKontrola(t.id),400)}});
ACT.prezPick=(x,b)=>{const e=document.getElementById(b.dataset.v);if(e){e.value=x;prezKontrola(b.dataset.v)}};
/* výber fotky: profilovka alebo príspevok */
root.addEventListener("change",e=>{if(mode!="app")return;const t=e.target,file=t.files&&t.files[0];if(!file)return;
 if(t.id=="avf")shrink(file,400,d=>{DB.me.img=d;SH=null;render();soc("profil",prof())});
 if(t.id=="npf")shrink(file,1080,d=>{NP.img=d;setT("npv",npPrev(),1)})});
