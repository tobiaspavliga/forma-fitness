/* ============================================================
   DATABÁZA POTRAVÍN – bežné jedlá, ktoré si človek zapisuje (vlastný zoznam)
   Kategórie sú podľa bežného členenia kalorických tabuliek (pečivo, mliečne výrobky, mäso…).
   Hodnoty sú ORIENTAČNÉ na 100 g (nápoje na 100 ml) z bežných nutričných tabuliek – nie sú
   prevzaté z cudzej databázy. Pri balených potravinách platí etiketa výrobku.
   Riadok: [názov, kcal, bielkoviny, sacharidy, tuky, vláknina, cukry, soľ, porcia g, porcia, obrázok (Wikipedia)]
   Obrázky: skript scripts/obrazky.js nájde k názvu článku na Wikipédii voľne licencovanú fotku.
   ============================================================ */
const [PKAT,POTR]=(()=>{const A=[],B=[];
 const K=(c,e,L)=>{A.push([c,e]);L.forEach(([n,k,p,s,f,fi,su,sa,g,u,w])=>B.push({n,c,e,k,p,s,f,fi,su,sa,g:g||100,u:u||"porcia",w:w||""}))};
 K("Pečivo","🥖",[
  ["Rožok biely",290,9.5,55,3.5,2.5,3,1.4,40,"1 rožok","Rohlík"],["Rožok celozrnný",260,10,45,4,6,3,1.3,45,"1 rožok","Whole wheat bread"],
  ["Žemľa",280,9,54,3,2.5,3,1.4,50,"1 žemľa","Kaiser roll"],["Chlieb pšenično-ražný",245,8,48,1.5,4,2,1.4,50,"1 krajec","Rye bread"],
  ["Chlieb celozrnný",235,9,41,3,7,3,1.2,50,"1 krajec","Whole wheat bread"],["Toastový chlieb",265,8,49,3.5,3,5,1.2,25,"1 plátok","Sliced bread"],
  ["Bageta",270,9,55,1.5,2.5,3,1.5,60,"kúsok","Baguette"],["Tortilla pšeničná",310,8.5,51,8,3,3,1.6,60,"1 tortilla","Flour tortilla"],
  ["Croissant",410,8,45,21,2.5,10,1,60,"1 kus","Croissant"],["Vianočka",320,8,52,8,2,14,0.8,50,"1 plátok","Vánočka"],
  ["Pagáč",420,9,40,24,2,1.5,1.8,50,"1 kus","Pogácsa"],["Bagel",260,10,51,1.5,2.5,6,1.2,90,"1 bagel","Bagel"],
  ["Ryžové chlebíčky",380,8,80,3,3,0.5,0.1,8,"1 kus","Rice cake"],["Knäckebrot",340,9,65,2,15,2,0.8,10,"1 plátok","Crispbread"]]);
 K("Cereálie a obilniny","🌾",[
  ["Ovsené vločky",370,13,60,7,10,1,0,50,"porcia","Rolled oats"],["Müsli",370,9,65,7,7,20,0.1,50,"porcia","Muesli"],
  ["Granola",450,9,62,18,6,20,0.2,50,"porcia","Granola"],["Cornflakes",375,7,84,1,3,8,1.6,30,"porcia","Corn flakes"],
  ["Ryža biela (suchá)",355,7,79,0.6,1.3,0.1,0,70,"porcia","Rice"],["Ryža varená",130,2.7,28,0.3,0.4,0.1,0,150,"porcia","Cooked rice"],
  ["Ryža basmati varená",120,3,26,0.4,0.6,0,0,150,"porcia","Basmati"],["Cestoviny suché",360,12.5,72,1.5,3,3,0,80,"porcia","Pasta"],
  ["Cestoviny varené",155,5.5,30,0.9,1.6,0.6,0,200,"porcia","Spaghetti"],["Celozrnné cestoviny varené",145,6,27,1.4,4,0.8,0,200,"porcia","Penne"],
  ["Kuskus varený",112,3.8,23,0.2,1.4,0.1,0,150,"porcia","Couscous"],["Bulgur varený",85,3,19,0.2,4.5,0.1,0,150,"porcia","Bulgur"],
  ["Quinoa varená",120,4.4,21,1.9,2.8,0.9,0,150,"porcia","Quinoa"],["Pohánka varená",92,3.4,20,0.6,2.7,0.9,0,150,"porcia","Buckwheat"],
  ["Jáhly varené",119,3.5,23,1,1.3,0.1,0,150,"porcia","Millet"],["Pšeničná múka hladká",345,10,72,1.2,3,0.3,0,30,"porcia","Flour"],
  ["Krupica",350,11,72,1,2,0,0,40,"porcia","Semolina"],["Ryžové rezance varené",108,1.8,24,0.2,1,0,0,150,"porcia","Rice noodles"]]);
 K("Mliečne výrobky","🧀",[
  ["Mlieko polotučné 1,5 %",47,3.4,4.8,1.5,0,4.8,0.1,250,"pohár","Milk"],["Mlieko plnotučné 3,5 %",64,3.3,4.8,3.5,0,4.8,0.1,250,"pohár","Milk"],
  ["Kefír",55,3.3,4.5,2.5,0,4,0.1,250,"pohár","Kefir"],["Jogurt biely 3 %",65,4.5,5,3,0,5,0.1,150,"kelímok","Yogurt"],
  ["Grécky jogurt 0 %",57,10,4,0.2,0,4,0.1,150,"kelímok","Strained yogurt"],["Grécky jogurt 10 %",125,5,4,10,0,4,0.1,150,"kelímok","Strained yogurt"],
  ["Ovocný jogurt",95,3.5,14,2.5,0.3,13,0.1,150,"kelímok","Yogurt"],["Skyr",63,11,4,0.2,0,4,0.1,150,"kelímok","Skyr"],
  ["Tvaroh nízkotučný",70,12,4,0.5,0,3.5,0.1,125,"balenie","Quark (dairy product)"],["Tvaroh polotučný",110,11,3.5,5,0,3.5,0.1,125,"balenie","Quark (dairy product)"],
  ["Cottage cheese",100,11,3.5,4.5,0,2.7,0.8,150,"balenie","Cottage cheese"],["Tvarohový dezert",160,6,18,7,0,17,0.1,90,"kelímok","Quark (dairy product)"],
  ["Bryndza",260,13,1.5,22,0,1,3,50,"porcia","Bryndza"],["Eidam 30 %",260,30,0.5,16,0,0.5,1.8,30,"2 plátky","Edam cheese"],
  ["Eidam 45 %",330,26,0.5,25,0,0.5,1.8,30,"2 plátky","Edam cheese"],["Gouda",356,25,2,27,0,2,1.8,30,"2 plátky","Gouda cheese"],
  ["Mozzarella",250,18,1.5,19,0,1,0.5,60,"1/2 balenia","Mozzarella"],["Parmezán",400,35,0,28,0,0,1.6,10,"lyžica","Parmigiano Reggiano"],
  ["Niva (plesňový syr)",350,21,0.5,29,0,0.5,3.5,30,"porcia","Blue cheese"],["Hermelín",320,19,0.5,27,0,0.5,1.5,40,"porcia","Camembert"],
  ["Syr feta / balkánsky",265,14,1,22,0,1,2.7,40,"porcia","Feta"],["Oštiepok",330,25,1,25,0,0,2.5,40,"porcia","Oštiepok"],
  ["Korbáčiky",300,24,1,22,0,0,3,40,"porcia","Korbáčik"],["Tavený syr",260,12,6,21,0,5,2.5,25,"1 trojuholník","Processed cheese"],
  ["Smotana na varenie 12 %",135,3,4,12,0,4,0.1,50,"porcia","Cream"],["Kyslá smotana 15 %",160,3,4,15,0,3.5,0.1,30,"2 lyžice","Sour cream"],
  ["Šľahačka 33 %",315,2.2,3,33,0,3,0.1,30,"porcia","Whipped cream"],["Maslo",740,0.7,0.7,82,0,0.7,0,10,"1 lyžička","Butter"]]);
 K("Vajcia","🥚",[
  ["Vajce slepačie",143,12.6,0.7,9.5,0,0.4,0.35,55,"1 vajce","Egg as food"],["Vajce varené",155,12.6,1.1,10.6,0,1.1,0.3,50,"1 vajce","Boiled egg"],
  ["Vaječný bielok",52,11,0.7,0.2,0,0.7,0.4,33,"1 bielok","Egg white"],["Praženica",180,11,1.5,14,0,1,0.8,130,"porcia","Scrambled eggs"],
  ["Omeleta",155,10.5,1,12,0,1,0.8,150,"porcia","Omelette"],["Volské oko",195,13.6,0.8,15,0,0.4,0.5,50,"1 vajce","Fried egg"]]);
 K("Mäso","🥩",[
  ["Kuracie prsia (surové)",110,23,0,1.5,0,0,0.15,150,"porcia","Chicken as food"],["Kuracie prsia pečené",165,31,0,3.6,0,0,0.2,150,"porcia","Grilled chicken"],
  ["Kuracie stehno bez kože",120,20,0,4.5,0,0,0.2,150,"porcia","Chicken as food"],["Morčacie prsia",105,24,0,1,0,0,0.15,150,"porcia","Turkey as food"],
  ["Hovädzie mäso chudé",125,21,0,4.5,0,0,0.15,150,"porcia","Beef"],["Hovädzí steak",200,26,0,10,0,0,0.15,200,"1 steak","Steak"],
  ["Mleté hovädzie",250,17,0,20,0,0,0.2,125,"porcia","Ground beef"],["Bravčová panenka",120,21,0,3.5,0,0,0.15,150,"porcia","Pork tenderloin"],
  ["Bravčové karé",150,21,0,7,0,0,0.15,150,"porcia","Pork chop"],["Bravčové plece",220,17,0,17,0,0,0.2,150,"porcia","Pork"],
  ["Bravčový bôčik",450,9,0,45,0,0,0.2,100,"porcia","Pork belly"],["Mleté bravčové",260,16,0,22,0,0,0.2,125,"porcia","Ground meat"],
  ["Teľacie mäso",110,21,0,2.5,0,0,0.2,150,"porcia","Veal"],["Jahňacie mäso",230,17,0,18,0,0,0.2,150,"porcia","Lamb and mutton"],
  ["Kačacie mäso s kožou",340,16,0,30,0,0,0.2,150,"porcia","Duck as food"],["Králik",135,21,0,5.5,0,0,0.1,150,"porcia","Rabbit as food"],
  ["Kuracia pečeň",120,17,0.7,5,0,0,0.2,100,"porcia","Liver (food)"]]);
 K("Ryby a morské plody","🐟",[
  ["Losos",208,20,0,13,0,0,0.15,150,"porcia","Salmon as food"],["Tuniak vo vlastnej šťave",110,25,0,1,0,0,0.9,80,"1 konzerva","Tuna as food"],
  ["Tuniak v oleji",190,25,0,10,0,0,0.9,80,"1 konzerva","Tuna as food"],["Treska",82,18,0,0.7,0,0,0.3,150,"porcia","Cod as food"],
  ["Pstruh",140,20,0,6.5,0,0,0.1,150,"porcia","Trout"],["Kapor",127,18,0,5.6,0,0,0.1,150,"porcia","Common carp"],
  ["Makrela údená",300,19,0,25,0,0,2.5,100,"porcia","Mackerel as food"],["Sardinky v oleji",210,25,0,12,0,0,0.8,60,"1 konzerva","Sardine"],
  ["Krevety",85,20,0.2,0.5,0,0,0.6,100,"porcia","Shrimp and prawn as food"],["Rybie prsty",220,13,20,10,1,1.5,0.8,100,"4 kusy","Fish finger"],
  ["Pangasius",90,15,0,3,0,0,0.2,150,"porcia","Pangasius"]]);
 K("Údeniny a lahôdky","🥓",[
  ["Šunka kuracia",105,18,1.5,3,0,1,2,30,"2 plátky","Ham"],["Šunka bravčová výberová",120,19,1,4.5,0,1,2.2,30,"2 plátky","Ham"],
  ["Saláma trvanlivá",480,22,1,43,0,1,4,20,"4 plátky","Salami"],["Hydinová saláma",220,12,3,18,0,1,2.2,30,"3 plátky","Salami"],
  ["Párky",280,12,2,25,0,1,2.2,100,"2 párky","Vienna sausage"],["Klobása",340,15,1.5,30,0,1,2.5,100,"porcia","Sausage"],
  ["Slanina",420,13,0.5,40,0,0,3.5,30,"porcia","Bacon"],["Pečeňová paštéta",300,12,3,27,0,1,1.6,30,"porcia","Pâté"],
  ["Tlačenka",250,15,1,21,0,0,2,50,"porcia","Head cheese"],["Sušené mäso (jerky)",300,45,10,7,0,9,4.5,25,"balíček","Jerky"],
  ["Vlašský šalát",300,6,9,26,1.5,3,1.4,100,"porcia","Olivier salad"]]);
 K("Ovocie","🍎",[
  ["Jablko",52,0.3,14,0.2,2.4,10,0,180,"1 jablko","Apple"],
  // odrody jabĺk so šupkou, surové – USDA FoodData Central, SR Legacy (verejné dielo, voľne použiteľné)
  ["Jablko Fuji",63,0.2,15.2,0.2,2.1,11.6,0,180,"1 jablko","Fuji (apple)"],["Jablko Gala",57,0.3,13.7,0.1,2.3,10.4,0,180,"1 jablko","Gala (apple)"],
  ["Jablko Granny Smith",58,0.4,13.6,0.2,2.8,10.6,0,180,"1 jablko","Granny Smith"],["Jablko Golden Delicious",57,0.3,13.6,0.2,2.4,10.2,0,180,"1 jablko","Golden Delicious"],
  ["Jablko Red Delicious",59,0.3,14.1,0.2,2.3,10.6,0,180,"1 jablko","Red Delicious"],["Banán",89,1.1,23,0.3,2.6,12,0,120,"1 banán","Banana"],
  ["Pomaranč",47,0.9,12,0.1,2.4,9,0,150,"1 kus","Orange (fruit)"],["Mandarínka",53,0.8,13,0.3,1.8,10.5,0,80,"1 kus","Mandarin orange"],
  ["Hruška",57,0.4,15,0.1,3.1,10,0,170,"1 kus","Pear"],["Jahody",32,0.7,7.7,0.3,2,4.9,0,150,"miska","Strawberry"],
  ["Čučoriedky",57,0.7,14,0.3,2.4,10,0,100,"miska","Blueberry"],["Maliny",52,1.2,12,0.7,6.5,4.4,0,100,"miska","Raspberry"],
  ["Hrozno",69,0.7,18,0.2,0.9,16,0,150,"strapec","Grape"],["Melón vodový",30,0.6,7.6,0.2,0.4,6.2,0,300,"plátok","Watermelon"],
  ["Melón cukrový",34,0.8,8,0.2,0.9,8,0,200,"plátok","Cantaloupe"],["Ananás",50,0.5,13,0.1,1.4,10,0,150,"porcia","Pineapple"],
  ["Kiwi",61,1.1,15,0.5,3,9,0,75,"1 kus","Kiwifruit"],["Mango",60,0.8,15,0.4,1.6,14,0,200,"1/2 manga","Mango"],
  ["Broskyňa",39,0.9,10,0.3,1.5,8.4,0,150,"1 kus","Peach"],["Marhuľa",48,1.4,11,0.4,2,9,0,40,"1 kus","Apricot"],
  ["Slivky",46,0.7,11,0.3,1.4,10,0,50,"2 kusy","Plum"],["Čerešne",63,1.1,16,0.2,2.1,13,0,150,"miska","Cherry"],
  ["Avokádo",160,2,8.5,15,6.7,0.7,0,100,"1/2 avokáda","Avocado"],["Grapefruit",42,0.8,11,0.1,1.6,7,0,250,"1 kus","Grapefruit"],
  ["Citrón",29,1.1,9,0.3,2.8,2.5,0,60,"1 kus","Lemon"],["Datle sušené",280,2.5,75,0.4,8,63,0,30,"4 kusy","Date palm"],
  ["Hrozienka",300,3,79,0.5,3.7,59,0,30,"hrsť","Raisin"],["Sušené slivky",240,2.2,64,0.4,7,38,0,40,"5 kusov","Prune"],
  ["Granátové jablko",83,1.7,19,1.2,4,14,0,100,"1/2 kusa","Pomegranate"],["Figy",74,0.8,19,0.3,2.9,16,0,50,"1 kus","Common fig"],
  ["Kompót broskyňový",70,0.5,17,0,1,16,0,150,"porcia","Compote"]]);
 K("Zelenina","🥦",[
  ["Paradajky",18,0.9,3.9,0.2,1.2,2.6,0,120,"1 kus","Tomato"],["Uhorka šalátová",15,0.7,3.6,0.1,0.5,1.7,0,150,"1/2 uhorky","Cucumber"],
  ["Paprika červená",31,1,6,0.3,2.1,4.2,0,150,"1 kus","Bell pepper"],["Mrkva",41,0.9,10,0.2,2.8,4.7,0.2,80,"1 kus","Carrot"],
  ["Brokolica",34,2.8,7,0.4,2.6,1.7,0,150,"porcia","Broccoli"],["Karfiol",25,1.9,5,0.3,2,1.9,0,150,"porcia","Cauliflower"],
  ["Špenát",23,2.9,3.6,0.4,2.2,0.4,0.2,100,"porcia","Spinach"],["Šalát ľadový",14,0.9,3,0.1,1.2,2,0,50,"porcia","Iceberg lettuce"],
  ["Rukola",25,2.6,3.7,0.7,1.6,2,0,30,"hrsť","Eruca vesicaria"],["Kapusta biela",25,1.3,5.8,0.1,2.5,3.2,0,100,"porcia","Cabbage"],
  ["Kyslá kapusta",19,0.9,4.3,0.1,2.9,1.8,1.6,100,"porcia","Pickling"],["Cibuľa",40,1.1,9.3,0.1,1.7,4.2,0,50,"1/2 cibule","Onion"],
  ["Cesnak",149,6.4,33,0.5,2.1,1,0,5,"1 strúčik","Garlic"],["Cuketa",17,1.2,3.1,0.3,1,2.5,0,200,"1 kus","Zucchini"],
  ["Baklažán",25,1,6,0.2,3,3.5,0,200,"porcia","Eggplant"],["Kukurica sterilizovaná",85,2.9,16,1.2,2.5,4,0.5,80,"porcia","Sweet corn"],
  ["Hrášok zelený",81,5.4,14,0.4,5,5.7,0,80,"porcia","Pea"],["Zelené fazuľky",31,1.8,7,0.2,2.7,3.3,0,150,"porcia","Green bean"],
  ["Zemiaky varené",87,1.9,20,0.1,1.8,0.9,0,200,"porcia","Potato"],["Batáty",86,1.6,20,0.1,3,4.2,0.1,200,"porcia","Sweet potato"],
  ["Červená repa",43,1.6,10,0.2,2.8,6.8,0.2,100,"porcia","Beetroot"],["Reďkovky",16,0.7,3.4,0.1,1.6,1.9,0,50,"5 kusov","Radish"],
  ["Kaleráb",27,1.7,6.2,0.1,3.6,2.6,0,100,"porcia","Kohlrabi"],["Pór",61,1.5,14,0.3,1.8,3.9,0,50,"porcia","Leek"],
  ["Zeler buľvový",42,1.5,9,0.3,1.8,1.6,0.2,50,"porcia","Celeriac"],["Tekvica Hokkaido",40,1.7,8.5,0.2,2.5,5,0,200,"porcia","Red kuri squash"],
  ["Kyslé uhorky",20,0.5,4,0.2,1,3,1.5,50,"2 kusy","Pickled cucumber"],["Olivy",145,1,4,15,3.3,0,2,30,"8 kusov","Olive"]]);
 K("Huby","🍄",[
  ["Šampiňóny",22,3.1,3.3,0.3,1,2,0,100,"porcia","Agaricus bisporus"],["Hliva ustricová",33,3.3,6,0.4,2.3,1,0,100,"porcia","Pleurotus ostreatus"],
  ["Dubáky",34,3.7,5,0.5,3,1,0,100,"porcia","Boletus edulis"]]);
 K("Strukoviny","🫘",[
  ["Šošovica varená",116,9,20,0.4,8,1.8,0,150,"porcia","Lentil"],["Cícer varený",164,8.9,27,2.6,7.6,4.8,0,150,"porcia","Chickpea"],
  ["Fazuľa červená varená",127,8.7,23,0.5,6.4,0.3,0,150,"porcia","Kidney bean"],["Fazuľa v paradajkovej omáčke",95,5,15,0.5,4,5,0.6,200,"1/2 konzervy","Baked beans"],
  ["Hummus",240,7,14,17,6,0.5,1,50,"porcia","Hummus"],["Edamame",120,12,9,5,5,2,0,100,"porcia","Edamame"],
  ["Hrach varený",118,8,21,0.4,8,3,0,150,"porcia","Split pea"]]);
 K("Orechy a semená","🥜",[
  ["Mandle",580,21,22,50,12,4,0,30,"hrsť","Almond"],["Vlašské orechy",654,15,14,65,6.7,2.6,0,30,"hrsť","Walnut"],
  ["Kešu",553,18,30,44,3.3,6,0,30,"hrsť","Cashew"],["Lieskové orechy",628,15,17,61,10,4.3,0,30,"hrsť","Hazelnut"],
  ["Arašidy pražené solené",590,26,16,50,8,4,1,30,"hrsť","Peanut"],["Arašidové maslo",600,25,16,50,6,6,0.5,15,"1 lyžica","Peanut butter"],
  ["Pistácie",560,20,28,45,10,7.7,0,30,"hrsť","Pistachio"],["Slnečnicové semienka",584,21,20,51,8.6,2.6,0,20,"lyžica","Sunflower seed"],
  ["Tekvicové semienka",560,30,11,49,6,1.4,0,20,"lyžica","Pumpkin seed"],["Chia semienka",486,17,42,31,34,0,0,15,"lyžica","Chia seed"],
  ["Ľanové semienko",534,18,29,42,27,1.6,0,10,"lyžica","Flax"],["Kokos strúhaný",660,7,24,65,16,7,0,10,"lyžica","Desiccated coconut"],
  ["Para orechy",659,14,12,67,7.5,2.3,0,15,"3 kusy","Brazil nut"]]);
 K("Jedlá a prílohy","🍽️",[
  // chlieb vo vajci: vlastný výpočet – 100 g chleba, 1 vajce, 20 ml mlieka, ~10 g vsiaknutého oleja; po vyprážaní ~170 g
  ["Chlieb vo vajci",250,9.3,29,10.2,2.4,1.9,1.1,170,"2 krajce","French toast"],
  ["Bryndzové halušky",200,6,26,8,1.5,1,0.9,350,"tanier","Bryndzové halušky"],["Strapačky s kapustou",170,5,24,6,2,2,0.9,350,"tanier","Halušky"],
  ["Pirohy s bryndzou",210,7,30,7,1.5,1,0.8,300,"tanier","Pierogi"],["Segedínsky guláš",120,7,5,8,1.5,2,1,300,"tanier","Székely goulash"],
  ["Hovädzí guláš",130,11,6,7,1,2,1,300,"tanier","Goulash"],["Sviečková na smotane",150,9,10,8,1,4,0.9,300,"tanier","Svíčková"],
  ["Vyprážaný bravčový rezeň",270,17,13,17,0.8,0.5,0.9,150,"1 rezeň","Schnitzel"],["Vyprážaný kurací rezeň",240,20,12,12,0.8,0.5,0.8,150,"1 rezeň","Schnitzel"],
  ["Vyprážaný syr",320,16,18,21,1,1,1.3,150,"porcia","Fried cheese"],["Pečené kura so kožou",215,24,0,13,0,0,0.6,250,"štvrtka","Roast chicken"],
  ["Rizoto s kuracím mäsom",140,7,20,3.5,1,1,0.6,350,"tanier","Risotto"],["Špagety bolonské",150,7.5,18,5,1.5,3,0.6,400,"tanier","Spaghetti bolognese"],
  ["Špagety carbonara",210,8,25,9,1,1.5,0.8,350,"tanier","Carbonara"],["Lasagne",165,9,14,8,1.2,3,0.8,350,"porcia","Lasagna"],
  ["Pizza margherita",250,11,32,9,2,3.5,1.3,300,"1/2 pizze","Pizza Margherita"],["Pizza šunková",245,12,30,9,2,3,1.5,300,"1/2 pizze","Pizza"],
  ["Hamburger",255,13,26,11,1.5,5,1.2,220,"1 kus","Hamburger"],["Cheeseburger",265,14,27,12,1.5,6,1.4,120,"1 kus","Cheeseburger"],
  ["Hranolky",310,3.4,41,15,3.8,0.3,0.6,150,"porcia","French fries"],["Kebab v pite",220,12,22,9,1.8,2,1.2,350,"1 kus","Doner kebab"],
  ["Gyros",230,14,12,14,1,2,1.3,300,"porcia","Gyros"],["Langoš so syrom a kečupom",330,9,34,18,1.6,4,1.1,250,"1 kus","Lángos"],
  ["Palacinky s džemom",220,6,35,6,1,15,0.3,150,"2 kusy","Crêpe"],["Lievance",230,6.5,32,8,1.2,8,0.4,150,"3 kusy","Pancake"],
  ["Zemiakové placky",230,4,25,13,2.5,1,0.8,150,"3 kusy","Potato pancake"],["Zemiaková kaša",105,2,15,4,1.3,1.5,0.5,200,"porcia","Mashed potato"],
  ["Pečené zemiaky",150,2.5,22,6,2.5,1,0.5,200,"porcia","Roast potato"],["Americké zemiaky",160,2.7,23,6.5,2.5,0.8,0.6,200,"porcia","Potato wedges"],
  ["Knedľa parená",230,7,46,1.5,2,2,0.8,100,"3 plátky","Knedlík"],["Lokše",230,5,42,4,2.5,1.5,0.6,80,"1 kus","Lokše"],
  ["Šúľance s makom",270,7,45,7,2,12,0.4,300,"tanier","Poppy seed"],["Caesar šalát s kuracím",150,11,6,9,1.5,2,0.8,300,"miska","Caesar salad"],
  ["Grécky šalát",100,3,4,8,1.5,3,0.9,300,"miska","Greek salad"],["Sushi maki",145,5,28,1,1,5,0.8,200,"8 kusov","Sushi"],
  ["Burrito",210,9,26,7.5,3,2,1.1,300,"1 kus","Burrito"],["Toast so šunkou a syrom",280,14,26,13,1.5,3,1.8,120,"1 kus","Croque monsieur"],
  ["Obložený chlebíček",220,7,20,12,1.5,2,1.2,80,"1 kus","Open sandwich"],["Sendvič s kuracím mäsom",230,13,24,9,2,3,1.2,200,"1 kus","Sandwich"],
  ["Kuracie nugety",290,15,17,18,1,0.5,1.2,150,"6 kusov","Chicken nugget"],["Hot dog",280,10,25,15,1,4,1.6,120,"1 kus","Hot dog"],
  ["Chilli con carne",120,8,10,5,4,2.5,0.9,350,"tanier","Chili con carne"],["Kuracie kari",140,12,6,8,1.5,3,0.9,300,"porcia","Curry"],
  // teriyaki: vlastný výpočet zo surovín – ~80 % pečené kuracie mäso, 15 % zredukovaná teriyaki omáčka, med/cukor, olej; s ryžou ≈ 45 % mäsa + 55 % varenej ryže
  ["Kuracie teriyaki",170,25,5,5.5,0.2,4,1.4,200,"porcia","Teriyaki"],["Kuracie teriyaki s ryžou",146,12.7,17.7,2.7,0.3,1.8,0.6,400,"tanier","Teriyaki"],
  ["Ramen",90,4,12,3,0.7,1,1.2,500,"miska","Ramen"],["Wrap s kuracím mäsom",210,12,22,8,2,2,1.1,250,"1 kus","Wrap (food)"]]);
 K("Polievky","🍲",[
  ["Kurací vývar s rezancami",35,2.5,3.5,1.2,0.3,0.4,0.8,300,"tanier","Chicken soup"],["Hovädzí vývar",25,2.5,1,1,0,0.3,0.8,300,"tanier","Broth"],
  ["Kapustnica",60,3,4,3.5,1.5,1.5,1,300,"tanier","Kapustnica"],["Gulášová polievka",75,4.5,6,3.5,1,1.5,0.9,300,"tanier","Goulash"],
  ["Fazuľová polievka",70,4,9,2,3,1,0.8,300,"tanier","Bean soup"],["Šošovicová polievka",65,4,9,1.5,3,1,0.8,300,"tanier","Lentil soup"],
  ["Paradajková polievka",40,1,7,1,1,4.5,0.8,300,"tanier","Tomato soup"],["Cesnaková polievka",55,2,5,3,0.5,0.5,0.9,300,"tanier","Garlic soup"],
  ["Brokolicová krémová polievka",55,2,5,3,1.2,1.5,0.7,300,"tanier","Cream of broccoli soup"],["Kulajda",70,2,8,3.5,1,1,0.8,300,"tanier","Kulajda"],
  ["Hubová polievka",45,1.5,5,2,1,1,0.8,300,"tanier","Cream of mushroom soup"],["Rybacia polievka",60,6,3,2.5,0.5,1,0.9,300,"tanier","Fish soup"]]);
 K("Sladkosti","🍫",[
  ["Mliečna čokoláda",535,7.6,59,30,3.4,52,0.2,20,"4 kocky","Milk chocolate"],["Horká čokoláda 70 %",580,8,33,43,11,24,0,20,"4 kocky","Dark chocolate"],
  ["Orieškový krém (Nutella)",540,6,57,31,3.5,56,0.1,15,"1 lyžica","Nutella"],["Oblátka s arašidovou náplňou",520,8,55,29,3,30,0.3,50,"1 kus","Wafer"],
  ["Kakaové oblátky",510,6,64,25,2,35,0.3,40,"porcia","Wafer"],["Piškóty",390,9,80,4,1,45,0.3,20,"5 kusov","Ladyfinger (biscuit)"],
  ["Maslové sušienky",480,6,66,22,2,22,0.8,30,"4 kusy","Biscuit"],["Gumené cukríky",340,6,77,0.2,0,46,0.1,30,"hrsť","Gummy bear"],
  ["Šiška (donut)",420,6,50,22,1.5,20,0.7,70,"1 kus","Doughnut"],["Tvarohový koláč",300,8,38,13,1,18,0.3,100,"1 kus","Cheesecake"],
  ["Bábovka",380,6,50,17,1,28,0.4,80,"1 plátok","Bundt cake"],["Smotanová torta",330,5,38,18,0.8,28,0.2,100,"1 kúsok","Cake"],
  ["Čokoládový muffin",410,6,52,20,2,30,0.6,80,"1 kus","Muffin"],["Jablková štrúdľa",250,3,35,11,1.8,18,0.3,120,"1 kus","Apple strudel"],
  ["Medovník",400,6,50,19,1.5,30,0.3,100,"1 kúsok","Medovik"],["Džem",250,0.4,62,0,1,55,0,20,"1 lyžica","Fruit preserves"],
  ["Med",304,0.3,82,0,0.2,82,0,20,"1 lyžica","Honey"],["Müsli tyčinka",410,6,66,13,4,28,0.2,30,"1 kus","Granola bar"]]);
 K("Slané pochutiny","🍿",[
  ["Zemiakové lupienky",535,6.5,53,33,4.4,0.5,1.3,40,"hrsť","Potato chips"],["Slané tyčinky",390,11,75,4,3,3,4,30,"porcia","Pretzel"],
  ["Popcorn solený",450,9,55,22,10,1,1.5,30,"miska","Popcorn"],["Krekry",440,10,66,15,2.5,6,2,30,"porcia","Cracker (food)"],
  ["Tortilla čipsy",500,7,63,24,5,1.5,1,40,"hrsť","Tortilla chip"],["Arašidové chrumky",525,15,51,28,5,3,1.2,30,"porcia","Bamba (snack)"]]);
 K("Zmrzliny a nanuky","🍦",[
  ["Zmrzlina vanilková",207,3.5,24,11,0.7,21,0.2,100,"2 kopčeky","Ice cream"],["Zmrzlina čokoládová",216,3.8,28,11,1.2,25,0.2,100,"2 kopčeky","Chocolate ice cream"],
  ["Ovocný sorbet",130,0.5,32,0.2,1,28,0,100,"2 kopčeky","Sorbet"],["Čokoládový nanuk",300,4,30,18,1,27,0.2,90,"1 kus","Choc ice"],
  ["Mrazený jogurt",130,3.5,22,3,0,20,0.2,100,"porcia","Frozen yogurt"]]);
 K("Nealkoholické nápoje","🥤",[
  ["Voda",0,0,0,0,0,0,0,250,"pohár","Drinking water"],["Minerálna voda",0,0,0,0,0,0,0.03,330,"fľaša","Mineral water"],
  ["Káva espresso",2,0.1,0,0.2,0,0,0,30,"šálka","Espresso"],["Cappuccino",40,2,3.5,2,0,3.5,0.1,200,"šálka","Cappuccino"],
  ["Latte macchiato",45,2.3,4,2.2,0,4,0.1,300,"pohár","Latte macchiato"],["Čaj bez cukru",1,0,0.2,0,0,0,0,250,"šálka","Tea"],
  ["Kofola",35,0,8.5,0,0,8.5,0,500,"0,5 l","Kofola"],["Cola",42,0,10.6,0,0,10.6,0,330,"plechovka","Cola"],
  ["Cola bez cukru",0.3,0,0,0,0,0,0,330,"plechovka","Diet drink"],["Pomarančový džús 100 %",45,0.7,10,0.2,0.2,9,0,250,"pohár","Orange juice"],
  ["Jablkový džús 100 %",46,0.1,11,0.1,0.2,10,0,250,"pohár","Apple juice"],["Ovocné smoothie",55,0.6,13,0.2,1,11,0,250,"pohár","Smoothie"],
  ["Energetický nápoj",46,0,11,0,0,11,0.1,250,"plechovka","Energy drink"],["Ľadový čaj",30,0,7.5,0,0,7.5,0,500,"fľaša","Iced tea"],
  ["Kakao s mliekom",80,3.4,10,3,0.5,9,0.1,250,"hrnček","Hot chocolate"],["Limonáda",25,0,6,0,0,6,0,300,"pohár","Lemonade"]]);
 K("Alkoholické nápoje","🍺",[
  ["Pivo 10°",35,0.4,3,0,0,0,0,500,"0,5 l","Beer"],["Pivo 12°",42,0.5,3.6,0,0,0,0,500,"0,5 l","Lager"],
  ["Nealkoholické pivo",22,0.3,5,0,0,3,0,500,"0,5 l","Low-alcohol beer"],["Biele víno suché",70,0.1,0.6,0,0,0.6,0,200,"2 dcl","White wine"],
  ["Červené víno",75,0.1,1,0,0,0.6,0,200,"2 dcl","Red wine"],["Borovička",230,0,0,0,0,0,0,40,"poldeci","Borovička"],
  ["Vodka",230,0,0,0,0,0,0,40,"poldeci","Vodka"],["Cider",50,0,6,0,0,5,0,330,"fľaša","Cider"]]);
 K("Varenie a pečenie","🫒",[
  ["Olivový olej",884,0,0,100,0,0,0,10,"1 lyžica","Olive oil"],["Slnečnicový olej",884,0,0,100,0,0,0,10,"1 lyžica","Sunflower oil"],
  ["Kokosový olej",862,0,0,100,0,0,0,10,"1 lyžica","Coconut oil"],["Bravčová masť",900,0,0,100,0,0,0,10,"1 lyžica","Lard"],
  ["Cukor biely",400,0,100,0,0,100,0,5,"1 lyžička","Sugar"],["Kečup",110,1.5,25,0.2,0.5,22,2,20,"1 lyžica","Ketchup"],
  ["Majonéza",680,1,1,75,0,1,1.2,15,"1 lyžica","Mayonnaise"],["Horčica",70,4.5,5,4,3,3,4,10,"1 lyžička","Mustard (condiment)"],
  ["Tatárska omáčka",500,1,5,52,0,4,1.5,20,"1 lyžica","Tartar sauce"],["Sójová omáčka",55,8,5,0,0.8,1,14,10,"1 lyžica","Soy sauce"],
  ["Paradajkový pretlak",82,4.3,19,0.5,4,12,0.1,30,"2 lyžice","Tomato paste"],["Paradajková omáčka (passata)",30,1.4,5,0.2,1.5,4,0.3,100,"porcia","Tomato sauce"],
  ["Pesto",450,5,6,45,2,2,2.5,20,"1 lyžica","Pesto"],["Balzamikový ocot",90,0.5,17,0,0,15,0,10,"1 lyžica","Balsamic vinegar"],
  ["Kakao prášok",360,20,15,21,30,1,0,5,"1 lyžička","Cocoa bean"],["Strúhanka",380,12,75,3,4,5,1.3,20,"porcia","Bread crumbs"],
  ["Javorový sirup",260,0,67,0,0,60,0,20,"1 lyžica","Maple syrup"]]);
 // korenia a bylinky: orientačné hodnoty na 100 g (sacharidy bez vlákniny, ako na etiketách v EÚ); porcia = bežné množstvo do jedla
 K("Korenia a bylinky","🌿",[
  ["Škorica mletá",247,4,28,1.2,53,2.2,0.03,3,"1 lyžička","Cinnamon"], ["Paprika mletá sladká",282,14,19,13,35,10,0.17,2,"1 lyžička","Paprika"],
  ["Čierne korenie mleté",251,10.4,39,3.3,25,0.6,0.05,2,"1 lyžička","Black pepper"], ["Nové korenie",263,6.1,50,8.7,21.6,0,0.2,2,"1 lyžička","Allspice"],
  ["Rasca",333,19.8,12,14.6,38,0.6,0.04,2,"1 lyžička","Caraway"], ["Rímska rasca (kmín)",375,17.8,34,22,10.5,2.3,0.42,2,"1 lyžička","Cumin"],
  ["Chilli mleté",318,12,29,17,27,10,0.08,1,"štipka","Cayenne pepper"], ["Kari korenie",325,14,3,14,53,2.8,0.13,2,"1 lyžička","Curry powder"],
  ["Kurkuma mletá",312,9.7,44,3.3,22.7,3.2,0.07,3,"1 lyžička","Turmeric"], ["Zázvor mletý",335,9,57,4.2,14,3.4,0.07,2,"1 lyžička","Ginger"],
  ["Cesnak sušený granulovaný",331,16.6,64,0.7,9,2.4,0.15,3,"1 lyžička","Garlic powder"], ["Cibuľa sušená",341,10.4,64,1,15,6.6,0.19,3,"1 lyžička","Onion powder"],
  ["Muškátový oriešok",525,5.8,28,36,21,28,0.04,1,"štipka","Nutmeg"], ["Klinčeky",274,6,32,13,34,2.4,0.7,1,"štipka","Clove"],
  ["Bobkový list",313,7.6,49,8.4,26,0,0.06,1,"2 listy","Bay leaf"], ["Oregano sušené",265,9,27,4.3,42.5,4.1,0.06,1,"1 lyžička","Oregano"],
  ["Bazalka sušená",233,23,10,4.1,37.7,1.7,0.19,1,"1 lyžička","Basil"], ["Majorán sušený",271,12.7,20,7,40,4.1,0.2,1,"1 lyžička","Marjoram"],
  ["Tymian sušený",276,9.1,27,7.4,37,1.7,0.14,1,"1 lyžička","Thyme"], ["Rozmarín sušený",331,4.9,21,15,42.6,0,0.13,1,"1 lyžička","Rosemary"],
  ["Petržlenová vňať sušená",292,26.6,24,5.5,26.7,7.3,1.1,1,"1 lyžička","Parsley"], ["Kôpor sušený",253,20,42,4.4,13.6,0,0.5,1,"1 lyžička","Dill"],
  ["Vanilkový cukor",400,0,99,0,0,99,0,8,"1 sáčok","Vanilla sugar"], ["Soľ kuchynská",0,0,0,0,0,0,100,5,"1 lyžička","Salt"],
  // ďalšie korenia (21. 12. 2026): jednodruhové podľa USDA FoodData Central (verejné dielo), sacharidy bez vlákniny
  ["Paprika údená",282,14,19,13,35,10,0.17,2,"1 lyžička","Paprika"], ["Paprika mletá pálivá",282,14,19,13,35,10,0.17,2,"1 lyžička","Paprika"],
  ["Chilli vločky",318,12,29,17,27,10,0.08,1,"štipka","Chili pepper"], ["Kardamón mletý",311,10.8,40.5,6.7,28,0,0.05,1,"štipka","Cardamom"],
  ["Koriander mletý",298,12.4,13,17.8,41.9,0,0.09,2,"1 lyžička","Coriander"], ["Fenikel semeno",345,15.8,12.5,14.9,39.8,0,0.22,2,"1 lyžička","Fennel"],
  ["Aníz",337,17.6,35.4,15.9,14.6,0,0.04,2,"1 lyžička","Anise"], ["Badián",337,17.6,35.4,15.9,14.6,0,0.04,1,"1 hviezdička","Illicium verum"],
  ["Horčičné semienko",508,26,12,36,12,6.8,0.03,3,"1 lyžička","Mustard seed"], ["Šafran",310,11.4,61.5,5.9,3.9,0,0.37,0.1,"štipka","Saffron"],
  ["Pažítka sušená",311,21,38,3.5,26,0,0.18,1,"1 lyžička","Chives"], ["Šalvia sušená",315,10.6,20.4,12.8,40.3,1.7,0.03,1,"1 lyžička","Salvia officinalis"],
  ["Estragón sušený",295,22.8,42.8,7.2,7.4,0,0.16,1,"1 lyžička","Tarragon"], ["Mäta sušená",285,19.9,22,6,29.8,0,0.88,1,"1 lyžička","Spearmint"],
  ["Pískavica (senovka grécka)",323,23,33,6.4,24.6,0,0.17,2,"1 lyžička","Fenugreek"], ["Borievky",330,4,25,16,40,0,0.05,1,"5 bobúľ","Juniper berry"],
  ["Ružové korenie",300,6,45,9,25,0,0.1,1,"štipka","Schinus"], ["Biele korenie mleté",296,10.4,42.4,2.1,26.2,0,0.01,1,"štipka","White pepper"],
  ["Morská soľ",0,0,0,0,0,0,100,5,"1 lyžička","Sea salt"], ["Himalájska soľ",0,0,0,0,0,0,98,5,"1 lyžička","Himalayan salt"],
  // zmesi korenín: vlastný orientačný výpočet z bežného zloženia (korenie + soľ + cukor) – nie hodnoty konkrétneho výrobcu;
  // zmesi na mäso majú zvyčajne veľa soli (30–40 %), pri konkrétnom balení platí etiketa
  ["Provensálske bylinky",270,10,25,6,38,3,0.1,1,"1 lyžička","Herbes de Provence"], ["Talianske bylinky",270,10,25,6,38,3,0.1,1,"1 lyžička","Italian seasoning"],
  ["Garam masala",330,13,35,15,25,3,0.2,2,"1 lyžička","Garam masala"], ["Bylinková soľ",40,1,6,0.5,2,1,85,3,"1 lyžička","Herbal salt"],
  ["Zeleninové korenie (typu Vegeta)",160,8,20,1,3,12,55,3,"1 lyžička","Vegeta (condiment)"],
  ["Grilovacie korenie",220,8,30,5,15,6,35,5,"1 lyžička","Spice mix"], ["Korenie na kurča",230,8,32,6,15,8,35,5,"1 lyžička","Spice mix"],
  ["Korenie na bravčové mäso",220,8,30,5,15,5,38,5,"1 lyžička","Spice mix"], ["Korenie na steak",260,9,40,5,20,5,25,5,"1 lyžička","Steak"],
  ["Gulášové korenie",270,12,28,11,28,8,15,5,"1 lyžička","Goulash"], ["Gyros korenie",250,9,35,6,18,5,30,5,"1 lyžička","Gyros"],
  ["BBQ korenie",260,6,50,4,10,30,25,5,"1 lyžička","Barbecue"], ["Cajun korenie",270,10,35,8,20,5,30,5,"1 lyžička","Cajun cuisine"],
  ["Taco korenie (mexické)",290,10,40,9,22,5,28,5,"1 lyžička","Taco"], ["Korenie na ryby",220,8,30,5,15,5,40,4,"1 lyžička","Spice mix"],
  ["Korenie na zemiaky",230,8,33,5,15,6,35,4,"1 lyžička","Spice mix"], ["Kebab korenie",260,10,33,8,20,6,28,5,"1 lyžička","Kebab"],
  ["Korenie na pečené kura (zlaté)",240,8,35,6,14,10,32,5,"1 lyžička","Spice mix"], ["Pikantné korenie na krídelká",270,10,35,8,22,8,30,5,"1 lyžička","Buffalo wing"]]);
 K("Doplnky výživy","💪",[
  ["Srvátkový proteín",390,75,8,6,0,6,0.5,30,"1 odmerka","Whey protein"],["Proteínová tyčinka",360,33,35,12,8,5,0.5,55,"1 tyčinka","Protein bar"],
  ["Proteínový puding",75,10,6,1.5,0,4,0.2,200,"kelímok","Pudding"],["Kreatín",0,0,0,0,0,0,0,5,"1 odmerka","Creatine"],
  ["Gainer",380,20,70,2,2,15,0.4,100,"porcia","Protein supplement"]]);
 K("Alternatívy mlieka a mäsa","🌱",[
  ["Ovsený nápoj",45,0.8,7,1.5,0.8,4,0.1,250,"pohár","Oat milk"],["Sójové mlieko",40,3.3,2.5,1.8,0.5,2.5,0.1,250,"pohár","Soy milk"],
  ["Mandľové mlieko",15,0.5,0.3,1.1,0.3,0,0.1,250,"pohár","Almond milk"],["Kokosové mlieko (konzerva)",190,1.6,3,19,0,2,0,50,"porcia","Coconut milk"],
  ["Tofu",120,13,2,7,0.5,0.5,0,100,"porcia","Tofu"],["Tempeh",190,19,9,11,0,0,0,100,"porcia","Tempeh"],
  ["Seitan",120,25,4,2,0.6,0,1,100,"porcia","Seitan"],["Sójové kúsky (suché)",330,50,20,1.5,15,7,0,30,"porcia","Textured vegetable protein"],
  ["Rastlinný burger",220,17,6,14,3,1,1,110,"1 kus","Veggie burger"]]);
 return [A,B]})();
