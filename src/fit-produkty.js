/* ============================================================
   FIT PRODUKTY – proteínové pudingy Milbona (Lidl), ryžová kaša Grizly,
   zero sirupy a ochucovacie kvapky (takmer bez kalórií, sladené sukralózou, často s vlákninou)
   Hodnoty na 100 g / 100 ml podľa etikiet v Open Food Facts (ODbL) a e-shopov – stav december 2026.
   Receptúry sa menia – pri konkrétnom balení platí etiketa.
   Riadok: [názov so značkou, značka, kcal, bielkoviny, sacharidy, tuky, vláknina, cukry, soľ, porcia g/ml, porcia, príchute, fotka]
   Fotka = fotka produktu z Open Food Facts (CC BY-SA, zdroj uvedený v Nastavenia → Info).
   Načítava sa po src/predtreningovky.js – dopĺňa POTR a PKAT.
   ============================================================ */
(()=>{
 const K=(c,e,L)=>{if(!PKAT.some(k=>k[0]==c))PKAT.push([c,e]);
  L.forEach(([n,b,k,p,s,f,fi,su,sa,g,u,pr,img])=>POTR.push({n,b,c,e,k,p,s,f,fi,su,sa,caf:0,g,u,w:"",pr:pr||"",...(img?{img}:{})}))};
 K("Proteínové a fit potraviny","💪",[
  ["Milbona High Protein puding čokoláda","Milbona",76,10,5.2,1.5,0.9,4,0.12,200,"kelímok 200 g"],
  ["Milbona High Protein puding vanilka","Milbona",75,10,5.2,1.5,0.2,4,0.12,200,"kelímok 200 g"],
  ["Milbona High Protein puding karamel","Milbona",76,10,5.5,1.5,0.3,4.5,0.4,200,"kelímok 200 g"],
  ["Milbona High Protein puding vanilka 4×115 g","Milbona",87,10,6.2,2.4,0.1,4.9,0.23,115,"kelímok 115 g"],
  ["Milbona High Protein puding čokoláda XXL 400 g","Milbona",76,10,5.2,1.5,0.3,4,0.12,400,"kelímok 400 g"],
  ["Milbona High Protein ryžový puding klasik","Milbona",93,7.7,10.4,2.3,0.1,3.6,0.3,200,"kelímok 200 g"],
  ["Milbona High Protein ryžový puding vanilka","Milbona",91,7.7,9.9,2.3,0.1,3.8,0.32,200,"kelímok 200 g"],
  ["Milbona High Protein ryžový puding čokoláda-banán","Milbona",93,7.7,10,2.4,0.2,3.8,0.31,200,"kelímok 200 g"],
  ["Milbona High Protein drink vanilka","Milbona",65,10.6,5.2,0.2,0,5.2,0.26,330,"fľaša 330 ml"],
  ["Milbona High Protein drink jahoda","Milbona",65,10.6,5.3,0.2,0,5.3,0.13,350,"fľaša 350 ml"],
  ["Milbona High Protein cottage cheese","Milbona",90,12.5,3.8,2.8,0,3,0.8,150,"pol balenia (150 g)"],
  ["Grizly Ryžová kaša (instantná)","Grizly",348,8.5,75.7,1.2,2,0.5,0.01,50,"porcia 50 g"]]);
 K("Zero sirupy a ochucovadlá","🍯",[
  ["Myprotein Sugar-Free Syrup (zero sirup)","Myprotein",3,0,0.6,0,0,0.1,0.34,10,"1 lyžica (10 ml)","golden syrup, malina, jablko a škorica, mango, yuzu, čučoriedka"],
  ["Myprotein FlavDrops (ochucovacie kvapky)","Myprotein",0,0,0,0,0,0,0,0.5,"1 dávka 0,5 ml (7–10 kvapiek)","~20 príchutí, napr. karamel (toffee), biela čokoláda, vanilka, broskyňa, banán, mango"],
  // Open Food Facts 5059883235882 (etiketa: 10 kcal na dávku 3 g, s kúskami horkej čokolády; soľ na etikete v OFF chýba)
  ["Myprotein FlavPowders Chocolate Brownie (ochucovací prášok)","Myprotein",330,10,30,11,35,17,0,3,"1 odmerka 3 g","čokoládové brownie s kúskami horkej čokolády",
   "https://images.openfoodfacts.org/images/products/505/988/323/5882/front_en.3.400.jpg"],
  ["GymBeam Zero Syrup","GymBeam",9,0,10.6,0,0,0,0.6,10,"1 lyžica (10 ml)","viac príchutí (pozri etiketu)"],
  ["GymBeam Zero Syrup Pumpkin Spice","GymBeam",14,0.1,3.5,0,0,0.8,0.11,10,"1 lyžica (10 ml)"],
  ["GymBeam Zero Syrup jablko a škorica","GymBeam",8,0.1,2,0,0,0,0.13,10,"1 lyžica (10 ml)"],
  ["GymBeam Flavor Drops (ochucovacie kvapky)","GymBeam",140,0,35,0,0,0,0,0.3,"5–10 kvapiek (≈0,4 kcal)","čokoláda, vanilka a ďalšie"],
  ["Allnutrition FitKing Delicious Syrup","Allnutrition",5,0.5,0.5,0.5,0,0,0,10,"1 lyžica (10 ml)"],
  ["Allnutrition Toffee Syrup (zero)","Allnutrition",7,0.4,0.4,0.4,0,0,0,10,"1 lyžica (10 ml)"],
  ["Bulk Zero Calorie Syrup","Bulk",4,0,0,0,1.1,0,0.55,10,"1 lyžica (10 ml)"],
  ["The Skinny Food Co Zero Calorie Maple Syrup","The Skinny Food Co",4,0,0,0,1.1,0,0.3,10,"1 lyžica (10 ml)"],
  ["The Skinny Food Co Zero Calorie Golden Syrup","The Skinny Food Co",4,0,0,0,0,0,0.3,10,"1 lyžica (10 ml)"],
  ["Prozis Zero Chocolate Syrup","Prozis",41,1.4,6.5,0.6,2.1,0,0.43,15,"1 lyžica (15 g)"],
  ["Prozis Zero Maple Syrup","Prozis",21,0,5.3,0,0,1.4,0.21,15,"1 lyžica (15 g)"],
  ["Proteini.si Zero Syrup","Proteini.si",9,0.5,10.6,0.1,0,0.5,0.6,10,"1 lyžica (10 ml)"],
  ["IronMaxx Flavour Drops (ochucovacie kvapky)","IronMaxx",0,0,0,0,0,0,0,0.5,"1 dávka (pár kvapiek)","vanilka, čokoláda, banán, čučoriedka"],
  ["Lean:life Flavour Drops (ochucovacie kvapky)","Lean:life",1,0,0,0,0,0,0.13,0.5,"1 dávka (pár kvapiek)","vanilka, čerešňa"],
  ["Teisseire Zero sirup (do vody)","Teisseire",11,0,3.1,0,0,0.7,0.03,20,"20 ml do pohára","granátové jablko, citrón, broskyňový ľadový čaj, tropické ovocie"]]);
})();
