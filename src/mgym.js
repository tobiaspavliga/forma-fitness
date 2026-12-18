/* ============================================================
   ÚČTY FITIEK – ukážkové účty cvičenca v bežnej appke: M GYM (?mgym), TATRA GYM (?tatragym), Century Gym (?century)
   • skutočný účet (Supabase): prihlásenie e-mailom a heslom, údaje v databáze ako pri každom účte (src/cloud.js)
   • naplnenie: odhlásená appka s adresou ?mgym / ?tatragym / ?century → vyplní účet fitka (profil, permanentka,
     split Upper / Lower / Rest, 8 týždňov tréningov, váha, jedlá s kofeínom, suplementy, nastavenia) a ukáže Prihlásenie;
     po prihlásení účtom fitka sa všetko uloží do databázy → rovnaké údaje na každom telefóne
   • DB.ufit = id fitka (M GYM aj staršie DB.mgym = 1) → fitko, cenník, obsadenosť, oznamy, služby a Gym sociál
     beží v prehliadači (src/ukazka-api.js – UK, UK_ZAP)
   • každý deň: platná permanentka, vzorové jedlá s kofeínom a voda; vynechané tréningy podľa rutiny sa doplnia
   Načíta sa po cloud.js a pred main.js. Na stránkach ukazka*.html nie je (tam je src/ukazka.js).
   ============================================================ */
// cviky splitu: [názov, kg na začiatku, prídavok kg za každý cyklus Upper/Lower/Rest, opakovania, série] – 0 kg = vlastná váha
const MG_UP=[["Bench Press (Barbell)",80,.7,8,4],["Bent Over Row (Barbell)",70,.6,10,4],["Overhead Press (Dumbbell)",45,.35,8,3],["Pull-Up (Bodyweight)",0,0,10,3],["Lateral Raise (Dumbbell)",10,.1,12,3],["Bicep Curl (Dumbbell)",30,.25,10,3],["Skull Crusher (EZ Bar)",25,.25,10,3]];
const MG_LO=[["Squat (Barbell)",100,.8,6,4],["Romanian Deadlift (Barbell)",90,.7,8,4],["Leg Press (Machine)",180,1.5,10,3],["Lunge (Dumbbell)",20,.15,10,3],["Lying Leg Curl (Machine)",40,.3,12,3],["Standing Calf Raise (Machine)",80,.5,15,3]];
const mgDen=n=>{const d=new Date(TD);d.setDate(d.getDate()+n);return d},mgDm=d=>d.getDate()+"."+(d.getMonth()+1)+".";
const mgId=()=>DB.ufit||(DB.mgym?"mgym":""); // účet ktorého fitka je v telefóne ("" = žiadny)

/* jeden odcvičený tréning podľa rutiny (deň d): série do histórie, rekordy, posledné série, svalová mapa */
function mgymTrening(d,dnes){const k=isoOf(d),w=wOf(d),L=w=="Upper"?MG_UP:w=="Lower"?MG_LO:null;if(!L||DB.done[k])return;
 const c=Math.max(0,Math.floor(Math.round((day0(d)-day0(DB.rut.start+"T12:00:00"))/864e5)/3)),cas=k>=isoOf(mgDen(-13)); // c = koľký cyklus (postup váh)
 let ton=0;
 for(const [x,kg0,krok,op,s] of L){const kr=kg0>=40?2.5:1,kg=kg0?Math.round((kg0+krok*c)/kr)*kr:0;
  const S=Array.from({length:s},(_,j)=>[kg,Math.max(5,op-(j>=2?1:0)-((c+j)%4==3?1:0))]); // posledné série o opakovanie menej
  DB.prev[x]=S;if(kg)(DB.sess[x]??=[]).push([mgDm(d),kg]);if(cas)(DB.wks[k]??={})[x]=s;
  if(dnes)DB.log[x]=S;else ton+=S.reduce((a,q)=>a+q[0]*q[1],0)}
 DB.ton0=(DB.ton0||0)+ton;DB.done[k]=w;
 if(dnes)DB.act.push({n:"Silový tréning "+w+" · 64 min",k:Math.round(5*(DB.wt.at(-1)?.[1]||82)*64/60)})}

/* profilovka účtu: nápis fitka (UK.logo) nakreslený v appke (JPEG – Gym sociál prijme len JPEG alebo https) */
function mgymFoto(){const c=document.createElement("canvas");c.width=c.height=256;const x=c.getContext("2d"),L=UK.logo;
 x.fillStyle="#0b0b0c";x.fillRect(0,0,256,256);x.textAlign="center";
 x.fillStyle=L.f;const p=(v)=>`900 ${v}px Arial,Helvetica,sans-serif`;let v=Math.round(L.fa*2.7);x.font=p(v);v=Math.min(v,Math.floor(v*224/x.measureText(L.a).width));x.font=p(v);x.fillText(L.a,128,150);// nápis sa vždy zmestí (TATRA, CENTURY)
 x.fillStyle="#fff";x.font="700 40px Arial,Helvetica,sans-serif";x.fillText(L.b.split("").join(" "),128,208,224);return c.toDataURL("image/jpeg",.9)}

/* naplnenie účtu fitka (raz – adresa ?mgym / ?tatragym / ?century, odhlásená appka) */
function mgymNaplnit(id){
 const U=UK.ucet,ROC=UK.plany.r;
 // profil, permanentka (ročná) a fitko
 Object.assign(DB.me,{name:U.n,fn:U.n,user:U.u,age:24,h:182,sex:"m",ciel:2,akt:1,plan:ROC,until:isoOf(mgDen(240)),
  code:U.kod,qk:"",streak:0,note:"Upper / Lower / Rest 💪",img:mgymFoto(),gym:false});
 Object.assign(DB.members[0],{0:U.n,1:ROC,2:DB.me.until,3:true,4:DB.me.code});
 Object.assign(DB.fit,{on:true,n:UK.fitko.n,prof:true,kod:UK.fitko.kod});
 // split Upper / Lower / Rest: rutina 3 dni dookola, začala pred 57 dňami → dnes Upper
 for(const k in DB.ex)delete DB.ex[k];for(const k in DB.extra)delete DB.extra[k];
 Object.assign(DB.ex,{Upper:MG_UP.map(c=>c[0]),Lower:MG_LO.map(c=>c[0])});
 Object.assign(DB.rut,{on:true,start:isoOf(mgDen(-57)),days:["Upper","Lower","Voľno"]});DB.rest=150;
 // váha za 8 týždňov (cieľ nabrať) → denné ciele (kalórie, makrá, voda, kofeín) ako po registrácii
 DB.wt.length=0;for(let t=7;t>=0;t--)DB.wt.push([mgDm(mgDen(-7*t)),f1(79.4+(7-t)*.35),0]);ciele();
 // história tréningov: každý deň rutiny od začiatku až po dnešok (jeden vynechaný tréning pred 20 dňami – ako v živote)
 for(const k of ["log","sess","prev","rek","done","skip","plan","wks"])for(const x in DB[k])delete DB[k][x];
 DB.act.length=0;DB.ton0=0;DB.wo=null;DB.od=isoOf(mgDen(-57));DB.demo=false;
 for(let n=-57;n<=0;n++)if(n!=-20)mgymTrening(mgDen(n),n==0);
 // suplementy, nastavenia, odznaky
 DB.supps.length=0;
 for(const [n,d,t] of [["Kreatín","5 g","Ráno"],["Proteín","30 g","Po tréningu"],["Vitamín D","2000 IU","Ráno s jedlom"],["Horčík","250 mg","Večer"],["Omega-3","2 g","S jedlom"]])DB.supps.push({n,d,t,done:false});
 Object.assign(ST,{theme:"Tmavý",lang:"SK",unit:"kg",watch:false,wallet:false});Object.assign(ST.n,{voda:true,"tréningy":true,suplementy:true});
 document.documentElement.dataset.theme="dark";
 Object.assign(DB.cnt,{ai:4,vstupy:38,ranne:11});DB.cards.length=0;
 for(const m in DB.fm)DB.fm[m]=[];DB.water=0;
 DB.ufit=id;if(id=="mgym")DB.mgym=1;else delete DB.mgym;localStorage.removeItem(CLK); // údaje v telefóne zatiaľ nepatria žiadnemu účtu → prvé prihlásenie ich uloží do databázy
 // adresu bez ?mgym / ?tatragym / ?century (obnovenie stránky už nič neprepíše)
 history.replaceState(null,"",location.pathname+location.search.replace(new RegExp(`([?&])${id}\\b(=[^&]*)?&?`),"$1").replace(/[?&]$/,"")+location.hash)}

/* každé otvorenie appky: permanentka platí, fitko je to z účtu, dnešné jedlá, voda a doplnené tréningy */
function mgymDen(){
 if(DB.me.until<isoOf(TD)){DB.me.until=isoOf(mgDen(365));DB.members[0][2]=DB.me.until}
 Object.assign(DB.fit,{on:true,n:UK.fitko.n,prof:true,kod:UK.fitko.kod});
 PRICES.length=0;PRICES.push(...UK.cennik.map(c=>c.slice())); // cenník aj bez čakania na „sieť“
 // vynechané dni od posledného tréningu do včera → tréning podľa rutiny
 const dk=Object.keys(DB.done).sort().at(-1);
 if(dk)for(const d=new Date(dk+"T12:00:00");d.setDate(d.getDate()+1),isoOf(d)<isoOf(TD);)mgymTrening(new Date(d),false);
 // nový (prázdny) deň → vzorové jedlá s kofeínom (espresso ráno, predtréningovka poobede), voda a ranné suplementy
 if(Object.values(DB.fm).flat().every(x=>typeof x=="number")){for(const m in DB.fm)DB.fm[m]=[];
  const z=(m,n,g)=>{const f=POTR.find(p=>p.n==n);if(f)DB.fm[m].push(entry(f,g??f.g))};
  z("Raňajky","Ovsené vločky",80);z("Raňajky","Banán",120);z("Raňajky","Mlieko polotučné 1,5 %",250);z("Raňajky","Káva espresso",30);
  z("Desiata","Grécky jogurt 0 %",170);z("Desiata","Arašidové maslo",20);
  z("Obed","Kuracie prsia pečené",180);z("Obed","Ryža varená",220);z("Obed","Brokolica",150);
  z("Olovrant","GymBeam Thor");z("Olovrant","Tvaroh nízkotučný",250);
  z("Večera","Losos",150);z("Večera","Ryža varená",200);z("Večera","Brokolica",120);
  DB.water=Math.max(DB.water,1500);DB.supps.forEach((s,i)=>{if(i==0||i==2)s.done=true})}}

(function(){if(window.NEXUS_UKAZKA)return;
 const id=UK_ADR,naplnit=!!id&&!mgId();
 if(naplnit&&ST.prihl)return setTimeout(()=>toast(`Účet ${UK_FITKA[id].kratko}: najprv sa odhlás (Nastavenia → Účet) a otvor odkaz znova`),800);
 if(naplnit)mgymNaplnit(id);
 if(!mgId())return;
 if(DB.mgym&&!DB.ufit)DB.ufit="mgym"; // staršie uložené účty M GYM
 mgymDen();
 // ešte neprihlásený → Prihlásenie (údaje sa do databázy uložia po prihlásení účtom fitka)
 if(!ST.prihl&&!window.ONB){window.ONB=true;S.home.length=0;S.home.push({v:"vitaj"});document.documentElement.classList.add("onb")}
})();

/* Prihlásenie: upozornenie, že účet fitka čaká na prihlásenie */
const mgVitaj=VIEWS.vitaj;
// karta ide dovnútra .obw (stred displeja), nad nadpis „Vitaj v NEXUS“
VIEWS.vitaj=(...a)=>{const v=mgVitaj(...a);if(mgId()&&!ST.prihl)v.h=v.h.replace('<div class="obw">',`<div class="obw"><div class="card" style="border:1px solid var(--ac);margin:0 0 18px"><b>🏋️ Účet ${esc(UK.kratko)} je pripravený</b><p class="mu sm" style="margin:6px 0 0;line-height:1.5">Prihlás sa e-mailom a heslom účtu ${esc(UK.kratko)} – tréningy, jedlá, permanentka a nastavenia sa uložia do databázy a uvidíš ich na každom telefóne.</p></div>`);return v};

/* Nastavenia: karta navrchu → Účet fitka (čo je skutočné, čo ukážka, zdroje fotiek) */
VIEWS.mgymInfo=()=>({t:"Účet "+UK.kratko,h:`<div class="card"><b style="font-size:18px">${esc(UK.fitko.n)}</b>
  <div class="mu sm" style="margin-top:4px;line-height:1.5">${esc(UK.fitko.adresa)}<br>${esc(UK.fitko.hod)}</div></div>
 <div class="card warn"><b>Ukážkový účet (neoficiálny)</b><p class="sm" style="margin:6px 0 0;line-height:1.5">Prihlásenie a údaje účtu (tréningy, jedlá, váha, permanentka, nastavenia) sú skutočné – uložené v databáze NEXUS. Fitko, obsadenosť, oznamy, služby a Gym sociál ${esc(UK.kratko)} sú ukážka priamo v tomto telefóne: členovia, príspevky a správy sú vymyslené, nákup permanentky nič nezaplatí. Appka každý deň zapíše vzorové jedlá a doplní vynechané tréningy podľa rutiny Upper / Lower / Rest.</p></div>
 <div class="lab">Cenník ${esc(UK.kratko)}</div><div class="grp">${UK.cennik.map(c=>`<div class="rw"><span>${esc(c[0])}</span><b style="white-space:nowrap">${String(c[1]).replace(".",",")} €</b></div>`).join("")}</div>
 <p class="mu sm">${esc(UK.cennikPozn)}</p>${UK.zdroje()}`});
const mgProf=VIEWS.prof;
VIEWS.prof=(...a)=>{const v=mgProf(...a);if(mgId())v.h=`<button class="card" data-a="go" data-v="mgymInfo" style="display:flex;width:100%;text-align:left;align-items:center;gap:12px;border:1px solid var(--ac)"><span style="font-size:26px">🏋️</span><span style="flex:1"><b>Účet ${esc(UK.kratko)}</b><div class="mu sm">Permanentka v ${esc(UK.fitko.n)} · čo je ukážka</div></span><span class="mu">›</span></button>`+v.h;return v};
