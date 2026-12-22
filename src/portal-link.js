/* ============================================================
   PREPOJENIE APPKY S PORTÁLOM MAJITEĽA FITKA (server/portal.js, web /portal/)
   - cenník: ceny permanentiek sa načítajú z portálu – majiteľ ich mení tam, appka ich hneď ukáže
   - kúpa permanentky v appke → POST /api/app/nakup → okamžite v portáli (Prehľad, člen, Financie)
   - vstup cez turniket (QR / NFC, podpísaný) → src/vstup.js → POST /api/app/vstup → živá obsadenosť v portáli
   - oznam fitka (kampaň poslaná z portálu) sa v appke ukáže ako upozornenie
   - OZNAMY z portálu (sekcia Oznamy) → banner navrchu Domova + obrazovka „Oznamy fitka“ (DB.oznamy)
   Existujúce akcie appky len „obalíme“ – ak server nebeží, appka funguje ďalej po starom.
   Načíta sa po settings.js (ACT.plan už kontroluje platobnú kartu).
   ============================================================ */
DB.oznamy??=[]; // posledné stiahnuté oznamy – v DB, aby boli v telefóne aj bez internetu
const PLAN_ID=[];                  // id permanentiek z portálu v rovnakom poradí ako PRICES
const GYM=window.NEXUS_GYM||"";    // kód fitka (prázdne = fitko, ktoré je v portáli prepojené s appkou)
// moje fitko = id fitka z „Dostupné fitká“ (DB.me.fitId); server podľa neho nájde fitko v portáli NEXUS
const gymQ=q=>{if(GYM)q.set("gym",GYM);if(DB.me.fitId)q.set("fit",DB.me.fitId);return q};
const papi=(u,b,h)=>fetch(API+u,b?{method:"POST",headers:{"Content-Type":"application/json",...h},body:JSON.stringify({gym:GYM,fit:DB.me.fitId||"",...b})}:undefined).then(r=>r.json());

/* cenník, obsadenosť a oznam z portálu (pri štarte a potom každú minútu) */
async function portalSync(){
 try{const q=gymQ(new URLSearchParams());
  const s=typeof vKlucik=="function"&&vKlucik()&&vHlas();if(s)for(const k in s)q.set(k,s[k]); // podpísaná požiadavka → stav mojej permanentky
  const d=await papi("/api/app/fitko"+(q.size?"?"+q:""));
  if(!d.cennik){if(DB.fit.on){DB.fit.on=false;if(mode=="app")render()}return} // fitko nie je v portáli (404)
  const z0=!DB.fit.on;Object.assign(DB.fit,{on:true,n:d.nazov||"Fitko",prof:Array.isArray(d.hodiny),otv:Array.isArray(d.otv)?d.otv:null,kod:d.kod||"",plat:d.platba||"",obj:d.clen?.objednavka||(s?null:DB.fit.obj)||null,dt:d.cas?d.cas-Date.now():0}); // dt = o koľko idú hodiny servera inak (QR podpis)
  if(d.hodiny){DB.hours.length=0;DB.hourly.length=0;for(let h=6;h<22;h++){DB.hours.push(String(h));DB.hourly.push(d.hodiny[h])}} // obvyklá obsadenosť 6:00 – 21:00
  const novy=d.cennik.map(p=>[p.n,p.cena,p.dni]),zmena=JSON.stringify(novy)!=JSON.stringify(PRICES);
  PRICES.length=0;PRICES.push(...novy);PLAN_ID.length=0;PLAN_ID.push(...d.cennik.map(p=>p.id)); // PRICES je const – meníme obsah
  if(typeof d.obsadenost=="number"){DB.occ=d.obsadenost;DB.cap=d.kapacita||DB.cap}
  if(typeof vKlucik=="function"&&!s)vKluc(); // telefón ešte nemá kľúč na vstup → potichu ho skúsi vypýtať
  if(d.clen?.zlyKluc)vNeplati(); // recepcia telefón zablokovala alebo je spárovaný nový
  else if(d.clen){const pl=d.clen.do?d.clen.plan:"Bez permanentky",z=DB.me.until!=d.clen.do||DB.me.plan!=pl; // permanentka podľa fitka (nie podľa telefónu)
   if(d.clen.do){Object.assign(DB.me,{until:d.clen.do,plan:pl});Object.assign(DB.members[0],{1:pl,2:d.clen.do})}if(z&&mode=="app")render()}
  if(d.oznam&&ST.oznam!=d.oznam.id){ST.oznam=d.oznam.id;toast("📣 "+d.nazov+": "+d.oznam.n)}
  const oz=JSON.stringify(d.oznamy||[])!=JSON.stringify(DB.oznamy);if(oz){DB.oznamy.length=0;DB.oznamy.push(...(d.oznamy||[]))}
  if((zmena||z0||tab=="home")&&mode=="app")render()}
 catch(e){} // server nebeží → appka ostane pri vlastnom cenníku
}
portalSync();setInterval(portalSync,60000);

/* kúpa permanentky: skutočné fitko → objednávka, platiť začne po zaplatení na recepcii (platobná brána zatiaľ nie je);
   ukážkové fitko → platí hneď. Permanentku vždy určuje server, appka si ju sama nepridelí. */
const planApp=ACT.plan;let planBezi=false;
ACT.plan=async s=>{if(!DB.fit.on||!PLAN_ID[s])return planApp(s); // bez portálu ostáva pôvodné správanie
 if(planBezi)return;planBezi=true;
 try{const d=await papi("/api/app/nakup",{planId:PLAN_ID[s],platba:defCard()?"karta":"applepay",clen:{meno:DB.members[0][0],kod:DB.me.code,email:ST.auth?.email||""}},await socHl());
  if(!d.ok)return toast(d.error||"Portál fitka nákup neprijal");
  buy=false;if(d.kluc){DB.fit.kod=d.kod;vUloz(d.kod,{k:d.kluc,kod:d.clen})}
  if(d.caka){DB.fit.obj=d.plan;render();return toast(`Objednané: ${d.plan} – zaplať na recepcii, potom začne platiť`,true)}
  const p=PRICES[s];Object.assign(DB.me,{until:d.do,plan:p[0]});Object.assign(DB.members[0],{1:p[0],2:d.do,3:true});DB.tx.unshift([DB.members[0][0],p[0],p[1],ISO]);
  render();toast("Zakúpené: "+p[0]+" – zapísané aj v portáli fitka")}
 catch(e){toast("Bez internetu sa permanentka nedá kúpiť – skús to znova.")}finally{planBezi=false}};

/* vstup cez turniket (QR a NFC) – src/vstup.js */

/* oznamy fitka: banner navrchu Domova (max. 2, dôležité prvé) + obrazovka so všetkými.
   Domov appky len „obalíme“ – pôvodný obsah ostane pod bannerom. */
document.head.insertAdjacentHTML("beforeend",`<style>.ozfit{display:grid;gap:8px;margin:0 0 12px}.ozfit .ozb{display:flex;flex-direction:column;gap:2px;text-align:left;width:100%;background:linear-gradient(135deg,rgba(7,153,165,.25),rgba(7,153,165,.08));border:1px solid rgba(7,153,165,.45);border-radius:16px;padding:11px 13px;color:var(--tx);font-size:14px}
.ozfit .ozb span{color:var(--mu);font-size:13px}.ozfit .ozb.dol{background:linear-gradient(135deg,rgba(251,191,36,.28),rgba(251,191,36,.08));border-color:rgba(251,191,36,.55)}.ozfit .lnk2{justify-self:start}</style>`);
const homeApp=VIEWS.home;
VIEWS.home=(...a)=>{const v=homeApp(...a),L=DB.oznamy.slice(0,2);
 if(L.length)v.h=`<div class="ozfit">${L.map(o=>`<button class="ozb ${o.dolezite?"dol":""}" data-a="go" data-v="oznamyFitka">${o.ikona} <b>${esc(o.nadpis)}</b>${o.kratko!=null?(o.kratko?`<span>${esc(o.kratko)}</span>`:""):`<span>${esc(o.text)}</span>`}</button>`).join("")}${DB.oznamy.length>2?`<button class="lnk2" data-a="go" data-v="oznamyFitka">Všetky oznamy (${DB.oznamy.length}) ›</button>`:""}</div>`+v.h;
 return v};
VIEWS.oznamyFitka=()=>({t:"Oznamy fitka",h:DB.oznamy.map(o=>`<div class="card"><b>${o.ikona} ${esc(o.nadpis)}</b><p style="margin:6px 0;white-space:pre-wrap">${esc(o.text)}</p><div class="mu sm">${o.od?new Date(o.od).toLocaleDateString("sk-SK"):""}${o.do?" – "+new Date(o.do).toLocaleDateString("sk-SK"):""}</div></div>`).join("")||'<p class="mu">Fitko zatiaľ nemá žiadne oznamy.</p>'});
