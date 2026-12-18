/* ============================================================
   VSTUP DO FITKA – QR kód a NFC (overuje server, server/vstup.js)
   A) Môj QR v appke → čítačka na turnikete. QR sa mení každých 30 s:
      F1:<kód fitka>:<kód člena>:<okno>:<podpis>, podpis = HMAC-SHA256(kľúč člena, "kód.okno").
      Kľúč (DB.me.qk) dostane telefón od servera raz (pri kúpe permanentky / prvom vstupe),
      podpis sa počíta v telefóne – QR funguje aj bez internetu (napr. v suteréne pri turnikete).
   B) Tlačidlo „QR pri vstupe“ → kamera prečíta QR fitka (tablet pri pulte / na turnikete) → server.
   C) NFC nálepka pri turnikete: Android appka sa po priložení otvorí sama (MainActivity.java),
      tlačidlo „Vstúpiť (NFC)“ na Domove už nie je (nefungovalo) – ACT.nfc ostáva; iPhone otvorí odkaz v Safari.
   Načíta sa po portal-link.js (papi, portalSync), kamera.js a native.js (PL).
   ============================================================ */

/* ---------- SHA-256 a HMAC (synchrónne, aby sa QR dal nakresliť hneď pri vykreslení) ---------- */
const K256=(()=>{const p=[];for(let n=2;p.length<64;n++)if(p.every(x=>n%x))p.push(n);return p.map(x=>(Math.cbrt(x)%1)*2**32|0)})(); // konštanty z odmocnín prvočísel
function sha256(m){const H=[2,3,5,7,11,13,17,19].map(x=>(Math.sqrt(x)%1)*2**32|0),l=m.length,n=(l+72>>6)<<6,b=new Uint8Array(n),dv=new DataView(b.buffer),W=new Int32Array(64);
 b.set(m);b[l]=128;dv.setUint32(n-4,l*8);
 const r=(x,k)=>x>>>k|x<<32-k;
 for(let o=0;o<n;o+=64){for(let i=0;i<16;i++)W[i]=dv.getInt32(o+i*4);
  for(let i=16;i<64;i++)W[i]=(r(W[i-15],7)^r(W[i-15],18)^W[i-15]>>>3)+W[i-7]+(r(W[i-2],17)^r(W[i-2],19)^W[i-2]>>>10)+W[i-16]|0;
  let[a,bb,c,d,e,f,g,h]=H;
  for(let i=0;i<64;i++){const t1=h+(r(e,6)^r(e,11)^r(e,25))+(e&f^~e&g)+K256[i]+W[i]|0,t2=(r(a,2)^r(a,13)^r(a,22))+(a&bb^a&c^bb&c)|0;h=g;g=f;f=e;e=d+t1|0;d=c;c=bb;bb=a;a=t1+t2|0}
  [a,bb,c,d,e,f,g,h].forEach((x,i)=>H[i]=H[i]+x|0)}
 const out=new Uint8Array(32),ov=new DataView(out.buffer);H.forEach((x,i)=>ov.setInt32(i*4,x));return out}
function hmac(kHex,s){const k=new Uint8Array(64),m=new TextEncoder().encode(s),ip=new Uint8Array(64+m.length),op=new Uint8Array(96);
 k.set((kHex.match(/../g)||[]).map(x=>parseInt(x,16)));
 for(let i=0;i<64;i++){ip[i]=k[i]^54;op[i]=k[i]^92}ip.set(m,64);op.set(sha256(ip),64);return sha256(op)}
const b64u=b=>btoa(String.fromCharCode(...b)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
const podpisV=(k,s)=>b64u(hmac(k,s)).slice(0,16); // rovnaký ako podpis() na serveri

/* ---------- A) môj QR kód (mení sa každých 30 s) ---------- */
const vOkno=()=>Math.floor((Date.now()+(DB.fit.dt||0))/30000); // čas podľa servera (hodiny v telefóne môžu ísť vedľa)
const vPodpis=t=>podpisV(DB.me.qk,DB.me.code+"."+t);
const qrClen=()=>{if(!DB.me.qk)return DB.me.code;const t=vOkno();return `F1:${DB.fit.kod||""}:${DB.me.code}:${t}:${vPodpis(t)}`};
const qrV=px=>`<span class="qrv" data-s="${px}">${qr(qrClen()).replace('width="190" height="190"',`width="${px}" height="${px}"`)}</span>`;
let vPosl=0;
setInterval(()=>{const t=vOkno();if(t==vPosl)return;vPosl=t; // nové okno → prekreslíme len QR (nie celú obrazovku)
 document.querySelectorAll(".qrv").forEach(e=>e.innerHTML=qr(qrClen()).replace('width="190" height="190"',`width="${e.dataset.s}" height="${e.dataset.s}"`))},2000);

// kľúč na podpisovanie si appka vypýta raz (server ho vydá len prvému telefónu člena)
async function vKluc(){if(DB.me.qk)return true;if(!DB.fit.on)return false;
 try{const d=await papi("/api/app/kluc",{kod:DB.me.code});if(d.kluc){DB.me.qk=d.kluc;DB.fit.kod=d.kod;render();return true}
  if(d.error&&/vydaný/.test(d.error))toast(d.error)}catch(e){}
 return false}

/* ---------- B) a C): appka pošle serveru dôkaz „som pri turnikete“ + svoj podpis ---------- */
function vPred(){ // rovnaké kontroly ako predtým: fitko prepojené a platná permanentka
 if(!DB.fit.on){toast("Tvoje fitko ešte nie je pripojené k NEXUS – vstup cez appku zatiaľ nejde.");return false}
 if(left()<=0){buy=true;render();toast(DB.me.plan=="Bez permanentky"?"Nemáš permanentku – turniket ťa nepustí. Kúp si ju tu v appke.":"Permanentka je expirovaná – turniket ťa nepustí. Najprv si ju predĺž.");return false}
 return true}
async function vstupPoslat(x){
 if(window.ONB)return toast("Najprv dokonči úvodné nastavenie appky");
 if(!DB.fit.on)await portalSync();
 if(!vPred())return;
 if(!await vKluc())return toast("Appka nemá kľúč na vstup – kúp si permanentku v appke alebo ti ho obnovia na recepcii.");
 const t=vOkno();
 try{const d=await papi("/api/app/vstup",{kod:DB.me.code,t,sig:vPodpis(t),...x});
  if(d.ok)vstupOk(d);else{toast(d.error||"Turniket ťa nepustil");PL.Haptics?.notification({type:"ERROR"}).catch(()=>{})}}
 catch(e){toast("Bez internetu – ukáž svoj QR kód čítačke na turnikete.")}}
function vstupOk(d){DB.me.gym=true;if(typeof d.obsadenost=="number")DB.occ=d.obsadenost;
 DB.cnt.vstupy++;if(new Date().getHours()<7)DB.cnt.ranne++; // odznaky
 soc("profil",{...prof(),vstup:true});render(); // ostatní uvidia zelenú bodku „vo fitku“
 toast(`Turniket${d.turniket?" „"+d.turniket+"“":""} otvorený – vitaj, ${DB.me.name}!`,true)} // toast až po prekreslení (inak by zmizol)

// prečítaný QR (kamera): QR fitka, alebo odkaz NFC nálepky vytlačený ako QR
function vstupQRkod(s){s=String(s).trim();
 if(/^FT1:/.test(s))return vstupPoslat({qr:s,gym:s.split(":")[1]});
 if(/[?&]vstup=/.test(s))return vstupUrl(s);
 toast(/^F1:/.test(s)?"Toto je QR kód člena – ten ukáž čítačke na turnikete.":"Toto nie je QR kód vstupu NEXUS")}
// odkaz z NFC nálepky: …?vstup=<kód fitka>.<id nálepky>&e=…&c=… (NTAG 424 DNA) alebo &t=… (obyčajná nálepka)
function vstupUrl(u){let q;try{q=new URL(u).searchParams}catch(e){return}
 const[gym,tag]=String(q.get("vstup")||"").split(".");if(!tag)return;
 vstupPoslat({gym,nfc:{tag,e:q.get("e")||"",c:q.get("c")||"",t:q.get("t")||""}})}

/* ---------- tlačidlá ---------- */
Object.assign(ACT,{
 vstupQR:()=>{if(vPred())kamOpen("vstup")},
 nfc:async()=>{if(!vPred())return;
  if("NDEFReader" in window){ // Chrome na Androide vie čítať NFC priamo
   try{const r=new NDEFReader(),ac=new AbortController();await r.scan({signal:ac.signal});
    toast("Prilož telefón k NFC nálepke NEXUS pri turnikete");setTimeout(()=>ac.abort(),30000);
    r.onreading=e=>{const x=e.message.records.find(x=>x.recordType=="url");if(x){ac.abort();vstupUrl(new TextDecoder().decode(x.data))}}}
   catch(e){toast("NFC sa nepodarilo zapnúť – zapni NFC v telefóne alebo použi QR.")}}
  else toast(NATIVE&&/android/i.test(navigator.userAgent)?"Prilož telefón k NFC nálepke NEXUS pri turnikete – appka ťa pustí sama.":"Prilož telefón k NFC nálepke NEXUS pri turnikete (na iPhone sa otvorí Safari). Nejde? Použi QR pri vstupe.")}});

/* ---------- odkaz z NFC nálepky pri otvorení appky ---------- */
if(/[?&]vstup=/.test(location.search)){const u=location.href,z=location.search.replace(/[?&](vstup|e|c|t)=[^&]*/g,"").replace(/^&/,"?"); // odkaz z adresy zmažeme (aby sa po obnovení neposlal znova)
 history.replaceState(null,"",location.pathname+z);setTimeout(()=>vstupUrl(u),400)}
window.addEventListener("nexusNfc",e=>e.url&&vstupUrl(e.url)); // natívna Android appka (MainActivity.java)
