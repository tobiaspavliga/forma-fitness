/* ============================================================
   CLOUD – všetky údaje používateľa v databáze Supabase (tabuľka pouzivatelia, supabase/nastavenie.sql)
   • po prihlásení (e-mail, Google, Facebook) sa údaje načítajú z databázy → tá istá appka na každom telefóne
   • každá zmena (tréning, jedlo, voda, váha, nastavenia…) sa o 3 s pošle do databázy (obal funkcie save z native.js)
   • 1 riadok = 1 používateľ: e-mail, prezývka, meno, spôsob prihlásenia a data = celý stav appky (DB, ST, splity)
   Kto je vlastník údajov v telefóne, si pamätá localStorage „nexus.cloud“ {uid, cas} – údaje jedného účtu
   sa tak nikdy nepošlú pod iný účet. Pravidlá v databáze (RLS) dovolia čítať a meniť len vlastný riadok.
   Bez prihlásenia, v ukážke a s ukážkovými údajmi (Marek) sa nič neposiela.
   Načíta sa po start.js (OAK, obProfil) a pred main.js.
   ============================================================ */
const CLK="nexus.cloud";                       // posledná synchronizácia v tomto telefóne
const CL={t:0,nac:"",chyba:""};                // t = časovač odoslania, nac = účet, ktorého údaje sme už načítali
const clStav=()=>{try{return JSON.parse(localStorage.getItem(CLK))||{}}catch(e){return{}}};
const clZapis=(uid,cas)=>localStorage.setItem(CLK,JSON.stringify({uid,cas}));
// čo sa ukladá: to isté ako v telefóne (save v native.js), bez sociálu (príspevky a fotky sú na serveri)
const clData=()=>JSON.parse(JSON.stringify({day:ISO,DB:{...DB,soc:undefined},ST,planIx,plans:PLANS.map(p=>p[1])}));
// smú sa údaje v telefóne poslať pod prihlásený účet?
const clSmie=u=>SB&&u&&!window.NEXUS_UKAZKA&&!window.ONB&&DB.demo===false&&clStav().uid===u.id;

/* odoslanie do databázy (upsert = vytvor alebo prepíš riadok tohto používateľa) */
async function clPosli(){const u=AU.user;clearTimeout(CL.t);if(!clSmie(u))return;
 const cas=new Date().toISOString();
 const r=await SB.from("pouzivatelia").upsert({id:u.id,email:u.email||"",prezyvka:DB.me.user||"",meno:DB.me.name||"",
  prihlasenie:u.app_metadata?.provider||"email",data:clData(),upravene:cas});
 CL.chyba=r.error?r.error.message:"";if(r.error)return console.warn("NEXUS cloud:",r.error.message); // napr. tabuľka ešte nie je vytvorená
 clZapis(u.id,cas)}
// každé uloženie v telefóne → o 3 s aj do databázy (viac zmien za sebou = 1 odoslanie)
const saveTel=save;save=()=>{saveTel();if(clSmie(AU.user)){clearTimeout(CL.t);CL.t=setTimeout(clPosli,3000)}};
// zatvorenie / prepnutie appky → poslať hneď, nečakať 3 s
addEventListener("visibilitychange",()=>{if(document.hidden&&CL.t)clPosli()});
PL.App?.addListener("pause",()=>{if(CL.t)clPosli()});

/* nový účet na telefóne, kde boli údaje iného účtu → začne s prázdnou históriou (profil z registrácie) */
function clNacisto(u){for(const k of ["log","sess","prev","rek","done","skip","plan","wks"])for(const x in DB[k])delete DB[k][x];
 for(const m in DB.fm)DB.fm[m]=[];for(const k in DB.kam)if(k!=u.id&&k!=ST.sid)delete DB.kam[k]; // kamaráti a chaty iného účtu
 DB.tren=[];DB.supps.length=0;DB.cards.length=0;DB.act.length=0;DB.freq.fill(0);
 DB.water=0;DB.ton0=0;DB.wo=null;Object.assign(DB.cnt,{ai:0,vstupy:0,ranne:0});DB.demo=false;DB.od=ISO;delete DB.mgym; // účet M GYM (src/mgym.js) patrí len svojmu účtu
 const m=u.user_metadata||{};if(m.age&&m.w)obProfil(m,u.email)}

/* po prihlásení (aj pri každom otvorení appky): porovnať telefón s databázou */
async function clPrihlaseny(u){if(!SB||!u||window.NEXUS_UKAZKA||CL.nac===u.id||OBN&&!ST.prihl)return; // OBN = najprv si nastaví nové heslo
 CL.nac=u.id;
 const r=await SB.from("pouzivatelia").select("data,upravene").eq("id",u.id).maybeSingle();
 if(r.error){CL.chyba=r.error.message;return console.warn("NEXUS cloud:",r.error.message)} // tabuľka ešte nie je → appka ide len v telefóne
 const R=r.data,st=clStav();
 // v databáze sú údaje iného telefónu (novšie) alebo telefón patrí inému účtu → stiahnuť a appku spustiť s nimi
 if(R?.data&&(st.uid!==u.id||!st.cas||new Date(R.upravene)>new Date(st.cas))){
  const d=R.data;d.ST={...d.ST,prihl:true};
  d.DB.ucet=d.DB.ucet||{email:u.email||"",user:d.DB.me?.user||"",p:u.app_metadata?.provider||"email",od:ISO};
  saveStop=true;localStorage.setItem(KEY,JSON.stringify(d));clZapis(u.id,R.upravene);localStorage.removeItem(OAK);
  return location.reload()}
 // v databáze ešte nič nie je (nový účet) alebo má telefón novšie údaje → údaje v telefóne patria tomuto účtu
 if(st.uid&&st.uid!==u.id){clNacisto(u);if(mode=="app")render()}
 clZapis(u.id,st.uid===u.id?st.cas||"":"");clPosli()}

if(SB&&!window.NEXUS_UKAZKA)SB.auth.onAuthStateChange((ev,s)=>{ // INITIAL_SESSION = appka sa otvorila prihlásená
 if(s?.user&&(ev=="SIGNED_IN"||ev=="INITIAL_SESSION"))setTimeout(()=>clPrihlaseny(s.user)); // setTimeout: Supabase nedovolí volať databázu priamo v tejto udalosti
 if(ev=="SIGNED_OUT")CL.nac=""});

/* Nastavenia → Účet: informácia, či sú údaje uložené v databáze */
const accTel=VIEWS.account;VIEWS.account=p=>{const v=accTel(p);if(!ST.auth||!v.h.includes('data-a="logout"'))return v;
 const s=clStav(),ok=s.uid===AU.user?.id&&s.cas;
 const t=CL.chyba?`☁️ Údaje sa zatiaľ ukladajú len v telefóne – databáza nie je pripravená (${esc(CL.chyba)}).`
  :ok?`☁️ Tvoje údaje (tréningy, strava, váha, nastavenia) sú uložené v databáze NEXUS – naposledy ${new Date(s.cas).toLocaleString("sk-SK",{day:"numeric",month:"numeric",hour:"2-digit",minute:"2-digit"})}. Po prihlásení na inom telefóne ich uvidíš aj tam.`
  :"☁️ Tvoje údaje sa uložia do databázy NEXUS hneď, ako niečo zapíšeš.";
 return{...v,h:v.h.replace('<button class="card sbig dng" data-a="logout">',`<p class="mu sm snote">${t}</p>$&`)}};
