/* ============================================================
   3b) GYM SOCIÁL – rad používateľov s poznámkami, príspevky,
       profily, sledovanie (follow) a správy.
   Pravidlo súkromia: split, tréningy, zoznam sledovaných a správy
   vidíš iba pri VZÁJOMNOM sledovaní (ty sleduješ jeho a on teba).
   Komentáre, zdieľanie, QR a menu „+“ sú panely, ktoré vyjdú zdola (SH).
   Grafika: vlastné SVG ikony, avatary = farebný kruh s iniciálou.
   ============================================================ */
const MIN=6e4,NOW=Date.now();
/* --- používatelia (v ostrej verzii tabuľka users + follows v Supabase) ---
   fol = koho sleduje · fb = začne ťa sledovať späť, keď ho sleduješ (simulácia) */
DB.users=[
 {id:"tk",n:"Tomáš Kováč",u:"tomas.lifts",c:"#0799a5,#0b3d46",gym:true,note:"Kto ide zajtra na nohy? 🦵",fol:["me","lm","dr"],fb:true,
  split:{Po:"Push",Ut:"Pull",St:"Legs",Št:"Voľno",Pi:"Push",So:"Pull",Ne:"Voľno"},tr:[["Dnes","Push","Bench 100 kg × 3 · 6 cvikov"],["Pondelok","Legs","Drep 140 kg × 5 · 5 cvikov"],["Nedeľa","Pull","Mŕtvy ťah 180 kg × 3 · 6 cvikov"]]},
 {id:"lm",n:"Lucia Mráz",u:"lucia.fit",c:"#5e5ce6,#1c1c3a",gym:true,note:"Leg day 🔥",fol:["tk","ph"],fb:false,
  split:{Po:"Lower",Ut:"Upper",St:"Voľno",Št:"Lower",Pi:"Upper",So:"Voľno",Ne:"Voľno"},tr:[["Dnes","Lower","Hip thrust 120 kg × 8"],["Utorok","Upper","Zhyby 3 × 6"]]},
 {id:"dr",n:"Dávid Rusnák",u:"david_r",c:"#ff9f0a,#3a2a0b",gym:false,note:"Ranný tréning > všetko",fol:["me","tk"],fb:true,
  split:{Po:"Pull",Ut:"Voľno",St:"Push",Št:"Voľno",Pi:"Legs",So:"Voľno",Ne:"Voľno"},tr:[["Dnes","Pull","Zhyby +15 kg × 6"],["Piatok","Legs","Drep 110 kg × 6"]]},
 {id:"ph",n:"Petra Hudecová",u:"petra.runs",c:"#ff375f,#3a0b17",gym:false,note:"",fol:["lm"],fb:true,
  split:{Po:"Beh",Ut:"Full",St:"Beh",Št:"Voľno",Pi:"Full",So:"Beh",Ne:"Voľno"},tr:[["Včera","Beh","10 km · 49:30"],["Utorok","Full","Kettlebell 4 kolá"]]},
 {id:"as",n:"Adam Štefan",u:"adam.stefan",c:"#30d158,#0b3a17",gym:true,note:"Cutting week 3 😮‍💨",fol:["tk"],fb:false,
  split:{Po:"Push",Ut:"Pull",St:"Legs",Št:"Push",Pi:"Pull",So:"Legs",Ne:"Voľno"},tr:[["Dnes","Legs","Leg press 220 kg × 10"]]},
 {id:"nb",n:"Nina Bartošová",u:"nina.b",c:"#64d2ff,#0b2a3a",gym:false,note:"Nový PR v mŕtvom ťahu!",fol:["me"],fb:true,
  split:{Po:"Upper",Ut:"Lower",St:"Voľno",Št:"Upper",Pi:"Lower",So:"Voľno",Ne:"Voľno"},tr:[["Včera","Lower","Mŕtvy ťah 120 kg × 3"]]}];
Object.assign(DB.me,{fol:["tk","lm"],note:"",gym:false});
/* --- príspevky: uid autora, txt popis, w tréning, img/vid médium alebo e emoji, lb = „páči sa to …“ ---
   komentár: {uid, t text, ts čas, likes, liked} */
const C=(uid,t,min,likes=0)=>({uid,t,ts:NOW-min*MIN,likes});
const P=(id,uid,txt,w,e,likes,lb,min,cm=[])=>({id,uid,txt,w,e,likes,lb,cm,sh:0,ts:NOW-min*MIN});
DB.feed=[P("p1","tk","Nový PR na lavičke: 100 kg! 💪 #push","Push · Bench 100 kg","🏋️",14,"lm",12,[C("lm","Brutálne, gratulujem!",10,4),C("dr","Ďalší cieľ 110? 👀",6,2)]),
 P("p2","lm","Leg day hotový, zajtra nechodím 😅","Legs","🔥",23,"tk",60),
 P("p3","dr","Ranný pull pred školou ☀️","Pull · Zhyby +15 kg","☀️",9,"tk",180,[C("tk","Respekt, ja by som nevstal 😅",170,3)]),
 P("p4","as","Príprava jedál na celý týždeň 🍗🍚","","🍱",31,"tk",300),
 P("p5","me","Dnes nohy – drep 120 kg × 5 💪","Legs · Drep 120 kg","🦵",18,"tk",1500,[C("tk","Silné! 🔥",1400,1)]),
 P("p6","nb","Mŕtvy ťah 120 kg × 3 ✅","Lower","⚡",40,"dr",1700),
 P("p7","tk","Pondelok = medzinárodný deň benchu","","📅",27,"dr",2900),
 P("p8","ph","10 km pod 50 minút 🏃‍♀️","Beh · 10 km","🏃‍♀️",52,"lm",3000)];
DB.dm={tk:[{m:0,t:"Ideš dnes večer do fitka?"},{m:1,t:"Jasné, o šiestej 💪"}]};
const REPLY=["Jasné, ideme! 💪","Dnes mám nohy, zajtra?","Haha presne 😂","Koľko teraz dávaš na bench?","Super, vidíme sa vo fitku","🔥🔥"];
const EMO=["❤️","🙌","🔥","👏","💪","😍","😮","😂"];
let NP={},   // rozpracovaný nový príspevok (fotka/video)
    SH=null; // otvorený panel zdola: {v:"comments"|"share"|"me"|"qr", p:parameter, fresh:animovať}

/* --- pomocné funkcie --- */
const usr=id=>id=="me"?{id:"me",n:DB.me.name,u:DB.me.user,c:"#0799a5,#05262a",img:DB.me.img,note:DB.me.note||"",gym:!!DB.me.gym,fol:DB.me.fol}:DB.users.find(u=>u.id==id);
const pst=id=>DB.feed.find(f=>f.id==id);
const grad=c=>`linear-gradient(135deg,${c})`;
const iFol=id=>DB.me.fol.includes(id);                       // ja sledujem jeho
const fMe=id=>!!usr(id)?.fol.includes("me");                 // on sleduje mňa
const mutual=id=>id=="me"||iFol(id)&&fMe(id);                // vzájomné sledovanie
const followers=id=>[...(id!="me"&&iFol(id)?[usr("me")]:[]),...DB.users.filter(u=>u.fol.includes(id))];
const ago=ts=>{const m=Math.floor((Date.now()-ts)/MIN);return m<1?"teraz":m<60?`pred ${m} min`:m<1440?`pred ${Math.floor(m/60)} h`:`pred ${Math.floor(m/1440)} d`};
const byNew=(a,b)=>b.ts-a.ts;
/* avatar: fotka alebo farebný kruh s iniciálou; dot = zelená bodka dole, keď je vo fitku */
const av=(u,s,dot)=>{const a=`<span class="av" style="width:${s}px;height:${s}px;font-size:${Math.round(s*.4)}px;background:${u.img?`center/cover url(${u.img})`:grad(u.c)}">${u.img?"":esc(u.n[0])}</span>`;
 return dot&&u.gym?`<span class="avw">${a}<i class="gd" style="width:${Math.round(s*.3)}px;height:${Math.round(s*.3)}px"></i></span>`:a};
/* vlastné SVG ikony */
const svg=(p,fill="none",col="currentColor",w=26)=>`<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="${fill}" stroke="${col}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const I={heart:(on,w)=>svg('<path d="M12 20s-7.5-4.6-9.4-9.3A5 5 0 0 1 12 6.2a5 5 0 0 1 9.4 4.5C19.5 15.4 12 20 12 20z"/>',on?"#ff3040":"none",on?"#ff3040":"currentColor",w),
 cm:svg('<path d="M20.5 11.5a8.5 8.5 0 0 1-12.4 7.6L3.5 20.5l1.4-4.4a8.5 8.5 0 1 1 15.6-4.6z"/>'),
 send:(w=26)=>svg('<path d="M21.5 2.5L10.5 13.5M21.5 2.5l-7 19-4-8-8-4z"/>',"none","currentColor",w),
 link:svg('<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>'),
 up:svg('<path d="M12 15V3M7 8l5-5 5 5M5 13v7h14v-7"/>')};
// plusko ako SVG – znak „+“ v písme nie je v kruhu presne v strede
const PLUS='<svg viewBox="0 0 24 24" width="62%" height="62%" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
const inboxBtn=()=>`<button class="ib" data-a="go" data-v="inbox" data-i="" aria-label="Správy">${I.send(28)}</button>`;
/* zmenší fotku pred uložením (menej miesta v telefóne) */
function shrink(file,max,cb){const im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(im.src);cb(c.toDataURL("image/jpeg",.82))};im.src=URL.createObjectURL(file)}

/* --- rad používateľov: poznámka nad fotkou, zelená bodka = vo fitku, pri mne plusko --- */
function stories(){const L=[usr("me"),...DB.users.slice().sort((a,b)=>b.gym-a.gym)];
 return `<div class="sto">${L.map(u=>{const m=u.id=="me";return `<div class="st"><div class="stw">
  ${m||u.note?(u.note // klik na poznámku = zväčšená celá poznámka; prázdna moja = písanie novej
   ?`<button class="nt" data-a="sheet" data-v="note" data-i="${u.id}"><span>${esc(u.note)}</span></button>`
   :`<button class="nt ph0" data-a="go" data-v="note" data-i=""><span>Poznámka…</span></button>`):""}
  <button class="stb" data-a="go" data-v="user" data-i="${u.id}" aria-label="Profil ${esc(u.u)}">${av(u,70)}</button>
  ${m?`<button class="plus" data-a="go" data-v="newpost" data-i="" aria-label="Pridať príspevok">${PLUS}</button>`:u.gym?`<i class="gd" title="Práve vo fitku"></i>`:""}
  </div><div class="stn">${m?"Tvoja poznámka":esc(u.u)}</div></div>`}).join("")}</div>`}

/* --- jeden príspevok: profilovka + meno · médium · like/komentár/zdieľanie · popis --- */
function postHTML(f){if(!f)return '<p class="mu">Príspevok už neexistuje.</p>';const u=usr(f.uid)||{id:"?",n:"?",u:"neznámy",c:"#555,#222"},me=f.uid=="me";
 const media=f.img?`<div class="pom" style="background-image:url(${f.img})"></div>`:f.vid?`<div class="pom"><video src="${f.vid}" autoplay muted loop playsinline></video></div>`:`<div class="pom" style="background:${grad(u.c)}">${f.e||"💬"}</div>`;
 const lb=f.lb&&usr(f.lb);
 return `<article class="po"><div class="poh"><button class="stb" data-a="go" data-v="user" data-i="${u.id}">${av(u,38,true)}</button><button class="pon" data-a="go" data-v="user" data-i="${u.id}"><b>${esc(u.u)}</b>${f.w?`<div class="sm mu">🏋️ ${esc(f.w)}</div>`:""}</button>${me?`<button class="pmn" data-a="pdel" data-i="${f.id}" aria-label="Zmazať príspevok">⋯</button>`:""}</div>
 ${media}
 <div class="poa"><button data-a="like" data-i="${f.id}" aria-label="Páči sa mi">${I.heart(f.liked)}<span>${f.likes}</span></button><button data-a="sheet" data-v="comments" data-i="${f.id}" aria-label="Komentáre">${I.cm}<span>${f.cm.length}</span></button><button data-a="sheet" data-v="share" data-i="${f.id}" aria-label="Zdieľať">${I.send()}<span>${f.sh||0}</span></button></div>
 <div class="poc">${f.likes?`<div>Páči sa to ${lb&&f.likes>1?`<b>${esc(lb.u)}</b> a ďalším`:`<b>${f.likes}</b> ľuďom`}</div>`:""}${f.txt?`<div><b>${esc(u.u)}</b> ${esc(f.txt)}</div>`:""}${f.cm.length?`<button class="lnk" data-a="sheet" data-v="comments" data-i="${f.id}">Zobraziť komentáre (${f.cm.length})</button>`:""}<div class="mu sm">${ago(f.ts)}</div></div></article>`}
/* feed na Domove: moje príspevky + tých, ktorých sledujem */
const feedHTML=()=>{const L=DB.feed.filter(f=>f.uid=="me"||iFol(f.uid)).sort(byNew);return L.map(postHTML).join("")||'<div class="card mu">Zatiaľ nič. Sleduj kamarátov z radu hore a uvidíš ich príspevky.</div>'};
const urow=(u,right="›")=>`<button class="rw" data-a="go" data-v="user" data-i="${u.id}"><span class="row" style="justify-content:flex-start;gap:12px">${av(u,42,true)}<span><b>${esc(u.u)}</b><div class="mu sm">${esc(u.n)}${u.gym?" · vo fitku":""}</div></span></span><span class="mu">${right}</span></button>`;
const SPLIT_D=["Po","Ut","St","Št","Pi","So","Ne"];

/* ============ OBRAZOVKY ============ */
Object.assign(VIEWS,{
/* profil používateľa (aj môj vlastný – id "me") */
user:id=>{const u=usr(id),me=id=="me",mu=mutual(id),Ps=DB.feed.filter(f=>f.uid==id).sort(byNew),fr=followers(id),lk=me||mu?"go":"lockd";
 const tile=f=>`<button class="gt" data-a="go" data-v="post" data-i="${f.id}" style="background:${f.img?`center/cover url(${f.img})`:grad(u.c)}" aria-label="Príspevok">${f.vid?`<video src="${f.vid}" muted playsinline></video>`:f.img?"":f.e||"💬"}</button>`;
 // profilovka: pri mne plusko (menu), pri ostatných zelená bodka, keď sú vo fitku
 const pic=`<div class="pfa">${av(u,86)}${me?`<button class="plus" data-a="sheet" data-v="me" data-i="" aria-label="Pridať">${PLUS}</button>`:u.gym?'<i class="gd"></i>':""}</div>`;
 const btns=me?"":`<div class="pfb"><button class="btn ${iFol(id)?"g":""}" data-a="fol" data-i="${id}">${iFol(id)?"Sledované ✓":fMe(id)?"Sledovať späť":"Sledovať"}</button>${mu?`<button class="btn g" data-a="go" data-v="chat" data-i="${id}">Správa</button>`:""}</div>`;
 const priv=me?"":mu?`<div class="lab">Split</div><div class="spl">${SPLIT_D.map(d=>{const w=u.split[d];return `<div class="${w=="Voľno"?"off":""} ${d==WD[TD.getDay()]?"now":""}"><span>${d}</span><b>${w=="Voľno"?"—":esc(w)}</b></div>`}).join("")}</div>
   <div class="lab">Posledné tréningy</div><div class="grp">${u.tr.map(t=>`<div class="rw"><div><b>${esc(t[1])}</b><div class="mu sm">${esc(t[2])}</div></div><span class="mu sm">${esc(t[0])}</span></div>`).join("")}</div>`
  :`<div class="card lock">🔒 <div><b>Súkromné</b><div class="mu sm">${iFol(id)?`Čaká sa, kým ťa @${esc(u.u)} začne sledovať späť.`:`Sleduj @${esc(u.u)}. Keď ťa začne sledovať späť,`} uvidíš split, tréningy, koho sleduje a budete si môcť písať.</div></div></div>`;
 return{t:"@"+u.u,h:`<div class="pf">${pic}<div class="pfs"><div><b>${Ps.length}</b><span>príspevky</span></div><button data-a="${lk}" data-v="fl" data-i="${id}:in"><b>${fr.length}</b><span>sledovatelia</span></button><button data-a="${lk}" data-v="fl" data-i="${id}:out"><b>${u.fol.length}</b><span>sleduje</span></button></div></div>
  <div style="margin:10px 2px 12px"><b>${esc(u.n)}</b>${u.gym?` <span class="pill ok">Vo fitku</span>`:""}${!me&&fMe(id)&&!iFol(id)?` <span class="pill wa">Sleduje ťa</span>`:""}${u.note?`<div class="mu sm" style="margin-top:4px">💭 ${esc(u.note)}</div>`:""}</div>
  ${me?`<div class="card pst3"><div><b>${ST.unit=="kg"?f1(ton()/1000)+" t":f1(ton()*2.2046/2000)+" st"}</b><span>zdvihnuté</span></div><div><b>${f1((5230+HR.dur/60)/60)} h</b><span>cvičenie</span></div><div><b>46</b><span>tréningov</span></div></div>`:""}
  ${btns}${priv}<div class="lab">Príspevky</div>${Ps.length?`<div class="gr">${Ps.map(tile).join("")}</div>`:'<div class="card mu">Zatiaľ žiadne príspevky.</div>'}`}},
/* zoznam sledovateľov / sledovaných – parameter "id:in" alebo "id:out" */
fl:p=>{const[id,k]=p.split(":"),u=usr(id),L=k=="in"?followers(id):u.fol.map(usr).filter(Boolean);
 return{t:k=="in"?"Sledovatelia":"Sleduje",h:`<div class="grp">${L.map(x=>urow(x)).join("")||'<div class="rw mu">Zatiaľ nikto</div>'}</div>`}},
post:id=>({t:"Príspevok",h:postHTML(pst(id))}),
inbox:()=>{const L=DB.users.filter(u=>mutual(u.id)||DB.dm[u.id]);return{t:"Správy",h:`<div class="grp">${L.map(u=>{const m=(DB.dm[u.id]||[]).at(-1);return `<button class="rw" data-a="go" data-v="chat" data-i="${u.id}"><span class="row" style="justify-content:flex-start;gap:12px">${av(u,46,true)}<span><b>${esc(u.u)}</b><div class="mu sm">${m?(m.m?"Ty: ":"")+esc(m.t):"Napíš prvú správu"}</div></span></span><span class="mu">›</span></button>`}).join("")||'<div class="rw mu">Písať si môžeš s kamarátmi, ktorí sa s tebou sledujú navzájom.</div>'}</div>`}},
chat:id=>{const u=usr(id),L=DB.dm[id]||[];
 return{t:"@"+u.u,end:true,h:`<div class="chat">${L.map(m=>m.p?`<button class="msg ${m.m?"me":"them"}" data-a="go" data-v="post" data-i="${m.p}">${esc(m.t)} ›</button>`:`<div class="msg ${m.m?"me":"them"}">${esc(m.t)}</div>`).join("")||`<p class="mu sm" style="text-align:center">Napíš @${esc(u.u)} prvú správu 👋</p>`}</div>
  ${mutual(id)?`<div class="row" style="gap:8px;margin-top:12px"><input id="msg" placeholder="Správa…" data-enter="msg" data-ei="${id}"><button class="btn" data-a="msg" data-i="${id}">Poslať</button></div>`:'<p class="mu sm">Písať si môžete len pri vzájomnom sledovaní.</p>'}`}},
note:()=>({t:"Poznámka",h:`<div class="card"><p class="mu sm" style="margin-top:0">Krátka poznámka sa ukáže nad tvojou fotkou (max. 60 znakov).</p><input id="nte" maxlength="60" value="${esc(DB.me.note||"")}" placeholder="Na čo myslíš?" data-enter="ntsave"><div class="row" style="margin-top:10px"><button class="btn g" data-a="ntdel">Zmazať</button><button class="btn" data-a="ntsave">Zdieľať</button></div></div>`}),
newpost:()=>({t:"Nový príspevok",h:`<label for="npf" id="npv" class="pom npk">${npPrev()}</label><input id="npf" type="file" accept="image/*,video/*" hidden>
 <input id="npt" placeholder="Napíš popis…" maxlength="200" style="margin:12px 0 8px"><input id="npw" placeholder="Tréning (napr. Push · Bench 100 kg)" maxlength="40"><button class="btn big" style="width:100%;margin-top:12px" data-a="npub">Zdieľať</button>`})});
const npPrev=()=>NP.vid?`<video src="${NP.vid}" autoplay muted loop playsinline></video>`:NP.img?`<img src="${NP.img}" alt="">`:`<span class="mu" style="font-size:15px;text-align:center">📷<br>Ťukni a vyber fotku alebo video</span>`;

/* ============ PANELY ZDOLA (bottom sheet) ============ */
const hdl=t=>`<div class="shh"><i class="hdl" data-a="shx"></i>${t?`<b>${t}</b>`:""}</div>`;
const SHEETS={
 /* komentáre: zoznam · rýchle emoji · políčko na písanie */
 comments:id=>{const f=pst(id);if(!f)return hdl("Komentáre");const me=usr("me");
  return hdl("Komentáre")+`<div class="shc">${f.cm.map((c,j)=>{const u=usr(c.uid)||{id:"?",n:"?",u:"neznámy",c:"#555,#222"};return `<div class="cmi"><button class="stb" data-a="go" data-v="user" data-i="${u.id}">${av(u,40,true)}</button><div class="tx"><div class="sm"><b>${esc(u.u)}</b> <span class="mu">${c.ts?ago(c.ts):""}</span></div><div>${esc(c.t)}</div><button class="rp" data-a="reply" data-i="${esc(u.u)}">Odpovedať</button></div><button class="clk" data-a="cml" data-i="${f.id}|${j}" aria-label="Páči sa mi">${I.heart(c.liked,20)}<span>${c.likes||0}</span></button></div>`}).join("")||'<p class="mu" style="text-align:center;margin:30px 0">Zatiaľ žiadne komentáre.<br>Buď prvý!</p>'}</div>
   <div class="emo">${EMO.map(e=>`<button data-a="emo" data-i="${e}">${e}</button>`).join("")}</div>
   <div class="cbar">${av(me,38)}<div class="cin"><input id="cm" placeholder="Pridaj sa ku konverzácii…" maxlength="200" data-enter="send" data-ei="${f.id}"><button data-a="send" data-i="${f.id}" aria-label="Odoslať">${I.send(22)}</button></div></div>`},
 /* zdieľanie: vzájomní kamaráti v mriežke · hľadanie · odkaz / systémové zdieľanie */
 share:id=>{const L=DB.users.filter(u=>mutual(u.id));
  return hdl("")+`<div style="padding:0 16px 10px"><input id="shq" class="srch" placeholder="🔍 Hľadať"></div><div class="shc"><div class="shg">${L.map(u=>`<button class="shu" data-a="shsel" data-i="${u.id}" data-n="${esc((u.u+" "+u.n).toLowerCase())}"><span class="stw">${av(u,72)}<i class="ck">✓</i></span><span>${esc(u.n)}</span></button>`).join("")}</div>${L.length?"":'<p class="mu" style="text-align:center">Zdieľať môžeš kamarátom, ktorí sa s tebou sledujú navzájom.</p>'}</div>
   <div class="shgo hide" id="shgo"><button class="btn big" data-a="shsend" data-i="${id}">Poslať</button></div>
   <div class="sha"><button data-a="shlink" data-i="${id}"><i>${I.link}</i>Kopírovať odkaz</button><button data-a="shsys" data-i="${id}"><i>${I.up}</i>Zdieľať do…</button></div>`},
 /* menu z plusika na mojom profile */
 me:()=>hdl("Pridať")+`<div class="shc"><div class="grp">${row("go","newpost","","＋ Nový príspevok","Fotka, video alebo text")}${row("go","note","","💭 Poznámka",DB.me.note?esc(DB.me.note):"Krátky text nad tvojou fotkou")}<label class="rw" style="cursor:pointer"><div><b>🖼️ Zmeniť profilovú fotku</b><div class="mu sm">Z galérie alebo fotoaparátu</div></div><span class="mu">›</span><input id="avf" type="file" accept="image/*" hidden></label></div></div>`,
 /* zväčšená poznámka – celý text, aj keď je dlhá; ťuknutie mimo tlačidiel zatvorí */
 note:id=>{const u=usr(id);if(!u)return "";const m=id=="me";
  return `<div class="ntbig">${av(u,96)}<div class="ntb"><span>${esc(u.note)}</span></div><b>${esc(m?"Tvoja poznámka":u.u)}</b>
   <button class="btn g" data-a="go" data-v="${m?"note":"user"}" data-i="${m?"":u.id}">${m?"Upraviť poznámku":"Zobraziť profil"}</button>
   <div class="sm" style="opacity:.7">Ťukni kamkoľvek pre zatvorenie</div></div>`},
 /* zväčšený QR kód na turnikete */
 qr:()=>`<div class="qrbig">${qr(DB.me.code).replace('width="190" height="190"','width="280" height="280"')}<b style="font-size:18px;margin-top:14px">${esc(DB.me.name)} · ${esc(DB.me.plan)}</b><div class="sm" style="opacity:.7">${DB.me.code}</div><div class="sm" style="opacity:.7;margin-top:18px">Ťukni kamkoľvek pre zatvorenie</div></div>`};
function sheetHTML(){if(!SH||!SHEETS[SH.v])return "";const f=SH.fresh;SH.fresh=false;
 // QR a poznámka sa zväčšia do stredu obrazovky (modal), ostatné vyjdú zdola
 return SH.v=="qr"||SH.v=="note"?`<div class="shb dk ${f?"fin":""}" data-a="shx"></div><div class="modal ${f?"up":""}" data-a="shx">${SHEETS[SH.v](SH.p)}</div>`
  :`<div class="shb ${f?"fin":""}" data-a="shx"></div><div class="sh ${f?"up":""}">${SHEETS[SH.v](SH.p)}</div>`}

/* ============ AKCIE ============ */
const topIs=(v,p)=>{const t=S[tab].at(-1);return mode=="app"&&t.v==v&&(p===undefined||t.p==p)};
const sharedUrl=id=>"https://forma.example/p/"+id;
const go0=ACT.go,tab0=ACT.tab; // pri navigácii zavri otvorený panel
Object.assign(ACT,{
 go:(s,t)=>{SH=null;go0(s,t)},tab:s=>{SH=null;tab0(s)},
 sheet:(s,t)=>{SH={v:t.dataset.v,p:s,fresh:true,sel:[]};render()},shx:()=>{SH=null;render()},
 like:s=>{const f=pst(s);f.liked=!f.liked;f.likes+=f.liked?1:-1;render()},
 send:s=>{const t=val("cm");if(!t)return;pst(s).cm.push({uid:"me",t,ts:Date.now(),likes:0});render();const c=$(".shc");if(c)c.scrollTop=1e6},
 cml:s=>{const[pid,j]=s.split("|"),c=pst(pid).cm[j];c.liked=!c.liked;c.likes=(c.likes||0)+(c.liked?1:-1);render()},
 reply:s=>{const i=$("#cm");i.value="@"+s+" ";i.focus()},
 emo:s=>{const i=$("#cm");i.value+=s;i.focus()},
 pdel:s=>{if(!confirm("Zmazať tento príspevok?"))return;DB.feed=DB.feed.filter(f=>f.id!=s);topIs("post",s)?popN(1):render();toast("Príspevok zmazaný")},
 fol:s=>{const u=usr(s);if(iFol(s)){DB.me.fol=DB.me.fol.filter(x=>x!=s);render();return}
  DB.me.fol.push(s);render();toast("Sleduješ @"+u.u);
  if(u.fb&&!fMe(s))setTimeout(()=>{if(!iFol(s))return;u.fol.push("me");if(topIs("user",s))render();toast(`@${u.u} ťa začal(a) sledovať späť – vidíš jeho split a tréningy`)},2500)},
 lockd:()=>toast("Zoznam uvidíš, keď sa budete sledovať navzájom"),
 msg:s=>{const t=val("msg");if(!t)return;(DB.dm[s]??=[]).push({m:1,t});render();
  setTimeout(()=>{DB.dm[s].push({m:0,t:REPLY[Math.floor(Math.random()*REPLY.length)]});topIs("chat",s)?render():toast("Nová správa od @"+usr(s).u)},1500)},
 // zdieľanie: výber kamarátov bez prekreslenia (aby nezmizol text v hľadaní)
 shsel:(s,t)=>{t.classList.toggle("on");SH.sel=t.classList.contains("on")?[...SH.sel,s]:SH.sel.filter(x=>x!=s);
  const b=$("#shgo");b.classList.toggle("hide",!SH.sel.length);b.firstElementChild.textContent=SH.sel.length>1?`Poslať (${SH.sel.length})`:"Poslať"},
 shsend:s=>{const f=pst(s),L=SH.sel;L.forEach(uid=>(DB.dm[uid]??=[]).push({m:1,t:"📎 Príspevok od @"+usr(f.uid).u,p:s}));f.sh=(f.sh||0)+L.length;SH=null;render();toast("Odoslané: "+L.map(x=>"@"+usr(x).u).join(", "))},
 shlink:async s=>{try{await navigator.clipboard.writeText(sharedUrl(s));toast("Odkaz skopírovaný")}catch(e){toast("Odkaz: "+sharedUrl(s))}},
 shsys:async s=>{const f=pst(s),d={title:"FORMA",text:f.txt||"Pozri môj tréning",url:sharedUrl(s)};
  try{if(PL.Share)await PL.Share.share(d);else if(navigator.share)await navigator.share(d);else return ACT.shlink(s)}catch(e){}},
 ntsave:()=>{DB.me.note=val("nte");popN(1);toast(DB.me.note?"Poznámka zdieľaná":"Poznámka zmazaná")},ntdel:()=>{DB.me.note="";popN(1)},
 npub:()=>{const txt=val("npt");if(!NP.img&&!NP.vid&&!txt)return toast("Pridaj fotku, video alebo popis");
  DB.feed.unshift({id:"p"+Date.now(),uid:"me",txt,w:val("npw"),img:NP.img,vid:NP.vid,e:"💬",likes:0,cm:[],sh:0,ts:Date.now()});NP={};popN(1);toast("Príspevok zverejnený")}});
/* Enter v políčku = odoslať (komentár, správa, poznámka) */
root.addEventListener("keydown",e=>{const t=e.target;if(mode=="app"&&e.key=="Enter"&&t.dataset.enter){e.preventDefault();ACT[t.dataset.enter](t.dataset.ei)}});
/* hľadanie v zdieľaní – len skryje/ukáže kamarátov */
root.addEventListener("input",e=>{if(e.target.id!="shq")return;const q=e.target.value.toLowerCase().trim();document.querySelectorAll(".shu").forEach(b=>b.classList.toggle("hide",!b.dataset.n.includes(q)))});
/* výber fotky/videa */
root.addEventListener("change",e=>{if(mode!="app")return;const t=e.target,file=t.files&&t.files[0];if(!file)return;
 if(t.id=="avf")shrink(file,400,d=>{DB.me.img=d;SH=null;render();toast("Profilová fotka zmenená")});
 if(t.id=="npf"){NP={};if(file.type.startsWith("video"))NP.vid=URL.createObjectURL(file);else return shrink(file,1080,d=>{NP.img=d;setT("npv",npPrev(),1)});setT("npv",npPrev(),1)}});
