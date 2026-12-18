/* ============================================================
   ČIAROVÉ KÓDY – zápis jedla naskenovaním kódu na obale
   Postup hľadania kódu:
   1) naše značkové produkty (KODY: kód → názov v POTR; kódy z Open Food Facts)
   2) produkty komunity – pridali ich používatelia appky (server: /api/produkty, vidí ich každý)
   3) Open Food Facts (otvorená databáza, milióny produktov)
   4) nič sa nenašlo → používateľ produkt pomenuje, odfotí, zapíše hodnoty z etikety a pridá ho pre všetkých
   Kamera: panel zdola v kamera.js (BarcodeDetector, na iPhone knižnica ZXing). Obrazovka „kod“ s p="r" = ručné zadanie čísla.
   Načítava sa po strava.js a produkty.js (používa VIEWS, ACT, getF, offProduct, API).
   ============================================================ */
const KODY={"90453922":"Red Bull","90456435":"Red Bull Sugarfree","5060335632302":"Monster Energy","5059883235882":"Myprotein FlavPowders Chocolate Brownie (ochucovací prášok)","5056784901120":"Monster Ultra (bez cukru)",
 "9317293902074":"Burn","5942204005915":"Rockstar","5999884034483":"Hell Energy","8595681009296":"Big Shock! Original","8595231217676":"Semtex",
 "5900334023247":"Tiger Energy","4056489968436":"Kong Strong (Lidl)","852480007112":"Celsius","810044577501":"Redcon1 Total War",
 "810085819837":"Ghost Legend","850017020436":"Gorilla Mode","810131951863":"Bucked Up","850006414659":"Kaged Pre-Kaged",
 "5056569900027":"Cellucor C4 Original","7802820701012":"Powerade","8001160002981":"Gatorade","3175681076204":"Isostar Hydrate & Perform",
 "860003000113":"Run Gum Energy Gum","850078273000":"Neuro Energy Gum","8595231217164":"Kofola","5449000000996":"Cola",
 "5000112594218":"Cola bez cukru","3017620425035":"Orieškový krém (Nutella)"};
const kz=c=>String(c).replace(/\D/g,"").replace(/^0+/,"");  // kód bez úvodných núl (EAN-13 aj UPC-A s nulou)
POTR.forEach(p=>{const k=Object.keys(KODY).find(k=>KODY[k]==p.n);if(k)p.kod=k}); // kód aj priamo pri potravine

/* produkty komunity – načítané zo servera (fotky sú v nich, preto ich neukladáme do telefónu) */
let KOMP=[],kodStream=null;
async function komLoad(){try{const r=await fetch(API+"/api/produkty");if(r.ok)KOMP=await r.json()}catch(e){}}
document.addEventListener("DOMContentLoaded",komLoad);
const komF=kod=>{const p=KOMP.find(p=>p.kod==kod);return p&&{...p,e:"🛒",u:"balenie",ml:!!p.ml}};

/* hľadanie kódu: naša databáza → komunita → Open Food Facts → nový produkt */
async function kodFind(c){c=kz(c);if(c.length<6)return toast("Zadaj celé číslo pod čiarovým kódom");
 kodStop();const msg=t=>{const m=document.getElementById("kodm");if(m)m.textContent=t};msg("Hľadám "+c+"…");
 const open=(v,p)=>{const L=S[tab],bt=L.at(-1).v=="kod"?L.pop().bt:curT;L.push({v,p,bt});render("push")}; // skener nahradíme výsledkom
 const our=Object.keys(KODY).find(k=>kz(k)==c),i=our?POTR.findIndex(p=>p.n==KODY[our]):-1;
 if(i>=0)return open("fdet","p"+i);
 if(!KOMP.length)await komLoad();
 const k=KOMP.find(p=>kz(p.kod)==c);if(k)return open("fdet","k"+k.kod);
 try{const u=k=>"https://world.openfoodfacts.org/api/v2/product/"+k+"?fields=product_name,product_name_sk,product_name_cs,brands,image_front_small_url";
  const daj=k=>fetch(u(k),{signal:AbortSignal.timeout?.(9000)}).then(r=>r.json()).catch(e=>{if(e.name=="TimeoutError"||e.name=="AbortError")throw e;return{status:0}});
  let d=await daj(c);if(d.status!=1&&c.length==12)d=await daj("0"+c);if(d.status!=1&&c.length==13&&c[0]=="0")d=await daj(c.slice(1));
  if(d.status==1&&offName(d.product)){OFF.h[c]={code:c,n:offName(d.product),b:brand(d.product.brands),img:d.product.image_front_small_url||""};return open("fdet","o"+c)}}
 catch(e){return msg("Nepodarilo sa spojiť s databázou produktov. Skontroluj internet.")}
 NP2={kod:c,n:"",img:"",k:"",p:"",s:"",f:"",su:"",fi:"",sa:"",g:"",ml:false};open("kodnew",c)}

/* kamera: video + BarcodeDetector každých 250 ms; po odchode z obrazovky sa kamera vypne */
function kodStop(){kodStream?.getTracks().forEach(t=>t.stop());kodStream=null}
async function kodCam(){const v=document.getElementById("kvid");if(!v||!("BarcodeDetector" in window)||!navigator.mediaDevices)return;
 try{kodStream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}});v.srcObject=kodStream;await v.play()}
 catch(e){const m=document.getElementById("kodm");if(m)m.textContent="Kamera nie je povolená – napíš číslo pod kódom.";return}
 const det=new BarcodeDetector({formats:["ean_13","ean_8","upc_a","upc_e"]});
 const loop=async()=>{if(!kodStream)return;if(!document.body.contains(v))return kodStop();
  try{const b=await det.detect(v);if(b[0])return kodFind(b[0].rawValue)}catch(e){}
  setTimeout(loop,250)};loop()}

/* nový produkt (nenájdený kód): názov, fotka, hodnoty na 100 g z etikety */
let NP2=null;
const NUT=[["k","Energia","kcal"],["p","Bielkoviny","g"],["s","Sacharidy","g"],["su","z toho cukry","g"],["f","Tuky","g"],["fi","Vláknina","g"],["sa","Soľ","g"]];
function kodImg(file){if(!file)return;const img=new Image(),u=URL.createObjectURL(file);
 img.onload=()=>{const s=Math.min(1,480/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
  c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);kodRead();NP2.img=c.toDataURL("image/jpeg",.8);render()};img.src=u}
const kodRead=()=>{NP2.n=val("pn2");NUT.forEach(([k])=>NP2[k]=val("pv"+k));NP2.g=val("pg2")}; // pred prekreslením si zapamätáme, čo je napísané

Object.assign(VIEWS,{
 kod:p=>{const cam=p!="r"&&"BarcodeDetector" in window;setTimeout(kodCam,50);return{t:"Čiarový kód",h:`${cam?`<div class="kodv"><video id="kvid" playsinline muted></video><i class="kodr"></i></div>`:""}
  <div class="mu sm" id="kodm" style="text-align:center;margin:10px 0">${cam?"Namier kameru na čiarový kód na obale.":p=="r"?"Napíš číslo pod čiarovým kódom.":"Tento prehliadač nevie čítať kód z kamery – napíš číslo pod čiarovým kódom."}</div>
  <div class="card"><div class="row" style="gap:6px"><input id="kodq" inputmode="numeric" placeholder="Číslo pod kódom, napr. 90453922" aria-label="Číslo čiarového kódu"><button class="btn" data-a="kodok">Hľadať</button></div></div>
  <p class="mu sm" style="text-align:center">Hľadá v našich produktoch, v produktoch od komunity a v databáze Open Food Facts.</p>`}},
 kodnew:c=>{const n=NP2||{kod:c};return{t:"Nový produkt",h:`<div class="card warn">Produkt s kódom <b>${esc(c)}</b> sme nenašli. Pridaj ho – uvidia ho všetci používatelia NEXUS.</div>
  <div class="lab">Fotka obalu</div><button class="kodph" data-a="kodfoto" aria-label="Odfotiť produkt">${n.img?`<img src="${n.img}" alt="">`:`${CAM}<span>Odfotiť produkt</span>`}</button>
  <div class="lab">Názov</div><input id="pn2" value="${esc(n.n||"")}" placeholder="napr. Proteínová tyčinka Lieskový orech" maxlength="80">
  <div class="lab">Čo to je</div>${seg("kodml","",["Jedlo (g)","Nápoj (ml)"],n.ml?"Nápoj (ml)":"Jedlo (g)")}
  <div class="lab">Hodnoty na 100 ${n.ml?"ml":"g"} (z etikety)</div><div class="grp">${NUT.map(([k,l,u])=>`<label class="rw ${k=="su"?"sub":""}"><span>${l}</span><span class="row" style="gap:6px"><input id="pv${k}" inputmode="decimal" value="${esc(n[k]??"")}" style="width:88px;text-align:right" aria-label="${l}"><span class="mu sm" style="width:28px">${u}</span></span></label>`).join("")}
   <label class="rw"><span>Balenie / porcia</span><span class="row" style="gap:6px"><input id="pg2" inputmode="numeric" value="${esc(n.g||"")}" placeholder="100" style="width:88px;text-align:right" aria-label="Balenie"><span class="mu sm" style="width:28px">${n.ml?"ml":"g"}</span></span></label></div>
  <button class="btn big" style="width:100%;margin-top:14px" data-a="kodsave">Pridať produkt</button>`}}
});
Object.assign(ACT,{
 // kodOpen (tlačidlo vo výbere jedla) otvára panel s kamerou – kamera.js
 kodml:v=>{kodRead();NP2.ml=v=="Nápoj (ml)";render()},
 kodok:()=>kodFind(val("kodq")),
 kodfoto:()=>{kodRead();const i=document.createElement("input");i.type="file";i.accept="image/*";i.setAttribute("capture","environment");i.onchange=()=>kodImg(i.files[0]);i.click()},
 kodsave:async()=>{kodRead();const b={...NP2,by:DB.me.name||""};
  if(!b.img)return toast("Odfoť produkt");if(b.n.trim().length<2)return toast("Zadaj názov");if(b.k==="")return toast("Zadaj kalórie na 100 g");
  NUT.forEach(([k])=>b[k]=parseFloat(String(b[k]).replace(",","."))||0);b.g=parseFloat(b.g)||100;
  try{const r=await fetch(API+"/api/produkty",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b)}),d=await r.json();
   if(!r.ok)throw new Error(d.error||"Chyba servera");KOMP.push(d);NP2=null;toast("Produkt pridaný pre všetkých");
   const L=S[tab],bt=L.pop().bt;L.push({v:"fdet",p:"k"+d.kod,bt});render()}
  catch(e){toast(e.message=="Failed to fetch"?"Server nie je dostupný":e.message)}}
});
