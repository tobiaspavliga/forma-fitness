/* ============================================================
   AI NÁVRH JEDLA – Strava / Domov → ＋ → okrúhle tlačidlo AI
   Zadáš kalórie alebo „Doplniť voľné“ (čo ti dnes ostáva z kalórií a makier) a AI navrhne jedno jedlo
   k času dňa (raňajky, obed, večera, po tréningu) so surovinami v gramoch a postupom prípravy.
   Server: POST /api/navrh-ai (server/ai-navrh.js). Načíta sa po strava.js a ai-plan.js.
   ============================================================ */
const AIN={m:"",rez:"vol",kcal:"",po:false,st:"",res:null,msg:"",videl:[]};
const AIN_REZ=["Doplniť voľné","Vlastné kcal"];
// čo ostáva z dnešného cieľa (kalórie aj so spálenými)
function ainVolne(){const e=x=>Math.round(sum(x)),z=x=>Math.max(0,Math.round(x));
 return{kcal:Math.round(DB.goal.kcal+burn())-e("k"),p:z(DB.goal.p-e("p")),s:z(DB.goal.c-e("s")),f:z(DB.goal.f-e("f"))}}
// cieľ jedla: voľné, alebo zadané kcal rozdelené v pomere denných makier
function ainCiel(){if(AIN.rez=="vol")return ainVolne();
 const k=Math.round(+AIN.kcal||0),g=DB.goal,q=g.kcal>0?k/g.kcal:0;
 return{kcal:k,p:Math.round(g.p*q),s:Math.round(g.c*q),f:Math.round(g.f*q)}}
// zadané kcal si zapamätá aj pri prekreslení
const ainK=()=>{const e=document.getElementById("aink");if(e)AIN.kcal=e.value.trim()};
const ainMak=c=>`B ${c.p} g · S ${c.s} g · T ${c.f} g`;

async function ainGen(ine){const c=ainCiel();
 if(ine&&AIN.res)AIN.videl=[...AIN.videl,AIN.res.nazov].slice(-10);else if(!ine)AIN.videl=[];
 AIN.st="load";AIN.msg="";render();
 try{const r=await fetch(API+"/api/navrh-ai",{method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({jedlo:AIN.m,...c,poTreningu:AIN.po,jazyk:ST.lang||"SK",hodina:new Date().getHours(),vylucit:AIN.videl})});
  let d;try{d=await r.json()}catch(e){throw new Error("AI server neodpovedá – skús to o chvíľu.")}
  if(!r.ok)throw new Error(d.error||"Chyba servera");AIN.res=d;AIN.st="ok"}
 catch(e){AIN.st="err";AIN.msg=e.message=="Failed to fetch"?"Server nie je dostupný. Skontroluj internet.":e.message}
 if(S[tab].at(-1)?.v=="aiJedlo")render()}

VIEWS.aiJedlo=()=>{const R=AIN.res,T="AI jedlo";
 if(AIN.st=="load")return{t:T,h:`<div class="card aiload"><i class="aispin"></i><b>AI hľadá jedlo do tvojich makier…</b></div>`};
 if(AIN.st=="ok"&&R){const t=R.spolu,c=R.ciel;
  return{t:T,h:`
  <h2 class="ainn">${esc(R.nazov)}</h2>
  <div class="mu sm ainm">⏱ ${R.cas_min} min · ${esc(R.jedlo)}${R.poTreningu?" · po tréningu":""}${R.demo?" · bez AI":""}</div>
  <div class="ainmk">${[["kcal",t.kcal,c.kcal,""],["Bielkoviny",t.p,c.p," g"],["Sacharidy",t.s,c.s," g"],["Tuky",t.f,c.f," g"]].map(([l,v,ci,u])=>
   `<div><b>${v}${u}</b><span>${l}</span><i>/ ${ci}${u}</i></div>`).join("")}</div>
  <div class="lab">Suroviny</div><div class="grp">${R.suroviny.map(x=>`<div class="rw"><span>${esc(x.n)}</span><b>${x.g} g</b></div>`).join("")}</div>
  <div class="lab">Postup</div><div class="card"><ol class="ainol">${R.postup.map(p=>`<li>${esc(p)}</li>`).join("")}</ol></div>
  <button class="btn big" style="width:100%;margin-top:14px" data-a="ainZapis">＋ Zapísať do: ${esc(R.jedlo)}</button>
  <div class="ainb"><button class="btn g" data-a="ainIne">↻ Iné jedlo</button><button class="btn g" data-a="ainNovy">Zmeniť zadanie</button></div>`}}
 const c=ainCiel(),malo=AIN.rez=="vol"&&c.kcal<150;
 return{t:T,h:`${AIN.st=="err"?`<div class="card warn"><b>Nepodarilo sa</b><div class="mu sm">${esc(AIN.msg)}</div></div>`:""}
  <div class="lab">Jedlo</div><div class="chips">${MEALS.map(m=>`<button class="btn ${m==AIN.m?"":"g"}" data-a="ainM" data-i="${m}">${m}</button>`).join("")}</div>
  <div class="lab">Kalórie</div>${seg("ainRez","",AIN_REZ,AIN_REZ[AIN.rez=="vol"?0:1])}
  ${AIN.rez=="vol"?`<div class="card ainc"><b>${malo?"Na dnes už nemáš voľné kalórie":c.kcal+" kcal"}</b>${malo?"":`<span>${ainMak(c)}</span>`}</div>`
   :`<div class="aink"><input id="aink" type="number" inputmode="numeric" min="100" max="2500" placeholder="600" value="${esc(AIN.kcal)}" aria-label="Kalórie jedla"><span>kcal</span></div>`}
  <div class="chips" style="margin-top:12px"><button class="btn ${AIN.po?"":"g"}" data-a="ainPo">💪 Po tréningu</button></div>
  <button class="btn big" style="width:100%;margin-top:6px" data-a="ainGo"${malo?" disabled":""}>✨ Navrhnúť jedlo</button>`}};

Object.assign(ACT,{
 // ＋ → AI: jedlo podľa času, po tréningu, keď je dnes odcvičené
 ainOtvor:m=>{SH=null;Object.assign(AIN,{m:m||mealNow(),po:!!DB.done[isoOf(TD)]&&m!="Druhá večera",st:"",res:null,msg:"",videl:[]});
  S[tab].push({v:"aiJedlo",bt:curT});render("push")},
 ainM:m=>{ainK();AIN.m=m;render()},
 ainRez:x=>{ainK();AIN.rez=x==AIN_REZ[0]?"vol":"vl";render()},
 ainPo:()=>{ainK();AIN.po=!AIN.po;render()},
 ainGo:()=>{if(AIN.rez=="vl"){ainK();if(!(+AIN.kcal>=100))return toast("Zadaj kalórie (aspoň 100)")}ainGen(false)},
 ainIne:()=>ainGen(true),
 ainNovy:()=>{AIN.st="";AIN.res=null;render()},
 ainZapis:()=>{const R=AIN.res;if(!R)return;const g=R.suroviny.reduce((a,x)=>a+x.g,0)||1,t=R.spolu,q=100/g;
  (DB.fm[R.jedlo]??=[]).push(entry({n:R.nazov,e:"✨",k:t.kcal*q,p:t.p*q,s:t.s*q,f:t.f*q},g));
  save();toast("Zapísané: "+R.nazov);AIN.st="";AIN.res=null;popN(1)}
});
