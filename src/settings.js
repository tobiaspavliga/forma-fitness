/* ============================================================
   5) NASTAVENIA – prehľadné sekcie s ikonami, detail na podstránke.
   Účet (prihlásenie e-mail / Google / Facebook – src/ucet.js), permanentka,
   platobné karty, ciele, suplementy, oznámenia, vzhľad, pomoc.
   Prihlásenie aj platby sú zatiaľ SIMULÁCIA – v ostrej verzii:
   Supabase Auth (OAuth) a platobná brána (napr. Stripe).
   ============================================================ */
Object.assign(ST,{wallet:false}); // ST.auth = prihlásený používateľ (src/ucet.js, Supabase)
/* uložené karty – nikdy neukladáme celé číslo ani CVC, iba značku a posledné 4 číslice */
DB.cards=[{id:"c1",brand:"Visa",l4:"4242",exp:"08/28",def:true}];
const PROV={google:"Google",facebook:"Facebook",email:"e-mail"};
const defCard=()=>DB.cards.find(c=>c.def)||DB.cards[0];
const payLabel=()=>{const c=defCard();return c?`${c.brand} •••• ${c.l4}`:ST.wallet?"Google Pay / Apple Pay":"žiadna karta"};
/* ikony (vlastné jednoduché ťahy) */
const si=p=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
const IC={user:si('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 15-5 16 0"/>'),ticket:si('<path d="M3 8a2 2 0 0 0 0 8v3h18v-3a2 2 0 0 1 0-8V5H3z"/><path d="M14 5v14" stroke-dasharray="2 2"/>'),
 card:si('<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M2.5 10h19M6 15h4"/>'),target:si('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'),
 pill:si('<rect x="3" y="8.5" width="18" height="7" rx="3.5" transform="rotate(-35 12 12)"/><path d="M9.5 8.3l4.7 7.2" />'),bell:si('<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>'),
 watch:si('<rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 6l1-3h4l1 3M9 18l1 3h4l1-3M12 10v2.5l1.5 1"/>'),sun:si('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M5 19l1.4-1.4M17.6 6.4L19 5"/>'),
 help:si('<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>'),doc:si('<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>'),
 shield:si('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>')};
const LOGO={google:'<svg viewBox="0 0 48 48" width="19" height="19" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>', // farebné „G“ podľa Google (tlačidlo je biele)
 facebook:'<b style="font:800 20px Arial,sans-serif;color:#fff">f</b>',
};
/* riadok nastavení: ikona v krúžku · názov + popis · hodnota › */
const srow=(v,ic,t,sub,right="")=>`<button class="rw srw" data-a="go" data-v="${v}" data-i=""><span class="sic">${ic}</span><span class="stx"><b>${t}</b>${sub?`<span class="mu sm">${sub}</span>`:""}</span><span class="mu sm">${right}</span><span class="chev">›</span></button>`;
const ssw=(ic,t,sub,key,on)=>`<div class="rw srw"><span class="sic">${ic}</span><span class="stx"><b>${t}</b>${sub?`<span class="mu sm">${sub}</span>`:""}</span>${sw(key,on)}</div>`;
const sec=(t,rows,note)=>`<div class="lab">${t}</div><div class="grp">${rows}</div>${note?`<p class="mu sm snote">${note}</p>`:""}`;
const dmy=d=>new Date(d).toLocaleDateString("sk-SK");

Object.assign(VIEWS,{
 /* hlavná obrazovka nastavení */
 prof:()=>{const A=ST.auth,c=defCard(),l=left();return{t:tx("prof"),h:
  `<button class="phd" data-a="go" data-v="menoset" aria-label="Upraviť profil">${av(usr("me"),86)}<b>${esc(DB.me.name)}</b></button>${statyHTML(staty())}`+
  sec("Účet a platby",
   srow("menoset",IC.user,"Profil",`@${esc(DB.me.user)} · ${esc(DB.me.name)}`)+
   srow("account",IC.user,"Účet",A?`${esc(A.email)}`:DB.ucet&&ST.prihl?esc(DB.ucet.email):"Prihlásiť sa e-mailom, cez Google alebo Facebook",A?PROV[A.p]:DB.ucet&&ST.prihl?'<span class="pill ok">v telefóne</span>':'<span class="pill no">Neprihlásený</span>')+
   srow("plan",IC.ticket,"Permanentka",!DB.fit.on?"Fitko zatiaľ nie je pripojené k NEXUS":DB.me.plan=="Bez permanentky"?"Zatiaľ žiadna – kúp si ju v appke":`${esc(DB.me.plan)} · do ${dmy(DB.me.until)}`,l<5?'<span class="pill no">!</span>':"")+
   (DB.fit.on?`<button class="rw srw" data-a="szOpen" data-i="${typeof szTabs=="function"?szTabs(DB.sluz)[0]||"":""}"><span class="sic">${IC.ticket}</span><span class="stx"><b>Služby fitka</b><span class="mu sm">Lekcie, tréner, masáž – rezervácie</span></span><span class="mu sm">${DB.sluz?.moje?.length||""}</span><span class="chev">›</span></button>`:"")+
   srow("cards",IC.card,"Platobné karty",c?`${c.brand} •••• ${c.l4}`:"Pridaj kartu na platbu permanentky",DB.cards.length?DB.cards.length+"":""))+
  sec("Súkromie",ssw(IC.shield,"Súkromný účet",DB.me.priv!==false?"Split, tréningy a príspevky vidia len kamaráti":"Verejný – tvoj profil vidí každý v appke","priv",DB.me.priv!==false),
   "Kamarát = sledujete sa navzájom. Meno, prezývku, fotku a štatistiky v hľadaní vidí každý, aj pri súkromnom účte.")+
  sec("Tréning a strava",
   srow("goals",IC.target,"Ciele a parametre","Vek, výška, kalórie, makrá, voda, kofeín")+
   srow("supps",IC.pill,"Suplementy",DB.supps.map(s=>s.n).slice(0,2).join(", ")||"Zatiaľ žiadne",DB.supps.length+""))+
  sec("Oznámenia a zariadenia",
   srow("notif",IC.bell,"Notifikácie","Voda, tréningy, suplementy",Object.values(ST.n).filter(Boolean).length+" zap.")+
   zdRiadok(),
   "Tep a kroky z hodiniek zostávajú iba v tomto telefóne.")+
  sec("Aplikácia",srow("appset",IC.sun,"Vzhľad a jazyk",`${ST.theme} · ${ST.lang} · ${ST.unit}`)+srow("importTr",IC.ticket,"Prenos tréningov","Strong, Hevy, FitNotes, Jefit alebo CSV"))+
  sec("Pomoc a informácie",
   `<button class="rw srw" data-a="info" data-i="Podpora"><span class="sic">${IC.help}</span><span class="stx"><b>Pomoc a podpora</b><span class="mu sm">Časté otázky · nahlásiť problém</span></span><span class="chev">›</span></button>`+
   `<button class="rw srw" data-a="info" data-i="Podmienky"><span class="sic">${IC.doc}</span><span class="stx"><b>Podmienky používania</b></span><span class="chev">›</span></button>`+
   `<button class="rw srw" data-a="info" data-i="Zásady"><span class="sic">${IC.shield}</span><span class="stx"><b>Ochrana osobných údajov</b></span><span class="chev">›</span></button>`)+
  (A?`<button class="card sbig dng" data-a="logout">Odhlásiť sa</button>`:DB.ucet&&ST.prihl?`<button class="card sbig dng" data-a="obOut">Odhlásiť sa</button>`:`<button class="card sbig" style="color:var(--ac)" data-a="go" data-v="account" data-i="">Prihlásiť sa</button>`)+
  `<p class="mu sm" style="text-align:center">NEXUS · verzia 1.0.0</p>`}},

 /* účet (prihlásenie, heslo, profilovka, zmazanie) je v src/ucet.js */

 /* permanentka: stav + ponuka na kúpu */
 plan:()=>{if(!DB.fit.on)return{t:"Permanentka",h:fitOff()}; // bez prepojeného fitka nič vymyslené
 const l=left(),warn=l<5;return{t:"Permanentka",h:`<div class="card ${warn?"warn":""}"><div class="row"><b>${warn?'<span class="exc">!</span>':""}${esc(DB.me.plan)}</b><span class="pill ${warn?"no":"ok"}">${l<=0?"Expirovaná":warn?"Končí čoskoro":"Aktívna"}</span></div><div class="sm ${warn?"bad":"mu"}" style="margin-top:6px">Platí do ${dmy(DB.me.until)}${l>0?` · ešte ${l} dní`:""}</div></div>
  <div class="lab">Kúpiť alebo predĺžiť</div><div class="card">${buyHTML()}</div><p class="mu sm snote">Nová permanentka sa pripočíta ku koncu aktuálnej.</p>`}},

 /* platobné karty */
 cards:()=>({t:"Platobné karty",h:`${sec("Uložené karty",DB.cards.map(c=>`<div class="rw srw"><span class="sic cb">${esc(c.brand[0])}</span><span class="stx"><b>${esc(c.brand)} •••• ${esc(c.l4)}</b><span class="mu sm">Platnosť ${esc(c.exp)}</span></span>${c.def?'<span class="pill ok">Predvolená</span>':`<button class="btn g sm2" data-a="cdef" data-i="${c.id}">Predvoliť</button>`}<button class="xb" data-a="cdel" data-i="${c.id}" aria-label="Odstrániť kartu">✕</button></div>`).join("")||'<div class="rw mu">Zatiaľ nemáš uloženú kartu.</div>')}
  ${sec("Rýchla platba",ssw(IC.card,"Google Pay / Apple Pay","Platba odtlačkom prsta alebo tvárou","wallet",ST.wallet))}
  <div class="lab">Pridať kartu</div><div class="card">
   <input id="cnum" inputmode="numeric" autocomplete="cc-number" placeholder="Číslo karty" maxlength="23">
   <div class="row" style="gap:8px;margin-top:8px"><input id="cexp" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/RR" maxlength="5"><input id="ccvc" inputmode="numeric" autocomplete="cc-csc" placeholder="CVC" maxlength="4"></div>
   <input id="cname" autocomplete="cc-name" placeholder="Meno na karte" style="margin-top:8px">
   <button class="btn big" style="width:100%;margin-top:12px" data-a="cadd">Uložiť kartu</button>
   <p class="mu sm" style="margin:10px 0 0">🔒 Celé číslo karty ani CVC sa v telefóne neukladajú. V ostrej verzii ich spracuje platobná brána (napr. Stripe) a appka si pamätá len posledné 4 číslice.</p></div>`}),

 goals:()=>{const W=DB.wt.at(-1)[1],bmi=f1(W/((DB.me.h/100)**2));return{t:"Ciele a parametre",h:
  // cieľ a aktivita (na úvodnej obrazovke nie sú) → tlačidlo prepočíta makrá, vodu a kofeín (ciele() v start.js)
  // fáza stravy: cut / agresívny cut / udržiavanie / lean bulk / bulk + posuvník kalórií v rozsahu fázy (FAZY v start.js) – nahradila „Chcem“ a „Tempo“
  sec("Fáza stravy",fazaHTML(),"Posuvníkom si mierne upravíš kalórie v rozsahu zvolenej fázy. Bielkoviny, sacharidy a tuky sa prepočítajú samy – v Denných makrách nižšie ich môžeš upraviť aj ručne.")+
  sec("Cieľ",`<div class="rw"><span>Trénujem</span>${sel("gl_t",["1–2× týždenne","3–4× týždenne","5× a viac"],DB.me.akt??1,"150px")}</div>${gi("Cieľová váha","me.cvaha",DB.me.cvaha??"","kg")}<button class="rw" data-a="ciele" style="color:var(--ac);justify-content:center"><b>Prepočítať kalórie a makrá</b></button><button class="rw" data-a="go" data-v="aimakra" style="color:var(--ac);justify-content:center"><b>✨ Vypočítať pomocou AI</b></button>`,"Prepočíta kalórie, makrá, pitný režim a kofeín podľa tvojej váhy, výšky, veku a cieľa. Hodnoty nižšie môžeš potom upraviť aj ručne.")+
  sec("Telo",`${gi("Vek","me.age",DB.me.age,"r.")}${gi("Výška","me.h",DB.me.h,"cm")}<div class="rw"><span>Aktuálna váha · BMI</span><span class="mu">${wt(W)} · ${bmi}</span></div>`,"Váhu zapisuješ v záložke Progres.")+
  sec("Denné makrá",`${gi("Kalórie","goal.kcal",DB.goal.kcal,"kcal")}${gi("Bielkoviny","goal.p",DB.goal.p,"g")}${gi("Sacharidy","goal.c",DB.goal.c,"g")}${gi("Tuky","goal.f",DB.goal.f,"g")}${gi("Vláknina","g2.fi",DB.g2.fi,"g")}${gi("Cukor","g2.su",DB.g2.su,"g")}${gi("Soľ","g2.sa",DB.g2.sa,"g")}${trKcR()}`)+
  sec("Pitný režim",`${gi("Denný cieľ","water.goal",DB.waterGoal,"ml")}${gi("Veľkosť pohára (＋)","water.glass",DB.glass,"ml")}`)+
  sec("Kofeín",gi("Denný limit","g2.caf",DB.g2.caf,"mg"),"Odporúčanie EFSA: dospelí do 400 mg denne, mladiství do ~3 mg na kg hmotnosti.")+
  // čo sa ukáže v Strave v karte makier: prepínač pri každej živine, pri mineráloch a vitamínoch aj cieľ
  sec("Čo ukazovať v Strave",ZIV.map(z=>{const on=DB.g2.zob.includes(z[0]),vl=typeof z[3]!="function";
   return `<div class="rw srw"><span style="flex:1;min-width:0">${z[1]}</span>${vl&&on?`<input data-k="g2.${z[0]}" type="number" step="any" value="${zivCiel(z)}" style="width:72px;text-align:right" aria-label="${z[1]} – cieľ"><span class="mu sm" style="width:26px">${z[2]}</span>`:""}<button class="sw ${on?"on":""}" role="switch" aria-checked="${on}" data-a="zobT" data-i="${z[0]}" aria-label="${z[1]}"></button></div>`}).join(""),
   "Vybrané živiny uvidíš v Strave pod kalóriami. Ciele minerálov a vitamínov = referenčné hodnoty príjmu EÚ (nariadenie 1169/2011), limity: nasýtené tuky 20 g (EÚ), sodík 2 000 mg (WHO), cholesterol 300 mg. Po prepočítaní cieľov alebo výpočte AI sa nastavia osobné ciele podľa veku, pohlavia, váhy a kalórií (EFSA). Minerály a vitamíny sú z databázy USDA – započítajú sa len jedlá, pri ktorých ich poznáme.")}}});
/* ---------- fáza stravy (Nastavenia → Ciele a parametre) ---------- */
const fazaJa=()=>({w:+DB.wt.at(-1)[1],h:+DB.me.h||175,a:+DB.me.age||25,z:DB.me.sex=="z",t:DB.me.akt??1});
const kcT=n=>Math.round(n).toLocaleString("sk-SK");
// riadok pod posuvníkom: % od udržiavacích kalórií → kalórie, očakávaná zmena váhy a makrá
const fazaRiadok=(fz,fp)=>{const R=fazaVypocet({...fazaJa(),fz,fp}),kg=R.kgT;
 return `<b style="font-size:20px">${kcT(R.kcal)} kcal</b> <span class="mu sm">· ${R.pct>0?"+":""}${R.pct} % od udržiavacích ${kcT(R.tdee)} kcal</span><div class="sm" style="margin-top:4px">${Math.abs(kg)<.05?"Váha ostane približne rovnaká":`${kg>0?"+":"−"}${f1(Math.abs(kg))} kg týždenne`} · B ${R.p} g · S ${R.c} g · T ${R.f} g</div>`};
function fazaHTML(){const F=fazaOf(DB.me.faza);
 return `<div class="fzg">${FAZY.map(f=>`<button class="fzb${f.k==DB.me.faza?" on":""}" data-a="fazaSet" data-i="${f.k}"><b>${f.n}</b><span>${f.tm}</span></button>`).join("")}</div>
 ${F?`<div class="fzs"><input type="range" id="fzP" min="${F.od}" max="${F.do}" step="1" value="${Math.max(F.od,Math.min(F.do,DB.me.fazaP??F.df))}" aria-label="Kalórie – ${F.n}"><div class="row mu sm"><span>${F.od>0?"+":""}${F.od} %</span><span>${F.do>0?"+":""}${F.do} %</span></div><div id="fzL">${fazaRiadok(F.k,DB.me.fazaP)}</div></div>`
  :`<p class="mu sm" style="margin:8px 12px">Vyber fázu – appka podľa nej nastaví kalórie a makrá.</p>`}
 <button class="rw" data-a="go" data-v="fazaNavod" data-i="" style="color:var(--ac);justify-content:center"><b>📖 Návod: ktorú fázu si vybrať</b></button>`}
ACT.fazaSet=k=>{const F=fazaOf(k);Object.assign(DB.me,{faza:k,fazaP:F.df,ciel:F.c,kcalV:0});const g=ciele();save();render();toast(`${F.n}: ${g.kcal} kcal · ${g.p} g bielkovín`)};
root.addEventListener("input",e=>{if(e.target.id=="fzP"){const l=document.getElementById("fzL");if(l)l.innerHTML=fazaRiadok(DB.me.faza,+e.target.value)}});
root.addEventListener("change",e=>{if(e.target.id=="fzP"&&fazaOf(DB.me.faza)){DB.me.fazaP=+e.target.value;DB.me.kcalV=0;ciele();save();render()}});
// návod k fázam: kedy ktorú, tempo, kalórie, makrá a štúdie
VIEWS.fazaNavod=()=>{const mlad=(+DB.me.age||25)<18,b=(t,x)=>`<div class="card"><b>${t}</b><div class="sm" style="margin-top:6px;line-height:1.5">${x}</div></div>`,
  mk=k=>{const R=fazaVypocet({...fazaJa(),fz:k});return `<b>Tvoje makrá:</b> bielkoviny ${R.p} g · tuky ${R.f} g · sacharidy ${R.c} g`}; // pre moju váhu a stred fázy
 return{t:"Fázy stravy",h:`<p class="mu sm" style="margin:0 4px 10px">Fáza určuje, či ješ menej, rovnako alebo viac, ako spáliš. Appka vypočíta tvoje udržiavacie kalórie (Mifflin-St Jeor × aktivita) a podľa fázy pridá alebo uberie.</p>
 ${mlad?`<div class="card warn"><b>Máš menej ako 18 rokov</b><div class="sm" style="margin-top:6px">Ešte rastieš – agresívny cut nepoužívaj. Bezpečné je udržiavanie, lean bulk alebo mierny cut a pri chudnutí sa poraď s lekárom.</div></div>`:""}
 ${b("✂️ Cut – chudnutie bez straty svalov",`<b>Kedy:</b> chceš zhodiť tuk a udržať svaly.<br><b>Tempo:</b> −0,5 až −1 % váhy týždenne (asi 10–25 % menej kalórií).<br>${mk("cut")}.<br><b>Dĺžka:</b> 8–16 týždňov, potom 1–2 týždne udržiavanie.<br><span class="mu">Pomalší úbytok (0,7 % týždenne) zachoval viac svalov a sily ako rýchly (1,4 %) – Garthe a kol. 2011.</span>`)}
 ${b("🔥 Agresívny cut",`<b>Kedy:</b> krátko pred súťažou, fotkou alebo pri vyššom tuku.<br><b>Tempo:</b> −1 až −1,5 % váhy týždenne (asi 25–35 % menej kalórií).<br>${mk("acut")}.<br><b>Dĺžka:</b> najviac 4–6 týždňov. Rátaj s väčším hladom a slabšou silou.<br><span class="mu">Čím väčší deficit, tým viac bielkovín treba (2,3–3,1 g na kg beztukovej hmoty) – Helms a kol. 2014.</span>`)}
 ${b("⚖️ Udržiavanie",`<b>Kedy:</b> po cute, pri prestávke alebo keď si spokojný.<br><b>Kalórie:</b> ako spáliš (±5 %).<br>${mk("udr")}.<br><span class="mu">Aj tu rastú svaly, hlavne začiatočníkom („recomp“).</span>`)}
 ${b("🌱 Lean bulk – naberanie s minimom tuku",`<b>Kedy:</b> chceš svaly a nechceš veľa tuku. Najlepšia voľba pre väčšinu ľudí.<br><b>Tempo:</b> +0,25 až +0,5 % váhy týždenne (asi 5–12 % viac kalórií).<br>${mk("lbulk")}.<br><span class="mu">Malý prebytok stačí – väčší pridá hlavne tuk, nie viac svalov (Slater a kol. 2019, Iraki a kol. 2019).</span>`)}
 ${b("💪 Bulk",`<b>Kedy:</b> si chudý, ťažko priberáš alebo si úplný začiatočník.<br><b>Tempo:</b> +0,5 až +1 % váhy týždenne (asi 12–20 % viac kalórií).<br>${mk("bulk")}.<br><span class="mu">Sleduj pás – keď rastie rýchlejšie ako sila, prejdi na lean bulk.</span>`)}
 ${b("🥩 Ako sa delia makrá",`<b>Bielkoviny:</b> 0,8 – 1 g na libru váhy (1,8 – 2,2 g na kg).<br><b>Tuky:</b> 0,3 – 0,5 g na libru (0,7 – 1,1 g na kg).<br><b>Sacharidy:</b> zvyšok kalórií.<br>Pri nízkych kalóriách platia spodné hranice, aby ostalo na sacharidy a silu v tréningu, pri vyšších kalóriách horné.<br><span class="mu">Pri BMI nad 30 sa z váhy navyše ráta len štvrtina.</span>`)}
 ${b("Ako to upraviť",`Váž sa ráno nalačno a sleduj <b>týždenný priemer</b>, nie jeden deň. Keď sa 2–3 týždne váha hýbe pomalšie alebo rýchlejšie, ako má, posuň posuvník o pár percent. Bielkoviny nad ~1,6 g na kg už svaly ďalej veľmi nepridávajú, 2,2 g je horná hranica úžitku (Morton a kol. 2018).`)}
 <p class="mu sm snote">Zdroje: Helms, Aragon & Fitschen 2014, J Int Soc Sports Nutr · Garthe a kol. 2011, Int J Sport Nutr Exerc Metab · Morton a kol. 2018, Br J Sports Med (metaanalýza 49 štúdií) · Iraki a kol. 2019, Sports · Slater a kol. 2019, Front Nutr · Mifflin a kol. 1990, Am J Clin Nutr. Appka neradí lekársky – pri chorobe alebo poruche príjmu potravy sa poraď s lekárom.</p>`}};
ACT.zobT=k=>{const Z=DB.g2.zob,i=Z.indexOf(k);if(i<0)Z.push(k);else Z.splice(i,1);Z.sort((a,b)=>ZIV.findIndex(z=>z[0]==a)-ZIV.findIndex(z=>z[0]==b));save();render()};

// profilovka: ťuk na fotku = nová z galérie/fotoaparátu (ACT.pfoto)
const pfotoKarta=()=>`<div class="card" id="pfk" style="text-align:center"><button class="avbtn" data-a="pfoto" aria-label="Zmeniť profilovú fotku">${av(usr("me"),96)}<span class="avcam">${CAM}</span></button>
  <div class="mu sm" style="margin-top:8px">${AU.busy?"Nahrávam fotku…":"Ťukni na fotku a zmeň ju"}</div>${DB.me.img?`<button class="lnk2" style="margin-top:6px;text-decoration:underline" data-a="pfotoDel">Odstrániť fotku</button>`:""}</div>`;
Object.assign(VIEWS,{
 /* profil: meno, priezvisko a prezývka (prezývku vidia ostatní v Gym sociáli, meno len na profile) */
 menoset:()=>{const[fn,...ln]=(DB.me.name||"").split(" ");return{t:"Profil",h:
  pfotoKarta()+
  sec("Profil",`<div class="rw"><span style="flex:1">Meno</span>${obTxt("pm_n","Tobiáš","given-name")}</div><div class="rw"><span style="flex:1">Priezvisko</span>${obTxt("pm_p","Novák","family-name")}</div><div class="rw"><span style="flex:1">Prezývka</span>${obInp("pm_u",150,"tobi.fit","",'maxlength="24" autocomplete="username" autocapitalize="none" spellcheck="false"')}</div>`)+
  `<div id="pm_uh" class="prezh"></div><p class="mu sm snote">Prezývku uvidia ostatní v Gym sociáli a nájdu ťa podľa nej (3 – 24 znakov: písmená bez diakritiky, čísla, bodka, podčiarkovník). Meno a priezvisko je len na tvojom profile pod prezývkou.</p>`+
  `<button class="btn big" style="width:100%" data-a="menoset">Uložiť</button>`,
  after:()=>{const v=(i,x)=>{const e=document.getElementById(i);if(e&&!e.value)e.value=x};v("pm_n",DB.me.fn||fn||"");v("pm_p",DB.me.ln||ln.join(" "));v("pm_u",DB.me.user||"")}}},

 supps:()=>({t:"Suplementy",h:`${sec("Moje suplementy",DB.supps.map((x,i)=>row("suppdel","",i,x.n,x.d+" · "+x.t,"✕")).join("")||'<div class="rw mu">Zatiaľ žiadne</div>')}
  <button class="card sbig" style="color:var(--ac)" data-a="go" data-v="suppick" data-i="">＋ Vybrať z databázy suplementov</button>
  <div class="lab">Vlastný suplement</div><div class="card"><div class="row" style="gap:6px"><input id="sn" placeholder="Názov"><input id="sd" placeholder="Dávka" style="width:90px"></div><div class="row" style="gap:6px;margin-top:6px"><input id="sh" placeholder="Kedy (napr. ráno)"><button class="btn" data-a="suppadd">Pridať</button></div></div>`}),

 notif:()=>({t:"Notifikácie",h:sec("Pripomienky",Object.entries(ST.n).map(([k,v])=>`<div class="rw"><span>${k=="správy"?"Nové správy od kamarátov":"Pripomienky: "+k}</span>${sw("n:"+k,v)}</div>`).join(""),"Pripomienky prídu ako notifikácia v telefóne. Voda: 10:00 – 20:00 každé 2 hodiny · tréning: 17:00 v deň tréningu · suplementy: podľa času užívania. Splnené pripomienky sa vynechajú.")}),

 appset:()=>({t:"Vzhľad a jazyk",h:`<div class="lab">Vzhľad</div>${seg("set","theme",["Tmavý","Svetlý"],ST.theme)}<div class="lab">Jazyk</div>${seg("set","lang",["SK","EN","CS"],ST.lang)}<div class="lab">Jednotky</div>${seg("set","unit",["kg","lbs"],ST.unit)}
  <div class="lab">Dáta v telefóne</div><button class="card sbig dng" data-a="reset">Vymazať dáta v telefóne</button>`})}); // reset: ACT.reset v native.js

/* --- kontrola karty: Luhnov algoritmus (kontrolná číslica) --- */
const luhn=n=>{let s=0;[...n].reverse().forEach((d,i)=>{let x=+d;if(i%2){x*=2;if(x>9)x-=9}s+=x});return n.length>=13&&s%10==0};
const brandOf=n=>/^4/.test(n)?"Visa":/^(5[1-5]|2[2-7])/.test(n)?"Mastercard":/^3[47]/.test(n)?"Amex":"Karta";

const tg0=ACT.tg,plan0=ACT.plan;
// po zmene fotky prekresliť len kartu s fotkou – rozpísané meno a prezývka v poliach ostanú
const pfotoNova=()=>{save();const k=document.getElementById("pfk");if(k)k.outerHTML=pfotoKarta();else render()};
Object.assign(ACT,{
 // uloženie profilu → Gym sociál (server prezývku overí; keď ju už má niekto iný, pridá k nej číslo)
 // nová profilovka: prihlásený → Supabase Storage (ACT.avatar v ucet.js), inak zmenšená fotka v telefóne → Gym sociál
 pfoto:()=>{if(AU.user)return ACT.avatar();const i=document.createElement("input");i.type="file";i.accept="image/*";
  i.onchange=()=>{const f=i.files[0];if(f)shrink(f,400,d=>{DB.me.img=d;pfotoNova();soc("profil",prof())})};i.click()},
 pfotoDel:()=>{DB.me.img="";pfotoNova();soc("profil",prof())},
 menoset:async()=>{const n=val("pm_n").trim(),pr=val("pm_p").trim(),u=nrm(val("pm_u").trim()).replace(/^@/,"");
  if(!n||!pr)return toast("Napíš meno aj priezvisko");
  if(!/^[a-z0-9._]{3,24}$/.test(u))return toast("Prezývka: 3 – 24 znakov, len písmená bez diakritiky, čísla, bodka a podčiarkovník");
  const k=await prezKontrola("pm_u");if(k&&!k.volna)return toast("Táto prezývka je obsadená – vyber si inú"); // bez internetu k = null
  const cele=n+" "+pr;Object.assign(DB.me,{name:cele,fn:n,ln:pr,user:u});DB.members[0][0]=cele;
  if(AU.user)SB.auth.updateUser({data:{full_name:cele}}).catch(()=>{}); // prihlásený účet: rovnaké meno aj v Supabase
  popN(1);const ok=await soc("profil",prof());
  toast(!ok?"Uložené v telefóne – do Gym sociálu sa pošle, keď budeš online":DB.me.user!=u?`Prezývku ${u} už niekto má – máš @${DB.me.user}`:"Profil uložený")},
 tg:s=>{if(s=="wallet"){ST.wallet=!ST.wallet;render()}
  else if(s=="priv"){DB.me.priv=DB.me.priv===false;save();render();soc("profil",prof());toast(DB.me.priv?"Účet je súkromný":"Účet je verejný")}else tg0(s)},
 cadd:()=>{const n=val("cnum").replace(/\D/g,""),ex=val("cexp"),cvc=val("ccvc"),[mm,yy]=ex.split("/").map(Number);
  if(!luhn(n))return toast("Neplatné číslo karty");
  if(!(mm>=1&&mm<=12)||new Date(2000+yy,mm)<=TD)return toast("Neplatný dátum platnosti (MM/RR)");
  if(!/^\d{3,4}$/.test(cvc))return toast("Neplatný CVC kód");
  DB.cards.forEach(c=>c.def=false);DB.cards.push({id:"c"+Date.now(),brand:brandOf(n),l4:n.slice(-4),exp:ex,def:true});
  render();toast("Karta uložená a nastavená ako predvolená")},
 cdef:s=>{DB.cards.forEach(c=>c.def=c.id==s);render()},
 cdel:s=>{if(!confirm("Odstrániť túto kartu?"))return;DB.cards=DB.cards.filter(c=>c.id!=s);if(DB.cards.length&&!DB.cards.some(c=>c.def))DB.cards[0].def=true;render()},
 // kúpa permanentky: bez karty (alebo Google/Apple Pay) to nepôjde
 plan:s=>{if(!DB.fit.on)return toast("Tvoje fitko ešte nie je pripojené k NEXUS – permanentku zatiaľ kúpiš len na recepcii.");const c=defCard();if(!c&&!ST.wallet){buy=false;toast("Najprv pridaj platobnú kartu");S[tab].push({v:"cards",p:"",bt:curT});return render("push")}
  plan0(s);toast(`Zaplatené ${PRICES[s][1]} € · ${payLabel()} – ${PRICES[s][0]}`)}});  // Pomoc, Podmienky, Zásady: src/info.js
/* formátovanie čísla karty (po 4) a dátumu MM/RR počas písania */
root.addEventListener("input",e=>{const t=e.target;
 if(t.id=="cnum")t.value=t.value.replace(/\D/g,"").slice(0,19).replace(/(\d{4})(?=\d)/g,"$1 ");
 if(t.id=="cexp")t.value=t.value.replace(/\D/g,"").slice(0,4).replace(/^(\d{2})(\d)/,"$1/$2")});
