/* ============================================================
   RECEPTY KOMUNITY + VLASTNÉ JEDLÁ
   - Prehľad receptov zo servera (/api/recepty – zdieľané medzi všetkými používateľmi):
     hľadanie bez diakritiky (názov aj suroviny), najlepšie hodnotené hore, hviezdičky 1–5.
   - Detail: kcal a živiny na 100 g aj na porciu, suroviny, podrobný postup od AI, zápis do jedla.
   - Editor „Nové jedlo / recept“: suroviny z našej databázy potravín (POTR) s gramami,
     živé súčty, uloženie → server prepočíta hodnoty, AI napíše postup a recept hneď vidia aj ostatní.
   Posledný stiahnutý zoznam sa pamätá v DB.recC (funguje aj bez internetu).
   Načítava sa po strava.js (používa VIEWS, ACT, entry, fimg, nrm, API).
   ============================================================ */
DB.recC??=[];                                        // cache receptov zo servera
const RC={st:"",q:"",err:""};                        // stav načítania a hľadanie
let RED=null;                                        // rozpracovaný nový recept {n, por, items:[{n,g}]}
const recF=id=>DB.recC.find(r=>r.id==id);
const stars=(v,sz=14)=>`<span class="stars" style="font-size:${sz}px" aria-label="${v} z 5 hviezdičiek">${[1,2,3,4,5].map(i=>`<i class="${v>=i-.25?"on":v>=i-.75?"half":""}">★</i>`).join("")}</span>`;

/* stiahnutie zoznamu receptov zo servera */
async function recLoad(){RC.st="load";
 try{const r=await fetch(API+"/api/recepty");if(!r.ok)throw 0;DB.recC=await r.json();RC.st="ok"}
 catch(e){RC.st="off"}
 const v=S[tab].at(-1).v;if(["recepty","recdet","add"].includes(v))render()}

/* recept ako jedlo do výberu (hodnoty na 1 porciu) – id "r<id>" */
const recFood=r=>({n:r.n,c:"Recepty",e:"📖",por:true,u:`porcia (${r.gp} g)`,...r.hp,id:"r"+r.id});

/* riadok receptu v zozname */
const recRow=r=>`<button class="rw fr" data-a="go" data-v="recdet" data-i="${esc(r.id)}"><span class="fth femo">📖</span><div style="flex:1;min-width:0"><b>${esc(r.n)}</b>
 <div class="sm">${stars(r.avg)} <span class="mu">${r.cnt?r.avg.toFixed(1).replace(".",",")+" ("+r.cnt+")":"bez hodnotenia"}</span></div>
 <div class="mu sm">${r.h100.k} kcal / 100 g · ${r.hp.k} kcal / porcia · B ${r.hp.p} g${r.cas?" · ⏱ "+r.cas+" min":""}</div></div><span class="mu">›</span></button>`;
function recList(q=""){q=nrm(q.trim());
 const L=DB.recC.filter(r=>!q||nrm(r.n+" "+r.items.map(x=>x.n).join(" ")).includes(q));
 return L.length?`<div class="grp">${L.map(recRow).join("")}</div>`:`<div class="card mu sm">${DB.recC.length?"Nič sa nenašlo – skús inú surovinu alebo pridaj vlastný recept.":RC.st=="load"?"Načítavam recepty…":"Recepty sa nepodarilo načítať. Skontroluj internet."}</div>`}

/* editor: súčty surovín (z POTR) na porciu a na 100 g */
function redTot(){const t={k:0,p:0,s:0,f:0},por=Math.max(1,RED.por||1);let g=0;
 RED.items.forEach(x=>{const p=POTR.find(p=>p.n==x.n);g+=x.g;for(const k in t)t[k]+=(p?.[k]||0)*x.g/100});
 return `<div class="ftot"><div><b>${Math.round(t.k/por)}</b><span>kcal / porcia</span></div><div><b>${f1(t.p/por)}</b><span>bielkoviny</span></div><div><b>${f1(t.s/por)}</b><span>sacharidy</span></div><div><b>${f1(t.f/por)}</b><span>tuky</span></div></div>
 <div class="mu sm" style="text-align:center;margin-top:8px">${g?`Spolu ${Math.round(g)} g · <b>${Math.round(t.k/g*100)} kcal / 100 g</b>`:"Pridaj suroviny"}</div>`}
// výsledky hľadania surovín v editore
const redFind=q=>{q=nrm(q.trim());if(q.length<2)return"";
 return `<div class="grp">${POTR.filter(p=>nrm(p.n).includes(q)).slice(0,8).map(p=>`<button class="rw fr" data-a="redAdd" data-i="${esc(p.n)}">${fimg(p)}<div style="flex:1;min-width:0"><b>${esc(p.n)}</b><div class="mu sm">${p.k} kcal / 100 g</div></div><span style="color:var(--ac);font-size:20px">＋</span></button>`).join("")||'<div class="rw mu">Nič sa nenašlo</div>'}</div>`};

Object.assign(VIEWS,{
 /* prehľad receptov komunity */
 recepty:()=>{if(!RC.st)recLoad();
  return{t:"Recepty",r:`<button class="btn" data-a="recNew">＋ Nový</button>`,h:`<input id="rcq" value="${esc(RC.q)}" placeholder="Hľadať recept alebo surovinu (napr. losos, tvaroh)…" style="margin-bottom:10px">
   <div class="mu sm" style="margin:0 4px 8px">Najlepšie hodnotené sú hore. Recepty pridávajú používatelia NEXUS.</div>
   <div id="rcl">${recList(RC.q)}</div>${RC.st=="off"&&DB.recC.length?'<p class="mu sm snote">Offline – zobrazujem naposledy stiahnuté recepty.</p>':""}`}},
 /* detail receptu */
 recdet:id=>{const r=recF(id);if(!r)return{t:"Recept",h:'<div class="card mu">Recept sa nenašiel.</div>'};
  const my=r.hl?.[DB.me.user]||0,H=r.h100,P=r.hp,
   R=[["Energia","k","kcal"],["Bielkoviny","p","g"],["Sacharidy","s","g"],["z toho cukry","su","g"],["Tuky","f","g"],["Vláknina","fi","g"],["Soľ","sa","g"]];
  return{t:r.n,h:`<div class="card"><h2 style="margin:0 0 4px">${esc(r.n)}</h2><div class="mu sm">od @${esc(r.by)} · ${r.por} ${r.por==1?"porcia":r.por<5?"porcie":"porcií"}${r.cas?" · ⏱ "+r.cas+" min":""}</div>
   <div class="row" style="margin-top:10px;justify-content:flex-start;gap:10px">${stars(r.avg,20)}<span class="mu sm">${r.cnt?r.avg.toFixed(1).replace(".",",")+" z 5 · "+r.cnt+" "+(r.cnt==1?"hodnotenie":r.cnt<5?"hodnotenia":"hodnotení"):"zatiaľ bez hodnotenia"}</span></div></div>
   <div class="lab">Výživové hodnoty</div><div class="grp"><div class="rw sub"><span></span><span class="mu sm" style="display:flex;gap:18px"><span style="width:70px;text-align:right">100 g</span><span style="width:84px;text-align:right">porcia ${r.gp} g</span></span></div>
    ${R.map(([l,k,u],i)=>`<div class="rw ${i==3?"sub":""}"><span>${l}</span><span style="display:flex;gap:18px"><b style="width:70px;text-align:right">${H[k]} ${u}</b><b style="width:84px;text-align:right">${P[k]} ${u}</b></span></div>`).join("")}</div>
   <div class="lab">Suroviny (na ${r.por} ${r.por==1?"porciu":"porcie"})</div><div class="grp">${r.items.map(x=>{const p=POTR.find(p=>p.n==x.n)||{};return `<div class="rw fr">${fimg(p)}<span style="flex:1">${esc(x.n)}</span><b>${x.g} g</b></div>`}).join("")}</div>
   <div class="lab">Postup prípravy ${r.demo?"":'<span class="pill ok" style="margin-left:6px">✨ AI</span>'}</div>
   <div class="card"><ol class="kroky">${r.kroky.map(k=>`<li>${esc(k)}</li>`).join("")}</ol>${r.tip?`<div class="sm" style="margin-top:10px">💡 ${esc(r.tip)}</div>`:""}</div>
   <div class="lab">Tvoje hodnotenie</div><div class="card" style="text-align:center"><div class="rate">${[1,2,3,4,5].map(i=>`<button class="${my>=i?"on":""}" data-a="recRate" data-v="${esc(r.id)}" data-i="${i}" aria-label="${i} z 5">★</button>`).join("")}</div>
    <div class="mu sm">${my?"Ďakujeme! Hodnotenie môžeš kedykoľvek zmeniť.":"Ťukni na hviezdičky"}</div></div>
   <div class="lab">Zapísať do jedla</div><div class="card"><div class="row" style="gap:8px"><label class="wi" style="flex:1"><input id="rpor" inputmode="decimal" value="1" aria-label="Počet porcií"><span>porcie</span></label>
    <select id="rmeal" style="flex:1">${(d=>MEALS.map(m=>`<option ${m==d?"selected":""}>${m}</option>`).join(""))(S[tab].some(e=>e.v=="add")?ADDM:mealNow())}</select></div>
    <button class="btn big" style="width:100%;margin-top:10px" data-a="recEat" data-i="${esc(r.id)}">Zapísať</button></div>`}},
 /* nový recept / vlastné jedlo */
 recnew:()=>{RED??={n:"",por:1,items:[]};
  return{t:"Nové jedlo / recept",h:`<div class="card"><input id="ren" value="${esc(RED.n)}" placeholder="Názov (napr. Moja ovsená kaša)" maxlength="60">
   <div class="row" style="margin-top:8px"><span>Počet porcií</span><label class="wi" style="width:110px;flex:none"><input id="repor" inputmode="numeric" value="${RED.por}" aria-label="Počet porcií"><span>porcie</span></label></div></div>
   <div class="lab">Suroviny</div><div class="grp">${RED.items.map((x,i)=>{const p=POTR.find(p=>p.n==x.n)||{};return `<div class="rw fr">${fimg(p)}<span style="flex:1;min-width:0">${esc(x.n)}</span>
    <label class="wi sg"><input data-rg="${i}" inputmode="numeric" value="${x.g}" aria-label="Gramy: ${esc(x.n)}"><span>g</span></label><button class="ib sm2" data-a="redDel" data-i="${i}" aria-label="Odstrániť">✕</button></div>`}).join("")||'<div class="rw mu sm">Zatiaľ žiadne – nájdi surovinu nižšie.</div>'}</div>
   <input id="req" placeholder="＋ Pridať surovinu (napr. vločky, kuracie)…" style="margin-bottom:8px"><div id="rel"></div>
   <div class="card" id="retot">${redTot()}</div>
   <button class="btn big" style="width:100%" data-a="recSave" ${RC.save?"disabled":""}>${RC.save?"✨ AI píše postup…":"Uložiť a zdieľať"}</button>
   <p class="mu sm snote">Recept sa uloží medzi Recepty a uvidia ho aj ostatní používatelia, ktorí ho môžu ohodnotiť. Hodnoty prepočíta server z databázy potravín, podrobný postup prípravy napíše AI.</p>`}}
});

Object.assign(ACT,{
 recNew:()=>{RED={n:"",por:1,items:[]};S[tab].push({v:"recnew",bt:curT});render("push")},
 redAdd:n=>{const p=POTR.find(p=>p.n==n);RED.items.push({n,g:p?.g||100});render();const q=$("#req");if(q)q.focus()},
 redDel:i=>{RED.items.splice(i,1);render()},
 recSave:async()=>{RED.n=val("ren");if(RED.n.length<2)return toast("Zadaj názov");if(!RED.items.length)return toast("Pridaj aspoň jednu surovinu");
  RC.save=true;render();
  try{const r=await fetch(API+"/api/recepty",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({...RED,by:DB.me.user})});
   const d=await r.json();if(!r.ok)throw new Error(d.error||"Chyba servera");
   DB.recC.push(d);RED=null;S[tab].pop();S[tab].push({v:"recdet",p:d.id,bt:"Recepty"});toast("Uložené – recept vidia aj ostatní")}
  catch(e){toast(e.message=="Failed to fetch"?"Server nie je dostupný – skús neskôr":e.message)}
  RC.save=false;render()},
 recRate:async(s,t)=>{const id=t.dataset.v,r=recF(id);(r.hl??={})[DB.me.user]=s;render(); // hneď ukážeme, server potom vráti nový priemer
  try{const x=await fetch(`${API}/api/recepty/${encodeURIComponent(id)}/hodnotenie`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({by:DB.me.user,stars:s})});
   const d=await x.json();if(!x.ok)throw new Error(d.error);Object.assign(r,d);render();toast("Hodnotenie uložené: "+s+" ★")}
  catch(e){toast("Hodnotenie sa neuložilo – skontroluj internet")}},
 recEat:id=>{const r=recF(id),x=parseFloat((val("rpor")||"0").replace(",","."));if(!(x>0))return toast("Zadaj počet porcií");const m=val("rmeal")||mealNow();
  (DB.fm[m]??=[]).push(entry(recFood(r),0,x));S.food=[{v:"food"}];tab="food";render("pop");toast(`Pridané do: ${m} · ${r.n}`)}
});

/* písanie bez prekreslenia (kurzor ostane v políčku) */
root.addEventListener("input",e=>{if(mode!="app")return;const t=e.target;
 if(t.id=="rcq"){RC.q=t.value;setT("rcl",recList(t.value),1)}
 if(t.id=="req")setT("rel",redFind(t.value),1);
 if(t.id=="ren")RED.n=t.value;
 if(t.id=="repor"){RED.por=Math.min(20,Math.max(1,parseInt(t.value)||1));setT("retot",redTot(),1)}
 if(t.dataset.rg){RED.items[+t.dataset.rg].g=Math.max(0,Math.round(parseFloat(t.value)||0));setT("retot",redTot(),1)}});
