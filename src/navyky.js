/* ===== Denné návyky – graf vo Frekvencii (Progres) =====
   Každý deň sa vyhodnotí, koľko zo zapnutých návykov si splnil → skóre 0–100 %.
   Návyky si každý zapne/vypne a nastaví cieľ (spánok) na obrazovke `navyky`.
   Dnešok sa počíta naživo, minulé dni z denného záznamu DB.den[dátum] (ukladá sa pri každom save,
   lebo nový deň vynuluje jedlo, vodu aj aktivitu – native.js). */
DB.den=DB.den||{};DB.spanok=DB.spanok||{};
DB.nv=Object.assign({sp:8,on:{spanok:1,plan:1,kcal:1,bielk:1,voda:1,kardio:0,supl:0}},DB.nv||{});
// nové návyky (12. 12. 2026) – doplnia sa aj starším používateľom
for(const[k,v]of Object.entries({makra:1,vlak:1,cukor:1,sol:0,kofein:1,jedla:1,vaha:0}))DB.nv.on[k]??=v;
// návyky: [kľúč, názov, popis splnenia]
const NAV_K=[["spanok","Regenerácia spánkom",()=>`aspoň ${f1(DB.nv.sp)} h spánku`],
 ["plan","Dodržaný tréningový plán","odcvičený tréningový deň alebo oddych v deň voľna"],
 ["kcal","Energetická bilancia","kalórie v rozmedzí ±10 % od cieľa"],
 ["bielk","Príjem bielkovín","aspoň 90 % denného cieľa bielkovín"],
 ["voda","Pitný režim",()=>`aspoň ${DB.waterGoal||2500} ml vody`],
 ["kardio","Kardio aktivita","aspoň jedna kardio aktivita za deň"],
 ["supl","Suplementácia","všetky suplementy na deň užité"],
 ["makra","Vyvážené makrá","sacharidy aj tuky v rozmedzí ±15 % od cieľa"],
 ["vlak","Vláknina",()=>`aspoň 90 % cieľa vlákniny (${DB.g2.fi||30} g)`],
 ["cukor","Cukry s mierou",()=>`najviac ${DB.g2.su||50} g cukrov`],
 ["sol","Soľ s mierou",()=>`najviac ${DB.g2.sa||6} g soli`],
 ["kofein","Kofeín v limite",()=>`najviac ${DB.g2.caf||400} mg kofeínu`],
 ["jedla","Pravidelné jedlo","zapísané raňajky, obed aj večera"],
 ["vaha","Kontrola váhy","zapísaná váha v ten deň"]];
const navTxt=x=>typeof x=="function"?x():x;
// záznam dňa – čísla, z ktorých sa návyky vyhodnotia
function navSnap(){const s=Object.values(DB.fm).flat(),f=k=>Math.round(s.reduce((a,x)=>a+(fe(x)[k]||0),0));
 return{k:f("k"),kg:DB.goal.kcal+burn(),p:f("p"),pg:DB.goal.p,v:DB.water||0,vg:DB.waterGoal||2500,
  kar:DB.act.filter(a=>!/^Silový tréning/.test(a.n)).length,su:DB.supps.length,sd:DB.supps.filter(x=>x.done).length,
  c:f("c"),cg:DB.goal.c,t:f("f"),tg:DB.goal.f,fi:f("fi"),fig:DB.g2.fi||30,cu:f("su"),cug:DB.g2.su||50,so:f1(s.reduce((a,x)=>a+(fe(x).sa||0),0)),sog:DB.g2.sa||6,
  ca:f("caf"),cag:DB.g2.caf||400,j:["Raňajky","Obed","Večera"].filter(m=>DB.fm[m]?.length).length}}
// ukážkové údaje: minulé dni bez záznamu dostanú ustálené pseudonáhodné hodnoty (len na zobrazenie, neukladajú sa)
function navDemo(k){let h=0;for(const c of k)h=(h*31+c.charCodeAt(0))%9973;const r=n=>(h=(h*7919+n)%9973)/9973;
 return{k:2600*(.8+r(1)*.35),kg:2600,p:170*(.75+r(2)*.35),pg:170,v:3000*(.6+r(3)*.5),vg:3000,kar:r(4)>.6?1:0,su:2,sd:r(5)>.3?2:1,sp:6+Math.round(r(6)*6)/2,
 c:300*(.8+r(7)*.4),cg:300,t:80*(.8+r(8)*.4),tg:80,fi:30*(.6+r(9)*.6),fig:30,cu:50*(.6+r(10)*.7),cug:50,so:6*(.6+r(11)*.7),sog:6,ca:r(12)*450,cag:400,j:r(13)>.25?3:2}}
// vyhodnotenie dňa → {k: kľúč návyku → true/false/null (null = ešte sa nedá posúdiť)}
function navDen(d){const k=isoOf(d),dn=k==isoOf(TD),z=dn?navSnap():DB.den[k]||(DB.demo&&d<TD?navDemo(k):null);
 const st=dstate(d),sp=DB.spanok[k]??z?.sp;if(!z&&!DB.done[k]&&sp==null)return null;const o={};
 o.spanok=sp==null?(dn?null:false):sp>=DB.nv.sp;
 o.plan=st=="d"||st=="r"?true:st=="s"?false:null;
 o.kcal=z?(z.k>0&&Math.abs(z.k-z.kg)<=z.kg*.1):false;o.bielk=z?z.p>=z.pg*.9:false;o.voda=z?z.v>=z.vg:false;
 o.kardio=z?z.kar>0:false;o.supl=z?(z.su>0&&z.sd>=z.su):false;
 // nové návyky: staršie denné záznamy tieto čísla nemajú → null (nezapočíta sa)
 const m=(a,b)=>z&&z[a]!=null&&z[b]?Math.abs(z[a]-z[b])<=z[b]*.15:null;
 o.makra=m("c","cg")==null?null:m("c","cg")&&m("t","tg");
 o.vlak=z?.fi==null?null:z.fi>=z.fig*.9;o.cukor=z?.cu==null?null:z.k>0&&z.cu<=z.cug;o.sol=z?.so==null?null:z.k>0&&z.so<=z.sog;
 o.kofein=z?.ca==null?null:z.ca<=z.cag;o.jedla=z?.j==null?null:z.j>=3;
 o.vaha=DB.wt.some(w=>w[0]==d.getDate()+"."+(d.getMonth()+1)+".")||(DB.demo&&!dn&&d<TD?(k.charCodeAt(9)%3>0):false);
 if(dn){for(const x of ["kcal","bielk","voda","kardio","supl","makra","vlak","jedla","vaha"])if(!o[x])o[x]=null} // dnešok: nesplnené zatiaľ nepočítame ako zlyhanie
 return o}
// skóre dňa v % zo zapnutých návykov (null = žiadne údaje)
function navSkore(d){const o=navDen(d);if(!o)return null;const K=NAV_K.map(n=>n[0]).filter(x=>DB.nv.on[x]);
 const p=K.filter(x=>o[x]!==null);if(isoOf(d)==isoOf(TD)){if(!K.length)return null;return Math.round(K.filter(x=>o[x]).length/K.length*100)}
 return p.length?Math.round(p.filter(x=>o[x]).length/p.length*100):null}
// graf posledných n dní: čiara skóre dňa (0–100 %), body vo farbe podľa skóre, dnešok zvýraznený; deň bez údajov = medzera v čiare
const navCol=v=>v>=80?"#30d158":v>=50?"#ff9f0a":"#ff453a";
function navGraf(n=14){const D=[...Array(n)].map((_,i)=>{const d=new Date(TD);d.setDate(TD.getDate()-n+1+i);return d}),V=D.map(navSkore),W=360,H=150;
 const px=i=>14+i*(W-28)/(n-1),py=v=>H-12-v/100*(H-32);let seg=[],cur=[];
 V.forEach((v,i)=>{if(v==null){if(cur.length)seg.push(cur);cur=[]}else cur.push(px(i)+","+py(v))});if(cur.length)seg.push(cur);
 return `<svg viewBox="0 0 ${W} ${H+20}" width="100%" role="img" aria-label="Skóre návykov za ${n} dní">${[50,80].map(y=>`<line x1="8" x2="${W-8}" y1="${py(y)}" y2="${py(y)}" stroke="var(--mu)" stroke-opacity=".18" stroke-dasharray="3 4"/>`).join("")}
 ${seg.map(p=>`<polyline fill="none" stroke="var(--ac)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" points="${p.join(" ")}"/>`).join("")}
 ${V.map((v,i)=>{const dn=i==n-1;return (v==null?"":`<circle cx="${px(i)}" cy="${py(v)}" r="${dn?5:n>20?2.6:3.4}" fill="${navCol(v)}"${dn?` stroke="var(--card)" stroke-width="2"`:""}><title>${D[i].getDate()}. ${D[i].getMonth()+1}.: ${v} %</title></circle>`)
  +(n<=20||dn||(n-1-i)%5==0?`<text x="${px(i)}" y="${H+12}" text-anchor="middle" font-size="10" fill="${dn?"var(--ac)":"var(--mu)"}" font-weight="${dn?700:400}">${D[i].getDate()}</text>`:"")}).join("")}</svg>`}
// priemer skóre za posledných n dní (bez dneška)
const navPriemer=n=>{const V=[...Array(n)].map((_,i)=>{const d=new Date(TD);d.setDate(TD.getDate()-n+i);return navSkore(d)}).filter(v=>v!=null);return V.length?Math.round(V.reduce((a,b)=>a+b)/V.length):null};
// zápis spánku: jeden riadok s mesiacom, ťuk → panel s výberom hodín (čipy návykov sa neukazujú – započítajú sa len do grafu)
function navDnes(){if(!DB.nv.on.spanok)return "";const sp=DB.spanok[isoOf(TD)];
 return `<button class="nvsp" data-a="sheet" data-v="nvSpanok" data-i=""><span class="nvm">${ico('<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>')}</span><span class="stx"><b>Spánok</b><span class="mu sm">${sp==null?"Koľko si dnes spal?":sp>=DB.nv.sp?"Cieľ splnený":"Cieľ "+spF(DB.nv.sp)+" h"}</span></span><b class="nvh">${sp==null?"Zapísať":spF(sp)+" h"}</b></button>`}
// panel spánku ako oddych v tréningu: − / čas na písanie (7:30, 7,5 alebo 7) / ＋, krok 15 min
const spF=h=>{const m=Math.round(h*60);return Math.floor(m/60)+":"+String(m%60).padStart(2,"0")};   // 7.5 → „7:30“
const spParse=v=>{v=String(v).trim().replace(",",".");const t=v.split(/[:h ]+/).filter(Boolean);
 const h=t.length>1?(parseInt(t[0])||0)+(parseInt(t[1])||0)/60:parseFloat(v)||0;return Math.max(0,Math.min(16,Math.round(h*4)/4))};
SHEETS.nvSpanok=()=>{const sp=DB.spanok[isoOf(TD)]??DB.nv.sp;
 return hdl("")+`<div class="shc rtc"><b>Koľko si dnes v noci spal?</b><div class="rtv"><button class="ib" data-a="nvSp" data-i="-1" aria-label="O 15 minút menej">−</button>
 <input id="nvSpIn" inputmode="decimal" value="${spF(sp)}" aria-label="Dĺžka spánku"><button class="ib" data-a="nvSp" data-i="1" aria-label="O 15 minút viac">＋</button></div>
 <span class="mu sm" style="text-align:center">hodiny : minúty · tvoj cieľ je ${spF(DB.nv.sp)} h (zmeníš v Upraviť návyky)</span>
 <button class="btn big" data-a="nvSpOk" data-i="">Hotovo</button></div>`};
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
 // spánok: − / ＋ po 15 min (prvé ťuknutie začne od cieľa), panel ostane otvorený; Hotovo zapíše a zavrie
 nvSp:s=>{const k=isoOf(TD),q=$("#nvSpIn"),v=q?spParse(q.value):DB.spanok[k]??DB.nv.sp;DB.spanok[k]=Math.max(0,Math.min(16,v+s*.25));save();render()},
 nvSpOk:()=>{const q=$("#nvSpIn");if(q)DB.spanok[isoOf(TD)]=spParse(q.value);SH=null;save();render()}});
// napísaný čas spánku (po opustení políčka alebo Enter)
root.addEventListener("change",e=>{if(e.target.id=="nvSpIn"){DB.spanok[isoOf(TD)]=spParse(e.target.value);e.target.value=spF(DB.spanok[isoOf(TD)]);save()}});   // bez prekreslenia – ťuk na Hotovo by inak minul
// pri každom uložení sa zapíše aj záznam dneška (staré nad 120 dní sa zmažú)
{const sv=save;save=function(){try{if(!window.ONB){DB.den[isoOf(TD)]=navSnap();const h=isoOf(new Date(TD-120*864e5));for(const k in DB.den)if(k<h)delete DB.den[k]}}catch(e){}return sv.apply(this,arguments)}}
