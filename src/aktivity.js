/* ============================================================
   AKTIVITY – veľký zoznam aktivít a presný výpočet spálených kalórií
   (obrazovka „Aktivita“ v Strave; rovnaký výpočet používa aj kardio v tréningu – kardio.js).

   Riadok zoznamu:  názov | MET (jedna hodnota alebo ľahko,stredne,naplno) | výpočet | iné názvy na hľadanie
   MET = koľkokrát viac energie ako v pokoji. Hodnoty: 2024 Adult Compendium of Physical Activities
   (Herrmann a kol., pacompendium.com). Znak ~ pred MET = aktivita v tabuľke nie je, hodnota je z najpodobnejšej.

   Výpočet (tretí stĺpec) – presnejší než samotné MET, keď vieme rýchlosť, sklon alebo prevýšenie:
   w:η     chôdza – rovnica LCDA s batohom a sklonom (Looney a kol. 2022); η = terén (cesta 1, les 1,2, sneh 1,6…)
   r       beh – rovnica ACSM (Americká akadémia športovej medicíny)
   p       bežiaci pás – rýchlosť + sklon → do 7 km/h chôdza (LCDA), rýchlejšie beh (ACSM)
   b:x:kg  bicykel – MET podľa rýchlosti × x (terén, elektromotor) + stúpanie; kg = váha bicykla
   W:x     stroj s wattmi – voliteľne výkon (rovnica ACSM pre bicykel; x = 18,4 pre ručný ergometer)
   t:názov MET podľa priemernej rýchlosti z tabuľky AKT_V
   c       veslo a SkiErg – watty alebo tempo (vzorec na displeji Concept2, opravený o váhu)
   s       schodiskový stroj – počet vystúpaných poschodí;  j  švihadlo – skoky za minútu
   h:m:kg  stúpanie – m = MET pohybu bez stúpania, k tomu energia na nastúpané metre; kg = výstroj
   Načítava sa po kardio.js (kcalO2, bmr, ja); obrazovky sa zapoja cez VIEWS a ACT v mobile.js.
   ============================================================ */
const AKT_ZDROJ=[
["Chôdza a hory","🥾",`
Chôdza|2.8,3.8,5.5|w:1|prechadzka, kracanie, walking
Prechádzka so psom|3|w:1.1|vencenie psa
Chôdza s kočíkom|3.8|w:1.1|prechadzka s dietatom
Chôdza do práce / do školy|4|w:1|cesta do skoly
Chôdza po piesku alebo snehu|4.5|w:1.6|plaz
Rýchlochôdza (atletická)|6.5,10.3,13.8|t:rychlochodza|race walking
Nordic walking|4.3,5.3,8.5|w:1.1|chodza s palicami
Turistika|5.3,6,7.8|w:1.2|hiking, vylet do hor, tura
Vysokohorská turistika|6,7.8,9|w:1.3|tatry, vystup na stit
Turistika s ťažkým batohom|7,7.8,10|w:1.2|backpacking, trek, cundr
Rucking (chôdza so záťažou)|5.3,6.5,8|w:1|ruck, pochod s batohom
Pochod (vojenský)|4.5,8|w:1|pochodovanie, armada
Snežnice|5.3,7.5,10|w:1.6|snowshoeing
Via ferrata|5.8,7.3,8|h:4.5:4|zaistena cesta, feraty
Horolezectvo|5.8,8,10.5|h:5:8|alpinizmus, mountaineering
Schody – chôdza hore|4.5,6.8,9.3|h:2.5:0|schodisko, poschodia
Schody – beh hore|15|h:4:0|vybehy schodov, tower running
Orientačný beh|9|r|orienteering
Geocaching|~3.8|w:1.2|hladanie pokladov
Zber húb a lesných plodov|~3|w:1.2|hubarcenie, huby, cucoriedky
Pozorovanie vtákov|2.5||bird watching
Chôdza dozadu|6||retro walking
Chôdza o barlách|4.5||barle
`],
["Beh","🏃",`
Beh|7.5,9.3,11.8|r|behanie, jogging, running, beh vonku
Bežiaci pás|3.8,9.3,11.8|p|treadmill, beh na pase, chodza na pase, incline, 12-3-30
Trailový beh|9,10.5,13|r|trail, beh v terene, beh po horach
Indiánsky beh (beh a chôdza)|6|r|jog walk, zaciatocnik
Beh na mieste|4.8||
Beh s kočíkom|8,10,11.5|r|
Maratón / polmaratón|13.3|r|marathon, preteky
Intervalový beh (dráha)|10,12.5,18|r|atletika, sprinty, beh na drahe
Šprinty do kopca|~12|r|hill sprints
Člnkový beh|11||beep test, shuttle run
Spartan / prekážkový beh|~8,9.3,11|r|spartan race, ocr, predator
Canicross (beh so psom)|~10|r|
Plogging|~6|r|zbieranie odpadkov
Vodný beh|6.5,8.5,9.8||aqua jogging, beh vo vode
`],
["Bicykel a kolieska","🚴",`
Bicykel (cesta)|5.8,8,10|b:1:9|cyklistika, cestny bicykel, bicyklovanie, kolo
Bicykel do práce / do školy|6.8|b:1.1:14|mestsky bicykel
Horský bicykel (MTB)|5.8,8.5,14|b:1.3:13|mtb, enduro, bikepark
Gravel bicykel|5.8,8,10|b:1.15:10|gravel
BMX|8.5||freestyle
Elektrobicykel|4,6,6.8|b:.6:24|ebike, e-bike
Downhill / bikepark (s lanovkou)|~6||zjazd na bicykli
Bikepacking|~7,8.5,10|b:1.2:25|cyklotura
Handbike|~4.3,6,8||rucny bicykel
Jednokolka|5||unicycle
Kolobežka|~5,6.8,8.5|b:1.3:8|trojkolka, scooter
Elektrická kolobežka|~2||e-scooter
Pumptrack|~8.5||
Inline korčule|7.5,9.8,12.3|t:inline|korculovanie, rollerblading, in-line
Kolieskové korčule|7||roller skating, trekove korcule
Skateboard|5,6||skate
Longboard|6.8,8.3,10.5|t:longboard|
Kolieskové lyže|5.5,8.3,12.5|t:kollyze|rollerski
`],
["Fitko – kardio stroje","🏋️",`
Rotoped|4,6.8,8|W|stacionarny bicykel, ergometer
Spinning|6.8,8.8,9|W|indoor cycling, cycling hodina
Eliptický trenažér|5,7,9|W|orbitrek, elliptical, crosstrainer
Veslovací trenažér|5,7.5,11|c|veslo, concept2, rowing
Stairmaster (schody)|~6.5,9.3,11|s|stepper, stepmill, schody vo fitku
Stepper|~5,6.8,8||
Air bike|~6,8.8,12|W|assault bike, echo bike
SkiErg|~6.8,10.5,14|c|lyziarsky trenazer
Ručný ergometer|2.8,3.5,4.3|W:18.4|arm ergometer
Zakrivený bežecký pás|5.3,11,14||curved treadmill
Lyžiarsky trenažér (nordic)|6.8||ski machine
Vibračná plošina|~2.3||power plate
`],
["Posilňovanie a fitness","💪",`
Posilňovanie|3.5,5,6||fitko, silovy trening, cinky, weights, gym, posilnovna
Kulturistický tréning|3.5,5,6||bodybuilding
Silový trojboj|5,6||powerlifting
Vzpieranie|6||olympic weightlifting, trh, nadhod
Kalistenika|3.8,6.5,7.5||street workout, hrazda, vlastna vaha
Cvičenie s vlastnou váhou doma|3,3.8,6.5||domace cvicenie, kliky, drepy
Kruhový tréning|3.5,5,7.5||circuit
CrossFit|~5.8,7.5,11||wod, functional fitness
Hyrox|~8,10,12||
HIIT / intervaly|7,8.5,11||tabata, intervalovy trening
Kettlebell|~5.8,7.5,9.8||kettlebell swing, girya
Battle ropes|~6,7.5,10.3||lana
Tlačenie saní|~6,8,10||sled push
Funkčný tréning / TRX|~3.8,5.8,7.5||trx, bosu
Bootcamp|5,7.8||vojensky trening
Plyometria / skoky|~6,7.5,11||skoky na debnu
Švihadlo|8.3,11.8,12.3|j|skakanie cez svihadlo, jump rope
Brušáky a core|2.8,3.8||abs, plank
Elektrostimulácia (EMS)|~3.5,5||ems
Hula hoop|5.8||obruc
Trampolína|6.3,10.3||jumping, skakanie, trampolinovy park
Trampolínka – jumping fitness|~5,6.3,8||jumping
Les Mills BodyPump|~3.5,5,6||body pump
Skupinová fitness hodina|5,7.8||skupinove cvicenie
Cvičenie s fitloptou|2.8||fitball
VR fitness|~4,7.9||beat saber, virtualna realita
`],
["Joga, strečing, pokojné","🧘",`
Joga|2.3,3,4||hatha, yoga
Power joga|4|| vinyasa
Vinyasa joga|2.7,4||flow
Bikram / hot joga|3||
Pozdrav slnku|3.5||surya namaskar
Pilates|1.8,2.8||reformer
Strečing / mobilita|2.3||natahovanie, rozcvicka, stretching
Tai chi / čchi-kung|3.3,6||qigong
Dychové cvičenia / meditácia|~1.3||dych
Rehabilitačné cvičenie|~2.3,2.8||fyzio, rehabilitacia
Barre|~3,4.5||balet fitness
`],
["Tanec a aerobik","💃",`
Tanec|3,5.5,9.8||tancovanie, diskoteka, party
Zumba|5.5,6.5,8||
Aerobik|4.8,7.3,8||
Step aerobik|5.5,7.3,9||
Balet|5,6.3,6.8||
Moderný / súčasný tanec|3.8,5,6.8||contemporary
Hip hop / street dance|~5,7,9.8||breakdance
Spoločenské tance|3,6,11.3||valcik, tango, stuzkova
Latino (salsa, bachata)|4.8,6,6.3||salsa, bachata, kizomba
Ľudový tanec|5,7.5,9.8||folklor, cardas
Pole dance|4.5||tanec pri tyci
Flamenco|8.5||
Step (tap dance)|4.8||stepovanie
Country tance / line dance|5.5||
Mažoretky / twirling|4||
Cheerleading|6||
`],
["Voda","🏊",`
Plávanie – kraul|5.8,8,10.5|t:kraul|swimming, volny sposob, bazen, plavanie
Plávanie – prsia|5.3,10.3||prsia
Plávanie – znak|4.8,9.5||
Plávanie – motýlik|13.8||delfin
Plávanie rekreačné|6||kupanie, bazen, jazero
Plávanie v otvorenej vode|6,10.5|t:kraul|jazero, more
Šliapanie vody|3.5,9.8||
Synchronizované plávanie|8||akvabely
Aqua aerobik|3.8,5.5,7.5||vodny aerobik
Aqua bike|3.8,6,8.5||vodny bicykel
Vodné pólo|10||
Vodný volejbal|3||
Skoky do vody|3||
Potápanie s prístrojom|5.3,6.8||scuba
Šnorchlovanie|5||
Freediving|~7||nadychove potapanie
Paddleboard (SUP)|2.8,5,6.5||sup
Kajak|2.8,5,13.5|t:lod|kajak
Kanoe|2.8,5.8,12.5|t:lod|splav, canoe
Veslovanie na vode|2.8,5.8,12|t:lod|osemveslica
Splav rieky / rafting|5||rafting, divoka voda
Dračia loď|~5.8,12||dragon boat
Vodný bicykel|4||slapacie lode, pedalo
Surfovanie|3,5||surf
Windsurfing|5,11,14||
Kitesurfing|~5,11||kite
Wakeboard / vodné lyže|6||wakeboarding
Vodný skúter|7||jet ski
Plachtenie|3.3,4.5,9.3||jachting, jachta
Aquapark / tobogány|~3.5||
`],
["Zima","⛷️",`
Lyžovanie (zjazdové)|4.3,6.3,8||lyzovacka, ski, alpske lyzovanie
Snowboard|4.3,7.5,8||
Bežky|6.8,8.5,11.3|t:bezky|bezecke lyzovanie, cross country
Bežky – korčuliarsky štýl|~8.5,11.3,13.3|t:bezky|skating
Skialp|~7,9.5,15.5|h:5.5:8|skialpinizmus, ski touring
Biatlon|~11.3,13.5|t:bezky|
Korčuľovanie na ľade|5.5,7,9|t:lad|klzisko, korcule
Rýchlokorčuľovanie|9,13.8||
Krasokorčuľovanie|7,14||
Ľadový hokej|8,10||hokej
Sánkovanie / bobovanie|7||sane, boby
Curling|4||
Stavanie snehuliaka / guľovačka|~4||snehuliak
Odhŕňanie snehu|5.3,6,7.5||lopata, sneh
Snežný skúter|3.8||
Psie záprahy|7.5||mushing
Otužovanie|~2||ladova voda
Skoky na lyžiach|7||
`],
["Loptové a tímové športy","⚽",`
Futbal|7,8,9.5||soccer, mini futbal
Futsal|7.8||salovy futbal
Chodecký futbal|3.5||
Basketbal|6,7.5,8||streetball
Streľba na kôš|5||
Volejbal|3,4,6||
Plážový volejbal|8||beach volejbal
Nohejbal|~4,5.8||futnet
Hádzaná|8,12||handball
Florbal|~7.5,10.5||
Hokejbal|~7.8,8||
Pozemný hokej|7.8||
Rugby|6.3,8.3||
Americký futbal|8||vlajkovy futbal
Bejzbal / softbal|5||baseball
Kriket|4.8||
Lakros|8||
Netball / korfbal|7||korfbal
Vybíjaná|~5.8||dodgeball
Frisbee|3,8||ultimate
Disc golf|3.8||frisbee golf
Kopanie si s loptou|~4||zonglovanie
Trénovanie mládeže|4,8||trener
Rozhodovanie zápasu|5.8,7||rozhodca
Bubble futbal|~7||
Teqball|~5||
`],
["Raketové športy","🎾",`
Tenis – dvojhra|6.8,8||tennis
Tenis – štvorhra|4.5,6||
Stolný tenis|4||ping pong, pingpong
Bedminton|5.5,7,9||badminton
Squash|7.3,12||
Padel|~5.5,6.8,8||paddle tennis
Pickleball|~4.5,6||
Racquetball|7,10||ricochet
`],
["Bojové športy","🥊",`
Box – vrece|5.8,8.5,10.8||boxovanie, boxing
Box – sparing|7.8,12.3||ring
Kickbox|5.3,7.3,10.3||kickboxing
Thajský box|~5.3,10.3||muay thai
MMA|~5.3,10.3||
Džudo|5.3,11.3||judo
Brazílske džiu-džitsu|5.3,10.3||bjj, jiu jitsu
Karate|5.3,10.3||
Taekwondo|5.3,10.3,14.3||
Zápasenie|6||wrestling
Aikido|5.3||
Krav maga / sebaobrana|~5.3,10.3||
Kung-fu|5.3,5.5,10.3||wushu
Kendo|6.5,9.6,11.3||
Šerm|6,9.8||fencing
Capoeira|~5.3,10.3||
Aerobox / tae bo|~7.3||fitbox, body combat
`],
["Lezenie, akrobacia, vzduch","🧗",`
Lezenie na stene|5.8,7.3,10.5||lezecka stena, skaly
Bouldering|5.8,8.8||boulder
Zlaňovanie|5||
Lanové centrum|4||lanovy park
Gymnastika|3.8||sportova gymnastika
Parkour|~5.8,8||freerun
Akrobacia / tricking|~3.8,6||salto
Slackline|~2.5||
Žonglovanie|4||
Paragliding|1.8||
Skok padákom / bungee|3.5||parasutizmus
Lietanie na vetroni / rogale|3.5||
`],
["Iné športy","🏹",`
Golf|3.5,4.5||
Minigolf|3.5||
Lukostreľba|4.3||
Streľba na terč|2.5||strelnica
Airsoft / paintball|~5.8,8||
Laser game|~5.8||laser aréna
Bowling / kolky|3.8||kolky
Biliard|2.5||snooker
Šípky|2.5||darts
Petang|3.3||boccia, bocce
Kroket|3.3||
Atletika – vrhy|4||gula, disk, kladivo
Atletika – skoky|6||dialka, vyska, zrd
Atletika – prekážky|10||hurdles
Triatlon|~9.8,13||
Jazda na koni|3.8,5.8,7.3||kon, jazdectvo
Parkúrové skákanie|9||parkur
Starostlivosť o koňa|4.5||
Motokros|4||enduro motorka, stvorkolka
Motokáry|~3.5||karting
Jazda na motorke|2.8||motocykel, skuter
Rybolov|2,3.5,6||rybacka, ryby
Poľovníctvo|2.5,5,6||polovacka
Agility so psom|~4,5||vycvik psa
Šach|1.5||
Esport / hranie hier|~1.3||pc hry, gaming
Detské ihriskové hry|5.8||skakanie gumy, nahanacka
Skákací hrad|~5.8||
`],
["Domácnosť","🧹",`
Upratovanie|2.5,3.3,4.3||upratovat, cleaning
Vysávanie|3||luxovanie
Umývanie podlahy|2.5,3.5||mop
Drhnutie podlahy / kúpeľne|2,3.5,6.5||
Umývanie okien|3.3||
Umývanie riadu|2||riady
Varenie|2,2.3,3.5||kuchyna, pecenie
Žehlenie|1.8||
Pranie a vešanie bielizne|2.3,4||pradlo
Prezliekanie postele|3||
Nákup potravín|3.3||nakupovanie, obchod
Nákupy v obchodoch|2.3||shopping
Nosenie nákupu hore schodmi|5.3||
Umývanie auta|2,3.5||
Sťahovanie nábytku|5.8,9||stahovanie, krabice
Hranie sa s deťmi|2.8,3.5,5.8||deti
Starostlivosť o bábätko|2.5||dieta, kojenec
Hranie sa so psom|2.8,4,5||
Starostlivosť o seniora|1.8,3||
Skladanie nábytku|~3.3||ikea
`],
["Záhrada a dielňa","🌱",`
Práca v záhrade|2.3,3.8,6||zahrada
Kosenie (s pojazdom)|4.5,5.5||kosacka
Kosenie ručnou kosou|~6||kosa
Kosenie na traktorčeku|2.5||
Rýľovanie / kopanie|3.5,5,7.3||kopat, rylovat
Pletie buriny|3.8,4.5,5||
Sadenie|2.6,4.3||
Hrabanie lístia|4||
Polievanie|2,4||
Strihanie kríkov|3.3,3.8||zivy plot
Oberanie ovocia|3.5,4.5||oberacky
Rúbanie dreva|4.5,6.5||stiepanie, drevo
Pílenie motorovou pílou|5.8,8.3||pilenie
Nosenie a ukladanie dreva|4.1,5.5||
Nosenie fúrikom|4.8,6||furik
Kydanie hnoja|~5.5||hnoj
Maľovanie stien|3.3,4.5||malovanie, tapetovanie
Murovanie / stavebné práce|~4,6||stavba, betonovanie, brigada
Pokládka dlažby / podlahy|3.8,4.5||
Práca na streche|6||
Stolárčenie|3,4,6||drevo
Oprava auta|3.3,4||automechanik
`],
["Práca, škola, voľný čas","💼",`
Sedavá práca / učenie|1.3||kancelaria, ucenie
Vyučovanie v škole|1.8||skola
Telesná výchova|~4,5.8,7||telocvik, telak
Práca v stoji|~2.5||predavac
Čašníčenie|~2.3,3||casnik, brigada
Práca v sklade|~3.8,5||skladnik
Nosenie bremien|4,4.5,6.5||
Nosenie bremien hore schodmi|5.5,8,12||
Šoférovanie|2||auto
Hra na bicie|3.8,8.3||bubny
Hra na hudobný nástroj|2,3||gitara, klavir, husle
Pochodová kapela|4,5.5||
Kempovanie|2.5||stanovanie
Prehliadka mesta / múzea|3.5|w:1|pamiatky
Fanúšik na zápase|1.5,3.3||
Sauna|~1.5||
`]];
/* MET podľa priemernej rýchlosti [km/h, MET] – medzi hodnotami sa dopočíta rovnou čiarou */
const AKT_V={rychlochodza:[[7.2,6.5],[11.1,10.3],[13.3,13.8],[14.4,15.5]],inline:[[10,5.5],[14.4,7.5],[17.7,9.8],[21.3,12.3],[24,15.5]],
 longboard:[[10,5],[13.3,6.8],[16.2,8.3],[18.4,10.5]],kollyze:[[11.5,5.5],[15,6.8],[18.5,8.3],[22,10.5],[26,15]],bezky:[[4,6.8],[7.2,8.5],[10.4,11.3],[16,14],[22,16]],
 kraul:[[1.5,4.8],[2.06,5.8],[2.74,8],[4.1,10.5],[4.9,14.5]],lod:[[4.7,2.8],[8,5.8],[10,12.5]],lad:[[10,5.5],[14.5,7],[18,9],[26,13.8]],
 svihadlo:[[90,8.3],[110,11.8],[130,12.3]],bike:[[8.9,3.5],[15.1,5.8],[17.6,6.8],[20.9,8],[24,10],[28.2,12],[34,16.8]]};
const metV=(t,v)=>{const T=AKT_V[t];if(v<=T[0][0])return Math.max(2,T[0][1]*v/T[0][0]);
 for(let i=1;i<T.length;i++)if(v<=T[i][0]){const[a,b]=T[i-1],[c,d]=T[i];return b+(d-b)*(v-a)/(c-a)}return T.at(-1)[1]};

const AKT=AKT_ZDROJ.flatMap(([c,e,t])=>t.trim().split("\n").map(r=>{const[n,m,v,s]=r.split("|"),od=m[0]=="~",M=m.replace("~","").split(",").map(Number),[typ,a,b]=(v||"").split(":");
 return{n,c,e,M,od,typ:typ||"",a,b:+b||0,s:s||""}}));
const aktF=n=>AKT.find(a=>a.n==n);
const INTN=k=>k==1?[]:k==2?["Ľahko","Naplno"]:["Ľahko","Stredne","Naplno"]; // názvy intenzity podľa počtu hodnôt

/* ---------- výpočet ----------
   kcalO2 (kardio.js): pokojovú časť ráta z vlastného metabolizmu (váha, výška, vek, pohlavie), zvyšok podľa váhy. */
// chôdza: W/kg pri rýchlosti S (m/s), sklone G (podiel, 0,1 = 10 %), záťaži L (podiel váhy) a teréne η – bez pokojovej časti
const lcda=(S,G,L,te)=>{const gr=34*S*G*(1-Math.pow(1.05,1-Math.pow(1.1,100*G+32)));return Math.max(.3,(.19+te*(1.78*Math.pow(S,.58)+.27*S**4)+gr)*(1+1.96*Math.pow(L,1.36)))};
// beh: ml O₂/kg/min nad pokojom (ACSM); z kopca telo ušetrí menej, než do kopca stratí
const acsm=(S,G)=>{const v=S*60;return Math.max(.1*v,.2*v+.9*v*G*(G<0?.65:1))};
const WKG=1/4184*60;                                                // W/kg → kcal na kg za minútu
/* x = {min, km, kmh, skl: sklon %, m: nastúpané metre, kg: batoh, W: výkon, int: poradie MET, hore: 1 = len výstup}
   → {k: kcal, net: kcal navyše oproti pokoju, v: km/h, how: podľa čoho sa rátalo} */
function kcalAkt(a,x){const{w}=ja(),min=+x.min||0,pokoj=bmr()/1440*min,m=Math.max(0,+x.m||0),L=Math.max(0,+x.kg||0)/w;
 let v=a.typ=="p"?+x.kmh||0:+x.km>0&&min?x.km/min*60:0;const S=v/3.6,M=a.M[Math.min(x.int??Math.floor(a.M.length/2),a.M.length-1)];
 const D=v*min/60*1000,G=D&&m?Math.min(.45,(x.hore?m:2*m)/D):0;      // priemerný sklon: pri okruhu je polovica trasy hore a polovica dole
 const obe=f=>G?x.hore?f(G):(f(G)+f(-G))/2:f(0);                     // priemer cesty hore a dole
 const stup=kg=>34*(w+kg)*m/4184;                                    // energia na nastúpané metre (34 J na kg a meter, LCDA)
 const metK=q=>Math.max(0,kcalO2(q*3.5,min)-pokoj);                  // MET → kcal nad pokojom
 let net,how="met";
 if(a.typ=="p"&&v){const g=Math.max(-.15,Math.min(.4,(+x.skl||0)/100)),beh=x.beh??v>7;how=beh?"beh":"chodza";
  net=beh?acsm(S,g)*.005*w*min:lcda(S,g,L,1)*WKG*w*min}
 else if(a.typ=="w"&&v){how="chodza";net=v>8.5?obe(g=>acsm(S,g))*.005*w*(1+L)*min:obe(g=>lcda(S,g,L,+a.a))*WKG*w*min}
 else if(a.typ=="r"&&v){how="beh";net=obe(g=>acsm(S,g))*.005*w*(1+L)*min}
 else if(a.typ=="b"&&(v||m)){how="bicykel";const q=v?Math.max(2.5,metV("bike",v)*+a.a):a.M[0]; // stúpanie: účinnosť svalov 24 %, na okruhu sa časť vráti zjazdom
  net=metK(q)+(w+a.b)*9.81*m/.24/4184*(x.hore?1:.75)*(+a.a<1?.5:1)}
 else if(a.typ=="W"&&+x.W>0){how="watt";net=((+a.a||10.8)*x.W/w+(a.a?0:3.5))*.005*w*min}
 // Concept2: kcal/h = 4 × 0,8604 × W + 1,714 × váha v librách; watty z tempa = 2,8 / (s na meter)³
 else if(a.typ=="c"&&(+x.W>0||v)){how="concept";net=Math.max(0,(3.4416*(+x.W>0?+x.W:2.8*S**3)+1.714*2.2046*w)/60*min-pokoj)}
 else if(a.typ=="s"&&+x.po>0){how="stupanie";net=metK(2.5)+34*w*x.po*3.05/4184} // poschodie stroja = 3,05 m
 else if(a.typ=="j"&&+x.sk>0){how="skoky";net=metK(metV("svihadlo",x.sk))}
 else if(a.typ=="t"&&v){how="rychlost";net=metK(metV(a.a,v))+(a.a=="bezky"||a.a=="kollyze"?stup(3)*(x.hore?1:.75):0)}
 else if(a.typ=="h"&&m){how="stupanie";net=metK(+a.a)+stup(a.b)}
 // prevýšenie bez vzdialenosti: MET turistiky už kopce obsahuje, preto rátame chôdzu po rovine 3,5 km/h (beh: ľahký) + stúpanie
 else if(m&&a.typ=="w"){how="stupanie";net=lcda(3.5/3.6,0,L,+a.a)*WKG*w*min+stup(+x.kg||0)}
 else if(m&&a.typ=="r"){how="stupanie";net=metK(a.M[0])+stup(0)}
 else net=metK(M)*(1+L*(a.typ=="w"?1:0))
 return{k:min?Math.round(net+pokoj):0,net:Math.round(net),v,how}}
const AKT_HOW={met:"Podľa MET aktivity (Compendium of Physical Activities 2024) a tvojej váhy, výšky, veku a pohlavia.",chodza:"Podľa rovnice LCDA pre chôdzu – rýchlosť, sklon, batoh a terén – a tvojich údajov.",beh:"Podľa rovnice ACSM pre beh – rýchlosť a sklon – a tvojich údajov.",
 bicykel:"Podľa priemernej rýchlosti, nastúpaných metrov a tvojich údajov.",watt:"Podľa výkonu vo wattoch (rovnica ACSM) a tvojej váhy.",rychlost:"Podľa priemernej rýchlosti (Compendium 2024) a tvojich údajov.",concept:"Podľa výkonu alebo tempa (vzorec Concept2) a tvojej váhy.",skoky:"Podľa počtu skokov za minútu (Compendium 2024) a tvojich údajov.",stupanie:"Podľa nastúpaných metrov a tvojich údajov."};
// ktoré políčka má aktivita: [kľúč, názov, jednotka, krok, príklad]
const AKT_P={km:["Vzdialenosť","km",.5,"napr. 5"],kmh:["Rýchlosť","km/h",.5,"napr. 5,5"],skl:["Sklon (incline)","%",1,"0"],m:["Prevýšenie (nastúpané metre)","m",50,"napr. 600"],kg:["Batoh / záťaž","kg",1,"0"],W:["Priemerný výkon","W",10,"napr. 150"],po:["Vystúpané poschodia","posch.",5,"napr. 60"],sk:["Skoky za minútu","/min",10,"napr. 110"]};
const aktPol=a=>({p:["kmh","skl"],w:["km","m","kg"],r:["km","m"],b:["km","m"],W:["W"],c:["km","W"],s:["po"],j:["sk"],t:/bezky|kollyze/.test(a.a)?["km","m"]:["km"],h:["m"]})[a.typ]||[];
const cis=v=>parseFloat(String(v??"").replace(",","."))||0;
const akX=x=>({min:cis(x.min),km:cis(x.km),kmh:cis(x.kmh),skl:cis(x.skl),m:cis(x.m),kg:cis(x.kg),W:cis(x.W),po:cis(x.po),sk:cis(x.sk),int:x.int,hore:x.hore}); // text z políčok → čísla
