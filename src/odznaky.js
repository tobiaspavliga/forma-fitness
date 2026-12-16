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
  <div class="odz">${T.map(([a])=>`<span class="bdg ${odzOk(a)?"":"lk"}"><i>${a[1]}</i></span>`).join("")}</div></button>`}
// celé okno so všetkými odznakmi: po kategóriách, zamknuté ukazujú, koľko chýba
function odzVsetky(){const L=odznaky();
 return [...new Set(L.map(a=>a[0]))].map(k=>`<div class="card"><b class="sm">${k}</b><div class="odz">${L.map((a,i)=>[a,i]).filter(([a])=>a[0]==k).map(([a,i])=>{const hot=a[4]>=a[5];
  return `<button class="bdg ${hot?"":"lk"}" data-a="odz" data-i="${i}"><i>${a[1]}</i><span>${a[2]}</span>${hot?'<em class="ok">✓</em>':`<em>${a[4]}/${a[5]}${a[6]?" "+a[6]:""}</em><s style="width:${Math.min(100,Math.max(0,a[4]/a[5]*100))}%"></s>`}</button>`}).join("")}</div></div>`).join("")}

VIEWS.odznaky=()=>{const L=odznaky();return{t:`Achievements · ${L.filter(odzOk).length}/${L.length}`,h:odzVsetky()}};

Object.assign(ACT,{
 odz:i=>{const a=odznaky()[i];toast(`${a[1]} ${a[2]} – ${a[3]}${a[4]>=a[5]?" ✓ Odomknuté!":` (${a[4]}/${a[5]}${a[6]?" "+a[6]:""})`}`)}
});
// počítadlá: jedlá zapísané z AI fotky a vstupy do fitka (aj ranné)
{const sadd0=ACT.sadd;ACT.sadd=()=>{const n=SCAN?SCAN.items.filter(x=>x.sel&&x.g>0).length:0;sadd0();if(!SCAN)DB.cnt.ai+=n};}
// vstupy do fitka počíta vstupOk() v src/vstup.js
