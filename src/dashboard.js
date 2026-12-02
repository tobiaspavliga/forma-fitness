/* ============================================================
   4) DASHBOARD PRE MAJITEĽA
   ============================================================ */
const dt={
 analytics(){const pct=Math.round(DB.occ/DB.cap*100),h=new Date().getHours();
  return `<div class="kpis"><div class="card"><div class="mu sm">Práve vo fitku</div><h2>${DB.occ} / ${DB.cap}</h2><div class="bar" style="margin-top:8px"><b style="width:${pct}%"></b></div></div>
  <div class="card"><div class="mu sm">Vstupy dnes</div><h2>${DB.week[0]+0}</h2></div><div class="card"><div class="mu sm">Tento týždeň</div><h2>${DB.week.reduce((a,b)=>a+b)}</h2></div><div class="card"><div class="mu sm">Tento mesiac</div><h2>${DB.month.reduce((a,b)=>a+b)}</h2></div></div>
  <div class="card"><b>Vyťaženosť počas dňa (priemer)</b>${bars(DB.hourly,DB.hours,Math.max(0,Math.min(13,h-6)))}</div>
  <div class="card"><b>Vstupy za posledných 7 dní</b>${bars(DB.week,["Po","Ut","St","Št","Pi","So","Ne"])}</div>`},
 members(){return `<div class="card wrap"><div class="row" style="margin-bottom:8px"><b>Členovia (${DB.members.length})</b></div><table><tr><th>Meno</th><th>Permanentka</th><th>Platí do</th><th>Stav</th></tr>${DB.members.map(m=>`<tr><td>${m[0]}</td><td>${m[1]}</td><td>${m[2]}</td><td><span class="pill ${m[3]?'ok':'no'}">${m[3]?'Aktívna':'Expirovaná'}</span></td></tr>`).join("")}</table></div>
  <div class="card wrap"><b>História nákupov a predĺžení</b><table><tr><th>Člen</th><th>Produkt</th><th>Suma</th><th>Dátum</th></tr>${DB.tx.map(t=>`<tr><td>${t[0]}</td><td>${t[1]}</td><td>${t[2]} €</td><td>${t[3]}</td></tr>`).join("")}</table></div>`},
 scanner(){return `<div class="card"><b>Recepcia – overenie QR kódu</b><p class="mu sm">V ostrej verzii číta kamera alebo USB čítačka. Tu vyber kód alebo ho zadaj.</p>
  <div class="row"><select id="scSel">${DB.members.map(m=>`<option>${m[4]}</option>`).join("")}</select><button class="btn" id="scGo">Skenovať</button></div>
  <div class="row" style="margin-top:8px"><input id="scIn" placeholder="…alebo zadaj kód ručne"><button class="btn g" id="scMan">Overiť</button></div></div>
  <div class="scanres card" id="scRes" style="background:var(--card)"><span class="mu">Čakám na sken…</span></div>`},
 machines(){return `<div class="card wrap"><b>Vybavenie a predpokladané čakanie</b><p class="mu sm">Cvičenci v appke vidia odhad rady podľa počtu strojov a ľudí.</p><table><tr><th>Stroj</th><th>Počet</th><th>Ľudí čaká</th><th>Odhad rady</th></tr>${DB.machines.map((m,i)=>{const w=Math.round(m[2]/m[1]*3.5);return `<tr><td>${m[0]}</td><td><button class="btn g" data-m="${i}-1" style="padding:2px 9px">−</button> ${m[1]} <button class="btn g" data-m="${i}+1" style="padding:2px 9px">+</button></td><td>${m[2]}</td><td><span class="pill ${w<6?'ok':w<12?'wa':'no'}">${w} min</span></td></tr>`}).join("")}</table></div>
  <div class="card row"><input id="nmN" placeholder="Nový stroj"><button class="btn" id="nmB" style="white-space:nowrap">Pridať stroj</button></div>`},
 /* oznamy fitka – objavia sa v Gym sociáli všetkým cvičencom (server/social.js, účet „fitko“) */
 oznamy(){if(!OZ)ozLoad();return `<div class="card"><b>Nový oznam</b><textarea id="ozT" maxlength="500" rows="3" placeholder="Napr. Na Vianoce máme otvorené 8:00 – 14:00" style="width:100%;margin:10px 0"></textarea><button class="btn" id="ozB">Zverejniť</button></div>
  <div class="card wrap"><b>Zverejnené</b>${OZ?OZ.map(p=>`<div class="row" style="padding:10px 0;border-top:1px solid var(--line);gap:12px"><div><div>${esc(p.txt)}</div><div class="mu sm">${new Date(p.ts).toLocaleString("sk-SK")} · ❤️ ${p.likes} · 💬 ${p.cm.length}</div></div><button class="btn g" data-oz="${p.id}">Zmazať</button></div>`).join("")||'<p class="mu sm">Zatiaľ žiadne.</p>':'<p class="mu sm">Načítavam…</p>'}</div>`},
 finance(){const gross=DB.tx.reduce((a,t)=>a+t[2],0),com=gross*DB.commission;
  return `<div class="kpis"><div class="card"><div class="mu sm">Tržby cez platformu</div><h2>${gross} €</h2></div><div class="card"><div class="mu sm">Provízia (${DB.commission*100} %)</div><h2>${f1(com)} €</h2></div><div class="card"><div class="mu sm">Výplata pre fitko</div><h2>${f1(gross-com)} €</h2></div></div>
  <div class="card"><b>Tržby podľa produktu</b>${bars(DB.tx.map(t=>t[2]),DB.tx.map(t=>t[1].split(" ")[0]))}</div>
  <div class="card row"><span>Provízia platformy (%)</span><input type="number" id="cm" value="${DB.commission*100}" min="0" max="30" style="width:90px"></div>`}
};
function dashboard(){const n=[["analytics","Analytika"],["members","Členovia"],["scanner","Turniket"],["machines","Stroje"],["oznamy","Oznamy"],["finance","Financie"]];
 $("#root").innerHTML=`<div class="dash"><nav class="side">${n.map(x=>`<button data-dt="${x[0]}" class="${dtab==x[0]?'on':''}">${x[1]}</button>`).join("")}</nav><section><h1 style="margin-bottom:14px">${n.find(x=>x[0]==dtab)[1]}</h1>${dt[dtab]()}</section></div>`;
 $("#root").onclick=e=>{const b=e.target.closest("button");if(!b)return;
  if(b.dataset.dt){dtab=b.dataset.dt;dashboard();scrollTo(0,0);$(".dash section")?.scrollTo(0,0);return} // iná sekcia → od začiatku
  if(b.id=="ozB"){const t=$("#ozT").value.trim();if(t)ozLoad("oznam",{txt:t});return}
  if(b.dataset.oz){if(confirm("Zmazať oznam?"))ozLoad("pdel",{id:b.dataset.oz});return}
  if(b.dataset.m){const[i,op]=b.dataset.m.split(/(?=[+-])/);DB.machines[i][1]=Math.max(1,DB.machines[i][1]+(op=="+1"?1:-1));return dashboard()}
  if(b.id=="nmB"){const v=$("#nmN").value.trim();if(v){DB.machines.push([v,1,0]);dashboard()}}
  if(b.id=="scGo"||b.id=="scMan"){const code=(b.id=="scGo"?$("#scSel").value:$("#scIn").value).trim().toUpperCase(),m=DB.members.find(x=>x[4]==code),r=$("#scRes");
   const ok=m&&m[3]&&new Date(m[2])>=new Date();r.style.background=ok?"rgba(74,222,128,.2)":"rgba(248,113,113,.2)";r.style.color=ok?"var(--ok)":"var(--bad)";
   r.innerHTML=ok?`✓ Platná<div class="sm" style="font-weight:400">${m[0]} · ${m[1]}</div>`:`✕ Neplatná<div class="sm" style="font-weight:400">${m?m[0]+" – členstvo vypršalo":"Neznámy kód"}</div>`;if(ok)DB.occ++}
 };
 const cm=$("#cm");if(cm)cm.onchange=()=>{DB.commission=Math.min(.3,Math.max(0,cm.value/100));dashboard()};
}

/* oznamy fitka zo servera – dashboard vystupuje ako účet „fitko“ (v ostrej verzii po prihlásení majiteľa) */
let OZ=null;
async function ozLoad(op="stav",data={}){
 try{const r=await fetch(API+"/api/social",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({op,me:"fitko",...data})}),j=await r.json();
  if(!r.ok)throw new Error(j.error);OZ=j.feed.filter(p=>p.uid=="fitko")}
 catch(e){OZ=OZ||[];alert("Oznamy sa nepodarilo načítať: "+(e.message||"server nebeží"))}
 if(mode!="app"&&dtab=="oznamy")dashboard()}
