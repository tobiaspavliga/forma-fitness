/* ============================================================
   POMOC, PODMIENKY A OCHRANA OSOBNÝCH ÚDAJOV (Nastavenia → Pomoc a informácie)
   Skutočné obrazovky namiesto ukážkovej hlášky. Texty popisujú, čo appka naozaj robí:
   kde sú údaje uložené a komu sa čo posiela (GDPR – čl. 13 informovanie používateľa).
   Podpora = verejné „Issues“ na GitHube projektu (nie vymyslený e-mail).
   Načíta sa po settings.js – prepíše akciu ACT.info.
   ============================================================ */
const PODPORA="https://github.com/tobiaspavliga/forma-fitness/issues";
// jedna sekcia textu: nadpis + odseky
const isec=(n,...p)=>`<div class="lab">${n}</div><div class="card">${p.map(x=>`<p style="margin:0 0 8px;line-height:1.5">${x}</p>`).join("")}</div>`;
Object.assign(VIEWS,{
 podpora:()=>({t:"Pomoc a podpora",h:isec("Ako ti pomôžeme",
   "Našiel si chybu alebo máš nápad? Napíš nám na GitHube projektu – každé hlásenie si prečítame a odpovieme tam.",
   `<button class="btn big" style="width:100%" data-a="ext" data-i="${PODPORA}">Nahlásiť problém / nápad</button>`)+
  isec("Časté otázky",
   "<b>AI fotka jedla nefunguje.</b> Potrebuje internet a server NEXUS. Ak AI práve neodpovedá (bezplatné modely bývajú preťažené), skús to o chvíľu znova alebo jedlo vyhľadaj ručne.",
   "<b>Nevidím svoje dáta na inom telefóne.</b> Tréningy a strava sú zatiaľ uložené v tomto telefóne. Prihlásenie zatiaľ zdieľa meno, profilovku a Gym sociál.",
   "<b>Turniket ma nepustí.</b> Skontroluj, či máš platnú permanentku (Domov → Permanentka). Po kúpe stačí znova ukázať QR kód alebo ťuknúť na Naskenovať QR fitka.",
   "<b>Ako zmažem účet?</b> Nastavenia → Účet → Zmazať účet. Zmaže sa účet aj profilovka.")}),
 podmienky:()=>({t:"Podmienky používania",h:isec("NEXUS",
   "NEXUS je študentský projekt (SOČ) – aplikácia pre cvičencov a majiteľov fitiek. Používaním appky súhlasíš s týmito podmienkami.")+
  isec("Zdravie",
   "Tréningové plány, kalórie, makrá, odhady AI a odporúčania o kofeíne či suplementoch sú orientačné. Nenahrádzajú lekára, trénera ani výživového poradcu. Pri zdravotných problémoch sa najprv poraď s lekárom.",
   "Hodnoty potravín sú orientačné (vlastné tabuľky, Open Food Facts). Pri konkrétnom výrobku platí etiketa.")+
  isec("Účet a správanie",
   "Za svoj účet a heslo zodpovedáš ty. V Gym sociáli a v receptoch nezverejňuj nič urážlivé, nezákonné ani cudzie fotky bez súhlasu – takýto obsah môžeme zmazať.",
   "Recepty a produkty, ktoré pridáš, uvidia ostatní používatelia NEXUS.")+
  isec("Platby",
   "Permanentky predáva tvoje fitko. Appka si z karty pamätá len značku a posledné 4 číslice; celé číslo karty ani CVC sa nikam neukladajú.")+
  isec("Zdroje",
   "Potraviny a výrobky: Open Food Facts (licencia ODbL, fotky CC BY-SA). Obrázky jedál: Wikipédia / Wikimedia Commons (voľné licencie). Rozpoznanie jedla z fotky: Google Gemini.")}),
 zasady:()=>({t:"Ochrana osobných údajov",h:isec("Čo ukladáme a kde",
   "<b>V tvojom telefóne</b> (pamäť appky): tréningy, strava, voda, váha, suplementy, nastavenia. Zmažeš ich odinštalovaním appky alebo v Nastavenia → Vzhľad a jazyk → Vymazať dáta v telefóne.",
   "<b>Hodinky a náramok</b> (Health Connect, len ak ich pripojíš): NEXUS číta tréningy, tep, kalórie, vzdialenosť, kroky a spánok. Tep počas dňa, kroky a denný výdaj ostávajú v telefóne. Kalórie a tep z tréningu a dĺžka spánku sa uložia medzi tvoje ostatné údaje, teda aj do tvojho účtu. Nikomu ich neposielame a na reklamu nepoužívame. Odpojíš ich v Nastavenia → Hodinky a náramok.",
   "<b>Účet</b> (Supabase, servery v EÚ – Frankfurt): e-mail, meno, profilovka. Heslo je uložené len ako bezpečný odtlačok (hash).",
   "<b>Server NEXUS</b>: Gym sociál (profil, príspevky, správy; pri súkromnom účte vidia tvoj split, tréningy a príspevky len ľudia, s ktorými sa sleduješ navzájom, správy len ty a ten, komu píšeš), recepty a produkty, ktoré zdieľaš, a anonymné opravy AI fotky (len názov jedla a gramy) na zlepšenie presnosti.",
   "<b>Fitko</b>: pri kúpe permanentky a vstupe cez turniket dostane fitko tvoje meno, kód člena a čas – ako na recepcii.")+
  isec("Komu čo posielame",
   "Fotka jedla sa pošle na rozpoznanie do Google Gemini (alebo Anthropic Claude) a neukladá sa u nás. Hľadanie výrobkov ide do Open Food Facts bez tvojich údajov.",
   "Tvoje údaje nepredávame a nepoužívame na reklamu.")+
  isec("Tvoje práva",
   "Máš právo na prístup k údajom, opravu, výmaz a prenos (GDPR). Účet aj profilovku zmažeš sám v Nastavenia → Účet → Zmazať účet; s ostatným ti pomôžeme cez Pomoc a podpora.",
   "Sťažnosť môžeš podať aj Úradu na ochranu osobných údajov SR (dataprotection.gov.sk).")})});

Object.assign(ACT,{
 info:s=>{S[tab].push({v:{Podpora:"podpora",Podmienky:"podmienky",Zásady:"zasady"}[s]||"podpora",p:"",bt:curT});render("push")},
 // odkaz von: v natívnej appke otvorí systémový prehliadač, na webe novú kartu
 ext:u=>{if(/^https:\/\//.test(u))window.open(u,"_blank","noopener")}});
