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

const sel=(id,L,v)=>`<select id="${id}" style="flex:1">${L.map((x,i)=>`<option value="${i}" ${i==v?"selected":""}>${x}</option>`).join("")}</select>`;
const fld=(n,h)=>`<div class="rw"><span style="flex:1">${n}</span>${h}</div>`;
VIEWS.vitaj=()=>({t:"Vitaj vo FORMA",nohd:1,h:`<div style="text-align:center;margin:8px 0 18px"><h1 style="font-size:34px;margin:0">Vitaj vo <span style="color:var(--ac)">FORMA</span></h1>
 <p class="mu" style="margin:8px 0 0">Povedz nám o sebe pár vecí – podľa toho nastavíme kalórie, makrá a pitný režim. Všetko sa dá neskôr zmeniť v Nastaveniach.</p></div>
 <div class="lab">O tebe</div><div class="grp">
  ${fld("Meno",`<input id="ob_n" maxlength="30" placeholder="napr. Tobiáš" style="flex:1.4;text-align:right" autocomplete="given-name">`)}
  ${fld("Pohlavie",sel("ob_s",["Muž","Žena"],0))}
  ${fld("Vek",`<input id="ob_a" type="number" inputmode="numeric" placeholder="17" style="width:80px;text-align:right"> r.`)}
  ${fld("Výška",`<input id="ob_h" type="number" inputmode="numeric" placeholder="180" style="width:80px;text-align:right"> cm`)}
  ${fld("Váha",`<input id="ob_w" type="number" inputmode="decimal" step=".1" placeholder="75" style="width:80px;text-align:right"> kg`)}</div>
 <div class="lab">Cieľ</div><div class="grp">
  ${fld("Chcem",sel("ob_c",["Schudnúť","Udržať váhu","Nabrať svaly"],2))}
  ${fld("Trénujem",sel("ob_t",["1–2× týždenne","3–4× týždenne","5× a viac"],1))}</div>
 <button class="btn big" style="width:100%;margin-top:16px" data-a="vitaj">Začať</button>
 <button class="lnk2" style="display:block;margin:16px auto;text-decoration:underline" data-a="vitajDemo">${STARE?"Ponechať doterajšie údaje v telefóne":"Pozrieť si appku s ukážkovými údajmi"}</button>`});

Object.assign(ACT,{
 vitaj:()=>{const n=val("ob_n").trim(),a=num("ob_a"),h=num("ob_h"),w=num("ob_w"),z=val("ob_s")=="1",c=+val("ob_c"),t=+val("ob_t");
  if(!n)return toast("Napíš svoje meno");if(!(a>=10&&a<=100))return toast("Zadaj vek (10 – 100 rokov)");
  if(!(h>=120&&h<=230))return toast("Zadaj výšku v cm (120 – 230)");if(!(w>=30&&w<=250))return toast("Zadaj váhu v kg (30 – 250)");
  // denný príjem: bazálny metabolizmus (Mifflin-St Jeor) × aktivita, potom cieľ (−400 kcal / 0 / +300 kcal)
  const bmr=10*w+6.25*h-5*a+(z?-161:5),kcal=Math.round((bmr*[1.375,1.55,1.725][t]+[-400,0,300][c])/50)*50;
  const p=Math.round(w*(c==0?2.2:2)),f=Math.round(kcal*.25/9),s=Math.max(0,Math.round((kcal-p*4-f*9)/4));
  Object.assign(DB.goal,{kcal,p,c:s,f});Object.assign(DB.g2,{fi:z?25:30,su:50,sa:5,caf:a<18?Math.round(3*w/10)*10:400});
  DB.waterGoal=Math.round(w*35/250)*250;DB.glass=250;
  // prázdna história – objekty len vyprázdnime (vedú na ne odkazy)
  const vcera=new Date(TD);vcera.setDate(vcera.getDate()-1);
  const ini=n.split(/\s+/).map(x=>x[0]).join("").slice(0,2).toUpperCase(),kod="FRM-"+String(Math.floor(1e4+Math.random()*9e4))+"-"+ini;
  Object.assign(DB.me,{name:n,user:nrm(n).replace(/[^a-z0-9]+/g,".").replace(/^\.|\.$/g,"")||"clen",age:a,h,sex:z?"z":"m",
   plan:"Bez permanentky",until:isoOf(vcera),code:kod,qk:"",streak:0,note:"",img:"",gym:false});
  Object.assign(DB.members[0],{0:n,1:"Bez permanentky",2:isoOf(vcera),3:false,4:kod});
  for(const k of ["log","sess","prev","done","skip","plan","wks"])for(const x in DB[k])delete DB[k][x];
  for(const m in DB.fm)DB.fm[m]=[];
  DB.supps.length=0;DB.cards.length=0;DB.act.length=0;DB.wt.length=0;DB.wt.push([TD.getDate()+"."+(TD.getMonth()+1)+".",f1(w),0]);
  DB.freq.fill(0);DB.water=0;DB.ton0=0;DB.wo=null;Object.assign(DB.cnt,{ai:0,vstupy:0,ranne:0});
  DB.demo=false;DB.od=ISO;ST.watch=false;ST.wallet=false;
  vitajKoniec();toast(`Hotovo, ${n}! Denný cieľ: ${kcal} kcal · ${p} g bielkovín · ${DB.waterGoal} ml vody`)},
 vitajDemo:()=>{DB.demo=true;vitajKoniec();if(!STARE)toast("Ukážkové údaje – vlastné si nastavíš v Nastavenia → Vzhľad a jazyk → Vymazať dáta v telefóne")}});
function vitajKoniec(){window.ONB=false;document.documentElement.classList.remove("onb");S.home.length=0;S.home.push({v:"home"});tab="home";render();socStart()}
