/* ============================================================
   PITNÝ REŽIM – okno po ťuknutí na kartu Pitný režim v Strave (VIEWS.voda)
   • dnešok: pruh, − / ＋ po pohári
   • nastavenia: denný cieľ (ručne alebo vypočítaný), veľkosť pohára, pripomienky (ST.n.voda → pripomienky.js)
   • výpočet cieľa: hmotnosť, výška, vek + skryté úpravy (tréning dnes, kreatín / beta-alanín / proteín
     v suplementoch, veľa kofeínu, veľa bielkovín) – používateľ vidí len výsledok, nie dôvody
   • štatistiky: priemer za 7 a 30 dní, dni so splneným cieľom, graf posledných 14 dní (DB.den[dátum].v, navyky.js)
     a „kedy piješ najviac“ podľa hodín z DB.wLog = [[čas ms, ml], …] (posledných 60 dní)
   Načítava sa po navyky.js a pripomienky.js.
   ============================================================ */
DB.wLog??=[];DB.wAuto??=false;
// odporúčaný denný cieľ v ml (orientačne ~35 ml na kg, upravené podľa výšky, veku a dňa)
function vodaCiel(){const w=+(DB.wt.at(-1)?.[1])||75,h=+DB.me.h||175,a=+DB.me.age||25;
 let ml=w*(a<18?40:a>=55?30:35)+(h-175)*5;
 const tr=!!DB.done[isoOf(TD)]||exs(wOf(TD)).length>0||DB.act.length>0;if(tr)ml+=500;           // tréning / aktivita dnes
 const S=nrm(DB.supps.map(x=>x.n).join(" "));
 if(/kreatin/.test(S))ml+=300;if(/beta-alanin|citrulin|predtrening/.test(S))ml+=150; // suplementy, ktoré zvyšujú potrebu vody
 try{if(sum("caf")>200)ml+=250;if(sum("p")>2*w)ml+=250}catch(e){}                                      // veľa kofeínu / bielkovín dnes
 return Math.max(1500,Math.min(5000,Math.round(ml/50)*50))}
const vodaSync=()=>{if(DB.wAuto){const c=vodaCiel();if(c!=DB.waterGoal)DB.waterGoal=c}};
// zapisovanie pohárov s časom (na graf podľa hodín)
{const wa0=ACT.wa;ACT.wa=s=>{const p=DB.water;wa0(s);const d=DB.water-p;if(d){DB.wLog.push([Date.now(),d]);const h=Date.now()-60*864e5;while(DB.wLog.length&&(DB.wLog[0][0]<h||DB.wLog.length>3000))DB.wLog.shift();save()}}}
// voda za deň: dnešok naživo, minulé dni z denného záznamu
const vodaRec=k=>k==isoOf(TD)?{v:DB.water,vg:DB.waterGoal}:DB.den[k]||(DB.demo&&typeof navDemo=="function"?navDemo(k):null); // ukážka: vymyslená história ako v Návykoch
function vodaStat(){const D=[];for(let i=0;i<30;i++){const d=new Date(TD);d.setDate(d.getDate()-i);const k=isoOf(d),r=vodaRec(k),v=r?.v!=null?Math.round(r.v/10)*10:null;D.push({d,k,v,g:r?.vg||DB.waterGoal})}
 const pr=L=>{const x=L.filter(z=>z.v!=null&&(z.v>0||z.k!=isoOf(TD)));return x.length?Math.round(x.reduce((a,z)=>a+z.v,0)/x.length):null};
 const H=Array(24).fill(0);DB.wLog.forEach(([t,ml])=>{if(ml>0)H[new Date(t).getHours()]+=ml});
 return{D,p7:pr(D.slice(1,8)),p30:pr(D.slice(1)),spl:D.slice(1).filter(z=>z.v!=null&&z.v>=z.g).length,zn:D.slice(1).filter(z=>z.v!=null).length,H}}
const vodaT=v=>v>=1000?(v/1000).toFixed(v%1000?2:0).replace(/0$/,"").replace(".",",")+" l":v+" ml";
VIEWS.voda=()=>{vodaSync();const wp=Math.round(DB.water/DB.waterGoal*100),S=vodaStat(),L=S.D.slice(0,14).reverse(),mx=Math.max(DB.waterGoal,...L.map(z=>z.v||0)),
 hm=Math.max(1,...S.H),od=S.H.findIndex(v=>v>0),hv=S.H.indexOf(Math.max(...S.H)),hmin=Math.min(od<0?7:od,7),
 hod=S.H.slice(hmin,24),dn=["Ne","Po","Ut","St","Št","Pi","So"];
 return{t:"Pitný režim",h:`<div class="card" style="text-align:center"><div class="vodb"><b>${vodaT(DB.water)}</b><span class="mu"> / ${vodaT(DB.waterGoal)}</span></div>
  <div class="bar" style="margin:12px 0"><b style="width:${Math.min(100,wp)}%;background:${pc3(wp,PRESAH.voda)}"></b></div><b style="color:${pc3(wp,PRESAH.voda)}">${wp} %</b>
  <div class="row" style="justify-content:center;gap:14px;margin-top:12px"><button class="btn g" style="width:52px;height:52px;border-radius:50%;font-size:24px;padding:0" data-a="wa" data-i="-${DB.glass}" ${DB.water>0?"":"disabled"} aria-label="Ubrať vodu">−</button>
  <button class="btn" style="width:52px;height:52px;border-radius:50%;font-size:24px;padding:0" data-a="wa" data-i="${DB.glass}" aria-label="Pridať vodu">＋</button></div></div>
 <div class="lab">Štatistiky</div><div class="card"><div class="vst"><div><b>${S.p7!=null?vodaT(S.p7):"–"}</b><span>priemer za 7 dní</span></div><div><b>${S.p30!=null?vodaT(S.p30):"–"}</b><span>priemer za 30 dní</span></div><div><b>${S.zn?S.spl+"/"+S.zn:"–"}</b><span>dní so splneným cieľom</span></div></div>
  <div class="mu sm" style="margin:14px 0 6px">Posledných 14 dní</div>
  <div class="occh vodh" aria-hidden="true">${L.map(z=>`<i style="height:${z.v?Math.max(4,Math.round(z.v/mx*100)):4}%;background:${z.v?pc3(Math.round(z.v/z.g*100),PRESAH.voda):""}"></i>`).join("")}</div>
  <div class="occl">${L.map((z,i)=>`<span>${i%2==0||i==13?dn[z.d.getDay()]:""}</span>`).join("")}</div>
  <div class="mu sm" style="margin:16px 0 6px">Kedy piješ najviac</div>
  ${od<0?'<div class="mu sm">Graf sa ukáže, keď si pár dní zapisuješ vodu cez ＋.</div>':`<div class="occh vodh" aria-hidden="true">${hod.map((v,i)=>`<i class="${i+hmin==hv?"best":""}" style="height:${Math.max(4,Math.round(v/hm*100))}%"></i>`).join("")}</div>
  <div class="occl">${hod.map((v,i)=>`<span>${(i+hmin)%3==0?(i+hmin)+":00":""}</span>`).join("")}</div><div class="sm" style="margin-top:8px">Najviac piješ okolo <b>${hv}:00</b></div>`}</div>
 <div class="lab">Nastavenia</div><div class="grp">
  <div class="rw"><span>Vypočítať cieľ podľa mňa<span class="mu sm" style="display:block">hmotnosť, výška, vek a tvoj deň</span></span>${sw("vodaAuto",DB.wAuto)}</div>
  ${DB.wAuto?`<div class="rw"><span>Denný cieľ</span><b>${DB.waterGoal} ml</b></div>`:gi("Denný cieľ","water.goal",DB.waterGoal,"ml")}
  ${gi("Veľkosť pohára (＋)","water.glass",DB.glass,"ml")}
  <div class="rw"><span>Pripomienky piť<span class="mu sm" style="display:block">10:00 – 20:00 každé 2 hodiny, kým nesplníš cieľ</span></span>${sw("n:voda",!!ST.n.voda)}</div></div>`}};
// prepínač výpočtu cieľa (ostatné prepínače idú cez ACT.tg)
{const tg0=ACT.tg;ACT.tg=s=>{if(s=="vodaAuto"){DB.wAuto=!DB.wAuto;vodaSync();save();render();return}tg0(s)}}
// ručná zmena cieľa vypne výpočet
root.addEventListener("change",e=>{if(e.target.dataset?.k=="water.goal"&&DB.wAuto){DB.wAuto=false;save()}},true);
// cieľ sa prepočíta aj na hlavnej obrazovke Stravy (pribudne tréning, suplement…)
{const f0=VIEWS.food;VIEWS.food=(...a)=>{vodaSync();return f0(...a)}}
