/* ============================================================
   VLASTNÉ JEDLO – rýchly zápis jedla s vlastnými hodnotami (21. 12. 2026)
   • vo výbere jedla (＋ v Strave) je vedľa „AI“ ikona ceruzky → obrazovka „Vlastné jedlo“,
   • názov, kcal, bielkoviny, sacharidy, tuky (+ vláknina, cukor, soľ) a nepovinne gramy porcie,
   • „Vyplniť z fotky“: odfotíš alebo vyberieš obrázok s makrami, ktoré si už vyrátal (poznámka v mobile,
     screenshot z inej appky, papier, etiketa) → AI (server /api/jedlo-foto, rezim "makra") len prepíše čísla do polí,
   • „Zapísať“ pridá jedlo do vybraného jedla dňa; zapnuté „Uložiť do Mojich jedál“ ho uloží aj na nabudúce (DB.fdb).
   Načíta sa po strava.js (používa entry, NK, DB.fdb, shrink zo social.js).
   ============================================================ */
let VJ={n:"",g:"",k:"",p:"",s:"",f:"",fi:"",su:"",sa:"",ul:true,st:"",msg:""}; // rozpísané vlastné jedlo (st: "" | "load" | "chyba")
const VJ_POL=[["k","Kalórie","kcal"],["p","Bielkoviny","g"],["s","Sacharidy","g"],["f","Tuky","g"],["fi","Vláknina","g"],["su","Cukor","g"],["sa","Soľ","g"]];
const vjCis=v=>Math.max(0,parseFloat(String(v).replace(",","."))||0);
// kcal z makier, keď ich používateľ nenapísal (4 / 4 / 9 kcal na gram)
const vjKcal=()=>Math.round(vjCis(VJ.p)*4+vjCis(VJ.s)*4+vjCis(VJ.f)*9);

VIEWS.vlastne=()=>{const m=ADDM||mealNow(),ld=VJ.st=="load";
 return{t:"Vlastné jedlo",h:`<button class="btn g big vjfoto" data-a="vjFoto" ${ld?"disabled":""}>${CAM}<span>${ld?"AI číta hodnoty z fotky…":"Vyplniť z fotky makier"}</span></button>
  <p class="mu sm" style="margin:6px 4px 14px">Odfoť poznámku, screenshot alebo papier, kde máš makrá vyrátané – AI ich prepíše do polí.</p>
  ${VJ.st=="chyba"?`<div class="card warn" style="margin-bottom:12px">${esc(VJ.msg)}</div>`:""}
  <div class="card"><input id="vjn" value="${esc(VJ.n)}" placeholder="Názov jedla (napr. Mamin guláš)" maxlength="60" aria-label="Názov jedla">
   <div class="vjg">${VJ_POL.map(([k,t,u])=>`<label class="vjp ${k=="k"?"vjk":""}"><span class="mu sm">${t}</span><span class="wi"><input id="vj_${k}" inputmode="decimal" value="${esc(VJ[k])}" placeholder="${k=="k"&&vjKcal()?vjKcal():0}" aria-label="${t}"><span>${u}</span></span></label>`).join("")}
    <label class="vjp"><span class="mu sm">Hmotnosť porcie</span><span class="wi"><input id="vj_g" inputmode="decimal" value="${esc(VJ.g)}" placeholder="–" aria-label="Hmotnosť porcie v gramoch"><span>g</span></span></label></div>
   <p class="mu sm" style="margin:10px 2px 0">Hodnoty sú na celú porciu. Kalórie môžeš nechať prázdne – dopočítajú sa z makier.</p></div>
  <div class="grp"><button class="rw" data-a="vjUl"><b>Uložiť do Mojich jedál</b><span class="sw ${VJ.ul?"on":""}"></span></button></div>
  <button class="btn big" style="width:100%" data-a="vjZapis">Zapísať do: ${esc(m)}</button>`}};

Object.assign(ACT,{
 vjOtvor:()=>{VJ={n:"",g:"",k:"",p:"",s:"",f:"",fi:"",su:"",sa:"",ul:VJ.ul,st:"",msg:""};S[tab].push({v:"vlastne",bt:curT});render("push")},
 vjUl:()=>{VJ.ul=!VJ.ul;render()},
 // fotka z galérie alebo fotoaparátu → zmenšiť → AI prepíše hodnoty
 vjFoto:()=>{const i=document.createElement("input");i.type="file";i.accept="image/*";
  i.onchange=()=>{if(!i.files[0])return;VJ.st="load";render();shrink(i.files[0],1400,vjAI)};i.click()},
 vjZapis:()=>{const n=VJ.n.trim(),g=vjCis(VJ.g),v={};VJ_POL.forEach(([k])=>v[k]=vjCis(VJ[k]));if(!v.k)v.k=vjKcal();
  if(!n)return toast("Napíš názov jedla");if(!(v.k>0))return toast("Zadaj kalórie alebo makrá");
  const m=ADDM||mealNow(),f={n,e:"⭐",c:"Moje jedlá",u:"1 porcia",por:true,...v};
  // s gramami: zápis v gramoch (dá sa neskôr zmeniť množstvo), bez gramov: 1 porcia
  const e=g>0?entry({...f,...Object.fromEntries(NK.map(k=>[k,(v[k]||0)/g*100]))},g):entry(f,0,1);
  (DB.fm[m]??=[]).push(e);
  if(VJ.ul){const o={n,c:"Moje jedlá",u:"1 porcia",e:"⭐",...Object.fromEntries(NK.map(k=>[k,k=="k"?Math.round(v[k]||0):f1(v[k]||0)]))};if(g>0)o.gp=Math.round(g);
   const i=DB.fdb.findIndex(x=>x.c=="Moje jedlá"&&x.n==n);if(i>=0)DB.fdb[i]=o;else DB.fdb.push(o)}
  save();ST.mo={...ST.mo,[m]:true};S.food=[{v:"food"}];tab="food";render("pop");toast(`Zapísané: ${n} · ${Math.round(v.k)} kcal`)}});

async function vjAI(img){
 try{const r=await fetch(API+"/api/jedlo-foto",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({img:img.split(",")[1],type:"image/jpeg",rezim:"makra"})});
  let d;try{d=await r.json()}catch(e){throw new Error(API?`AI server odpovedal chybou (${r.status}). Skús to o chvíľu znova.`:"Na tejto stránke nebeží AI server – hodnoty vypíš ručne.")}
  if(!r.ok)throw new Error(d.error||"Chyba servera");const M=d.makra||{};
  if(!(M.kcal>0||M.protein>0||M.carbs>0||M.fat>0))throw new Error("Na fotke som nenašiel žiadne hodnoty. Skús ostrejšiu fotku alebo ich vypíš ručne.");
  const c=x=>x>0?String(Math.round(x*10)/10).replace(".",","):"";
  Object.assign(VJ,{n:VJ.n||M.nazov||"",g:M.gramy>0?String(Math.round(M.gramy)):VJ.g,k:M.kcal>0?String(Math.round(M.kcal)):"",p:c(M.protein),s:c(M.carbs),f:c(M.fat),fi:c(M.fiber),su:c(M.sugar),sa:c(M.salt),st:"",msg:""});
  toast(d.demo?"Ukážka – AI server nemá kľúč":"Hodnoty z fotky vyplnené – skontroluj ich")}
 catch(e){VJ.st="chyba";VJ.msg=e.message||"AI teraz nefunguje – hodnoty vypíš ručne."}
 if(S[tab].at(-1)?.v=="vlastne")render()}

// písanie do polí bez prekreslenia (kurzor ostane), placeholder kalórií sa prepočíta z makier
root.addEventListener("input",e=>{if(mode!="app")return;const t=e.target;
 if(t.id=="vjn")VJ.n=t.value;else if(t.id?.startsWith("vj_")){VJ[t.id.slice(3)]=t.value;const k=$("#vj_k");if(k)k.placeholder=vjKcal()||0}});
