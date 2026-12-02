/* ============================================================
   PREPOJENIE APPKY S PORTÁLOM MAJITEĽA FITKA (server/portal.js, web /portal/)
   - cenník: ceny permanentiek sa načítajú z portálu – majiteľ ich mení tam, appka ich hneď ukáže
   - kúpa permanentky v appke → POST /api/app/nakup → okamžite v portáli (Prehľad, člen, Financie)
   - vstup cez turniket (NFC) → POST /api/app/vstup → živá obsadenosť v portáli
   - oznam fitka (kampaň poslaná z portálu) sa v appke ukáže ako upozornenie
   Existujúce akcie appky len „obalíme“ – ak server nebeží, appka funguje ďalej po starom.
   Načíta sa po settings.js (ACT.plan už kontroluje platobnú kartu).
   ============================================================ */
const PLAN_ID=[];                  // id permanentiek z portálu v rovnakom poradí ako PRICES
const GYM=window.FORMA_GYM||"";    // kód fitka (prázdne = fitko, ktoré je v portáli prepojené s appkou)
const papi=(u,b)=>fetch(API+u,b?{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({gym:GYM,...b})}:undefined).then(r=>r.json());

/* cenník, obsadenosť a oznam z portálu (pri štarte a potom každú minútu) */
async function portalSync(){
 try{const d=await papi("/api/app/fitko"+(GYM?"?gym="+encodeURIComponent(GYM):""));if(!d.cennik)return;
  const novy=d.cennik.map(p=>[p.n,p.cena,p.dni]),zmena=JSON.stringify(novy)!=JSON.stringify(PRICES);
  PRICES.length=0;PRICES.push(...novy);PLAN_ID.length=0;PLAN_ID.push(...d.cennik.map(p=>p.id)); // PRICES je const – meníme obsah
  if(typeof d.obsadenost=="number"){DB.occ=d.obsadenost;DB.cap=d.kapacita||DB.cap}
  if(d.oznam&&ST.oznam!=d.oznam.id){ST.oznam=d.oznam.id;toast("📣 "+d.nazov+": "+d.oznam.n)}
  if(zmena&&mode=="app")render()}
 catch(e){} // server nebeží → appka ostane pri vlastnom cenníku
}
portalSync();setInterval(portalSync,60000);

/* kúpa permanentky: po úspešnej platbe v appke ju zapíšeme aj do portálu fitka */
const planApp=ACT.plan;
ACT.plan=s=>{const u0=DB.me.until;planApp(s);
 if(DB.me.until==u0||!PLAN_ID[s])return; // nákup neprebehol (chýba karta) alebo cenník nie je z portálu
 papi("/api/app/nakup",{planId:PLAN_ID[s],platba:defCard()?"karta":"applepay",clen:{meno:DB.members[0][0],kod:DB.me.code,email:ST.auth?.email||""}})
  .then(d=>{if(d.ok){DB.me.until=d.do;DB.members[0][2]=d.do;render()}else toast(d.error||"Portál fitka nákup neprijal")}).catch(()=>{})};

/* vstup cez turniket (NFC v appke) → obsadenosť v portáli */
const nfcApp=ACT.nfc;
ACT.nfc=()=>{nfcApp();papi("/api/app/vstup",{kod:DB.me.code}).then(d=>{if(d.ok)DB.occ=d.obsadenost;else if(d.error)toast(d.error)}).catch(()=>{})};
