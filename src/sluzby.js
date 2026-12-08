/* ============================================================
   SLUŽBY FITKA – osobný tréner, masáž a skupinové lekcie s rezerváciou termínu
   • Domov: karta „Služby fitka“ (najbližšia moja rezervácia + dlaždice Lekcie / Tréner / Masáž)
   • obrazovka „sluzby“: prepínač druhu, 7 dní dopredu, voľné termíny → panel zdola „Rezervovať“
   • moje rezervácie navrchu, zrušenie do g.nast.storno hodín pred začiatkom
   Čo fitko ponúka (služby, ceny, kto, kedy) nastavuje majiteľ v portáli – sekcia Rezervácie a služby;
   rezervácia z appky sa tam ukáže hneď (živá udalosť). Server: server/sluzby.js, pravidlá: src/sluzby-jadro.js.
   Požiadavka je podpísaná kľúčom člena ako QR vstup (src/vstup.js) – za iného sa rezervovať nedá.
   Načíta sa po vstup.js (vOkno, vPodpis, vKluc) a portal-link.js (papi, GYM).
   ============================================================ */
DB.sluz??=null;           // posledná ponuka zo servera (aby sa ukázala hneď, aj bez internetu)
ST.sz??={tab:"",d:""};    // vybraný druh služby a deň
// ikony v štýle appky (obrys, 24 × 24)
const SZI=(p,s=22)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const SZIK={lekcia:'<circle cx="9" cy="8" r="3"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M15.6 14.3c2.4-.2 4.3 1.3 4.9 4.2"/>',
 trener:'<path d="M6.5 6.5v11M17.5 6.5v11M3.5 9.5v5M20.5 9.5v5M6.5 12h11"/>',
 masaz:'<path d="M12 20c-4.2 0-7-2.6-7-6.2 2.6 0 5.2 1.1 7 3.2 1.8-2.1 4.4-3.2 7-3.2 0 3.6-2.8 6.2-7 6.2z"/><path d="M12 17c-1.7-2.1-2.3-4.8-1.2-7.7L12 6l1.2 3.3c1.1 2.9.5 5.6-1.2 7.7z"/>',
 ine:'<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9-1.9 5.1-1.9-5.1-5.1-1.9 5.1-1.9z"/><path d="M18.5 16.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>'};
const SZN={lekcia:"Lekcie",trener:"Tréner",masaz:"Masáž",ine:"Ďalšie"};
const szE=n=>(n%1?n.toFixed(2).replace(".",","):n)+" €";
const szWd=d=>(new Date(d+"T12:00:00").getDay()+6)%7, SZDN=["Po","Ut","St","Št","Pi","So","Ne"];
// „dnes 18:00“, „zajtra 7:00“, „št 11. 12. · 16:00“
const szKedy=(d,c)=>{const i=DB.sluz?.dni?.indexOf(d);return (i==0?"Dnes":i==1?"Zajtra":SZDN[szWd(d)]+" "+(+d.slice(8))+". "+(+d.slice(5,7))+".")+" · "+c.replace(/^0/,"")};
// druhy, ktoré fitko naozaj ponúka (bez dát: lekcie, tréner, masáž)
const szTabs=D=>D?[...(D.lekcie.length?["lekcia"]:[]),...["trener","masaz","ine"].filter(k=>D.sluzby.some(s=>s.typ==k))]:["lekcia","trener","masaz"];

/* ---------- server ---------- */
let szT=0;
async function szNacitaj(hned){if(!DB.fit.on||!hned&&Date.now()-szT<5000)return;szT=Date.now(); // bez „hned“ najviac raz za 5 s
 const q=new URLSearchParams();if(GYM)q.set("gym",GYM);
 if(DB.me.qk){const t=vOkno();q.set("kod",DB.me.code);q.set("t",t);q.set("sig",vPodpis(t))} // podpísaná → aj moje rezervácie
 try{const d=await papi("/api/app/sluzby"+(q.size?"?"+q:""));if(!d.dni)return;DB.sluz=d;
  if(mode=="app"&&(tab=="home"&&S.home.length==1||S[tab].at(-1)?.v=="sluzby"))render()}catch(e){}}
// podpísaná požiadavka (rezervácia / zrušenie); kľúč si appka vypýta, ak ho ešte nemá (len člen fitka)
async function szPost(b){
 if(!await vKluc()){toast("Rezervácie sú pre členov fitka – najprv si na Domove kúp permanentku.");return null}
 const t=vOkno();
 try{const d=await papi("/api/app/rezervacia",{kod:DB.me.code,t,sig:vPodpis(t),...b});if(d.error){toast(d.error);PL.Haptics?.notification({type:"ERROR"}).catch(()=>{});return null}return d}
 catch(e){toast("Bez internetu – rezervácia sa teraz nedá odoslať");return null}}

/* ---------- Domov: karta Služby fitka (pod Rýchlym vstupom) ---------- */
const szHome=()=>{const D=DB.sluz,m=D?.moje?.[0];if(!D)setTimeout(szNacitaj,50); // ponuka ešte nie je → stiahnuť
 return `<div class="card szc"><div class="row"><b>Služby fitka</b>${D?.moje?.length?`<span class="mu sm">${D.moje.length} ${D.moje.length==1?"rezervácia":D.moje.length<5?"rezervácie":"rezervácií"}</span>`:""}</div>
 ${m?`<button class="szn" data-a="szOpen" data-i="${m.styp}"><span class="szi">${SZI(SZIK[m.styp]||SZIK.ine)}</span><span class="szm"><b>${esc(m.n)}</b><span class="mu sm">${szKedy(m.d,m.cas)}${m.tr?" · "+esc(m.tr):""}</span></span><span class="pill ok">✓</span></button>`:""}
 <div class="szt">${szTabs(D).slice(0,4).map(k=>`<button data-a="szOpen" data-i="${k}"><span class="szi">${SZI(SZIK[k],24)}</span><span>${SZN[k]}</span></button>`).join("")}</div></div>`};
const szHomeApp=VIEWS.home;
VIEWS.home=(...a)=>{const v=szHomeApp(...a);if(DB.fit.on)v.h=v.h.replace('<div class="card occ"',szHome()+'<div class="card occ"');return v};

/* ---------- obrazovka Služby fitka ---------- */
VIEWS.sluzby=()=>{const D=DB.sluz;
 if(!DB.fit.on)return{t:"Služby fitka",h:fitOff()};
 if(!D){szNacitaj();return{t:"Služby fitka",h:'<p class="mu" style="text-align:center;margin-top:48px">Načítavam ponuku fitka…</p>'}}
 const T=szTabs(D),k=T.includes(ST.sz.tab)?ST.sz.tab:T[0],d=D.dni.includes(ST.sz.d)?ST.sz.d:D.dni[0];
 // moje rezervácie
 const moje=D.moje.length?`<div class="grp szmj">${D.moje.map(r=>`<div class="rw"><span class="szi sm">${SZI(SZIK[r.styp]||SZIK.ine,19)}</span><span class="szm"><b>${esc(r.n)}</b><span class="mu sm">${szKedy(r.d,r.cas)}${r.tr?" · "+esc(r.tr):""}${r.cena?" · "+szE(r.cena):""}</span></span><button class="lnk2" style="color:var(--bad)" data-a="szZrus" data-i="${r.id}">Zrušiť</button></div>`).join("")}</div>`:"";
 const dni=`<div class="szd">${D.dni.map((x,i)=>`<button class="${x==d?"on":""}" data-a="szDen" data-i="${x}"><span>${i==0?"Dnes":i==1?"Zajtra":SZDN[szWd(x)]}</span><b>${+x.slice(8)}</b></button>`).join("")}</div>`;
 let zoz;
 if(k=="lekcia"){const L=D.lekcie.filter(l=>l.d==d);
  zoz=L.map(l=>{const vol=l.kap-l.obs,p=Math.min(100,l.obs/l.kap*100);
   return `<div class="card szl"><div class="szlt"><b>${l.cas.replace(/^0/,"")}</b><span class="mu sm">${l.min} min</span></div><div class="szm"><b>${esc(l.n)}</b><span class="mu sm">${esc([l.tr,l.sala].filter(Boolean).join(" · "))}</span><span class="szk"><i style="width:${p}%;${vol<=2?"background:#f59e0b":""}"></i></span><span class="mu sm">${vol>0?`${vol} ${vol==1?"voľné miesto":vol<5?"voľné miesta":"voľných miest"}`:"Plná"}</span></div>
    ${l.moja?`<button class="btn g pillb" data-a="szZrusL" data-i="${l.id}|${l.d}">✓ Ideš</button>`:`<button class="btn pillb" ${vol>0?`data-a="sheet" data-v="szrez" data-i="l|${l.id}|${l.d}"`:"disabled"}>${vol>0?"Prihlásiť":"Plná"}</button>`}</div>`}).join("")||'<p class="mu szp">V tento deň nie je žiadna lekcia.</p>'}
 else zoz=D.sluzby.filter(s=>s.typ==k).map(s=>{const t=s.t[d]||[],vol=t.filter(x=>x[1]);
  return `<div class="card szs"><div class="row" style="align-items:flex-start"><div class="szm"><b>${esc(s.n)}</b><span class="mu sm">${esc([s.tr,s.min+" min"].filter(Boolean).join(" · "))}</span></div><span class="pill szcena">${szE(s.cena)}</span></div>
   ${s.popis?`<div class="mu sm" style="margin-top:4px">${esc(s.popis)}</div>`:""}
   ${vol.length?`<div class="szh">${t.map(([c,v])=>`<button ${v?`data-a="sheet" data-v="szrez" data-i="s|${s.id}|${d}|${c}"`:'disabled class="x"'}>${c.replace(/^0/,"")}</button>`).join("")}</div>`:szDalsi(s,d)}</div>`}).join("");
 return{t:"Služby fitka",h:`${moje}<div class="seg w szseg">${T.map(x=>`<button class="${x==k?"on":""}" data-a="szTab" data-i="${x}">${SZN[x]}</button>`).join("")}</div>${dni}${zoz}`}};

// služba v daný deň nemá voľný termín → tlačidlo na najbližší deň, keď má
const szDalsi=(s,d)=>{const n=DB.sluz.dni.find(x=>x>d&&(s.t[x]||[]).some(t=>t[1]));
 return `<button class="lnk2 sm szdal" ${n?`data-a="szDen" data-i="${n}"`:"disabled"}>${n?`${(s.t[d]||[]).length?"Všetko obsadené":"V tento deň nie"} · najbližšie ${szKedy(n,s.t[n].find(t=>t[1])[0])} ›`:"Tento týždeň už bez voľných termínov"}</button>`};
/* panel zdola: potvrdenie rezervácie (s = "l|id|deň" alebo "s|id|deň|čas") */
SHEETS.szrez=p=>{const[t,id,d,c]=p.split("|"),D=DB.sluz,x=t=="l"?D?.lekcie.find(l=>l.id==id&&l.d==d):D?.sluzby.find(s=>s.id==id);if(!x)return hdl("");
 const cas=t=="l"?x.cas:c,cena=t=="l"?0:x.cena;
 return hdl("")+`<div class="shc szsh"><span class="szi big">${SZI(SZIK[t=="l"?"lekcia":x.typ],30)}</span><h2>${esc(x.n)}</h2><div class="mu">${szKedy(d,cas)} · ${x.min} min</div>
  <div class="grp" style="margin:16px 0 12px;text-align:left">${x.tr?`<div class="rw"><span>${t=="l"?"Vedie":"Kto"}</span><b>${esc(x.tr)}</b></div>`:""}${t=="l"&&x.sala?`<div class="rw"><span>Sála</span><b>${esc(x.sala)}</b></div>`:""}
   <div class="rw"><span>Cena</span><b>${cena?szE(cena)+'<span class="mu sm" style="font-weight:400"> · platí sa na recepcii</span>':"v cene permanentky"}</b></div></div>
  <button class="btn big" style="width:100%" data-a="szRez" data-i="${p}">${t=="l"?"Prihlásiť sa":"Rezervovať"}</button>
  <p class="mu sm" style="text-align:center;margin:10px 0 4px">Zrušiť môžeš najneskôr ${D.storno} h pred začiatkom.</p></div>`};

Object.assign(ACT,{
 szOpen:k=>{ST.sz.tab=k;S[tab].push({v:"sluzby",bt:curT});render("push");szNacitaj(1)},
 szTab:k=>{ST.sz.tab=k;render()},
 szDen:d=>{ST.sz.d=d;render()},
 szRez:async p=>{const[t,id,d,c]=p.split("|");SH=null;render();
  const r=await szPost({op:"nova",typ:t=="l"?"lekcia":"sluzba",id,d,cas:c||""});if(!r)return szNacitaj(1);
  PL.Haptics?.notification({type:"SUCCESS"}).catch(()=>{});await szNacitaj(1);toast(`Rezervované: ${r.n} · ${szKedy(r.d,r.cas)}`,true)},
 szZrus:async id=>{const r=DB.sluz?.moje.find(x=>x.id==id);if(!r||!confirm(`Zrušiť rezerváciu ${r.n} (${szKedy(r.d,r.cas)})?`))return;
  if(await szPost({op:"zrus",id})){await szNacitaj(1);toast("Rezervácia zrušená",true)}},
 // „✓ Ideš“ pri lekcii = zrušiť prihlásenie na lekciu
 szZrusL:s=>{const[id,d]=s.split("|"),r=DB.sluz?.moje.find(x=>x.typ=="lekcia"&&x.ref==id&&x.d==d);if(r)ACT.szZrus(r.id)}});

setTimeout(()=>szNacitaj(1),1500); // po prvom portalSync (fitko pripojené)
setInterval(()=>{if(document.visibilityState=="visible")szNacitaj(1)},60000); // voľné termíny sa menia – obnova každú minútu
