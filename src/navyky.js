/* ===== Denné návyky – graf vo Frekvencii (Progres) =====
   Každý deň sa vyhodnotí, koľko zo zapnutých návykov si splnil → skóre 0–100 %.
   Návyky si každý zapne/vypne a nastaví cieľ (spánok) na obrazovke `navyky`.
   Dnešok sa počíta naživo, minulé dni z denného záznamu DB.den[dátum] (ukladá sa pri každom save,
   lebo nový deň vynuluje jedlo, vodu aj aktivitu – native.js). */
DB.den=DB.den||{};DB.spanok=DB.spanok||{};
DB.nv=Object.assign({sp:8,on:{spanok:1,plan:1,kcal:1,bielk:1,voda:1,kardio:0,supl:0}},DB.nv||{});
// návyky: [kľúč, názov, popis splnenia]
const NAV_K=[["spanok","Regenerácia spánkom",()=>`aspoň ${f1(DB.nv.sp)} h spánku`],
 ["plan","Dodržaný tréningový plán","odcvičený tréningový deň alebo oddych v deň voľna"],
 ["kcal","Energetická bilancia","kalórie v rozmedzí ±10 % od cieľa"],
 ["bielk","Príjem bielkovín","aspoň 90 % denného cieľa bielkovín"],
 ["voda","Pitný režim",()=>`aspoň ${DB.waterGoal||2500} ml vody`],
 ["kardio","Kardio aktivita","aspoň jedna kardio aktivita za deň"],
 ["supl","Suplementácia","všetky suplementy na deň užité"]];
const navTxt=x=>typeof x=="function"?x():x;
// záznam dňa – čísla, z ktorých sa návyky vyhodnotia
function navSnap(){const s=Object.values(DB.fm).flat(),f=k=>Math.round(s.reduce((a,x)=>a+(fe(x)[k]||0),0));
 return{k:f("k"),kg:DB.goal.kcal+burn(),p:f("p"),pg:DB.goal.p,v:DB.water||0,vg:DB.waterGoal||2500,
  kar:DB.act.filter(a=>!/^Silový tréning/.test(a.n)).length,su:DB.supps.length,sd:DB.supps.filter(x=>x.done).length}}
// ukážkové údaje: minulé dni bez záznamu dostanú ustálené pseudonáhodné hodnoty (len na zobrazenie, neukladajú sa)
function navDemo(k){let h=0;for(const c of k)h=(h*31+c.charCodeAt(0))%9973;const r=n=>(h=(h*7919+n)%9973)/9973;
 return{k:2600*(.8+r(1)*.35),kg:2600,p:170*(.75+r(2)*.35),pg:170,v:3000*(.6+r(3)*.5),vg:3000,kar:r(4)>.6?1:0,su:2,sd:r(5)>.3?2:1,sp:6+Math.round(r(6)*6)/2}}
// vyhodnotenie dňa → {k: kľúč návyku → true/false/null (null = ešte sa nedá posúdiť)}
function navDen(d){const k=isoOf(d),dn=k==isoOf(TD),z=dn?navSnap():DB.den[k]||(DB.demo&&d<TD?navDemo(k):null);
 const st=dstate(d),sp=DB.spanok[k]??z?.sp;if(!z&&!DB.done[k]&&sp==null)return null;const o={};
 o.spanok=sp==null?(dn?null:false):sp>=DB.nv.sp;
 o.plan=st=="d"||st=="r"?true:st=="s"?false:null;
 o.kcal=z?(z.k>0&&Math.abs(z.k-z.kg)<=z.kg*.1):false;o.bielk=z?z.p>=z.pg*.9:false;o.voda=z?z.v>=z.vg:false;
 o.kardio=z?z.kar>0:false;o.supl=z?(z.su>0&&z.sd>=z.su):false;
 if(dn){for(const x of ["kcal","bielk","voda","kardio","supl"])if(!o[x])o[x]=null} // dnešok: nesplnené zatiaľ nepočítame ako zlyhanie
 return o}
// skóre dňa v % zo zapnutých návykov (null = žiadne údaje)
function navSkore(d){const o=navDen(d);if(!o)return null;const K=NAV_K.map(n=>n[0]).filter(x=>DB.nv.on[x]);
 const p=K.filter(x=>o[x]!==null);if(isoOf(d)==isoOf(TD)){if(!K.length)return null;return Math.round(K.filter(x=>o[x]).length/K.length*100)}
 return p.length?Math.round(p.filter(x=>o[x]).length/p.length*100):null}
// graf posledných n dní: stĺpec = skóre dňa, farba podľa výšky; dnešok je zvýraznený (pri 30 dňoch popis každý 5. deň)
const navCol=v=>v>=80?"#30d158":v>=50?"#ff9f0a":"#ff453a";
function navGraf(n=14){const D=[...Array(n)].map((_,i)=>{const d=new Date(TD);d.setDate(TD.getDate()-n+1+i);return d}),V=D.map(navSkore),w=400/n,g=n>20?2:3;
 return `<svg viewBox="0 0 400 150" width="100%" role="img" aria-label="Skóre návykov za ${n} dní">${[25,50,75,100].map(y=>`<line x1="0" x2="400" y1="${120-y*1.1}" y2="${120-y*1.1}" stroke="var(--mu)" stroke-opacity=".15"/>`).join("")}
 ${V.map((v,i)=>{const x=i*w+g,dn=i==n-1,bw=w-2*g;return (v==null?`<rect x="${x}" y="116" width="${bw}" height="4" rx="2" fill="var(--mu)" opacity=".3"/>`
  :`<rect x="${x}" y="${120-Math.max(v,3)*1.1}" width="${bw}" height="${Math.max(v,3)*1.1}" rx="${n>20?2:4}" fill="${navCol(v)}" opacity="${dn?1:.75}"><title>${D[i].getDate()}. ${D[i].getMonth()+1}.: ${v} %</title></rect>`)
  +(n<=20||dn||(n-1-i)%5==0?`<text x="${x+bw/2}" y="140" text-anchor="middle" font-size="10" fill="${dn?"var(--ac)":"var(--mu)"}" font-weight="${dn?700:400}">${D[i].getDate()}</text>`:"")}).join("")}</svg>`}
// priemer skóre za posledných n dní (bez dneška)
const navPriemer=n=>{const V=[...Array(n)].map((_,i)=>{const d=new Date(TD);d.setDate(TD.getDate()-n+i);return navSkore(d)}).filter(v=>v!=null);return V.length?Math.round(V.reduce((a,b)=>a+b)/V.length):null};
// čipy dnešných návykov + zápis spánku
function navDnes(){const o=navDen(TD)||{},sp=DB.spanok[isoOf(TD)],K=NAV_K.filter(n=>DB.nv.on[n[0]]);
 return `<div class="nvch">${K.map(n=>`<span class="nvc ${o[n[0]]?"ok":o[n[0]]===false?"no":""}">${o[n[0]]?"✓":o[n[0]]===false?"✕":"○"} ${n[1]}</span>`).join("")}</div>
 ${DB.nv.on.spanok?`<div class="row sm" style="margin-top:10px"><span>Spánok dnes v noci</span><span class="stp"><button data-a="nvSp" data-i="-1" aria-label="Menej">−</button><b>${sp==null?"–":f1(sp)+" h"}</b><button data-a="nvSp" data-i="1" aria-label="Viac">＋</button></span></div>`:""}`}
// karta navrchu Progresu (graf = ťuk na detail, oko vpravo hore)
function navKarta(){const pr=navPriemer(7);
 return `<div class="card">${grH("Denné návyky",pr!=null?`priemer 7 dní ${pr} %`:"","navDet")}<div class="gk" data-a="go" data-v="navDet" data-i="">${navGraf()}</div>${navDnes()}</div>`}
// detail: 30 dní, úspešnosť jednotlivých návykov, dnešok
VIEWS.navDet=()=>{const D=[...Array(30)].map((_,i)=>{const d=new Date(TD);d.setDate(TD.getDate()-30+i);return navDen(d)}).filter(Boolean),dn=navSkore(TD),p30=navPriemer(30);
 const rate=k=>{const v=D.map(o=>o[k]).filter(x=>x!==null&&x!==undefined);return v.length?Math.round(v.filter(Boolean).length/v.length*100):null};
 return{t:"Denné návyky",h:`<div class="card"><div class="row"><div><div class="mu sm">Dnes</div><h2 style="margin:0;color:${navCol(dn??0)}">${dn??0} %</h2></div><div style="text-align:right"><div class="mu sm">Priemer 30 dní</div><b>${p30??"–"}${p30!=null?" %":""}</b></div></div>${navGraf(30)}${navDnes()}</div>
 <div class="lab">Úspešnosť za 30 dní</div><div class="grp">${NAV_K.filter(n=>DB.nv.on[n[0]]).map(n=>{const r=rate(n[0]);return `<div class="rw"><span class="stx"><b>${n[1]}</b><span class="mu sm">${navTxt(n[2])}</span></span><b style="color:${r==null?"var(--mu)":navCol(r)}">${r==null?"–":r+" %"}</b></div>`}).join("")}</div>
 <button class="btn g big" style="margin-top:14px" data-a="go" data-v="navyky" data-i="">Upraviť návyky</button>
 <p class="mu sm snote">Skóre dňa = podiel splnených zapnutých návykov. Dnešok sa počíta priebežne – čo ešte nie je splnené, sa započíta až večer.</p>`}};
VIEWS.navyky=()=>({t:"Denné návyky",h:`<p class="mu sm" style="margin:0 4px 12px">Vyber, čo sa započíta do grafu Denné návyky v Progrese. Skóre dňa = podiel splnených návykov.</p>
 <div class="grp">${NAV_K.map(n=>`<div class="rw srw"><span class="stx"><b>${n[1]}</b><span class="mu sm">${navTxt(n[2])}</span></span><button class="sw ${DB.nv.on[n[0]]?"on":""}" role="switch" aria-checked="${!!DB.nv.on[n[0]]}" data-a="nvT" data-i="${n[0]}"></button></div>`).join("")}</div>
 <div class="lab">Cieľ spánku</div><div class="grp"><div class="rw"><span>Koľko hodín chcem spať</span><span class="stp"><button data-a="nvCiel" data-i="-1" aria-label="Menej">−</button><b>${f1(DB.nv.sp)} h</b><button data-a="nvCiel" data-i="1" aria-label="Viac">＋</button></span></div></div>
 <p class="mu sm snote">Odporúčanie pre dospelých je 7–9 h (AASM/SRS 2015), pre mladistvých 8–10 h. Ciele kalórií, bielkovín a vody nastavíš v Nastavenia → Ciele a parametre.</p>`});
Object.assign(ACT,{
 nvT:s=>{DB.nv.on[s]=DB.nv.on[s]?0:1;save();render()},
 nvCiel:s=>{DB.nv.sp=Math.max(5,Math.min(11,DB.nv.sp+s*.5));save();render()},
 // spánok: prvé ťuknutie nastaví cieľ, potom po pol hodine
 nvSp:s=>{const k=isoOf(TD),v=DB.spanok[k];DB.spanok[k]=v==null?DB.nv.sp:Math.max(0,Math.min(14,v+s*.5));save();render()}});
// pri každom uložení sa zapíše aj záznam dneška (staré nad 120 dní sa zmažú)
{const sv=save;save=function(){try{if(!window.ONB){DB.den[isoOf(TD)]=navSnap();const h=isoOf(new Date(TD-120*864e5));for(const k in DB.den)if(k<h)delete DB.den[k]}}catch(e){}return sv.apply(this,arguments)}}
