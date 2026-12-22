/* ============================================================
   PROFIL POUŽÍVATEĽA v Gym sociáli (môj aj cudzí)
   Hore fotka, čísla a meno, pod tým tlačidlá a štatistiky, dole prepínač Príspevky | Tréning:
   • Príspevky = mriežka fotiek
   • Tréning   = tento týždeň, tréningy s cvikmi (dajú sa skopírovať) a posledné odcvičené
   Pri súkromnom účte pošle server obsah len pri vzájomnom sledovaní (u.otv). Načíta sa po social.js.
   ============================================================ */
let PFT={}; // zvolená záložka podľa profilu
const PIK={grid:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
 cin:'<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>'};
// vlastný alebo cudzí týždeň: 7 krúžkov, dnešok zvýraznený
const pfTyz=(sp)=>`<div class="pfw">${SPLIT_D.map(d=>{const w=sp[d]||"Voľno",v=w=="Voľno";return `<div class="${v?"off":""} ${d==WD[TD.getDay()]?"now":""}"><span>${d}</span><i>${v?"–":denIk(w)}</i><b>${v?"Voľno":esc(denTx(w))}</b></div>`}).join("")}</div>`;
// jeden tréning: názov, počet cvikov a sérií, po rozbalení cviky
const pfTr=(id,n,L,me)=>`<details class="pfd"><summary><span class="pfi">${denIk(n)}</span><span style="flex:1;min-width:0"><b>${esc(denTx(n))}</b><span class="mu sm">${L.length} ${L.length==1?"cvik":L.length<5?"cviky":"cvikov"} · ${sklS(L.reduce((a,e)=>a+(e[1]||1),0))}</span></span><i class="pfs0">›</i></summary>
 <ol>${L.map(e=>`<li><span>${esc(cvN(e[0]))}</span><span class="mu">${e[4]?e[4]+" min":(e[1]||1)+"×"}</span></li>`).join("")}</ol>${me?"":`<button class="btn g" style="width:100%" data-a="kopSpl" data-i="${id}|${esc(n)}">⧉ Skopírovať</button>`}</details>`;
const sklS=n=>n+" "+(n==1?"séria":n>1&&n<5?"série":"sérií");
VIEWS.user=id=>{const u=usr(id),me=id=="me";if(!u)return{t:"Profil",h:'<div class="card mu">Profil sa nenašiel.</div>'};
 const mu=me||u.otv||u.fitko,bl=blokL().includes(id),Ps=SO.feed.filter(f=>f.uid==id&&(f.img||u.fitko)),lk=mu?"go":"lockd",M=me?prof():u,zal=PFT[id]||"p";
 const cis=(n,t,a="")=>`<${a?"button":"div"} ${a}><b>${n}</b><span>${t}</span></${a?"button":"div"}>`;
 const hlav=`<div class="pfh"><div class="pfa ${u.gym&&!u.fitko?"gy":""}">${av(u,88)}${me?`<button class="plus" data-a="sheet" data-v="me" data-i="" aria-label="Pridať">${PLUS}</button>`:u.gym&&!u.fitko?'<i class="gd"></i>':""}</div>
  <div class="pfs">${cis(me?Ps.length:u.nz?"–":Math.max(Ps.length,u.np||0),"príspevky")}${cis(u.nfl??"–","sledovatelia",u.nz?"":`data-a="${lk}" data-v="fl" data-i="${id}:in"`)}${cis(u.nfo??"–","sleduje",u.nz?"":`data-a="${lk}" data-v="fl" data-i="${id}:out"`)}</div></div>
  <div class="pfn">${u.fitko?`<div class="gymb">🏋️ ÚČET FITKA</div>`:""}<b>${esc(u.n||u.u)}</b>${u.fitko?"":`<span class="mu">@${esc(u.u)}</span>`}${u.note?`<p>💭 ${esc(u.note)}</p>`:""}
   ${u.gym&&!u.fitko||!me&&fMe(id)?`<div class="pfp">${u.gym&&!u.fitko?'<span class="pill ok">Vo fitku</span>':""}${!me&&fMe(id)?`<span class="pill wa">Sleduje ťa</span>`:""}</div>`:""}</div>`;
 const btns=u.fitko?"":me?`<div class="pfb"><button class="btn g" data-a="go" data-v="menoset" data-i="">Upraviť profil</button><button class="btn g" data-a="go" data-v="newpost" data-i="">＋ Príspevok</button></div>`
  :bl?`<div class="pfb"><button class="btn g" data-a="blok" data-i="${id}">Odblokovať</button></div>`
  :`<div class="pfb"><button class="btn ${iFol(id)?"g":""}" data-a="fol" data-i="${id}">${iFol(id)?"Sledované ✓":fMe(id)?"Sledovať späť":"Sledovať"}</button><button class="btn g" data-a="go" data-v="chat" data-i="${id}">Napísať správu</button></div>`;
 const zamok=`<div class="pfl"><svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="3"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3M12 14.5v2.5"/></svg><b>Súkromný účet</b>
  <p class="mu sm">${iFol(id)?`Čaká sa, kým ťa <b>@${esc(u.u)}</b> začne sledovať späť. Potom`:`Sleduj <b>@${esc(u.u)}</b> – keď ťa začne sledovať späť,`} uvidíš split, tréningy, príspevky a koho sleduje. Napísať správu mu môžeš aj teraz.</p></div>`;
 // server si ho po reštarte ešte nepamätá (u.nz) – nie je to súkromný účet, len chýbajú čerstvé údaje
 const neobn=u.nz&&!bl?`<div class="card sm" style="margin-top:14px"><b>Profil sa ešte neobnovil</b><div class="mu">Čerstvé údaje a príspevky uvidíš, keď kamarát otvorí NEXUS.</div></div>`:"";
 const tile=f=>`<button class="gt" data-a="go" data-v="post" data-i="${f.id}" style="background:${f.img?`center/cover url(${f.img})`:grad(u.c)}" aria-label="Príspevok">${f.img?"":`<span>${esc(f.txt.slice(0,40))}</span>`}</button>`;
 const prisp=()=>Ps.length?`<div class="gr">${Ps.map(tile).join("")}</div>`:`<div class="pfl"><svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.5">${PIK.grid}</svg><b>${!mu&&u.np?"Príspevky uvidíš, keď sa budete sledovať navzájom.":"Zatiaľ žiadne príspevky."}</b></div>`;
 const sx=Object.entries(M.sx||{}).filter(([,L])=>L.length),tren=()=>`${M.split?`<div class="lab">Tento týždeň</div>${pfTyz(M.split)}${!me&&M.sx?`<button class="btn g" style="width:100%;margin-top:10px" data-a="kopTyz" data-i="${id}">⧉ Skopírovať celý týždeň</button>`:""}`:""}
  ${sx.length?`<div class="lab">Tréningy</div>${sx.map(([n,L])=>pfTr(id,n,L,me)).join("")}`:""}
  ${M.tr?.length?`<div class="lab">Posledné tréningy</div><div class="grp">${M.tr.map(t=>`<div class="rw"><span class="row" style="gap:10px;min-width:0"><span class="pfi">${denIk(t[1])}</span><span><b>${esc(denTx(t[1]))}</b>${t[2]?`<div class="mu sm">${esc(t[2])}</div>`:""}</span></span><span class="mu sm">${esc(t[0])}</span></div>`).join("")}</div>`:""}
  ${M.split||sx.length||M.tr?.length?"":'<div class="pfl"><b>Zatiaľ žiadne tréningy.</b></div>'}
  ${me||M.hi?.length||M.hf?.length?`<div class="pfb" style="margin-top:14px">${histBtn(id,"t","Tréningy")}${histBtn(id,"s","Strava")}</div>`:""}`; // história tréningov a stravy (src/historia.js)
 const zalozky=u.fitko||!mu?"":`<div class="pft" role="tablist">${[["p","Príspevky",PIK.grid],["t","Tréning",PIK.cin]].map(([k,n,i])=>`<button role="tab" aria-selected="${zal==k}" class="${zal==k?"on":""}" data-a="pfZal" data-v="${k}" data-i="${id}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round">${i}</svg>${n}</button>`).join("")}</div>`;
 return{t:u.fitko?u.n:"@"+u.u,r:me||u.fitko||bl?"":`<button data-a="sheet" data-v="pfmenu" data-i="${id}" aria-label="Viac možností">⋯</button>`,
  h:hlav+btns+(u.fitko?"":statyHTML(me?staty():u.st))+neobn+(mu?zalozky+(zal=="t"&&!u.fitko?tren():u.nz?"":prisp()):u.nz&&iFol(id)?"":zamok)}};
SHEETS.pfmenu=id=>{const u=usr(id);return hdl("@"+esc(u?.u||""))+`<div class="shc"><div class="grp"><button class="rw" data-a="pfZdiel" data-i="${id}"><b>Zdieľať profil</b><span class="mu">›</span></button><button class="rw" data-a="pfBlok" data-i="${id}"><b style="color:var(--bad)">Zablokovať @${esc(u?.u||"")}</b><span class="mu">›</span></button></div></div>`};
Object.assign(ACT,{pfZal:(s,b)=>{PFT[s]=b.dataset.v;render()},
 pfBlok:s=>{SH=null;render();ACT.blok(s)},
 pfZdiel:async s=>{const u=usr(s),d={title:"NEXUS",text:`Pozri si profil @${u.u} v appke NEXUS – nájdeš ho cez lupu na Domove.`};SH=null;render();
  try{if(PL.Share)await PL.Share.share(d);else if(navigator.share)await navigator.share(d);else{await navigator.clipboard.writeText(d.text);toast("Skopírované")}}catch(e){}}});
