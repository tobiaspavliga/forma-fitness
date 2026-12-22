/* ============================================================
   VSTUP DO FITKA – QR kód a NFC (overuje server, server/vstup.js)
   A) Môj QR v appke → čítačka na turnikete. QR sa mení každých 10 s a platí najviac 20 s na jeden vstup:
      F2:<kód fitka>:<kód člena>:<okno>:<podpis>, podpis = HMAC-SHA256(kľúč člena, "Q.fitko.kód.okno").
      Podpis sa počíta v telefóne – QR funguje aj bez internetu (napr. v suteréne pri turnikete).
   Kľúč dostane len prihlásený telefón, ktorý recepcia spárovala jednorazovým kódom (panel „paruj“).
      Je iba v tomto telefóne (localStorage „nexus.vstup“) – NIE v DB, lebo tá sa ukladá aj do databázy
      a kľúč by tak mal každý telefón, kde sa človek prihlási.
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

/* ---------- kľúč na vstup: {uid: čí je, K: {kód fitka: {k: kľúč, kod: kód člena}}} ---------- */
const VKL="nexus.vstup";
delete DB.me.qk; // staršie verzie ho mali v DB (aj v databáze) – ten už neplatí
const vUid=()=>AU.user?.id||(typeof clStav=="function"&&clStav().uid)||""; // bez internetu ešte nevieme, kto je prihlásený → majiteľ údajov v telefóne
const vCitaj=()=>{let z;try{z=JSON.parse(localStorage.getItem(VKL))}catch(e){}return z?.K&&z.uid===vUid()?z:{uid:vUid(),K:{}}}; // kľúč iného účtu sa nepoužije
const vKlucik=()=>vCitaj().K[DB.fit.kod]||null;
const vUloz=(gym,k)=>{const z=vCitaj();if(k)z.K[gym]=k;else delete z.K[gym];localStorage.setItem(VKL,JSON.stringify(z))};

/* ---------- A) môj QR kód (mení sa každých 10 s) ---------- */
const V_OKNO=10000; // rovnaké ako OKNO_QR na serveri
const vCas=()=>Date.now()+(DB.fit.dt||0); // čas podľa servera (hodiny v telefóne môžu ísť vedľa)
const vPodpis=t=>{const k=vKlucik();return podpisV(k.k,`A.${DB.fit.kod}.${k.kod}.${t}`)}; // podpis požiadavky na server
const vHlas=()=>{const t=Math.floor(vCas()/1000);return{kod:vKlucik().kod,t,sig:vPodpis(t)}}; // „som to ja“ pre server (vstup, rezervácie, stav permanentky)
const qrClen=()=>{const k=vKlucik();if(!k)return"";const t=Math.floor(vCas()/V_OKNO);return`F2:${DB.fit.kod}:${k.kod}:${t}:${podpisV(k.k,`Q.${DB.fit.kod}.${k.kod}.${t}`)}`};
const qrObr=px=>{const t=qrClen();return t?qr(t).replace('width="190" height="190"',`width="${px}" height="${px}"`):""};
const qrV=px=>`<span class="qrv" data-s="${px}">${qrObr(px)}</span>`;
let vPosl=0,vOtv=0; // vOtv = odkedy je otvorený veľký QR kód (čas servera), 0 = zatvorený
setInterval(()=>{const n=vCas(),t=Math.floor(n/V_OKNO);
 const z=Math.ceil((V_OKNO-n%V_OKNO)/1000);document.querySelectorAll(".qrzost").forEach(e=>{if(e.dataset.z!=z){e.dataset.z=z;e.firstElementChild.style.width=z*10+"%"}});
 if(t!=vPosl){vPosl=t;document.querySelectorAll(".qrv").forEach(e=>e.innerHTML=qrObr(e.dataset.s))} // nové okno → prekreslíme len QR (nie celú obrazovku)
 const otv=mode=="app"&&SH?.v=="qr"&&!!vKlucik()&&!document.hidden;
 if(otv!=!!vOtv){vOtv=otv?n:0;PL.NexusObrazovka?.qr({zap:otv}).catch(()=>{});if(otv)vSleduj(vOtv)} // Android: jas naplno, zákaz screenshotu
},250);

/* kým je QR otvorený, pýtame sa servera, ako dopadlo priloženie k čítačke → aj telefón ukáže „Vitaj“ alebo dôvod */
async function vSleduj(od){let vid="";
 while(vOtv===od){
  try{const q=gymQ(new URLSearchParams(vHlas()));q.set("gym",DB.fit.kod);const d=await papi("/api/app/vstup-stav?"+q),p=d.posl;
   if(vOtv!==od)return;
   if(d.d=="NEPLATNY_PODPIS"||d.d=="NESPAROVANY"){vNeplati();return}
   if(p&&p.t>=od-1000&&p.id!=vid){vid=p.id;
    if(p.ok){SH=null;if(p.von){DB.me.gym=false;render();toast("Dovidenia, "+DB.me.name+"!",true)}
     else if(p.caka){render();toast("Overené – o vstupe rozhodne systém fitka",true)}
     else vstupOk(d);return}
    toast("Turniket ťa nepustil: "+p.text);PL.Haptics?.notification({type:"ERROR"}).catch(()=>{})}}
  catch(e){} // bez internetu QR funguje ďalej, len telefón nevie výsledok
  await new Promise(r=>setTimeout(r,2000))}}
// recepcia telefón zablokovala alebo je spárovaný nový → kľúč zahodíme
function vNeplati(){vUloz(DB.fit.kod,null);SH=null;if(mode=="app")render();toast("Tento telefón už nie je spárovaný s fitkom. Nový párovací kód ti dá recepcia.")}

/* ---------- spárovanie telefónu ---------- */
// par = kód z recepcie; bez neho dostane kľúč len telefón, z ktorého účet člena vznikol (nákup v appke)
async function vParuj(par,gym){
 const d=await papi("/api/app/kluc",{...(gym?{gym}:{}),par},await socHl());
 if(!d.kluc)return d.error||"Telefón sa nepodarilo spárovať";
 DB.fit.kod=d.kod;vUloz(d.kod,{k:d.kluc,kod:d.clen});vPosl=0;return""}
let vSkus=""; // tiché vypýtanie skúšame raz za spustenie pre každé fitko
async function vKluc(){if(vKlucik())return true;if(!DB.fit.on||vSkus==DB.fit.kod)return false;vSkus=DB.fit.kod;
 try{if(!await vParuj()){if(mode=="app")render();return true}}catch(e){}return false}
async function vSparujKod(kod,gym){
 if(SB&&!AU.user&&!UK_ZAP)return toast("Najprv sa v appke prihlás do svojho účtu");
 if(String(kod).replace(/[^a-z0-9]/gi,"").length!=8)return toast("Párovací kód má 8 znakov – dá ti ho recepcia");
 let ch;try{ch=await vParuj(kod,gym)}catch(e){ch="Bez internetu sa telefón nedá spárovať – skús to znova."}
 if(ch)return toast(ch);
 SH=null;render();toast("Telefón je spárovaný – odteraz ťa pustí turniket",true);portalSync()}
SHEETS.paruj=()=>hdl("Spárovať telefón")+`<div class="shc"><p class="mu sm" style="margin:0 0 12px">Na recepcii si vypýtaj párovací kód. Spáruje sa len tento telefón – ak máš starý, prestane turniket otvárať.</p>
 <button class="btn big" data-a="vstupQRpar">Naskenovať kód z recepcie</button>
 <div class="row" style="margin-top:12px;gap:8px"><input id="parK" placeholder="ABCD-EFGH" maxlength="12" autocapitalize="characters" autocomplete="off" spellcheck="false" aria-label="Párovací kód" style="flex:1;min-width:0;text-transform:uppercase"><button class="btn g" data-a="parOk">Spárovať</button></div></div>`;

/* ---------- B) a C): appka pošle serveru dôkaz „som pri turnikete“ + svoj podpis ---------- */
function vPred(){ // fitko musí byť prepojené
 if(!DB.fit.on){toast("Tvoje fitko ešte nie je pripojené k NEXUS – vstup cez appku zatiaľ nejde.");return false}
 return true} // permanentku overí server – fitko ju môže viesť aj vo vlastnom systéme
async function vstupPoslat(x){
 if(window.ONB)return toast("Najprv dokonči úvodné nastavenie appky");
 if(!DB.fit.on)await portalSync();
 if(!vPred())return;
 if(!await vKluc()){SH={v:"paruj",p:"",fresh:true};render();return toast("Najprv spáruj telefón – kód ti dá recepcia.")}
 try{const d=await papi("/api/app/vstup",{...x,...vHlas()});
  if(d.ok)vstupOk(d);else{if(d.d=="BEZ_PERMANENTKY"){buy=true;render()}toast(d.error||"Turniket ťa nepustil");PL.Haptics?.notification({type:"ERROR"}).catch(()=>{})}}
 catch(e){toast("Bez internetu – ukáž svoj QR kód čítačke na turnikete.")}}
function vstupOk(d){DB.me.gym=true;if(typeof d.obsadenost=="number")DB.occ=d.obsadenost;
 DB.cnt.vstupy++;if(new Date().getHours()<7)DB.cnt.ranne++; // odznaky
 soc("profil",{...prof(),vstup:true});render(); // ostatní uvidia zelenú bodku „vo fitku“
 toast(`Turniket${d.turniket?" „"+d.turniket+"“":""} otvorený – vitaj, ${DB.me.name}!`,true)} // toast až po prekreslení (inak by zmizol)

// prečítaný QR (kamera): QR fitka, alebo odkaz NFC nálepky vytlačený ako QR
function vstupQRkod(s){s=String(s).trim();
 const p=s.match(/^NXP:([A-Z0-9-]+):([A-Z0-9-]{8,9})$/);if(p)return vSparujKod(p[2],p[1]); // párovací kód z recepcie
 if(/^FT1:/.test(s))return vstupPoslat({qr:s,gym:s.split(":")[1]});
 if(/[?&]vstup=/.test(s))return vstupUrl(s);
 toast(/^F[12]:/.test(s)?"Toto je QR kód člena – ten ukáž čítačke na turnikete.":"Toto nie je QR kód vstupu NEXUS")}
// odkaz z NFC nálepky: …?vstup=<kód fitka>.<id nálepky>&e=…&c=… (NTAG 424 DNA) alebo &t=… (obyčajná nálepka)
function vstupUrl(u){let q;try{q=new URL(u).searchParams}catch(e){return}
 const[gym,tag]=String(q.get("vstup")||"").split(".");if(!tag)return;
 vstupPoslat({gym,nfc:{tag,e:q.get("e")||"",c:q.get("c")||"",t:q.get("t")||""}})}

/* ---------- tlačidlá ---------- */
Object.assign(ACT,{
 vstupQR:()=>{if(vPred())kamOpen("vstup")},
 vstupQRpar:()=>{SH=null;render();kamOpen("vstup")},parOk:()=>vSparujKod($("#parK")?.value||""),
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
setTimeout(portalSync,600); // prvá synchronizácia prebehla skôr, než bol známy kľúč na vstup → stav permanentky hneď, nie až o minútu
