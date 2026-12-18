/* ============================================================
   KAMERA ZDOLA – panel so živým obrazom kamery (podobne ako v Gemini)
   Appka ostane vidno hore, kamera je v zaoblenom paneli dole:
   ‹ zavrieť · veľké biele tlačidlo · vpravo ďalšia možnosť.
   Tri režimy:
   - "foto": spúšť odfotí jedlo → AI ho rozpozná (scanData v strava.js); vpravo výber z galérie
   - "kod":  čiarový kód sa číta sám z obrazu; vpravo ručné zadanie čísla
     Čítanie kódu: BarcodeDetector (Android Chrome), inak knižnica ZXing (iPhone Safari) –
     src/vendor/zxing.js sa stiahne až pri prvom otvorení, aby appka štartovala rýchlo.
   - "vstup": QR kód fitka pri pulte / turnikete → vstupQRkod v src/vstup.js
   Vpravo hore je baterka – zapne skutočné svetlo telefónu pri fotke jedla, čiarovom kóde aj QR.
   Panel nie je súčasťou render() – pri prekreslení appky ho len znova vložíme do .phone.
   Načítava sa po kody.js (používa scanData, kodFind, scanFile, toast).
   ============================================================ */
const BATERKA='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h10v4l-2.5 3.5V20a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1v-9.5L7 7z"/><path d="M7 7h10M12 13v2.5"/></svg>'; // ikona baterky
let KAM=null; // {el, video, stream, mode, beh} – otvorená kamera
const KOD_F=["ean_13","ean_8","upc_a","upc_e"];

function kamOpen(mode){kamClose();
 const kod=mode!="foto",vst=mode=="vstup",el=document.createElement("div");el.className="kam";
 el.innerHTML=`<div class="kamb" data-k="x"></div>
  <div class="kamp" role="dialog" aria-label="${vst?"QR kód pri vstupe":kod?"Čiarový kód":"Fotka jedla"}">
   <video playsinline muted autoplay></video>${kod?`<i class="kamr ${vst?"sq":""}"></i>`:""}
   <i class="kamg"></i><div class="kamm">${vst?"Namier na QR kód NEXUS pri vstupe":kod?"Namier na čiarový kód":"Odfoť jedlo, etiketu alebo recept – AI spočíta kalórie"}</div>
   <button class="kamt" data-k="t" aria-label="Zapnúť baterku" aria-pressed="false">${BATERKA}</button>
   <button class="kamc kl" data-k="x" aria-label="Zrušiť">✕</button>
   ${kod?"":'<button class="kams" data-k="s" aria-label="Odfotiť"></button>'}
   ${vst?"":`<button class="kamc kr" data-k="m" aria-label="${kod?"Napísať číslo kódu":"Vybrať fotku z galérie"}">${kod?"123":"⋯"}</button>`}
  </div>`;
 el.onclick=e=>{const k=e.target.closest("[data-k]")?.dataset.k;
  if(k=="x")kamClose();
  else if(k=="s")kamFoto();
  else if(k=="t")kamSvetlo(!KAM.svetlo);
  else if(k=="m"){kamClose();kod?(S[tab].push({v:"kod",p:"r",bt:curT}),render("push")):kamGaleria()}};
 KAM={el,video:el.querySelector("video"),stream:null,mode,beh:true};
 $(".phone")?.appendChild(el);kamStart(KAM)}

/* Zatvorenie: stream necháme ešte 45 s bežať (bez obrazu) – ďalšie otvorenie je hneď a prehliadač
   sa znova nepýta na povolenie (iPhone Safari sa pýta pri každom novom spustení kamery). */
let KSTR=null,KSTO=0; // odložený stream kamery a časovač jeho vypnutia
const kamStop=()=>{clearTimeout(KSTO);KSTR?.getTracks().forEach(t=>t.stop());KSTR=null};
/* Baterka: svetlo sa ovláda cez nastavenie kamery „torch“. Nevie to každý prehliadač ani telefón –
   či sa naozaj zaplo, overíme z getSettings, inak to používateľovi povieme. */
async function kamSvetlo(on){const K=KAM,tr=K?.stream?.getVideoTracks()[0];if(!tr)return toast("Kamera sa ešte spúšťa");
 const nejde=()=>toast("Baterka sa v tomto telefóne alebo prehliadači nedá zapnúť");
 try{await tr.applyConstraints({advanced:[{torch:on}]})}catch(e){if(on)return nejde()}
 if(on&&!tr.getSettings?.().torch&&!tr.getCapabilities?.().torch)return nejde(); // prehliadač požiadavku len ticho ignoroval
 K.svetlo=on;const b=K.el.querySelector(".kamt");b.classList.toggle("on",on);b.setAttribute("aria-pressed",on);b.setAttribute("aria-label",on?"Vypnúť baterku":"Zapnúť baterku")}
function kamClose(){if(!KAM)return;KAM.beh=false;
 if(KAM.svetlo)KAM.stream?.getVideoTracks()[0]?.applyConstraints({advanced:[{torch:false}]}).catch(()=>{}); // svetlo nesmie ostať svietiť
 if(KAM.stream){KSTR=KAM.stream;clearTimeout(KSTO);KSTO=setTimeout(kamStop,45000)}
 KAM.el.remove();KAM=null}
// appka ide do pozadia → kameru vypneme hneď (zelená bodka nesvieti zbytočne)
document.addEventListener("visibilitychange",()=>{if(document.hidden&&!KAM)kamStop()});
const kamMsg=t=>{const m=KAM?.el.querySelector(".kamm");if(m)m.textContent=t};

// spustenie kamery (zadná); bez povolenia → foto: galéria, kód: ručné zadanie
async function kamStart(K){
 try{if(!navigator.mediaDevices?.getUserMedia)throw 0;
  const ziv=KSTR?.getVideoTracks().some(t=>t.readyState=="live"); // odložený stream z minulého otvorenia
  if(ziv){clearTimeout(KSTO);K.stream=KSTR;KSTR=null}
  else{kamStop();K.stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:"environment",width:{ideal:1920},height:{ideal:1080}}})}
  if(KAM!=K){KSTR=K.stream;KSTO=setTimeout(kamStop,45000);return} // medzitým zatvorené
  // obraz ukážeme až s prvým snímkom – inak ho iPhone na chvíľu nakreslí malý a potom roztiahne
  K.video.onplaying=()=>K.video.classList.add("on");
  K.video.srcObject=K.stream;await K.video.play().catch(()=>{});kamTip()}
 catch(e){if(KAM==K)kamMsg(K.mode=="vstup"?"Kamera nie je povolená – povoľ ju v nastaveniach alebo ukáž svoj QR čítačke.":K.mode=="kod"?"Kamera nie je povolená – ťukni na 123 a napíš číslo.":"Kamera nie je povolená – ťukni na ⋯ a vyber fotku.");return}
 if(K.mode!="foto")kodCitaj(K)}

/* iPhone v prehliadači / z plochy sa pýta na kameru pri každom spustení appky – raz poradíme,
   ako to vypnúť natrvalo (natívna appka sa pýta len raz, tam to netreba). */
function kamTip(){const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.maxTouchPoints>1&&/Mac/.test(navigator.userAgent);
 if(CAP?.isNativePlatform?.()||!ios||ST.kamTip)return;ST.kamTip=1;save();
 setTimeout(()=>toast("Aby sa iPhone nepýtal na kameru stále: Nastavenia → Aplikácie → Safari → Kamera → Povoliť"),1200)}

/* foto: aktuálny obraz z kamery → max. 1280 px JPEG → AI */
function kamFoto(){const v=KAM?.video;if(!v||!v.videoWidth)return toast("Kamera sa ešte spúšťa");
 const s=Math.min(1,1280/Math.max(v.videoWidth,v.videoHeight)),c=document.createElement("canvas");
 c.width=Math.round(v.videoWidth*s);c.height=Math.round(v.videoHeight*s);c.getContext("2d").drawImage(v,0,0,c.width,c.height);
 kamClose();scanData(c.toDataURL("image/jpeg",.85))}
function kamGaleria(){const i=document.createElement("input");i.type="file";i.accept="image/*";i.onchange=()=>scanFile(i.files[0]);i.click()}

/* kód: knižnicu ZXing načítame len raz a len keď treba */
let zxP=null;
const zxLoad=()=>zxP??=new Promise((ok,no)=>{const s=document.createElement("script");s.src="src/vendor/zxing.js";s.onload=ok;s.onerror=()=>{zxP=null;no()};document.head.appendChild(s)});
/* Čítanie kódu tak, aby zabralo vždy:
   • BarcodeDetector použijeme len keď naozaj pozná EAN/UPC (niektoré Androidy ho majú, ale bez týchto formátov),
   • ZXing sa načíta vždy na pozadí – keď BarcodeDetector 1,5 s nič nenájde, striedajú sa oba,
   • ZXing skúša striedavo stred obrazu, celý obraz a obraz otočený o 90° (kód na výšku),
   • kamera dostane priebežné ostrenie (malé kódy zblízka), EAN/UPC sa overí kontrolnou číslicou. */
const eanOk=c=>{if(!/^\d{12,13}$/.test(c))return /^\d{6,8}$/.test(c); // EAN-8 / UPC-E majú iný výpočet – stačí počet číslic
const d=[...c].map(Number),k=d.pop();
 return (10-d.reverse().reduce((a,x,i)=>a+x*(i%2?1:3),0)%10)%10==k};
async function kodCitaj(K){let det=null,zx=null,t0=Date.now(),n=0;const qrm=K.mode=="vstup",F0=qrm?["qr_code"]:KOD_F;
 K.stream?.getVideoTracks()[0]?.applyConstraints({advanced:[{focusMode:"continuous"}]}).catch(()=>{});
 if("BarcodeDetector" in window)try{const sup=await BarcodeDetector.getSupportedFormats?.()||F0;const f=F0.filter(x=>sup.includes(x));if(f.length)det=new BarcodeDetector({formats:f})}catch(e){}
 const zxP=zxLoad().then(()=>{const h=new Map(),F=ZXing.BarcodeFormat;h.set(ZXing.DecodeHintType.POSSIBLE_FORMATS,qrm?[F.QR_CODE]:[F.EAN_13,F.EAN_8,F.UPC_A,F.UPC_E]);h.set(ZXing.DecodeHintType.TRY_HARDER,true);
  zx=new ZXing.MultiFormatReader();zx.setHints(h)}).catch(()=>{if(!det&&K.beh)kamMsg(qrm?"Čítačku QR sa nepodarilo načítať – skontroluj internet.":"Čítačku kódov sa nepodarilo načítať – ťukni na 123.")});
 if(!det)await zxP;
 const c=document.createElement("canvas"),g=c.getContext("2d",{willReadFrequently:true});
 const zxCitaj=v=>{const w=v.videoWidth,hh=v.videoHeight,rez=n%3; // 0 = stredný pás, 1 = celý obraz, 2 = otočený o 90°
  const s=Math.min(1,(rez==1?1280:1000)/Math.max(w,hh)),y0=qrm||rez?0:hh*.25,vy=qrm||rez?hh:hh*.5;
  if(rez==2&&!qrm){c.width=Math.round(vy*s);c.height=Math.round(w*s);g.save();g.translate(c.width,0);g.rotate(Math.PI/2);g.drawImage(v,0,0,w,vy,0,0,c.height,c.width);g.restore()}
  else{c.width=Math.round(w*s);c.height=Math.round(vy*s);g.drawImage(v,0,y0,w,vy,0,0,c.width,c.height)}
  try{return zx.decode(new ZXing.BinaryBitmap(new ZXing.HybridBinarizer(new ZXing.HTMLCanvasElementLuminanceSource(c)))).getText()}catch(e){return null}};
 const krok=async()=>{if(!K.beh)return;const v=K.video;let kodx=null;n++;
  if(v.videoWidth&&v.readyState>=2){
   if(det&&(!zx||Date.now()-t0<1500||n%2)){try{kodx=(await det.detect(v)).map(x=>x.rawValue).find(x=>qrm||eanOk(x))}catch(e){}}
   else if(zx){kodx=zxCitaj(v);if(kodx&&!qrm&&!eanOk(kodx))kodx=null}}
  if(kodx&&K.beh){navigator.vibrate?.(60);kamClose();return qrm?vstupQRkod(kodx):kodFind(kodx)}
  setTimeout(krok,det?150:90)};
 krok()}

// prekreslenie appky zmaže .phone → panel kamery vložíme do novej (video pokračuje)
const render2=render;render=a=>{render2(a);if(KAM){$(".phone")?.appendChild(KAM.el);KAM.video.play().catch(()=>{})}};
// tlačidlá v appke: fotoaparát v Strave a „Načítať čiarový kód“ vo výbere jedla
Object.assign(ACT,{foto:()=>kamOpen("foto"),kodOpen:()=>kamOpen("kod")});
