/* ============================================================
   ÚČET – skutočné prihlásenie cez Supabase Auth (src/vendor/supabase.js, nastavenie v src/config.js)
   • e-mail + heslo: registrácia (potvrdzovací e-mail), prihlásenie, zabudnuté heslo (e-mail s odkazom)
   • Google a Facebook (OAuth – Supabase presmeruje na prihlásenie a späť do appky)
   • zmena mena, hesla a profilovky (Supabase Storage, priečinok avatars/<id používateľa>/)
   • odhlásenie a zmazanie účtu: obrazovka s upozornením (VIEWS.zmaz) → profilovka, databázová funkcia zmaz_ucet
   (supabase/nastavenie.sql – zmaže prihlásenie aj riadok s údajmi), Gym sociál (op „zmaz“) a všetko v telefóne
   Heslá appka nikdy neukladá – overuje ich Supabase, v telefóne ostane len prihlasovací token.
   Načítava sa po settings.js – nahrádza jeho simuláciu (VIEWS.account, ACT.login, logout…).
   ============================================================ */
const CFG=window.NEXUS_SUPABASE||{};
// návrat z e-mailu so zabudnutým heslom: #access_token=…&type=recovery (alebo #error_code=…) – vyberieme z adresy skôr, než ju uvidí Supabase
const OBN=(()=>{const q=new URLSearchParams(location.hash.slice(1));if(q.get("type")!="recovery"&&!q.get("error_code"))return null;
 history.replaceState(null,"",location.pathname+location.search);return q})();
const SB=CFG.url&&CFG.key&&window.supabase?window.supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true,flowType:"pkce"}}):null;
const AU={tab:"in",busy:false,msg:"",err:"",user:null,f:{}}; // stav obrazovky účtu; f = rozpísané políčka (po chybe ostanú vyplnené)
// web = OAuth presmerovaním; natívna appka = systémový prehliadač + odkaz späť sk.nexus.fitness://login (start.js)
const OAUTH=!(window.Capacitor?.isNativePlatform?.()); // native.js (REAL) sa načíta až neskôr
const back=()=>location.origin+location.pathname+location.search.replace(/[?&](code|error[^=]*)=[^&]*/g,"");

/* chyby Supabase po slovensky */
const AUERR=e=>{const m=(e&&e.message)||String(e||"");
 return /Invalid login credentials/i.test(m)?"Nesprávny e-mail alebo heslo.":/Email not confirmed/i.test(m)?"Najprv potvrď e-mail – klikni na odkaz, ktorý sme ti poslali.":
  /already registered|already been registered/i.test(m)?"Tento e-mail už má účet – prihlás sa.":/Password should be at least|weak/i.test(m)?"Heslo je príliš slabé (aspoň 8 znakov, písmená aj čísla).":
  /rate limit|too many|seconds/i.test(m)?"Priveľa pokusov – skús to o chvíľu.":/same.*password|different from the old/i.test(m)?"Nové heslo musí byť iné ako staré.":
  /Failed to fetch|NetworkError|network/i.test(m)?"Nie si pripojený na internet.":/provider is not enabled/i.test(m)?"Toto prihlásenie ešte nie je zapnuté v Supabase.":m||"Niečo sa pokazilo."};

/* prihlásený používateľ → ST.auth (pre Nastavenia) a profil DB.me (meno, profilovka) */
/* ST.auth sa neukladá do telefónu (neenumerovateľná vlastnosť) – kto je prihlásený, vie len Supabase */
Object.defineProperty(ST,"auth",{enumerable:false,set(){},get:()=>{const u=AU.user;
 return u?{p:u.app_metadata?.provider||"email",email:u.email||"",since:(u.created_at||ISO).slice(0,10),id:u.id}:null}});
function setUser(u){AU.user=u||null;if(SO.me||u)setTimeout(socStart);if(!u)return; // iný účet → Gym sociál pod jeho id
 const md=u.user_metadata||{},n=md.full_name||md.name;if(n)DB.me.name=n;
 const img=md.avatar_url||md.picture;if(img)DB.me.img=img}

if(SB){
 SB.auth.getSession().then(({data})=>{setUser(data.session?.user);if(mode=="app")render();window.obPoOAuth?.(data.session?.user)}); // obPoOAuth = start.js (návrat z Google/Facebooku)
 SB.auth.onAuthStateChange((ev,s)=>{const pred=AU.user?.id;setUser(s?.user);
  if(pred===s?.user?.id&&!/RECOVERY|UPDATED/.test(ev))return; // ten istý človek (obnovený token, návrat do okna) → netreba prekresľovať, inak zmizne rozpísaný text
  if(ev=="PASSWORD_RECOVERY"){tab="prof";S.prof=[{v:"prof"},{v:"account",bt:tx("prof")},{v:"pwd",p:"reset",bt:"Účet"}]} // odkaz z e-mailu → nové heslo
  if(ev=="SIGNED_IN"&&/[?&]code=/.test(location.search))history.replaceState(null,"",back()); // po Google/Facebook upraceme adresu
  if(mode=="app")render();if(ev=="SIGNED_IN")window.obPoOAuth?.(s?.user)});
} // bez nastavenia Supabase nie je nikto prihlásený (žiadna simulácia)

const pole=(id,typ,ph,ac,extra="")=>`<input id="${id}" type="${typ}" value="${esc(AU.f[id]||"")}" data-au placeholder="${ph}" autocomplete="${ac}" ${extra} style="margin-top:8px">`;
const auMsg=()=>`${AU.err?`<div class="card warn sm" role="alert" style="margin:10px 0 0">${esc(AU.err)}</div>`:""}${AU.msg?`<div class="card sm" role="status" style="margin:10px 0 0;border-color:var(--ac)">${esc(AU.msg)}</div>`:""}`;

Object.assign(VIEWS,{
 account:()=>{const A=ST.auth;AU.zmazOk=false; // späť z upozornenia → zaškrtnutie sa zruší
  // účet uložený len v tomto telefóne (registrácia pri prvom spustení, kým nie je nastavený Supabase)
  if(!SB&&DB.ucet&&ST.prihl)return{t:"Účet",h:`<div class="card"><div class="rw" style="padding:6px 0"><span>E-mail</span><span class="mu">${esc(DB.ucet.email)}</span></div><div class="rw" style="padding:6px 0"><span>Prezývka</span><span class="mu">@${esc(DB.me.user)}</span></div><div class="rw" style="padding:6px 0"><span>Účet od</span><span class="mu">${dmy(DB.ucet.od)}</span></div></div>
   <p class="mu sm snote">Účet je zatiaľ uložený len v tomto telefóne (heslo nie je uložené, len jeho zašifrovaný odtlačok). Po prepojení so serverom sa prihlásiš aj z iného telefónu.</p>
   <button class="card sbig dng" data-a="obOut">Odhlásiť sa</button><button class="rw dng" data-a="go" data-v="zmaz" style="margin-top:8px"><b>Zmazať účet</b></button>`};
  if(!SB)return{t:"Účet",h:`<div class="card"><b>Prihlásenie ešte nie je nastavené</b><p class="mu sm" style="margin:6px 0 0">Doplň adresu a verejný kľúč projektu Supabase do <b>src/config.js</b> a spusti <b>supabase/nastavenie.sql</b> (návod je v súbore). Potom sa tu dá registrovať e-mailom aj cez Google a Facebook.</p></div>`};
  if(!A){const reg=AU.tab=="reg",forgot=AU.tab=="forgot";
   return{t:"Účet",h:`<div class="card" style="text-align:center;padding:24px 18px"><div style="font-size:40px">💪</div><h2 style="margin:8px 0 6px">${reg?"Vytvor si účet":forgot?"Zabudnuté heslo":"Prihlás sa do NEXUS"}</h2>
    <p class="mu sm" style="margin:0 0 16px">${forgot?"Pošleme ti e-mail s odkazom na nastavenie nového hesla.":"Účet uloží tvoje tréningy, permanentku a kamarátov – aj keď si zmeníš telefón."}</p>
    ${!forgot?`<div class="lgs"><button class="lgb lg-g" data-a="login" data-i="google"><span class="lgi">${LOGO.google}</span><span>Pokračovať cez Google</span></button>
    <button class="lgb lg-f" data-a="login" data-i="facebook"><span class="lgi">${LOGO.facebook}</span><span>Pokračovať cez Facebook</span></button></div>
    <div class="ordiv"><span>alebo e-mailom</span></div>`:""}
    <div style="text-align:left">${reg?pole("lname","text","Meno a priezvisko","name"):""}${pole("lem","email","tvoj@email.sk","email")}
    ${forgot?"":pole("lpw","password",reg?"Heslo (aspoň 8 znakov)":"Heslo",reg?"new-password":"current-password",`data-enter="${reg?"signup":"login"}" data-ei="email"`)}${reg?pole("lpw2","password","Heslo znova","new-password"):""}</div>
    <button class="btn big" style="width:100%;margin-top:12px" data-a="${reg?"signup":forgot?"forgot":"login"}" data-i="email" ${AU.busy?"disabled":""}>${AU.busy?"Chvíľu…":reg?"Vytvoriť účet":forgot?"Poslať odkaz":"Prihlásiť sa"}</button>
    ${auMsg()}
    <div class="sm" style="margin-top:14px;display:flex;justify-content:center;gap:14px;flex-wrap:wrap">${reg||forgot?`<button class="lnk2" data-a="autab" data-i="in">Už mám účet – prihlásiť</button>`:`<button class="lnk2" data-a="autab" data-i="reg">Nemám účet – registrovať</button><button class="lnk2" data-a="autab" data-i="forgot">Zabudol som heslo</button>`}</div>
    <p class="mu sm" style="margin:14px 0 0">Pokračovaním súhlasíš s podmienkami používania a zásadami ochrany osobných údajov.</p></div>`}}
  const u=AU.user||{},pw=(u.identities||[]).some(i=>i.provider=="email");
  return{t:"Účet",h:`<div class="card" style="text-align:center"><button class="avbtn" data-a="avatar" aria-label="Zmeniť profilovú fotku">${av(usr("me"),88)}<span class="avcam">${CAM}</span></button>
   <div class="mu sm" style="margin-top:6px">${AU.busy?"Nahrávam fotku…":"Ťukni na fotku a zmeň ju"}</div>
   <div class="row" style="gap:8px;margin-top:12px"><input id="aname" value="${esc(DB.me.name)}" placeholder="Meno" autocomplete="name" maxlength="40"><button class="btn" data-a="aname">Uložiť</button></div>${auMsg()}</div>
   ${sec("Prihlásenie",`<div class="rw"><span>E-mail</span><span class="mu">${esc(A.email)}</span></div><div class="rw"><span>Prihlásený cez</span><span class="pill ok">${PROV[A.p]||A.p}</span></div><div class="rw"><span>Účet od</span><span class="mu">${dmy(A.since)}</span></div>
    ${row("go","pwd","",pw?"Zmeniť heslo":"Nastaviť heslo",pw?"":"Potom sa prihlásiš aj e-mailom a heslom")}`)}
   ${sec("Údaje",`${row("reset","","","Obnoviť ukážkové dáta","Vymaže zmeny uložené v telefóne")}<button class="rw dng" data-a="go" data-v="zmaz"><b>Zmazať účet</b></button>`,"Zmazanie účtu natrvalo odstráni účet a všetky tvoje údaje. Pred zmazaním ťa ešte upozorníme.")}
   <button class="card sbig dng" data-a="logout">Odhlásiť sa</button>`}},
 /* zmazanie účtu: čo všetko zmizne + potvrdenie zaškrtnutím (tlačidlo je dovtedy vypnuté) */
 zmaz:()=>({t:"Zmazať účet",h:`<div class="card warn"><b style="font-size:17px">⚠️ Zmazanie účtu je natrvalo</b>
  <p class="sm" style="margin:8px 0 0;line-height:1.5">Účet ${esc(ST.auth?.email||DB.ucet?.email||"@"+DB.me.user)} sa zmaže a <b>nedá sa obnoviť</b>. Zmaže sa:</p>
  <ul class="sm" style="margin:8px 0 0;padding-left:20px;line-height:1.6"><li>prihlásenie (e-mail, heslo, Google / Facebook)</li><li>tréningy, splity, rekordy a história</li><li>strava, voda, váha, suplementy a ciele</li>
  <li>profilová fotka a nastavenia</li><li>profil, príspevky, komentáre, lajky a správy v Gym sociáli</li><li>všetko uložené v tomto telefóne</li></ul>
  <p class="sm" style="margin:8px 0 0;line-height:1.5">Platnú permanentku po zmazaní v appke neuvidíš – peniaze sa automaticky nevracajú, o permanentke sa dohodni s fitkom.</p></div>
  <label class="card" style="display:flex;gap:12px;align-items:center;cursor:pointer"><input type="checkbox" id="zmazok" data-a="zmazOk" ${AU.zmazOk?"checked":""} style="width:22px;height:22px;flex:none"><span class="sm">Rozumiem, že účet a všetky údaje sa zmažú natrvalo.</span></label>
  <button class="card sbig dng" data-a="zmazUcet" ${AU.zmazOk&&!AU.busy?"":"disabled"} style="${AU.zmazOk?"":"opacity:.45"}">${AU.busy?"Mažem…":"Natrvalo zmazať účet"}</button>${auMsg()}
  <p class="mu sm snote">Ak si to rozmyslíš, jednoducho sa vráť späť – nič sa nezmaže.</p>`}),
 /* zmena hesla (aj po odkaze „zabudnuté heslo“ z e-mailu) */
 pwd:p=>({t:p=="reset"?"Nové heslo":"Heslo",h:`<div class="card">${p=="reset"?'<p class="sm" style="margin:0 0 4px">Zadaj nové heslo k účtu.</p>':""}${pole("np1","password","Nové heslo (aspoň 8 znakov)","new-password")}${pole("np2","password","Nové heslo znova","new-password",'data-enter="pwset"')}
  <button class="btn big" style="width:100%;margin-top:12px" data-a="pwset" ${AU.busy?"disabled":""}>${AU.busy?"Chvíľu…":"Uložiť heslo"}</button>${auMsg()}</div>
  <p class="mu sm snote">Heslo ukladá Supabase v zašifrovanej (hashovanej) podobe – nevidí ho ani appka, ani my.</p>`})
});

/* spoločný obal akcií: zobrazí „Chvíľu…“, chybu po slovensky alebo správu */
async function auRun(fn){if(AU.busy)return;AU.busy=true;AU.err=AU.msg="";render();
 try{const m=await fn();if(m)AU.msg=m;AU.f={}}catch(e){AU.err=AUERR(e)}AU.busy=false;render()} // po úspechu políčka vyprázdnime
const chk=(r)=>{if(r.error)throw r.error;return r.data};
const pwOk=(a,b)=>{if(a.length<8)throw new Error("Heslo musí mať aspoň 8 znakov.");if(!/\d/.test(a)||!/[a-zá-ž]/i.test(a))throw new Error("Heslo musí obsahovať písmená aj číslice.");if(a!==b)throw new Error("Heslá sa nezhodujú.")};
const mailOk=e=>{if(!/^\S+@\S+\.\S+$/.test(e))throw new Error("Zadaj platný e-mail.")};

Object.assign(ACT,{
 autab:t=>{AU.tab=t;AU.err=AU.msg="";render()},
 login:p=>{if(!SB)return;
  if(p!="email")return ACT.obSoc(p); // Google/Facebook – web aj natívna appka (start.js)
  const e=val("lem"),pw=$("#lpw")?.value||"";
  auRun(async()=>{mailOk(e);if(!pw)throw new Error("Zadaj heslo.");chk(await SB.auth.signInWithPassword({email:e,password:pw}));toast("Prihlásený ✓")})},
 signup:()=>{const n=val("lname"),e=val("lem"),a=$("#lpw")?.value||"",b=$("#lpw2")?.value||"";
  auRun(async()=>{if(n.length<2)throw new Error("Zadaj meno.");mailOk(e);pwOk(a,b);
   const d=chk(await SB.auth.signUp({email:e,password:a,options:{data:{full_name:n},emailRedirectTo:back()}}));
   if(!d.session){AU.tab="in";return"Hotovo! Poslali sme ti e-mail na "+e+" – potvrď ho kliknutím na odkaz a potom sa prihlás."}
   toast("Účet vytvorený ✓")})},
 forgot:()=>{const e=val("lem");
  auRun(async()=>{mailOk(e);
   // samostatný klient: odkaz s tokenmi („implicit“) ide otvoriť v hocijakom prehliadači; z natívnej appky vedie na web appku
   const R=window.supabase.createClient(CFG.url,CFG.key,{auth:{flowType:"implicit",persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:"nexus.obnova"}});
   chk(await R.auth.resetPasswordForEmail(e,{redirectTo:OAUTH?back():window.NEXUS_WEB}));return"Ak k e-mailu existuje účet, prišiel ti odkaz na nové heslo."})},
 pwset:()=>{const a=$("#np1")?.value||"",b=$("#np2")?.value||"";
  auRun(async()=>{pwOk(a,b);chk(await SB.auth.updateUser({password:a}));AU.msg="";if(AU.obn)obNoveHeslo();else S.prof.length=2;toast("Heslo uložené ✓")})},
 aname:()=>{const n=val("aname");
  auRun(async()=>{if(n.length<2)throw new Error("Meno je príliš krátke.");chk(await SB.auth.updateUser({data:{full_name:n}}));DB.me.name=n;return"Meno uložené."})},
 /* profilovka: výber fotky → zmenšenie na 256 px (JPEG) → Supabase Storage → adresa v profile */
 avatar:()=>{const i=document.createElement("input");i.type="file";i.accept="image/*";i.onchange=()=>{const f=i.files[0];if(!f)return;
  const img=new Image(),url=URL.createObjectURL(f);img.onerror=()=>toast("Fotku sa nepodarilo načítať");
  img.onload=()=>{const s=256,c=document.createElement("canvas"),m=Math.min(img.width,img.height);c.width=c.height=s;
   c.getContext("2d").drawImage(img,(img.width-m)/2,(img.height-m)/2,m,m,0,0,s,s);URL.revokeObjectURL(url); // štvorcový výrez zo stredu
   c.toBlob(b=>auRun(async()=>{const id=AU.user.id,old=chk(await SB.storage.from("avatars").list(id)),path=`${id}/foto-${Date.now()}.jpg`;
    chk(await SB.storage.from("avatars").upload(path,b,{contentType:"image/jpeg"}));
    if(old.length)await SB.storage.from("avatars").remove(old.map(o=>`${id}/${o.name}`)); // staré fotky zmažeme
    const pub=SB.storage.from("avatars").getPublicUrl(path).data.publicUrl;
    chk(await SB.auth.updateUser({data:{avatar_url:pub}}));DB.me.img=pub;return"Profilová fotka zmenená."}),"image/jpeg",.85)};img.src=url};i.click()},
 logout:()=>ACT.obOut(), // odhlásenie zo Supabase aj z appky → obrazovka Prihlásenie (start.js)
 zmazOk:()=>{AU.zmazOk=!!$("#zmazok")?.checked;render()},
 /* zmazanie účtu (po upozornení VIEWS.zmaz a poslednom potvrdení): profilovka → zmaz_ucet() v databáze → Gym sociál → telefón */
 zmazUcet:()=>{if(!AU.zmazOk)return;
  if(!confirm("Posledné potvrdenie: natrvalo zmazať účet a všetky údaje? Toto sa nedá vrátiť späť."))return;
  auRun(async()=>{const id=myId();
   // 1) Gym sociál – kým platí prihlásenie (server overí, že som to ja); bez siete ani pri chybe servera sa účet nezmaže
   const r=await fetch(API+"/api/social",{method:"POST",headers:{"Content-Type":"application/json",...await socHl()},body:JSON.stringify({op:"zmaz",me:id,kl:AU.user?undefined:ST.skl})}).catch(()=>null);
   if(!r||!r.ok&&r.status!=404)throw new Error("Gym sociál sa nepodarilo zmazať – skontroluj internet a skús znova. Účet ostal nezmenený.");
   // 2) profilovky a 3) účet v Supabase (prihlásenie aj riadok s údajmi – pouzivatelia, on delete cascade)
   if(SB&&AU.user){const f=chk(await SB.storage.from("avatars").list(id));
    if(f.length)chk(await SB.storage.from("avatars").remove(f.map(o=>`${id}/${o.name}`)));
    chk(await SB.rpc("zmaz_ucet"))}
   if(SB&&AU.user)await SB.auth.signOut({scope:"local"}).catch(()=>{});
   zmazTelefon()})}
});

/* po zmazaní účtu: z telefónu zmizne všetko z NEXUS (údaje, synchronizácia, rozbehnuté prihlásenie) a appka začne odznova */
function zmazTelefon(){if(typeof CL=="object")clearTimeout(CL.t); // cloud.js: neposlať už nič do databázy
 for(const S0 of [localStorage,sessionStorage])for(let i=S0.length;i--;){const k=S0.key(i);if(/^(nexus|forma).|^sb-/.test(k))S0.removeItem(k)}
 sessionStorage.setItem("nexus.zmazany","1");
 Storage.prototype.setItem=function(){}; // pri odchode zo stránky sa už nič neuloží späť (po načítaní platí znova)
 location.replace(location.pathname)}
if(sessionStorage.getItem("nexus.zmazany")){sessionStorage.removeItem("nexus.zmazany");setTimeout(()=>toast("Účet a všetky údaje boli zmazané"),700)}

Object.assign(ACT,{
});

/* rozpísané políčka si pamätáme v pamäti (heslá sa nikam neukladajú) */
root.addEventListener("input",e=>{if(e.target.dataset.au!=null)AU.f[e.target.id]=e.target.value});
