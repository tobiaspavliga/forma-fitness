/* ============================================================
   5) NASTAVENIA – prehľadné sekcie s ikonami, detail na podstránke.
   Účet (prihlásenie Google / Apple / Facebook / e-mail), permanentka,
   platobné karty, ciele, suplementy, oznámenia, vzhľad, pomoc.
   Prihlásenie aj platby sú zatiaľ SIMULÁCIA – v ostrej verzii:
   Supabase Auth (OAuth) a platobná brána (napr. Stripe).
   ============================================================ */
Object.assign(ST,{auth:null,wallet:false});
/* uložené karty – nikdy neukladáme celé číslo ani CVC, iba značku a posledné 4 číslice */
DB.cards=[{id:"c1",brand:"Visa",l4:"4242",exp:"08/28",def:true}];
const PROV={google:"Google",apple:"Apple",facebook:"Facebook",email:"e-mail"};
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
const LOGO={google:'<b style="font:800 19px Arial,sans-serif;color:#4285f4">G</b>',facebook:'<b style="font:800 20px Arial,sans-serif;color:#fff">f</b>',
 apple:'<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M16.5 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.9-.9-3.1-.8c-1.6 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.6s-2.4-1-2.4-3.8zM14.2 5.8c.6-.8 1.1-1.8 1-2.8-.9 0-2 .6-2.7 1.4-.6.7-1.1 1.7-1 2.7 1 .1 2.1-.5 2.7-1.3z"/></svg>'};
/* riadok nastavení: ikona v krúžku · názov + popis · hodnota › */
const srow=(v,ic,t,sub,right="")=>`<button class="rw srw" data-a="go" data-v="${v}" data-i=""><span class="sic">${ic}</span><span class="stx"><b>${t}</b>${sub?`<span class="mu sm">${sub}</span>`:""}</span><span class="mu sm">${right}</span><span class="chev">›</span></button>`;
const ssw=(ic,t,sub,key,on)=>`<div class="rw srw"><span class="sic">${ic}</span><span class="stx"><b>${t}</b>${sub?`<span class="mu sm">${sub}</span>`:""}</span>${sw(key,on)}</div>`;
const sec=(t,rows,note)=>`<div class="lab">${t}</div><div class="grp">${rows}</div>${note?`<p class="mu sm snote">${note}</p>`:""}`;
const dmy=d=>new Date(d).toLocaleDateString("sk-SK");

Object.assign(VIEWS,{
 /* hlavná obrazovka nastavení */
 prof:()=>{const A=ST.auth,c=defCard(),l=left();return{t:tx("prof"),h:
  sec("Účet a platby",
   srow("account",IC.user,"Účet",A?`${esc(A.email)}`:"Prihlásiť sa cez Google, Apple alebo Facebook",A?PROV[A.p]:'<span class="pill no">Neprihlásený</span>')+
   srow("plan",IC.ticket,"Permanentka",`${esc(DB.me.plan)} · do ${dmy(DB.me.until)}`,l<5?'<span class="pill no">!</span>':"")+
   srow("cards",IC.card,"Platobné karty",c?`${c.brand} •••• ${c.l4}`:"Pridaj kartu na platbu permanentky",DB.cards.length?DB.cards.length+"":""))+
  sec("Tréning a strava",
   srow("goals",IC.target,"Ciele a parametre","Vek, výška, kalórie, makrá, voda, kofeín")+
   srow("supps",IC.pill,"Suplementy",DB.supps.map(s=>s.n).slice(0,2).join(", ")||"Zatiaľ žiadne",DB.supps.length+""))+
  sec("Oznámenia a zariadenia",
   srow("notif",IC.bell,"Notifikácie","Voda, tréningy, suplementy",Object.values(ST.n).filter(Boolean).length+" zap.")+
   ssw(IC.watch,"Apple Watch / Zdravie",ST.watch?`Pripojené · ${Math.round(HR.v)} BPM`:"Tep a spálené kalórie z hodiniek","watch",ST.watch),
   "Údaje zo zdravia zostávajú iba v tomto telefóne.")+
  sec("Aplikácia",srow("appset",IC.sun,"Vzhľad a jazyk",`${ST.theme} · ${ST.lang} · ${ST.unit}`))+
  sec("Pomoc a informácie",
   `<button class="rw srw" data-a="info" data-i="Podpora"><span class="sic">${IC.help}</span><span class="stx"><b>Pomoc a podpora</b><span class="mu sm">support@forma.example</span></span><span class="chev">›</span></button>`+
   `<button class="rw srw" data-a="info" data-i="Podmienky"><span class="sic">${IC.doc}</span><span class="stx"><b>Podmienky používania</b></span><span class="chev">›</span></button>`+
   `<button class="rw srw" data-a="info" data-i="Zásady"><span class="sic">${IC.shield}</span><span class="stx"><b>Ochrana osobných údajov</b></span><span class="chev">›</span></button>`)+
  (A?`<button class="card sbig dng" data-a="logout">Odhlásiť sa</button>`:`<button class="card sbig" style="color:var(--ac)" data-a="go" data-v="account" data-i="">Prihlásiť sa</button>`)+
  `<p class="mu sm" style="text-align:center">FORMA · verzia 1.0.0</p>`}},

 /* účet: prihlásenie alebo údaje prihláseného */
 account:()=>{const A=ST.auth;
  if(!A)return{t:"Účet",h:`<div class="card" style="text-align:center;padding:24px 18px"><div style="font-size:40px">💪</div><h2 style="margin:8px 0 6px">Prihlás sa do FORMA</h2><p class="mu sm" style="margin:0 0 18px">Účet uloží tvoje tréningy, permanentku a kamarátov – aj keď si zmeníš telefón.</p>
   <button class="lgb lg-g" data-a="login" data-i="google">${LOGO.google}<span>Pokračovať cez Google</span></button>
   <button class="lgb lg-a" data-a="login" data-i="apple">${LOGO.apple}<span>Pokračovať cez Apple</span></button>
   <button class="lgb lg-f" data-a="login" data-i="facebook">${LOGO.facebook}<span>Pokračovať cez Facebook</span></button>
   <div class="ordiv"><span>alebo e-mailom</span></div><input id="lem" type="email" placeholder="tvoj@email.sk" autocomplete="email" data-enter="login" data-ei="email"><button class="btn big" style="width:100%;margin-top:10px" data-a="login" data-i="email">Pokračovať</button>
   <p class="mu sm" style="margin:14px 0 0">Pokračovaním súhlasíš s podmienkami používania a zásadami ochrany osobných údajov.</p></div>`};
  return{t:"Účet",h:`<div class="card row" style="justify-content:flex-start;gap:14px">${av(usr("me"),56)}<div><b>${esc(DB.me.name)}</b><div class="mu sm">${esc(A.email)}</div><span class="pill ok" style="margin-top:4px">Prihlásený cez ${PROV[A.p]}</span></div></div>
   ${sec("Profil",`<div class="rw"><span>Meno používateľa</span><span class="mu">@${esc(DB.me.user)}</span></div><div class="rw"><span>Prihlásený od</span><span class="mu">${dmy(A.since)}</span></div>`)}
   ${sec("Údaje",`${row("reset","","","Obnoviť ukážkové dáta","Vymaže zmeny uložené v telefóne")}<button class="rw dng" data-a="delacc"><b>${ST.del?"Naozaj zmazať? Ťukni znova":"Zmazať účet"}</b></button>`)}
   <button class="card sbig dng" data-a="logout">Odhlásiť sa</button>`}},

 /* permanentka: stav + ponuka na kúpu */
 plan:()=>{const l=left(),warn=l<5;return{t:"Permanentka",h:`<div class="card ${warn?"warn":""}"><div class="row"><b>${warn?'<span class="exc">!</span>':""}${esc(DB.me.plan)}</b><span class="pill ${warn?"no":"ok"}">${l<=0?"Expirovaná":warn?"Končí čoskoro":"Aktívna"}</span></div><div class="sm ${warn?"bad":"mu"}" style="margin-top:6px">Platí do ${dmy(DB.me.until)}${l>0?` · ešte ${l} dní`:""}</div></div>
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
  sec("Telo",`${gi("Vek","me.age",DB.me.age,"r.")}${gi("Výška","me.h",DB.me.h,"cm")}<div class="rw"><span>Aktuálna váha · BMI</span><span class="mu">${wt(W)} · ${bmi}</span></div>`,"Váhu zapisuješ v záložke Progres.")+
  sec("Denné makrá",`${gi("Kalórie","goal.kcal",DB.goal.kcal,"kcal")}${gi("Bielkoviny","goal.p",DB.goal.p,"g")}${gi("Sacharidy","goal.c",DB.goal.c,"g")}${gi("Tuky","goal.f",DB.goal.f,"g")}${gi("Vláknina","g2.fi",DB.g2.fi,"g")}${gi("Cukor","g2.su",DB.g2.su,"g")}${gi("Soľ","g2.sa",DB.g2.sa,"g")}`)+
  sec("Pitný režim",`${gi("Denný cieľ","water.goal",DB.waterGoal,"ml")}${gi("Veľkosť pohára (＋)","water.glass",DB.glass,"ml")}`)+
  sec("Kofeín",gi("Denný limit","g2.caf",DB.g2.caf,"mg"),"Odporúčanie EFSA: dospelí do 400 mg denne, mladiství do ~3 mg na kg hmotnosti.")}},

 supps:()=>({t:"Suplementy",h:`${sec("Moje suplementy",DB.supps.map((x,i)=>row("suppdel","",i,x.n,x.d+" · "+x.t,"✕")).join("")||'<div class="rw mu">Zatiaľ žiadne</div>')}
  <button class="card sbig" style="color:var(--ac)" data-a="go" data-v="suppick" data-i="">＋ Vybrať z databázy suplementov</button>
  <div class="lab">Vlastný suplement</div><div class="card"><div class="row" style="gap:6px"><input id="sn" placeholder="Názov"><input id="sd" placeholder="Dávka" style="width:90px"></div><div class="row" style="gap:6px;margin-top:6px"><input id="sh" placeholder="Kedy (napr. ráno)"><button class="btn" data-a="suppadd">Pridať</button></div></div>`}),

 notif:()=>({t:"Notifikácie",h:sec("Pripomienky",Object.entries(ST.n).map(([k,v])=>`<div class="rw"><span>Pripomienky: ${k}</span>${sw("n:"+k,v)}</div>`).join(""),"Pripomienky prídu ako notifikácia v telefóne.")}),

 appset:()=>({t:"Vzhľad a jazyk",h:`<div class="lab">Vzhľad</div>${seg("set","theme",["Tmavý","Svetlý"],ST.theme)}<div class="lab">Jazyk</div>${seg("set","lang",["SK","EN"],ST.lang)}<div class="lab">Jednotky</div>${seg("set","unit",["kg","lbs"],ST.unit)}`})});

/* --- kontrola karty: Luhnov algoritmus (kontrolná číslica) --- */
const luhn=n=>{let s=0;[...n].reverse().forEach((d,i)=>{let x=+d;if(i%2){x*=2;if(x>9)x-=9}s+=x});return n.length>=13&&s%10==0};
const brandOf=n=>/^4/.test(n)?"Visa":/^(5[1-5]|2[2-7])/.test(n)?"Mastercard":/^3[47]/.test(n)?"Amex":"Karta";

const tg0=ACT.tg,plan0=ACT.plan;
Object.assign(ACT,{
 login:p=>{if(p=="email"){const e=val("lem");if(!/^\S+@\S+\.\S+$/.test(e))return toast("Zadaj platný e-mail")}
  toast(`Prihlasujem cez ${PROV[p]}…`);
  setTimeout(()=>{ST.auth={p,email:p=="email"?val("lem")||"marek@example.com":p=="apple"?"skryty@privaterelay.example":"marek.novak@example.com",since:ISO};render();toast("Prihlásený ✓")},700)},
 logout:()=>{if(!confirm("Naozaj sa chceš odhlásiť?"))return;ST.auth=null;S.prof.length=1;render();toast("Odhlásený")},
 tg:s=>{if(s=="wallet"){ST.wallet=!ST.wallet;render()}else tg0(s)},
 cadd:()=>{const n=val("cnum").replace(/\D/g,""),ex=val("cexp"),cvc=val("ccvc"),[mm,yy]=ex.split("/").map(Number);
  if(!luhn(n))return toast("Neplatné číslo karty");
  if(!(mm>=1&&mm<=12)||new Date(2000+yy,mm)<=TD)return toast("Neplatný dátum platnosti (MM/RR)");
  if(!/^\d{3,4}$/.test(cvc))return toast("Neplatný CVC kód");
  DB.cards.forEach(c=>c.def=false);DB.cards.push({id:"c"+Date.now(),brand:brandOf(n),l4:n.slice(-4),exp:ex,def:true});
  render();toast("Karta uložená a nastavená ako predvolená")},
 cdef:s=>{DB.cards.forEach(c=>c.def=c.id==s);render()},
 cdel:s=>{if(!confirm("Odstrániť túto kartu?"))return;DB.cards=DB.cards.filter(c=>c.id!=s);if(DB.cards.length&&!DB.cards.some(c=>c.def))DB.cards[0].def=true;render()},
 // kúpa permanentky: bez karty (alebo Google/Apple Pay) to nepôjde
 plan:s=>{const c=defCard();if(!c&&!ST.wallet){buy=false;toast("Najprv pridaj platobnú kartu");S[tab].push({v:"cards",p:"",bt:curT});return render("push")}
  plan0(s);toast(`Zaplatené ${PRICES[s][1]} € · ${payLabel()} – ${PRICES[s][0]}`)},
 info:s=>toast(s=="Podpora"?"Napíš nám: support@forma.example":s=="Podmienky"?"Podmienky používania sa otvoria v prehliadači":"Zásady ochrany osobných údajov sa otvoria v prehliadači")});
/* formátovanie čísla karty (po 4) a dátumu MM/RR počas písania */
root.addEventListener("input",e=>{const t=e.target;
 if(t.id=="cnum")t.value=t.value.replace(/\D/g,"").slice(0,19).replace(/(\d{4})(?=\d)/g,"$1 ");
 if(t.id=="cexp")t.value=t.value.replace(/\D/g,"").slice(0,4).replace(/^(\d{2})(\d)/,"$1/$2")});
