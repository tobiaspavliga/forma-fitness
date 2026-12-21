/* ============================================================
   HISTÓRIA TRÉNINGOV A STRAVY (21. 12. 2026)
   • VIEWS.hist(id) – segment „Tréningy | Strava“: všetky zapísané tréningy (čas, kg, série, rekordy) po mesiacoch
     a dni s jedlami (kcal a makrá); ťuk otvorí detail (VIEWS.histTr – cviky so sériami, VIEWS.histDen – jedlá dňa).
   • id "me" = moje údaje z telefónu: DB.tren (každý uložený tréning) a DB.fmH (archív jedál, den.js) + dnešok z DB.fm.
   • Kamarát: rovnaká obrazovka z jeho profilu (u.hi tréningy, u.hf strava – posiela ich prof() v social.js,
     server ich ukáže len pri vzájomnom sledovaní). Či kamaráti históriu vidia, sa dá vypnúť (DB.me.hTr, DB.me.hStr).
   Vstupy: profil (záložka Tréning). Ťuk na deň v kalendári Tréningov / Stravy otvorí detail dňa (VIEWS.trDen, VIEWS.stDenV).
   ============================================================ */
let HSEG="t"; // zvolená časť: t = tréningy, s = strava

// môj tréning z DB.tren → krátky tvar (rovnaký, aký dostanem od kamaráta)
function histKomp(t){const x=Object.entries(t.x||{}).map(([c,L])=>{const P=L.filter(s=>s[2]!=="w"&&s[2]!=="d"&&s[2]!=="k");
  if(L[0]?.[2]==="k")return [c,0,0,0];
  const top=P.reduce((a,s)=>+s[0]>a[0]||+s[0]==a[0]&&+s[1]>a[1]?[+s[0],+s[1]]:a,[0,0]);return [c,P.length,top[0],top[1]]});
 return{d:t.d,n:t.n,m:t.m||0,kg:t.kg||0,sr:t.sr??x.reduce((a,e)=>a+e[1],0),pr:t.pr||0,x}}
// všetky moje tréningy od najnovšieho (i = index v DB.tren kvôli detailu)
const histMojeTr=()=>(DB.tren||[]).map((t,i)=>({...histKomp(t),i})).reverse();
// moje dni so stravou od najnovšieho: archív + dnešok
function histMojeStr(){const D={...(DB.fmH||{})},dnes={};
 for(const j in DB.fm){const L=(DB.fm[j]||[]).map(fe).filter(x=>x?.n);if(L.length)dnes[j]=L.map(fmPol)}
 if(Object.keys(dnes).length)D[isoOf(TD)]={m:dnes};
 return Object.keys(D).sort().reverse().map(d=>{const J=Object.entries(D[d].m||{}).flatMap(([j,L])=>L.map(x=>[j,...x])),sc=i=>Math.round(J.reduce((a,x)=>a+(+x[i]||0),0));
  return{d,k:sc(2),p:sc(3),s:sc(4),f:sc(5),j:J}})}
// deň stravy pre kamaráta: súčty a zoznam [jedlo dňa, názov, kcal]
const histStrKomp=t=>({d:t.d,k:t.k,p:t.p,s:t.s,f:t.f,j:t.j.slice(0,25).map(x=>[x[0],x[1],x[2]])});

const histDat=d=>{const x=new Date(d+"T12:00:00");return `${FN[WD[x.getDay()]]} ${x.getDate()}. ${x.getMonth()+1}.`};
// zoskupenie po mesiacoch: nadpis „December 2026“ a riadky
const poMes=(L,row)=>{let m="";return L.map(t=>{const k=t.d.slice(0,7),h=k!=m?(m=k,`<div class="lab">${MES[+k.slice(5)-1]} ${k.slice(0,4)}</div>`):"";return h+row(t)}).join("")};
// údaje podľa profilu
const histZ=id=>{if(id=="me")return{tr:histMojeTr(),st:histMojeStr()};const u=usr(id)||{};return{tr:u.hi||[],st:u.hf||[]}};

VIEWS.hist=id=>{id=id||"me";const me=id=="me",u=me?null:usr(id),Z=histZ(id);
 const seg=`<div class="seg w" style="margin-bottom:14px">${[["t","Tréningy"],["s","Strava"]].map(([k,n])=>`<button class="${HSEG==k?"on":""}" data-a="histSeg" data-i="${k}">${n}</button>`).join("")}</div>`;
 const tr=()=>Z.tr.length?poMes(Z.tr,t=>`<button class="rw hsr" data-a="go" data-v="histTr" data-i="${id}|${me?t.i:Z.tr.indexOf(t)}"><span class="pfi">${denIk(t.n)}</span>
   <div style="flex:1;min-width:0"><b>${esc(denTx(t.n))}</b><div class="mu sm">${histDat(t.d)} · ${t.m} min · ${kgS(t.kg)} kg · ${sklS(t.sr)}</div></div>${t.pr?`<span class="pill hspr">🏆 ${t.pr}</span>`:""}<span class="mu">›</span></button>`)
   :`<div class="pfl"><b>${me?"Zatiaľ žiadny uložený tréning.":"Kamarát zatiaľ nemá uložené tréningy."}</b>${me?`<p class="mu sm">Po „Ukončiť“ a „Uložiť“ sa tu objaví každý tréning so sériami.</p>`:""}</div>`;
 const st=()=>Z.st.length?poMes(Z.st,t=>`<button class="rw hsr" data-a="go" data-v="histDen" data-i="${id}|${t.d}"><div style="flex:1;min-width:0"><b>${histDat(t.d)}${t.d==isoOf(TD)?" · dnes":""}</b>
   <div class="mu sm">B ${t.p} g · S ${t.s} g · T ${t.f} g · ${t.j.length} ${t.j.length==1?"jedlo":t.j.length<5?"jedlá":"jedál"}</div></div><b class="hsk">${t.k}<small class="mu"> kcal</small></b><span class="mu">›</span></button>`)
   :`<div class="pfl"><b>${me?"Zatiaľ žiadne jedlá v histórii.":"Kamarát zatiaľ nemá zapísanú stravu."}</b></div>`;
 // moja história: prepínač, či ju vidia kamaráti (pri vzájomnom sledovaní)
 const zd=me?`<div class="grp" style="margin-top:14px"><button class="rw" data-a="histZd" data-i="${HSEG}"><span>Kamaráti vidia moje ${HSEG=="t"?"tréningy":"jedlá"}</span><span class="sw ${(HSEG=="t"?DB.me.hTr:DB.me.hStr)!==false?"on":""}"></span></button></div>
  <p class="mu sm" style="margin:6px 4px 0">Len tí, s ktorými sa sledujete navzájom${HSEG=="s"?" – posledných 14 dní":" – posledných 30 tréningov"}.</p>`:"";
 return{t:me?"História":"@"+(u?.u||""),h:seg+`<div class="grp">${HSEG=="t"?tr():st()}</div>`+zd}};

// detail tréningu: môj = všetky série (kg × opak., zahrievacie Z, drop D, kardio min), kamarátov = cvik, série a najťažšia séria
VIEWS.histTr=p=>{const[id,i]=p.split("|"),me=id=="me";
 if(me){const T=DB.tren?.[+i];if(!T)return{t:"Tréning",h:'<div class="card mu">Tréning sa nenašiel.</div>'};const t=histKomp(T),H={};
  return{t:"",h:`<h1 class="dth">${denIk(t.n)} ${esc(denTx(t.n))}</h1><div class="mu" style="margin:-6px 2px 12px">${histDat(t.d)}${T.t?` · ${new Date(T.t[0]).toLocaleTimeString("sk-SK",{hour:"2-digit",minute:"2-digit"})}`:""}</div>
   <div class="card wsh"><div class="ftot"><div><b>${t.m} min</b><span>čas</span></div><div><b>${kgS(t.kg)}</b><span>kg spolu</span></div><div><b>${t.sr}</b><span>${t.sr==1?"séria":t.sr<5&&t.sr?"série":"sérií"}</span></div><div><b>${T.kc||"–"}</b><span>kcal</span></div></div>
   ${T.hr?`<div class="mu sm" style="margin-top:10px">❤️ Priemerný tep ${T.hr}${T.hm?" · najvyšší "+T.hm:""}</div>`:""}${t.pr?`<div class="hspr2">🏆 ${t.pr} ${t.pr==1?"rekord":t.pr<5?"rekordy":"rekordov"}</div>`:""}</div>
   ${Object.entries(T.x||{}).map(([c,L])=>{let n=0;return `<div class="card"><button class="lnk2" style="text-align:left" data-a="cvOpen" data-i="${esc(c)}"><b>${esc(cvN(c))}</b></button>
    ${L.map(s=>s[2]==="k"?`<div class="hsset"><span class="wn">🏃</span><span>${s[0]} min${s[1]?" · "+String(s[1]).replace(".",",")+" km":""}</span></div>`
     :`<div class="hsset ${s[2]==="w"?"w":s[2]==="d"?"d":""}"><span class="wn">${s[2]==="w"?"Z":s[2]==="d"?"D":++n}</span><span><b>${wt(s[0])}</b> × ${s[1]}${s[4]?` · P ${wt(s[3])} × ${s[4]}`:""}</span>${typeof s[2]=="number"?`<span class="mu sm">RIR ${s[2]}</span>`:""}</div>`).join("")}</div>`}).join("")}`}}
 const t=(usr(id)?.hi||[])[+i];if(!t)return{t:"Tréning",h:'<div class="card mu">Tréning sa nenašiel.</div>'};
 return{t:"",h:`<h1 class="dth">${denIk(t.n)} ${esc(denTx(t.n))}</h1><div class="mu" style="margin:-6px 2px 12px">${histDat(t.d)}</div>
  <div class="card wsh"><div class="ftot"><div><b>${t.m} min</b><span>čas</span></div><div><b>${kgS(t.kg)}</b><span>kg spolu</span></div><div><b>${t.sr}</b><span>sérií</span></div><div><b>${t.pr||0}</b><span>🏆 rekordy</span></div></div></div>
  <div class="grp">${t.x.map(e=>`<div class="rw"><div style="flex:1;min-width:0"><b>${esc(cvN(e[0]))}</b><div class="mu sm">${e[1]?sklS(e[1]):"kardio"}</div></div>${e[2]||e[3]?`<span class="mu sm">${e[2]?wt(e[2])+" × ":""}${e[3]}</span>`:""}</div>`).join("")}</div>`}};

// detail dňa stravy: jedlá dňa s kalóriami, hore súčty
VIEWS.histDen=p=>{const[id,d]=p.split("|"),t=histZ(id).st.find(x=>x.d==d);
 if(!t)return{t:"Strava",h:'<div class="card mu">Deň sa nenašiel.</div>'};const J={};t.j.forEach(x=>(J[x[0]]??=[]).push(x));
 return{t:histDat(d),h:`<div class="card wsh"><div class="ftot"><div><b>${t.k}</b><span>kcal</span></div><div><b>${t.p} g</b><span>bielkoviny</span></div><div><b>${t.s} g</b><span>sacharidy</span></div><div><b>${t.f} g</b><span>tuky</span></div></div></div>
  ${Object.entries(J).map(([j,L])=>`<div class="lab">${esc(j)} · ${L.reduce((a,x)=>a+(+x[2]||0),0)} kcal</div><div class="grp">${L.map(x=>`<div class="rw"><div style="flex:1;min-width:0"><b>${esc(x[1])}</b>${x.length>3?`<div class="mu sm">${x[6]?Math.round(x[6])+" g · ":""}B ${x[3]} · S ${x[4]} · T ${x[5]}</div>`:""}</div><span class="mu sm">${x[2]} kcal</span></div>`).join("")}</div>`).join("")}`}};

Object.assign(ACT,{
 histSeg:k=>{HSEG=k;render()},
 histOpen:(id,t)=>{HSEG=t?.dataset?.v||HSEG;S[tab].push({v:"hist",p:id||"me",bt:curT});render("push")},
 // vidia kamaráti moju históriu? zmena sa hneď pošle do profilu na serveri
 histZd:k=>{const c=k=="t"?"hTr":"hStr";DB.me[c]=DB.me[c]===false;save();render()}}); // profil sa na server pošle sám do 15 s (social.js)
// tlačidlo do histórie (Tréningy, Strava, profil)
const histBtn=(id,k,t)=>`<button class="btn g big hsbtn" data-a="histOpen" data-v="${k}" data-i="${id}">🕘 ${t}</button>`;

/* ---------- DETAIL DŇA z kalendára (Tréningy aj Strava) ----------
   denDen(k) = všetko, čo o dni k vieme: dnes z živých údajov (DB.fm, DB.act, DB.supps, DB.water),
   staršie dni z archívu DB.fmH (den.js) a tréningy z DB.tren. Dni pred 21. 12. 2026 majú v archíve len jedlá s B/S/T. */
function denDen(k){const dnes=k==isoOf(TD),H=DB.fmH?.[k]||{};
 const m=dnes?Object.fromEntries(Object.entries(DB.fm).map(([j,L])=>[j,(L||[]).map(fe).filter(x=>x?.n).map(fmPol)]).filter(e=>e[1].length)):H.m||{};
 return{dnes,m,a:dnes?DB.act.map(x=>[x.n,Math.round(x.k||0)]):H.a||[],sp:dnes?DB.supps.filter(x=>x.done).map(x=>x.n):H.sp||[],v:dnes?DB.water:H.v||0,
  kc:kcalDen(new Date(k+"T12:00:00")),tr:(DB.tren||[]).map((t,i)=>({t,i})).filter(o=>o.t.d==k)}}
const denNic=t=>`<div class="card dnc"><span class="dni">${t[0]}</span><div><b>${t[1]}</b>${t[2]?`<div class="mu sm">${t[2]}</div>`:""}</div></div>`;
const denAkt=L=>L.length?`<div class="lab">Aktivita · ${L.reduce((a,x)=>a+x[1],0)} kcal</div><div class="grp">${L.map(x=>`<div class="rw"><span style="flex:1;min-width:0">🔥 ${esc(x[0])}</span><b>${x[1]} kcal</b></div>`).join("")}</div>`:"";
const denJedloMa=D=>Object.keys(D.m).length||D.v||D.sp.length||D.kc?.[0]>0;

// Tréningy → ťuk na deň: zapísaný tréning (všetky série), aktivita, voľno, vynechaný alebo naplánovaný tréning
VIEWS.trDen=k=>{const d=new Date(k+"T12:00:00"),D=denDen(k),st=dstate(d),w=wOf(d),dn=String(DB.done[k]||"");let h="";
 h+=D.tr.map(o=>`<div class="dntr">${VIEWS.histTr("me|"+o.i).h}</div>`).join("");
 if(!D.tr.length&&dn)h+=denNic(["✅",`Odcvičené: ${esc(denTx(dn))}`,"Série sa ukladajú od tréningov ukončených cez „Ukončiť“ a „Uložiť“."]);
 if(!D.tr.length&&!dn){
  if(st=="r")h+=denNic(["🌙","Voľno – rest day","Podľa splitu bez tréningu. Regenerácia je tiež súčasť tréningu."]);
  else if(st=="s")h+=denNic(["❌","Vynechaný tréning",w&&w!="Voľno"?`Naplánovaný bol ${esc(denTx(w))}.`:""]);
  else if(st=="f"||st=="t")h+=denNic([w=="Voľno"?"🌙":denIk(w),st=="t"?`Dnes: ${esc(denTx(w))}`:`Naplánované: ${esc(denTx(w))}`,w=="Voľno"?"Voľno podľa splitu.":"Tréning zatiaľ nie je odcvičený."]);
  else h+=denNic(["📅","Žiadny záznam","V tento deň si ešte appku nepoužíval."])}
 h+=denAkt(D.a);
 if(st=="t"||st=="f")h+=`<button class="btn g big" style="width:100%;margin-top:4px" data-a="calDay" data-i="${k}">Otvoriť deň v Tréningoch</button>`;
 if(denJedloMa(D))h+=`<button class="rw dnl" data-a="go" data-v="stDenV" data-i="${k}"><span>🍽️ Strava v tento deň${D.kc?.[0]?` · ${D.kc[0]} kcal`:""}</span><span class="mu">›</span></button>`;
 return{t:histDat(k),h}};

// Strava → ťuk na deň: kalórie, makrá pod sebou, voda, aktivita, suplementy a všetky jedlá
VIEWS.stDenV=k=>{const d=new Date(k+"T12:00:00"),D=denDen(k),J=Object.entries(D.m),all=J.flatMap(e=>e[1]),sc=i=>all.reduce((a,x)=>a+(+x[i]||0),0);
 if(day0(d)>day0(TD))return{t:histDat(k),h:denNic(["📅","Tento deň ešte len príde.",""])};
 const kcal=all.length?sc(1):D.kc?.[0]||0,ciel=D.kc?.[1]||DB.goal.kcal,burn=D.a.reduce((a,x)=>a+x[1],0),q=Math.round(kcal/(ciel||1)*100),c=pc3(q,PRESAH.kcal);
 const novy=all.some(x=>x.length>6),bar=(n,v,g,u,kl,i)=>{const p=Math.round(v/(g||1)*100),f=kl=="caf"?(!v?"var(--mu)":p>100?"#ef4444":p>=80?"#f59e0b":"#22c55e"):pc3(p,PRESAH[kl]);
  return `<div class="dnm" style="--i:${i}"><div class="row sm"><span>${n}</span><span class="mu">${u=="g"?f1(v):Math.round(v)} / ${g} ${u}<b style="color:${f};margin-left:10px">${p} %</b></span></div><div class="bar" style="margin-top:5px"><b style="width:${Math.min(100,p)}%;background:${f}"></b></div></div>`};
 const M=[["Bielkoviny",3,DB.goal.p,"g","p"],["Sacharidy",4,DB.goal.c,"g","s"],["Tuky",5,DB.goal.f,"g","f"],...(novy?[["Vláknina",7,DB.g2.fi,"g","fi"],["Cukor",8,DB.g2.su,"g","su"],["Soľ",9,DB.g2.sa,"g","sa"],["Kofeín",10,DB.g2.caf||400,"mg","caf"]]:[])];
 let h=`<div class="card"><div class="row"><b>Kalórie</b><span class="mu sm">${kcal} / ${ciel} kcal<b style="color:${c};margin-left:10px">${q} %</b></span></div>
  <div class="bar" style="margin-top:8px;height:10px"><b style="width:${Math.min(100,q)}%;background:${c}"></b></div>${burn?`<div class="mu sm" style="margin-top:8px">🔥 Spálené aktivitou: ${burn} kcal</div>`:""}</div>`;
 if(all.length)h+=`<div class="lab">Makrá</div><div class="card">${M.map(([n,i,g,u,kl],j)=>bar(n,sc(i-1),g,u,kl,j)).join("")}</div>`;
 if(D.v)h+=`<div class="card"><div class="row"><b>💧 Pitný režim</b><span class="mu sm">${D.v} / ${DB.waterGoal} ml</span></div></div>`;
 h+=denAkt(D.a);
 if(D.sp.length)h+=`<div class="lab">Suplementy</div><div class="grp">${D.sp.map(n=>`<div class="rw"><span>💊 ${esc(n)}</span><span style="color:var(--done)">✓</span></div>`).join("")}</div>`;
 h+=J.map(([j,L])=>`<div class="lab">${esc(j)} · ${L.reduce((a,x)=>a+(+x[1]||0),0)} kcal</div><div class="grp">${L.map(x=>`<div class="rw"><div style="flex:1;min-width:0"><b>${esc(x[0])}</b>
  <div class="mu sm">${x[5]?Math.round(x[5])+" g · ":""}B ${x[2]} · S ${x[3]} · T ${x[4]}</div></div><b>${x[1]}<small class="mu"> kcal</small></b></div>`).join("")}</div>`).join("");
 if(!all.length&&!D.v&&!D.a.length&&!D.sp.length)h+=`<p class="mu sm snote">${kcal?"Pre tento deň máme len súčet kalórií – jedlá a makrá sa ukladajú od 21. 12. 2026.":"V tento deň nie je zapísané jedlo."}</p>`;
 if(D.tr.length||DB.done[k])h+=`<button class="rw dnl" data-a="go" data-v="trDen" data-i="${k}"><span>${denIk(DB.done[k]||D.tr[0]?.t.n)} Tréning: ${esc(denTx(DB.done[k]||D.tr[0].t.n))}</span><span class="mu">›</span></button>`;
 return{t:histDat(k),h}};
Object.assign(ACT,{calDen:k=>{S[tab].push({v:"trDen",p:k,bt:curT});render("push")}});
