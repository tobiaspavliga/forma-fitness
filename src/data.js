/* ============================================================
   1) MOCK „DATABÁZA“ – v reálnej verzii nahradí Supabase/PostgreSQL.
   Všetko je v jednom objekte DB, aby bolo jasné, čo patrí do tabuliek.
   ============================================================ */
const DB={
 me:{name:"Marek",plan:"Mesačná Premium",until:"2026-12-03",code:"FRM-48213-MK",streak:12,status:"Dnes nohy – drep 120 kg × 5 💪"},
 quotes:["Disciplína je most medzi cieľom a výsledkom.","Nemusíš byť skvelý, aby si začal. Musíš začať, aby si bol skvelý.","Telo dosiahne to, čomu verí myseľ.","Dnešná nepohodlnosť je zajtrajšia sila.","Konzistentnosť porazí motiváciu."],
 supps:[{n:"Kreatín monohydrát",d:"5 g",t:"08:00",left:12,cap:60,done:true},{n:"Proteín (srvátka)",d:"30 g",t:"Po tréningu",left:9,cap:40,done:false},{n:"Vitamín D3",d:"2000 IU",t:"Ráno s jedlom",left:34,cap:90,done:true},{n:"Horčík",d:"300 mg",t:"Pred spaním",left:5,cap:60,done:false}],
 goal:{kcal:2600,p:170,c:300,f:75},
 meals:[{n:"Ovsená kaša s proteínom",k:520,p:38,c:62,f:12,m:10},{n:"Kuracie s ryžou a brokolicou",k:640,p:52,c:70,f:14,m:25},{n:"Tvaroh s ovocím",k:310,p:34,c:28,f:6,m:3},{n:"Losos s batátmi",k:710,p:46,c:55,f:32,m:30},{n:"Tuniakový wrap",k:480,p:41,c:44,f:14,m:8},{n:"Proteínové palacinky",k:430,p:36,c:46,f:10,m:15}],
 eaten:[0,2],
 split:{Po:"Push",Ut:"Pull",St:"Voľno",Št:"Legs",Pi:"Upper",So:"Lower",Ne:"Voľno"},
 ex:{Push:["Bench press","Tlaky na ramená","Dipy"],Pull:["Mŕtvy ťah","Zhyby","Veslovanie"],Legs:["Drep","Rumunský mŕtvy ťah","Lýtka"],Upper:["Šikmý bench","Veslovanie","Biceps"],Lower:["Výpady","Leg press","Hamstringy"]},
 log:{"Bench press":[[80,8],[80,7],[82.5,5]]},
 friends:[{n:"Tomáš K.",s:"Nový PR na lavičke: 100 kg!",w:"Bench 100 kg × 3",t:"Push",ago:"pred 12 min"},{n:"Lucia M.",s:"Leg day hotový 🔥",w:"Drep 85 kg × 6",t:"Legs",ago:"pred 1 h"},{n:"Dávid R.",s:"Ranný pull pred školou",w:"Zhyby +15 kg × 6",t:"Pull",ago:"pred 3 h"}],
 members:[["Marek Novák","Mesačná Premium","2026-12-03",true,"FRM-48213-MK"],["Tomáš Kováč","Ročná","2027-03-18",true,"FRM-77120-TK"],["Lucia Mráz","Mesačná Basic","2026-11-30",true,"FRM-30981-LM"],["Dávid Rusnák","Mesačná Basic","2026-10-21",false,"FRM-55102-DR"],["Petra Hudecová","10-vstupová","2026-12-20",true,"FRM-90417-PH"],["Adam Štefan","Mesačná Premium","2026-09-30",false,"FRM-12874-AS"]],
 hourly:[8,12,18,14,10,9,11,17,26,41,52,38,22,14],hours:["6","7","8","9","10","11","12","13","14","15","16","17","18","19"].map(h=>h),
 week:[212,198,230,205,240,150,96],month:[1320,1410,1295,1502],
 machines:[["Bežecký pás",6,5],["Bench press lavica",4,6],["Squat rack",3,9],["Leg press",2,8],["Kladkový stroj",3,5]],
 tx:[["Marek Novák","Mesačná Premium",39,"2026-11-03"],["Lucia Mráz","Mesačná Basic",29,"2026-11-01"],["Tomáš Kováč","Ročná",349,"2026-10-28"],["Petra Hudecová","10-vstupová",45,"2026-10-25"]],
 occ:47,cap:90,commission:.08
};
const $=(s,r=document)=>r.querySelector(s), el=(h)=>{const d=document.createElement("div");d.innerHTML=h;return d.firstElementChild};
const f1=n=>Math.round(n*10)/10;
let mode="app",tab="home",dtab="analytics",selDay="Po";
