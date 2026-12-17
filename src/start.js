/* ============================================================
   PRVÉ SPUSTENIE – Prihlásenie a Registrácia
   1) obrazovka „vitaj“ = Prihlásenie: e-mail alebo prezývka + heslo, tlačidlá Apple / Google / Facebook,
      dole „Ešte nemáš účet? Zaregistruj sa“. Google a Facebook idú cez Supabase (OAuth): web presmeruje
      na Google/Facebook a späť, natívna appka otvorí prehliadač a vráti sa odkazom sk.nexus.fitness://login.
      Nový účet z Google/Facebooku ešte doplní telo a prezývku (registrácia bez hesla, p="oauth").
      Apple zatiaľ nie (potrebuje platený Apple Developer účet).
   2) Registrácia v 3 krokoch (ako MyFitnessPal, Lose It!, Yazio – jedna téma na obrazovku, pruh postupu hore):
      „registr“ = účet (Apple / Google / Facebook alebo e-mail + silné heslo) → „reg2“ = meno, prezývka, pohlavie,
      vek, výška, váha → „reg3“ = cieľ (schudnúť / udržať / nabrať, cieľová váha, tempo, tréningy týždenne)
      a denné kalórie – vypočítané alebo vlastné. Účet sa vytvorí až v 3. kroku (pri Google/Facebooku už v 1.).
   Účet: keď je nastavený Supabase (src/config.js), registrácia a prihlásenie idú cez Supabase Auth.
   Kým nie je, účet sa uloží len v tomto telefóne (DB.ucet) – heslo nikdy v čitateľnej podobe,
   len odtlačok: 2000× HMAC-SHA256 s náhodnou soľou (funkcia hmac z vstup.js).
   Nový používateľ nezačína s vymyslenými údajmi (Marek), ale zadá meno, vek, výšku a váhu.
   Appka z nich vypočíta denné kalórie (Mifflin-St Jeor × aktivita ± tempo), makrá, pitný režim
   a limit kofeínu a začne s prázdnou históriou (DB.demo=false).
   Tlačidlo „ukážkové údaje“ nechá vymyslené údaje – na prezentáciu appky (SOČ).
   Načíta sa po native.js (KEY, load) a pred main.js (prvé vykreslenie).
   ============================================================ */
// nová inštalácia → najprv úvod (kým nie je hotový, sociál nič neposiela); ?demo v adrese = rovno ukážkové údaje (prezentácia)
// staršia verzia appky (uložené dáta bez DB.demo) = ukážkové údaje → úvod ukážeme aj jej, s možnosťou dáta ponechať
const STARE=(()=>{try{const d=JSON.parse(localStorage.getItem(KEY));return !!d&&d.DB?.demo===undefined}catch(e){return false}})();
const OAK="nexus.oauth"; // rozbehnuté prihlásenie cez Google/Facebook (hodnota = google | facebook) – prežije presmerovanie
// prihlásený účet, ktorý len začal a nedokončil prihlásenie cez Google (zavrel okno) → nesmie skončiť na Prihlásení
if(DB.ucet&&ST.prihl&&localStorage.getItem(OAK)&&!/[?&]code=/.test(location.search))localStorage.removeItem(OAK);
window.ONB=((!localStorage.getItem(KEY)||STARE)&&!/[?&]demo\b/.test(location.search)||DB.ucet&&!ST.prihl||!!localStorage.getItem(OAK))&&!window.NEXUS_UKAZKA; // ukážka začína rovno s údajmi; odhlásený účet → Prihlásenie
if(window.ONB){S.home.length=0;S.home.push({v:"vitaj"});document.documentElement.classList.add("onb")}

const sel=(id,L,v,w="")=>`<select id="${id}" style="${w?"width:"+w:"flex:1"}">${L.map((x,i)=>`<option value="${i}" ${i==v?"selected":""}>${x}</option>`).join("")}</select>`;
const fld=(n,h)=>`<div class="rw"><span style="flex:1">${n}</span>${h}</div>`;
// políčko s pevnou šírkou podľa toho, čo sa doň píše; jednotka za ním má rovnakú šírku, aby boli polia pod sebou
// políčka sú prázdne – bez vzorových hodnôt (ph sa nepoužíva), aby si ich nikto nepomýlil s vyplnenými
const obInp=(id,w,ph,u="",x="")=>`<span class="row" style="gap:6px"><input id="${id}" style="width:${w}px;text-align:right" ${x}><span class="mu sm" style="width:24px">${u}</span></span>`;
const obCis=(id,w,ph,u,dec)=>obInp(id,w,ph,u,`type="number" inputmode="${dec?"decimal":"numeric"}"${dec?' step=".1"':""}`);
const obTxt=(id,ph,ac)=>obInp(id,150,ph,"",`maxlength="30" autocomplete="${ac}"`);
/* registrácia: riadok = názov vľavo (pevná šírka) + políčko cez celý zvyšok → všetky políčka majú rovnaký ľavý aj pravý okraj.
   Jednotka (cm, kg…) je vnútri políčka vpravo, „@“ pri prezývke vľavo. Ťuk na názov = kurzor do políčka (<label>). */
const obR=(n,h)=>`<label class="obr"><span>${n}</span>${h}</label>`;
const obF=(id,x,u="",pre="")=>`<span class="obf${u?" u":""}${pre?" p":""}">${pre?`<i class="pre">${pre}</i>`:""}<input id="${id}" ${x}>${u?`<i>${u}</i>`:""}</span>`;
const OBC='type="number" inputmode="numeric"'; // číselné políčko (na telefóne číselná klávesnica)
/* tlačidlá prihlásenia cez Apple / Google / Facebook (Apple zatiaľ len oznámenie) */
const SOCLOG=[["apple","Apple","lg-a",'<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor"><path d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.8-.9-3-.8c-1.6 0-3 .9-3.8 2.3-1.6 2.8-.4 6.9 1.2 9.1.8 1.1 1.7 2.3 2.9 2.3s1.6-.7 3-.7 1.8.7 3 .7 2-1.1 2.8-2.2c.9-1.3 1.2-2.5 1.3-2.6-.1 0-2.5-.9-2.5-3.7zM14.1 5.8c.6-.8 1.1-1.8 1-2.8-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.7-1 2.7 1 .1 2-.5 2.7-1.3z"/></svg>'],
 ["google","Google","lg-g",LOGO.google],["facebook","Facebook","lg-f",LOGO.facebook]];
// .lgs = mriežka so 4 stĺpcami (okraj | logo | text | okraj); tlačidlá ju zdieľajú cez subgrid →
// logá aj texty všetkých troch tlačidiel začínajú pod sebou a celá skupina je v strede
const socBtns=()=>`<div class="lgs">${SOCLOG.map(([k,n,c,l])=>`<button class="lgb ${c}" data-a="obSoc" data-i="${k}"><span class="lgi">${l}</span><span>Pokračovať cez ${n}</span></button>`).join("")}</div>`;
const obPole=(id,typ,ph,ac,x="")=>`<input id="${id}" type="${typ}" placeholder="${ph}" autocomplete="${ac}" ${x} style="margin-top:10px">`;
/* 1) PRIHLÁSENIE – prvá obrazovka appky; .obw = obsah v strede displeja (zvisle aj vodorovne) */
VIEWS.vitaj=()=>({t:"Prihlásenie",nohd:1,h:`<div class="obw"><div style="text-align:center;margin:0 0 22px"><h1 style="font-size:34px;margin:0">Vitaj v <span style="color:var(--ac)">NEXUS</span></h1></div>
 <div class="card" style="padding:18px">${socBtns()}<div class="ordiv"><span>alebo e-mailom</span></div>
  ${obPole("li_e","text",SB?"E-mail":"E-mail alebo prezývka","username",'autocapitalize="none" spellcheck="false"')}
  ${obPole("li_p","password","Heslo","current-password",'data-enter="obLogin"')}
  <button class="btn big" style="width:100%;margin-top:14px" data-a="obLogin">Prihlásiť sa</button></div>
 <p style="text-align:center;margin:14px 0 0"><button class="lnk2" data-a="obZabud">Zabudnuté heslo?</button></p>
 <p style="text-align:center;margin:18px 0 0">Ešte nemáš účet? <button class="lnk2" style="color:var(--ac);font-weight:700" data-a="go" data-v="registr">Zaregistruj sa</button></p>
 ${STARE?`<button class="lnk2" style="display:block;margin:22px auto 8px;text-decoration:underline" data-a="vitajDemo">Ponechať doterajšie údaje v telefóne</button>`:""}</div>`}); // ukážkové údaje už len cez ?demo v adrese (prezentácia)
/* zabudnuté heslo: e-mail s odkazom (ACT.forgot v ucet.js), odkaz otvorí web appku s obrazovkou „Nové heslo“ */
VIEWS.zabud=()=>({t:"Zabudnuté heslo",h:`<div class="card" style="padding:18px"><p class="sm" style="margin:0 0 4px">Pošleme ti e-mail s odkazom na nastavenie nového hesla.</p>
 ${pole("lem","email","tvoj@email.sk","email",'data-enter="forgot"')}
 <button class="btn big" style="width:100%;margin-top:14px" data-a="forgot" ${AU.busy?"disabled":""}>${AU.busy?"Chvíľu…":"Poslať odkaz"}</button>${auMsg()}</div>`});
/* požiadavky na silné heslo – kontrolujú sa počas písania (splnená = zelená ✓) */
const HESLO=[["aspoň 8 znakov",x=>x.length>=8],["veľké aj malé písmeno",x=>/[a-zá-ž]/.test(x)&&/[A-ZÁ-Ž]/.test(x)],["aspoň jednu číslicu",x=>/\d/.test(x)],["aspoň jeden symbol (napr. ! ? # @ .)",x=>/[^\p{L}\d\s]/u.test(x)]];
const silaHesla=x=>HESLO.filter(h=>h[1](x)).length+(x.length>=12?1:0); // 0 – 5
/* 2) REGISTRÁCIA v 3 krokoch. Zadané údaje sú medzi krokmi v REG – len v pamäti (heslo sa nikam neukladá),
   aby sa po Späť nič nestratilo. Pri Google/Facebooku účet vznikne už v 1. kroku → obPoOAuth otvorí krok 2 (p="oauth"). */
let REG={};
const REGP={ob_e:"em",ob_n:"n",ob_p:"pr",ob_u:"u",ob_a:"a",ob_h:"h",ob_w:"w",ob_cv:"cv",ob_kc:"kv"}; // políčko → kľúč v REG
root.addEventListener("input",e=>{if(e.target.id=="ob_h1")e.target.closest(".regc")?.classList.toggle("pis",!!e.target.value); // sila hesla len keď píše
 const k=REGP[e.target.id];if(k)REG[k]=e.target.value});
const regNad=(k,h)=>`<div class="regp" role="progressbar" aria-valuemin="1" aria-valuemax="3" aria-valuenow="${k}" aria-label="Krok ${k} z 3">${[1,2,3].map(i=>`<i class="${i<=k?"on":""}"></i>`).join("")}</div><h2 class="regh">${h}</h2>`;
const regVypln=()=>{for(const id in REGP){const e=$("#"+id);if(e&&REG[REGP[id]]!=null&&!e.value)e.value=REG[REGP[id]]}regUkaz()};

/* KOLIESKO ako v iOS (UIPickerView): stĺpce so scroll-snap, stred = pásik, položky sa zakrivujú (rotateX).
   koliesko(nadpis, [{L: hodnoty, v: index, u: jednotka}], hotovo(indexy)) – vloží sa do .phone, Hotovo zapíše hodnotu. */
function koliesko(nadpis,stlpce,hotovo){const ph=document.querySelector(".phone");if(!ph)return;const H=36;
 const el=document.createElement("div");el.className="kol";
 el.innerHTML=`<div class="kolb"></div><div class="kols" role="dialog" aria-label="${nadpis}"><div class="kolh"><b>${nadpis}</b><button type="button" class="kolok">Hotovo</button></div>
  <div class="kolw"><div class="kolpas"></div>${stlpce.map(c=>`<div class="kolc${c.uz?" uz":""}" tabindex="0">${c.L.map(x=>`<div>${x}</div>`).join("")}</div>${c.u?`<span class="kolu">${c.u}</span>`:""}`).join("")}</div></div>`;
 ph.appendChild(el);const C=[...el.querySelectorAll(".kolc")],ix=c=>Math.max(0,Math.min(c.children.length-1,Math.round(c.scrollTop/H)));
 const kresli=c=>{const t=c.scrollTop/H,i=Math.round(t);for(let j=Math.max(0,i-5);j<=Math.min(c.children.length-1,i+5);j++){const d=j-t,x=c.children[j];
  x.style.transform=`rotateX(${-d*20}deg) scale(${1-Math.min(Math.abs(d),3)*.04})`;x.style.opacity=Math.max(.15,1-Math.abs(d)*.3);x.classList.toggle("on",j==i)}};
 C.forEach((c,i)=>{c.scrollTop=stlpce[i].v*H;kresli(c);let p=ix(c),r=0;
  c.addEventListener("scroll",()=>{if(!r)r=requestAnimationFrame(()=>{r=0;kresli(c);const n=ix(c);if(n!=p){p=n;try{PL.Haptics?.selectionChanged?.()}catch(e){}}})});
  c.addEventListener("click",e=>{const d=e.target.closest(".kolc>div");if(d)c.scrollTo({top:[...c.children].indexOf(d)*H,behavior:"smooth"})});
  c.addEventListener("keydown",e=>{const k={ArrowUp:-1,ArrowDown:1}[e.key];if(k){e.preventDefault();c.scrollTo({top:(ix(c)+k)*H,behavior:"smooth"})}})});
 const zavri=()=>{el.classList.add("pr");setTimeout(()=>el.remove(),250)};
 el.querySelector(".kolb").onclick=zavri;el.querySelector(".kolok").onclick=()=>{hotovo(C.map(ix));zavri()};setTimeout(()=>C[0].focus({preventScroll:true}),50)}
const rozsah=(a,b,k=1)=>Array.from({length:Math.round((b-a)/k)+1},(_,i)=>a+i*k);
const kcalOd=()=>vypocet({w:+REG.w,h:+REG.h,a:+REG.a,z:REG.sex==1,c:REG.c??1,t:REG.t??1,tm:REG.tm??1}).kcal;
// hodnoty vyberané kolieskom: id skrytého políčka, jednotka, rozsah, desatinné miesto, predvolená hodnota
const KOL={a:{n:"Vek",id:"ob_a",u:"rokov",L:rozsah(10,100),d:()=>25},
 h:{n:"Výška",id:"ob_h",u:"cm",L:rozsah(120,230),d:()=>REG.sex==1?165:178},
 w:{n:"Váha",id:"ob_w",u:"kg",L:rozsah(30,250),des:1,d:()=>REG.sex==1?62:78},
 cv:{n:"Cieľová váha",id:"ob_cv",u:"kg",L:rozsah(30,250),des:1,d:()=>Math.round(+REG.w+(REG.c==0?-5:3))},
 kv:{n:"Denné kalórie",id:"ob_kc",u:"kcal",L:rozsah(1000,6000,50),d:kcalOd}};
// riadok s hodnotou: názov vľavo, hodnota vpravo (ťuk = koliesko), hodnota v skrytom políčku (číta ju ACT.reg2 / registr)
const obK=(k,rid="")=>`<button type="button" class="obr obk"${rid?` id="${rid}"`:""} data-a="regKol" data-i="${k}"><span>${KOL[k].n}</span><b id="${KOL[k].id}_v"></b><input type="hidden" id="${KOL[k].id}"></button>`;
const regTxt=(k,x)=>{const K=KOL[k];return K.des?kgT(x):k=="kv"?x.toLocaleString("sk-SK"):String(x)};
function regUkaz(){for(const k in KOL){const K=KOL[k],b=$("#"+K.id+"_v");if(!b)continue;const x=parseFloat(REG[k]);
 $("#"+K.id).value=x||"";b.textContent=x?regTxt(k,x)+" "+K.u:"Vybrať";b.classList.toggle("mu",!x)}}

const regDalej=v=>{S[tab].push({v,p:S[tab].at(-1).p,bt:"Späť"});render("push")};
// prepínač (segment) v registrácii: data-i="kľúč:hodnota" → REG[kľúč]
const regSeg=(k,L)=>`<span class="obf obsx">${L.map((n,i)=>`<button type="button" data-a="regSet" data-i="${k}:${i}">${n}</button>`).join("")}</span>`;

/* krok 1 – účet */
VIEWS.registr=()=>({t:"Registrácia",after:()=>{regVypln();if(REG.h1&&!$("#ob_h1").value){$("#ob_h1").value=$("#ob_h2").value=REG.h1;$("#ob_h1").dispatchEvent(new Event("input",{bubbles:true}))}},
 h:`<div class="regw">${regNad(1,"Vytvor si účet")}
 <div class="card regc">${socBtns()}<div class="ordiv"><span>alebo e-mailom</span></div>
  <div class="rgl">${obPole("ob_e","email","E-mail","email",'autocapitalize="none" spellcheck="false"')}
  ${obPole("ob_h1","password","Heslo","new-password")}
  ${obPole("ob_h2","password","Zopakuj heslo","new-password",'data-enter="reg1"')}</div>
  <div class="silah" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><div id="ob_hs" class="mu sm"></div>
  <ul class="hreq">${HESLO.map((h,i)=>`<li id="ob_r${i}">${h[0]}</li>`).join("")}</ul><div id="ob_hz" class="sm"></div>
  <button class="btn big" style="width:100%;margin-top:14px" data-a="reg1">Pokračovať</button></div>
 <p class="regdn">Už máš účet? <button class="lnk2" data-a="back">Prihlás sa</button></p></div>`});

/* krok 2 – osobné údaje (po Google/Facebooku predvyplnené meno); vek, výška a váha kolieskom */
VIEWS.reg2=p=>{const O=p=="oauth"&&AU.user,md=O?AU.user.user_metadata||{}:{};
 return{t:"Registrácia",after:()=>{regVypln();if(REG.sex!=null)ACT.obSex(REG.sex);if(!O||$("#ob_n").value)return;
  const c=(md.full_name||md.name||"").trim().split(/\s+/);$("#ob_n").value=REG.n=md.given_name||c[0]||"";$("#ob_p").value=REG.pr=md.family_name||c.slice(1).join(" ")},
 h:`<div class="regw">${regNad(2,"Osobné údaje")}<div class="grp obg">
  ${obR("Meno",obF("ob_n",'maxlength="30" autocomplete="given-name" placeholder="Zadať"'))}
  ${obR("Priezvisko",obF("ob_p",'maxlength="30" autocomplete="family-name" placeholder="Zadať"'))}
  ${obR("Prezývka",obF("ob_u",'maxlength="24" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="@prezývka"'))}</div>
 <div id="ob_uh" class="prezh"></div>
 <div class="grp obg">
  <div class="obr"><span>Pohlavie</span><span class="obf obsx"><button type="button" data-a="obSex" data-i="0">Muž</button><button type="button" data-a="obSex" data-i="1">Žena</button><input type="hidden" id="ob_s"></span></div>
  ${obK("a")}${obK("h")}${obK("w")}</div>
 <button class="btn big" style="width:100%;margin-top:6px" data-a="reg2">Pokračovať</button>
 ${O?`<p class="regdn"><button class="lnk2" data-a="obZrus">Prihlásiť sa iným účtom</button></p>`:""}</div>`}};

/* krok 3 – cieľ a denné kalórie (počítajú sa hneď pri každej zmene – regPrepocet) */
VIEWS.reg3=p=>({t:"Registrácia",after:()=>{regVypln();regPrepocet()},h:`<div class="regw">${regNad(3,"Tvoj cieľ")}
 <div class="rgo">${[["↘","Schudnúť"],["→","Udržať"],["↗","Nabrať"]].map(([z,n],i)=>`<button type="button" data-a="regSet" data-i="c:${i}"><b>${z}</b>${n}</button>`).join("")}</div>
 <div class="grp obg rgw">
  ${obK("cv","rg_cv")}
  <div class="obr" id="rg_tm"><span>Tempo</span>${regSeg("tm",["Pomaly","Stredne","Rýchlo"])}</div>
  <div class="obr"><span>Tréning</span>${regSeg("t",["1–2×","3–4×","5×+"])}</div></div>
 <div class="grp obg rgw rgk">
  <div class="rgmod">${regSeg("km",["Vypočítať za mňa","Zadám sám"])}</div>
  ${obK("kv","rg_kv")}
  <div id="rg_out" class="rgout" aria-live="polite"></div></div>
 <button class="btn big" style="width:100%;margin-top:6px" data-a="registr">${p=="oauth"?"Dokončiť registráciu":"Vytvoriť účet"}</button></div>`});

// tempo v kg za týždeň: schudnúť 0,25 / 0,5 / 0,75 (bezpečne do ~1 % váhy), nabrať 0,1 / 0,25 / 0,5 (svaly rastú pomaly)
const TEMPO=[[.25,.5,.75],[0,0,0],[.1,.25,.5]];
const kgT=x=>String(Math.round(x*100)/100).replace(".",",");
function regPrepocet(){if(!$("#rg_out"))return;regUkaz();const c=REG.c,km=REG.km??0,tm=REG.tm??1,w=+REG.w;
 document.querySelectorAll('[data-a="regSet"]').forEach(b=>{const [k,v]=b.dataset.i.split(":");b.classList.toggle("on",(REG[k]??({c:-1,km:0}[k]??1))==+v)});
 $("#rg_cv").hidden=$("#rg_tm").hidden=!(c==0||c==2);$("#rg_kv").hidden=km!=1;
 const o={w,h:+REG.h,a:+REG.a,z:REG.sex==1,c:c??1,t:REG.t??1,tm},rec=vypocet(o).kcal,kv=km==1&&+REG.kv>=1000&&+REG.kv<=6000?+REG.kv:0,g=vypocet({...o,kv});
 const cv=parseFloat(String(REG.cv||"").replace(",",".")),bmi=cv/((+REG.h/100)**2);let info="",zle=0;
 if(c==null)info="Vyber, čo chceš dosiahnuť";
 else if(c==1)info="Kalórie na udržanie tvojej váhy";
 else if(!cv)info="Zadaj cieľovú váhu";
 else if(c==0?cv>=w:cv<=w){info=`Cieľová váha má byť ${c==0?"nižšia":"vyššia"} ako teraz (${kgT(w)} kg)`;zle=1}
 else if(bmi<18.5){info=`${kgT(cv)} kg je pre tvoju výšku podváha (BMI ${kgT(Math.round(bmi*10)/10)}) – zvoľ vyššiu cieľovú váhu`;zle=1}
 else{const d=new Date(TD);d.setDate(d.getDate()+Math.ceil(Math.abs(cv-w)/TEMPO[c][tm]*7));
  info=`${c==0?"−":"+"}${kgT(TEMPO[c][tm])} kg týždenne · ${kgT(cv)} kg okolo ${d.getDate()}. ${d.getMonth()+1}. ${d.getFullYear()}`}
 $("#rg_out").innerHTML=c==null?`<div class="sm rgi">${info}</div>`:`<div class="rgkc"><b>${g.kcal.toLocaleString("sk-SK")}</b>kcal denne</div>
  <div class="rgm"><span><b>${g.p} g</b>bielkoviny</span><span><b>${g.c} g</b>sacharidy</span><span><b>${g.f} g</b>tuky</span></div>
  ${kv&&kv!=rec?`<div class="mu sm">Vypočítali by sme ${rec.toLocaleString("sk-SK")} kcal</div>`:""}<div class="sm rgi${zle?" zle":""}">${info}</div>`}

// kontrola hesla počas písania: pruhy sily, zoznam požiadaviek a zhoda oboch hesiel
root.addEventListener("input",e=>{const id=e.target.id;if(id!="ob_h1"&&id!="ob_h2")return;
 const a=$("#ob_h1").value,b=$("#ob_h2").value,f=silaHesla(a);
 HESLO.forEach((h,i)=>$("#ob_r"+i).classList.toggle("ok",h[1](a)));
 document.querySelectorAll(".silah i").forEach((x,i)=>x.className=i<f?["s1","s1","s2","s3","s4"][f-1]:"");
 setT("ob_hs",a?["Veľmi slabé heslo","Slabé heslo","Slabé heslo","Dobré heslo","Silné heslo","Veľmi silné heslo"][f]:"");
 const z=$("#ob_hz");z.textContent=b?(a==b?"✓ Heslá sa zhodujú":"✕ Heslá sa nezhodujú"):"";z.style.color=a==b?"var(--ok)":"var(--bad)"});

/* denné kalórie a makrá: bazálny metabolizmus (Mifflin-St Jeor) × aktivita ± tempo (1 kg tuku ≈ 7700 kcal),
   najmenej 1200 kcal (ženy) / 1500 kcal (muži); kv = vlastné kalórie (makrá sa dopočítajú z nich)
   c: 0 schudnúť, 1 udržať, 2 nabrať · t: 0 = 1–2×, 1 = 3–4×, 2 = 5× a viac týždenne · tm: tempo 0 – 2 (TEMPO) */
function vypocet({w,h,a,z,c=1,t=1,tm=1,kv=0}){const bmr=10*w+6.25*h-5*a+(z?-161:5),zm=c==1?0:(c==0?-1:1)*TEMPO[c][tm]*7700/7;
 const kcal=kv||Math.max(z?1200:1500,Math.round((bmr*[1.375,1.55,1.725][t]+zm)/50)*50);
 return MAKRA.rozdel({w,h,kcal})}   // bielkoviny, tuky a sacharidy podľa váhy a kalórií (makra.js)
/* fázy stravy (Nastavenia → Ciele a parametre): kalórie = TDEE ± % v rozsahu od–do (posuvník); makrá delí makra.js podľa váhy a kalórií
   Zdroje: Helms, Aragon & Fitschen 2014 (JISSN) · Garthe a kol. 2011 (IJSNEM) · Morton a kol. 2018 (BJSM) · Iraki a kol. 2019 (Sports) · Slater a kol. 2019 (Front Nutr) */
const FAZY=[
 {k:"acut",n:"Agresívny cut",c:0,od:-35,do:-25,df:-30,tm:"−1 až −1,5 % váhy týždenne"},
 {k:"cut",n:"Cut",c:0,od:-25,do:-10,df:-18,tm:"−0,5 až −1 % váhy týždenne"},
 {k:"udr",n:"Udržiavanie",c:1,od:-5,do:5,df:0,tm:"váha sa nemení"},
 {k:"lbulk",n:"Lean bulk",c:2,od:5,do:12,df:8,tm:"+0,25 až +0,5 % váhy týždenne"},
 {k:"bulk",n:"Bulk",c:2,od:12,do:20,df:15,tm:"+0,5 až +1 % váhy týždenne"}];
const fazaOf=k=>FAZY.find(f=>f.k==k);
// TDEE = BMR (Mifflin-St Jeor 1990) × aktivita
const tdeeOf=({w,h,a,z,t=1})=>(10*w+6.25*h-5*a+(z?-161:5))*[1.375,1.55,1.725][t];
// fáza → kalórie a makrá; kgT = očakávaná zmena váhy za týždeň
function fazaVypocet({w,h,a,z,t=1,fz,fp,kv=0}){const F=fazaOf(fz),pct=Math.max(F.od,Math.min(F.do,fp??F.df)),T=tdeeOf({w,h,a,z,t});
 const kcal=kv||Math.max(z?1200:1500,Math.round(T*(1+pct/100)/50)*50);
 return{...MAKRA.rozdel({w,h,kcal}),tdee:Math.round(T),pct,kgT:(kcal-T)*7/7700}}
// vláknina, cukor, soľ, kofeín, minerály, vitamíny a voda podľa váhy, kalórií, veku a pohlavia
function cieleMikro(kcal){const{voda,...m}=MAKRA.mikro({w:+DB.wt.at(-1)[1],a:+DB.me.age||25,z:DB.me.sex=="z",kcal,akt:DB.me.akt??1});Object.assign(DB.g2,m);DB.waterGoal=voda}
/* denné ciele v appke z DB.me (faza + fazaP, alebo staršie ciel/tempo; akt, kcalV = vlastné kalórie) + pitný režim a kofeín */
function ciele(){const w=+DB.wt.at(-1)[1],a=DB.me.age,z=DB.me.sex=="z";
 const g=fazaOf(DB.me.faza)?fazaVypocet({w,h:DB.me.h,a,z,t:DB.me.akt??1,fz:DB.me.faza,fp:DB.me.fazaP,kv:DB.me.kcalV||0}):vypocet({w,h:DB.me.h,a,z,c:DB.me.ciel??1,t:DB.me.akt??1,tm:DB.me.tempo??1,kv:DB.me.kcalV||0}),{kcal,p}=g;
 Object.assign(DB.goal,{kcal,p,c:g.c,f:g.f});cieleMikro(kcal);DB.glass=250;return{kcal,p}}

Object.assign(ACT,{
 // krok 1: e-mail a heslo (účet vznikne až po 3. kroku)
 reg1:()=>{const em=val("ob_e").trim().toLowerCase(),h1=$("#ob_h1").value,h2=$("#ob_h2").value;
  if(!/^\S+@\S+\.\S+$/.test(em))return toast("Zadaj platný e-mail");
  const ch=HESLO.find(x=>!x[1](h1));if(ch)return toast("Heslo musí mať "+ch[0]);
  if(h1!==h2)return toast("Heslá sa nezhodujú");
  Object.assign(REG,{em,h1,oauth:0});regDalej("reg2")},
 // krok 2: osobné údaje
 reg2:async()=>{const n=val("ob_n").trim(),pr=val("ob_p").trim(),u=nrm(val("ob_u").trim()).replace(/^@/,""),a=num("ob_a"),h=num("ob_h"),w=num("ob_w");
  if(!n)return toast("Napíš svoje meno");if(!pr)return toast("Napíš svoje priezvisko");
  if(!/^[a-z0-9._]{3,24}$/.test(u))return toast("Prezývka: 3 – 24 znakov, len písmená bez diakritiky, čísla, bodka a podčiarkovník");
  const k=await prezKontrola("ob_u");if(k&&!k.volna)return toast("Táto prezývka je obsadená – vyber si inú"); // bez internetu k = null
  if(!val("ob_s"))return toast("Vyber pohlavie");
  if(!(a>=10&&a<=100))return toast("Vyber vek");
  if(!(h>=120&&h<=230))return toast("Vyber výšku");if(!(w>=30&&w<=250))return toast("Vyber váhu");
  Object.assign(REG,{n,pr,u,a,h,w,sex:+val("ob_s")});if(S[tab].at(-1).p=="oauth")REG.oauth=1;regDalej("reg3")},
 // koliesko pre vek, výšku, váhu, cieľovú váhu a kalórie (KOL)
 regKol:k=>{const K=KOL[k];if(!K)return;let x=parseFloat(REG[k])||K.d();x=Math.min(K.L.at(-1),Math.max(K.L[0],x));
  const cel=K.des?Math.floor(x+1e-9):x,i0=Math.max(0,K.L.findIndex(v=>v>=cel));
  const St=[{L:K.L,v:i0,u:K.des?"":K.u}];if(K.des)St.push({L:rozsah(0,9).map(d=>","+d),v:Math.round((x-cel)*10)%10,u:K.u,uz:1});
  koliesko(K.n,St,([a,b])=>{REG[k]=String(K.L[a]+(K.des?b/10:0));if(k=="w")delete REG.cv;regUkaz();regPrepocet()})},
 // krok 3: prepínače cieľa, tempa, tréningov a režimu kalórií
 regSet:x=>{const [k,v]=x.split(":");REG[k]=+v;
  if(k=="c"&&v!="1"&&!REG.cv){REG.cv=String(Math.round(+REG.w+(v=="0"?-5:3)))}
  if(k=="km"&&v=="1"&&!REG.kv){REG.kv=String(kcalOd())}
  regPrepocet()},
 // krok 3 → vytvorenie účtu (e-mail) alebo doplnenie údajov k účtu z Google/Facebooku
 registr:async()=>{const R=REG,{n,pr,u,a,h,w}=R,z=R.sex==1,c=R.c,cv=parseFloat(String(R.cv||"").replace(",","."));
  if(!n||!w)return toast("Doplň osobné údaje"),popN(1);
  if(c==null)return toast("Vyber, či chceš schudnúť, udržať váhu alebo nabrať");
  if(c!=1&&!(cv>=30&&cv<=250))return toast("Zadaj cieľovú váhu v kg");
  if(c==0&&cv>=w||c==2&&cv<=w)return toast(`Cieľová váha má byť ${c==0?"nižšia":"vyššia"} ako tvoja váha teraz`);
  if(c!=1&&cv/((h/100)**2)<18.5)return toast("Táto cieľová váha je pre tvoju výšku podváha – zvoľ vyššiu");
  const kv=R.km==1?+R.kv:0;if(R.km==1&&!(kv>=1000&&kv<=6000))return toast("Zadaj denné kalórie (1000 – 6000 kcal)");
  const ciel={ciel:c,akt:R.t??1,tempo:R.tm??1,cvaha:c==1?w:cv,kcalV:kv};
  const prof={full_name:n+" "+pr,user:u,age:a,h,w,sex:z?"z":"m",...ciel};
  if(R.oauth){ // po Google/Facebooku: účet už je, len k nemu uložíme údaje (pri ďalšom prihlásení sa načítajú – obProfil)
   if(!AU.user)return toast("Prihlásenie vypršalo – prihlás sa znova"),ACT.obZrus();
   const r=await SB.auth.updateUser({data:prof});if(r.error)return toast(AUERR(r.error));
   DB.ucet={email:AU.user.email||"",user:u,p:AU.user.app_metadata?.provider,od:ISO};localStorage.removeItem(OAK)}
  else{if(!R.em||!R.h1)return toast("Zadaj e-mail a heslo"),S[tab].splice(1),S[tab].push({v:"registr",bt:"Prihlásenie"}),render();
   // účet: Supabase (ak je nastavený), inak len v tomto telefóne – uložíme soľ a odtlačok hesla, nie heslo
   if(SB){const r=await SB.auth.signUp({email:R.em,password:R.h1,options:{data:prof,emailRedirectTo:back()}});
    if(r.error)return toast(AUERR(r.error))}
   const sol=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,"0")).join("");
   DB.ucet={email:R.em,user:u,sol,hash:odtlacok(sol,R.h1),od:ISO}}
  REG={};ST.prihl=true;
  // prázdna história – objekty len vyprázdnime (vedú na ne odkazy)
  const vcera=new Date(TD);vcera.setDate(vcera.getDate()-1),cele=n+" "+pr;
  const ini=(n[0]+pr[0]).toUpperCase(),kod="NXS-"+String(Math.floor(1e4+Math.random()*9e4))+"-"+ini;
  Object.assign(DB.me,{name:cele,fn:n,user:u,age:a,h,sex:z?"z":"m",...ciel,
   plan:"Bez permanentky",until:isoOf(vcera),code:kod,qk:"",streak:0,note:"",img:"",gym:false});
  Object.assign(DB.members[0],{0:cele,1:"Bez permanentky",2:isoOf(vcera),3:false,4:kod});
  prazdnaHistoria();prazdneTreningy();
  for(const m in DB.fm)DB.fm[m]=[];
  DB.supps.length=0;DB.cards.length=0;DB.act.length=0;DB.wt.length=0;DB.wt.push([datTxt(ISO),f1(w),0,null,ISO]);DB.tren=[];
  DB.freq.fill(0);DB.water=0;DB.ton0=0;DB.wo=null;Object.assign(DB.cnt,{ai:0,vstupy:0,ranne:0});
  DB.demo=false;DB.od=ISO;ST.watch=false;ST.wallet=false;
  const g=ciele();
  vitajKoniec();setTimeout(()=>toast(`Účet vytvorený, ${n}! Denný cieľ: ${g.kcal} kcal · ${g.p} g bielkovín · ${DB.waterGoal} ml vody`),400)},
 /* prihlásenie: Supabase (e-mail + heslo), inak účet uložený v tomto telefóne (e-mail alebo prezývka) */
 obLogin:async()=>{const id=val("li_e").trim().toLowerCase().replace(/^@/,""),pw=$("#li_p").value;
  if(!id)return toast("Napíš e-mail alebo prezývku");if(!pw)return toast("Napíš heslo");
  if(SB){if(!id.includes("@"))return toast("Prihlás sa e-mailom");
   const r=await SB.auth.signInWithPassword({email:id,password:pw});if(r.error)return toast(AUERR(r.error));
   const m=r.data.user?.user_metadata||{};if(DB.ucet?.email!=id&&m.age)obProfil(m,id);ST.prihl=true;return obHotovo()}
  const U=DB.ucet;
  if(!U)return toast("V tomto telefóne zatiaľ nie je žiadny účet – zaregistruj sa");
  if(id!=U.email&&id!=U.user)return toast("Účet s týmto e-mailom alebo prezývkou sme nenašli");
  if(!U.hash)return toast(`Tento účet sa prihlasuje cez ${PROV[U.p]||U.p} – ťukni na tlačidlo ${PROV[U.p]||U.p} vyššie`);
  if(odtlacok(U.sol,pw)!==U.hash)return toast("Nesprávne heslo");
  ST.prihl=true;obHotovo()},
 obZabud:()=>{if(!SB)return toast("Účet je uložený len v tomto telefóne – heslo sa nedá poslať e-mailom");
  const e=val("li_e").trim();AU.f.lem=e.includes("@")?e:"";AU.err=AU.msg="";S.home.push({v:"zabud",bt:"Prihlásenie"});render("push")},
 // odhlásenie (účet v telefóne): údaje ostanú, appka ukáže Prihlásenie
 obOut:()=>{if(!confirm("Naozaj sa chceš odhlásiť?"))return;if(SB&&AU.user)SB.auth.signOut();ST.prihl=false;window.ONB=true;document.documentElement.classList.add("onb");
  for(const k in S)S[k].length=1;S.home[0]={v:"vitaj"};tab="home";render()},
 /* Google / Facebook cez Supabase: web = presmerovanie tam a späť (ucet.js detectSessionInUrl),
    natívna appka = systémový prehliadač (Google nepustí prihlásenie vo vnútri appky) a návrat odkazom sk.nexus.fitness://login */
 obSoc:async k=>{const n={apple:"Apple",google:"Google",facebook:"Facebook"}[k];
  if(k=="apple")return toast("Prihlásenie cez Apple pripravujeme – zatiaľ sa prihlás e-mailom, cez Google alebo Facebook");
  if(!SB)return toast(`Prihlásenie cez ${n} ešte nie je zapnuté – zatiaľ sa prihlás e-mailom`); // chýba nastavenie Supabase (supabase/NAVOD.md)
  // je Google/Facebook v Supabase zapnutý? (inak by presmerovanie skončilo na chybovej stránke) – bez internetu skúsime aj tak
  const zap=await fetch(CFG.url+"/auth/v1/settings",{headers:{apikey:CFG.key}}).then(r=>r.json()).then(s=>s.external?.[k]).catch(()=>null);
  if(zap===false)return toast(`Prihlásenie cez ${n} ešte nie je zapnuté v Supabase (návod: supabase/NAVOD.md) – zatiaľ sa prihlás e-mailom`);
  localStorage.setItem(OAK,k);uloz(); // po návrate appka vie, že pokračuje prihlásenie
  // Google: prompt=select_account → Google vždy ukáže výber účtu (inak potichu použije účet prihlásený v prehliadači)
  const qp=k=="google"?{queryParams:{prompt:"select_account"}}:{};
  const r=await SB.auth.signInWithOAuth({provider:k,options:OAUTH?{redirectTo:back(),...qp}:{redirectTo:"sk.nexus.fitness://login",skipBrowserRedirect:true,...qp}});
  if(r.error){localStorage.removeItem(OAK);return toast(AUERR(r.error))}
  if(!OAUTH)PL.Browser?PL.Browser.open({url:r.data.url}):window.open(r.data.url,"_system")},
 // registrácia: pohlavie = prepínač Muž | Žena (hodnota v skrytom políčku ob_s – číta ju ACT.registr)
 obSex:i=>{$("#ob_s").value=i;REG.sex=+i;document.querySelectorAll(".obsx button").forEach(b=>b.classList.toggle("on",b.dataset.i==i))},
 // „Prihlásiť sa iným účtom“ pri dokončovaní registrácie
 obZrus:()=>{REG={};localStorage.removeItem(OAK);SB?.auth.signOut();S.home.length=0;S.home.push({v:"vitaj"});render()},
 vitajDemo:()=>{DB.demo=true;vitajKoniec();if(!STARE)toast("Ukážkové údaje – vlastné si nastavíš v Nastavenia → Vzhľad a jazyk → Vymazať dáta v telefóne")},
 // Nastavenia → Ciele a parametre: nový cieľ a aktivita → prepočítať kalórie, makrá, vodu a kofeín
 ciele:()=>{if($("#gl_c"))DB.me.ciel=+val("gl_c");DB.me.akt=+val("gl_t");if($("#gl_m"))DB.me.tempo=+val("gl_m");DB.me.kcalV=0;const g=ciele();render();toast(`Nový denný cieľ: ${g.kcal} kcal · ${g.p} g bielkovín`)}});
// nový účet nezačína s cudzími údajmi: bez histórie, bez tréningov aj splitov – vytvorí si ich sám, cez AI alebo ich prenesie z inej appky
function prazdnaHistoria(){for(const k of ["log","sess","prev","rek","done","skip","plan","wks"])for(const x in DB[k])delete DB[k][x];}
function prazdneTreningy(){for(const k of ["ex","exc","extra"])for(const x in DB[k])delete DB[k][x];
 DB.splity=[];DB.spA="";DB.spV=2;Object.assign(DB.rut,{on:false,start:ISO,days:[]})} // spV = starý týždenný plán sa už na split nepremení
/* odtlačok hesla: 2000× HMAC-SHA256 (pomalé hádanie hesla), soľ = náhodné bajty uložené pri účte */
function odtlacok(sol,heslo){let x=heslo;for(let i=0;i<2000;i++)x=[...hmac(sol,x)].map(b=>b.toString(16).padStart(2,"0")).join("");return x}
// po prihlásení na novom telefóne (Supabase): profil z údajov pri registrácii
function obProfil(m,em){if(DB.demo!==false){prazdnaHistoria();prazdneTreningy()} // v telefóne boli len ukážkové údaje
 const [fn]=(m.full_name||"").split(" ");Object.assign(DB.me,{name:m.full_name||"",fn,user:m.user||"",age:m.age,h:m.h,sex:m.sex||"m",
 ciel:m.ciel??1,akt:m.akt??1,tempo:m.tempo??1,cvaha:m.cvaha||m.w,kcalV:m.kcalV||0});
 DB.wt.length=0;DB.wt.push([datTxt(ISO),f1(m.w),0,null,ISO]);DB.demo=false;DB.od=ISO;ciele()}
// po prihlásení: appka s údajmi z tohto telefónu (ukážkové dáta z data.js sa nepoužijú)
function obHotovo(){if(DB.demo!==false){prazdnaHistoria();prazdneTreningy();DB.demo=false}vitajKoniec();setTimeout(()=>toast("Vitaj späť, "+(DB.me.fn||DB.me.name||"")+"!"),400)}
/* návrat z Google/Facebooku (volá ucet.js po prihlásení): známy účet → rovno appka, nový → dokončiť registráciu */
function obPoOAuth(u){if(!u||!localStorage.getItem(OAK)||u.app_metadata?.provider=="email")return;
 const m=u.user_metadata||{};
 if(m.age&&m.user){localStorage.removeItem(OAK);if(DB.ucet?.email!=u.email)obProfil(m,u.email);
  DB.ucet={email:u.email||"",user:m.user,p:u.app_metadata?.provider,od:DB.ucet?.od||ISO};ST.prihl=true;return obHotovo()}
 if(S.home.at(-1)?.p=="oauth")return; // už dopĺňa údaje (krok 2 alebo 3)
 REG={oauth:1};window.ONB=true;document.documentElement.classList.add("onb");tab="home";S.home.length=0;S.home.push({v:"vitaj"},{v:"reg2",p:"oauth",bt:"Prihlásenie"});render()}
// natívna appka: prehliadač sa vráti odkazom sk.nexus.fitness://login?code=… → kód vymeníme za prihlásenie
PL.App?.addListener("appUrlOpen",async e=>{if(!SB||!/^sk\.nexus\.fitness:\/\/login/.test(e.url||""))return;PL.Browser?.close().catch(()=>{});
 const q=new URL(e.url.replace(/^[^:]+:\/\//,"https://x/")).searchParams;
 if(q.get("error"))return toast(q.get("error_description")||"Prihlásenie sa nepodarilo");
 const r=q.get("code")&&await SB.auth.exchangeCodeForSession(q.get("code"));if(r?.error)toast(AUERR(r.error))});
function vitajKoniec(){window.ONB=false;document.documentElement.classList.remove("onb");for(const k in S)S[k].length=1;S.home[0]={v:"home"};tab="home";render();uloz();socWho="";socStart()} // profil (meno, prezývka) poslať aj vtedy, keď sociál už bežal

/* návrat z e-mailu „zabudnuté heslo“: odkaz nesie prihlasovacie tokeny (OBN z ucet.js) → rovno obrazovka „Nové heslo“.
   Funguje aj v inom prehliadači, než v ktorom si o odkaz požiadal (iPhone otvorí Safari, nie appku z plochy). */
if(OBN&&SB){window.ONB=true;document.documentElement.classList.add("onb");S.home.length=0;S.home.push({v:"vitaj"},{v:"zabud",bt:"Prihlásenie"});
 const zly=()=>{AU.err="Odkaz už neplatí – pošli si nový.";if(mode=="app")render()};
 if(!OBN.get("access_token"))zly();
 else SB.auth.setSession({access_token:OBN.get("access_token"),refresh_token:OBN.get("refresh_token")}).then(r=>{
  if(r.error)return zly();AU.err="";AU.obn=true;S.home[1]={v:"pwd",p:"reset",bt:"Prihlásenie"};render()},zly)}
// heslo zmenené → dokončiť prihlásenie ako po obLogin (údaje z účtu stiahne cloud.js)
function obNoveHeslo(){AU.obn=false;const u=AU.user,m=u?.user_metadata||{};if(u&&DB.ucet?.email!=u.email&&m.age)obProfil(m,u.email);
 ST.prihl=true;obHotovo();if(u)clPrihlaseny(u)}
