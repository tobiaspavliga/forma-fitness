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
 // raz: starší týždenný plán (PLANS, kalendár ho bral, keď rutina nebola zapnutá) sa stane aktívnym splitom Po–Ne
 if(!DB.spV){DB.spV=2;if(!R.on){const P=split(),L=["Po","Ut","St","Št","Pi","So","Ne"].map(d=>P[d]||"Voľno");
  if(L.some(w=>w!="Voľno")){R.days=L;R.on=true;R.start=spStart(L)}}}
 if(!R.on||!R.days.length){DB.spA="";if(!DB.splity.length&&R.days.length)DB.splity.push({n:"Môj split",start:R.start,days:[...R.days]});return}
 const a=DB.splity.find(s=>s.n==DB.spA);if(a&&kl(a.days)==kl(R.days)){a.start=R.start;return}
 const m=DB.splity.find(s=>kl(s.days)==kl(R.days));if(m){m.start=R.start;DB.spA=m.n;return}
 const n=spNazov("Môj split");DB.splity.push({n,start:R.start,days:[...R.days]});DB.spA=n}
// aktuálnu rutinu (práve nastavenú iným kódom) uloží ako pomenovaný aktívny split
function spPridaj(n){spInit();const a=DB.splity.find(s=>s.n==DB.spA);if(a&&a.n.startsWith("Môj split")&&n){const m=spNazov(n.slice(0,30).replace(/[\s\/·+–-]+$/,""));a.n=m;DB.spA=m}}
// zapne split: rutina od jeho začiatku, ručne naplánované budúce dni sa zrušia
function spPouzi(n){const s=DB.splity.find(x=>x.n==n);if(!s)return;s.start=spStart(s.days);DB.spA=n;
 Object.assign(DB.rut,{on:true,start:s.start,days:[...s.days]});for(const k in DB.plan)if(k>=isoOf(TD))delete DB.plan[k]}
// premenovanie / zmazanie tréningu sa prepíše aj do všetkých splitov
{const sw0=swapName;swapName=function(a,b){sw0(a,b);(DB.splity||[]).forEach(s=>s.days=s.days.map(x=>x==a?b:x))}}

// ikona dňa podľa typu
// ikona dňa: emoji, ktorým sa názov tréningu začína („🔥 Push“ → 🔥), inak činka; denTx = názov bez neho
const EMOZ=/^(\p{Extended_Pictographic}(\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*|\p{Regional_Indicator}{2})\s*/u;
const denIk=w=>w=="Voľno"?"🌙":w=="Kardio"?"🏃":String(w).match(EMOZ)?.[1]||"🏋️",denTx=w=>String(w).replace(EMOZ,"")||w;
// tréningy ako dlaždice: len názov (postava so svalmi je až v úprave tréningu)
function treningyHTML(){const L=Object.keys(DB.ex);
 return `${L.length?`<div class="trg">${L.map(n=>`<button class="trk" data-a="splEdit" data-i="${esc(n)}"><span class="trik">${EMOZ.test(n)?`<i>${denIk(n)}</i>`:ico(CINKA+'<path d="M8.7 12h6.6"/>')}</span><b>${esc(denTx(n))}</b></button>`).join("")}</div>`:'<div class="grp" style="margin-top:12px"><div class="rw mu">Zatiaľ žiadny tréning</div></div>'}
  <button class="btn big" style="width:100%" data-a="sheet" data-v="novy" data-i="t">＋ Nový tréning</button>`}
/* deň bez plánu (ťuk na „Bez plánu“ v Tréningoch): moje uložené splity, moje tréningy na tento deň alebo voľný tréning.
   AI split a AI tréning sú v sekcii Split po ťuknutí na „＋ Nový split“ / „＋ Nový tréning“, prenos tréningov z inej appky v Nastaveniach. */
SHEETS.bezPlan=k=>{spInit();const d=new Date(k+"T12:00:00"),isT=k==isoOf(TD),T=Object.keys(DB.ex);
 return hdl(isT?"Čo dnes cvičíš?":FN[WD[d.getDay()]]+" "+d.getDate()+"."+(d.getMonth()+1)+".")+`<div class="shc">
  <button class="btn big" style="width:100%" data-a="bpVolny">＋ Pridať voľný tréning</button>
  <div class="lab">Moje splity</div>${DB.splity.length?`<div class="grp">${DB.splity.map((s,i)=>`<button class="rw" data-a="bpSplit" data-i="${i}"><b>🗓️ ${esc(s.n)}${s.n==DB.spA?' <span class="pill ok">Aktívny</span>':""}</b><span class="mu sm">${s.days.length} dní</span></button>`).join("")}</div>`
   :`<div class="grp"><button class="rw" data-a="bpNovySplit"><b style="color:var(--ac)">＋ Vytvoriť split</b><span class="mu">›</span></button></div>`}
  ${T.length?`<div class="lab">Moje tréningy</div><div class="dpg">${T.map(n=>`<button class="dpo" data-a="dpset" data-i="${esc(k+"|"+n)}"><b>${denIk(n)} ${esc(denTx(n))}</b><span>${esc([...new Set(exs(n).map(MU))].slice(0,3).join(", "))}</span></button>`).join("")}</div>`:""}</div>`};
// vo výbere dňa: kým nie je žiadny tréning, dá sa odtiaľ rovno vytvoriť
const novyTr=()=>Object.keys(DB.ex).length?"":`<button class="btn g big" style="width:100%;margin-top:12px" data-a="spNovy">＋ Nový tréning</button>`;
function splityHTML(){spInit();
 return `<div class="grp" style="margin-top:12px">${DB.splity.map((s,i)=>{const on=s.n==DB.spA;
  return `<div class="rw spr ${on?"on":""}"><button class="spu" data-a="spUse" data-i="${i}" role="radio" aria-checked="${on}" aria-label="${on?"Vypnúť split":"Používať tento split"}"><i></i></button>
   <button class="dtn" data-a="spEdit" data-i="${i}"><b>${esc(s.n)}${on?' <span class="pill ok">Aktívny</span>':""}</b></button><span class="mu">›</span></div>`}).join("")||'<div class="rw mu">Zatiaľ žiadny split</div>'}
</div>
  <button class="btn big" style="width:100%" data-a="sheet" data-v="novy" data-i="s">＋ Nový split</button>`}
/* „＋ Nový tréning“ / „＋ Nový split“ → až tu sa vyberá: ručne, alebo vygenerovať pomocou AI (ai-plan.js) */
SHEETS.novy=k=>{const tr=k=="t";return hdl(tr?"Nový tréning":"Nový split")+`<div class="shc"><div class="nvv">
 <button class="nvo" data-a="nvRucne" data-i="${k}"><span class="nvi">✍️</span><b>Vytvoriť ručne</b><span class="mu sm">${tr?"Cviky si vyberieš sám z knižnice":"Dni poskladáš z tvojich tréningov"}</span></button>
 <button class="nvo ai" data-a="nvAI" data-i="${k}"><span class="nvi">✨</span><b>Vygenerovať pomocou AI</b><span class="mu sm">${tr?"Push, Pull, Ruky, Celé telo… podľa štúdií":"Celý týždeň podľa tvojich dní a cieľa"}</span></button></div></div>`};
Object.assign(ACT,{
 nvRucne:k=>{SH=null;k=="t"?ACT.splEdit(""):ACT.spEdit("")},
 nvAI:k=>{SH=null;S[tab].push({v:k=="t"?"aitren":"aisplit",bt:curT});render("push")}});
VIEWS.splits=()=>({t:"Split",h:seg("spt","",["Tréningy","Split"],SPT)+(SPT=="Split"?splityHTML():treningyHTML())});

const SP_DNI=["Pondelok","Utorok","Streda","Štvrtok","Piatok","Sobota","Nedeľa"];
/* týždeň splitu: pracovné série na partiu za 7 dní (série podľa nastavenia tréningu, ako po „Začať“) */
function spTyz(days){const g={},n=days.length||1;
 days.forEach(w=>{if(!DB.ex[w])return;trvanie(w).E.forEach(e=>{if(!e.k)addSets(g,e.n,e.sets.filter(x=>!x.w&&!x.d).length*7/n)})});return g}
/* postava so svalmi za celý týždeň + koľko % týždenného cieľa split pokryje + návrh cvikov pre slabé partie */
function spTelo(days){const g=spTyz(days),P=PARTIE.map(m=>({m,s:g[m]||0,p:wpct(g,m)})),
  pct=Math.round(P.reduce((a,r)=>a+r.p,0)/P.length),od=P.filter(r=>r.p>0).length,
  tr=[...new Set(days.filter(w=>DB.ex[w]))],kam=m=>[...tr].sort((a,b)=>exs(b).filter(x=>zasah(x)[m]).length-exs(a).filter(x=>zasah(x)[m]).length)[0],
  slabe=P.filter(r=>r.p<100).sort((a,b)=>a.p-b.p).slice(0,2);
 return `<div class="card sptc">${bodyZ(wk(g))}
  <div class="sppc"><b>${pct} %</b><span>týždenného cieľa svalov</span><small class="mu">${od}/${P.length} partií precvičených · cieľ ${GOAL} sérií na partiu</small></div>
  ${tr.length&&slabe.length?`<div class="sptp">${slabe.map(r=>{const c=tipCviky(r.m,1)[0],t=kam(r.m);return c?`<div class="row"><div style="flex:1;min-width:0"><b>${esc(r.m)}</b> <span class="mu sm">· ${r.p} %</span><div class="sm">${esc(c[0])}</div></div><button class="btn g sm2" data-a="spTip" data-i="${esc(c[0]+"|"+t)}">＋ ${esc(t)}</button></div>`:""}).join("")}</div>`:""}</div>`}
VIEWS.spEd=()=>{const E=SPE;
 return{t:E.old?"Upraviť split":"Nový split",r:`<button class="btn" data-a="spSave">Uložiť</button>`,h:`<div class="nzr"><button class="nze" data-a="sheet" data-v="emo" data-i="sp" aria-label="Pridať emoji k názvu">${E.n.match(EMOZ)?.[1]||"🗓️"}</button><input id="spn" class="spnm" value="${esc(E.n)}" placeholder="Názov splitu" maxlength="40" aria-label="Názov splitu"></div>
 <div class="grp spdn">${E.days.map((d,i)=>`<button class="rw" data-a="sheet" data-v="spDen" data-i="${i}"><span class="mu">${SP_DNI[i]}</span><b class="${d=="Voľno"?"mu":""}">${denIk(d)} ${esc(denTx(d))}</b><span class="mu">›</span></button>`).join("")}</div>
 ${spTelo(E.days)}
 <button class="btn big" style="width:100%" data-a="spSave">Uložiť split</button>${E.old?`<button class="btn g" style="width:100%;margin-top:8px;color:var(--bad)" data-a="spRm">Zmazať split</button>`:""}`}};
// výber pre deň: uložené tréningy, Kardio alebo Voľno
SHEETS.spDen=i=>{const cur=SPE?.days[+i],opt=(n,sub)=>`<button class="dpo ${n==cur?"on":""}" data-a="spSet" data-i="${esc(i+"|"+n)}"><b>${denIk(n)} ${esc(denTx(n))}</b><span>${sub}</span></button>`;
 return hdl(SP_DNI[+i])+`<div class="shc"><div class="dpg">${Object.keys(DB.ex).map(n=>opt(n,[...new Set(exs(n).map(MU))].slice(0,3).join(", "))).join("")}${opt("Kardio","beh, bicykel…")}${opt("Voľno","oddych")}</div>${novyTr()}</div>`};
// split s iným počtom dní sa v editore rozloží na týždeň Po–Ne
const sp7=L=>L.length?[...Array(7)].map((_,i)=>L[i%L.length]):[...Object.keys(DB.ex).slice(0,3),"Voľno","Voľno","Voľno","Voľno"].concat(Array(7).fill("Voľno")).slice(0,7);

// deň Kardio na karte v Tréningoch: aktivitu si vyberieš až teraz (knižnica s filtrom Kardio)
const kdHero=(isT,dl)=>`<div class="hero"><div class="hl"><div class="mu sm up">🏃 ${isT?"DNES":dl.toUpperCase()}</div><h2 class="hn">Kardio</h2>
 <button class="btn big" style="margin-top:10px" data-a="kdStart">${DB.wo?"Pokračovať":"Začať kardio"}</button></div><div class="hf">${fbody(hl([]))}</div></div>`;

Object.assign(ACT,{
 splOpen:()=>{SPT="Tréningy";S[tab].push({v:"splits",bt:curT});render("push")},
 bpVolny:()=>{SH=null;ACT.free()},
 bpSplit:i=>{const s=DB.splity[+i];if(!s)return;spPouzi(s.n);SH=null;save();render();toast("Split: "+s.n)},
 bpNovySplit:()=>{SH=null;SPT="Split";S[tab].push({v:"splits",bt:curT});render("push")},
 spNovy:()=>{SH=null;ACT.splEdit("")},
 spt:s=>{SPT=s;render()},
 spUse:s=>{if(+s<0||DB.splity[+s]?.n==DB.spA){DB.spA="";DB.rut.on=false;save();render();return toast("Split vypnutý – dni si plánuješ sám")}
  const x=DB.splity[+s];if(!x)return;spPouzi(x.n);save();render();toast("Aktívny split: "+x.n)},
 spEdit:s=>{const x=s===""?null:DB.splity[+s];SPE=x?{old:x.n,n:x.n,days:sp7(x.days)}:{old:"",n:"",days:sp7([])};S[tab].push({v:"spEd",bt:curT});render("push")},
 spSet:s=>{const[i,n]=s.split("|");SPE.days[+i]=n;SH=null;render()},
 // návrh cviku pod postavou: pridá cvik do tréningu v splite
 spTip:s=>{const[c,t]=s.split("|");if(!DB.ex[t])return;if(!DB.ex[t].includes(c))DB.ex[t].push(c);save();render();toast(`${c} → ${t}`)},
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
root.addEventListener("input",e=>{if(e.target.id=="spn"&&SPE){e.target.value=SPE.n=e.target.value.replace(/\|/g,"");const b=$(".nze");if(b)b.textContent=SPE.n.match(EMOZ)?.[1]||"🗓️"}});
/* emoji k názvu tréningu alebo splitu: výber z panela (dá sa písať aj priamo z klávesnice); dá sa na začiatok názvu a slúži ako ikona */
const EMOJI="💪 🏋️ 🔥 ⚡ 🦵 🍑 🦍 🐂 🦁 🐺 🦅 🚀 💥 🎯 🏆 🥇 ⭐ ❤️ 💙 💚 💜 🖤 🧡 💛 😈 😤 🥵 😎 🤖 👑 🧱 ⚙️ 🛡️ ⚔️ 🔱 🧊 🌋 ☀️ 🌙 🌊 🏃 🚴 🥊 🧘 🤸 🏊 ⚽ 🏀".split(" ");
SHEETS.emo=k=>hdl("Emoji k názvu")+`<div class="shc"><div class="emg">${EMOJI.map(e=>`<button data-a="emoSet" data-i="${k}|${e}">${e}</button>`).join("")}</div><button class="btn g" style="width:100%;margin-top:12px" data-a="emoSet" data-i="${k}|">Bez emoji</button></div>`;
ACT.emoSet=s=>{const[k,e]=s.split("|"),O=k=="sd"?SD:SPE,b=O.n.replace(EMOZ,"");O.n=e?(e+" "+b).slice(0,40):b;SH=null;render()};
spInit();
