/* ============================================================
   STRAVA – výber jedla z databázy (src/potraviny.js), zápis v gramoch
   a AI rozpoznanie jedla z fotky (server: /api/jedlo-foto → Claude).
   Zjedené jedlo = záznam v DB.fm[jedlo] s hodnotami pre zjedené množstvo:
   {n: názov, g: gramy (0 = porcie), x: počet porcií, k: kcal, p/s/f: bielkoviny/sacharidy/tuky,
    fi/su/sa: vláknina/cukry/soľ, w: obrázok (Wikipédia), e: emoji}
   Načítava sa po mobile.js a social.js (dopĺňa VIEWS a ACT).
   ============================================================ */
const API=window.NEXUS_API||"";   // adresa servera; v natívnej appke treba zverejnený server (napr. Supabase)
const NK=["k","p","s","f","fi","su","sa","caf"]; // kcal, živiny a kofeín (mg)
const nrm=s=>s.normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase(); // hľadanie bez diakritiky
// záznam do jedla: hodnoty na 100 g × gramy, alebo hodnoty porcie × počet porcií
function entry(f,g,x){const e={n:f.n,g:x?0:f1(g),w:f.w||"",e:f.e||"🍽️"};if(f.img)e.img=f.img;if(f.ml!=null)e.ml=f.ml;else if(f.off)e.ml=jeTek(f);if(x){e.x=x;e.u=f.u}
 NK.forEach(k=>e[k]=f1((f[k]||0)*(x?x:g/100)));e.k=Math.round(e.k);
 // ďalšie živiny len ak ich jedlo má samo (vlastné jedlo) – inak sa minerály berú z MIKRO podľa názvu
 NKX().forEach(k=>{if(f[k]>0)e[k]=Math.round(f[k]*(x?x:g/100)*100)/100});return e}
const NKX=()=>[...new Set(["nas","chol",...(typeof MIKRO_K!="undefined"?MIKRO_K:[])])];
// obrázok jedla: fotka produktu (Open Food Facts) alebo z Wikipédie, inak emoji kategórie
// obrázok: vlastná fotka/produkt (img) > vybraná fotka podľa názvu (POBR[n]) > podľa článku Wikipédie (POBR[w]) > SVG ilustrácia > emoji
const pimg=f=>f.img||POBR[f.n]||POBR[f.w];
const fimg=(f,cls="fth")=>pimg(f)?`<img class="${cls}" src="${pimg(f)}" alt="" loading="lazy">`:f.svg?`<span class="${cls} fsvg">${f.svg}</span>`:`<span class="${cls} femo">${f.e||"🍽️"}</span>`;
// potravina podľa id: "p12" = databáza POTR, "f3" = Moje jedlá / Recepty (DB.fdb, hodnoty na porciu),
// "o<kód>" = značkový produkt z Open Food Facts (src/produkty.js)
const ownE=f=>f.c=="Recepty"?"📖":"⭐"; // ikona vlastných jedál a receptov
// "k<kód>" = produkt komunity (src/kody.js)
const getF=id=>id[0]=="k"?komF(id.slice(1)):id[0]=="o"?OFF.p[id.slice(1)]:id[0]=="p"?POTR[+id.slice(1)]:{...DB.fdb[+id.slice(1)],por:true,e:ownE(DB.fdb[+id.slice(1)])};
let FK="";                                          // vybraná kategória vo výbere jedla
/* ＋ v karte Kalórie: rovno výber jedla, zapíše sa do jedla dňa podľa času (8:00 → Raňajky…) */
ACT.jedloDo=m=>{SH=null;S[tab].push({v:"add",p:m,bt:curT});render("push")};
/* ⋯ pri zjedenom jedle: kopírovať alebo presunúť do iného jedla dňa – dnes alebo na ďalších 6 dní
   (budúce dni čakajú v DB.fmPlan[dátum][jedlo], v ten deň ich native.js pridá do DB.fm) */
const JA={m:"",j:0,d:0,m2:""};
const jaDen=i=>{const d=new Date(TD);d.setDate(TD.getDate()+i);return d};
const jaNazov=i=>i==0?"Dnes":i==1?"Zajtra":["Ne","Po","Ut","St","Št","Pi","So"][jaDen(i).getDay()]+" "+jaDen(i).getDate()+"."+(jaDen(i).getMonth()+1)+".";
const fmPlanTxt=()=>{const n=Object.values(DB.fmPlan||{}).flatMap(o=>Object.values(o).flat()).length;
 return n?`<p class="mu sm" style="margin:0 4px 8px">Naplánované na ďalšie dni: ${n} ${n==1?"jedlo":n<5?"jedlá":"jedál"}</p>`:""};
ACT.jaOpen=(j,t)=>{Object.assign(JA,{m:t.dataset.v,j:+j,d:0,m2:t.dataset.v});SH={v:"jedloAkcia",p:"",fresh:true};render()};
ACT.jaD=i=>{JA.d=+i;render()};ACT.jaM=m=>{JA.m2=m;render()};
SHEETS.jedloAkcia=()=>{const x=DB.fm[JA.m]?.[JA.j];if(x==null)return hdl("Jedlo");const f=fe(x);
 return hdl(esc(f.n))+`<div class="shc"><div class="mu sm" style="text-align:center;margin:-4px 0 10px">${JA.m} · ${Math.round(f.k)} kcal</div>
 <div class="lab">Deň</div><div class="jdg jd7">${[0,1,2,3,4,5,6].map(i=>`<button class="btn ${JA.d==i?"":"g"}" data-a="jaD" data-i="${i}">${jaNazov(i)}</button>`).join("")}</div>
 <div class="lab">Jedlo</div><div class="jdg">${MEALS.map(m=>`<button class="btn ${JA.m2==m?"":"g"}" data-a="jaM" data-i="${m}">${m}</button>`).join("")}</div>
 <div class="jdg" style="margin-top:14px"><button class="btn g big" data-a="jaGo" data-i="k">Kopírovať</button><button class="btn big" data-a="jaGo" data-i="p">Presunúť</button></div></div>`};
ACT.jaGo=co=>{const L=DB.fm[JA.m],x=L?.[JA.j];if(x==null){SH=null;render();return}
 if(co=="p"&&JA.d==0&&JA.m2==JA.m){toast("Jedlo už je tu");return}
 const kopia=typeof x=="object"?JSON.parse(JSON.stringify(x)):x;
 if(JA.d==0)(DB.fm[JA.m2]??=[]).push(kopia);else{const k=isoOf(jaDen(JA.d));((DB.fmPlan??={})[k]??={})[JA.m2]??=[];DB.fmPlan[k][JA.m2].push(kopia)}
 if(co=="p")L.splice(JA.j,1);
 SH=null;save();render();toast(`${co=="p"?"Presunuté":"Skopírované"}: ${jaNazov(JA.d)} · ${JA.m2}`)};
/* ---------- ťuknutie na zjedené jedlo: všetky živiny a zmena množstva (VIEWS.zjed, p = "Raňajky|2") ---------- */
const zjedX=p=>{const [m,j]=String(p).split("|");return{m,j:+j,x:DB.fm[m]?.[+j]}};
// zápis → potravina s hodnotami na 100 g (alebo na porciu), aby sa dalo použiť to isté okno množstva ako pri pridávaní
function zjedF(p){const {x:x0}=zjedX(p);if(x0==null)return{n:"",k:0};const x=fe(x0),f={n:x.n,w:x.w,e:x.e,img:x.img,ml:x.ml,c:""};
 if(x.g>0){NK.forEach(k=>f[k]=(x[k]||0)/x.g*100);if(x.q&&x.qu){f.g=x.g/x.q;f.u=x.qu}}
 else{const n=x.x||1;NK.forEach(k=>f[k]=(x[k]||0)/n);Object.assign(f,{por:true,gp:x.gp||100,u:x.u||"porcia"})}
 return f}
VIEWS.zjed=p=>{const {m,x:x0}=zjedX(p);if(x0==null){setTimeout(()=>popN(1));return{t:"Jedlo",h:""}}
 const x=fe(x0),f=zjedF(p),e=S[tab].at(-1);
 if(!e.mn){const L=jednotky(f);let i=x.g>0?L.findIndex(u=>u[2]&&u[2]==x.qu):L.findIndex(u=>u[2]); // pôvodná jednotka a množstvo
  e.mn=i>0?{j:i,n:x.g>0?x.q:x.x||1}:{j:0,n:x.g>0?vJ(f,x.g):1}}
 const T=[["Bielkoviny",f1(x.p)+" g"],["Sacharidy",f1(x.s)+" g"],["z toho cukry",f1(x.su||0)+" g"],["Tuky",f1(x.f)+" g"],["Vláknina",f1(x.fi||0)+" g"],["Soľ",f1(x.sa||0)+" g"],...(x.caf?[["Kofeín",Math.round(x.caf)+" mg"]]:[])];
 return{t:x.n,h:`<div class="fhero">${fimg(x,"fbig")}</div><h2 style="margin:12px 0 2px">${esc(x.n)}</h2><div class="mu sm">${esc(m)} · ${mnZapis(x)} · <b class="mkc2">${Math.round(x.k)} kcal</b></div>
  <div class="lab">Zapísané živiny</div><div class="grp">${T.map(([l,v],i)=>`<div class="rw ${i==2?"sub":""}"><span>${l}</span><b>${v}</b></div>`).join("")}</div>
  <div class="lab">Zmeniť množstvo</div><div class="card">${mnHTML(f)}</div>
  <button class="btn big" style="width:100%" data-a="zjedUloz" data-i="${esc(p)}">Uložiť zmenu</button>
  <div class="jdg" style="margin-top:10px"><button class="btn g" data-a="zjedKop" data-i="${esc(p)}">Kopírovať / presunúť</button><button class="btn g dng" data-a="zjedZmaz" data-i="${esc(p)}">Odstrániť</button></div>`}};
Object.assign(ACT,{
 zjedUloz:p=>{const {m,j,x}=zjedX(p);if(x==null)return popN(1);const f=zjedF(p),g=mnG(f),M=MNS(f),u=jednotky(f)[M.j];if(!(g>0))return toast("Zadaj množstvo");
  const e=entry(na100(f),g);if(u?.[2]){e.q=M.n;e.qu=u[2]}if(typeof x=="object"&&x.ai)e.ai=x.ai;DB.fm[m][j]=e;save();popN(1);toast("Uložené: "+mnT(f,g))},
 zjedKop:p=>{const {m,j}=zjedX(p);S[tab].pop();Object.assign(JA,{m,j,d:0,m2:m});SH={v:"jedloAkcia",p:"",fresh:true};render()},
 zjedZmaz:p=>{const {m,j,x}=zjedX(p);if(x==null)return popN(1);DB.fm[m].splice(j,1);save();popN(1);toast("Odstránené")}});
const mealNow=()=>{const h=new Date().getHours()+new Date().getMinutes()/60;
 return h<9.5?"Raňajky":h<11.5?"Desiata":h<14.5?"Obed":h<17?"Olovrant":h<20.5?"Večera":"Druhá večera"};

/* ---------- kofeín dnes ----------
   Súčet kofeínu zo všetkého, čo je dnes zapísané (káva, energeťák, predtréningovka…, aj z AI fotky).
   Denný limit DB.g2.caf: dospelí 400 mg, mladiství ~3 mg na kg hmotnosti (odporúčanie EFSA) – mení sa v Nastaveniach. */
DB.g2.caf??=DB.me.age<18?Math.round(3*(DB.wt.at(-1)?.[1]||70)/10)*10:400;
function kofHTML(){const c=Math.round(sum("caf")),L=DB.g2.caf||400,p=Math.round(c/L*100),col=!c?"var(--mu)":p>100?"#ef4444":p>=80?"#f59e0b":"#22c55e", // limit: pod 80 % zelená, blízko oranžová, nad limitom červená
 zdroje=Object.values(DB.fm).flat().map(fe).filter(x=>x.caf>0).map(x=>`${esc(x.n)} ${Math.round(x.caf)} mg`);
 return `<div class="card"><div class="row"><b>☕ Kofeín dnes</b><span class="mu sm">${c} / ${L} mg · <b style="color:${col}">${p} %</b></span></div>
 <div class="row" style="margin-top:12px;gap:14px"><div class="bar" style="flex:1"><b style="width:${Math.min(100,p)}%;background:${col}"></b></div><button class="btn" style="width:44px;height:44px;border-radius:50%;font-size:22px;padding:0" data-a="kofAdd" aria-label="Pridať kávu, energeťák alebo predtréningovku">＋</button></div>
 <div class="mu sm" style="margin-top:8px">${zdroje.length?zdroje.join(" · "):"Zatiaľ nič – zapíš kávu, energeťák alebo predtréningovku."}${p>100?' <b style="color:var(--bad)">Prekročil si denný limit.</b>':""}</div></div>`} // denný limit sa nastavuje v Nastavenia → Ciele a parametre

/* kofeín bez údaja: odhad podľa názvu (mg na 100 g/ml) – energetické nápoje 32 (bežne v EÚ), kola 10, kávové nápoje 40;
   presná hodnota z databázy má vždy prednosť. Platí aj pre staršie záznamy (počíta sa pri súčte). */
const CAF_ODH=[[/monster|red ?bull|rockstar|relentless|burn\b|hell energy|semtex|big shock|tiger energy|\br20\b|kong strike|effect energy|28 black|reign|celsius|prime energy|energ(y|etick)|energy drink/i,32],[/coca[- ]?cola|\bcola\b|pepsi|kofola|dr\.? pepper/i,10],[/ľadová káva|ice coffee|iced coffee|cold brew|latte macchiato|cappuccino|\bkáva\b|coffee drink/i,40]];
const cafOdhad=n=>{n=n||"";if(/bez kofeínu|decaf|caffeine[- ]free|koffeinfrei/i.test(n))return 0;for(const[r,v]of CAF_ODH)if(r.test(n))return v;return 0};
const cafX=x=>x.caf>0?x.caf:x.g?cafOdhad(x.n)*x.g/100:0;

/* ---------- živiny v karte makier (Strava) – čo sa ukáže, vyberieš v Nastavenia → Ciele a parametre ----------
   [kľúč, názov, jednotka, cieľ, typ]: c = cieľ (3 farby pc3), min = aspoň (vitamíny, minerály), max = limit (kofeín, soľ…).
   Minerály a vitamíny: src/mikro.js (USDA), ciele = referenčné hodnoty príjmu EÚ (nariadenie 1169/2011, príloha XIII). */
const ZIV=[["p","Bielkoviny","g",()=>DB.goal.p,"c"],["s","Sacharidy","g",()=>DB.goal.c,"c"],["f","Tuky","g",()=>DB.goal.f,"c"],["fi","Vláknina","g",()=>DB.g2.fi,"c"],
 ["su","Cukor","g",()=>DB.g2.su,"c"],["sa","Soľ","g",()=>DB.g2.sa,"c"],["caf","Kofeín","mg",()=>DB.g2.caf||400,"max"],
 ["nas","Nasýtené tuky","g",20,"max"],["chol","Cholesterol","mg",300,"max"],["sod","Sodík","mg",2000,"max"],
 ["vap","Vápnik","mg",800,"min"],["fe","Železo","mg",14,"min"],["mg","Horčík","mg",375,"min"],["kal","Draslík","mg",2000,"min"],["zn","Zinok","mg",10,"min"],["fos","Fosfor","mg",700,"min"],
 ["va","Vitamín A","µg",800,"min"],["vc","Vitamín C","mg",80,"min"],["vd","Vitamín D","µg",5,"min"],["ve","Vitamín E","mg",12,"min"],["vk","Vitamín K","µg",75,"min"],
 ["b1","Vitamín B1 (tiamín)","mg",1.1,"min"],["b2","Vitamín B2 (riboflavín)","mg",1.4,"min"],["b3","Vitamín B3 (niacín)","mg",16,"min"],["b6","Vitamín B6","mg",1.4,"min"],["b12","Vitamín B12","µg",2.5,"min"],["fol","Folát","µg",200,"min"]];
DB.g2.zob??=["p","s","f","fi","su","sa","caf"];                                  // predvolene makrá + kofeín pod soľou
const zivCiel=z=>typeof z[3]=="function"?z[3]():DB.g2[z[0]]??z[3];
const zivMi=x=>x.g&&typeof MIKRO!="undefined"?MIKRO[x.n]:null;                    // minerály a vitamíny jedla (na 100 g) alebo nič
function zivSuma(k){if(k=="sod")return sum("sa")*400;                           // sodík = soľ / 2,5 (v mg)
 const i=typeof MIKRO_K!="undefined"?MIKRO_K.indexOf(k):-1;if(i<0)return sum(k);
 return Object.values(DB.fm).flat().map(fe).reduce((a,x)=>{const m=zivMi(x);return a+(x[k]>0?x[k]:m?m[i]*x.g/100:0)},0)}
// limit (max) pri nule nie je „splnený“, len nič nezapísané → sivá, nie zelená
const zivFarba=(q,t,v=1,z0)=>t=="max"&&!v?"var(--mu)":t=="c"?pc3(q,z0):t=="max"?(q>100?"#ef4444":q>=80?"#f59e0b":"#22c55e"):(q>=90?"#22c55e":q>=50?"#f59e0b":"#ef4444");
function zivKarta(){const Z=ZIV.filter(z=>DB.g2.zob.includes(z[0]));if(!Z.length)return "";
 const J=Object.values(DB.fm).flat().map(fe),mi=Z.some(z=>!["p","s","f","fi","su","sa","caf","sod"].includes(z[0]));
 return `<div class="card">${Z.map(z=>{const v=zivSuma(z[0]),g=zivCiel(z),q=Math.round(v/(g||1)*100),c=zivFarba(q,z[4],v,PRESAH[z[0]]);
  return `<div style="margin-bottom:12px"><div class="row sm"><span>${z[1]}</span><span class="mu">${z[2]=="g"?f1(v):v<10?f1(v):Math.round(v)} / ${g} ${z[2]}<b style="color:${c};margin-left:10px">${q} %</b></span></div><div class="bar" style="margin-top:5px"><b style="width:${Math.min(100,q)}%;background:${c}"></b></div></div>`}).join("")}
  ${mi&&J.length?`<p class="mu sm" style="margin:0">Minerály a vitamíny poznáme pri ${J.filter(zivMi).length} z ${J.length} dnešných jedál (USDA).</p>`:""}</div>`}

/* ---------- zoznam jedál (hľadanie + kategórie) ---------- */
function foodList(q=""){q=nrm(q.trim());
 const L=[...DB.fdb.map((f,i)=>({...f,id:"f"+i,por:true,e:ownE(f)})).filter(f=>f.c=="Moje jedlá"),...DB.recC.map(recFood),...KOMP.map(p=>({...komF(p.kod),id:"k"+p.kod})),...POTR.map((p,i)=>({...p,id:"p"+i}))]
  .filter(f=>(!FK||f.c==FK||FK=="S kofeínom"&&f.caf>0));
 if(q){const tx=f=>f.b&&!nrm(f.n).includes(nrm(f.b))?f.b+" "+f.n:f.n,H=hFilter(L,q,tx),z=x=>hNrm(tx(x)).startsWith(hNrm(q))?0:1;
  L.splice(0,L.length,...H.map((x,i)=>[x,i]).sort((a,b)=>z(a[0])-z(b[0])||a[1]-b[1]).map(a=>a[0]))} // názov, ktorý začína hľadaným textom, ide dopredu („protein“ → Protein.sk…) // hľadá aj podľa značky // aj s preklepmi („jogrt“ → Jogurt)
 // recept komunity (id "r…") otvorí detail receptu s hodnotením a postupom
 const own=FK=="Recepty"||FK=="Moje jedlá",
  akcie=`<button class="rw fr" data-a="recNew"><span class="fth femo" style="color:var(--ac)">＋</span><div style="flex:1"><b style="color:var(--ac)">Vytvoriť vlastné jedlo alebo recept</b><div class="mu sm">Zo surovín – hodnoty sa prepočítajú samy</div></div></button>
  <button class="rw fr" data-a="go" data-v="recepty" data-i=""><span class="fth femo">⭐</span><div style="flex:1"><b>Recepty komunity</b><div class="mu sm">Hľadanie, hodnotenia a postupy prípravy</div></div><span class="mu">›</span></button>`;
 return `${own?`<div class="grp">${akcie}</div>`:""}<div class="grp">${L.slice(0,150).map(f=>`<button class="rw fr" data-a="go" data-v="${f.id[0]=="r"?"recdet":"fdet"}" data-i="${f.id[0]=="r"?f.id.slice(1):f.id}">${fimg(f)}<div style="flex:1;min-width:0"><b>${esc(f.n)}</b>
  <div class="mu sm">${f.z&&f.z!="bls"?`☕ ${Math.round(f.caf*f.g/100)} mg kofeínu · ${esc(f.u.split(" (")[0])}`:f.por?`${f.k} kcal / ${esc(f.u)}${f.gp&&!/\(/.test(f.u)?` (${f.gp} g)`:""}`:(x=>`${x.k} kcal / 100 ${jG(f)} · B ${x.p} · S ${x.s} · T ${x.f}`)(na100J(f))}</div></div><span class="mu">›</span></button>`).join("")||'<div class="rw mu">Nič sa nenašlo</div>'}</div>
  ${L.length>150?`<div class="mu sm" style="text-align:center">…a ďalších ${L.length-150}. Spresni hľadanie.</div>`:""}
  ${own?"":`<p class="mu sm" style="text-align:center;margin:4px 0 14px">Nenašiel si jedlo? <button class="lnk2 und" data-a="recNew">Vytvor vlastné jedlo alebo recept</button></p>`}`}
// súčty vybraného množstva v detaile jedla (výber jednotky a počtu je v mnozstvo.js)
const totH=e=>`<div class="ftot"><div><b>${e.k}</b><span>kcal</span></div><div><b>${e.p}</b><span>bielkoviny</span></div><div><b>${e.s}</b><span>sacharidy</span></div><div><b>${e.f}</b><span>tuky</span></div></div>`;

/* ---------- AI fotka jedla ---------- */
let SCAN=null; // {img, st:"pred"|"load"|"ok"|"err", items:[{n,g,per,w,e,conf,sel}], note, meal, demo, msg}
const scanTot=()=>SCAN.items.filter(x=>x.sel).reduce((a,x)=>a+Math.round(x.per.k*x.g/100),0);
const scanLine=x=>{const e=entry({...x.per,n:x.n},x.g);return `${e.k} kcal · B ${e.p} · S ${e.s} · T ${e.f} g`};
/* recept: súčet vybraných surovín (živiny + gramy surovín) a hodnoty hotového jedla na 100 g */
const recSum=()=>{const o={g:0};NK.forEach(k=>o[k]=0);SCAN.items.filter(x=>x.sel).forEach(x=>{o.g+=x.g;NK.forEach(k=>o[k]+=(x.per[k]||0)*x.g/100)});return o};
const recHm=()=>SCAN.rec.hm||Math.round(recSum().g); // hmotnosť celého jedla: z receptu, inak súčet surovín
const recPer=()=>{const o=recSum(),h=recHm()||1,p={};NK.forEach(k=>p[k]=o[k]/h*100);return p}; // na 100 g hotového jedla
const recG=()=>SCAN.rec.cele?recHm():SCAN.rec.g; // koľko gramov sa zapíše
const recTot=()=>totH(entry({...recPer(),n:""},recG()));
// etiketa: súčty pre zvolené gramy
const etTot=()=>totH(entry({...SCAN.et.per,n:""},SCAN.et.g));
// fotka → zmenšenie na max. 1280 px (JPEG) → server → zoznam jedál
function scanFile(file){if(!file)return;const img=new Image(),u=URL.createObjectURL(file);
 // dlhý screenshot receptu: kratšia strana max. 1280 px, dlhšia max. 3000 px – aby text ostal čitateľný
 img.onload=()=>{const s=Math.min(1,1280/Math.min(img.width,img.height),3000/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
  c.getContext("2d").drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);scanData(c.toDataURL("image/jpeg",.85))};
 img.onerror=()=>toast("Fotku sa nepodarilo načítať");img.src=u}
// hotová fotka (JPEG ako dataURL – z galérie alebo z kamery v paneli, kamera.js) → obrazovka výsledku a AI
// AI fotka: zoznam mojich opráv (posiela sa s fotkou – AI sa z nich učí, server/ai-ucenie.js)
DB.aiOpr??=[];
// nastaví jedlu z fotky potravinu p z databázy (názov, obrázok, hodnoty na 100 g)
function sSet(x,p){if(!p)return;Object.assign(x,{n:p.n,w:p.w||"",e:p.e||"🍽️",conf:1,ed:false,per:{k:p.k,p:p.p,s:p.s,f:p.f,fi:p.fi,su:p.su,sa:p.sa,caf:p.caf}})}
// najprv obrazovka s fotkou a nepovinnou poznámkou (značka, príchuť, druh…), AI sa spustí až tlačidlom Spočítať
/* pamäť odhadov AI fotky: to isté jedlo odfotené znova má dať skoro to isté číslo.
   Kľúč = názov (bez diakritiky, slová zoradené); ak bol za 60 dní odhad s podobnými gramami (±35 %),
   použijú sa jeho gramy a hodnoty na 100 g. Inak je to iná porcia → uloží sa ako nová kotva. */
DB.aiOdh??=[];
const aiKluc=n=>String(n).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9 ]/g," ").split(/\s+/).filter(Boolean).sort().join(" ");
function aiKotva(items){const t=Date.now(),D=60*864e5;DB.aiOdh=DB.aiOdh.filter(o=>t-o.d<D);
 items.forEach(x=>{const k=aiKluc(x.n);if(!k||!x.g)return;
  const o=DB.aiOdh.filter(o=>o.n==k).sort((a,b)=>Math.abs(a.g-x.g)-Math.abs(b.g-x.g))[0];
  if(o&&Math.abs(x.g-o.g)<=o.g*.35){if(x.ai)x.ai.g=Math.max(1,Math.round(x.ai.g*o.g/x.g));x.g=o.g;if(o.per&&!POTR.some(p=>p.n==x.n))x.per={...o.per}}
  else DB.aiOdh.push({n:k,g:x.g,per:{...x.per},d:t})});
 DB.aiOdh.splice(0,DB.aiOdh.length-200);save()}
function scanData(img){SCAN={img,st:"pred",items:[],note:"",meal:S.food.some(e=>e.v=="add")?ADDM:mealNow(),demo:false,msg:""};tab="food";S.food.push({v:"scan",bt:tx("food")});render("push")}
async function analyze(){SCAN.st="load";const me=SCAN;
 try{const r=await fetch(API+"/api/jedlo-foto",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({img:me.img.split(",")[1],type:"image/jpeg",note:me.note,opravy:DB.aiOpr.slice(-60)})});
  // odpoveď nemusí byť JSON (napr. GitHub Pages bez servera vráti HTML chybu) → zrozumiteľná hláška namiesto chyby prehliadača
  let d;try{d=await r.json()}catch(e){throw new Error(API?`AI server odpovedal chybou (${r.status}). Skús to o chvíľu znova.`:"Na tejto stránke nebeží AI server – v src/config.js chýba adresa servera (NEXUS_API).")}
  if(!r.ok)throw new Error(d.error||"Chyba servera");
  // ak AI našla jedlo z našej databázy (match), použijeme naše hodnoty na 100 g – sú stabilnejšie
  // ai = čo AI povedala (názov, gramy pred kalibráciou) – pri zápise to porovnáme s tým, čo používateľ potvrdil
  me.items=d.items.map(x=>{const m=POTR.find(p=>p.n==x.match),g=Math.max(1,Math.round(x.grams));return{n:m?m.n:x.name,g,w:m?.w||"",e:m?.e||"🍽️",conf:x.confidence,sel:true,
   ai:{n:m?m.n:x.name,g:Math.round(x.gAi||g)},alt:(x.alternativy||[]).filter(n=>POTR.some(p=>p.n==n)),
   per:m?{k:m.k,p:m.p,s:m.s,f:m.f,fi:m.fi,su:m.su,sa:m.sa,caf:m.caf}:{k:x.kcal,p:x.protein,s:x.carbs,f:x.fat,fi:x.fiber,su:x.sugar,sa:x.salt,caf:x.caffeine||0}}});
  me.typ=d.typ||"jedlo";me.demo=!!d.demo;me.msg=d.note||"";me.st="ok";
  if(me.typ=="jedlo"&&!me.demo)aiKotva(me.items);
  // etiketa z obalu: hodnoty na 100 g; predvolené množstvo = celé balenie, inak porcia, inak 100 g
  const t=d.etiketa;if(me.typ=="etiketa"&&t)me.et={n:[t.znacka,t.nazov].filter(Boolean).join(" ")||"Výrobok z etikety",ml:t.jednotka=="ml",bal:Math.round(t.balenie)||0,por:Math.round(t.porcia)||0,
   per:{k:t.kcal,p:t.protein,s:t.carbs,f:t.fat,fi:t.fiber,su:t.sugar,sa:t.salt,caf:t.caffeine||0}};
  if(me.et)me.et.g=me.et.bal||me.et.por||100;
  // recept: hmotnosť hotového jedla z receptu (inak súčet surovín), „cele“ = zapísať celé jedlo, inak moje odvážené gramy
  const R=d.recept||{};if(me.typ=="recept")me.rec={n:R.nazov||"Jedlo z receptu",por:Math.round(R.porcie)||0,hm:Math.round(R.hmotnost)||0,cele:true,g:0}}
 catch(e){me.st="err";me.msg=e.message=="Failed to fetch"?"Server nie je dostupný. Skontroluj internet.":e.message}
 if(SCAN==me&&S.food.at(-1).v=="scan")render()}

const CAM='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/></svg>';

Object.assign(VIEWS,{
 /* výber jedla do vybraného jedla dňa (raňajky…) */
 add:m=>{ADDM=m;if(!RC.st)recLoad();
  const e=S[tab].at(-1);if(e.v=="add"&&!e.o){e.o=1;OFF.q="";OFF.r=[];FK=e.fk||""} // nové otvorenie výberu = prázdne hľadanie (návrat z detailu ho nechá)
  return{t:"Pridať: "+m,w:FK,h:`<div class="qrow"><input id="q" value="${esc(OFF.q)}" placeholder="Hľadať jedlo" aria-label="Hľadať jedlo, produkt alebo značku"><button class="qcam" data-a="kodOpen" aria-label="Načítať čiarový kód"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 7V4h3M18 4h3v3M21 17v3h-3M6 20H3v-3M7 8v8M10 8v8M13 8v8M17 8v8"/></svg></button><button class="qcam" data-a="foto" aria-label="Odfotiť jedlo – AI spočíta kalórie"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/></svg></button><button class="aic aiq" data-a="ainOtvor" data-i="${m}" aria-label="AI navrhne jedlo">AI</button><button class="qcam" data-a="vjOtvor" aria-label="Zapísať vlastné jedlo s vlastnými hodnotami"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg></button></div>

  ${FK?`<div class="chips"><button class="btn" data-a="fk" data-i="">${FK=="S kofeínom"?"☕ ":""}${FK} ✕</button></div>`:""}
  <div id="lst">${foodList(OFF.q)}</div><div class="lab">🛒 Produkty a značky</div><div class="grp" id="offl">${offHTML()}</div>
  <p class="mu sm" style="text-align:center">Potraviny: orientačné hodnoty, obrázky Wikipédia / Wikimedia Commons. Produkty: Open Food Facts (ODbL, fotky CC BY-SA), hodnoty podľa etikety.</p>
  <p class="mu sm" style="text-align:center">Rozšírená databáza potravín: Max Rubner-Institut, BLS 4.0 (CC BY 4.0), názvy preložené do slovenčiny.</p>`}},
 /* detail jedla: hodnoty na 100 g (alebo na porciu) + koľko si zjedol */
 fdet:id=>{if(id[0]=="o"&&!OFF.p[id.slice(1)])return offLoading(id); // produkt: najprv načítať živiny
  const f=getF(id),x=na100J(f);
  if(f.nok)return{t:f.n,h:`<div class="fhero">${fimg(f,"fbig")}</div><h2 style="margin:12px 0 2px">${esc(f.n)}</h2><div class="card warn" style="margin-top:12px">Tento produkt v databáze Open Food Facts nemá nutričné hodnoty. Vyber podobný produkt alebo potravinu.</div>`};
  const T=x=>[["Energia",Math.round(x.k)+" kcal"],["Bielkoviny",x.p+" g"],["Sacharidy",x.s+" g"],["z toho cukry",x.su+" g"],["Tuky",x.f+" g"],["Vláknina",x.fi+" g"],["Soľ",x.sa+" g"],...(x.caf?[["Kofeín",Math.round(x.caf)+" mg"]]:[])],
   tab100=(l,x)=>`<div class="lab">${l}</div><div class="grp">${T(x).map(([l,v],i)=>`<div class="rw ${i==3?"sub":""}"><span>${l}</span><b>${v}</b></div>`).join("")}</div>`;
  return{t:f.n,h:`<div class="fhero">${fimg(f,"fbig")}</div><h2 style="margin:12px 0 2px">${esc(f.n)}</h2><div class="mu sm">${esc(f.c)}${f.caf&&f.u?` · ☕ ${Math.round(f.caf*f.g/100)} mg kofeínu v dávke`:""}</div>
   ${f.z&&f.z!="bls"?`<div class="lab">Zloženie · ${esc(f.u)}</div><div class="card sm">${esc(f.z)}<div class="mu" style="font-size:11.5px;margin-top:8px">Podľa etikety výrobcu – receptúry sa menia, platí údaj na balení.</div></div>`:""}
   ${f.pr?`<div class="lab">Príchute</div><div class="card sm">${esc(f.pr)}</div>`:""}
   ${f.por?tab100("Na "+(/^\d/.test(f.u)?"":"1 ")+esc(f.u)+(f.gp?` (${f.gp} g)`:""),f):""}${tab100("Na 100 "+jG(f),x)}
   ${f.r?`<div class="lab">Suroviny</div><div class="card sm">${esc(f.i)}</div><div class="lab">Postup</div><div class="card sm">${esc(f.r)}</div>`:""}
   <div class="lab">${jeTek(f)?"Koľko si vypil":"Koľko si zjedol"}</div><div class="card">${mnHTML(f)}</div>
   <button class="btn big" style="width:100%" data-a="fadd" data-i="${id}">Pridať do: ${ADDM}</button>`}},
 /* výsledok AI z fotky: čo je na tanieri, gramy sa dajú upraviť, zapíše sa len vybrané */
 scan:()=>{const s=SCAN;if(!s)return{t:"Fotka jedla",h:""};
  const T={etiketa:"Etiketa produktu",recept:"Recept"}[s.typ]||"Fotka jedla",ok=s.st=="ok";
  // zoznam položiek (jedlá na tanieri alebo suroviny receptu) – vybrať, upraviť gramy, opraviť názov
  const zoz=lab=>`<div class="lab">${lab}</div><div class="grp">${s.items.map((x,i)=>`<div class="rw sitem ${x.sel?"":"off"}"><button class="sck ${x.sel?"on":""}" data-a="ssel" data-i="${i}" aria-label="Vybrať">✓</button>
      ${fimg(x)}<div style="flex:1;min-width:0"><b>${esc(x.n)}</b>${x.conf<.6?' <span class="pill wa">odhad</span>':""}<div class="mu sm" id="sk${i}">${scanLine(x)}</div></div>
      <label class="wi sg"><input data-sg="${i}" inputmode="numeric" value="${vJ(x,x.g)}" aria-label="Množstvo: ${esc(x.n)}"><span>${jG(x)}</span></label></div>
      <div class="salt">${x.ed?`<input data-sn="${i}" list="potrl" placeholder="Napíš správne jedlo…" aria-label="Iné jedlo">`
       :`${x.alt.length?'<span class="mu">Možno:</span>':'<span class="mu">Nie je to ono?</span>'}${x.alt.map((n,j)=>`<button class="btn g" data-a="salt" data-i="${i}" data-v="${j}">${esc(n)}</button>`).join("")}<button class="btn g" data-a="sed" data-i="${i}">Iné…</button>`}</div>`).join("")}</div>
     <datalist id="potrl">${POTR.map(p=>`<option value="${esc(p.n)}">`).join("")}</datalist>`;
  const zapis=a=>`<div class="row" style="gap:8px"><select id="smeal" style="flex:1">${MEALS.map(m=>`<option ${m==s.meal?"selected":""}>${m}</option>`).join("")}</select><button class="btn big" data-a="${a}">Zapísať</button></div>`;
  // ETIKETA: hodnoty z tabuľky na 100 g + koľko som zjedol
  const et=t=>{const R=[["Energia",f1(t.per.k)+" kcal"],["Bielkoviny",f1(t.per.p)+" g"],["Sacharidy",f1(t.per.s)+" g"],["z toho cukry",f1(t.per.su)+" g"],["Tuky",f1(t.per.f)+" g"],["Vláknina",f1(t.per.fi)+" g"],["Soľ",f1(t.per.sa)+" g"],...(t.per.caf?[["Kofeín",Math.round(t.per.caf)+" mg"]]:[])];
   return `<div class="lab">Názov</div><input id="etn" value="${esc(t.n)}" maxlength="80" aria-label="Názov výrobku">
    <div class="lab">Na 100 ${t.ml?"ml":"g"} · z etikety</div><div class="grp">${R.map(([l,x],i)=>`<div class="rw ${i==3?"sub":""}"><span>${l}</span><b>${x}</b></div>`).join("")}</div>
    <div class="lab">Koľko si zjedol</div><div class="card"><label class="wi"><input id="etg" inputmode="decimal" value="${t.g}" aria-label="Množstvo"><span>${t.ml?"ml":"g"}</span></label>
     <div class="chips" style="margin:10px 0 0">${(j=>[...(t.bal?[[t.bal,"Celé balenie ("+t.bal+j+")"]]:[]),...(t.por&&t.por!=t.bal?[[t.por,"Porcia ("+t.por+j+")"]]:[]),...[50,100,150,200].map(g=>[g,g+j])])(t.ml?" ml":" g").map(([g,l])=>`<button class="btn g" data-a="etq" data-i="${g}">${esc(l)}</button>`).join("")}</div>
     <div id="ettot">${etTot()}</div></div>${zapis("etadd")}`};
  // RECEPT: suroviny → celé jedlo alebo moja odvážená porcia
  const rec=r=>{const o=recSum();return `<div class="lab">Názov jedla</div><input id="rn" value="${esc(r.n)}" maxlength="80" aria-label="Názov jedla">
    ${zoz("Suroviny z receptu · uprav gramy, ak treba")}
    <div class="lab">Hotové jedlo</div><div class="grp"><label class="rw"><span>Hmotnosť celého jedla</span><span class="row" style="gap:6px"><input id="rhm" inputmode="numeric" value="${recHm()}" style="width:88px;text-align:right" aria-label="Hmotnosť celého jedla"><span class="mu sm">g</span></span></label>
     <div class="rw"><span class="mu sm">${r.hm?"Podľa receptu":"Súčet surovín – po uvarení odváž celý hrniec a prepíš"}${r.por?` · ${r.por} ${r.por==1?"porcia":r.por<5?"porcie":"porcií"}`:""}</span><span class="mu sm" id="rsum">suroviny ${Math.round(o.g)} g · ${Math.round(o.k)} kcal</span></div></div>
    <div class="lab">Čo zapísať</div>${seg("rcel","",["Celé jedlo","Odvážim si"],r.cele?"Celé jedlo":"Odvážim si")}
    ${r.cele?"":`<div class="card" style="margin-top:10px"><label class="wi"><input id="rg" inputmode="numeric" value="${r.g||""}" placeholder="Koľko gramov si dal na tanier" aria-label="Moje gramy"><span>g</span></label>
     ${r.por>1?`<div class="chips" style="margin:10px 0 0"><button class="btn g" data-a="rq" data-i="${Math.round(recHm()/r.por)}">1 porcia (${Math.round(recHm()/r.por)} g)</button></div>`:""}</div>`}
    <div id="rtot" style="margin:12px 0">${recTot()}</div>${zapis("radd")}`};
  return{t:T,h:`<div class="simg"><img src="${s.img}" alt="Odfotené jedlo">${s.st=="load"?'<div class="sload"><i></i>AI číta fotku…<button class="sx" data-a="sZrus" aria-label="Zrušiť">✕</button></div>':""}</div>
   ${s.st=="pred"?`<div class="lab">Čo to je? (nepovinné)</div><input id="snote" class="spred" value="${esc(s.note)}" maxlength="300" placeholder="napr. značka, príchuť, druh – Lidl skyr vanilka" enterkeyhint="go" aria-label="Upresnenie pre AI: značka, príchuť, druh">
    <button class="btn big spgo" data-a="sGo">✨ Spočítať kalórie</button>`:""}
   ${s.st=="err"?`<div class="card warn"><b>Nepodarilo sa</b><div class="mu sm" style="margin:4px 0 10px">${esc(s.msg)}</div><button class="btn" data-a="sre">Skúsiť znova</button></div>`:""}
   ${ok&&s.demo?'<div class="card sm" style="border-color:var(--ac)">🧪 <b>Ukážka</b> – AI ešte nie je zapnutá (na serveri chýba API kľúč), toto sú vzorové hodnoty.</div>':""}
   ${ok&&s.typ=="etiketa"&&s.et?et(s.et):ok&&s.typ=="recept"&&s.rec&&s.items.length?rec(s.rec):ok?`
    ${s.items.length?`${zoz("Na fotke · vyber, čo zapísať, a uprav gramy")}
     <div class="row" style="margin:4px 4px 12px"><span class="mu">Spolu vybrané</span><b id="stot">${scanTot()} kcal</b></div>`
     :`<div class="card"><b>Nenašiel som jedlo</b><div class="mu sm">${esc(s.msg||"Skús fotku zhora a bližšie.")}</div></div>`}`:""}
   ${ok?`<div class="lab">Upresnenie pre AI (nepovinné)</div><div class="row" style="gap:8px;margin-bottom:12px"><input id="snote" value="${esc(s.note)}" placeholder="${s.typ=="jedlo"?"napr. smažené na oleji, ryža 150 g":"napr. je to recept na 4 porcie"}"><button class="btn g" data-a="sre">Znova</button></div>
    ${s.typ=="jedlo"&&s.items.length?zapis("sadd"):""}
    ${s.typ=="etiketa"&&s.et||s.typ=="recept"&&s.rec&&s.items.length||s.typ=="jedlo"&&s.items.length?`<div class="lab">Uložiť na nabudúce</div><div class="card"><div class="row" style="gap:8px"><input id="mjn" value="${esc(mjNazov())}" maxlength="60" aria-label="Názov jedla"><button class="btn g" data-a="mjUloz" style="white-space:nowrap">⭐ Uložiť</button></div>
     <p class="mu sm" style="margin:8px 0 0">Nájdeš ho vo výbere jedla pod ⭐ Moje jedlá – nabudúce bez fotky. Hmotnosť si vždy zmeníš pri zápise.</p></div>`:""}`:""}`}}
});

Object.assign(ACT,{
 fk:s=>{FK=s;render()},
 goals:()=>{tab="prof";S.prof=[{v:"prof"},{v:"goals",bt:tx("prof")}];render("push")},
 // ＋ pri kofeíne: výber nápojov a predtréningoviek s kofeínom do aktuálneho jedla dňa
 kofAdd:()=>{S.food.push({v:"add",p:mealNow(),fk:"S kofeínom",bt:tx("food")});render("push")},
 fadd:id=>{const f=getF(id);if(!mnZapisat(f,ADDM))return;
  S.food=[{v:"food"}];render("pop");toast(`Pridané do: ${ADDM} · ${f.n}`)},
 /* fotoaparát: panel s kamerou zdola – ACT.foto je v kamera.js */
 // SCAN.note sa priebežne ukladá z políčka #snote (input nižšie) – pri chybe políčko nie je, poznámka ostane
 sre:()=>{SCAN.st="load";render();analyze()},
 sGo:()=>{SCAN.note=SCAN.note.trim();SCAN.st="load";render();analyze()},
 ssel:i=>{SCAN.items[i].sel=!SCAN.items[i].sel;render()},
 // oprava jedla: iná potravina z našej databázy (gramy ostanú, hodnoty na 100 g sa zmenia)
 salt:(i,t)=>{const x=SCAN.items[i],n=x.alt[+t.dataset.v];x.alt[+t.dataset.v]=x.n;sSet(x,POTR.find(p=>p.n==n));render()},
 sed:i=>{SCAN.items[i].ed=true;render();$(`[data-sn="${i}"]`)?.focus()},
 // etiketa: rýchle gramy a zápis jedného záznamu
 etq:g=>{SCAN.et.g=+g;const i=$("#etg");if(i)i.value=g;setT("ettot",etTot(),1)},
 etadd:()=>{const t=SCAN.et,m=val("smeal")||SCAN.meal,n=(val("etn")||t.n).trim();if(!(t.g>0))return toast("Zadaj gramy");
  (DB.fm[m]??=[]).push(entry({...t.per,n,e:"🛒",ml:t.ml},t.g));SCAN=null;S.food=[{v:"food"}];render("pop");toast(`Zapísané do: ${m} · ${n}`)},
 // recept: celé jedlo / odvážim si
 rcel:v=>{SCAN.rec.cele=v=="Celé jedlo";SCAN.rec.n=val("rn")||SCAN.rec.n;render();if(!SCAN.rec.cele)$("#rg")?.focus()},
 rq:g=>{SCAN.rec.g=+g;const i=$("#rg");if(i)i.value=g;setT("rtot",recTot(),1)},
 radd:()=>{const r=SCAN.rec,m=val("smeal")||SCAN.meal,n=(val("rn")||r.n).trim(),g=recG();
  if(!SCAN.items.some(x=>x.sel))return toast("Vyber aspoň jednu surovinu");if(!(g>0))return toast(r.cele?"Zadaj hmotnosť jedla":"Zadaj, koľko gramov si zjedol");
  (DB.fm[m]??=[]).push(entry({...recPer(),n,e:"🍲"},g));SCAN=null;S.food=[{v:"food"}];render("pop");toast(`Zapísané do: ${m} · ${n} (${g} g)`)},
 sadd:()=>{const m=val("smeal")||SCAN.meal,L=SCAN.items.filter(x=>x.sel&&x.g>0);if(!L.length)return toast("Vyber aspoň jedno jedlo");
  const O=L.filter(x=>x.ai).map(x=>({ai:x.ai.n,ok:x.n,gAi:x.ai.g,g:x.g}));DB.aiOpr.push(...O);DB.aiOpr.splice(0,DB.aiOpr.length-200);
  fetch(API+"/api/jedlo-oprava",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(O)}).catch(()=>{});
  L.forEach(x=>(DB.fm[m]??=[]).push(entry({...x.per,n:x.n,w:x.w,e:x.e},x.g)));SCAN=null;S.food=[{v:"food"}];render("pop");toast(`Zapísané do: ${m} · ${L.length} ${L.length==1?"jedlo":L.length<5?"jedlá":"jedál"}`)}
});

/* jedlo z AI fotky → Moje jedlá (DB.fdb): hodnoty na porciu = odfotené množstvo, h100 = na 100 g (zmena hmotnosti pri zápise) */
const mjNazov=()=>{const s=SCAN;return s.typ=="etiketa"?s.et?.n||"":s.typ=="recept"?s.rec?.n||"":s.items.filter(x=>x.sel).map(x=>x.n).reduce((a,n)=>!a?n:(a+" + "+n).length>60?a:a+" + "+n,"")}; // celé názvy, max. 60 znakov
function mjData(){const s=SCAN;
 if(s.typ=="etiketa")return{per:s.et.per,g:s.et.g,e:"🛒",ml:s.et.ml};
 if(s.typ=="recept")return{per:recPer(),g:recG(),e:"🍲"};
 const L=s.items.filter(x=>x.sel&&x.g>0),g=L.reduce((a,x)=>a+x.g,0),per={};NK.forEach(k=>per[k]=g?L.reduce((a,x)=>a+(x.per[k]||0)*x.g,0)/g:0);
 return{per,g,e:L.length==1?L[0].e:"🍽️"}}
Object.assign(ACT,{
 sZrus:()=>{if(SCAN)SCAN.zrus=true;SCAN=null;popN(1)},
 mjUloz:()=>{const n=val("mjn").trim(),d=mjData();if(!n)return toast("Napíš názov jedla");if(!(d.g>0))return toast("Zadaj hmotnosť");
  const f={n,c:"Moje jedlá",u:"1 porcia",gp:Math.round(d.g),h100:{},e:d.e,ai:1};if(d.ml)f.ml=1;
  NK.forEach(k=>{f.h100[k]=f1(d.per[k]||0);f[k]=k=="k"?Math.round((d.per[k]||0)*d.g/100):f1((d.per[k]||0)*d.g/100)});
  const i=DB.fdb.findIndex(x=>x.c=="Moje jedlá"&&x.n==n);if(i>=0)DB.fdb[i]=f;else DB.fdb.push(f);
  save();toast((i>=0?"Prepísané":"Uložené")+" v Moje jedlá: "+n)}});
root.addEventListener("keydown",e=>{if(e.key=="Enter"&&e.target.id=="snote"&&SCAN?.st=="pred"){e.preventDefault();ACT.sGo()}});
/* vstupy bez prekreslenia (kurzor ostane v políčku) */
root.addEventListener("input",e=>{if(mode!="app")return;const t=e.target;
 if(t.id=="q"&&S.food.at(-1)?.v=="add"){setT("lst",foodList(t.value),1);offFind(t.value)}
 if(t.dataset.sg&&SCAN){const x=SCAN.items[+t.dataset.sg];x.g=Math.max(0,parseFloat(t.value.replace(",","."))||0)*hust(x);setT("sk"+t.dataset.sg,scanLine(x));setT("stot",scanTot()+" kcal")}
 if(t.id=="snote"&&SCAN)SCAN.note=t.value;
 if(SCAN?.rec&&t.dataset.sg){const o=recSum();setT("rsum",`suroviny ${Math.round(o.g)} g · ${Math.round(o.k)} kcal`);if(!SCAN.rec.hm)$("#rhm").value=Math.round(o.g);setT("rtot",recTot(),1)}
 if(t.id=="rhm"&&SCAN?.rec){SCAN.rec.hm=Math.max(0,parseFloat(t.value)||0);setT("rtot",recTot(),1)}
 if(t.id=="rg"&&SCAN?.rec){SCAN.rec.g=Math.max(0,parseFloat(t.value)||0);setT("rtot",recTot(),1)}
 if(t.id=="etg"&&SCAN?.et){SCAN.et.g=Math.max(0,parseFloat(t.value.replace(",","."))||0);setT("ettot",etTot(),1)}
 if(t.id=="rn"&&SCAN?.rec)SCAN.rec.n=t.value;if(t.id=="etn"&&SCAN?.et)SCAN.et.n=t.value;
 if(t.dataset.sn&&SCAN){const p=POTR.find(p=>p.n==t.value);if(p){sSet(SCAN.items[+t.dataset.sn],p);render()}}});

/* ---------- kalendár Stravy: krúžok dňa podľa kalórií – rovnaké farby ako kruh Kalórie (pc3: zelená 75–110 % cieľa, oranžová trochu mimo, červená ďaleko) ----------
   DB.kcalD[iso] = [zjedené kcal, cieľ kcal vrátane aktivity] – zapíše sa pri každom zobrazení Stravy (dni pred prvým zápisom sú bez farby) */
const kcalZapis=()=>{const e=Math.round(sum("k")),k=isoOf(TD);DB.kcalD??={};if(e||DB.kcalD[k])DB.kcalD[k]=[e,DB.goal.kcal+burn()]};
let stM=0;
// v ukážke (DB.demo) vymyslené dni za posledné 4 mesiace, aby bolo vidieť farby
const kcalDen=d=>{const x=DB.kcalD?.[isoOf(d)];if(x)return x;const a=day0(d),b=day0(TD);
 if(!DB.demo||a>=b||a<b-120*864e5)return null;const g=DB.goal.kcal,r=((d.getDate()*37+d.getMonth()*11)%100)/100;
 return[Math.round(g*(r<.6?.9+r*.3:r<.85?.6+r*.5:1.22+r*.2)),g]};
const stPrvy=()=>{const k=[...Object.keys(DB.kcalD||{}),DB.demo?isoOf(new Date(TD-120*864e5)):""].filter(Boolean).sort()[0],d=k?new Date(k+"T12:00:00"):TD;
 return Math.min(0,(d.getFullYear()-TD.getFullYear())*12+d.getMonth()-TD.getMonth())};
const kcalPc=k=>k&&k[0]&&k[1]?Math.round(k[0]/k[1]*100):0;
function stKalHTML(full){const m0=stPrvy();stM=Math.max(m0,Math.min(0,stM));const z=new Date(TD.getFullYear(),TD.getMonth()+stM,1,12),y=z.getFullYear(),mo=z.getMonth(),
 n=new Date(y,mo+1,0).getDate(),off=(z.getDay()+6)%7;
 let c=["Po","Ut","St","Št","Pi","So","Ne"].map(d=>`<span class="h">${d}</span>`).join("")+"<span></span>".repeat(off);
 for(let d=1;d<=n;d++){const x=new Date(y,mo,d,12),now=x.toDateString()==TD.toDateString(),k=kcalDen(x),p=kcalPc(k),
  cls=(now?"kn":"")+(!p&&day0(x)>day0(TD)?" kx":""),st=p?` style="background:${pc3(p,PRESAH.kcal)};color:#fff"`:"";
  c+=`<button class="${cls}"${st} data-a="stDen" data-i="${isoOf(x)}" aria-label="${d}. ${mo+1}.${p?` – ${k[0]} z ${k[1]} kcal`:""}">${d}</button>`} // ťuk = detail dňa
 return `<div class="calh"><button class="ar" data-a="stM" data-i="-1" ${stM<=m0?"disabled":""} aria-label="Predošlý mesiac">‹</button><b>${MES[mo]} ${y}</b><button class="ar" data-a="stM" data-i="1" ${stM>=0?"disabled":""} aria-label="Nasledujúci mesiac">›</button></div><div class="cal${full?" big":""}">${c}</div>`}
const stLeg=()=>`<div class="row sm" style="margin-top:12px;justify-content:center;gap:12px;flex-wrap:wrap"><span><i class="dot" style="background:#22c55e"></i>V cieli</span><span><i class="dot" style="background:#f59e0b"></i>Trochu mimo</span><span><i class="dot" style="background:#ef4444"></i>Ďaleko od cieľa</span></div>`;
const stKalKarta=()=>`<div class="lab">Kalendár</div><div class="card" style="cursor:pointer" data-a="go" data-v="stKal" data-i="">${stKalHTML()}${stLeg()}</div>`;
// celá obrazovka: mesiac + koľko dní bolo v cieli, mimo a ďaleko, priemer kalórií
VIEWS.stKal=()=>{kcalZapis();const h=stKalHTML(1),z=new Date(TD.getFullYear(),TD.getMonth()+stM,1,12),o={z:0,o:0,c:0,s:0,n:0};
 for(const d=new Date(z);d.getMonth()==z.getMonth()&&day0(d)<=day0(TD);d.setDate(d.getDate()+1)){const k=kcalDen(d),p=kcalPc(k);if(!p)continue;
  const c=pc3(p,PRESAH.kcal);o[c=="#22c55e"?"z":c=="#f59e0b"?"o":"c"]++;o.s+=k[0];o.n++}
 return{t:"Kalendár stravy",h:`<div class="card">${h}${stLeg()}</div>
 <div class="lab">${MES[z.getMonth()]} ${z.getFullYear()}</div><div class="card"><div class="ftot cals"><div><b style="color:#22c55e">${o.z}</b><span>v cieli</span></div><div><b style="color:#f59e0b">${o.o}</b><span>trochu mimo</span></div><div><b style="color:#ef4444">${o.c}</b><span>ďaleko</span></div></div>
 <div class="row sm" style="margin-top:10px"><span class="mu">Priemer za deň</span><b>${o.n?Math.round(o.s/o.n)+" kcal":"–"}</b></div></div>
 <p class="mu sm snote">Farba dňa podľa toho, koľko percent z cieľa kalórií (aj s aktivitou) si zjedol: zelená 75–110 %, oranžová 40–75 % alebo 110–120 %, červená menej ako 40 % alebo viac ako 120 %. Rovnako ako kruh Kalórie. Ťukni na deň a uvidíš, čo si v ten deň jedol.</p>`}};
Object.assign(ACT,{stM:s=>{stM+=+s;render()},
 stDen:s=>{S[tab].push({v:"stDenV",p:s,bt:curT});render("push")}}); // detail dňa: jedlá, makrá, voda, aktivity (historia.js)
