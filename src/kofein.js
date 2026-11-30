/* ============================================================
   KOFEÍN – obsah kofeínu v mg na 100 g (nápoje na 100 ml) + energeťáky, predtréningovky a iontové nápoje
   Hodnoty podľa etikiet výrobcov a verejných prehľadov (november 2026). Receptúry sa menia –
   pri konkrétnom balení platí etiketa. Energetické nápoje v EÚ majú bežne 32 mg/100 ml.
   Riadok: [názov, kcal, bielkoviny, sacharidy, tuky, vláknina, cukry, soľ, kofeín, porcia g/ml, porcia, obrázok]
   Načítava sa hneď po src/potraviny.js – dopĺňa POTR a PKAT.
   ============================================================ */
(()=>{
 // kofeín k potravinám, ktoré už v databáze sú
 const C={"Káva espresso":210,"Cappuccino":32,"Latte macchiato":21,"Čaj bez cukru":20,"Kofola":15,"Cola":10,"Cola bez cukru":10,
  "Energetický nápoj":32,"Ľadový čaj":5,"Kakao s mliekom":2,"Horká čokoláda 70 %":80,"Mliečna čokoláda":20,"Kakao prášok":230};
 POTR.forEach(p=>p.caf=C[p.n]||0);
 const K=(c,e,L)=>{PKAT.push([c,e]);L.forEach(([n,k,p,s,f,fi,su,sa,caf,g,u,w])=>POTR.push({n,c,e,k,p,s,f,fi,su,sa,caf,g,u,w:w||""}))};
 K("Káva, čaj a kofeín","☕",[
  ["Filtrovaná káva",2,0.1,0,0,0,0,0,40,240,"hrnček","Drip coffee"],["Instantná káva (pripravená)",2,0.1,0.3,0,0,0,0,30,200,"hrnček","Instant coffee"],
  ["Ľadová káva s mliekom (plechovka)",60,2.5,9,1.5,0,8.5,0.1,30,250,"plechovka","Iced coffee"],["Zelený čaj",1,0,0.2,0,0,0,0,12,250,"šálka","Green tea"],
  ["Matcha latte",55,2.5,7,1.8,0.3,6.5,0.1,28,250,"pohár","Matcha"],["Yerba maté",1,0,0.2,0,0,0,0,35,250,"šálka","Yerba mate"],
  ["Kofeínová tableta (200 mg)",0,0,0,0,0,0,0,20000,1,"1 tableta","Caffeine"]]);
 K("Energetické nápoje","⚡",[
  ["Red Bull",46,0,11,0,0,11,0.1,32,250,"plechovka 250 ml"],["Red Bull Sugarfree",3,0,0,0,0,0,0.1,32,250,"plechovka 250 ml"],
  ["Monster Energy",47,0,11,0,0,11,0.2,32,500,"plechovka 500 ml"],["Monster Ultra (bez cukru)",2,0,0.9,0,0,0,0.2,32,500,"plechovka 500 ml"],
  ["Burn",45,0,11,0,0,11,0.1,32,500,"plechovka 500 ml"],["Rockstar",45,0,11,0,0,11,0.1,32,500,"plechovka 500 ml"],
  ["Hell Energy",45,0,11,0,0,11,0.1,32,250,"plechovka 250 ml"],["Big Shock! Original",46,0,11,0,0,11,0.1,32,500,"plechovka 500 ml"],
  ["Semtex",45,0,11,0,0,11,0.1,32,500,"plechovka 500 ml"],["Tiger Energy",45,0,11,0,0,11,0.1,32,500,"plechovka 500 ml"],
  ["Kong Strong (Lidl)",45,0,11,0,0,11,0.1,32,500,"plechovka 500 ml"],["Celsius",1,0,0.3,0,0,0,0.1,56,355,"plechovka 355 ml"],
  ["Energetický nápoj bez cukru",3,0,0.5,0,0,0,0.1,32,500,"plechovka 500 ml"]]);
 K("Predtréningovky","💥",[ // kofeín na 100 g prášku = mg na dávku ÷ dávka × 100
  ["C4 Original (Cellucor)",30,0,7,0,0,0,0.3,2250,8.9,"1 odmerka (200 mg)"],["C4 Ultimate (Cellucor)",30,0,6,0,0,0,0.3,2140,14,"1 odmerka (300 mg)"],
  ["Ghost Legend",25,0,5,0,0,0,0.5,2310,13,"1 odmerka (300 mg)"],["Optimum Nutrition Gold Standard Pre-Workout",100,0,20,0,0,0,0.3,1750,10,"1 odmerka (175 mg)"],
  ["Applied Nutrition ABE",60,0,8,0,0,0,0.3,1900,10.5,"1 odmerka (200 mg)"],["Myprotein THE Pre-Workout",120,12,15,0,0,0,0.5,500,30,"1 odmerka (150 mg)"],
  ["Predtréningovka – stredná (200 mg)",40,0,8,0,0,0,0.3,2000,10,"1 odmerka (200 mg)"],["Predtréningovka – silná (300 mg)",40,0,8,0,0,0,0.3,3000,10,"1 odmerka (300 mg)"],
  ["Predtréningovka bez stimulantov",40,0,8,0,0,0,0.3,0,10,"1 odmerka"],["Predtréningový shot / gél (200 mg)",80,0,20,0,0,1,0.2,330,60,"1 kus (200 mg)"]]);
 K("Iontové nápoje","💧",[
  ["Powerade",16,0,4,0,0,3.7,0.1,0,500,"fľaša 500 ml"],["Gatorade",24,0,6,0,0,6,0.1,0,500,"fľaša 500 ml"],
  ["Isostar Hydrate & Perform",25,0,6,0,0,5.5,0.1,0,500,"500 ml"],["Nutrend Isodrinx (pripravený)",25,0,6,0,0,5.5,0.1,0,500,"500 ml"],
  ["Iontový nápoj",25,0,6,0,0,5.5,0.1,0,500,"500 ml","Sports drink"],["Iontový nápoj bez cukru",2,0,0.3,0,0,0,0.1,0,500,"500 ml","Sports drink"],
  ["Iontový nápoj s kofeínom",25,0,6,0,0,5.5,0.1,15,500,"500 ml","Sports drink"]]);
})();
