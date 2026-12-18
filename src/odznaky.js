/* ============================================================
   ACHIEVEMENTY (odznaky) v Progrese – počítajú sa zo skutočných údajov appky:
   séria dní, tréningy, rekordy v cvikoch (DB.sess), celková tonáž, strava, váha, vstupy do fitka, Gym sociál.
   Odznak = [kategória, emoji, názov, popis, aktuálna hodnota, cieľ, jednotka] – odomknutý, keď hodnota ≥ cieľ.
   Načítava sa po strava.js a social.js (obaľuje akcie, aby sa dali počítať fotky jedla a vstupy).
   ============================================================ */
Object.assign(DB,{cnt:{ai:0,vstupy:0,ranne:0},trMin:{}}); // počítadlá pre odznaky; trMin = dĺžka uložených tréningov v minútach podľa dňa (uložené údaje z telefónu ich prepíšu)

// najlepšia váha v cviku – zahrnie aj variácie z knižnice (napr. „Bench press“ aj „Bench Press (Barbell)“)
const liftBest=re=>Math.max(0,...Object.keys(DB.sess).filter(n=>re.test(n)).map(best));
const trenCount=()=>(DB.demo?DB.freq.reduce((a,b)=>a+b,0):0)+Object.keys(DB.done).length+(DB.tren?.length||0)-new Set((DB.tren||[]).map(t=>t.d)).size; // + ďalšie tréningy v ten istý deň; história týždňov + tréningy v appke

/* ---------- štatistiky na profile (Nastavenia aj verejný profil v Gym sociáli) ----------
   hodiny v gyme = súčet dĺžok uložených tréningov (DB.trMin, zapisuje wsave v trening-suhrn.js);
   v ukážkových údajoch má tréning bez zapísanej dĺžky priemerne 65 min. */
const gymHod=()=>(Object.values(DB.trMin).reduce((a,b)=>a+b,0)+(DB.demo?(trenCount()-Object.keys(DB.done).filter(k=>DB.trMin[k]).length)*65:0))/60;
const staty=()=>({h:f1(gymHod()),n:trenCount(),kg:Math.round(ton())});
const trSl=n=>n==1?"tréning":n>1&&n<5?"tréningy":"tréningov";
const SIC={h:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',n:'<path d="M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12"/>',kg:'<path d="M7 9h10l2 11H5z"/><circle cx="12" cy="6" r="3"/>'};
// tri políčka bez nadpisov: ikona + hodnota s jednotkou (st = {h, n, kg}; od iných ľudí prichádza zo servera)
function statyHTML(st){if(!st)return "";const lb=ST.unit!="kg",kg=Math.round(lb?st.kg*2.2046:st.kg),
  ic=k=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SIC[k]}</svg>`;
 return `<div class="pst"><div>${ic("h")}<b>${String(st.h<10?st.h:Math.round(st.h)).replace(".",",")}<small> h</small></b></div><div>${ic("n")}<b>${st.n}<small> ${trSl(st.n)}</small></b></div><div>${ic("kg")}<b>${kg.toLocaleString("sk-SK")}<small> ${lb?"lb":"kg"}</small></b></div></div>`}

function odznaky(){const W=DB.wt,bw=W.at(-1)[1],B=liftBest(/^bench press/i),D=liftBest(/^(drep|squat)/i),M=liftBest(/^(mŕtvy ťah|deadlift)/i),
 T=trenCount(),t=ton()/1000,me=SO.feed.some(f=>f.uid=="me"),mut=SO.users.filter(u=>mutual(u.id)).length,
 jedla=MEALS.filter(m=>(DB.fm[m]||[]).length).length,caf=sum("caf");
 return [
  ["Konzistencia","🔥","Prvý týždeň","Trénuj 7 dní po sebe bez vynechania.",streak(),7,"dní"],
  ["Konzistencia","🔥","Mesiac v kuse","Séria 30 dní.",streak(),30,"dní"],
  ["Konzistencia","🌋","Nezastaviteľný","Séria 100 dní.",streak(),100,"dní"],
  ["Konzistencia","📅","Štyrikrát týždenne","Aspoň 4 tréningy za posledný týždeň.",freq8().at(-1),4,"×"],
  ["Konzistencia","🗓️","Dva mesiace disciplíny","8 týždňov po sebe aspoň 3 tréningy.",freq8().filter(x=>x>=3).length,8,"týž."],
  ["Konzistencia","🧭","Mám plán","Zapni si rutinu – tréningy sa samé zapíšu do kalendára.",DB.rut.on?1:0,1,""],
  ["Tréningy","✅","Prvý tréning v appke","Dokonči tréning s odfajknutými sériami.",Object.keys(DB.done).length,1,""],
  ["Tréningy","🏅","10 tréningov","Spolu 10 tréningov.",T,10,""],
  ["Tréningy","🎖️","50 tréningov","Spolu 50 tréningov.",T,50,""],
  ["Tréningy","🏆","100 tréningov","Spolu 100 tréningov.",T,100,""],
  ["Tréningy","💯","250 tréningov","Spolu 250 tréningov – skutočný veterán.",T,250,""],
  ["Tréningy","🏗️","50 ton","Celková zdvihnutá váha 50 ton.",Math.round(t),50,"t"],
  ["Tréningy","🏗️","150 ton","Celková zdvihnutá váha 150 ton.",Math.round(t),150,"t"],
  ["Tréningy","🚀","500 ton","Celková zdvihnutá váha 500 ton.",Math.round(t),500,"t"],
  ["Sila","🏋️","Bench 60 kg","Bench press 60 kg.",B,60,"kg"],
  ["Sila","🏋️","Bench 80 kg","Bench press 80 kg.",B,80,"kg"],
  ["Sila","💪","Bench 100 kg","Bench press 100 kg – klasika.",B,100,"kg"],
  ["Sila","🦍","Bench vlastnej váhy","Zatlač na bench toľko, koľko vážiš.",B,Math.round(bw),"kg"],
  ["Sila","🦵","Drep 100 kg","Drep so 100 kg.",D,100,"kg"],
  ["Sila","🦵","Drep 140 kg","Drep so 140 kg.",D,140,"kg"],
  ["Sila","⚡","Mŕtvy ťah 150 kg","Mŕtvy ťah 150 kg.",M,150,"kg"],
  ["Sila","⚡","Mŕtvy ťah 200 kg","Mŕtvy ťah 200 kg.",M,200,"kg"],
  ["Sila","👑","Klub 300","Bench + drep + mŕtvy ťah spolu 300 kg.",B+D+M,300,"kg"],
  ["Sila","👑","Klub 400","Bench + drep + mŕtvy ťah spolu 400 kg.",B+D+M,400,"kg"],
  ["Strava","🥩","Bielkoviny splnené","Dnes dosiahni denný cieľ bielkovín.",Math.round(sum("p")),DB.goal.p,"g"],
  ["Strava","💧","Hydratovaný","Dnes vypi denný cieľ vody.",DB.water,DB.waterGoal,"ml"],
  ["Strava","🍽️","Všetko zapísané","Zapíš dnes aspoň 4 jedlá dňa.",jedla,4,""],
  ["Strava","📸","AI kuchár","Zapíš jedlo z fotky.",DB.cnt.ai,1,""],
  ["Strava","📸","Fotograf jedál","Zapíš 25 jedál z fotky.",DB.cnt.ai,25,""],
  ["Strava","☕","Kofeín pod kontrolou","Zapíš kofeín a ostaň pod denným limitom.",caf>0&&caf<=DB.g2.caf?1:0,1,""],
  ["Strava","💊","Suplementy splnené","Dnes užij všetky suplementy.",DB.supps.filter(x=>x.done).length,DB.supps.length,""],
  ["Telo","⚖️","Pravidelné váženie","Zapíš váhu 8-krát.",W.length,8,"×"],
  ["Telo","📈","+2 kg svalov","Pribudni 2 kg svalovej hmoty.",f1(W.at(-1)[2]-W[0][2]),2,"kg"],
  ["Fitko a komunita","🚪","Prvý vstup cez appku","Vstúp do fitka cez NFC alebo QR v appke.",DB.cnt.vstupy||(DB.me.gym?1:0),1,""],
  ["Fitko a komunita","🌅","Ranné vtáča","Príď do fitka pred 7:00.",DB.cnt.ranne,1,""],
  ["Fitko a komunita","📝","Prvý príspevok","Pridaj príspevok do Gym sociálu.",me?1:0,1,""],
  ["Fitko a komunita","🤝","Partia do fitka","Maj 3 vzájomných kamarátov.",mut,3,""],
  ["Fitko a komunita","👥","10 sledovateľov","Získaj 10 sledovateľov.",usr("me").nfl,10,""]]} // počet sledovateľov posiela server (nfl)

// náročnosť odznaku (1 = ľahký … 10 = najťažší) – podľa nej je na karte v Progrese 8 najťažších odomknutých
const ODZ_TAZ={"Prvý týždeň":4,"Mesiac v kuse":7,"Nezastaviteľný":10,"Štyrikrát týždenne":3,"Dva mesiace disciplíny":6,"Mám plán":1,
 "Prvý tréning v appke":1,"10 tréningov":2,"50 tréningov":5,"100 tréningov":7,"250 tréningov":9,"50 ton":5,"150 ton":7,"500 ton":9,
 "Bench 60 kg":3,"Bench 80 kg":5,"Bench 100 kg":7,"Bench vlastnej váhy":6,"Drep 100 kg":5,"Drep 140 kg":7,"Mŕtvy ťah 150 kg":6,"Mŕtvy ťah 200 kg":8,"Klub 300":6,"Klub 400":8,
 "Bielkoviny splnené":2,"Hydratovaný":1,"Všetko zapísané":2,"AI kuchár":1,"Fotograf jedál":4,"Kofeín pod kontrolou":1,"Suplementy splnené":1,
 "Pravidelné váženie":3,"+2 kg svalov":6,"Prvý vstup cez appku":1,"Ranné vtáča":2,"Prvý príspevok":1,"Partia do fitka":3,"10 sledovateľov":4};
const odzOk=a=>a[4]>=a[5];
// karta v Progrese: jedno pole s 8 ikonami – najťažšie odomknuté (keď ich je menej, doplnia sa zamknuté s najväčším pokrokom)
function odzHTML(){const L=odznaky(),ok=L.filter(odzOk).length,
  T=L.map((a,i)=>[a,i]).sort(([a],[b])=>odzOk(b)-odzOk(a)||(odzOk(a)?(ODZ_TAZ[b[2]]||0)-(ODZ_TAZ[a[2]]||0):b[4]/b[5]-a[4]/a[5])).slice(0,8);
 return `<button class="card odzk" data-a="go" data-v="odznaky"><div class="row"><b>Achievements</b><span class="mu sm">${ok}/${L.length} ›</span></div>
  <div class="odz">${T.map(([a])=>`<span class="bdg ${odzOk(a)?"":"lk"}"><i class="ois">${odzSvg(a)}</i></span>`).join("")}</div></button>`}
// celé okno so všetkými odznakmi: po kategóriách, zamknuté ukazujú, koľko chýba
function odzVsetky(){const L=odznaky();
 return [...new Set(L.map(a=>a[0]))].map(k=>`<div class="card"><b class="sm">${k}</b><div class="odz">${L.map((a,i)=>[a,i]).filter(([a])=>a[0]==k).map(([a,i])=>{const hot=a[4]>=a[5];
  return `<button class="bdg ${hot?"":"lk"}" data-a="odz" data-i="${i}"><i class="ois">${odzSvg(a)}</i><span>${a[2]}</span>${hot?'<em class="ok">✓</em>':`<em>${a[4]}/${a[5]}${a[6]?" "+a[6]:""}</em><s style="width:${Math.min(100,Math.max(0,a[4]/a[5]*100))}%"></s>`}</button>`}).join("")}</div></div>`).join("")}

VIEWS.odznaky=()=>{const L=odznaky();return{t:`Achievements · ${L.filter(odzOk).length}/${L.length}`,h:odzVsetky()}};

Object.assign(ACT,{
 odz:i=>{const a=odznaky()[i];toast(`${a[1]} ${a[2]} – ${a[3]}${a[4]>=a[5]?" ✓ Odomknuté!":` (${a[4]}/${a[5]}${a[6]?" "+a[6]:""})`}`)}
});
// počítadlá: jedlá zapísané z AI fotky a vstupy do fitka (aj ranné)
{const sadd0=ACT.sadd;ACT.sadd=()=>{const n=SCAN?SCAN.items.filter(x=>x.sel&&x.g>0).length:0;sadd0();if(!SCAN)DB.cnt.ai+=n};}
// vstupy do fitka počíta vstupOk() v src/vstup.js

/* ---------- kreslené medaily odznakov (SVG, bez cudzích obrázkov) ----------
   farba stredu = kategória, kov okraja = náročnosť (ODZ_TAZ: 1–3 bronz, 4–6 striebro, 7–8 zlato, 9–10 platina),
   v strede ikona odznaku (ODZ_IKO), dole stuhy a štítok s cieľom. Zamknuté sú sivé (CSS .bdg.lk). */
const ODZ_KAT={"Konzistencia":["#ffb04d","#c2410c"],"Tréningy":["#3fe0ea","#06707a"],"Sila":["#ff6b7a","#9f1239"],"Strava":["#6ee28a","#15803d"],"Telo":["#c4a3ff","#6d28d9"],"Fitko a komunita":["#6cb6ff","#1d4ed8"]};
const ODZ_KOV=[["#ffd2a8","#c0763a","#6b3410"],["#ffffff","#b9c2cc","#5b6470"],["#fff6b0","#eab308","#854d0e"],["#f0fdff","#7dd3fc","#6d28d9"]];
const ODZ_ICO={
 flame:'<path d="M12 2.5c.6 3.2 5.8 5.6 5.8 11a5.8 5.8 0 0 1-11.6 0c0-2.6 1.3-4.4 2.6-5.6.1 2 .9 3.2 2 3.6-.8-3.2.2-6.4 1.2-9z" fill="#fff"/><path d="M12 12.2c1.8 1.7 2.8 3 2.8 4.6a2.8 2.8 0 0 1-5.6 0c0-1.5 1-2.8 2.8-4.6z" fill="#ffb43a"/>',
 volcano:'<path d="M2.5 20.5 8.5 10h7l6 10.5z" fill="#fff"/><path d="M8.5 10h7l-1.2 2.2-1.3-1-1 2.2-1.2-1.6-1.1 1.2z" fill="#ff5b2e"/><path d="M12 13.4v3.6M10.6 15.5l-.6 3M13.6 14.8l.5 2.4" stroke="#ff5b2e" stroke-width="1.3" stroke-linecap="round"/><circle cx="10" cy="6.4" r="1.6" fill="#fff" opacity=".8"/><circle cx="13.4" cy="4.2" r="2" fill="#fff" opacity=".65"/><circle cx="16.6" cy="6.8" r="1.3" fill="#fff" opacity=".5"/>',
 cal:'<rect x="3.5" y="5" width="17" height="15.5" rx="2.6" fill="#fff"/><path d="M3.5 7.6A2.6 2.6 0 0 1 6.1 5h11.8a2.6 2.6 0 0 1 2.6 2.6V10h-17z" fill="K"/><rect x="7" y="3" width="2" height="4.2" rx="1" fill="#fff"/><rect x="15" y="3" width="2" height="4.2" rx="1" fill="#fff"/>'+[12.2,15.2,18].map(y=>[6.4,9.6,12.8,16].map(x=>`<rect x="${x}" y="${y}" width="1.8" height="1.6" rx=".4" fill="K" opacity=".4"/>`).join("")).join("")+'<path d="M12 15.6l1.6 1.6 3.6-3.8" stroke="K" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
 compass:'<circle cx="12" cy="12" r="9.2" fill="#fff"/><circle cx="12" cy="12" r="7.2" fill="none" stroke="K" stroke-width=".8" opacity=".45"/><path d="M12 3.6v1.6M12 18.8v1.6M3.6 12h1.6M18.8 12h1.6" stroke="K" stroke-width="1.2" stroke-linecap="round"/><path d="M12 5.8l2.3 6.2H9.7z" fill="#e8413a"/><path d="M12 18.2 9.7 12h4.6z" fill="K"/><circle cx="12" cy="12" r="1.3" fill="#fff" stroke="K" stroke-width=".8"/>',
 check:'<circle cx="12" cy="12" r="9.2" fill="#fff"/><circle cx="12" cy="12" r="7.2" fill="none" stroke="K" stroke-width=".8" opacity=".35"/><path d="M7.5 12.4l3 3 6-6.4" fill="none" stroke="K" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
 medal:'<path d="M6.8 2.5h4.2l2.2 6.4H9zM13 2.5h4.2l-2.2 6.4h-4.2z" fill="#fff" opacity=".7"/><circle cx="12" cy="14.6" r="7" fill="#fff"/><circle cx="12" cy="14.6" r="5.2" fill="none" stroke="K" stroke-width=".8" opacity=".4"/><path d="M12 10.2l1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4z" fill="K"/>',
 trophy:'<path d="M7 3.5h10v5.6a5 5 0 0 1-10 0z" fill="#fff"/><path d="M7 5H4.3v1.4A3.6 3.6 0 0 0 7.6 10M17 5h2.7v1.4A3.6 3.6 0 0 1 16.4 10" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M10.8 13.6h2.4v3.4h-2.4z" fill="#fff"/><path d="M7.4 20.6h9.2l-1-3.8H8.4z" fill="#fff"/><path d="M12 5.2l.8 1.6 1.8.3-1.3 1.2.3 1.8-1.6-.8-1.6.8.3-1.8-1.3-1.2 1.8-.3z" fill="K"/><rect x="9.6" y="18.2" width="4.8" height="1.2" rx=".4" fill="K" opacity=".45"/>',
 ton:'<path d="M8.6 8.6a3.4 3.4 0 0 1 6.8 0" fill="none" stroke="#fff" stroke-width="2.2"/><path d="M6.4 8.8h11.2l2.8 11.7H3.6z" fill="#fff"/><path d="M8.8 12.6h6.4M12 12.6v5.6" stroke="K" stroke-width="2.3" stroke-linecap="round"/>',
 rocket:'<path d="M12 2.4c3.2 2.4 4.6 6 4.2 10.6l-1.7 3h-5l-1.7-3C7.4 8.4 8.8 4.8 12 2.4z" fill="#fff"/><circle cx="12" cy="9" r="2" fill="K"/><circle cx="12" cy="9" r="1" fill="#fff" opacity=".5"/><path d="M7.8 12.4 5 15.5l.5 2.8 3.4-2.3zM16.2 12.4l2.8 3.1-.5 2.8-3.4-2.3z" fill="#fff" opacity=".8"/><path d="M10 16.4h4l-2 5.2z" fill="#ffb43a"/><path d="M11 16.4h2l-1 2.8z" fill="#fff3a8"/>',
 bench:'<rect x="2.5" y="7.2" width="19" height="1.8" rx=".9" fill="#fff"/><rect x="4.2" y="3" width="2.8" height="10.2" rx="1.1" fill="#fff"/><rect x="17" y="3" width="2.8" height="10.2" rx="1.1" fill="#fff"/><rect x="7.3" y="4.6" width="1.7" height="7" rx=".7" fill="#fff" opacity=".8"/><rect x="15" y="4.6" width="1.7" height="7" rx=".7" fill="#fff" opacity=".8"/><path d="M9.5 9v4.6M14.5 9v4.6" stroke="#fff" stroke-width="1.3" opacity=".7"/><rect x="5.5" y="15.2" width="13" height="2.6" rx="1.2" fill="#fff"/><path d="M8 17.8v3.4M16 17.8v3.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>',
 bw:'<rect x="3" y="4.6" width="18" height="1.6" rx=".8" fill="#fff"/><rect x="4.4" y="1.8" width="2.4" height="7.2" rx="1" fill="#fff"/><rect x="17.2" y="1.8" width="2.4" height="7.2" rx="1" fill="#fff"/><rect x="5" y="11" width="14" height="10.2" rx="2.6" fill="#fff"/><path d="M8.4 16a3.6 3.6 0 0 1 7.2 0z" fill="K" opacity=".3"/><path d="M12 16l1.7-2.2" stroke="K" stroke-width="1.3" stroke-linecap="round"/><rect x="9.6" y="17.6" width="4.8" height="1.8" rx=".6" fill="K" opacity=".55"/>',
 squat:'<rect x="2.5" y="9.4" width="19" height="1.7" rx=".85" fill="#fff"/><rect x="3.4" y="6" width="2.6" height="8.5" rx="1" fill="#fff"/><rect x="18" y="6" width="2.6" height="8.5" rx="1" fill="#fff"/><circle cx="12" cy="6.6" r="2" fill="#fff"/><path d="M12 11 11.2 15 15.4 15.6 14.6 21M11.2 15 8 16.4 9 21" stroke="#fff" stroke-width="2.3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
 dead:'<rect x="2.5" y="17.6" width="19" height="1.5" rx=".75" fill="#fff"/><circle cx="5.3" cy="18.3" r="3.5" fill="#fff"/><circle cx="18.7" cy="18.3" r="3.5" fill="#fff"/><circle cx="5.3" cy="18.3" r="2.2" fill="none" stroke="K" stroke-width=".7" opacity=".5"/><circle cx="18.7" cy="18.3" r="2.2" fill="none" stroke="K" stroke-width=".7" opacity=".5"/><circle cx="5.3" cy="18.3" r=".9" fill="K"/><circle cx="18.7" cy="18.3" r=".9" fill="K"/><path d="M13.6 2.2 8.4 10h3.3l-1.3 5.6 5.4-8h-3.4z" fill="#ffd23a" stroke="#fff" stroke-width=".6" stroke-linejoin="round"/>',
 crown:'<path d="M3.5 8.2l4.3 3.6L12 5.2l4.2 6.6 4.3-3.6-1.8 10H5.3z" fill="#fff"/><rect x="5.3" y="18.6" width="13.4" height="2.4" rx="1" fill="#fff"/><circle cx="12" cy="13.8" r="1.6" fill="#e8413a"/><circle cx="8" cy="14.8" r="1" fill="K"/><circle cx="16" cy="14.8" r="1" fill="K"/><circle cx="3.5" cy="7.6" r="1.3" fill="#fff"/><circle cx="20.5" cy="7.6" r="1.3" fill="#fff"/><circle cx="12" cy="4.4" r="1.3" fill="#fff"/>',
 meat:'<path d="M14.6 3.4a6 6 0 0 1 4 10.2c-1.6 1.6-3.7 2-5.6 1.4l-3.3 3.3a1.8 1.8 0 1 1-2.6 2.6 1.8 1.8 0 1 1-2.6-2.6l3.3-3.3c-.6-1.9-.2-4 1.4-5.6a6 6 0 0 1 5.4-6z" fill="#fff"/><path d="M14.6 3.4a6 6 0 0 1 4 10.2c-1.6 1.6-3.7 2-5.6 1.4-.6-1.9-.2-4 1.4-5.6a6 6 0 0 1 .2-6z" fill="#e8735a" opacity=".85"/><path d="M15.4 6.2a3.2 3.2 0 0 1 1.8 4.6" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".7"/>',
 drop:'<path d="M12 2.6c3.6 4.4 6.3 8 6.3 11.5a6.3 6.3 0 0 1-12.6 0c0-3.5 2.7-7.1 6.3-11.5z" fill="#fff"/><path d="M12 9.6c2 2.4 3.4 4.2 3.4 6a3.4 3.4 0 0 1-6.8 0c0-1.8 1.4-3.6 3.4-6z" fill="#7dd3fc"/><path d="M9 14.4a3 3 0 0 0 1.6 2.8" stroke="#fff" stroke-width="1.3" fill="none" stroke-linecap="round"/>',
 plate:'<circle cx="12" cy="12.4" r="7.4" fill="#fff"/><circle cx="12" cy="12.4" r="4.8" fill="none" stroke="K" stroke-width="1" opacity=".45"/><path d="M10 11.2c.8-1.4 3-1.6 4-.2M9.6 13.6h4.8" stroke="K" stroke-width="1.1" stroke-linecap="round" opacity=".6"/><path d="M2.8 3.6v5.6M1.6 3.6v3.8a1.2 1.2 0 0 0 2.4 0V3.6M2.8 9.2V21" stroke="#fff" stroke-width="1.2" stroke-linecap="round" fill="none"/><path d="M21.4 3.2c-1.3.8-1.8 2.6-1.8 5.4h1.8V21" stroke="#fff" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
 cam:'<path d="M8.6 5.4h6.8l1.4 2.2h2.4a2 2 0 0 1 2 2v8.8a2 2 0 0 1-2 2H4.8a2 2 0 0 1-2-2V9.6a2 2 0 0 1 2-2h2.4z" fill="#fff"/><circle cx="12" cy="13.8" r="4.3" fill="K"/><circle cx="12" cy="13.8" r="2.7" fill="none" stroke="#fff" stroke-width=".8" opacity=".6"/><circle cx="10.8" cy="12.6" r="1" fill="#fff" opacity=".7"/><circle cx="18" cy="10.2" r=".9" fill="K"/><path d="M19.6 2.6l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z" fill="#ffd23a"/>',
 cup:'<path d="M4.5 9h12v6.2a4.6 4.6 0 0 1-4.6 4.6H9.1a4.6 4.6 0 0 1-4.6-4.6z" fill="#fff"/><path d="M16.5 10.6h1.6a2.4 2.4 0 0 1 0 4.8h-1.8" stroke="#fff" stroke-width="1.7" fill="none"/><path d="M8 3.4c-.8 1 .8 1.8 0 3M11.5 3.4c-.8 1 .8 1.8 0 3M15 3.4c-.8 1 .8 1.8 0 3" stroke="#fff" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".8"/><path d="M5.6 10.8h9.8" stroke="#8b5a2b" stroke-width="1.6"/><path d="M3 21h15" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>',
 pill:'<g transform="rotate(-40 11 11)"><rect x="2.5" y="7.6" width="17" height="6.8" rx="3.4" fill="#fff"/><path d="M11 7.6h5.1a3.4 3.4 0 0 1 0 6.8H11z" fill="K"/><path d="M5 9.6h4" stroke="K" stroke-width="1" stroke-linecap="round" opacity=".35"/></g><circle cx="18.4" cy="18.2" r="3" fill="#fff"/><path d="M16.3 18.2h4.2" stroke="K" stroke-width=".9" opacity=".5"/>',
 scale:'<rect x="3.5" y="4" width="17" height="16.6" rx="3.4" fill="#fff"/><path d="M7.2 11a4.8 4.8 0 0 1 9.6 0z" fill="K" opacity=".25"/><path d="M8.2 9.2l.7.6M12 7.4v1M15.8 9.2l-.7.6" stroke="K" stroke-width=".9" stroke-linecap="round"/><path d="M12 11l2-2.8" stroke="#e8413a" stroke-width="1.4" stroke-linecap="round"/><rect x="8.4" y="14" width="7.2" height="3.2" rx="1" fill="K" opacity=".55"/>',
 chart:'<rect x="4" y="13.6" width="3.2" height="6.6" rx="1" fill="#fff" opacity=".7"/><rect x="9.2" y="10.6" width="3.2" height="9.6" rx="1" fill="#fff" opacity=".85"/><rect x="14.4" y="7.2" width="3.2" height="13" rx="1" fill="#fff"/><path d="M3.4 10.4 9 6l3.2 2.6 7.2-5.6" stroke="#ffd23a" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M16.2 3h3.4v3.4" stroke="#ffd23a" stroke-width="1.9" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
 door:'<path d="M5 21V4.5A1.5 1.5 0 0 1 6.5 3h8A1.5 1.5 0 0 1 16 4.5V21z" fill="#fff"/><path d="M16 4.2l3.5 1.4V21" stroke="#fff" stroke-width="1.6" fill="none" stroke-linejoin="round"/><rect x="7.4" y="5.8" width="6.2" height="5" rx=".8" fill="K" opacity=".3"/><rect x="7.4" y="12.6" width="6.2" height="6" rx=".8" fill="K" opacity=".18"/><circle cx="13.4" cy="12.2" r="1" fill="K"/><path d="M3 21h18" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>',
 sun:'<path d="M5 17a7 7 0 0 1 14 0z" fill="#ffd23a"/><path d="M8.2 17a3.8 3.8 0 0 1 7.6 0z" fill="#fff3a8"/><path d="M12 3.4v3M5 7l2 2M19 7l-2 2M2.4 12.8H5M19 12.8h2.6" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/><path d="M2.4 17.2h19.2M6 20.6h12" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>',
 note:'<rect x="3.6" y="3.4" width="13" height="17.2" rx="2" fill="#fff"/><rect x="5.8" y="5.6" width="8.6" height="5" rx="1" fill="K" opacity=".3"/><path d="M6 13.2h8M6 16h5" stroke="K" stroke-width="1.2" stroke-linecap="round" opacity=".55"/><path d="M19.8 8.8l1.7 1.7-7.4 7.4-2.5.8.8-2.5z" fill="#ffd23a" stroke="#fff" stroke-width=".7" stroke-linejoin="round"/>',
 team:'<circle cx="12" cy="7.4" r="3.2" fill="#fff"/><path d="M5.8 20.4a6.2 6.2 0 0 1 12.4 0z" fill="#fff"/><circle cx="4.8" cy="9.6" r="2.4" fill="#fff" opacity=".7"/><path d="M.8 19.6a4 4 0 0 1 6.4-3.4 7.6 7.6 0 0 0-1.6 3.4z" fill="#fff" opacity=".7"/><circle cx="19.2" cy="9.6" r="2.4" fill="#fff" opacity=".7"/><path d="M23.2 19.6a4 4 0 0 0-6.4-3.4 7.6 7.6 0 0 1 1.6 3.4z" fill="#fff" opacity=".7"/>',
 fol:'<circle cx="9.8" cy="8" r="3.7" fill="#fff"/><path d="M2.8 20.6a7 7 0 0 1 14 0z" fill="#fff"/><circle cx="18" cy="8.4" r="3.9" fill="K" stroke="#fff" stroke-width="1.4"/><path d="M18 6.5v3.8M16.1 8.4h3.8" stroke="#fff" stroke-width="1.5" stroke-linecap="round"/>'};
// názov odznaku → [ikona, štítok]
const ODZ_IKO={"Prvý týždeň":["flame","7"],"Mesiac v kuse":["flame","30"],"Nezastaviteľný":["volcano","100"],"Štyrikrát týždenne":["cal","4×"],"Dva mesiace disciplíny":["cal","8×3"],"Mám plán":["compass",""],
 "Prvý tréning v appke":["check","1"],"10 tréningov":["medal","10"],"50 tréningov":["medal","50"],"100 tréningov":["trophy","100"],"250 tréningov":["trophy","250"],"50 ton":["ton","50 t"],"150 ton":["ton","150 t"],"500 ton":["rocket","500 t"],
 "Bench 60 kg":["bench","60 kg"],"Bench 80 kg":["bench","80 kg"],"Bench 100 kg":["bench","100 kg"],"Bench vlastnej váhy":["bw","1×BW"],"Drep 100 kg":["squat","100 kg"],"Drep 140 kg":["squat","140 kg"],"Mŕtvy ťah 150 kg":["dead","150 kg"],"Mŕtvy ťah 200 kg":["dead","200 kg"],"Klub 300":["crown","300"],"Klub 400":["crown","400"],
 "Bielkoviny splnené":["meat",""],"Hydratovaný":["drop",""],"Všetko zapísané":["plate","4"],"AI kuchár":["cam","AI"],"Fotograf jedál":["cam","25"],"Kofeín pod kontrolou":["cup",""],"Suplementy splnené":["pill",""],
 "Pravidelné váženie":["scale","8×"],"+2 kg svalov":["chart","+2 kg"],"Prvý vstup cez appku":["door",""],"Ranné vtáča":["sun","7:00"],"Prvý príspevok":["note",""],"Partia do fitka":["team","3"],"10 sledovateľov":["fol","10"]};
let ODZ_N=0;
// hviezdica/vlnka okolo stredu (32, 29): n cípov, vonkajší a vnútorný polomer
const odzTvar=(n,r1,r2)=>`<polygon points="${Array.from({length:n*2},(_,i)=>{const r=i%2?r2:r1,u=Math.PI*i/n-Math.PI/2;return `${(32+r*Math.cos(u)).toFixed(1)},${(29+r*Math.sin(u)).toFixed(1)}`}).join(" ")}"`;
function odzSvg(a){const id="og"+(++ODZ_N),[sv,tm]=ODZ_KAT[a[0]]||ODZ_KAT["Tréningy"],t=ODZ_TAZ[a[2]]||1,v=t<=3?0:t<=6?1:t<=8?2:3,K=ODZ_KOV[v],[ik,lb]=ODZ_IKO[a[2]]||["medal",""],
  okraj=v==0?'<circle cx="32" cy="29" r="27"':v==1?odzTvar(14,28,25.6):v==2?odzTvar(16,29.5,25.4):odzTvar(8,30.5,24.2),w=Math.max(22,lb.length*5.4+10);
 return `<svg viewBox="0 0 64 64" aria-hidden="true"><defs>
<linearGradient id="${id}k" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${K[0]}"/><stop offset=".5" stop-color="${K[1]}"/><stop offset="1" stop-color="${K[2]}"/></linearGradient>
<radialGradient id="${id}s" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="${sv}"/><stop offset="1" stop-color="${tm}"/></radialGradient></defs>
<path d="M21 42 14.5 61l6.2-3.2 4.3 5 5.2-17z" fill="${tm}"/><path d="M43 42l6.5 19-6.2-3.2-4.3 5-5.2-17z" fill="${tm}"/><path d="M21 42l-3.4 10 3 .2L25 45z" fill="#fff" opacity=".18"/>
${okraj} fill="url(#${id}k)"/>${v==3?odzTvar(8,27.5,25).replace("<polygon",'<polygon transform="rotate(22.5 32 29)"')+` fill="url(#${id}k)" opacity=".7"/>`:""}
<circle cx="32" cy="29" r="22.2" fill="${K[2]}" opacity=".55"/><circle cx="32" cy="29" r="21" fill="url(#${id}s)"/>
<circle cx="32" cy="29" r="18.6" fill="none" stroke="#fff" stroke-width=".8" opacity=".35" stroke-dasharray="1.4 2"/>
<g transform="translate(17.6 14.6) scale(1.2)"><g transform="translate(.5 .7)" opacity=".22" style="filter:brightness(0)">${ODZ_ICO[ik].replace(/"K"/g,'"#000"')}</g>${ODZ_ICO[ik].replace(/"K"/g,`"${tm}"`)}</g>
<path d="M14 22a19 19 0 0 1 28-12" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".28"/>
${v>=2?`<path d="M32 .8l1 2.2 2.4.3-1.8 1.6.5 2.4-2.1-1.2-2.1 1.2.5-2.4-1.8-1.6 2.4-.3z" fill="${K[0]}" stroke="${K[2]}" stroke-width=".5"/>`:""}
${lb?`<rect x="${32-w/2}" y="47.5" width="${w}" height="11" rx="3" fill="${K[2]}" stroke="url(#${id}k)" stroke-width="1.2"/><text x="32" y="55.6" text-anchor="middle" font-size="7.6" font-weight="800" fill="#fff" font-family="system-ui,-apple-system,sans-serif">${lb}</text>`:""}</svg>`}
