/* ============================================================
   PRVÉ SPUSTENIE – Prihlásenie a Registrácia
   1) obrazovka „vitaj“ = Prihlásenie: e-mail alebo prezývka + heslo, tlačidlá Apple / Google / Facebook,
      dole „Ešte nemáš účet? Zaregistruj sa“. Google a Facebook idú cez Supabase (OAuth): web presmeruje
      na Google/Facebook a späť, natívna appka otvorí prehliadač a vráti sa odkazom sk.nexus.fitness://login.
      Nový účet z Google/Facebooku ešte doplní telo a prezývku (registrácia bez hesla, p="oauth").
      Apple zatiaľ nie (potrebuje platený Apple Developer účet).
   2) obrazovka „registr“ = Registrácia: meno, priezvisko, prezývka, e-mail, pohlavie, vek, výška, váha,
      silné heslo (kontrola počas písania) a jeho zopakovanie.
   Účet: keď je nastavený Supabase (src/config.js), registrácia a prihlásenie idú cez Supabase Auth.
   Kým nie je, účet sa uloží len v tomto telefóne (DB.ucet) – heslo nikdy v čitateľnej podobe,
   len odtlačok: 2000× HMAC-SHA256 s náhodnou soľou (funkcia hmac z vstup.js).
   Nový používateľ nezačína s vymyslenými údajmi (Marek), ale zadá meno, vek, výšku a váhu.
   Appka z nich vypočíta denné kalórie (Mifflin-St Jeor × aktivita ± cieľ), makrá, pitný režim
   a limit kofeínu a začne s prázdnou históriou (DB.demo=false).
   Tlačidlo „ukážkové údaje“ nechá vymyslené údaje – na prezentáciu appky (SOČ).
   Načíta sa po native.js (KEY, load) a pred main.js (prvé vykreslenie).
   ============================================================ */
// nová inštalácia → najprv úvod (kým nie je hotový, sociál nič neposiela); ?demo v adrese = rovno ukážkové údaje (prezentácia)
// staršia verzia appky (uložené dáta bez DB.demo) = ukážkové údaje → úvod ukážeme aj jej, s možnosťou dáta ponechať
const STARE=(()=>{try{const d=JSON.parse(localStorage.getItem(KEY));return !!d&&d.DB?.demo===undefined}catch(e){return false}})();
const OAK="nexus.oauth"; // rozbehnuté prihlásenie cez Google/Facebook (hodnota = google | facebook) – prežije presmerovanie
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
  ${obPole("li_e","text","E-mail alebo prezývka","username",'autocapitalize="none" spellcheck="false"')}
  ${obPole("li_p","password","Heslo","current-password",'data-enter="obLogin"')}
  <button class="btn big" style="width:100%;margin-top:14px" data-a="obLogin">Prihlásiť sa</button></div>
 <p style="text-align:center;margin:18px 0 0">Ešte nemáš účet? <button class="lnk2" style="color:var(--ac);font-weight:700" data-a="go" data-v="registr">Zaregistruj sa</button></p>
 ${STARE?`<button class="lnk2" style="display:block;margin:22px auto 8px;text-decoration:underline" data-a="vitajDemo">Ponechať doterajšie údaje v telefóne</button>`:""}</div>`}); // ukážkové údaje už len cez ?demo v adrese (prezentácia)
/* požiadavky na silné heslo – kontrolujú sa počas písania (splnená = zelená ✓) */
const HESLO=[["aspoň 8 znakov",x=>x.length>=8],["veľké aj malé písmeno",x=>/[a-zá-ž]/.test(x)&&/[A-ZÁ-Ž]/.test(x)],["aspoň jednu číslicu",x=>/\d/.test(x)],["aspoň jeden symbol (napr. ! ? # @ .)",x=>/[^\p{L}\d\s]/u.test(x)]];
const silaHesla=x=>HESLO.filter(h=>h[1](x)).length+(x.length>=12?1:0); // 0 – 5
/* 2) REGISTRÁCIA – údaje o tebe (kalórie, makrá) + e-mail a heslo */
VIEWS.registr=p=>{const O=p=="oauth"&&AU.user,md=O?AU.user.user_metadata||{}:{},cez=O?PROV[AU.user.app_metadata?.provider]||"":"";
 return{t:"Registrácia",after:()=>{if(!O||$("#ob_n").value)return; // meno z Google/Facebooku predvyplníme
  const c=(md.full_name||md.name||"").trim().split(/\s+/);$("#ob_n").value=md.given_name||c[0]||"";$("#ob_p").value=md.family_name||c.slice(1).join(" ")},
 h:`<div class="grp obg">
  ${obR("Meno",obF("ob_n",'maxlength="30" autocomplete="given-name"'))}
  ${obR("Priezvisko",obF("ob_p",'maxlength="30" autocomplete="family-name"'))}
  ${obR("Prezývka",obF("ob_u",'maxlength="24" autocomplete="username" autocapitalize="none" spellcheck="false"',"","@"))}</div>
 <div id="ob_uh" class="prezh"></div>
 <div class="grp obg">
  <div class="obr"><span>Pohlavie</span><span class="obf obsx"><button type="button" data-a="obSex" data-i="0">Muž</button><button type="button" data-a="obSex" data-i="1">Žena</button><input type="hidden" id="ob_s"></span></div>
  ${obR("Vek",obF("ob_a",OBC,"rokov"))}
  ${obR("Výška",obF("ob_h",OBC,"cm"))}
  ${obR("Váha",obF("ob_w",OBC.replace("numeric","decimal")+' step=".1"',"kg"))}</div>
 <p class="mu sm" style="margin:6px 4px 0">Cieľ (schudnúť, udržať, nabrať) a koľkokrát týždenne trénuješ nastavíš neskôr v Nastavenia → Ciele a parametre.</p>
 ${O?`<div class="lab">Účet</div><div class="grp"><div class="rw"><span style="flex:1">${esc(cez)}</span><span class="mu">${esc(AU.user.email||"")}</span></div></div>`:`<div class="lab">Prihlasovacie údaje</div><div class="card" style="padding:4px 16px 16px">
  ${obPole("ob_e","email","E-mail","email",'autocapitalize="none" spellcheck="false"')}
  ${obPole("ob_h1","password","Vytvor si heslo","new-password")}
  <div class="silah" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div><div id="ob_hs" class="mu sm" style="margin-top:4px"></div>
  <ul class="hreq">${HESLO.map((h,i)=>`<li id="ob_r${i}">${h[0]}</li>`).join("")}</ul>
  ${obPole("ob_h2","password","Zopakuj heslo","new-password",'data-enter="registr"')}<div id="ob_hz" class="sm" style="margin-top:6px;min-height:18px"></div></div>`}
 <button class="btn big" style="width:100%;margin-top:16px" data-a="registr">${O?"Dokončiť registráciu":"Vytvoriť účet"}</button>
 ${O?`<p style="text-align:center;margin:16px 0 4px"><button class="lnk2" style="color:var(--ac);font-weight:700" data-a="obZrus">Prihlásiť sa iným účtom</button></p>`
  :`<p style="text-align:center;margin:16px 0 4px">Už máš účet? <button class="lnk2" style="color:var(--ac);font-weight:700" data-a="back">Prihlás sa</button></p>`}`}};
// kontrola hesla počas písania: pruhy sily, zoznam požiadaviek a zhoda oboch hesiel
root.addEventListener("input",e=>{const id=e.target.id;if(id!="ob_h1"&&id!="ob_h2")return;
 const a=$("#ob_h1").value,b=$("#ob_h2").value,f=silaHesla(a);
 HESLO.forEach((h,i)=>$("#ob_r"+i).classList.toggle("ok",h[1](a)));
 document.querySelectorAll(".silah i").forEach((x,i)=>x.className=i<f?["s1","s1","s2","s3","s4"][f-1]:"");
 setT("ob_hs",a?["Veľmi slabé heslo","Slabé heslo","Slabé heslo","Dobré heslo","Silné heslo","Veľmi silné heslo"][f]:"");
 const z=$("#ob_hz");z.textContent=b?(a==b?"✓ Heslá sa zhodujú":"✕ Heslá sa nezhodujú"):"";z.style.color=a==b?"var(--ok)":"var(--bad)"});

/* denné ciele z tela a cieľa: bazálny metabolizmus (Mifflin-St Jeor) × aktivita, potom cieľ (−400 kcal / 0 / +300 kcal)
   DB.me.ciel: 0 schudnúť, 1 udržať, 2 nabrať · DB.me.akt: 0 = 1–2×, 1 = 3–4×, 2 = 5× a viac týždenne */
function ciele(){const w=+DB.wt.at(-1)[1],a=DB.me.age,h=DB.me.h,z=DB.me.sex=="z",c=DB.me.ciel??1,t=DB.me.akt??1;
 const bmr=10*w+6.25*h-5*a+(z?-161:5),kcal=Math.round((bmr*[1.375,1.55,1.725][t]+[-400,0,300][c])/50)*50;
 const p=Math.round(w*(c==0?2.2:2)),f=Math.round(kcal*.25/9),s=Math.max(0,Math.round((kcal-p*4-f*9)/4));
 Object.assign(DB.goal,{kcal,p,c:s,f});Object.assign(DB.g2,{fi:z?25:30,su:50,sa:5,caf:a<18?Math.round(3*w/10)*10:400});
 DB.waterGoal=Math.round(w*35/250)*250;DB.glass=250;return{kcal,p}}

Object.assign(ACT,{
 registr:async()=>{const n=val("ob_n").trim(),pr=val("ob_p").trim(),u=nrm(val("ob_u").trim()).replace(/^@/,""),a=num("ob_a"),h=num("ob_h"),w=num("ob_w"),z=val("ob_s")=="1";
  if(!n)return toast("Napíš svoje meno");if(!pr)return toast("Napíš svoje priezvisko");
  if(!/^[a-z0-9._]{3,24}$/.test(u))return toast("Prezývka: 3 – 24 znakov, len písmená bez diakritiky, čísla, bodka a podčiarkovník");
  const k=await prezKontrola("ob_u");if(k&&!k.volna)return toast("Táto prezývka je obsadená – vyber si inú"); // bez internetu k = null
  if(!val("ob_s"))return toast("Vyber pohlavie");
  if(!(a>=10&&a<=100))return toast("Zadaj vek (10 – 100 rokov)");
  if(!(h>=120&&h<=230))return toast("Zadaj výšku v cm (120 – 230)");if(!(w>=30&&w<=250))return toast("Zadaj váhu v kg (30 – 250)");
  const prof={full_name:n+" "+pr,user:u,age:a,h,w,sex:z?"z":"m"};
  if(!$("#ob_e")){ // po Google/Facebooku: účet už je, len k nemu uložíme údaje (pri ďalšom prihlásení sa načítajú – obProfil)
   const r=await SB.auth.updateUser({data:prof});if(r.error)return toast(AUERR(r.error));
   DB.ucet={email:AU.user.email||"",user:u,p:AU.user.app_metadata?.provider,od:ISO};localStorage.removeItem(OAK)}
  else{const em=val("ob_e").trim().toLowerCase(),h1=$("#ob_h1").value,h2=$("#ob_h2").value;
  if(!/^\S+@\S+\.\S+$/.test(em))return toast("Zadaj platný e-mail");
  const chyba=HESLO.find(x=>!x[1](h1));if(chyba)return toast("Heslo musí mať "+chyba[0]);
  if(h1!==h2)return toast("Heslá sa nezhodujú");
  // účet: Supabase (ak je nastavený), inak len v tomto telefóne – uložíme soľ a odtlačok hesla, nie heslo
  if(SB){const r=await SB.auth.signUp({email:em,password:h1,options:{data:prof,emailRedirectTo:back()}});
   if(r.error)return toast(AUERR(r.error))}
  const sol=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,"0")).join("");
  DB.ucet={email:em,user:u,sol,hash:odtlacok(sol,h1),od:ISO}}
  ST.prihl=true;
  // prázdna história – objekty len vyprázdnime (vedú na ne odkazy)
  const vcera=new Date(TD);vcera.setDate(vcera.getDate()-1),cele=n+" "+pr;
  const ini=(n[0]+pr[0]).toUpperCase(),kod="NXS-"+String(Math.floor(1e4+Math.random()*9e4))+"-"+ini;
  Object.assign(DB.me,{name:cele,fn:n,user:u,age:a,h,sex:z?"z":"m",ciel:1,akt:1,
   plan:"Bez permanentky",until:isoOf(vcera),code:kod,qk:"",streak:0,note:"",img:"",gym:false});
  Object.assign(DB.members[0],{0:cele,1:"Bez permanentky",2:isoOf(vcera),3:false,4:kod});
  for(const k of ["log","sess","prev","done","skip","plan","wks"])for(const x in DB[k])delete DB[k][x];
  for(const m in DB.fm)DB.fm[m]=[];
  DB.supps.length=0;DB.cards.length=0;DB.act.length=0;DB.wt.length=0;DB.wt.push([TD.getDate()+"."+(TD.getMonth()+1)+".",f1(w),0]);
  DB.freq.fill(0);DB.water=0;DB.ton0=0;DB.wo=null;Object.assign(DB.cnt,{ai:0,vstupy:0,ranne:0});
  DB.demo=false;DB.od=ISO;ST.watch=false;ST.wallet=false;
  const g=ciele(); // zatiaľ „udržať váhu“ a 3–4× týždenne – zmení sa v Nastaveniach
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
  localStorage.setItem(OAK,k);save(); // po návrate appka vie, že pokračuje prihlásenie
  const r=await SB.auth.signInWithOAuth({provider:k,options:OAUTH?{redirectTo:back()}:{redirectTo:"sk.nexus.fitness://login",skipBrowserRedirect:true}});
  if(r.error){localStorage.removeItem(OAK);return toast(AUERR(r.error))}
  if(!OAUTH)PL.Browser?PL.Browser.open({url:r.data.url}):window.open(r.data.url,"_system")},
 // registrácia: pohlavie = prepínač Muž | Žena (hodnota v skrytom políčku ob_s – číta ju ACT.registr)
 obSex:i=>{$("#ob_s").value=i;document.querySelectorAll(".obsx button").forEach(b=>b.classList.toggle("on",b.dataset.i==i))},
 // „Prihlásiť sa iným účtom“ pri dokončovaní registrácie
 obZrus:()=>{localStorage.removeItem(OAK);SB?.auth.signOut();S.home.length=0;S.home.push({v:"vitaj"});render()},
 vitajDemo:()=>{DB.demo=true;vitajKoniec();if(!STARE)toast("Ukážkové údaje – vlastné si nastavíš v Nastavenia → Vzhľad a jazyk → Vymazať dáta v telefóne")},
 // Nastavenia → Ciele a parametre: nový cieľ a aktivita → prepočítať kalórie, makrá, vodu a kofeín
 ciele:()=>{DB.me.ciel=+val("gl_c");DB.me.akt=+val("gl_t");const g=ciele();render();toast(`Nový denný cieľ: ${g.kcal} kcal · ${g.p} g bielkovín`)}});
/* odtlačok hesla: 2000× HMAC-SHA256 (pomalé hádanie hesla), soľ = náhodné bajty uložené pri účte */
function odtlacok(sol,heslo){let x=heslo;for(let i=0;i<2000;i++)x=[...hmac(sol,x)].map(b=>b.toString(16).padStart(2,"0")).join("");return x}
// po prihlásení na novom telefóne (Supabase): profil z údajov pri registrácii
function obProfil(m,em){const [fn]=(m.full_name||"").split(" ");Object.assign(DB.me,{name:m.full_name||"",fn,user:m.user||"",age:m.age,h:m.h,sex:m.sex||"m"});
 DB.wt.length=0;DB.wt.push([TD.getDate()+"."+(TD.getMonth()+1)+".",f1(m.w),0]);DB.demo=false;DB.od=ISO;ciele()}
// po prihlásení: appka s údajmi z tohto telefónu (ukážkové dáta z data.js sa nepoužijú)
function obHotovo(){if(DB.demo!==false)DB.demo=false;vitajKoniec();setTimeout(()=>toast("Vitaj späť, "+(DB.me.fn||DB.me.name||"")+"!"),400)}
/* návrat z Google/Facebooku (volá ucet.js po prihlásení): známy účet → rovno appka, nový → dokončiť registráciu */
function obPoOAuth(u){if(!u||!localStorage.getItem(OAK)||u.app_metadata?.provider=="email")return;
 const m=u.user_metadata||{};
 if(m.age&&m.user){localStorage.removeItem(OAK);if(DB.ucet?.email!=u.email)obProfil(m,u.email);
  DB.ucet={email:u.email||"",user:m.user,p:u.app_metadata?.provider,od:DB.ucet?.od||ISO};ST.prihl=true;return obHotovo()}
 if(S.home.at(-1)?.p=="oauth")return; // už dopĺňa údaje
 window.ONB=true;document.documentElement.classList.add("onb");tab="home";S.home.length=0;S.home.push({v:"vitaj"},{v:"registr",p:"oauth"});render()}
// natívna appka: prehliadač sa vráti odkazom sk.nexus.fitness://login?code=… → kód vymeníme za prihlásenie
PL.App?.addListener("appUrlOpen",async e=>{if(!SB||!/^sk\.nexus\.fitness:\/\/login/.test(e.url||""))return;PL.Browser?.close().catch(()=>{});
 const q=new URL(e.url.replace(/^[^:]+:\/\//,"https://x/")).searchParams;
 if(q.get("error"))return toast(q.get("error_description")||"Prihlásenie sa nepodarilo");
 const r=q.get("code")&&await SB.auth.exchangeCodeForSession(q.get("code"));if(r?.error)toast(AUERR(r.error))});
function vitajKoniec(){window.ONB=false;document.documentElement.classList.remove("onb");for(const k in S)S[k].length=1;S.home[0]={v:"home"};tab="home";render();socWho="";socStart()} // profil (meno, prezývka) poslať aj vtedy, keď sociál už bežal
