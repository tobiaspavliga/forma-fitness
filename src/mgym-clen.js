/* ============================================================
   UKÁŽKA M GYM V BEŽNOM ÚČTE – zapne ju „Toto je moje fitko“ pri M GYM Fitness Madaras (DB.me.fitId == "mgym")
   Na prezentáciu: Domov sa správa, akoby bolo fitko prepojené – permanentka, QR vstup, obsadenosť, oznam,
   príspevky, ľudia a chaty. Skutočné tréningy, jedlá, kamaráti a chaty účtu ostávajú nedotknuté:
   • fitko (/api/app/*) odpovedá ukSiet() z ukazka-api.js; keď sa M GYM naozaj zaregistruje v portáli, použije sa server
   • Gym sociál = odpoveď skutočného servera + ukážkoví ľudia navyše (id vždy začína „mg-“). Čo sa týka „mg-“,
     vybaví sa v telefóne (SOCJ, úložisko MGK) a na server sa nikdy neposiela.
   • zrušenie fitka → ukážkoví ľudia a permanentka zmiznú, vráti sa pôvodný stav (DB.me.mgPred)
   Ľudia, príspevky a správy sú vymyslené, fotky = Wikimedia Commons (autori: Nastavenia → Ukážka M GYM).
   Pred ostrým vydaním appky ukážku vypni: MGC_ZAP = false.
   Načíta sa hneď po ukazka-api.js. V ukazka*.html a pri účte M GYM (UK_ZAP) sa nepoužije.
   ============================================================ */
const MGC_ZAP=true,MGK="nexus.mgymclen.v1",MG_IG="mgym_fitness_snv"; // MG_IG = Instagram fitka
let mgHotovo=false,mgServer=false; // mgHotovo = údaje appky sú načítané, mgServer = M GYM je naozaj v portáli
const mgOn=()=>MGC_ZAP&&!UK_ZAP&&UK_ID=="mgym"&&(mgHotovo?DB.me.fitId:UK_ULOZ.DB?.me?.fitId)=="mgym";
const mgJe=id=>/^mg-/.test(String(id||""));
const mgF=(f,a,w=330)=>UK_FOTO(f,a,UK_CB,w);
const MG_VIAN="src/img/mgym-vianoce.webp",MG_RAST="src/img/mgym-rast.webp"; // skutočné príspevky fitka: instagram.com/p/Dg9hlcMRN6d a /p/Dgwv6CSRetT
// vianočné hodiny z príspevku fitka zo 14. 12. 2026: [deň, názov, od, do]
const MG_HOD=[["12-24","Štedrý deň","8:00","12:00"],["12-25","1. sviatok vianočný","8:00","12:00"],["12-26","2. sviatok vianočný","8:00","20:00"],["12-31","Silvester","8:00","12:00"],["01-01","Nový rok","12:00","20:00"]];
const MG_RIAD=MG_HOD.map(([d,n,a,b])=>`${+d.slice(3)}. ${+d.slice(0,2)}. ${n}: ${a} – ${b}`).join("\n");
/* členovia: id → meno, prezývka, poznámka, profilovka, sleduje ma, vo fitku, týždeň, násobok váh, štatistiky [hodiny, tréningy, kg] */
const MGL={
 "mg-u1":{n:"Lucia Kováčová",u:"lucia.kovacova",note:"Nohy dnes 🦵",f:mgF("f/fa/Young_attractive_woman_relax_at_gym_standing_by_fitness_machine.jpg",UK_NS),fme:1,gym:1,t:"Nohy,Voľno,Vrch,Voľno,Nohy,Kardio,Voľno",v:.5,st:[214,171,486200]},
 "mg-u2":{n:"Tomáš Hudák",u:"tomas.hudak",note:"Drep 140 ✅",f:mgF("1/14/Attractive_man_lifting_dumbbell_weight_for_exercise_in_fitness_gym.jpg",UK_NS),fme:1,gym:1,t:"Push,Pull,Nohy,Push,Pull,Nohy,Voľno",v:1,st:[402,318,1964500]},
 "mg-u3":{n:"Simona Horváthová",u:"simi.horvathova",note:"",f:mgF("4/43/Woman_with_curly_hair_sits_on_a_gym_floor%2C_preparing_to_take_a_sip_from_her_water_bottle.jpg",UK_SX),fme:1,gym:0,t:"Vrch,Voľno,Nohy,Voľno,Vrch,Voľno,Voľno",v:.45,st:[126,104,241800]},
 "mg-u4":{n:"Martin Petrík",u:"martin.petrik",note:"Nový PR 🎉",f:mgF("7/7c/Fit_young_man_doing_deadlift_exercise_in_gym.jpg",UK_NS),fme:1,gym:1,t:"Vrch,Nohy,Voľno,Vrch,Nohy,Voľno,Voľno",v:1.1,st:[365,287,2208900]},
 "mg-u5":{n:"Natália Bérešová",u:"nati.beresova",note:"",f:mgF("2/20/Young_woman_using_a_smartphone_in_the_gym.jpg",UK_SX),fme:1,gym:1,t:"Push,Pull,Nohy,Voľno,Vrch,Voľno,Voľno",v:.5,st:[188,149,397400]},
 "mg-u6":{n:"Patrik Šimko",u:"patrik.simko",note:"",f:mgF("c/c1/Young_man_lifting_dumbbell_weight_for_exercise_in_fitness_gym.jpg",UK_NS),fme:0,gym:0,t:"Push,Voľno,Pull,Voľno,Nohy,Voľno,Voľno",v:.85,st:[97,81,512300]},
 "mg-u7":{n:"Erik Novotný",u:"erik.novotny",note:"",f:mgF("5/51/Young_attractive_man_athlete_doing_exercise_with_the_barbell_in_the_gym.jpg",UK_NS),fme:0,gym:1,t:"Push,Pull,Nohy,Voľno,Push,Pull,Voľno",v:1.2,st:[540,430,3105700]},
 "mg-u8":{n:"Kristína Jurčová",u:"kika.jurcova",note:"",f:mgF("a/a6/Blonde_woman_working_out_in_the_gym.jpg",UK_NS),fme:0,gym:0,t:"Vrch,Voľno,Nohy,Voľno,Vrch,Voľno,Voľno",v:.45,st:[75,62,158900]}};
// fotky príspevkov
const MGP={zrkadlo:mgF("0/0f/Woman_doing_dumbbell_curls_in_front_of_a_mirror.jpg",UK_SX,960),muz:mgF("5/51/Young_attractive_man_athlete_doing_exercise_with_the_barbell_in_the_gym.jpg",UK_NS,960),
 zena:mgF("e/e3/Strong_woman_lifting_weights_in_a_gym_focused_on_fitness_and_strength_training.jpg",UK_SX,960),tah:mgF("7/7c/Fit_young_man_doing_deadlift_exercise_in_gym.jpg",UK_NS,960),
 podlaha:mgF("1/12/Woman_in_a_gym_sitting_on_the_floor_and_doing_dumbbell_curls.jpg",UK_SX,960)};
/* tréningy ukážkových členov: [cvik, série, kg pri násobku 1, opakovania] – 10 cvikov v každom (Kardio nie) */
const MGT={
 Push:[["Bench Press (Barbell)",4,100,6],["Incline Bench Press (Dumbbell)",3,34,8],["Chest Fly (Cable)",3,18,12],["Dip (Bodyweight)",3,0,12],["Overhead Press (Barbell)",3,55,8],["Lateral Raise (Dumbbell)",4,12,15],["Face Pull (Cable)",3,25,15],["Triceps Pushdown (Cable)",3,32,12],["Skull Crusher (EZ Bar)",3,32,10],["Plank (Bodyweight)",3,0,60]],
 Pull:[["Deadlift (Barbell)",3,150,5],["Pull-Up (Bodyweight)",4,0,9],["Bent Over Row (Barbell)",4,80,8],["Lat Pulldown (Cable)",3,70,10],["Seated Row (Cable)",3,65,10],["Face Pull (Cable)",3,25,15],["Shrug (Dumbbell)",3,36,12],["Bicep Curl (Dumbbell)",3,16,10],["Hammer Curl (Dumbbell)",3,16,12],["Preacher Curl (EZ Bar)",3,30,10]],
 Nohy:[["Squat (Barbell)",4,130,6],["Leg Press (Machine)",4,220,10],["Romanian Deadlift (Barbell)",3,100,8],["Hip Thrust (Barbell)",4,130,8],["Lunge (Dumbbell)",3,22,12],["Leg Extension (Machine)",3,60,12],["Seated Leg Curl (Machine)",3,50,12],["Hip Abduction (Machine)",3,60,15],["Standing Calf Raise (Machine)",4,90,15],["Crunch (Cable)",3,40,15]],
 Vrch:[["Bench Press (Barbell)",4,100,6],["Bent Over Row (Barbell)",4,80,8],["Overhead Press (Barbell)",3,55,8],["Lat Pulldown (Cable)",3,70,10],["Chest Fly (Cable)",3,18,12],["Lateral Raise (Dumbbell)",3,12,15],["Seated Row (Cable)",3,65,10],["Bicep Curl (Dumbbell)",3,16,10],["Triceps Pushdown (Cable)",3,32,12],["Plank (Bodyweight)",3,0,60]]};
const MGJ=[[["Raňajky","Ovsená kaša s proteínom a banánom",520,34,72,11],["Desiata","Grécky jogurt s ovocím",210,18,26,4],["Obed","Kuracie prsia s ryžou a brokolicou",640,55,74,12],["Olovrant","Proteínový shake",180,30,8,3],["Večera","Losos s batatmi a špenátom",590,41,48,24]],
 [["Raňajky","Praženica z 3 vajec, celozrnný chlieb",480,29,38,23],["Obed","Hovädzie s cestovinami a paradajkami",710,48,82,20],["Olovrant","Tvaroh s orechmi",290,28,12,14],["Večera","Tuniakový šalát s avokádom",430,36,18,24]],
 [["Raňajky","Skyr s müsli",390,31,52,6],["Desiata","Banán a arašidové maslo",220,6,31,9],["Obed","Morčacie rizoto so zeleninou",620,46,78,13],["Večera","Kuracia tortilla",560,42,54,18]]];
const mgDatum=n=>{const d=new Date();d.setDate(d.getDate()-n);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
// história člena: tréningy za 4 týždne podľa jeho splitu a 10 dní jedla
function mgHist(m,z){const W=m.t.split(","),hi=[],hf=[],jv=m.v>.7?1.25:.8;
 for(let n=1;n<=28;n++){const d=new Date();d.setDate(d.getDate()-n);const w=W[(d.getDay()+6)%7];if(!MGT[w]||(n+z)%9==0)continue; // občas vynechaný tréning
  const x=MGT[w].map(([c,s,kg,o])=>[c,s,kg?Math.max(2,Math.round(kg*m.v*(1-n*.0025)/2)*2):0,o]);
  hi.push({d:mgDatum(n),n:w,m:62+(n*7+z*5)%29,kg:Math.round(x.reduce((a,e)=>a+e[1]*e[2]*e[3]*.95,0)),sr:x.reduce((a,e)=>a+e[1],0),pr:(n+z)%4==0?1:0,x})}
 for(let n=0;n<10;n++){const J=MGJ[(n+z)%3].map(j=>[j[0],j[1],...j.slice(2).map(v=>Math.round(v*jv))]),s=i=>J.reduce((a,j)=>a+j[i],0);
  hf.push({d:mgDatum(n),k:s(2),p:s(3),s:s(4),f:s(5),j:J.map(j=>j.slice(0,3))})}
 return{hi,hf}}

/* ---------- údaje ukážkového sociálu v telefóne ---------- */
let MGD=null;
const mgUloz=()=>{try{localStorage.setItem(MGK,JSON.stringify({...MGD,users:Object.fromEntries(Object.entries(MGD.users).map(([k,u])=>[k,mgJe(k)?{id:k,fol:u.fol,cit:u.cit}:u]))}))}catch(e){}};
const mgVianoce=()=>{const k=mgDatum(0).slice(5);return k>="12-14"||k<="01-01"};
const MG_OZN="OTVARACIE HODINY počas vianočných sviatkov v MGYME 🎄🎁",MG_RTX="Takto rastie M GYM. Tri fázy máme za sebou a štvrtá je už na ceste. Ďakujeme, že ste pri tom s nami 💪";
function mgData(me){const H=36e5,now=Date.now();
 if(!MGD){try{MGD=JSON.parse(localStorage.getItem(MGK)||"null")}catch(e){}
  if(MGD?.v!==2)MGD={v:2,t:now,users:{},posts:null,dm:{}};
  const st=MGD.users; // profily sa skladajú nanovo (dátumy histórie sú vždy čerstvé), uložené je len kto koho sleduje
  Object.entries(MGL).forEach(([id,m],z)=>{const W=m.t.split(","),h=mgHist(m,z);
   st[id]={fol:null,cit:{},...st[id],id,n:m.n,u:m.u,note:m.note,img:m.f.u,priv:true,gymTs:m.gym?now-4e6:0,st:{h:m.st[0],n:m.st[1],kg:m.st[2]},
    split:Object.fromEntries(["Po","Ut","St","Št","Pi","So","Ne"].map((d,i)=>[d,W[i]])),tr:h.hi.slice(0,5).map(t=>[new Date(t.d+"T12:00:00").toLocaleDateString("sk-SK"),t.n,`${t.x[0][0]} ${t.x[0][2]} kg × ${t.x[0][3]}`]),
    sx:Object.fromEntries([...new Set(W)].filter(w=>MGT[w]).map(w=>[w,MGT[w].map(e=>[e[0],e[1],e[2]?1:0,0,0])])),...h}});
  Object.assign(st["mg-fitko"]??={fol:[]},{id:"mg-fitko",n:UK.fitko.n,u:MG_IG,fitko:true,img:UK.logo.img});
  if(!MGD.posts){MGD.posts=[];
   const P=(id,uid,img,txt,w,h,likes,cm=[])=>MGD.posts.push({id:"mg-"+id,uid:"mg-"+uid,img,txt,w,ts:now-h*H,likes:likes.map(x=>"mg-"+x),sh:0,cm:cm.map(([u,t],i)=>({uid:"mg-"+u,t,ts:now-(h*.8-i*.2)*H,likes:[]}))});
   P("p1","u5",MGP.zrkadlo.u,"Zrkadlová kontrola formy 😄 biceps hotový!","Pull",1.4,["u1","u2","u3","u8"],[["u1","Forma top 🔥"],["u3","Zajtra idem s tebou!"]]);
   P("p2","u2",MGP.muz.u,"Drep 140 × 5, konečne! 🔥","Nohy · Drep 140 kg",3.2,["u1","u4","u5","u7"],[["u4","Mašina 💪"],["u5","Gratulujem!"]]);
   P("p3","u1",MGP.zena.u,"Ešte jedna séria a idem domov 😅","Nohy",6,["u2","u5","u3"],[["u5","Poznám 😂"]]);
   P("p4","u4",MGP.tah.u,"Mŕtvy ťah 180 kg – nové PR 🎉","Nohy · Mŕtvy ťah 180 kg",21,["u1","u2","u5","u7","u6"],[["u7","Silné! Ďalej 200 🏋️"],["u2","Paráda"]]);
   P("p5","u3",MGP.podlaha.u,"Pomaly a s technikou 👌","Vrch",28,["u1","u5"],[["u1","Presne tak ❤️"]])}}
 const D=MGD;
 // oznam fitka je vždy navrchu; po sviatkoch bežný text
 const V=mgVianoce(),oz=D.posts.find(p=>p.id=="mg-p0"),o={img:V?MG_VIAN:UK.foto[7].u,txt:V?MG_OZN:UK.texty.fitko};
 if(oz)Object.assign(oz,o);else D.posts.push({id:"mg-p0",uid:"mg-fitko",w:"",ts:now-5*H,sh:0,likes:["mg-u1","mg-u2","mg-u4","mg-u5","mg-u7","mg-u8"],cm:[{uid:"mg-u2",t:"Super, 26. som tam 💪",ts:now-4*H,likes:[]}],...o});
 if(!D.posts.some(p=>p.id=="mg-p6"))D.posts.push({id:"mg-p6",uid:"mg-fitko",img:MG_RAST,txt:MG_RTX,w:"",ts:now-9*H,sh:0,likes:["mg-u2","mg-u4","mg-u5","mg-u7"],cm:[{uid:"mg-u4",t:"Teším sa na nové stroje 🔥",ts:now-8*H,likes:[]}]});
 // príspevky ostanú čerstvé aj po dňoch (posunie sa čas ukážkových, moje nie)
 if(now-D.t>12*H){const p=now-D.t;for(const x of D.posts)if(mgJe(x.uid)){x.ts+=p;for(const c of x.cm)if(mgJe(c.uid))c.ts=Math.min(now-6e4,c.ts+p)}D.t=now}
 // tento účet: sleduje fitko a päť ľudí, má s nimi chaty
 if(!D.users[me]){D.users[me]={id:me,n:"",u:"",fol:["mg-fitko","mg-u1","mg-u2","mg-u3","mg-u4","mg-u5"],cit:{}};
  const C=(u,L)=>D.dm[[me,u].sort().join("|")]=L.map(([ja,t,h,p])=>({f:ja?me:u,t,ts:Math.round(now-h*H),p}));
  C("mg-u1",[[0,"Ahoj! Ideš dnes večer na nohy? 🦵",2.2],[1,"Jasné, o 18:00 som tam",2],[0,"Super, vidíme sa pri drepoch 💪",.05]]);
  C("mg-u2",[[1,"Koľko si dal dnes na drepe?",3.1],[0,"140 na 5! Pozri 😎",3],[0,"📎 Príspevok od @tomas.hudak",2.99,"mg-p2"],[1,"Sila 🔥",2.8]]);
  C("mg-u4",[[0,"Istíš ma zajtra pri ťahu?",26],[1,"Áno, napíš kedy",25.5],[0,"O 17:00, ďakujem 🙏",25]]);
  C("mg-u5",[[0,"Skopírovala som si tvoj split, je super 😊",49]])}
 for(const[id,m]of Object.entries(MGL)){const u=D.users[id];u.fol??=[];if(m.fme&&!u.fol.includes(me))u.fol=[...u.fol,me];else if(!m.fme)u.fol=u.fol.filter(x=>x!=me||D.users[me].spat?.includes(id));
  u.fol=[...new Set([...u.fol,"mg-fitko",...Object.keys(MGL).filter((x,i)=>x!=id&&(i+ +id.at(-1))%5)])]} // členovia sa sledujú aj medzi sebou
 return D}

/* ---------- spojenie so skutočným serverom ---------- */
let mgPosl=null,mgPoslId="",mgOdpT=0; // posledná odpoveď servera pre tento účet
const mgZlozka=(L,ano)=>(L||[]).filter(x=>mgJe(x)==ano);
// ukážka + server → jedna odpoveď (x = server alebo null, me = moje id)
function mgSpoj(x,me,kto){const D=mgData(me),L=SOCJ.stav(D,me,mgJe(kto)?kto:""),k=kamOf(me);
 const mf=D.users[me].fol,mb=D.users[me].blok||[];
 k.fol=[...mgZlozka(k.fol,false),...mf];k.blok=[...mgZlozka(k.blok,false),...mb]; // záloha kamarátov v telefóne (na server ide bez „mg-“)
 const o=x?JSON.parse(JSON.stringify(x)):{me:{id:me,n:DB.me.name,u:DB.me.user,img:"",fl:[],nfl:0,folT:0,cit:{}},users:[],feed:[],dm:{},cit:{}};
 o.me.fol=x?[...mgZlozka(x.me.fol,false),...mf]:k.fol;o.me.blok=x?[...mgZlozka(x.me.blok,false),...mb]:k.blok;
 o.me.fl=[...(o.me.fl||[]),...L.me.fl];o.me.nfl=(o.me.nfl||0)+L.me.nfl;o.me.nfo=o.me.fol.length;
 o.me.cit={...o.me.cit,...L.me.cit};o.users=[...L.users,...o.users];
 const pf=["mg-p0","mg-p6"].map(i=>L.feed.find(f=>f.id==i)).filter(Boolean);o.feed=[...pf,...[...L.feed.filter(f=>!pf.includes(f)),...o.feed].sort((a,b)=>b.ts-a.ts)]; // príspevky fitka navrchu, hodiny prvé
 Object.assign(o.dm,L.dm);Object.assign(o.cit??={},L.cit);return o}
// po mojej správe ukážkovému človeku príde o chvíľu odpoveď
const MGO=["Super, dohodnuté 💪","Jasné, uvidíme sa vo fitku 😊","Znie to dobre 🔥","Haha presne 😄","Ok, napíšem ti večer 👍"];
function mgOdpoved(me,id){clearTimeout(mgOdpT);mgOdpT=setTimeout(()=>{if(!mgOn())return;const L=MGD.dm[[me,id].sort().join("|")];if(!L?.length||L.at(-1).f!=me)return;
 (MGD.users[id].cit??={})[me]=Date.now();L.push({f:id,t:MGO[L.length%MGO.length],ts:Date.now()});mgUloz();soc("stav")},4500)}
async function mgSocial(u,o,b){const me=b.me;
 if(b.op=="prezyvka"||b.op=="zmaz")return ukFetch(u,o);
 const cudzie=b.op=="foto"?!!MGD?.foto?.[b.o]:mgJe(b.id);
 if(cudzie){mgData(me);let r;
  try{r=SOCJ.akcia(MGD,{...b,kto:""})}catch(e){return ukOdp({error:e.message},e.code||500)}
  if(b.op=="foto")return ukOdp(r);
  if(b.op=="fol"){const M=MGD.users[me];M.spat=[...new Set([...(M.spat||[]),b.id])]; // koho začnem sledovať, ten ma sleduje späť
   if(M.fol.includes(b.id)&&!MGD.users[b.id].fitko&&!MGD.users[b.id].fol.includes(me))MGD.users[b.id].fol.push(me)}
  if(b.op=="msg")mgOdpoved(me,b.id);
  mgUloz();return ukOdp(mgSpoj(mgPoslId==me?mgPosl:null,me,b.kto))}
 // na server bez ukážkových ľudí; ukážka (?demo) sa na server neposiela vôbec
 const c={...b};if(mgJe(c.kto))delete c.kto;if(Array.isArray(c.mam))c.mam=c.mam.filter(x=>!mgJe(x));
 if(c.kam)c.kam={...c.kam,fol:mgZlozka(c.kam.fol,false),blok:mgZlozka(c.kam.blok,false),dm:Object.fromEntries(Object.entries(c.kam.dm||{}).filter(([i])=>!mgJe(i)))};
 const pozadie=["stav","profil","obnov"].includes(b.op);let r=null;
 if(!DB.demo){const q=ukFetch(u,{...o,body:JSON.stringify(c)}).then(async r=>({s:r.status,j:await r.json()})).then(r=>{if(r.s==200&&r.j.me){mgPosl=r.j;mgPoslId=me}return r}).catch(()=>null);
  r=await(pozadie?Promise.race([q,new Promise(n=>setTimeout(()=>n(null),mgPoslId==me?8000:2500))]):q); // spiaci server nezdrží Domov
  if(r&&r.s!=200&&(!pozadie||r.s==404))return ukOdp(r.j,r.s)}
 if(!r&&!pozadie)return ukOdp({error:DB.demo?"V ukážke sa Gym sociál neposiela na server – prihlás sa vlastným účtom":"Nie si pripojený na internet"},503);
 const v=mgSpoj(r?.s==200?r.j:mgPoslId==me?mgPosl:null,me,b.kto);mgUloz();return ukOdp(v)}

/* ---------- fitko: odpovede ako z portálu ---------- */
async function mgFitko(u,o,p){
 if(p=="/api/app/fitko"&&!DB.demo)ukFetch(u,o).then(r=>r.ok?r.json():null).then(d=>{const s=!!d?.cennik;if(s!=mgServer){mgServer=s;if(s)portalSync()}}).catch(()=>{}); // je už naozaj v portáli?
 if(mgServer)return ukFetch(u,o);
 const r=await ukSiet(u,o);if(p!="/api/app/fitko")return r;const d=await r.json();
 // bez platnej permanentky → ukážková ročná; pôvodná sa po zrušení fitka vráti
 if(!DB.me.mgPred)DB.me.mgPred={plan:DB.me.plan,until:DB.me.until,qk:DB.me.qk||""};
 if(left()<=0||DB.me.plan=="Bez permanentky")d.clen={plan:"Ročná",do:mgDatum(-240)};
 const hd=MG_HOD.find(h=>h[0]==mgDatum(0).slice(5));if(hd)d.otv=[hd[2],hd[3]]; // karta fitka má vo sviatok správne hodiny
 if(mgVianoce())d.oznamy=[{id:"mg-vianoce",ikona:"🎄",nadpis:"Otváracie hodiny cez Vianoce",dolezite:true,kratko:"24. a 25. 12.: 8:00 – 12:00 · 26. 12.: 8:00 – 20:00",text:MG_RIAD+"\n\nPrípadné zmeny sleduj na Instagrame @"+MG_IG+"."}];
 return ukOdp(d)}
// po zrušení fitka: ukážkoví ľudia preč zo zálohy kamarátov, pôvodná permanentka späť
function mgUprac(){let z=false;
 for(const k of Object.values(DB.kam||{})){const p=JSON.stringify([k.fol,k.blok]);k.fol=mgZlozka(k.fol,false);k.blok=mgZlozka(k.blok,false);
  for(const T of[k.dm,k.u])for(const i in T)if(mgJe(i)){delete T[i];z=true}if(JSON.stringify([k.fol,k.blok])!=p)z=true}
 if(DB.me.mgPred){const{plan,until,qk}=DB.me.mgPred;Object.assign(DB.me,{plan,until,qk});if(DB.members[0])Object.assign(DB.members[0],{1:plan,2:until});delete DB.me.mgPred;z=true}
 if(z){for(const i of OM.keys())if(mgJe(i))OM.delete(i);DB.oznamy.length=0;SO.users=SO.users.filter(x=>!mgJe(x.id));SO.feed=SO.feed.filter(x=>!mgJe(x.uid));for(const i in SO.dm)if(mgJe(i))delete SO.dm[i];
  DB.me.fol=mgZlozka(DB.me.fol,false);if(SO.me)for(const k of["fol","fl","blok"])SO.me[k]=mgZlozka(SO.me[k],false);save()}}

if(MGC_ZAP&&!UK_ZAP&&UK_ID=="mgym"){
 window.fetch=(u,o={})=>{const p=String(typeof u=="string"?u:u.url).replace(/^https?:\/\/[^/]+/,"").split("?")[0];
  if(!/^\/api\/(social$|app\/)/.test(p)||!mgOn())return ukFetch(u,o);
  if(p!="/api/social")return mgFitko(u,o,p);
  let b={};try{b=JSON.parse(o.body||"{}")}catch(e){}return mgSocial(u,o,b)};
 // DOMContentLoaded = všetky skripty aj uložené údaje sú načítané
 addEventListener("DOMContentLoaded",()=>{mgHotovo=true;if(!mgOn())mgUprac();
  const fm=ACT.fitMoje;ACT.fitMoje=(...a)=>{const bol=mgOn();fm(...a);if(bol&&!mgOn()){mgUprac();render()}if(bol!=mgOn())soc("stav")};
  // Domov: pod komunitou aj príspevky (oznam fitka prvý)
  const vh=VIEWS.home;VIEWS.home=(...a)=>{const v=vh(...a);if(mgOn()&&SO.feed.length)v.h+=`<div style="margin-top:18px">${feedHTML()}</div>`;return v};
  // Nastavenia: čo je ukážka a autori fotiek (vyžaduje licencia)
  const vp=VIEWS.prof;VIEWS.prof=(...a)=>{const v=vp(...a);if(mgOn())v.h+=`<div class="grp" style="margin-top:14px"><button class="rw" data-a="go" data-v="mgClen" data-i=""><span>Ukážka M GYM · zdroje fotiek</span><span class="mu">›</span></button></div>`;return v};
  VIEWS.mgClen=()=>({t:"Ukážka M GYM",h:`<div class="card"><b>${esc(UK.fitko.n)}</b><p class="mu sm" style="margin:6px 0 0;line-height:1.5">Prepojenie s fitkom je ukážka v tomto telefóne: permanentka, obsadenosť, členovia, príspevky a správy sú vymyslené a nákup permanentky nič nezaplatí. Tvoje tréningy, jedlá a skutoční kamaráti sú tvoje. Ukážku vypneš zrušením fitka v Dostupných fitkách.</p></div>
   <div class="lab">Fotky (Wikimedia Commons)</div><div class="grp">${[...new Map([...Object.values(MGL).map(m=>m.f),...Object.values(MGP),UK.foto[7]].map(f=>[f.s,f])).values()].map(f=>`<button class="rw" data-a="ext" data-i="${esc(f.s)}"><span class="row" style="justify-content:flex-start;gap:10px"><img src="${f.u}" alt="" loading="lazy" style="width:44px;height:44px;border-radius:8px;object-fit:cover"><span class="sm">${esc(f.a)}<div class="mu">${esc(f.l)}</div></span></span><span class="mu">›</span></button>`).join("")}</div>
   <p class="mu sm">Ľudia na fotkách sú modelky a modeli z voľnej fotobanky, nie členovia fitka. Dva príspevky fitka sú z jeho Instagramu @${MG_IG}.</p>`})})}
