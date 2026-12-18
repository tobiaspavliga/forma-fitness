/* ============================================================
   KNIŽNICA CVIKOV – aj menej používané cviky a variácie (činka, kladka, stroj…)
   Zápis: [názov, partia, hlavný sval, varianty]. Varianty sú písmená vybavenia,
   z každého vznikne samostatný cvik, napr. "Bench Press" + "BDS" →
   Bench Press (Barbell), Bench Press (Dumbbell), Bench Press (Smith).
   Názvy sú anglické, ako ich bežne poznajú vo fitku. Partia určuje farbu na svalovej mape.
   ============================================================ */
const EQ={B:"Barbell",D:"Dumbbell",C:"Cable",M:"Machine",S:"Smith",K:"Kettlebell",W:"Bodyweight",V:"Weighted",A:"Assisted",R:"Band",E:"EZ Bar",P:"Plate",T:"Trap Bar",L:"Landmine"};
const LIBG=["Horný hrudník","Dolný hrudník","Chrbát","Ramená","Biceps","Triceps","Core","Nohy","Predlaktia"]; // partie v knižnici
const LIB=(()=>{const [HH,DH,CH,RA,BI,TR,CO,NO,PR]=LIBG; // skratky partií len vnútri tejto funkcie
return [
 /* --- horný hrudník --- */
 ["Incline Bench Press",HH,"horná časť prsných","BDSM"],["Incline Chest Press",HH,"horná časť prsných","MP"],["Incline Chest Fly",HH,"horná časť prsných","DCM"],
 ["Low-to-High Cable Fly",HH,"horná časť prsných","C"],["Incline Squeeze Press",HH,"horná časť prsných","D"],["Landmine Press",HH,"horná časť prsných, ramená","L"],
 ["Reverse Grip Bench Press",HH,"horná časť prsných","BD"],["Decline Push-Up",HH,"horná časť prsných","W"],["Guillotine Press",HH,"horná časť prsných","BS"],
 /* --- dolný / stredný hrudník --- */
 ["Bench Press",DH,"prsné svaly","BDSM"],["Decline Bench Press",DH,"dolná časť prsných","BDSM"],["Chest Press",DH,"prsné svaly","MCR"],["Chest Fly",DH,"prsné svaly","DCM"],
 ["Decline Chest Fly",DH,"dolná časť prsných","D"],["Pec Deck",DH,"prsné svaly","M"],["Cable Crossover",DH,"prsné svaly","C"],["High-to-Low Cable Fly",DH,"dolná časť prsných","C"],
 ["Chest Dip",DH,"dolná časť prsných","WVA"],["Push-Up",DH,"prsné svaly","WVR"],["Wide Push-Up",DH,"prsné svaly","W"],["Deficit Push-Up",DH,"prsné svaly","W"],
 ["Archer Push-Up",DH,"prsné svaly","W"],["Floor Press",DH,"prsné svaly","BD"],["Pullover",DH,"prsné svaly, latissimus","DC"],["Hex Press",DH,"vnútorná časť prsných","D"],
 ["Svend Press",DH,"vnútorná časť prsných","P"],["Paused Bench Press",DH,"prsné svaly","B"],["Spoto Press",DH,"prsné svaly","B"],["Larsen Press",DH,"prsné svaly","B"],
 /* --- ramená --- */
 ["Overhead Press",RA,"predné delty","BDSM"],["Seated Shoulder Press",RA,"predné delty","BDM"],["Arnold Press",RA,"predné a bočné delty","D"],["Push Press",RA,"predné delty","BD"],
 ["Z Press",RA,"predné delty","BD"],["Behind-the-Neck Press",RA,"bočné delty","BS"],["Lateral Raise",RA,"bočné delty","DCMR"],["Lean-Away Lateral Raise",RA,"bočné delty","CD"],
 ["Seated Lateral Raise",RA,"bočné delty","D"],["Front Raise",RA,"predné delty","DCBP"],["Rear Delt Fly",RA,"zadné delty","DCM"],["Reverse Pec Deck",RA,"zadné delty","M"],
 ["Face Pull",RA,"zadné delty","CR"],["Rear Delt Row",RA,"zadné delty","DC"],["Upright Row",RA,"bočné delty, trapézy","BDCE"],["Y Raise",RA,"bočné delty, trapézy","DC"],
 ["Cuban Press",RA,"rotátorová manžeta","D"],["Bradford Press",RA,"delty","B"],["Handstand Push-Up",RA,"delty","W"],["Pike Push-Up",RA,"delty","W"],
 ["External Rotation",RA,"rotátorová manžeta","CDR"],["Landmine Lateral Raise",RA,"bočné delty","L"],["Shoulder Press",RA,"delty","MP"],
 /* --- chrbát --- */
 ["Pull-Up",CH,"latissimus","WVA"],["Chin-Up",CH,"latissimus, biceps","WVA"],["Neutral Grip Pull-Up",CH,"latissimus","WV"],["Wide Grip Pull-Up",CH,"latissimus","W"],
 ["Lat Pulldown",CH,"latissimus","CM"],["Close Grip Lat Pulldown",CH,"latissimus","C"],["Neutral Grip Lat Pulldown",CH,"latissimus","C"],["Reverse Grip Lat Pulldown",CH,"latissimus","C"],
 ["Single Arm Lat Pulldown",CH,"latissimus","C"],["Straight Arm Pulldown",CH,"latissimus","CR"],["Bent Over Row",CH,"stred chrbta","BDS"],["Pendlay Row",CH,"stred chrbta","B"],
 ["Yates Row",CH,"stred chrbta","B"],["Seated Row",CH,"stred chrbta","CM"],["Wide Grip Seated Row",CH,"horný chrbát","C"],["Chest Supported Row",CH,"stred chrbta","DM"],
 ["T-Bar Row",CH,"stred chrbta","LM"],["Chest Supported T-Bar Row",CH,"stred chrbta","M"],["Single Arm Row",CH,"latissimus","DC"],["Kroc Row",CH,"latissimus","D"],["Meadows Row",CH,"latissimus","L"],["Seal Row",CH,"stred chrbta","BD"],
 ["Inverted Row",CH,"stred chrbta","W"],["High Row",CH,"horný chrbát","M"],["Low Row",CH,"latissimus","M"],["Renegade Row",CH,"stred chrbta, core","D"],["Pullover Machine",CH,"latissimus","M"],
 ["Deadlift",CH,"vzpriamovače, zadný reťazec","BTD"],["Sumo Deadlift",CH,"zadný reťazec","B"],["Deficit Deadlift",CH,"vzpriamovače","B"],["Rack Pull",CH,"vzpriamovače, trapézy","B"],
 ["Back Extension",CH,"vzpriamovače chrbta","WVM"],["Reverse Hyperextension",CH,"vzpriamovače, zadok","M"],["Superman",CH,"vzpriamovače chrbta","W"],["Jefferson Curl",CH,"vzpriamovače chrbta","BD"],
 ["Shrug",CH,"trapézy","BDSMCT"],["Behind-the-Back Shrug",CH,"trapézy","BS"],["Snatch Grip High Pull",CH,"trapézy","B"],["Scapular Pull-Up",CH,"dolné trapézy","W"],
 /* --- biceps --- */
 ["Bicep Curl",BI,"biceps","BDCMER"],["Hammer Curl",BI,"brachialis","DC"],["Cross Body Hammer Curl",BI,"brachialis","D"],["Preacher Curl",BI,"biceps","EDMC"],
 ["Incline Curl",BI,"dlhá hlava bicepsu","D"],["Concentration Curl",BI,"biceps","D"],["Spider Curl",BI,"krátka hlava bicepsu","DE"],["Bayesian Curl",BI,"dlhá hlava bicepsu","C"],
 ["Drag Curl",BI,"biceps","B"],["Reverse Curl",BI,"brachialis, predlaktie","BEC"],["Zottman Curl",BI,"biceps, predlaktie","D"],["High Cable Curl",BI,"biceps","C"],
 ["21s",BI,"biceps","BE"],["Waiter Curl",BI,"biceps","D"],["Machine Curl",BI,"biceps","M"],
 /* --- triceps --- */
 ["Rope Pushdown",TR,"bočná hlava tricepsu","C"],["Bar Pushdown",TR,"triceps","C"],["Reverse Grip Pushdown",TR,"stredná hlava tricepsu","C"],["Single Arm Pushdown",TR,"triceps","C"],
 ["Overhead Triceps Extension",TR,"dlhá hlava tricepsu","DCEM"],["Skull Crusher",TR,"triceps","EBD"],["Close Grip Bench Press",TR,"triceps","BS"],["JM Press",TR,"triceps","BS"],
 ["Triceps Dip",TR,"triceps","WVA"],["Bench Dip",TR,"triceps","W"],["Triceps Kickback",TR,"triceps","DC"],["Diamond Push-Up",TR,"triceps","W"],["Tate Press",TR,"triceps","D"],
 ["Triceps Extension",TR,"triceps","M"],["Cross Body Triceps Extension",TR,"triceps","C"],["Dip Machine",TR,"triceps","M"],["Katana Extension",TR,"dlhá hlava tricepsu","C"],
 /* --- core --- */
 ["Plank",CO,"priamy brušný sval","WV"],["Side Plank",CO,"šikmé brušné svaly","W"],["Crunch",CO,"priamy brušný sval","WVM"],["Cable Crunch",CO,"priamy brušný sval","C"],
 ["Hanging Leg Raise",CO,"dolná časť brucha","W"],["Hanging Knee Raise",CO,"dolná časť brucha","W"],["Lying Leg Raise",CO,"dolná časť brucha","W"],["Captain's Chair Leg Raise",CO,"dolná časť brucha","M"],
 ["Toes to Bar",CO,"brucho","W"],["Ab Wheel Rollout",CO,"brucho","W"],["Russian Twist",CO,"šikmé brušné svaly","WDP"],["Bicycle Crunch",CO,"šikmé brušné svaly","W"],
 ["Sit-Up",CO,"brucho","WV"],["Decline Sit-Up",CO,"brucho","WV"],["V-Up",CO,"brucho","W"],["Reverse Crunch",CO,"dolná časť brucha","W"],["Oblique Crunch",CO,"šikmé brušné svaly","W"],
 ["Dead Bug",CO,"hlboký stabilizačný systém","W"],["Bird Dog",CO,"stabilizácia trupu","W"],["Mountain Climber",CO,"brucho","W"],["Hollow Body Hold",CO,"brucho","W"],
 ["Pallof Press",CO,"anti-rotácia","CR"],["Woodchopper",CO,"šikmé brušné svaly","CD"],["Dragon Flag",CO,"brucho","W"],["L-Sit",CO,"brucho","W"],["Flutter Kicks",CO,"dolná časť brucha","W"],
 ["Side Bend",CO,"šikmé brušné svaly","DC"],["Torso Rotation",CO,"šikmé brušné svaly","M"],["Ab Crunch Machine",CO,"priamy brušný sval","M"],["Suitcase Carry",CO,"šikmé brušné svaly","DK"],
 ["Stomach Vacuum",CO,"priečny brušný sval","W"],["Landmine Rotation",CO,"šikmé brušné svaly","L"],
 /* --- nohy: stehná vpredu --- */
 ["Squat",NO,"kvadricepsy, zadok","BSD"],["Front Squat",NO,"kvadricepsy","BSK"],["Goblet Squat",NO,"kvadricepsy","DK"],["Hack Squat",NO,"kvadricepsy","MB"],
 ["Box Squat",NO,"kvadricepsy, zadok","B"],["Pause Squat",NO,"kvadricepsy","B"],["Zercher Squat",NO,"kvadricepsy","B"],["Overhead Squat",NO,"kvadricepsy","B"],
 ["Safety Bar Squat",NO,"kvadricepsy","B"],["Belt Squat",NO,"kvadricepsy","M"],["Pendulum Squat",NO,"kvadricepsy","M"],["V-Squat",NO,"kvadricepsy","M"],
 ["Leg Press",NO,"kvadricepsy","M"],["Single Leg Press",NO,"kvadricepsy","M"],["Leg Extension",NO,"kvadricepsy","M"],["Single Leg Extension",NO,"kvadricepsy","M"],
 ["Bulgarian Split Squat",NO,"kvadricepsy, zadok","DBSK"],["Split Squat",NO,"kvadricepsy","DBS"],["Lunge",NO,"kvadricepsy, zadok","DBS"],["Walking Lunge",NO,"kvadricepsy, zadok","DBW"],
 ["Reverse Lunge",NO,"zadok","DBS"],["Step-Up",NO,"kvadricepsy, zadok","DBW"],["Pistol Squat",NO,"kvadricepsy","W"],["Sissy Squat",NO,"kvadricepsy","WM"],
 ["Wall Sit",NO,"kvadricepsy","W"],["Jump Squat",NO,"kvadricepsy","WB"],["Box Jump",NO,"výbušnosť nôh","W"],["Spanish Squat",NO,"kvadricepsy","R"],
 /* --- nohy: zadné stehno, zadok, priťahovače, lýtka --- */
 ["Romanian Deadlift",NO,"hamstringy","BDSK"],["Stiff Leg Deadlift",NO,"hamstringy","BD"],["Single Leg Romanian Deadlift",NO,"hamstringy","DK"],["Good Morning",NO,"hamstringy","BS"],
 ["Lying Leg Curl",NO,"hamstringy","M"],["Seated Leg Curl",NO,"hamstringy","M"],["Standing Leg Curl",NO,"hamstringy","MC"],["Nordic Curl",NO,"hamstringy","W"],
 ["Glute Ham Raise",NO,"hamstringy","M"],["Kettlebell Swing",NO,"hamstringy, zadok","K"],["Hip Thrust",NO,"veľký sedací sval","BMSD"],["Single Leg Hip Thrust",NO,"veľký sedací sval","WD"],
 ["Glute Bridge",NO,"veľký sedací sval","BWD"],["Glute Kickback",NO,"veľký sedací sval","CM"],["Cable Pull-Through",NO,"zadok, hamstringy","C"],["Frog Pump",NO,"veľký sedací sval","WD"],
 ["Hip Abduction",NO,"stredný sedací sval","MCR"],["Hip Adduction",NO,"priťahovače","MC"],["Copenhagen Plank",NO,"priťahovače","W"],["Cossack Squat",NO,"priťahovače","WDK"],
 ["Sumo Squat",NO,"priťahovače, zadok","DK"],["Standing Calf Raise",NO,"lýtka","MSDB"],["Seated Calf Raise",NO,"šľachovitý sval","MD"],["Calf Press",NO,"lýtka","M"],
 ["Donkey Calf Raise",NO,"lýtka","M"],["Single Leg Calf Raise",NO,"lýtka","WD"],["Tibialis Raise",NO,"predný holenný sval","WM"],
 /* --- predlaktia a úchop --- */
 ["Wrist Curl",PR,"ohýbače zápästia","BDC"],["Reverse Wrist Curl",PR,"vystierače zápästia","BD"],["Farmer's Walk",PR,"úchop, trapézy","DTK"],["Plate Pinch",PR,"úchop","P"],
 ["Dead Hang",PR,"úchop","W"],["Wrist Roller",PR,"predlaktia","P"],["Hand Gripper",PR,"úchop","R"]
].flatMap(([n,g,s,v])=>v=="W"?[[n,g,s,EQ.W]]:[...v].map(c=>[`${n} (${EQ[c]})`,g,s,EQ[c]]))})();
