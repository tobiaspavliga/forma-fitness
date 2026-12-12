/* ===== PROGRES – grafy a ich zväčšené okná =====
   Poradie: Denné návyky (navyky.js) → Telo a hmotnosť → Sila → Frekvencia → odznaky.
   Každý graf má vpravo hore oko a dá sa otvoriť aj ťuknutím na samotný graf (obal .gk s data-a="go").
   Okná: navDet (navyky.js), teloDet (váha, telesný tuk, výpočet tuku), silaDet „Zvýšenie sily“ (graf cviku + AI rozcvička pred rekordom), frekDet.
   Načíta sa po navyky.js. */
const OKO='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
// hlavička karty s grafom: názov, doplnok vpravo a oko
const grH=(t,sub,v)=>`<div class="row"><b>${t}</b><span class="grr">${sub?`<span class="mu sm">${sub}</span>`:""}<button class="exp" data-a="go" data-v="${v}" data-i="" aria-label="Zväčšiť graf ${t}">${OKO}</button></span></div>`;
const kgU=d=>(d>0?"+":"")+(ST.unit=="kg"?f1(d)+" kg":Math.round(d*2.2046)+" lb");

/* ---------- Telo a hmotnosť ---------- */
// DB.wt = [dátum "d.m.", váha, svaly, tuk %]; tuk sa v grafe ťahá z posledného zápisu (prvé dni = prvý známy)
const tukRad=()=>{const W=DB.wt;let p=W.find(x=>x[3])?.[3];return W.map(x=>p=x[3]||p)};
function teloGraf(){const W=DB.wt,T=tukRad();
 return lines([[W.map(x=>x[1]),"#0799a5"],...(W.at(-1)[2]?[[W.map(x=>x[2]),"#ff9f0a"]]:[]),...(T.some(Boolean)?[[T,"#bf5af2"]]:[])],W.map(x=>x[0]))}
function teloLeg(){const W=DB.wt,L=W.at(-1),T=W.filter(x=>x[3]);
 return `<div class="row sm" style="margin:6px 0;flex-wrap:wrap;gap:4px 12px;justify-content:flex-start"><span><i class="dot" style="background:var(--ac)"></i>Váha ${wt(L[1])} (${kgU(L[1]-W[0][1])})</span>${L[2]?`<span><i class="dot" style="background:#ff9f0a"></i>Svaly ${wt(L[2])} (${kgU(L[2]-W[0][2])})</span>`:""}${T.length?`<span><i class="dot" style="background:#bf5af2"></i>Tuk ${f1(T.at(-1)[3])} %${T.length>1?` (${(T.at(-1)[3]-T[0][3]>0?"+":"")+f1(T.at(-1)[3]-T[0][3])} %)`:""}</span>`:""}</div>`}
const teloKarta=()=>`<div class="card">${grH("Telo a hmotnosť","","teloDet")}${teloLeg()}<div class="gk" data-a="go" data-v="teloDet" data-i="">${teloGraf()}</div><div class="row" style="gap:6px;margin-top:6px"><input id="nw" type="number" step=".1" placeholder="Dnešná váha (${ST.unit=="kg"?"kg":"lb"})"><button class="btn" data-a="wtadd">Zapísať</button></div></div>`;
// telesný tuk: US Navy z obvodov (Hodgdon & Beckett 1984) a odhad z BMI (Deurenberg 1991)
const ja2=()=>({h:+DB.me.h||180,a:+DB.me.age||25,z:DB.me.sex=="z",w:+DB.wt.at(-1)[1]});
function tukNavy({pas,krk,boky}){const{h,z}=ja2(),l=Math.log10;if(!(pas>krk&&krk>0&&h>0)||(z&&!(boky>0)))return null;
 const v=z?495/(1.29579-.35004*l(pas+boky-krk)+.221*l(h))-450:495/(1.0324-.19077*l(pas-krk)+.15456*l(h))-450;return v>2&&v<60?Math.round(v*10)/10:null}
function tukBMI(){const{h,a,z,w}=ja2(),bmi=w/(h/100)**2;return{bmi:Math.round(bmi*10)/10,t:Math.round((1.2*bmi+.23*a-10.8*(z?0:1)-5.4)*10)/10}}
VIEWS.teloDet=()=>{const W=DB.wt,L=W.at(-1),{bmi,t:tb}=tukBMI(),m=ST.bfm||{},z=ja2().z,nv=tukNavy(m),T=W.filter(x=>x[3]),cm=(id,l,v)=>`<label class="bfi"><span class="mu sm">${l}</span><input id="${id}" type="number" inputmode="decimal" step=".5" value="${v||""}" placeholder="cm"></label>`;
 return{t:"Telo a hmotnosť",h:`<div class="card"><div class="row"><div><div class="mu sm">Váha</div><h2 style="margin:0">${wt(L[1])}</h2></div><div style="text-align:center"><div class="mu sm">BMI</div><b>${f1(bmi)}</b></div><div style="text-align:right"><div class="mu sm">Telesný tuk</div><b>${T.length?f1(T.at(-1)[3])+" %":"–"}</b></div></div>
 ${teloLeg()}${teloGraf()}</div>
 ${T.length>1?`<div class="card"><b>Telesný tuk</b>${lines([[T.map(x=>x[3]),"#bf5af2"]],T.map(x=>x[0]))}</div>`:""}
 <div class="lab">Zapísať dnes</div><div class="card"><div class="row" style="gap:6px"><input id="nw" type="number" step=".1" placeholder="Váha (${ST.unit=="kg"?"kg":"lb"})"><button class="btn" data-a="wtadd">Zapísať</button></div>
 <div class="row" style="gap:6px;margin-top:8px"><input id="nbf" type="number" step=".1" placeholder="Telesný tuk (%)"${L[3]?` value="${L[3]}"`:""}><button class="btn" data-a="bfadd">Zapísať</button></div></div>
 <div class="lab">Výpočet telesného tuku</div><div class="card"><b>Z obvodov (metóda US Navy)</b><p class="mu sm" style="margin:4px 0 8px">Meraj krajčírskym metrom ráno nalačno: pás vo výške pupka, krk pod ohryzkom${z?", boky v najširšom mieste":""}. Výška ${ja2().h} cm z profilu.</p>
 <div class="bfg">${cm("bpas","Pás",m.pas)}${cm("bkrk","Krk",m.krk)}${z?cm("bbok","Boky",m.boky):""}</div>
 <button class="btn g big" style="margin-top:10px" data-a="bfCalc">Vypočítať</button>
 ${nv!=null?`<div class="row" style="margin-top:10px"><span>Telesný tuk <b style="font-size:20px">${f1(nv)} %</b></span><button class="btn" data-a="bfUse" data-i="${nv}">Zapísať</button></div>`:m.pas?'<p class="bad sm">Skontroluj obvody – pás musí byť väčší ako krk.</p>':""}
 <div style="border-top:1px solid var(--line);margin:14px 0 10px"></div><b>Odhad z BMI</b><div class="row" style="margin-top:6px"><span class="mu sm">BMI ${f1(bmi)}, vek, pohlavie → </span><span><b>${f1(tb)} %</b> <button class="btn g" style="padding:6px 12px" data-a="bfUse" data-i="${tb}">Zapísať</button></span></div>
 <p class="mu sm snote" style="margin-top:10px">US Navy (Hodgdon & Beckett 1984) má chybu asi ±3–4 % oproti DEXA. Odhad z BMI (Deurenberg a kol. 1991, Br J Nutr) nevidí svaly – pri cvičencoch tuk preceňuje, ber ho len orientačne. Meraj vždy rovnako a sleduj trend.</p></div>
 <div class="lab">História</div><div class="grp">${W.slice().reverse().map(x=>`<div class="rw"><span>${x[0]}</span><span>${wt(x[1])}${x[3]?` · <span style="color:#bf5af2">${f1(x[3])} %</span>`:""}</span></div>`).join("")}</div>`}};

/* ---------- Sila a Zvýšenie sily ---------- */
// cviky na výber: tie, ktoré majú záznam, + silové cviky zo splitov
const silaCviky=()=>[...new Set([...Object.keys(DB.sess),...Object.values(DB.ex).flat().filter(x=>!isK(x))])];
const silaChips=()=>`<div style="display:flex;gap:6px;overflow-x:auto;margin:8px 0">${silaCviky().map(x=>`<button class="btn ${x==sx?"":"g"}" style="white-space:nowrap;padding:6px 12px" data-a="sx" data-i="${esc(x)}">${esc(x)}</button>`).join("")}</div>`;
// graf sily: čiara s jemnou výplňou, vodiace čiary s kg vľavo, posledný bod zvýraznený s hodnotou
function silaGraf(ss){if(!ss.length)return '<div class="mu sm" style="padding:24px 0;text-align:center">Pri tomto cviku zatiaľ nie je zápis.</div>';
 const W=360,H=150,L=34,n=ss.length,v=ss.map(s=>+s[1]),mn=Math.min(...v),mx=Math.max(...v),d=mx-mn||1,
  px=i=>n<2?(L+W-14)/2:L+i*(W-14-L)/(n-1),py=y=>H-14-(mx==mn?.5:(y-mn)/d)*(H-44),P=v.map((y,i)=>[px(i),py(y)]),
  kr=y=>ST.unit=="kg"?f1(y):Math.round(y*2.2046),k=n>8?Math.ceil(n/6):1;
 return `<svg viewBox="0 0 ${W} ${H+20}" width="100%" role="img" aria-label="Vývoj sily"><defs><linearGradient id="sgf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--ac)" stop-opacity=".28"/><stop offset="1" stop-color="var(--ac)" stop-opacity="0"/></linearGradient></defs>
 ${[mn,(mn+mx)/2,mx].filter((y,i,a)=>mx>mn||i==0).map(y=>`<line x1="${L}" x2="${W-8}" y1="${py(y)}" y2="${py(y)}" stroke="var(--mu)" stroke-opacity=".18" stroke-dasharray="3 4"/><text x="${L-6}" y="${py(y)+3.5}" text-anchor="end" font-size="10" fill="var(--mu)">${kr(y)}</text>`).join("")}
 ${n>1?`<path d="M${P.map(p=>p.join(",")).join(" L")} L${P.at(-1)[0]},${H-6} L${P[0][0]},${H-6}Z" fill="url(#sgf)"/><polyline fill="none" stroke="var(--ac)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${P.map(p=>p.join(",")).join(" ")}"/>`:""}
 ${P.map((p,i)=>{const z=i==n-1;return `<circle cx="${p[0]}" cy="${p[1]}" r="${z?5:3}" fill="var(--ac)"${z?` stroke="var(--card)" stroke-width="2"`:""}><title>${ss[i][0]}: ${wt(v[i])}</title></circle>`
  +((n-1-i)%k==0?`<text x="${p[0]}" y="${H+12}" text-anchor="middle" font-size="10" fill="${z?"var(--ac)":"var(--mu)"}" font-weight="${z?700:400}">${ss[i][0]}</text>`:"")}).join("")}
 <text x="${Math.min(P.at(-1)[0],W-20)}" y="${P.at(-1)[1]-11}" text-anchor="middle" font-size="12" font-weight="700" fill="var(--tx)">${wt(v.at(-1))}</text></svg>`}
// výber cviku: jedno tlačidlo s názvom → panel so zoznamom (namiesto dlhého radu čipov)
const silaVyber=()=>`<button class="silv" data-a="sheet" data-v="silaVyber" data-i=""><b>${esc(sx||"Vyber cvik")}</b><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>`;
SHEETS.silaVyber=()=>{const C=silaCviky().sort((a,b)=>(DB.sess[b]?.length||0)-(DB.sess[a]?.length||0));
 return hdl("Cvik")+`<div class="shc"><div class="grp">${C.map(x=>`<button class="rw" data-a="silaSx" data-i="${esc(x)}"><span class="stx"><b>${esc(x)}</b><span class="mu sm">${best(x)?"rekord "+wt(best(x)):"zatiaľ bez zápisu"}</span></span>${x==sx?`<b style="color:var(--ac)">✓</b>`:""}</button>`).join("")}</div></div>`};
ACT.silaSx=x=>{sx=x;SH=null;render()};
// tri čísla: rekord, odhad 1RM, zlepšenie od prvého zápisu
const silaCisla=ss=>{const z=ss.length>1?ss.at(-1)[1]-ss[0][1]:null;
 return `<div class="sil3"><div><span class="mu sm">Rekord</span><b>${wt(best(sx))}</b></div><div><span class="mu sm">Odhad 1RM</span><b>${wt(Math.round(silaE1(sx)*2)/2)}</b></div><div><span class="mu sm">Zlepšenie</span><b style="color:${z>0?"var(--ok,#30d158)":"inherit"}">${z==null?"—":kgU(z)}</b></div></div>`};
// zápis nového rekordu ručne (napr. séria mimo appky): váha × opakovania → DB.log a DB.sess (graf sa hneď posunie)
const PRN={kg:0,op:1},prU=()=>ST.unit=="kg"?"kg":"lb",prK=v=>ST.unit=="kg"?v:v/2.2046,prV=kg=>ST.unit=="kg"?kg:Math.round(kg*2.2046);
ACT.prNovy=()=>{const b=best(sx);PRN.kg=b?prV(b)+(ST.unit=="kg"?2.5:5):prV(20);PRN.op=1;SH={v:"prNovy",p:"",fresh:true};render()};
SHEETS.prNovy=()=>hdl("")+`<div class="shc rtc"><b>Nový rekord · ${esc(sx)}</b>
 <div class="rtv prv"><button class="ib" data-a="prKrok" data-i="kg:-1" aria-label="Menej">−</button><label><input id="prKg" inputmode="decimal" value="${String(PRN.kg).replace(".",",")}"><span class="mu sm">${prU()}</span></label><button class="ib" data-a="prKrok" data-i="kg:1" aria-label="Viac">＋</button></div>
 <div class="rtv prv"><button class="ib" data-a="prKrok" data-i="op:-1" aria-label="Menej">−</button><label><input id="prOp" inputmode="numeric" value="${PRN.op}"><span class="mu sm">opakovaní</span></label><button class="ib" data-a="prKrok" data-i="op:1" aria-label="Viac">＋</button></div>
 ${best(sx)?`<span class="mu sm">Doterajší rekord ${wt(best(sx))}</span>`:""}<button class="btn big" data-a="prUloz" data-i="">Uložiť rekord</button></div>`;
const prCitaj=()=>{const k=$("#prKg"),o=$("#prOp");if(k)PRN.kg=Math.max(0,parseFloat(k.value.replace(",","."))||0);if(o)PRN.op=Math.max(1,Math.min(30,parseInt(o.value)||1))};
ACT.prKrok=s=>{prCitaj();const[k,d]=s.split(":");if(k=="kg")PRN.kg=Math.max(0,+(PRN.kg+d*(ST.unit=="kg"?2.5:5)).toFixed(2));else PRN.op=Math.max(1,Math.min(30,PRN.op+ +d));render()};
ACT.prUloz=()=>{prCitaj();const kg=+prK(PRN.kg).toFixed(2);if(!(kg>0)){toast("Zadaj váhu");return}
 const stary=best(sx),d=TD.getDate()+"."+(TD.getMonth()+1)+".",H=(DB.sess[sx]??=[]);
 (DB.log[sx]??=[]).push([kg,PRN.op]);if(H.length&&H.at(-1)[0]==d)H.at(-1)[1]=Math.max(H.at(-1)[1],kg);else H.push([d,kg]);
 SH=null;save();render();toast(kg>stary?`Nový rekord: ${wt(kg)} × ${PRN.op} 🎉`:`Zapísané: ${wt(kg)} × ${PRN.op}`)};
const silaKarta=()=>{const ss=DB.sess[sx]||[];return `<div class="card">${grH("Sila","","silaDet")}${silaVyber()}${ss.length?silaCisla(ss):""}<div class="gk" data-a="go" data-v="silaDet" data-i="">${silaGraf(ss)}</div>${sx?`<button class="btn g big" style="margin-top:8px" data-a="prNovy" data-i="">＋ Zapísať nový rekord</button>`:""}${ss.length?"":`<div class="mu sm">Zatiaľ žiadne výkony – odcvič prvý tréning a tu uvidíš, ako silnieš.</div>`}</div>`};
// odhad 1RM: najlepšia séria z posledného tréningu (Epley) alebo najťažšia zapísaná váha
const silaE1=x=>Math.max(0,...(DB.prev[x]||[]).map(s=>e1rm(+s[0],+s[1])),...(DB.log[x]||[]).slice(-60).map(s=>e1rm(+s[0],+s[1])),best(x));   // aj ručne zapísané rekordy
const zaok25=v=>Math.round(v/2.5)*2.5;
// návrh rekordu: o 2 % viac ako odhad 1RM, prepočítané na zvolené opakovania (Epley naopak)
const prNavrh=(x,op)=>{const e=silaE1(x);return e?zaok25(e*1.02/(op>1?1+op/30:1)):0};
const PR={x:"",op:1,kg:0,st:"",res:null,msg:""};
async function prGo(){PR.st="load";PR.msg="";render();
 try{const r=await fetch(API+"/api/rozcvicka-ai",{method:"POST",headers:{"Content-Type":"application/json"},
   body:JSON.stringify({cvik:sx,kg:PR.kg,opak:PR.op,e1rm:silaE1(sx),hist:(DB.sess[sx]||[]).slice(-8),w:+DB.wt.at(-1)[1]})});
  const d=await r.json();if(!r.ok)throw new Error(d.error||"Chyba servera");PR.res=d;PR.st="ok"}
 catch(e){PR.st="err";PR.msg=e.message=="Failed to fetch"?"Server nie je dostupný. Skontroluj internet.":e.message}
 if(S[tab].at(-1)?.v=="silaDet")render()}
const mss=s=>Math.floor(s/60)+":"+String(s%60).padStart(2,"0");
VIEWS.silaDet=()=>{if(!silaCviky().includes(sx)&&silaCviky().length)sx=silaCviky()[0];
 if(PR.x!=sx){Object.assign(PR,{x:sx,kg:prNavrh(sx,PR.op),st:"",res:null})}
 const ss=DB.sess[sx]||[],e=silaE1(sx),R=PR.res;
 return{t:"Zvýšenie sily",h:`<p class="mu sm" style="margin:0 4px 4px">Vyber cvik, v ktorom chceš silnieť.</p>${silaVyber()}
 <div class="card"><div class="row"><div><div class="mu sm">Najťažšia séria</div><h2 style="margin:0">${ss.length?wt(best(sx)):"–"}</h2></div><div style="text-align:right"><div class="mu sm">Odhad 1RM</div><b>${e?wt(Math.round(e)):"–"}</b></div></div>${silaGraf(ss)}
 ${ss.length>1?`<div class="mu sm">Od ${ss[0][0]} ${kgU(ss.at(-1)[1]-ss[0][1])} · ${ss.length} tréningov</div>`:""}</div>
 <div class="lab">Dnes idem na rekord</div><div class="card"><div class="mu sm" style="margin-bottom:6px">Opakovania pokusu</div>${seg("prOp","",["1","3","5"],String(PR.op))}
 <div class="row" style="margin-top:12px"><span>Cieľová váha</span><span class="stp"><button data-a="prKg" data-i="-1" aria-label="Menej">−</button><b>${PR.kg?wt(PR.kg):"–"}</b><button data-a="prKg" data-i="1" aria-label="Viac">＋</button></span></div>
 <div class="mu sm" style="margin-top:4px">${e?`Návrh appky: ${wt(prNavrh(sx,PR.op))} × ${PR.op} (odhad 1RM ${wt(Math.round(e))} + 2 %)`:"Zatiaľ nemáš výkon v tomto cviku – nastav váhu sám."}</div>
 <button class="btn big aib" style="margin-top:12px" data-a="prGo" ${PR.kg&&PR.st!="load"?"":"disabled"}>${PR.st=="load"?'<span class="aispin"></span> Počítam rozcvičku…':"✨ Vypočítať rozcvičku pomocou AI"}</button>
 ${PR.st=="err"?`<p class="bad sm">${esc(PR.msg)}</p>`:""}</div>
 ${R&&PR.st=="ok"?`<div class="lab">Rozcvička${R.demo?" (bez AI)":""}</div><div class="grp">${R.serie.map((s,i)=>`<div class="rw"><span><b>${i+1}.</b> ${wt(s.kg)} × ${s.opak}${s.pozn?` <span class="mu sm">· ${esc(s.pozn)}</span>`:""}</span><span class="mu sm">oddych ${mss(s.oddych)}</span></div>`).join("")}
  <div class="rw" style="background:rgba(7,153,165,.12)"><span><b>🏆 Rekord: ${wt(R.kg)} × ${R.opak}</b></span><span class="mu sm">daj do toho všetko</span></div></div>
  ${R.vysvetlenie?`<p class="sm" style="margin:10px 4px">${esc(R.vysvetlenie)}</p>`:""}${R.tipy?.length?`<ul class="aiul sm">${R.tipy.map(t=>`<li>${esc(t)}</li>`).join("")}</ul>`:""}
  <p class="mu sm snote">Zdroje: ${(R.zdroje||[]).map(esc).join(" · ")}</p>`:""}`}};

/* ---------- Frekvencia ---------- */
// tréningy za posledných n týždňov (ukážka má pevných 8)
function freqN(n){if(DB.demo)return DB.freq.slice(-n);const mon=new Date(TD);mon.setDate(TD.getDate()-((TD.getDay()+6)%7));mon.setHours(0,0,0,0);
 const F=Array(n).fill(0);for(const k in DB.done){const d=Math.round((mon-new Date(k+"T00:00:00"))/864e5),w=d<=0?0:Math.ceil(d/7);if(w<n)F[n-1-w]++}return F}
const frekKarta=()=>{const F=freq8();return `<div class="card">${grH("Frekvencia",`priemer ${f1(F.reduce((a,b)=>a+b)/8)}× týždenne`,"frekDet")}<div class="gk" data-a="go" data-v="frekDet" data-i="">${bars(F,F.map((_,i)=>"T"+(i+1)),7)}</div></div>`};
VIEWS.frekDet=()=>{const F=freqN(16),n=F.length,sum=F.reduce((a,b)=>a+b,0),mx=Math.max(...F),m=TD.getMonth(),mes=calSum(new Date(TD.getFullYear(),m,1),TD).d;   // odcvičené dni tento mesiac (ako v kalendári)
 return{t:"Frekvencia",h:`<div class="card"><div class="row"><div><div class="mu sm">Priemer</div><h2 style="margin:0">${f1(sum/n)}× <span class="mu sm">týždenne</span></h2></div><div style="text-align:right"><div class="mu sm">Najviac za týždeň</div><b>${mx}×</b></div></div>
 ${mx?bars(F,F.map((_,i)=>i==n-1?"teraz":"-"+(n-1-i)),n-1):'<div class="mu sm" style="padding:24px 0;text-align:center">Zatiaľ žiadny odcvičený tréning.</div>'}<div class="mu sm">Posledných ${n} týždňov · stĺpec = počet odcvičených tréningov</div></div>
 <div class="grp"><div class="rw"><span>Tréningy za ${n} týždňov</span><b>${sum}</b></div><div class="rw"><span>Tento mesiac</span><b>${mes}</b></div><div class="rw"><span>Séria dní</span><b>${typeof streak=="function"?streak():DB.me.streak||0}</b></div></div>
 <p class="mu sm snote">Pre rast svalov stačí každú partiu trénovať aspoň 2× týždenne (Schoenfeld, Ogborn & Krieger 2016, Sports Med).</p>`}};

/* ---------- obrazovka Progres ---------- */
VIEWS.prog=()=>{if(!DB.sess[sx]&&Object.keys(DB.sess).length)sx=Object.keys(DB.sess)[0]; // vybraný cvik ešte nemá záznam → prvý, ktorý má
 return{t:tx("prog"),h:navKarta()+teloKarta()+silaKarta()+frekKarta()+odzHTML()}};

Object.assign(ACT,{
 // telesný tuk v % do dnešného riadku DB.wt (keď dnes váha nie je, pridá riadok s poslednou váhou)
 bfadd:()=>ACT.bfUse(num("nbf")),
 bfUse:s=>{const v=Math.round(+s*10)/10;if(!(v>=3&&v<=60))return toast("Zadaj telesný tuk v % (3–60)");
  const d=TD.getDate()+"."+(TD.getMonth()+1)+".",l=DB.wt.at(-1);if(l[0]==d)l[3]=v;else DB.wt.push([d,l[1],l[2],v]);save();render();toast("Telesný tuk zapísaný: "+f1(v)+" %")},
 bfCalc:()=>{ST.bfm={pas:num("bpas"),krk:num("bkrk"),boky:$("#bbok")?num("bbok"):0};save();render()},
 prOp:s=>{PR.op=+s;PR.kg=prNavrh(sx,PR.op)||PR.kg;PR.res=null;PR.st="";render()},
 prKg:s=>{PR.kg=Math.max(0,zaok25((PR.kg||20)+s*2.5));PR.res=null;PR.st="";render()},
 prGo:()=>prGo()});
