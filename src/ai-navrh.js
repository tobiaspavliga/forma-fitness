/* ============================================================
   AI NÁVRH JEDLA – Strava / Domov → ＋ → okrúhle tlačidlo AI
   Zadáš kalórie alebo „Doplniť voľné“ (čo ti dnes ostáva z kalórií a makier) a AI navrhne jedno jedlo
   k času dňa (raňajky, obed, večera, po tréningu) so surovinami v gramoch a postupom prípravy.
   Reštaurácia: odfotíš alebo vyberieš fotku jedálneho lístka a AI z neho vyberie jedlo, ktoré najlepšie sedí do cieľa.
   Server: POST /api/navrh-ai a /api/menu-ai (server/ai-navrh.js). Načíta sa po strava.js a ai-plan.js.
   ============================================================ */
const AIN={m:"",rez:"vol",kcal:"",po:false,st:"",res:null,msg:"",videl:[],mres:null};
const AIN_REZ=["Doplniť voľné","Vlastné kcal"];
// čo ostáva z dnešného cieľa (kalórie aj so spálenými)
function ainVolne(){const e=x=>Math.round(sum(x)),z=x=>Math.max(0,Math.round(x));
 return{kcal:Math.round(DB.goal.kcal+burn())-e("k"),p:z(DB.goal.p-e("p")),s:z(DB.goal.c-e("s")),f:z(DB.goal.f-e("f"))}}
// cieľ jedla: voľné, alebo zadané kcal rozdelené v pomere denných makier
function ainCiel(){if(AIN.rez=="vol")return ainVolne();
 const k=Math.round(+AIN.kcal||0),g=DB.goal,q=g.kcal>0?k/g.kcal:0;
 return{kcal:k,p:Math.round(g.p*q),s:Math.round(g.c*q),f:Math.round(g.f*q)}}
// zadané kcal si zapamätá aj pri prekreslení
const ainK=()=>{const e=document.getElementById("aink");if(e)AIN.kcal=e.value.trim();const n=document.getElementById("ainp");if(n)AIN.pozn=n.value.trim().slice(0,200)};
// poznámka pre AI (napr. „aj s prílohou“, „bez rýb“) – vo formulári aj pri výsledku
const ainPoznHTML=()=>`<input id="ainp" class="ainp" maxlength="200" value="${esc(AIN.pozn||"")}" placeholder="Poznámka pre AI, napr. aj s prílohou" aria-label="Poznámka pre AI">`;
/* „Po tréningu“: dnes zapísaný tréning a od jeho konca prešli najviac 3 hodiny (DB.tren[].t = [začiatok, koniec]).
   Tréning bez času (import, ručne odškrtnutý deň) → zapnuté celý deň; prebiehajúci tréning sa ešte neráta. */
const AIN_OKNO=3*36e5;
function ainPoTr(){const k=isoOf(TD),T=(DB.tren||[]).filter(t=>t.d==k&&Array.isArray(t.t)&&t.t[1]);
 if(T.length){const h=Date.now()-Math.max(...T.map(t=>t.t[1]));return h>=0&&h<=AIN_OKNO}
 return !!DB.done[k]&&!DB.wo}
// možnosti z odpovede servera (starší server vracal jedno jedlo)
const ainMoz=R=>R?.moznosti?.length?R.moznosti:R?.nazov?[R]:[];
const ainMak=c=>`B ${c.p} g · S ${c.s} g · T ${c.f} g`;

/* dlhé čakanie: po 12 s text, že sa server prebúdza (Render po nečinnosti štartuje ~1 min); po 2 min zrušiť s chybou */
const AIN_LIMIT=120000;
function ainCakaj(st){AIN.pomaly=false;setTimeout(()=>{if(AIN.st==st&&S[tab].at(-1)?.v=="aiJedlo"){AIN.pomaly=true;render()}},12000)}
const ainSig=()=>typeof AbortSignal!="undefined"&&AbortSignal.timeout?AbortSignal.timeout(AIN_LIMIT):undefined;
const ainChyba=e=>e.name=="TimeoutError"||e.name=="AbortError"?"AI neodpovedala včas. Skús to znova.":e.message=="Failed to fetch"?"Server nie je dostupný. Skontroluj internet.":e.message;
async function ainGen(ine){const c=ainCiel();
 if(ine&&AIN.res)AIN.videl=[...AIN.videl,...ainMoz(AIN.res).map(m=>m.nazov)].slice(-12);else if(!ine)AIN.videl=[];
 AIN.st="load";AIN.msg="";ainCakaj("load");render();
 try{const r=await fetch(API+"/api/navrh-ai",{method:"POST",signal:ainSig(),headers:{"Content-Type":"application/json"},
   body:JSON.stringify({jedlo:AIN.m,...c,poTreningu:AIN.po,jazyk:ST.lang||"SK",hodina:new Date().getHours(),vylucit:AIN.videl,pozn:AIN.pozn||""})});
  let d;try{d=await r.json()}catch(e){throw new Error("AI server neodpovedá – skús to o chvíľu.")}
  if(!r.ok)throw new Error(d.error||"Chyba servera");AIN.res=d;AIN.st="ok"}
 catch(e){AIN.st="err";AIN.msg=ainChyba(e)}
 if(S[tab].at(-1)?.v=="aiJedlo")render()}

/* ---------- menu reštaurácie: fotky → AI vyberie jedlo ---------- */
// fotka lístka: kratšia strana max. 1280 px, dlhšia max. 2400 px – text ostane čitateľný
const ainZmensi=f=>new Promise(ok=>{const im=new Image(),u=URL.createObjectURL(f);im.onerror=()=>ok(null);
 im.onload=()=>{const k=Math.min(1,1280/Math.min(im.width,im.height),2400/Math.max(im.width,im.height)),c=document.createElement("canvas");
  c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);c.getContext("2d").drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL("image/jpeg",.82).split(",")[1])};im.src=u});
function ainMenuVyber(kam){const i=document.createElement("input");i.type="file";i.accept="image/*";
 if(kam=="cam")i.setAttribute("capture","environment");else i.multiple=true;
 i.onchange=async()=>{const F=[...i.files].slice(0,4);if(!F.length)return;const imgs=(await Promise.all(F.map(ainZmensi))).filter(Boolean);if(imgs.length)ainMenu(imgs)};i.click()}
async function ainMenu(imgs){const c=ainCiel();AIN.st="mload";AIN.msg="";ainCakaj("mload");render();
 try{const r=await fetch(API+"/api/menu-ai",{method:"POST",signal:ainSig(),headers:{"Content-Type":"application/json"},
   body:JSON.stringify({imgs,jedlo:AIN.m,...c,poTreningu:AIN.po,jazyk:ST.lang||"SK",pozn:AIN.pozn||""})});
  let d;try{d=await r.json()}catch(e){throw new Error("AI server neodpovedá – skús to o chvíľu.")}
  if(!r.ok)throw new Error(d.error||"Chyba servera");AIN.mres=d;AIN.st="mok"}
 catch(e){AIN.st="err";AIN.msg=ainChyba(e)}
 if(S[tab].at(-1)?.v=="aiJedlo")render()}
const ainTiles=(t,c)=>`<div class="ainmk">${[["kcal",t.kcal,c.kcal,""],["Bielkoviny",t.p,c.p," g"],["Sacharidy",t.s,c.s," g"],["Tuky",t.f,c.f," g"]].map(([l,v,ci,u])=>
 `<div><b>${v}${u}</b><span>${l}</span><i>/ ${ci}${u}</i></div>`).join("")}</div>`;
function ainMenuHTML(){const R=AIN.mres,N=R.najlepsie;
 return`<div class="lab">Najlepšie pre teba</div>
  <h2 class="ainn">${esc(N.nazov)}</h2><div class="mu sm ainm">${[N.cena,R.jedlo,R.poTreningu?"po tréningu":"",R.demo?"ukážka bez AI":""].filter(Boolean).map(esc).join(" · ")}</div>
  ${ainTiles(N,R.ciel)}${N.uprava?`<div class="card ainu">💡 ${esc(N.uprava)}</div>`:""}
  <button class="btn big" style="width:100%;margin-top:12px" data-a="ainMZapis" data-i="0">＋ Zapísať do: ${esc(R.jedlo)}</button>
  ${R.dalsie.length?`<div class="lab">Ďalšie možnosti</div><div class="grp">${R.dalsie.map((x,i)=>`<div class="rw ainalt"><div><b>${esc(x.nazov)}</b><div class="mu sm">${x.kcal} kcal · ${ainMak(x)}${x.cena?" · "+esc(x.cena):""}</div>${x.uprava?`<div class="mu sm">💡 ${esc(x.uprava)}</div>`:""}</div><button class="cam" data-a="ainMZapis" data-i="${i+1}" aria-label="Zapísať">＋</button></div>`).join("")}</div>`:""}
  <div class="ainb"><button class="btn g" data-a="ainMenu" data-i="cam">📷 Iné menu</button><button class="btn g" data-a="ainNovy">Zmeniť zadanie</button></div>
  <button class="btn g" style="width:100%;margin-top:8px" data-a="ainZavri">Zavrieť</button>`}

VIEWS.aiJedlo=()=>{const R=AIN.res,T="AI jedlo",X=`<button class="btn g ainx" data-a="ainZavri" aria-label="Zavrieť">✕</button>`;
 if(AIN.st=="load")return{t:T,r:X,h:`<div class="card aiload"><i class="aispin"></i><b>AI hľadá jedlo do tvojich makier…</b>${AIN.pomaly?'<span class="mu sm">Server sa prebúdza, môže to trvať do minúty.</span>':""}</div>`};
 if(AIN.st=="mload")return{t:T,r:X,h:`<div class="card aiload"><i class="aispin"></i><b>AI číta menu…</b>${AIN.pomaly?'<span class="mu sm">Server sa prebúdza, môže to trvať do minúty.</span>':""}</div>`};
 if(AIN.st=="mok"&&AIN.mres)return{t:T,r:X,h:ainMenuHTML()};
 // výsledok: 3 možnosti – ťuk otvorí detail so surovinami a postupom (VIEWS.aiJedloD)
 if(AIN.st=="ok"&&R){const M=ainMoz(R);
  return{t:T,r:X,h:`<div class="lab">${esc(R.jedlo)}${R.poTreningu?" · po tréningu":""}${R.demo?" · bez AI":""}</div>
  <div class="grp">${M.map((m,i)=>`<button class="rw ainopt" data-a="ainVyb" data-i="${i}"><div><b>${esc(m.nazov)}</b><div class="mu sm">⏱ ${m.cas_min} min · ${m.spolu.kcal} kcal · ${ainMak(m.spolu)}</div></div><span class="chev2" aria-hidden="true">›</span></button>`).join("")}</div>
  <div style="margin-top:12px">${ainPoznHTML()}</div>
  <div class="ainb"><button class="btn g" data-a="ainIne">↻ Iné jedlá</button><button class="btn g" data-a="ainNovy">Zmeniť zadanie</button></div>
  <button class="btn g" style="width:100%;margin-top:8px" data-a="ainZavri">Zavrieť</button>`}}
 const c=ainCiel(),malo=AIN.rez=="vol"&&c.kcal<150;
 return{t:T,h:`${AIN.st=="err"?`<div class="card warn"><b>Nepodarilo sa</b><div class="mu sm">${esc(AIN.msg)}</div></div>`:""}
  <div class="lab">Jedlo</div><div class="chips">${MEALS.map(m=>`<button class="btn ${m==AIN.m?"":"g"}" data-a="ainM" data-i="${m}">${m}</button>`).join("")}</div>
  <div class="lab">Kalórie</div>${seg("ainRez","",AIN_REZ,AIN_REZ[AIN.rez=="vol"?0:1])}
  ${AIN.rez=="vol"?`<div class="card ainc"><b>${malo?"Na dnes už nemáš voľné kalórie":c.kcal+" kcal"}</b>${malo?"":`<span>${ainMak(c)}</span>`}</div>`
   :`<div class="aink"><input id="aink" type="number" inputmode="numeric" min="100" max="2500" placeholder="600" value="${esc(AIN.kcal)}" aria-label="Kalórie jedla"><span>kcal</span></div>`}
  <div class="chips" style="margin-top:12px"><button class="btn ${AIN.po?"":"g"}" data-a="ainPo">💪 Po tréningu</button></div>
  ${ainPoznHTML()}
  <button class="btn big" style="width:100%;margin-top:6px" data-a="ainGo"${malo?" disabled":""}>✨ Navrhnúť jedlo</button>
  <div class="lab">Reštaurácia</div><div class="ainb" style="margin-top:0"><button class="btn g" data-a="ainMenu" data-i="cam"${malo?" disabled":""}>📷 Odfotiť menu</button><button class="btn g" data-a="ainMenu" data-i="gal"${malo?" disabled":""}>🖼️ Fotka menu</button></div>`}};

// detail vybranej možnosti: makrá, suroviny, postup, zápis
VIEWS.aiJedloD=i=>{const R=AIN.res,m=ainMoz(R)[+i],X=`<button class="btn g ainx" data-a="ainZavri" aria-label="Zavrieť">✕</button>`;
 if(!m)return{t:"AI jedlo",h:""};const t=m.spolu,c=R.ciel;
 return{t:"AI jedlo",r:X,h:`
  <h2 class="ainn">${esc(m.nazov)}</h2>
  <div class="mu sm ainm">⏱ ${m.cas_min} min · ${esc(R.jedlo)}${R.poTreningu?" · po tréningu":""}${R.demo?" · bez AI":""}</div>
  ${ainTiles(t,c)}
  <div class="lab">Suroviny</div><div class="grp">${m.suroviny.map(x=>`<div class="rw"><span>${esc(x.n)}</span><b>${x.g} g</b></div>`).join("")}</div>
  <div class="lab">Postup</div><div class="card"><ol class="ainol">${m.postup.map(p=>`<li>${esc(p)}</li>`).join("")}</ol></div>
  <button class="btn big" style="width:100%;margin-top:14px" data-a="ainZapis" data-i="${+i}">＋ Zapísať do: ${esc(R.jedlo)}</button>
  <button class="btn g" style="width:100%;margin-top:8px" data-a="back">‹ Ostatné možnosti</button>`}};

Object.assign(ACT,{
 // AI jedlo: jedlo dňa podľa času, „Po tréningu“ sa zapne samo (ainPoTr)
 ainOtvor:m=>{SH=null;if(API)fetch(API+"/api/health").catch(()=>{}); /* zobudí server na Renderi, kým sa vypĺňa zadanie */Object.assign(AIN,{m:m||mealNow(),po:ainPoTr(),st:"",res:null,msg:"",videl:[]});
  S[tab].push({v:"aiJedlo",bt:curT});render("push")},
 ainM:m=>{ainK();AIN.m=m;render()},
 ainRez:x=>{ainK();AIN.rez=x==AIN_REZ[0]?"vol":"vl";render()},
 ainPo:()=>{ainK();AIN.po=!AIN.po;render()},
 ainGo:()=>{ainK();if(AIN.rez=="vl"){if(!(+AIN.kcal>=100))return toast("Zadaj kalórie (aspoň 100)")}ainGen(false)},
 ainIne:()=>{ainK();ainGen(true)},
 // zavrieť AI jedlo (aj počas načítania – neskorá odpoveď sa už neukáže)
 ainZavri:()=>{AIN.st="";AIN.res=null;AIN.mres=null;const st=S[tab];let n=0;while(st.length-n>1&&/^aiJedlo/.test(st.at(-1-n).v))n++;if(n)popN(n)},
 ainVyb:i=>{S[tab].push({v:"aiJedloD",p:+i,bt:"AI jedlo"});render("push")},
 ainNovy:()=>{AIN.st="";AIN.res=null;AIN.mres=null;render()},
 ainMenu:x=>{ainK();if(AIN.rez=="vl"&&!(+AIN.kcal>=100))return toast("Zadaj kalórie (aspoň 100)");ainMenuVyber(x)},
 ainMZapis:i=>{const R=AIN.mres,x=i==0?R?.najlepsie:R?.dalsie[i-1];if(!x)return;
  (DB.fm[R.jedlo]??=[]).push(entry({n:x.nazov,e:"🍽️",u:"porcia",k:x.kcal,p:x.p,s:x.s,f:x.f},0,1));
  save();toast("Zapísané: "+x.nazov);AIN.st="";AIN.mres=null;popN(1)},
 ainZapis:i=>{const R=AIN.res,m=ainMoz(R)[+i||0];if(!m)return;const g=m.suroviny.reduce((a,x)=>a+x.g,0)||1,t=m.spolu,q=100/g;
  (DB.fm[R.jedlo]??=[]).push(entry({n:m.nazov,e:"✨",k:t.kcal*q,p:t.p*q,s:t.s*q,f:t.f*q},g));
  save();toast("Zapísané: "+m.nazov);ACT.ainZavri()}
});

/* späť v AI jedle: len šípka bez textu („‹ Pridať: …“ bol zbytočný) – V.si v mobile.js */
const ainLenSipka=f=>(...a)=>({...f(...a),si:1});VIEWS.aiJedlo=ainLenSipka(VIEWS.aiJedlo);VIEWS.aiJedloD=ainLenSipka(VIEWS.aiJedloD);
