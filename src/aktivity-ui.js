/* ============================================================
   AKTIVITA (Strava → spálené kalórie) – obrazovky
   activity = hľadanie aktivity hore, zoznam podľa kategórií, vlastná aktivita a čo je dnes zapísané
   akt      = vybraná aktivita: čas, intenzita, rýchlosť, sklon, vzdialenosť, prevýšenie… → kalórie sa rátajú hneď
   Zoznam aktivít a výpočet: aktivity.js. Dnešné aktivity: DB.act = [{n: názov, k: kcal}],
   DB.aktP = posledné použité {názov: {min, km…}} (najnovšie na konci) → predvyplnenie a „Naposledy“.
   Načítava sa po mobile.js (VIEWS, ACT, hFilter, setT).
   ============================================================ */
DB.aktP??={};
const AQ={q:"",c:"",n:"",k:200};                                      // hľadanie, kategória, rozpísaná vlastná aktivita
const AKT_TOP=["Beh","Bežiaci pás","Chôdza","Turistika","Bicykel (cesta)","Posilňovanie","Plávanie – kraul","Futbal","Rotoped","Schody – chôdza hore"];
const aktRiad=a=>`<button class="rw fr" data-a="go" data-v="akt" data-i="${esc(a.n)}"><span class="fth femo">${a.e}</span><div style="flex:1;min-width:0"><b>${esc(a.n)}</b><div class="mu sm">≈ ${kcalAkt(a,{min:30}).k} kcal / 30 min${aktPol(a).includes("skl")?" · rýchlosť a sklon":aktPol(a).includes("m")?" · prevýšenie":""}</div></div><span class="mu">›</span></button>`;
function aktZoz(){const q=AQ.q.trim(),nap=Object.keys(DB.aktP).reverse().map(aktF).filter(Boolean).slice(0,6);
 if(q||AQ.c){const L=hFilter(AKT.filter(a=>q||a.c==AQ.c),q,a=>a.n+" "+a.s);
  return L.length?`<div class="grp">${L.slice(0,80).map(aktRiad).join("")}</div>`:`<div class="card"><b>Nič sa nenašlo</b><div class="mu sm">Zapíš ju nižšie ako vlastnú aktivitu.</div></div>`}
 return (nap.length?`<div class="lab">Naposledy</div><div class="grp">${nap.map(aktRiad).join("")}</div>`:"")+`<div class="lab">Obľúbené</div><div class="grp">${AKT_TOP.map(aktF).filter(a=>a&&!nap.includes(a)).map(aktRiad).join("")}</div>`}
// číselné políčko s − a ＋ (rovnaký vzhľad ako množstvo jedla); data-af = kľúč hodnoty
const aktCis=(k,v,u,ph="",l="")=>`<div class="mnp"><button class="ib" data-a="aktK" data-v="${k}" data-i="-1" aria-label="Menej">−</button><label class="wi"><input data-af="${k}" inputmode="decimal" value="${esc(String(v??"").replace(".",","))}" placeholder="${ph}" aria-label="${l}"><span>${u}</span></label><button class="ib" data-a="aktK" data-v="${k}" data-i="1" aria-label="Viac">＋</button></div>`;
// prepínač: kalórie z tréningu sa (ne)pripočítajú k dennému limitu – je tu aj v Cieľoch pri makrách
const trKcR=()=>`<button class="rw" data-a="trKc"><span>Pripočítať kalórie z tréningu</span><span class="sw ${DB.trKc===false?"":"on"}"></span></button>`;
ACT.trKc=()=>{DB.trKc=DB.trKc===false;save();render();toast(DB.trKc?"Kalórie z tréningu sa pripočítajú k limitu":"Kalórie z tréningu sa už nepripočítajú")};
Object.assign(VIEWS,{
 activity:()=>({t:"Aktivita",h:`<input class="srch" id="aq" value="${esc(AQ.q)}" placeholder="Hľadať aktivitu… (napr. beh, pás, kosenie)" style="margin-bottom:10px" aria-label="Hľadať aktivitu">
  <div class="chips">${[["","","Všetko"],...AKT_ZDROJ.map(z=>[z[0],z[1]+" ",z[0]])].map(([c,e,l])=>`<button class="btn ${AQ.c==c?"":"g"}" data-a="aktC" data-i="${c}">${e}${l}</button>`).join("")}</div>
  <div class="card"><h2 id="burnT">+${burn()} kcal</h2><div class="mu sm">spálené dnes · limit kalórií sa o toto navyšuje</div></div>
  <div class="grp">${trKcR()}</div>
  ${DB.act.length?`<div class="grp">${DB.act.map((a,i)=>`<div class="rw"><div style="flex:1;min-width:0"><b>${esc(a.n)}</b><div class="mu sm">${a.zid?"z hodiniek":"ručne"}${a.hr?` · priemerný tep ${a.hr}`:""}</div></div><b class="${DB.trKc===false&&jeTr(a)?"nera":""}">${a.k} kcal</b><button class="ib sm2" data-a="dela" data-i="${i}" aria-label="Odstrániť">✕</button></div>`).join("")}</div>`:""}
  <div id="alst">${aktZoz()}</div>
  <div class="lab">Vlastná aktivita</div><div class="card"><input data-af="vn" value="${esc(AQ.n)}" placeholder="Názov aktivity" maxlength="60" aria-label="Názov aktivity">
   <div class="mu sm up" style="margin-top:12px">Koľko si spálil</div>${aktCis("vk",AQ.k,"kcal","","Spálené kalórie")}
   <button class="btn big" style="width:100%;margin-top:12px" data-a="acta">Zapísať</button></div>
  <p class="mu sm snote" style="text-align:center">Hodnoty aktivít: 2024 Adult Compendium of Physical Activities, chôdza LCDA, beh a výkon ACSM.</p>`}),
 akt:n=>{const a=aktF(n);if(!a)return{t:"Aktivita",h:""};const e=S[tab].at(-1);
  const x=e.x??={min:30,int:Math.floor(a.M.length/2),...(a.typ=="p"?{kmh:5,skl:0}:{}),...DB.aktP[n]},I=INTN(a.M.length),P=aktPol(a);
  const pole=k=>{const p=AKT_P[k];return `<div class="mu sm up" style="margin-top:14px">${p[0]}</div>${aktCis(k,x[k],p[1],p[3],p[0])}`};
  return{t:a.n,h:`<div class="card" style="text-align:center"><div style="font-size:38px">${a.e}</div><h2 style="margin:4px 0 0">${esc(a.n)}</h2><div id="aktV">${aktVys(a,x)}</div></div>
   <div class="card"><div class="mu sm up">Čas</div>${aktCis("min",x.min,"min","30","Minúty")}
    <div class="chips" style="margin:10px 0 0">${[15,30,45,60,90,120].map(m=>`<button class="btn g" data-a="aktM" data-i="${m}">${m} min</button>`).join("")}</div>
    ${a.typ=="p"?P.map(pole).join(""):`${I.length?`<div class="mu sm up" style="margin:14px 0 8px">Intenzita</div><div class="seg w">${I.map((t,i)=>`<button class="${i==x.int?"on":""}" data-a="aktI" data-i="${i}">${t}</button>`).join("")}</div>`:""}`}</div>
   ${a.typ!="p"&&P.length?`<div class="card"><b>Presnejší výpočet</b><div class="mu sm" style="margin-top:2px">Nepovinné – čo vyplníš, s tým sa počíta namiesto intenzity.</div>${P.map(pole).join("")}
    ${P.includes("m")&&P.includes("km")?`<div class="seg w" style="margin:14px 0 0">${["Hore aj dole","Len výstup"].map((t,i)=>`<button class="${i==(x.hore?1:0)?"on":""}" data-a="aktH" data-i="${i}">${t}</button>`).join("")}</div>`:""}</div>`:""}
   <button class="btn big" style="width:100%" data-a="aktOk">Zapísať</button>
   <p class="mu sm snote" style="text-align:center;margin-top:14px" id="aktHow">${aktHow(a,x)}</p>`}}
});
const aktHow=(a,x)=>{const r=kcalAkt(a,akX(x));return AKT_HOW[r.how]+(r.how=="met"&&a.od?" Táto aktivita v tabuľke nie je – použitá je hodnota najpodobnejšej.":"")};
const aktVys=(a,x)=>{const X=akX(x),r=kcalAkt(a,X),m=a.typ=="p"&&X.skl>0?Math.round(X.kmh*X.min/60*1000*X.skl/100):0;
 return `<div style="font-size:34px;font-weight:800;margin-top:8px">≈ ${r.k} kcal</div><div class="mu sm">z toho ${r.net} kcal navyše oproti pokoju${r.v&&a.typ!="p"?" · "+f1(r.v).toString().replace(".",",")+" km/h":""}${a.typ=="p"&&r.v?" · "+f1(r.v*X.min/60).toString().replace(".",",")+" km":""}${m?" · nastúpaných "+m+" m":""}</div>`};
const aktObn=()=>{const e=S[tab].at(-1),a=aktF(e.p);setT("aktV",aktVys(a,e.x),1);setT("aktHow",aktHow(a,e.x))};
const AKT_MAX={min:1440,km:400,kmh:25,skl:40,m:9000,kg:60,W:600,po:500,sk:250,vk:9999};
// zápis hodnoty políčka: k = kľúč; vk = kalórie vlastnej aktivity, vn = jej názov
function aktSet(k,v){if(k=="vn")return AQ.n=v;if(k=="vk")return AQ.k=v;S[tab].at(-1).x[k]=cis(v)>AKT_MAX[k]?AKT_MAX[k]:v;aktObn()}
Object.assign(ACT,{
 aktC:c=>{AQ.c=c||"";AQ.q="";render()},
 aktM:m=>{aktSet("min",m);$('[data-af="min"]').value=m},
 aktI:i=>{S[tab].at(-1).x.int=i;render()},aktH:i=>{S[tab].at(-1).x.hore=i?1:0;render()},
 // − / ＋: posun na najbližší násobok kroku (kalórie po 10, čas po 5 min)
 aktK:(s,t)=>{const k=t.dataset.v,K={vk:10,min:5}[k]||AKT_P[k][2],v=cis(k=="vk"?AQ.k:S[tab].at(-1).x[k]),n=s>0?(Math.floor(v/K+1e-6)+1)*K:(Math.ceil(v/K-1e-6)-1)*K,o=Math.max(0,Math.min(AKT_MAX[k],Math.round(n*10)/10));
  $(`[data-af="${k}"]`).value=String(o).replace(".",",");aktSet(k,o)},
 aktOk:()=>{const e=S[tab].at(-1),a=aktF(e.p),x=akX(e.x),r=kcalAkt(a,x);if(!(x.min>0))return toast("Zadaj čas v minútach");if(a.typ=="p"&&!x.kmh)return toast("Zadaj rýchlosť");
  const c=v=>String(f1(v)).replace(".",","),km=a.typ=="p"?x.kmh*x.min/60:x.km;
  DB.act.push({n:[a.n,Math.round(x.min)+" min",km&&aktPol(a).some(p=>/km/.test(p))?c(km)+" km":"",a.typ=="p"?c(x.kmh)+" km/h":"",a.typ=="p"&&x.skl?"sklon "+c(x.skl)+" %":"",x.m&&aktPol(a).includes("m")?"+"+Math.round(x.m)+" m":""].filter(Boolean).join(" · "),k:r.k});
  delete DB.aktP[a.n];DB.aktP[a.n]={...e.x};const K=Object.keys(DB.aktP);if(K.length>12)delete DB.aktP[K[0]];
  AQ.q="";popN(1);toast("Zapísané: "+a.n+" · "+r.k+" kcal")},
 acta:()=>{const n=AQ.n.trim(),k=Math.round(cis(AQ.k));if(!n)return toast("Zadaj názov aktivity");if(!(k>0))return toast("Zadaj spálené kalórie");
  DB.act.push({n,k});AQ.n="";AQ.k=200;render();toast("Zapísané: "+n+" · "+k+" kcal")},
 dela:s=>{DB.act.splice(s,1);render()}});
root.addEventListener("input",e=>{if(mode!="app")return;const t=e.target;if(t.dataset.af)aktSet(t.dataset.af,t.value);
 if(t.id=="aq"){AQ.q=t.value;setT("alst",aktZoz(),1)}});
