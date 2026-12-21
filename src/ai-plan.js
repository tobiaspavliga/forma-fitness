/* ============================================================
   AI PLÁN v appke – generovanie splitu (Tréningy → Split) a výpočet kalórií a makier (Strava, Nastavenia → Ciele)
   Server (server/ai-plan.js) pošle požiadavku Gemini/Claude so zhrnutím overených štúdií a výsledok skontroluje.
   Bez API kľúča vráti plán podľa rovnakých pravidiel (demo) – appka to povie.
   Načíta sa po workout.js, strava.js a start.js (používa SD, popN, API, ciele, seg).
   ============================================================ */

/* ---------- 1) AI SPLIT ---------- */
// zadanie a výsledok sú len v pamäti, kým ich používateľ neuloží
const AIS={dni:[3,4,5][DB.me.akt??1],frek:2,ciel:"svaly",uroven:"mierne",min:60,st:"",res:null,msg:""};
const AIFR=["1×","2×","3×","AI vyberie"],AIUR={zaciatocnik:"Začiatočník",mierne:"Mierne pokročilý",pokrocily:"Pokročilý"},DNI_T=["Po","Ut","St","Št","Pi","So","Ne"];
const aiCvik=c=>`${c.s} × ${c.opak} · RIR ${c.rir}${c.zahr?` · ${c.zahr} zahr.`:""}`;

async function aiGen(opt){AIS.st="load";AIS.msg="";render();
 try{const r=await fetch(API+"/api/split-ai",{method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({dni:AIS.dni,frek:AIS.frek,ciel:AIS.ciel,uroven:AIS.uroven,min:AIS.min,opt,pohlavie:DB.me.sex,vek:DB.me.age})});
  let d;try{d=await r.json()}catch(e){throw new Error("AI server neodpovedá – skús to o chvíľu.")}
  if(!r.ok)throw new Error(d.error||"Chyba servera");AIS.res=d;AIS.st="ok"}
 catch(e){AIS.st="err";AIS.msg=e.message=="Failed to fetch"?"Server nie je dostupný. Skontroluj internet.":e.message}
 if(S[tab].at(-1)?.v=="aisplit")render()}

VIEWS.aisplit=()=>{const R=AIS.res,ch=(a,L,cur,f=x=>x)=>`<div class="chips">${L.map(x=>`<button class="btn ${x==cur?"":"g"}" data-a="${a}" data-i="${x}">${f(x)}</button>`).join("")}</div>`;
 const form=`<div class="card aiint">✨ AI zostaví split podľa metaanalýz o objeme, frekvencii, opakovaniach a blízkosti zlyhania (Schoenfeld, Robinson, Maeo…). Cviky vyberie z knižnice appky – potom ich môžeš vymeniť, preusporiadať a uložiť.</div>
  <div class="lab">Koľko dní týždenne chceš cvičiť</div>${ch("aiDni",[2,3,4,5,6],AIS.dni,x=>x+"×")}
  <div class="lab">Frekvencia – koľkokrát týždenne jedna partia</div>${seg("aiFr","",AIFR,AIFR[AIS.frek?AIS.frek-1:3])}
  <div class="lab">Cieľ</div>${seg("aiCi","",["Svaly","Sila"],AIS.ciel=="sila"?"Sila":"Svaly")}
  <div class="lab">Úroveň</div>${seg("aiUr","",Object.values(AIUR),AIUR[AIS.uroven])}
  <div class="lab">Čas na jeden tréning</div>${ch("aiMin",[45,60,75,90],AIS.min,x=>x+" min")}
  <button class="btn big" style="width:100%;margin-top:14px" data-a="aiGo">Vygenerovať split</button>
  <button class="btn big g" style="width:100%;margin-top:8px" data-a="aiGo" data-i="opt">✨ Najoptimálnejší split pre mňa</button>`;
 if(AIS.st=="load")return{t:"AI split",h:`<div class="card aiload"><i class="aispin"></i><b>AI zostavuje split podľa štúdií…</b><div class="mu sm">Môže to trvať do pol minúty.</div></div>`};
 if(AIS.st!="ok"||!R)return{t:"AI split",h:(AIS.st=="err"?`<div class="card warn"><b>Nepodarilo sa</b><div class="mu sm">${esc(AIS.msg)}</div></div>`:"")+form};
 // výsledok: týždeň, splity s cvikmi (ťuk = detail cviku), úpravy, uloženie
 return{t:"AI split",r:`<button class="btn" data-a="aiSave">Uložiť</button>`,h:`
  ${R.demo?'<div class="card sm" style="border-color:var(--ac)">🧪 <b>Bez AI</b> – na serveri chýba API kľúč, plán je zostavený podľa rovnakých pravidiel bez AI.</div>':""}
  <h2 style="margin:4px 4px 6px">${esc(R.nazov||"Môj split")}</h2>${R.vysvetlenie?`<p class="mu sm" style="margin:0 4px 12px">${esc(R.vysvetlenie)}</p>`:""}
  <div class="lab">Týždeň</div><div class="card"><div class="rprev aiweek">${R.rutina.map((w,i)=>`<div class="${w=="Voľno"?"off":""}"><span>${DNI_T[i]}</span><b>${esc(w)}</b></div>`).join("")}</div></div>
  ${R.splity.map((s,i)=>`<div class="lab">${esc(s.nazov)} · ${s.cviky.length} cvikov · ${s.cviky.reduce((a,c)=>a+c.s,0)} sérií</div><div class="grp">
   ${s.cviky.map(c=>`<button class="rw" style="text-align:left" data-a="cvOpen" data-i="${esc(c.n)}"><div style="flex:1;min-width:0"><b>${esc(c.n)} <span class="cvi">ⓘ</span></b><div class="mu sm">${esc(MU(c.n))} · ${esc(aiCvik(c))}</div>${c.pozn?`<div class="mu sm aipz">${esc(c.pozn)}</div>`:""}</div></button>`).join("")}
   <button class="rw" data-a="aiEdit" data-i="${i}"><b style="color:var(--ac)">✎ Upraviť – vymeniť cviky, poradie, série</b></button></div>`).join("")}
  ${R.zasady?.length?`<div class="lab">Ako na to</div><div class="card sm"><ul class="aiul">${R.zasady.map(z=>`<li>${esc(z)}</li>`).join("")}</ul></div>`:""}
  ${R.objem?.length?`<div class="lab">Priame série za týždeň</div><div class="grp">${R.objem.map(o=>`<div class="rw"><span>${esc(o.partia)}</span><b>${Math.round(o.serie)}</b></div>`).join("")}</div>`:""}
  <button class="btn big" style="width:100%;margin-top:14px" data-a="aiSave">Uložiť splity a týždeň</button>
  <button class="btn g" style="width:100%;margin-top:8px" data-a="aiNovy">Zmeniť zadanie a vygenerovať znova</button>
  ${R.zdroje?.length?`<p class="mu" style="font-size:11.5px;margin:14px 4px">Podľa štúdií: ${R.zdroje.map(esc).join(" · ")}</p>`:""}`}};

// úprava vygenerovaného splitu v bežnom editore (⇄ výmena, ≡ poradie, série) – SD.ai = index splitu vo výsledku
const sdSave0=ACT.sdSave,splitV0=VIEWS.split;
VIEWS.split=()=>{const v=splitV0();if(SD.ai!=null)v.t="Upraviť AI tréning";return v};
Object.assign(ACT,{
 aiDni:x=>{AIS.dni=+x;render()},aiMin:x=>{AIS.min=+x;render()},
 aiFr:x=>{const i=AIFR.indexOf(x);AIS.frek=i<3?i+1:0;render()},
 aiCi:x=>{AIS.ciel=x=="Sila"?"sila":"svaly";render()},
 aiUr:x=>{AIS.uroven=Object.keys(AIUR).find(k=>AIUR[k]==x)||"mierne";render()},
 aiGo:x=>aiGen(x=="opt"),
 aiNovy:()=>{AIS.st="";AIS.res=null;render()},
 aiEdit:i=>{const s=AIS.res.splity[+i];
  SD={ai:+i,old:"",n:s.nazov,ex:s.cviky.map(c=>c.n),cfg:Object.fromEntries(s.cviky.map(c=>[c.n,{s:c.s,wu:c.zahr,op:c.opak,rir:c.rir,pz:c.pozn}]))};
  S[tab].push({v:"split",bt:curT});render("push")},
 sdSave:()=>{if(SD.ai==null)return sdSave0();
  const n=SD.n.trim(),R=AIS.res,old=R.splity[SD.ai];if(!n)return toast("Zadaj názov tréningu");if(!SD.ex.length)return toast("Pridaj aspoň jeden cvik");
  if(R.splity.some((s,i)=>i!=SD.ai&&s.nazov==n))return toast("Taký názov už má iný deň");
  R.rutina=R.rutina.map(w=>w==old.nazov?n:w); // premenovanie aj v týždni
  R.splity[SD.ai]={nazov:n,cviky:SD.ex.map(x=>{const c=SD.cfg[x]||{};return{n:x,s:c.s||1,opak:c.op||"8–12",rir:c.rir||"1–2",zahr:c.wu||0,pozn:c.pz||""}})};
  popN(1);toast("Zmeny uložené – nezabudni uložiť celý split")},
 // uloženie: splity do DB.ex/DB.exc (rovnaký názov s inými cvikmi dostane „AI“) a týždeň do rutiny od pondelka
 aiSave:()=>{const R=AIS.res;if(!R)return;const mena={};
  if(Object.keys(DB.ex).length&&!confirm("Uložiť nové tréningy a nastaviť tento týždeň ako aktívny split? Staré tréningy ostanú."))return;
  R.splity.forEach(s=>{let n=s.nazov;const L=s.cviky.map(c=>c.n);
   if(DB.ex[n]&&DB.ex[n].join()!=L.join()){let k=1;n=s.nazov.slice(0,26)+" AI";while(DB.ex[n]&&DB.ex[n].join()!=L.join())n=s.nazov.slice(0,24)+" AI"+(++k)}
   mena[s.nazov]=n;DB.ex[n]=L;DB.exc[n]=Object.fromEntries(s.cviky.map(c=>[c.n,{s:c.s,wu:c.zahr,op:c.opak,rir:c.rir}]))});
  const mon=new Date(TD);mon.setDate(TD.getDate()-((TD.getDay()+6)%7));
  Object.assign(DB.rut,{on:true,start:isoOf(mon),days:R.rutina.map(w=>mena[w]||"Voľno")});
  spPridaj(R.nazov||"AI split");for(const k in DB.plan)if(k>=isoOf(TD))delete DB.plan[k]; // nový týždeň prepíše ručne naplánované budúce dni
  AIS.res=null;AIS.st="";save();tab="train";S.train=[{v:"train"}];render("pop");toast("Split uložený – týždeň je v Tréningoch")}
});

/* ---------- 1b) AI TRÉNING – jeden tréning (Split → Tréningy → ＋ Nový tréning → Vygenerovať pomocou AI) ----------
   Zameranie (Push, Pull, Ruky, Celé telo…), cieľ, úroveň, čas a poznámka → server /api/trening-ai (server/ai-plan.js treningAI).
   Výsledok: uložiť rovno, alebo upraviť v bežnom editore tréningu (SD.aiT) a uložiť tam. */
const AIT={typ:"Push",ciel:"svaly",uroven:"mierne",min:60,pozn:"",st:"",res:null,msg:""};
const AIT_TYPY=["Push","Pull","Legs","Upper","Lower","Celé telo","Hrudník","Chrbát","Ramená","Ruky","Nohy a zadok","Brucho"];
async function aitGen(){AIT.st="load";AIT.msg="";render();
 try{const r=await fetch(API+"/api/trening-ai",{method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({typ:AIT.typ,ciel:AIT.ciel,uroven:AIT.uroven,min:AIT.min,pozn:AIT.pozn,pohlavie:DB.me.sex,vek:DB.me.age})});
  let d;try{d=await r.json()}catch(e){throw new Error("AI server neodpovedá – skús to o chvíľu.")}
  if(!r.ok)throw new Error(d.error||"Chyba servera");if(!d.cviky?.length)throw new Error("AI nevrátila žiadne cviky – skús to znova.");AIT.res=d;AIT.st="ok"}
 catch(e){AIT.st="err";AIT.msg=e.message=="Failed to fetch"?"Server nie je dostupný. Skontroluj internet.":e.message}
 if(S[tab].at(-1)?.v=="aitren")render()}
// voľný názov: „Push“ už existuje s inými cvikmi → „Push AI“, „Push AI2“…
const aitMeno=(n,L)=>{n=(n||"Tréning").slice(0,26);if(!DB.ex[n]||DB.ex[n].join()==L.join())return n;let m=n.slice(0,24)+" AI",k=1;while(DB.ex[m]&&DB.ex[m].join()!=L.join())m=n.slice(0,23)+" AI"+(++k);return m};
const aitCfg=R=>Object.fromEntries(R.cviky.map(c=>[c.n,{s:c.s,wu:c.zahr,op:c.opak,rir:c.rir,pz:c.pozn}]));
VIEWS.aitren=()=>{const R=AIT.res,ch=(a,L,cur,f=x=>x)=>`<div class="chips">${L.map(x=>`<button class="btn ${x==cur?"":"g"}" data-a="${a}" data-i="${x}">${f(x)}</button>`).join("")}</div>`;
 const form=`<div class="card aiint">✨ AI zostaví jeden tréning podľa metaanalýz o objeme, opakovaniach a blízkosti zlyhania (Schoenfeld, Robinson, Maeo…). Cviky vyberie z knižnice appky – potom ich môžeš vymeniť a uložiť.</div>
  <div class="lab">Zameranie tréningu</div>${ch("aitTyp",AIT_TYPY,AIT.typ)}
  <div class="lab">Cieľ</div>${seg("aitCi","",["Svaly","Sila"],AIT.ciel=="sila"?"Sila":"Svaly")}
  <div class="lab">Úroveň</div>${seg("aitUr","",Object.values(AIUR),AIUR[AIT.uroven])}
  <div class="lab">Čas na tréning</div>${ch("aitMin",[30,45,60,75,90],AIT.min,x=>x+" min")}
  <div class="lab">Poznámka pre AI (nepovinné)</div><input id="aitp" maxlength="120" value="${esc(AIT.pozn)}" placeholder="Napr. len jednoručky, šetriť rameno, viac zadné delty" aria-label="Poznámka pre AI">
  <button class="btn big" style="width:100%;margin-top:16px" data-a="aitGo">✨ Vygenerovať tréning</button>`;
 if(AIT.st=="load")return{t:"AI tréning",h:`<div class="card aiload"><i class="aispin"></i><b>AI zostavuje tréning ${esc(AIT.typ)}…</b><div class="mu sm">Môže to trvať do pol minúty.</div></div>`};
 if(AIT.st!="ok"||!R)return{t:"AI tréning",h:(AIT.st=="err"?`<div class="card warn"><b>Nepodarilo sa</b><div class="mu sm">${esc(AIT.msg)}</div></div>`:"")+form};
 const sr=R.cviky.reduce((a,c)=>a+c.s,0);
 return{t:"AI tréning",r:`<button class="btn" data-a="aitSave">Uložiť</button>`,h:`
  ${R.demo?'<div class="card sm" style="border-color:var(--ac)">🧪 <b>Bez AI</b> – na serveri chýba API kľúč, tréning je zostavený podľa rovnakých pravidiel bez AI.</div>':""}
  <h2 style="margin:4px 4px 6px">${denIk(R.nazov)} ${esc(R.nazov)}</h2>${R.vysvetlenie?`<p class="mu sm" style="margin:0 4px 12px">${esc(R.vysvetlenie)}</p>`:""}
  <div class="lab">${R.cviky.length} cvikov · ${sr} sérií · asi ${Math.round(sr*2.75+5)} min</div><div class="grp">
   ${R.cviky.map(c=>`<button class="rw" style="text-align:left" data-a="cvOpen" data-i="${esc(c.n)}"><div style="flex:1;min-width:0"><b>${esc(c.n)} <span class="cvi">ⓘ</span></b><div class="mu sm">${esc(MU(c.n))} · ${esc(aiCvik(c))}</div>${c.pozn?`<div class="mu sm aipz">${esc(c.pozn)}</div>`:""}</div></button>`).join("")}
   <button class="rw" data-a="aitEdit"><b style="color:var(--ac)">✎ Upraviť – vymeniť cviky, poradie, série</b></button></div>
  ${R.zasady?.length?`<div class="lab">Ako na to</div><div class="card sm"><ul class="aiul">${R.zasady.map(z=>`<li>${esc(z)}</li>`).join("")}</ul></div>`:""}
  <button class="btn big" style="width:100%;margin-top:14px" data-a="aitSave">Uložiť tréning</button>
  <button class="btn g" style="width:100%;margin-top:8px" data-a="aitNovy">Zmeniť zadanie a vygenerovať znova</button>
  ${R.zdroje?.length?`<p class="mu" style="font-size:11.5px;margin:14px 4px">Podľa štúdií: ${R.zdroje.map(esc).join(" · ")}</p>`:""}`}};
root.addEventListener("input",e=>{if(e.target.id=="aitp")AIT.pozn=e.target.value.slice(0,120)});
{const sdSave1=ACT.sdSave;Object.assign(ACT,{
 aitTyp:x=>{AIT.typ=x;render()},aitMin:x=>{AIT.min=+x;render()},
 aitCi:x=>{AIT.ciel=x=="Sila"?"sila":"svaly";render()},
 aitUr:x=>{AIT.uroven=Object.keys(AIUR).find(k=>AIUR[k]==x)||"mierne";render()},
 aitGo:()=>aitGen(),aitNovy:()=>{AIT.st="";AIT.res=null;render()},
 aitSave:()=>{const R=AIT.res;if(!R)return;const L=R.cviky.map(c=>c.n),n=aitMeno(R.nazov,L);DB.ex[n]=L;DB.exc[n]=aitCfg(R);
  AIT.res=null;AIT.st="";SPT="Tréningy";save();popN(1);toast("Tréning uložený: "+n)},
 aitEdit:()=>{const R=AIT.res;if(!R)return;const L=R.cviky.map(c=>c.n);SD={aiT:1,old:"",n:aitMeno(R.nazov,L),ex:L,cfg:aitCfg(R)};S[tab].push({v:"split",bt:curT});render("push")},
 // uložené z editora → späť až do zoznamu tréningov (výsledok AI sa zahodí)
 sdSave:()=>{if(!SD.aiT)return sdSave1();const d=S[tab].length;sdSave1();if(S[tab].length<d&&S[tab].at(-1)?.v=="aitren"){AIT.res=null;AIT.st="";SPT="Tréningy";popN(1)}}})}

/* ---------- 2) AI KALÓRIE A MAKRÁ ---------- */
const AIM={praca:DB.me.praca??0,st:"",res:null,msg:""};
async function aiMakra(){AIM.st="load";render();const w=+DB.wt.at(-1)[1];
 try{const r=await fetch(API+"/api/makra-ai",{method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({w,h:DB.me.h,a:DB.me.age,z:DB.me.sex=="z",ciel:DB.me.ciel??1,tempo:DB.me.tempo??1,akt:DB.me.akt??1,praca:AIM.praca})});
  let d;try{d=await r.json()}catch(e){throw new Error("AI server neodpovedá – skús to o chvíľu.")}
  if(!r.ok)throw new Error(d.error||"Chyba servera");AIM.res=d;AIM.st="ok"}
 catch(e){AIM.st="err";AIM.msg=e.message=="Failed to fetch"?"Server nie je dostupný. Skontroluj internet.":e.message}
 if(S[tab].at(-1)?.v=="aimakra")render()}

/* rozmedzia bielkovín a tukov pre moju váhu + kde v nich som, a ostatné živiny vypočítané podľa váhy, kalórií, veku a pohlavia */
function aimRoz(R){const w=+DB.wt.at(-1)[1],M=MAKRA.rozdel({w,h:DB.me.h,kcal:R.kcal}),m=MAKRA.mikro({w,a:+DB.me.age||25,z:DB.me.sex=="z",kcal:R.kcal,akt:DB.me.akt??1}),lb=x=>String(Math.round(x*100)/100).replace(".",",");
 const pas=(n,v,[a,b],g,l)=>`<div style="margin-top:12px"><div class="row sm"><span>${n} · ${l} g na libru</span><b>${v} g</b></div><div class="bar" style="margin-top:6px"><b style="width:${Math.max(4,Math.round((v-a)/((b-a)||1)*100))}%"></b></div><div class="row mu sm" style="margin-top:3px"><span>${a} g</span><span>${lb(g)} g/lb</span><span>${b} g</span></div></div>`;
 return `<div class="lab">Rozmedzia pre tvoju váhu</div><div class="card">${pas("Bielkoviny",R.bielkoviny,M.pR,M.pLb,"0,8 – 1")}${pas("Tuky",R.tuky,M.fR,M.fLb,"0,3 – 0,5")}
  <p class="mu sm" style="margin:12px 0 0">${M.q<.34?"Kalórií je na tvoju váhu málo, preto sú bielkoviny a tuky pri spodnej hranici a zvyšok sú sacharidy.":M.q>.66?"Kalórií je na tvoju váhu dosť, preto sú bielkoviny a tuky pri hornej hranici a zvyšok sú sacharidy.":"Kalórie sú stredné, preto sú bielkoviny a tuky v strede rozmedzia a zvyšok sú sacharidy."}</p></div>
 <div class="lab">Ostatné živiny na deň</div><div class="grp"><div class="rw"><span>Voda</span><b>${m.voda} ml</b></div>${ZIV.filter(z=>m[z[0]]!=null).map(z=>`<div class="rw"><span>${z[1]}</span><b>${z[4]=="max"||z[0]=="su"||z[0]=="sa"?"do ":""}${String(m[z[0]]).replace(".",",")} ${z[2]}</b></div>`).join("")}</div>`}

VIEWS.aimakra=()=>{const R=AIM.res,W=DB.wt.at(-1)[1],sl=(k,L,v)=>`<select data-aim="${k}" style="width:auto;max-width:190px">${L.map((t,i)=>`<option value="${i}" ${i==v?"selected":""}>${t}</option>`).join("")}</select>`;
 const vstup=`<div class="card aiint">✨ AI vypočíta, koľko máš denne zjesť, podľa tvojho tela, pohybu, tréningov aj energie na trávenie – podľa štúdií (Mifflin-St Jeor, Morton 2018, Helms 2014…). Bielkoviny 0,8 – 1 g a tuky 0,3 – 0,5 g na libru váhy, zvyšok sacharidy.</div>
  <div class="lab">Tvoje údaje</div><div class="grp">
   <div class="rw"><span>Telo</span><span class="mu">${DB.me.sex=="z"?"žena":"muž"} · ${DB.me.age} r. · ${DB.me.h} cm · ${wt(W)} · BMI ${f1(W/((DB.me.h/100)**2))}</span></div>
   <div class="rw"><span>Chcem</span>${sl("ciel",["Schudnúť","Udržať váhu","Nabrať svaly"],DB.me.ciel??1)}</div>
   <div class="rw"><span>Tempo</span>${sl("tempo",["Pomaly","Stredne","Rýchlo"],DB.me.tempo??1)}</div>
   <div class="rw"><span>Silový tréning</span>${sl("akt",["1–2× týždenne","3–4× týždenne","5× a viac"],DB.me.akt??1)}</div>
   <div class="rw"><span>Práca a pohyb</span>${sl("praca",["Sedavá (do 5 000 krokov)","Stojaca / veľa chôdze","Fyzicky náročná"],AIM.praca)}</div></div>
  <p class="mu sm snote">Vek, výšku a pohlavie zmeníš v Nastavenia → Ciele a parametre, váhu v Progrese.</p>
  <button class="btn big" style="width:100%" data-a="aimGo">${R?"Prepočítať":"Vypočítať pomocou AI"}</button>`;
 if(AIM.st=="load")return{t:"Kalórie a makrá",h:`<div class="card aiload"><i class="aispin"></i><b>AI počíta tvoje kalórie a makrá…</b></div>`};
 const vys=R&&AIM.st=="ok"?`${R.demo?'<div class="card sm" style="border-color:var(--ac)">🧪 <b>Bez AI</b> – na serveri chýba API kľúč, výsledok je podľa rovnakých vzorcov bez AI.</div>':""}
  <div class="card aires"><div class="mu sm">Denne zjedz</div><div class="aikc"><b>${R.kcal}</b> kcal</div>
   ${totH({k:R.kcal,p:R.bielkoviny,s:R.sacharidy,f:R.tuky}).replace(/<div><b>\d+<\/b><span>kcal<\/span><\/div>/,"")}
   <div class="mu sm" style="margin-top:8px">Vláknina aspoň ${R.vlaknina} g</div></div>
  ${aimRoz(R)}
  <div class="lab">Odkiaľ to je</div><div class="grp">
   <div class="rw"><span>Bazálny metabolizmus</span><b>${R.bmr} kcal</b></div>
   <div class="rw"><span>Pohyb cez deň</span><b>${R.pohyb} kcal</b></div>
   <div class="rw"><span>Tréningy (priemer na deň)</span><b>${R.trening} kcal</b></div>
   <div class="rw"><span>Trávenie jedla</span><b>${R.travenie} kcal</b></div>
   <div class="rw"><span><b>Spáliš za deň</b></span><b>${R.tdee} kcal</b></div>
   <div class="rw"><span>${R.zmena<0?"Deficit na chudnutie":R.zmena>0?"Prebytok na rast":"Udržanie"}</span><b>${R.zmena>0?"+":""}${R.zmena} kcal</b></div></div>
  ${R.vysvetlenie?`<div class="card sm">${esc(R.vysvetlenie)}</div>`:""}
  ${R.tipy?.length?`<div class="lab">Tipy</div><div class="card sm"><ul class="aiul">${R.tipy.map(t=>`<li>${esc(t)}</li>`).join("")}</ul></div>`:""}
  <button class="btn big" style="width:100%;margin-top:6px" data-a="aimUse">Nastaviť ako môj denný cieľ</button>
  ${R.zdroje?.length?`<p class="mu" style="font-size:11.5px;margin:14px 4px">Podľa štúdií: ${R.zdroje.map(esc).join(" · ")}</p>`:""}
  <div class="lab">Zmeniť údaje</div>`:"";
 return{t:"Kalórie a makrá",h:(AIM.st=="err"?`<div class="card warn"><b>Nepodarilo sa</b><div class="mu sm">${esc(AIM.msg)}</div></div>`:"")+vys+vstup}};

Object.assign(ACT,{
 aimGo:()=>aiMakra(),
 // výsledok AI → denné ciele (makrá, vláknina, minerály, vitamíny, voda, kofeín); vlastné kcal = výsledok AI
 aimUse:()=>{const R=AIM.res;if(!R)return;Object.assign(DB.goal,{kcal:R.kcal,p:R.bielkoviny,c:R.sacharidy,f:R.tuky});cieleMikro(R.kcal);
  DB.me.kcalV=R.kcal;save();popN(1);toast(`Nový denný cieľ: ${R.kcal} kcal · ${R.bielkoviny} g bielkovín`)}
});
// výber v zozname údajov hneď uloží (cieľ, tempo, tréningy do DB.me; práca do DB.me.praca)
root.addEventListener("change",e=>{const k=e.target.dataset?.aim;if(!k)return;const v=+e.target.value;
 if(k=="praca"){AIM.praca=v;DB.me.praca=v}else DB.me[k]=v;save()});
