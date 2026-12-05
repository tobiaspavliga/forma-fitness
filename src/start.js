/* ============================================================
   PRVÉ SPUSTENIE – úvodná obrazovka „Vitaj vo FORMA“
   Nový používateľ nezačína s vymyslenými údajmi (Marek), ale zadá meno, vek, výšku, váhu a cieľ.
   Appka z nich vypočíta denné kalórie (Mifflin-St Jeor × aktivita ± cieľ), makrá, pitný režim
   a limit kofeínu a začne s prázdnou históriou (DB.demo=false).
   Tlačidlo „ukážkové údaje“ nechá vymyslené údaje – na prezentáciu appky (SOČ).
   Načíta sa po native.js (KEY, load) a pred main.js (prvé vykreslenie).
   ============================================================ */
// nová inštalácia → najprv úvod (kým nie je hotový, sociál nič neposiela); ?demo v adrese = rovno ukážkové údaje (prezentácia)
// staršia verzia appky (uložené dáta bez DB.demo) = ukážkové údaje → úvod ukážeme aj jej, s možnosťou dáta ponechať
const STARE=(()=>{try{const d=JSON.parse(localStorage.getItem(KEY));return !!d&&d.DB?.demo===undefined}catch(e){return false}})();
window.ONB=(!localStorage.getItem(KEY)||STARE)&&!/[?&]demo\b/.test(location.search)&&!window.FORMA_UKAZKA; // ukážka začína rovno s údajmi
if(window.ONB){S.home.length=0;S.home.push({v:"vitaj"});document.documentElement.classList.add("onb")}

const sel=(id,L,v,w="")=>`<select id="${id}" style="${w?"width:"+w:"flex:1"}">${L.map((x,i)=>`<option value="${i}" ${i==v?"selected":""}>${x}</option>`).join("")}</select>`;
const fld=(n,h)=>`<div class="rw"><span style="flex:1">${n}</span>${h}</div>`;
// políčko s pevnou šírkou podľa toho, čo sa doň píše; jednotka za ním má rovnakú šírku, aby boli polia pod sebou
// políčka sú prázdne – bez vzorových hodnôt (ph sa nepoužíva), aby si ich nikto nepomýlil s vyplnenými
const obInp=(id,w,ph,u="",x="")=>`<span class="row" style="gap:6px"><input id="${id}" style="width:${w}px;text-align:right" ${x}><span class="mu sm" style="width:24px">${u}</span></span>`;
const obCis=(id,w,ph,u,dec)=>obInp(id,w,ph,u,`type="number" inputmode="${dec?"decimal":"numeric"}"${dec?' step=".1"':""}`);
const obTxt=(id,ph,ac)=>obInp(id,150,ph,"",`maxlength="30" autocomplete="${ac}"`);
VIEWS.vitaj=()=>({t:"Vitaj vo FORMA",nohd:1,h:`<div style="text-align:center;margin:8px 0 18px"><h1 style="font-size:34px;margin:0">Vitaj vo <span style="color:var(--ac)">FORMA</span></h1>
 <p class="mu" style="margin:8px 0 0">Povedz nám o sebe pár vecí – podľa toho nastavíme kalórie, makrá a pitný režim. Všetko sa dá neskôr zmeniť v Nastaveniach.</p></div>
 <div class="lab">O tebe</div><div class="grp">
  ${fld("Meno",obTxt("ob_n","Tobiáš","given-name"))}
  ${fld("Priezvisko",obTxt("ob_p","Novák","family-name"))}
  ${fld("Prezývka",obInp("ob_u",150,"tobi.fit","",'maxlength="24" autocomplete="username" autocapitalize="none" spellcheck="false"'))}</div>
 <div id="ob_uh" class="prezh"></div>
 <p class="mu sm" style="margin:6px 4px 0">Prezývku uvidia ostatní v Gym sociáli a nájdu ťa podľa nej. Meno a priezvisko je len na tvojom profile pod prezývkou.</p>
 <div class="lab">Telo</div><div class="grp">
  ${fld("Pohlavie",`<span class="row" style="gap:6px"><select id="ob_s" style="width:96px"><option value="" selected disabled hidden></option><option value="0">Muž</option><option value="1">Žena</option></select><span style="width:24px"></span></span>`)}
  ${fld("Vek",obCis("ob_a",64,"17","r."))}
  ${fld("Výška",obCis("ob_h",64,"180","cm"))}
  ${fld("Váha",obCis("ob_w",64,"75","kg",1))}</div>
 <p class="mu sm" style="margin:6px 4px 0">Cieľ (schudnúť, udržať, nabrať) a koľkokrát týždenne trénuješ nastavíš neskôr v Nastavenia → Ciele a parametre.</p>
 <button class="btn big" style="width:100%;margin-top:16px" data-a="vitaj">Začať</button>
 <button class="lnk2" style="display:block;margin:16px auto;text-decoration:underline" data-a="vitajDemo">${STARE?"Ponechať doterajšie údaje v telefóne":"Pozrieť si appku s ukážkovými údajmi"}</button>`});

/* denné ciele z tela a cieľa: bazálny metabolizmus (Mifflin-St Jeor) × aktivita, potom cieľ (−400 kcal / 0 / +300 kcal)
   DB.me.ciel: 0 schudnúť, 1 udržať, 2 nabrať · DB.me.akt: 0 = 1–2×, 1 = 3–4×, 2 = 5× a viac týždenne */
function ciele(){const w=+DB.wt.at(-1)[1],a=DB.me.age,h=DB.me.h,z=DB.me.sex=="z",c=DB.me.ciel??1,t=DB.me.akt??1;
 const bmr=10*w+6.25*h-5*a+(z?-161:5),kcal=Math.round((bmr*[1.375,1.55,1.725][t]+[-400,0,300][c])/50)*50;
 const p=Math.round(w*(c==0?2.2:2)),f=Math.round(kcal*.25/9),s=Math.max(0,Math.round((kcal-p*4-f*9)/4));
 Object.assign(DB.goal,{kcal,p,c:s,f});Object.assign(DB.g2,{fi:z?25:30,su:50,sa:5,caf:a<18?Math.round(3*w/10)*10:400});
 DB.waterGoal=Math.round(w*35/250)*250;DB.glass=250;return{kcal,p}}

Object.assign(ACT,{
 vitaj:async()=>{const n=val("ob_n").trim(),pr=val("ob_p").trim(),u=nrm(val("ob_u").trim()).replace(/^@/,""),a=num("ob_a"),h=num("ob_h"),w=num("ob_w"),z=val("ob_s")=="1";
  if(!n)return toast("Napíš svoje meno");if(!pr)return toast("Napíš svoje priezvisko");
  if(!/^[a-z0-9._]{3,24}$/.test(u))return toast("Prezývka: 3 – 24 znakov, len písmená bez diakritiky, čísla, bodka a podčiarkovník");
  const k=await prezKontrola("ob_u");if(k&&!k.volna)return toast("Táto prezývka je obsadená – vyber si inú"); // bez internetu k = null
  if(!val("ob_s"))return toast("Vyber pohlavie");
  if(!(a>=10&&a<=100))return toast("Zadaj vek (10 – 100 rokov)");
  if(!(h>=120&&h<=230))return toast("Zadaj výšku v cm (120 – 230)");if(!(w>=30&&w<=250))return toast("Zadaj váhu v kg (30 – 250)");
  // prázdna história – objekty len vyprázdnime (vedú na ne odkazy)
  const vcera=new Date(TD);vcera.setDate(vcera.getDate()-1),cele=n+" "+pr;
  const ini=(n[0]+pr[0]).toUpperCase(),kod="FRM-"+String(Math.floor(1e4+Math.random()*9e4))+"-"+ini;
  Object.assign(DB.me,{name:cele,fn:n,user:u,age:a,h,sex:z?"z":"m",ciel:1,akt:1,
   plan:"Bez permanentky",until:isoOf(vcera),code:kod,qk:"",streak:0,note:"",img:"",gym:false});
  Object.assign(DB.members[0],{0:cele,1:"Bez permanentky",2:isoOf(vcera),3:false,4:kod});
  for(const k of ["log","sess","prev","done","skip","plan","wks"])for(const x in DB[k])delete DB[k][x];
  for(const m in DB.fm)DB.fm[m]=[];
  DB.supps.length=0;DB.cards.length=0;DB.act.length=0;DB.wt.length=0;DB.wt.push([TD.getDate()+"."+(TD.getMonth()+1)+".",f1(w),0]);
  DB.freq.fill(0);DB.water=0;DB.ton0=0;DB.wo=null;Object.assign(DB.cnt,{ai:0,vstupy:0,ranne:0});
  DB.demo=false;DB.od=ISO;ST.watch=false;ST.wallet=false;
  const g=ciele(); // zatiaľ „udržať váhu“ a 3–4× týždenne – zmení sa v Nastaveniach
  vitajKoniec();toast(`Hotovo, ${n}! Denný cieľ: ${g.kcal} kcal · ${g.p} g bielkovín · ${DB.waterGoal} ml vody`)},
 vitajDemo:()=>{DB.demo=true;vitajKoniec();if(!STARE)toast("Ukážkové údaje – vlastné si nastavíš v Nastavenia → Vzhľad a jazyk → Vymazať dáta v telefóne")},
 // Nastavenia → Ciele a parametre: nový cieľ a aktivita → prepočítať kalórie, makrá, vodu a kofeín
 ciele:()=>{DB.me.ciel=+val("gl_c");DB.me.akt=+val("gl_t");const g=ciele();render();toast(`Nový denný cieľ: ${g.kcal} kcal · ${g.p} g bielkovín`)}});
function vitajKoniec(){window.ONB=false;document.documentElement.classList.remove("onb");S.home.length=0;S.home.push({v:"home"});tab="home";render();socWho="";socStart()} // profil (meno, prezývka) poslať aj vtedy, keď sociál už bežal
