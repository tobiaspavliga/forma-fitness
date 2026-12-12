/* ===== TRÉNINGY A SPLIT (Tréningy → tlačidlo Split) =====
   Hore prepínač: „Tréningy“ = pomenované zoznamy cvikov (Push, Pull, Legs… – DB.ex, editor je vo workout.js)
                  „Split“    = poradie dní, ktoré sa opakuje dookola; každý deň je tréning, Kardio alebo Voľno.
   Splitov môže byť viac (DB.splity = [{n, start, days}]), aktívny je jeden (DB.spA = názov) – jeho dni sú v DB.rut,
   z ktorého kalendár berie tréning dňa (wOf v mobile.js). Deň „Kardio“ = kardio, ktoré si vyberieš až v ten deň.
   Načíta sa po native.js (už načítané uložené údaje). */
let SPT="Tréningy",SPE=null; // okno hore; rozpracovaný split v editore {old, n, days}
const DEN_T=["Kardio","Voľno"]; // typy dňa okrem tréningov
const spNazov=n=>{let x=n,k=2;while(DB.splity.some(s=>s.n==x))x=n+" "+k++;return x};
// pondelok tohto týždňa (7-dňový split ide podľa dní v týždni), inak dnešok = deň 1
const spStart=L=>{const d=new Date(TD);if(L.length==7)d.setDate(TD.getDate()-((TD.getDay()+6)%7));return isoOf(d)};
/* zladenie s DB.rut: rutinu vedia nastaviť aj AI split, kopírovanie týždňa od kamaráta a účet M GYM –
   ak aktívna rutina nie je medzi splitmi, uloží sa ako split; prvé spustenie premení starú rutinu na split */
function spInit(){DB.splity??=[];DB.spA??="";const R=DB.rut,kl=L=>L.join("|");
 if(!R.on||!R.days.length){DB.spA="";if(!DB.splity.length&&R.days.length)DB.splity.push({n:"Môj split",start:R.start,days:[...R.days]});return}
 const a=DB.splity.find(s=>s.n==DB.spA);if(a&&kl(a.days)==kl(R.days)){a.start=R.start;return}
 const m=DB.splity.find(s=>kl(s.days)==kl(R.days));if(m){m.start=R.start;DB.spA=m.n;return}
 const n=spNazov("Môj split");DB.splity.push({n,start:R.start,days:[...R.days]});DB.spA=n}
// aktuálnu rutinu (práve nastavenú iným kódom) uloží ako pomenovaný aktívny split
function spPridaj(n){spInit();const a=DB.splity.find(s=>s.n==DB.spA);if(a&&a.n.startsWith("Môj split")&&n){const m=spNazov(n.slice(0,30));a.n=m;DB.spA=m}}
// zapne split: rutina od jeho začiatku, ručne naplánované budúce dni sa zrušia
function spPouzi(n){const s=DB.splity.find(x=>x.n==n);if(!s)return;s.start=spStart(s.days);DB.spA=n;
 Object.assign(DB.rut,{on:true,start:s.start,days:[...s.days]});for(const k in DB.plan)if(k>=isoOf(TD))delete DB.plan[k]}
// premenovanie / zmazanie tréningu sa prepíše aj do všetkých splitov
{const sw0=swapName;swapName=function(a,b){sw0(a,b);(DB.splity||[]).forEach(s=>s.days=s.days.map(x=>x==a?b:x))}}

// riadok dňa v zozname a v náhľade: ikona podľa typu
const denIk=w=>w=="Voľno"?"🌙":w=="Kardio"?"🏃":"🏋️";
const spSuhrn=s=>s.days.map(w=>w=="Voľno"?"Voľno":w).join(" · ");
function treningyHTML(){
 return `<div class="grp" style="margin-top:12px">${Object.keys(DB.ex).map(n=>row("splEdit","",n,esc(n),esc(DB.ex[n].length+" "+(DB.ex[n].length==1?"cvik":DB.ex[n].length<5?"cviky":"cvikov")+" · "+DB.ex[n].slice(0,3).join(", ")+(DB.ex[n].length>3?"…":"")))).join("")||'<div class="rw mu">Zatiaľ žiadny tréning</div>'}</div>
  <button class="btn big" style="width:100%" data-a="splEdit" data-i="">＋ Nový tréning</button>`}
function splityHTML(){spInit();
 return `<div class="grp" style="margin-top:12px">${DB.splity.map((s,i)=>{const on=s.n==DB.spA;
  return `<div class="rw spr ${on?"on":""}"><button class="spu" data-a="spUse" data-i="${i}" role="radio" aria-checked="${on}" aria-label="${on?"Aktívny split":"Používať tento split"}"><i></i></button>
   <button class="dtn" data-a="spEdit" data-i="${i}"><b>${esc(s.n)}${on?' <span class="pill ok">Aktívny</span>':""}</b><span class="mu sm">${s.days.length} ${s.days.length<5?"dni":"dní"} · ${esc(spSuhrn(s))}</span></button><span class="mu">›</span></div>`}).join("")||'<div class="rw mu">Zatiaľ žiadny split</div>'}
  ${DB.splity.length?`<div class="rw spr ${DB.spA?"":"on"}"><button class="spu" data-a="spUse" data-i="-1" role="radio" aria-checked="${!DB.spA}" aria-label="Bez splitu"><i></i></button><span class="dtn"><b>Bez splitu</b><span class="mu sm">každý deň si naplánujem sám</span></span></div>`:""}</div>
  <button class="btn big" style="width:100%" data-a="spEdit" data-i="">＋ Nový split</button>
  <button class="btn big g aib" style="width:100%;margin-top:8px" data-a="go" data-v="aisplit">✨ Vygenerovať split pomocou AI</button>`}
VIEWS.splits=()=>({t:"Split",h:seg("spt","",["Tréningy","Split"],SPT)+(SPT=="Split"?splityHTML():treningyHTML())});

// editor splitu: názov, dni (tréning / Kardio / Voľno), poradie, náhľad 2 týždňov
VIEWS.spEd=()=>{const E=SPE,n=E.days.length,opt=d=>[...Object.keys(DB.ex),...DEN_T].map(o=>`<option value="${esc(o)}" ${o==d?"selected":""}>${denIk(o)} ${esc(o)}</option>`).join(""),
 st=spStart(E.days),prev=[...Array(14)].map((_,k)=>{const d=new Date(TD);d.setDate(TD.getDate()+k);const i=Math.round((day0(d)-day0(st+"T12:00:00"))/864e5),w=n?E.days[((i%n)+n)%n]:"–";
  return `<div class="${w=="Voľno"?"off":""}"><span>${k?["Ne","Po","Ut","St","Št","Pi","So"][d.getDay()]+" "+d.getDate()+".":"Dnes"}</span><b>${esc(w)}</b></div>`}).join("");
 return{t:E.old?"Upraviť split":"Nový split",r:`<button class="btn" data-a="spSave">Uložiť</button>`,h:`<div class="lab">Názov</div><input id="spn" value="${esc(E.n)}" placeholder="napr. Push Pull Legs, Upper Lower" maxlength="34">
 <div class="lab">Dni${n==7?" · Po – Ne":""}</div><div class="grp">${E.days.map((d,i)=>`<div class="rw"><span class="mu" style="width:46px;flex:none">${n==7?["Po","Ut","St","Št","Pi","So","Ne"][i]:"Deň "+(i+1)}</span><select data-spd="${i}" style="flex:1;margin-right:6px">${opt(d)}</select>
  <span class="row" style="gap:4px;flex:none"><button class="ib sm2" data-a="spMv" data-i="${i}:-1" ${i?"":"disabled"} aria-label="Skôr">↑</button><button class="ib sm2" data-a="spMv" data-i="${i}:1" ${i<n-1?"":"disabled"} aria-label="Neskôr">↓</button><button class="ib sm2" data-a="spDel" data-i="${i}" aria-label="Odstrániť deň">✕</button></span></div>`).join("")}
  <button class="rw rwc" data-a="spAdd"><b>＋ Pridať deň</b></button></div>
 ${n?`<div class="lab">Takto to pôjde</div><div class="card"><div class="rprev">${prev}</div></div>`:""}
 <button class="btn big" style="width:100%" data-a="spSave">Uložiť split</button>${E.old?`<button class="btn g" style="width:100%;margin-top:8px;color:var(--bad)" data-a="spRm">Zmazať split</button>`:""}`}};

// deň Kardio na karte v Tréningoch: aktivitu si vyberieš až teraz (knižnica s filtrom Kardio)
const kdHero=(isT,dl)=>`<div class="hero"><div class="hl"><div class="mu sm up">🏃 ${isT?"DNES":dl.toUpperCase()}</div><h2 class="hn">Kardio</h2>
 <button class="btn big" style="margin-top:10px" data-a="kdStart">${DB.wo?"Pokračovať":"Začať kardio"}</button></div><div class="hf">${fbody(hl([]))}</div></div>`;

Object.assign(ACT,{
 splOpen:()=>{SPT="Tréningy";S[tab].push({v:"splits",bt:curT});render("push")},
 spt:s=>{SPT=s;render()},
 spUse:s=>{if(+s<0){DB.spA="";DB.rut.on=false;save();render();return toast("Split vypnutý – dni si plánuješ sám")}
  const x=DB.splity[+s];if(!x)return;spPouzi(x.n);save();render();toast("Aktívny split: "+x.n)},
 spEdit:s=>{const x=s===""?null:DB.splity[+s];SPE=x?{old:x.n,n:x.n,days:[...x.days]}:{old:"",n:"",days:Object.keys(DB.ex).slice(0,3).concat("Voľno")};S[tab].push({v:"spEd",bt:curT});render("push")},
 spAdd:()=>{SPE.days.push(Object.keys(DB.ex)[0]||"Voľno");render()},
 spMv:s=>{const[i,d]=pair(s);mvIn(SPE.days,i,d);render()},spDel:s=>{SPE.days.splice(+s,1);render()},
 spSave:()=>{const E=SPE,n=E.n.trim();if(!n)return toast("Zadaj názov splitu");if(!E.days.length)return toast("Pridaj aspoň jeden deň");
  if(n!=E.old&&DB.splity.some(s=>s.n==n))return toast("Split s týmto názvom už existuje");
  const s=DB.splity.find(x=>x.n==E.old);if(s){s.n=n;s.days=[...E.days]}else DB.splity.push({n,start:spStart(E.days),days:[...E.days]});
  const akt=E.old&&DB.spA==E.old;if(akt||!DB.spA)spPouzi(n);   // upravený aktívny split (alebo prvý split vôbec) platí hneď
  save();popN(1);toast(akt||DB.spA==n?"Split uložený a aktívny: "+n:"Split uložený: "+n)},
 spRm:()=>{if(!confirm(`Zmazať split „${SPE.old}“?`))return;const i=DB.splity.findIndex(s=>s.n==SPE.old);if(i>=0)DB.splity.splice(i,1);
  if(DB.spA==SPE.old){DB.spA="";DB.rut.on=false}save();popN(1);toast("Split zmazaný")},
 // kardio deň: prázdny tréning „Kardio“ + rovno výber aktivity
 kdStart:()=>{if(!DB.wo)DB.wo={n:"Kardio",t0:Date.now(),i:0,ex:[]};S[tab].push({v:"wo",bt:curT});
  if(!DB.wo.ex.length){PK={to:"wo"};PKg="Kardio";PKe="";PKq="";S[tab].push({v:"lib",bt:curT})}render("push")}});
root.addEventListener("input",e=>{if(e.target.id=="spn"&&SPE)SPE.n=e.target.value});
root.addEventListener("change",e=>{const t=e.target;if(t.dataset.spd!==undefined&&SPE){SPE.days[+t.dataset.spd]=t.value;render()}});
spInit();
