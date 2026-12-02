/* ============================================================
   ACHIEVEMENTY (odznaky) v Progrese – počítajú sa zo skutočných údajov appky:
   séria dní, tréningy, rekordy v cvikoch (DB.sess), celková tonáž, strava, váha, vstupy do fitka, Gym sociál.
   Odznak = [kategória, emoji, názov, popis, aktuálna hodnota, cieľ, jednotka] – odomknutý, keď hodnota ≥ cieľ.
   Načítava sa po strava.js a social.js (obaľuje akcie, aby sa dali počítať fotky jedla a vstupy).
   ============================================================ */
Object.assign(DB,{cnt:{ai:0,vstupy:0,ranne:0}}); // počítadlá pre odznaky (uložené údaje z telefónu ich prepíšu)

// najlepšia váha v cviku – zahrnie aj variácie z knižnice (napr. „Bench press“ aj „Bench Press (Barbell)“)
const liftBest=re=>Math.max(0,...Object.keys(DB.sess).filter(n=>re.test(n)).map(best));
const trenCount=()=>DB.freq.reduce((a,b)=>a+b,0)+Object.keys(DB.done).length; // história týždňov + tréningy v appke

function odznaky(){const W=DB.wt,bw=W.at(-1)[1],B=liftBest(/^bench press/i),D=liftBest(/^(drep|squat)/i),M=liftBest(/^(mŕtvy ťah|deadlift)/i),
 T=trenCount(),t=ton()/1000,me=SO.feed.some(f=>f.uid=="me"),mut=SO.users.filter(u=>mutual(u.id)).length,
 jedla=MEALS.filter(m=>(DB.fm[m]||[]).length).length,caf=sum("caf");
 return [
  ["Konzistencia","🔥","Prvý týždeň","Trénuj 7 dní po sebe bez vynechania.",DB.me.streak,7,"dní"],
  ["Konzistencia","🔥","Mesiac v kuse","Séria 30 dní.",DB.me.streak,30,"dní"],
  ["Konzistencia","🌋","Nezastaviteľný","Séria 100 dní.",DB.me.streak,100,"dní"],
  ["Konzistencia","📅","Štyrikrát týždenne","Aspoň 4 tréningy za posledný týždeň.",DB.freq.at(-1),4,"×"],
  ["Konzistencia","🗓️","Dva mesiace disciplíny","8 týždňov po sebe aspoň 3 tréningy.",DB.freq.filter(x=>x>=3).length,8,"týž."],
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

// zobrazenie v Progrese: po kategóriách, zamknuté ukazujú, koľko chýba
function odzHTML(){const L=odznaky(),ok=L.filter(a=>a[4]>=a[5]).length;
 return `<div class="lab">Achievements · ${ok}/${L.length}</div>`+[...new Set(L.map(a=>a[0]))].map(k=>`<div class="card"><b class="sm">${k}</b><div class="odz">${L.map((a,i)=>[a,i]).filter(([a])=>a[0]==k).map(([a,i])=>{const hot=a[4]>=a[5];
  return `<button class="bdg ${hot?"":"lk"}" data-a="odz" data-i="${i}"><i>${a[1]}</i><span>${a[2]}</span>${hot?'<em class="ok">✓</em>':`<em>${a[4]}/${a[5]}${a[6]?" "+a[6]:""}</em><s style="width:${Math.min(100,Math.max(0,a[4]/a[5]*100))}%"></s>`}</button>`}).join("")}</div></div>`).join("")}

Object.assign(ACT,{
 odz:i=>{const a=odznaky()[i];toast(`${a[1]} ${a[2]} – ${a[3]}${a[4]>=a[5]?" ✓ Odomknuté!":` (${a[4]}/${a[5]}${a[6]?" "+a[6]:""})`}`)}
});
// počítadlá: jedlá zapísané z AI fotky a vstupy do fitka (aj ranné)
{const sadd0=ACT.sadd;ACT.sadd=()=>{const n=SCAN?SCAN.items.filter(x=>x.sel&&x.g>0).length:0;sadd0();if(!SCAN)DB.cnt.ai+=n};
 const nfc0=ACT.nfc;ACT.nfc=(...a)=>{DB.cnt.vstupy++;if(new Date().getHours()<7)DB.cnt.ranne++;nfc0(...a)}}
