/* ============================================================
   ROČNÉ ZHRNUTIE „Môj rok v NEXUS“ (21. 12. 2026) – v štýle príbehov (stories)
   • Na celú obrazovku, obrazovky sa odklikávajú (ťuk vpravo = ďalej, vľavo = späť, hore pásiky priebehu),
     každá má vlastnú farbu, čísla sa „natočia“ (počítadlo), na konci súhrnná karta a Zdieľať.
   • Kedy: v januári sa pri prvom otvorení appky samo ukáže zhrnutie minulého roka (DB.wrapV[rok] = videné),
     potom ho nájdeš v Progrese (karta „Môj rok“) – tam sa dá pozrieť aj rozbehnutý rok („zatiaľ“).
   • Údaje len z telefónu: DB.tren (tréningy so sériami), DB.done (odcvičené dni), DB.trMin (minúty), DB.sess (najťažšie série),
     DB.kcalD (kalórie po dňoch), DB.fmH (archív jedál, den.js), DB.wt (váha). Obrazovky bez údajov sa vynechajú.
   • Zdieľanie: obrázok 1080 × 1920 (pomer príbehu na Instagrame) nakreslený na <canvas> → systémové Zdieľať
     (navigator.share so súborom; v Android appke cez @capacitor/filesystem + Share), inak sa obrázok stiahne.
   ============================================================ */
DB.wrapV??={}; // roky, ktorých zhrnutie sa už ukázalo samo

const WR_DNI=["nedeľa","pondelok","utorok","streda","štvrtok","piatok","sobota"];
const wrPon=k=>{const d=new Date(k+"T12:00:00");d.setDate(d.getDate()-((d.getDay()+6)%7));return isoOf(d)}; // pondelok týždňa
const wrCis=n=>Math.round(n).toLocaleString("sk-SK");
const wrMn=(n,a,b,c)=>n==1?a:n>1&&n<5?b:c; // 1 tréning, 2 tréningy, 5 tréningov

/* všetky čísla roka Y */
function wrStat(Y){const y=String(Y),vR=k=>String(k||"").startsWith(y);
 const T=(DB.tren||[]).filter(t=>vR(t.d)),dni=Object.keys(DB.done||{}).filter(vR).sort();
 const n=Math.max(T.length,dni.length+(T.length-new Set(T.map(t=>t.d)).size));     // viac tréningov v jeden deň sa ráta zvlášť
 const min=Math.max(T.reduce((a,t)=>a+(t.m||0),0),Object.entries(DB.trMin||{}).filter(([k])=>vR(k)).reduce((a,[,v])=>a+v,0));
 const kg=T.reduce((a,t)=>a+(t.kg||0),0),pr=T.reduce((a,t)=>a+(t.pr||0),0);
 const sr=T.reduce((a,t)=>a+(t.sr??Object.values(t.x||{}).reduce((b,L)=>b+L.filter(s=>typeof s[2]!="string").length,0)),0);
 // cviky: v koľkých tréningoch, koľko pracovných sérií, najťažšia séria
 const C={};T.forEach(t=>Object.entries(t.x||{}).forEach(([c,L])=>{if(isK(c)||L[0]?.[2]==="k")return;const o=C[c]??={c,n:0,s:0,kg:0};o.n++;
  L.forEach(s=>{if(s[2]!=="w"&&s[2]!=="d")o.s++;o.kg=Math.max(o.kg,+s[0]||0,+s[3]||0)})}));
 const cviky=Object.values(C).sort((a,b)=>b.n-a.n||b.s-a.s);
 let tez=null;for(const x in DB.sess||{})for(const s of DB.sess[x])if(vR(s[2])&&+s[1]>0&&(!tez||+s[1]>tez.kg))tez={c:x,kg:+s[1]};
 cviky.forEach(o=>{if(o.kg>0&&(!tez||o.kg>tez.kg))tez={c:o.c,kg:o.kg}});
 // kedy: deň v týždni a časť dňa
 const wd=[0,0,0,0,0,0,0];dni.forEach(k=>wd[new Date(k+"T12:00:00").getDay()]++);const den=dni.length?wd.indexOf(Math.max(...wd)):-1;
 const H=T.filter(t=>t.t?.[0]).map(t=>new Date(t.t[0]).getHours()),rano=H.filter(h=>h<12).length,vecer=H.filter(h=>h>=18).length;
 // najčastejší tréning (Push, Legs…)
 const N={};dni.forEach(k=>String(DB.done[k]).split(" + ").forEach(x=>N[x]=(N[x]||0)+1));const tr=Object.entries(N).sort((a,b)=>b[1]-a[1])[0];
 // najdlhšia séria týždňov s aspoň jedným tréningom
 const W=[...new Set(dni.map(wrPon))].sort();let sk=0,cur=0,pred="";
 W.forEach(w=>{const d=pred&&(new Date(w+"T12:00:00")-new Date(pred+"T12:00:00"))/864e5;cur=d==7?cur+1:1;sk=Math.max(sk,cur);pred=w});
 // strava
 const K=Object.entries(DB.kcalD||{}).filter(([k,v])=>vR(k)&&+v?.[0]>0),kcal=K.length?K.reduce((a,[,v])=>a+ +v[0],0)/K.length:0;
 const vCieli=K.filter(([,v])=>v[1]>0&&Math.abs(v[0]/v[1]-1)<=.1).length;
 const F=Object.entries(DB.fmH||{}).filter(([k])=>vR(k)),J={};let bP=0,bD=0,jedal=0;
 F.forEach(([,d])=>{let p=0;Object.values(d.m||{}).forEach(L=>L.forEach(x=>{J[x[0]]=(J[x[0]]||0)+1;p+=+x[2]||0;jedal++}));bP+=p;bD++});
 const jedla=Object.entries(J).sort((a,b)=>b[1]-a[1]);
 // váha: prvý a posledný zápis v roku
 const V=(DB.wt||[]).filter(r=>vR(r[4])&&+r[1]>0),vaha=V.length>1?{od:+V[0][1],do:+V.at(-1)[1]}:null;
 return{Y,n,min,kg,pr,sr,cviky,tez,den,rano,vecer,hn:H.length,tr,sk,kcal,dniK:K.length,vCieli,bielk:bD?bP/bD:0,jedla,jedal,vaha,dni:dni.length}}

// „typ“ na konci – podľa toho, čím rok najviac vynikal
function wrTyp(s){
 if(s.n>=150)return["🤖","Neúnavný stroj","Skoro každý druhý deň v gyme. Toto sa nedá zastaviť."];
 if(s.pr>=20)return["🏆","Lovec rekordov",`${s.pr} rekordov za rok. Váhy sa ťa boja.`];
 if(s.kg>=300000)return["🏗️","Ľudský žeriav","Toľko kíl nezdvihne ani stavebná firma."];
 if(s.hn>=5&&s.rano/s.hn>.5)return["🌅","Ranné vtáča","Kým ostatní spia, ty máš odcvičené."];
 if(s.hn>=5&&s.vecer/s.hn>.5)return["🦉","Nočná sova","Najlepšie výkony prichádzajú po zotmení."];
 if(s.sk>=8)return["🔥","Neochvejný",`${s.sk} týždňov za sebou bez vynechania.`];
 if(s.dniK>=60)return["🥗","Majster tanierov","Kalórie máš v malíčku."];
 return["💪","Vytrvalec","Každý tréning sa ráta. Budúci rok bude ešte lepší."]}

/* obrazovky príbehu: [farba (trieda), obsah]; čísla s data-n sa natočia */
function wrSlidy(s){const S=[],cis=(n,suf="")=>`<b class="ryn" data-n="${Math.round(n)}">0</b>${suf?`<span class="ryu">${suf}</span>`:""}`,
 hod=Math.round(s.min/60),Ytxt=s.Y==TD.getFullYear()&&TD.getMonth()<11?` (zatiaľ)`:"";
 S.push(["rc0",`<div class="rylogo">NEXUS<i>.</i></div><h1 class="ryh">Tvoj rok<br><span class="ryy">${s.Y}</span></h1><p class="ryp">${esc(DB.me.name||"")}${Ytxt}, pozrime sa, čo si dokázal.</p><div class="rytap">Ťukni a pokračuj →</div>`]);
 if(s.n)S.push(["rc1",`<p class="ryk">Tento rok si odcvičil</p>${cis(s.n)}<p class="ryh2">${wrMn(s.n,"tréning","tréningy","tréningov")}</p>
  <p class="ryp">To je ${(t=>t%1?String(t).replace(".",",")+" tréningu":t+" "+wrMn(t,"tréning","tréningy","tréningov"))(Math.round(s.n/52*10)/10)} týždenne${hod?` a <b>${wrCis(hod)} ${wrMn(hod,"hodina","hodiny","hodín")}</b> v gyme`:""}.</p>`]);
 if(s.kg>0){const auta=s.kg/1500;S.push(["rc2",`<p class="ryk">Spolu si zdvihol</p>${s.kg>=1e5?cis(s.kg/1000,"ton"):cis(s.kg,"kg")}
  <p class="ryp">${auta>=1?`Ako keby si zdvihol <b>${wrCis(auta)} ${wrMn(Math.round(auta),"auto","autá","áut")}</b> 🚗`:"Každé kilo sa ráta!"}${s.sr?` · ${wrCis(s.sr)} ${wrMn(s.sr,"séria","série","sérií")}`:""}</p>`])}
 if(s.cviky.length){const c=s.cviky[0];S.push(["rc3",`<p class="ryk">Tvoj cvik roka</p><h2 class="ryh3">${esc(cvN(c.c))}</h2><p class="ryp">${c.n} ${wrMn(c.n,"tréning","tréningy","tréningov")} · ${c.s} ${wrMn(c.s,"séria","série","sérií")}</p>
  <ol class="rytop">${s.cviky.slice(0,5).map((o,i)=>`<li style="--i:${i}"><span>${i+1}</span><b>${esc(cvN(o.c))}</b><small>${o.n}×</small></li>`).join("")}</ol>`])}
 if(s.pr||s.tez)S.push(["rc4",`${s.pr?`<p class="ryk">Prekonal si sa</p>${cis(s.pr)}<p class="ryh2">${wrMn(s.pr,"rekord","rekordy","rekordov")} 🏆</p>`:""}
  ${s.tez?`<div class="rybox"><span>Najťažšia séria</span><b>${wt(s.tez.kg)}</b><small>${esc(cvN(s.tez.c))}</small></div>`:""}`]);
 if(s.den>=0)S.push(["rc5",`<p class="ryk">Tvoj obľúbený deň</p><h2 class="ryh3 rycap">${WR_DNI[s.den]}</h2>
  ${s.tr?`<p class="ryp">Najčastejšie si cvičil <b>${esc(denTx(s.tr[0]))}</b> – ${s.tr[1]}×</p>`:""}${s.hn?`<p class="ryp">${s.rano>=s.vecer?"Skôr ráno ☀️":"Skôr večer 🌙"}</p>`:""}`]);
 if(s.sk>=2)S.push(["rc6",`<p class="ryk">Najdlhšia séria</p>${cis(s.sk)}<p class="ryh2">${wrMn(s.sk,"týždeň","týždne","týždňov")} za sebou 🔥</p><p class="ryp">Bez jediného vynechaného týždňa.</p>`]);
 if(s.kcal>0)S.push(["rc7",`<p class="ryk">Priemerne si zjedol</p>${cis(s.kcal,"kcal")}<p class="ryh2">denne</p>
  <p class="ryp">Strava zapísaná ${s.dniK} ${wrMn(s.dniK,"deň","dni","dní")}${s.vCieli?` · v cieli ${s.vCieli}×`:""}${s.bielk?` · priemerne ${Math.round(s.bielk)} g bielkovín`:""}</p>`]);
 if(s.jedla.length)S.push(["rc8",`<p class="ryk">Tvoje jedlo roka</p><h2 class="ryh3">${esc(s.jedla[0][0])}</h2><p class="ryp">${s.jedla[0][1]}× na tanieri · spolu ${wrCis(s.jedal)} zapísaných jedál</p>
  <ol class="rytop">${s.jedla.slice(0,5).map(([n,k],i)=>`<li style="--i:${i}"><span>${i+1}</span><b>${esc(n)}</b><small>${k}×</small></li>`).join("")}</ol>`]);
 if(s.vaha){const z=Math.round((s.vaha.do-s.vaha.od)*10)/10;S.push(["rc9",`<p class="ryk">Tvoja váha</p><b class="ryn ryn2">${z>0?"+":""}${String(z).replace(".",",")}</b><span class="ryu">kg</span>
  <p class="ryp">${String(s.vaha.od).replace(".",",")} kg → ${String(s.vaha.do).replace(".",",")} kg</p>`])}
 const t=wrTyp(s);S.push(["rc10",`<p class="ryk">Tvoj typ roka ${s.Y}</p><div class="rytyp">${t[0]}</div><h2 class="ryh3">${t[1]}</h2><p class="ryp">${t[2]}</p>`]);
 S.push(["rc11",wrKarta(s,t)+`<div class="rybtn"><button class="btn big" data-a="wrZdiel">Zdieľať</button><button class="btn g big" data-a="wrZavri">Hotovo</button></div>`]);
 return S}
// súhrnná karta (posledná obrazovka) – rovnaké údaje ako obrázok na zdieľanie
const wrKarta=(s,t)=>`<div class="rysum"><div class="rylogo">NEXUS<i>.</i> <span>Môj rok ${s.Y}</span></div><div class="rytyp sm">${t[0]}</div><b class="ryst">${t[1]}</b>
 <div class="ryg">${[[wrCis(s.n),"tréningov"],[wrCis(Math.round(s.min/60)),"hodín"],[s.kg>=1e4?wrCis(s.kg/1000)+" t":wrCis(s.kg)+" kg","zdvihnuté"],[wrCis(s.pr),"rekordov"]].map(([v,n])=>`<div><b>${v}</b><span>${n}</span></div>`).join("")}</div>
 ${s.cviky[0]?`<div class="ryr"><span>Cvik roka</span><b>${esc(cvN(s.cviky[0].c))}</b></div>`:""}${s.kcal?`<div class="ryr"><span>Priemer kalórií</span><b>${wrCis(s.kcal)} kcal</b></div>`:""}${s.jedla[0]?`<div class="ryr"><span>Jedlo roka</span><b>${esc(s.jedla[0][0])}</b></div>`:""}</div>`;

/* ---------- prehrávanie príbehu ---------- */
let WR=null; // {s: štatistiky, L: obrazovky, i: aktuálna}
function wrOtvor(Y){const s=wrStat(Y);WR={s,L:wrSlidy(s),i:0};DB.wrapV[Y]=1;save();
 $(".ry")?.remove();const w=el(`<div class="ry" role="dialog" aria-label="Môj rok ${Y}"><div class="rybars">${WR.L.map(()=>`<i><b></b></i>`).join("")}</div>
  <button class="ryx" data-a="wrZavri" aria-label="Zavrieť">✕</button><div class="rys"></div></div>`);
 ($(".phone")||document.body).appendChild(w);
 w.addEventListener("click",e=>{if(e.target.closest("button"))return;const r=w.getBoundingClientRect();wrIdi((e.clientX-r.left)/r.width<.3?-1:1)});
 wrUkaz()}
function wrUkaz(){const w=$(".ry");if(!w||!WR)return;const[c,h]=WR.L[WR.i];
 w.className="ry "+c;w.querySelector(".rys").innerHTML=`<div class="ryin">${h}</div>`;
 w.querySelectorAll(".rybars i").forEach((b,k)=>b.className=k<WR.i?"ok":k==WR.i?"on":"");
 // počítadlo: čísla nabehnú od nuly za ~1,2 s
 w.querySelectorAll(".ryn[data-n]").forEach(e=>{const N=+e.dataset.n,t0=performance.now(),D=1200,L=wrCis(N).length;
  if(L>5)e.style.fontSize=(L>7?58:72)+"px"; // dlhé číslo sa zmenší, nech sa zmestí
  const k=t=>{const p=Math.min(1,(t-t0)/D),v=N*(1-Math.pow(1-p,3));e.textContent=wrCis(v);if(p<1&&e.isConnected)requestAnimationFrame(k)};requestAnimationFrame(k)});
 clearTimeout(WR.tm);if(WR.i<WR.L.length-1)WR.tm=setTimeout(()=>wrIdi(1),7000)} // sám ide ďalej po 7 s (ako príbehy)
function wrIdi(d){if(!WR)return;const j=WR.i+d;if(j<0)return;if(j>=WR.L.length)return;WR.i=j;wrUkaz()}

/* ---------- obrázok na zdieľanie (1080 × 1920) ---------- */
function wrObrazok(s,t){const c=document.createElement("canvas");c.width=1080;c.height=1920;const g=c.getContext("2d"),F="-apple-system,Segoe UI,Roboto,Arial,sans-serif";
 const bg=g.createLinearGradient(0,0,1080,1920);bg.addColorStop(0,"#0b3d4f");bg.addColorStop(.5,"#0799a5");bg.addColorStop(1,"#f2b134");g.fillStyle=bg;g.fillRect(0,0,1080,1920);
 // mäkké kruhy v pozadí
 [[860,330,380,"rgba(255,255,255,.10)"],[180,1500,460,"rgba(0,0,0,.12)"],[950,1700,260,"rgba(255,255,255,.08)"]].forEach(([x,y,r,f])=>{g.fillStyle=f;g.beginPath();g.arc(x,y,r,0,7);g.fill()});
 const txt=(t,x,y,sz,w=700,al="left",col="#fff")=>{g.font=`${w} ${sz}px ${F}`;g.textAlign=al;g.fillStyle=col;g.fillText(t,x,y)};
 const fit=(t,max,sz)=>{g.font=`800 ${sz}px ${F}`;while(g.measureText(t).width>max&&sz>28){sz-=2;g.font=`800 ${sz}px ${F}`}return sz};
 txt("NEXUS.",90,170,64,900);txt("Môj rok "+s.Y,90,330,110,900);
 txt(t[0],90,520,120,400);const ts=fit(t[1],900,84);txt(t[1],90,640,ts,800);
 const T=[[wrCis(s.n),"tréningov"],[wrCis(Math.round(s.min/60)),"hodín v gyme"],[s.kg>=1e4?wrCis(s.kg/1000)+" t":wrCis(s.kg)+" kg","zdvihnuté"],[wrCis(s.pr),"rekordov"]];
 T.forEach(([v,n],k)=>{const x=90+(k%2)*465,y=760+Math.floor(k/2)*270;g.fillStyle="rgba(255,255,255,.16)";g.beginPath();g.roundRect(x,y,435,240,36);g.fill();
  txt(v,x+36,y+130,fit(v,370,92),800);txt(n,x+36,y+195,38,500,"left","rgba(255,255,255,.85)")});
 let y=1380;[[s.cviky[0]&&cvN(s.cviky[0].c),"Cvik roka"],[s.kcal&&wrCis(s.kcal)+" kcal","Priemer kalórií denne"],[s.jedla[0]?.[0],"Jedlo roka"]].filter(r=>r[0]).forEach(([v,n])=>{
  txt(n,90,y,36,500,"left","rgba(255,255,255,.8)");txt(v,90,y+62,fit(String(v),900,56),800);y+=150});
 txt("Celý gym v jednej appke",990,1850,34,600,"right","rgba(255,255,255,.85)");return c}
async function wrZdielaj(){if(!WR)return;const s=WR.s,t=wrTyp(s),c=wrObrazok(s,t),txt=`Môj rok ${s.Y} v NEXUS: ${s.n} tréningov, ${wrCis(s.kg)} kg 💪`;
 const blob=await new Promise(r=>c.toBlob(r,"image/png")),f=new File([blob],`nexus-rok-${s.Y}.png`,{type:"image/png"});
 try{if(navigator.canShare?.({files:[f]}))return await navigator.share({files:[f],text:txt});
  // Android appka: WebView nevie zdieľať súbor → uloží ho do cache a otvorí systémové Zdieľať (Instagram, WhatsApp…)
  if(PL.Filesystem&&PL.Share){const data=c.toDataURL("image/png").split(",")[1],w=await PL.Filesystem.writeFile({path:f.name,data,directory:"CACHE"});
   return await PL.Share.share({title:"Môj rok "+s.Y,text:txt,files:[w.uri]})}}
 catch(e){if(e?.name=="AbortError"||/cancel/i.test(e?.message||""))return}
 const a=document.createElement("a");a.href=c.toDataURL("image/png");a.download=f.name;document.body.appendChild(a);a.click();a.remove();toast("Obrázok uložený – zdieľaj ho na Instagram")}

Object.assign(ACT,{
 wrOtvor:y=>wrOtvor(+y||wrRok()),
 wrZavri:()=>{clearTimeout(WR?.tm);WR=null;$(".ry")?.remove()},
 wrZdiel:()=>{clearTimeout(WR?.tm);wrZdielaj()}});
// ktorý rok ukázať: v januári minulý, inak rozbehnutý
const wrRok=()=>TD.getMonth()==0?TD.getFullYear()-1:TD.getFullYear();
// karta v Progrese (a v januári aj na Domove)
const wrKartaBtn=()=>{const Y=wrRok(),s=wrStat(Y);if(!s.n&&!s.dniK)return "";
 return `<button class="card rycard" data-a="wrOtvor" data-i="${Y}"><span class="ryce">🎁</span><span style="flex:1;min-width:0"><b>Môj rok ${Y}${Y==TD.getFullYear()&&TD.getMonth()<11?" (zatiaľ)":""}</b>
  <span class="mu sm">${s.n} ${wrMn(s.n,"tréning","tréningy","tréningov")}${s.cviky[0]?" · cvik roka "+esc(cvN(s.cviky[0].c)):""}</span></span><span class="rycp">Pozrieť</span></button>`};
// 1. januára (a počas januára pri prvom otvorení) sa zhrnutie minulého roka ukáže samo
setTimeout(()=>{const Y=TD.getFullYear()-1;if(TD.getMonth()!=0||DB.wrapV[Y]||window.ONB||mode!="app")return;const s=wrStat(Y);if(s.n||s.dniK)wrOtvor(Y)},1800);
