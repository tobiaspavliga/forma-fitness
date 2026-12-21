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
 // pre grafy: tréningy po týždňoch roka, kalórie po mesiacoch, váha v čase
 const tyz=Array(53).fill(0),j1=new Date(y+"-01-01T12:00:00");dni.forEach(k=>tyz[Math.min(52,Math.floor((new Date(k+"T12:00:00")-j1)/6048e5))]++);
 const mK=Array.from({length:12},()=>[0,0]);K.forEach(([k,v])=>{const m=mK[+k.slice(5,7)-1];if(m){m[0]+=+v[0];m[1]++}});
 return{Y,n,min,kg,pr,sr,cviky,tez,den,wd,rano,vecer,hn:H.length,tr,sk,kcal,dniK:K.length,vCieli,bielk:bD?bP/bD:0,jedla,jedal,vaha,dni:dni.length,
  tyz,mesK:mK.map(([a,b])=>b?a/b:0),vSer:V.map(r=>+r[1])}}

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

/* ---------- grafika obrazoviek (všetko v CSS/SVG, farby appky: čierna + tyrkysová) ---------- */
// plávajúce sklenené odznaky v pozadí – hýbu sa samy a posúvajú sa podľa prsta / naklonenia telefónu (--d = hĺbka)
const wrDeko=L=>`<div class="rydk" aria-hidden="true">${L.map(([e,x,y,d],i)=>`<span class="ryfl" style="left:${x}%;top:${y}%;--d:${d};--t:${5+i*1.3}s">${e}</span>`).join("")}</div>`;
// kruh priebehu (p = 0…1) s obsahom v strede
const wrKruh=(p,stred)=>`<div class="ryring"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="86" class="rytr"/>
 <circle cx="100" cy="100" r="86" pathLength="100" class="ryarc" style="--o:${(100-Math.max(2,Math.min(100,p*100))).toFixed(1)}"/></svg><div class="ryrc">${stred}</div></div>`;
// stĺpce (týždne, mesiace, dni) – výška podľa maxima, najvyšší svieti
// od = spodok osi (kalórie po mesiacoch sú si podobné – rozdiely by inak nebolo vidieť)
const wrStlp=(V,pop,cls="",od=0)=>{const M=Math.max(...V,1),mx=V.indexOf(Math.max(...V));
 return `<div class="rycol ${cls}">${V.map((v,i)=>`<div style="--i:${i}"><i class="${v?i==mx?"mx":"":"nil"}" style="--h:${v?Math.max(8,(v-od)/(M-od||1)*100):4}%"></i>${pop?`<span>${pop[i]}</span>`:""}</div>`).join("")}</div>`};
// vodorovné rebríčky (top cviky, jedlá)
const wrRebr=L=>{const M=Math.max(...L.map(x=>x[1]),1);
 return `<ol class="ryhb">${L.map(([n,k],i)=>`<li style="--i:${i}"><div class="ryhbt"><span>${i+1}</span><b>${esc(n)}</b><small>${k}×</small></div><i style="--w:${Math.max(6,k/M*100)}%"></i></li>`).join("")}</ol>`};
// čiara váhy (SVG sa „nakreslí“)
const wrCiara=V=>{const a=Math.min(...V),b=Math.max(...V),r=b-a||1,P=V.map((v,i)=>[V.length>1?i/(V.length-1)*300:150,90-(v-a)/r*70]);
 const d=P.map((q,i)=>(i?"L":"M")+q[0].toFixed(1)+" "+q[1].toFixed(1)).join(" ");
 return `<svg class="ryln" viewBox="-8 0 316 110"><defs><linearGradient id="ryg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--c2)" stop-opacity=".45"/><stop offset="1" stop-color="var(--c2)" stop-opacity="0"/></linearGradient></defs>
  <path class="ryla" d="${d} L300 110 L0 110 Z"/><path class="rylp" d="${d}" pathLength="1"/>${[P[0],P.at(-1)].map((q,i)=>`<circle class="rylb" style="--i:${i}" cx="${q[0]}" cy="${q[1]}" r="6"/>`).join("")}</svg>`};
// konfety (rekordy)
const wrKonf=()=>`<div class="rycf" aria-hidden="true">${Array.from({length:26},(_,i)=>`<i style="left:${(i*37)%100}%;--t:${2.4+(i%5)*.45}s;--dl:${(i%9)*.22}s;--r:${(i*53)%360}deg;--k:${["var(--c2)","#fff","#5ccbd3","#0799a5"][i%4]}"></i>`).join("")}</div>`;

/* obrazovky príbehu: [farba (trieda), obsah]; čísla s data-n sa natočia */
function wrSlidy(s){const S=[],cis=(n,suf="")=>`<b class="ryn" data-n="${Math.round(n)}">0</b>${suf?`<span class="ryu">${suf}</span>`:""}`,
 hod=Math.round(s.min/60),Ytxt=s.Y==TD.getFullYear()&&TD.getMonth()<11?` (zatiaľ)`:"";
 S.push(["rc0",`<div class="ryrings" aria-hidden="true"><i></i><i></i><i></i></div><div class="rylogo">NEXUS<i>.</i></div>
  <p class="ryk ryk1">Tvoj rok</p><h1 class="ryy">${s.Y}</h1><p class="ryp">${esc(DB.me.name||"")}${Ytxt}, pozrime sa, čo si dokázal.</p><div class="rytap">Ťukni a pokračuj →</div>`]);
 if(s.n)S.push(["rc1",wrDeko([["🏋️",76,17,1.2],["⏱️",76,34,.8]])+`<p class="ryk">Tento rok si odcvičil</p>
  ${wrKruh(s.dni/(s.Y==TD.getFullYear()?Math.max(1,Math.ceil((TD-new Date(s.Y,0,1))/864e5)):365),cis(s.n)+`<small>${wrMn(s.n,"tréning","tréningy","tréningov")}</small>`)}
  <p class="ryp">To je <b>${(t=>t%1?String(t).replace(".",",")+" tréningu":t+" "+wrMn(t,"tréning","tréningy","tréningov"))(Math.round(s.n/52*10)/10)}</b> týždenne${hod?` a <b>${wrCis(hod)} ${wrMn(hod,"hodina","hodiny","hodín")}</b> v gyme`:""}.</p>
  <div class="rygl"><span class="rygt">Tréningy po týždňoch</span>${wrStlp(s.tyz,null,"ryqt")}</div>`]);
 if(s.kg>0){const auta=s.kg/1500;S.push(["rc2",`<div class="rybb" aria-hidden="true"><i class="pl l3"></i><i class="pl l2"></i><i class="pl l1"></i><b></b><i class="pl r1"></i><i class="pl r2"></i><i class="pl r3"></i></div>
  <p class="ryk">Spolu si zdvihol</p>${s.kg>=1e5?cis(s.kg/1000,"ton"):cis(s.kg,"kg")}
  <p class="ryp">${auta>=1?`Ako keby si zdvihol <b>${wrCis(auta)} ${wrMn(Math.round(auta),"auto","autá","áut")}</b> 🚗`:"Každé kilo sa ráta!"}${s.sr?` · ${wrCis(s.sr)} ${wrMn(s.sr,"séria","série","sérií")}`:""}</p>`])}
 if(s.cviky.length){const c=s.cviky[0];S.push(["rc3",wrDeko([["💪",80,17,1.1]])+`<p class="ryk">Tvoj cvik roka</p><h2 class="ryh3 rygr">${esc(cvN(c.c))}</h2><p class="ryp">${c.n} ${wrMn(c.n,"tréning","tréningy","tréningov")} · ${c.s} ${wrMn(c.s,"séria","série","sérií")}</p>
  ${wrRebr(s.cviky.slice(0,5).map(o=>[cvN(o.c),o.n]))}`])}
 if(s.pr||s.tez)S.push(["rc4",wrKonf()+`${s.pr?`<div class="rytro" aria-hidden="true"><span>🏆</span></div><p class="ryk">Prekonal si sa</p>${cis(s.pr)}<p class="ryh2">${wrMn(s.pr,"rekord","rekordy","rekordov")}</p>`:""}
  ${s.tez?`<div class="rybox"><span>Najťažšia séria</span><b>${wt(s.tez.kg)}</b><small>${esc(cvN(s.tez.c))}</small></div>`:""}`]);
 if(s.den>=0){const P=[1,2,3,4,5,6,0];S.push(["rc5",`<p class="ryk">Tvoj obľúbený deň</p><h2 class="ryh3 rycap rygr">${WR_DNI[s.den]}</h2>
  ${wrStlp(P.map(i=>s.wd[i]),P.map(i=>WD[i]),"",Math.min(...s.wd.filter(Boolean))*.6)}
  ${s.tr?`<p class="ryp">Najčastejšie si cvičil <b>${esc(denTx(s.tr[0]))}</b> – ${s.tr[1]}×</p>`:""}${s.hn?`<p class="ryp">${s.rano>=s.vecer?"Skôr ráno ☀️":"Skôr večer 🌙"}</p>`:""}`])}
 if(s.sk>=2){const N=Math.min(s.sk,24);S.push(["rc6",`<div class="ryfire" aria-hidden="true">🔥</div><p class="ryk">Najdlhšia séria</p>${cis(s.sk)}<p class="ryh2">${wrMn(s.sk,"týždeň","týždne","týždňov")} za sebou</p>
  <div class="rystk" aria-hidden="true">${Array.from({length:N},(_,i)=>`<i style="--i:${i}"></i>`).join("")}</div><p class="ryp">Bez jediného vynechaného týždňa.</p>`])}
 if(s.kcal>0)S.push(["rc7",wrDeko([["🥗",78,17,1],["🍳",80,84,.7]])+`<p class="ryk">Priemerne si zjedol</p>${cis(s.kcal,"kcal")}<p class="ryh2">denne</p>
  ${s.mesK.filter(Boolean).length>1?wrStlp(s.mesK.map(Math.round),"JFMAMJJASOND".split(""),"ryqm",Math.min(...s.mesK.filter(Boolean))*.8):""}
  <p class="ryp">Strava zapísaná ${s.dniK} ${wrMn(s.dniK,"deň","dni","dní")}${s.vCieli?` · v cieli ${s.vCieli}×`:""}${s.bielk?` · priemerne ${Math.round(s.bielk)} g bielkovín`:""}</p>`]);
 if(s.jedla.length)S.push(["rc8",wrDeko([["🍽️",80,17,1.1]])+`<p class="ryk">Tvoje jedlo roka</p><h2 class="ryh3 rygr">${esc(s.jedla[0][0])}</h2><p class="ryp">${s.jedla[0][1]}× na tanieri · spolu ${wrCis(s.jedal)} zapísaných jedál</p>
  ${wrRebr(s.jedla.slice(0,5))}`]);
 if(s.vaha){const z=Math.round((s.vaha.do-s.vaha.od)*10)/10;S.push(["rc9",`<p class="ryk">Tvoja váha</p><b class="ryn ryn2">${z>0?"+":""}${String(z).replace(".",",")}</b><span class="ryu">kg</span>
  ${wrCiara(s.vSer)}<p class="ryp">${String(s.vaha.od).replace(".",",")} kg → ${String(s.vaha.do).replace(".",",")} kg</p>`])}
 const t=wrTyp(s);S.push(["rc10",`<p class="ryk">Tvoj typ roka ${s.Y}</p><div class="ryorb"><i></i><i></i><i></i><span>${t[0]}</span></div><h2 class="ryh3 rygr">${t[1]}</h2><p class="ryp">${t[2]}</p>`]);
 S.push(["rc11",wrKarta(s,t)+`<div class="rybtn"><button class="btn big" data-a="wrZdiel">Zdieľať</button><button class="btn g big" data-a="wrZavri">Hotovo</button></div>`]);
 return S}
// súhrnná karta (posledná obrazovka) – rovnaké údaje ako obrázok na zdieľanie
const wrKarta=(s,t)=>`<div class="rysum"><div class="rylogo">NEXUS<i>.</i> <span>Môj rok ${s.Y}</span></div><div class="rysh"><div class="rytyp sm">${t[0]}</div><b class="ryst">${t[1]}</b></div>
 <div class="ryg">${[[wrCis(s.n),"tréningov"],[wrCis(Math.round(s.min/60)),"hodín"],[s.kg>=1e4?wrCis(s.kg/1000)+" t":wrCis(s.kg)+" kg","zdvihnuté"],[wrCis(s.pr),"rekordov"]].map(([v,n],i)=>`<div style="--i:${i}"><b>${v}</b><span>${n}</span></div>`).join("")}</div>
 ${s.tyz.some(Boolean)?wrStlp(s.tyz,null,"ryqt ryqs"):""}
 ${s.cviky[0]?`<div class="ryr"><span>Cvik roka</span><b>${esc(cvN(s.cviky[0].c))}</b></div>`:""}${s.kcal?`<div class="ryr"><span>Priemer kalórií</span><b>${wrCis(s.kcal)} kcal</b></div>`:""}${s.jedla[0]?`<div class="ryr"><span>Jedlo roka</span><b>${esc(s.jedla[0][0])}</b></div>`:""}</div>`;

/* ---------- prehrávanie príbehu ---------- */
let WR=null; // {s: štatistiky, L: obrazovky, i: aktuálna, left: zostáva ms, t0}
const WR_MS=7000;
function wrOtvor(Y){const s=wrStat(Y);WR={s,L:wrSlidy(s),i:0};DB.wrapV[Y]=1;save();
 $(".ry")?.remove();const w=el(`<div class="ry rc0" role="dialog" aria-label="Môj rok ${Y}">
  <div class="rybg" aria-hidden="true"><i></i><i></i><i></i></div><div class="rygrid" aria-hidden="true"></div>
  <div class="rypt" aria-hidden="true">${Array.from({length:18},(_,i)=>`<i style="left:${(i*41+7)%100}%;--s:${2+i%4}px;--t:${9+(i*7)%10}s;--dl:-${(i*13)%17}s"></i>`).join("")}</div>
  <div class="rybars">${WR.L.map(()=>`<i><b></b></i>`).join("")}</div>
  <button class="ryx" data-a="wrZavri" aria-label="Zavrieť">✕</button><div class="rys"></div></div>`);
 ($(".phone")||document.body).appendChild(w);
 // ťuk vľavo = späť, inak ďalej; podržanie prsta = pauza (ako príbehy na Instagrame)
 w.addEventListener("click",e=>{if(e.target.closest("button"))return;if(WR?.drz){WR.drz=0;return}const r=w.getBoundingClientRect();wrIdi((e.clientX-r.left)/r.width<.3?-1:1)});
 let ht=0;w.addEventListener("pointerdown",e=>{if(e.target.closest("button"))return;ht=setTimeout(()=>{if(!WR)return;WR.drz=1;wrPauza()},230)});
 const pust=()=>{clearTimeout(ht);if(WR?.pz)wrHraj()};w.addEventListener("pointerup",pust);w.addEventListener("pointercancel",pust);w.addEventListener("pointerleave",pust);
 // paralaxa: pozadie a odznaky sa posúvajú podľa prsta/myši a naklonenia telefónu
 let raf=0;const nastav=(x,y)=>{if(raf)return;raf=requestAnimationFrame(()=>{raf=0;w.style.setProperty("--px",Math.max(-1,Math.min(1,x)).toFixed(3));w.style.setProperty("--py",Math.max(-1,Math.min(1,y)).toFixed(3))})};
 w.addEventListener("pointermove",e=>{const r=w.getBoundingClientRect();nastav((e.clientX-r.left)/r.width*2-1,(e.clientY-r.top)/r.height*2-1)});
 const nak=e=>{if(e.gamma==null)return;nastav(e.gamma/25,(e.beta-45)/25)};window.addEventListener("deviceorientation",nak);WR.nak=nak;
 wrUkaz(1)}
function wrPauza(){if(!WR||WR.pz)return;clearTimeout(WR.tm);WR.left-=performance.now()-WR.t0;WR.pz=1;$(".ry")?.classList.add("pz")}
function wrHraj(){if(!WR)return;WR.pz=0;$(".ry")?.classList.remove("pz");WR.t0=performance.now();clearTimeout(WR.tm);
 if(WR.i<WR.L.length-1)WR.tm=setTimeout(()=>wrIdi(1),Math.max(300,WR.left))} // sám ide ďalej po 7 s (ako príbehy)
function wrUkaz(sm){const w=$(".ry");if(!w||!WR)return;const[c,h]=WR.L[WR.i];
 w.className="ry "+c;const box=w.querySelector(".rys"),st=box.firstElementChild;
 if(st){st.className="ryin ryout "+(sm<0?"b":"f");setTimeout(()=>st.remove(),380)} // stará obrazovka odíde, nová príde z druhej strany
 box.insertAdjacentHTML("beforeend",`<div class="ryin ${sm<0?"b":"f"}">${h}</div>`);
 w.querySelectorAll(".rybars i").forEach((b,k)=>{b.className=k<WR.i?"ok":"";if(k==WR.i){void b.offsetWidth;b.className="on"}});
 // počítadlo: čísla nabehnú od nuly za ~1,4 s
 box.lastElementChild.querySelectorAll(".ryn[data-n]").forEach(e=>{const N=+e.dataset.n,t0=performance.now(),D=1400,L=wrCis(N).length;
  if(L>5)e.style.fontSize=(L>7?56:70)+"px"; // dlhé číslo sa zmenší, nech sa zmestí
  const k=t=>{const p=Math.min(1,(t-t0)/D),v=N*(1-Math.pow(1-p,4));e.textContent=wrCis(v);if(p<1&&e.isConnected)requestAnimationFrame(k)};requestAnimationFrame(k)});
 WR.left=WR_MS;wrHraj()}
function wrIdi(d){if(!WR)return;const j=WR.i+d;if(j<0||j>=WR.L.length)return;WR.i=j;window.Capacitor?.Plugins?.Haptics?.impact({style:"LIGHT"}).catch(()=>{});wrUkaz(d)}

/* ---------- obrázok na zdieľanie (1080 × 1920) ---------- */
function wrObrazok(s,t){const c=document.createElement("canvas");c.width=1080;c.height=1920;const g=c.getContext("2d"),F="-apple-system,Segoe UI,Roboto,Arial,sans-serif";
 // pozadie ako appka: čierna s tyrkysovou žiarou a jemnou mriežkou
 g.fillStyle="#000";g.fillRect(0,0,1080,1920);
 [[120,120,900,"rgba(7,153,165,.55)"],[1040,980,700,"rgba(92,203,211,.28)"],[200,1900,800,"rgba(11,61,79,.9)"]].forEach(([x,y,r,f])=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,f);q.addColorStop(1,"rgba(0,0,0,0)");g.fillStyle=q;g.fillRect(0,0,1080,1920)});
 g.strokeStyle="rgba(255,255,255,.045)";g.lineWidth=2;for(let x=0;x<=1080;x+=90){g.beginPath();g.moveTo(x,0);g.lineTo(x,1920);g.stroke()}for(let y=0;y<=1920;y+=90){g.beginPath();g.moveTo(0,y);g.lineTo(1080,y);g.stroke()}
 const txt=(t,x,y,sz,w=700,al="left",col="#fff")=>{g.font=`${w} ${sz}px ${F}`;g.textAlign=al;g.fillStyle=col;g.fillText(t,x,y)};
 const fit=(t,max,sz,w=800)=>{g.font=`${w} ${sz}px ${F}`;while(g.measureText(t).width>max&&sz>28){sz-=2;g.font=`${w} ${sz}px ${F}`}return sz};
 const sklo=(x,y,w,h,r=36)=>{g.fillStyle="rgba(255,255,255,.06)";g.beginPath();g.roundRect(x,y,w,h,r);g.fill();g.strokeStyle="rgba(92,203,211,.35)";g.lineWidth=2;g.stroke()};
 txt("NEXUS",90,170,64,900);g.font=`900 64px ${F}`;txt(".",90+g.measureText("NEXUS").width,170,64,900,"left","#5ccbd3");
 txt("Môj rok",90,300,72,800,"left","rgba(255,255,255,.85)");
 const yg=g.createLinearGradient(90,0,700,0);yg.addColorStop(0,"#fff");yg.addColorStop(.55,"#5ccbd3");yg.addColorStop(1,"#0799a5");g.font=`900 230px ${F}`;g.textAlign="left";g.fillStyle=yg;g.fillText(String(s.Y),80,500);
 // typ roka
 sklo(90,560,900,170);txt(t[0],140,680,96,400);txt(t[1],270,668,fit(t[1],680,64),800);
 const T=[[wrCis(s.n),"tréningov"],[wrCis(Math.round(s.min/60)),"hodín v gyme"],[s.kg>=1e4?wrCis(s.kg/1000)+" t":wrCis(s.kg)+" kg","zdvihnuté"],[wrCis(s.pr),"rekordov"]];
 T.forEach(([v,n],k)=>{const x=90+(k%2)*465,y=770+Math.floor(k/2)*250;sklo(x,y,435,220);
  txt(v,x+36,y+120,fit(v,370,92),900,"left",k==3?"#eab308":"#fff");txt(n,x+36,y+180,36,500,"left","rgba(255,255,255,.7)")});
 // tréningy po týždňoch – stĺpčeky
 let y=1300;if(s.tyz.some(Boolean)){txt("Tréningy po týždňoch",90,y,34,600,"left","rgba(255,255,255,.7)");const M=Math.max(...s.tyz,1),bw=900/53;
  s.tyz.forEach((v,i)=>{const h=v?Math.max(10,v/M*120):5;g.fillStyle=v?"#5ccbd3":"rgba(255,255,255,.12)";g.beginPath();g.roundRect(90+i*bw,y+150-h,bw-4,h,4);g.fill()});y+=210}
 [[s.cviky[0]&&cvN(s.cviky[0].c),"Cvik roka"],[s.kcal&&wrCis(s.kcal)+" kcal","Priemer kalórií denne"],[s.jedla[0]?.[0],"Jedlo roka"]].filter(r=>r[0]).forEach(([v,n])=>{if(y>1760)return;
  txt(n,90,y,34,500,"left","rgba(92,203,211,.9)");txt(v,90,y+60,fit(String(v),900,54),800);y+=138});
 txt("Celý gym v jednej appke",990,1860,32,600,"right","rgba(255,255,255,.6)");return c}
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
 wrZavri:()=>{clearTimeout(WR?.tm);if(WR?.nak)window.removeEventListener("deviceorientation",WR.nak);WR=null;$(".ry")?.remove()},
 wrZdiel:()=>{wrPauza();wrZdielaj()}});
// ktorý rok ukázať: v januári minulý, inak rozbehnutý
const wrRok=()=>TD.getMonth()==0?TD.getFullYear()-1:TD.getFullYear();
// karta v Progrese (a v januári aj na Domove)
const wrKartaBtn=()=>{const Y=wrRok(),s=wrStat(Y);if(!s.n&&!s.dniK)return "";
 return `<button class="card rycard" data-a="wrOtvor" data-i="${Y}"><span class="ryce">🎁</span><span style="flex:1;min-width:0"><b>Môj rok ${Y}${Y==TD.getFullYear()&&TD.getMonth()<11?" (zatiaľ)":""}</b>
  <span class="mu sm">${s.n} ${wrMn(s.n,"tréning","tréningy","tréningov")}${s.cviky[0]?" · cvik roka "+esc(cvN(s.cviky[0].c)):""}</span></span><span class="rycp">Pozrieť</span></button>`};
// 1. januára (a počas januára pri prvom otvorení) sa zhrnutie minulého roka ukáže samo
setTimeout(()=>{const Y=TD.getFullYear()-1;if(TD.getMonth()!=0||DB.wrapV[Y]||window.ONB||mode!="app")return;const s=wrStat(Y);if(s.n||s.dniK)wrOtvor(Y)},1800);
