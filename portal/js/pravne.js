/* ============================================================
   PRÁVNE DOKUMENTY A COOKIES (web aj portál)
   - Obchodné podmienky, Podmienky vrátenia peňazí, Zásady ochrany osobných údajov,
     Zásady cookies a Zmluva o spracúvaní osobných údajov (čl. 28 GDPR)
   - cookie lišta: nevyhnutné cookies bez súhlasu, mapa (OpenStreetMap) a prehrávač Spotify
     až po súhlase; odmietnuť je rovnako ľahké ako prijať; voľba sa dá kedykoľvek zmeniť
   Údaje prevádzkovateľa sú na jednom mieste (PREV) – pred ostrým spustením ich treba doplniť
   a dokumenty nechať skontrolovať právnikom (projekt SOČ).
   VERZIA_DOK musí sedieť so server/portal-firma.js (ukladá sa, s ktorou verziou zákazník súhlasil).
   ============================================================ */
const VERZIA_DOK = "2026-12-07", UCINNE = "7. 12. 2026";
const PREV = { nazov: "NEXUS", forma: "[doplňte obchodné meno a právnu formu, napr. NEXUS s. r. o.]", sidlo: "[doplňte sídlo]", ico: "[doplňte IČO]", dic: "[doplňte DIČ / IČ DPH]",
  register: "[doplňte zápis v Obchodnom registri]", email: "podpora@nexus.example", hosting: "[doplňte poskytovateľa hostingu a krajinu]" };
const UOOU = "Úrad na ochranu osobných údajov Slovenskej republiky, Hraničná 12, 820 07 Bratislava 27, www.dataprotection.gov.sk";
const DOK = {
  "obchodne-podmienky": { n: "Obchodné podmienky", s: [
    ["1. Kto sme a čo poskytujeme", [`Službu NEXUS poskytuje ${PREV.forma}, so sídlom ${PREV.sidlo}, IČO ${PREV.ico}, ${PREV.register} (ďalej „NEXUS“). Kontakt: ${PREV.email}.`,
      "NEXUS je webový portál na správu fitnescentra (členovia, permanentky, recepcia, financie, zamestnanci a ďalšie) prepojený s mobilnou appkou NEXUS pre členov fitka.",
      "Službu uzatvárajú podnikatelia (prevádzkovatelia fitnescentier) pri svojej podnikateľskej činnosti. Vzťah sa riadi zákonom č. 513/1991 Zb. (Obchodný zákonník). Služba nie je určená spotrebiteľom."]],
    ["2. Registrácia a účet", ["Pri registrácii uvádzate pravdivé údaje. Za heslo a prístupy, ktoré vytvoríte kolegom, zodpovedáte vy; podozrenie na zneužitie nám hneď oznámte.",
      "Fitko si môžete vybrať zo zoznamu skutočných fitiek na mape. Ak už vybrané fitko má účet, nový účet preň nevytvoríme – kontaktujte nás."]],
    ["3. Cena predplatného – bez skrytých poplatkov", ["Cena závisí len od návštevnosti a počtu fitiek. Návštevnosť je priemerný počet vstupov do fitka za deň (cena za 1 fitko = 19 € + 5 × návštevnosť^0,6 mesačne, návštevnosť pod 20 sa počíta ako 20). Pri registrácii platí návštevnosť, ktorú zadáte. Ak fitko eviduje vstupy v NEXUS (turniket, recepcia, appka) aspoň 28 dní, pri každej ďalšej platbe sa použije skutočný priemer za posledných 28 dní – cenu vždy vidíte v Predplatnom a 7 dní pred platbou vás upozorníme. Pri 2–3 fitkách je zľava 10 %, pri 4–9 fitkách 15 %, pri 10 a viac 20 %. Ročná platba stojí ako 10 mesiacov.",
      "Ceny sú uvedené bez DPH. DPH (23 %) sa pripočíta a zobrazí ešte pred platbou, v súhrne aj na faktúre.",
      "Neplatíte nič ďalšie: žiadny poplatok za zriadenie, za počet členov, za import dát ani za zrušenie. Iné poplatky môžeme zaviesť len zmenou podmienok podľa bodu 13."]],
    ["4. Platba a automatické obnovenie", ["Predplatné sa platí vopred kartou, cez Apple Pay alebo Google Pay prostredníctvom platobnej brány. Údaje o karte spracúva platobná brána – NEXUS si ukladá len značku karty, posledné 4 číslice a platnosť.",
      "Predplatné sa na konci obdobia automaticky obnoví rovnakou platobnou metódou. 7 dní pred obnovením vás na to upozorníme v portáli. Automatickú platbu vypnete kedykoľvek v časti Predplatné.",
      "Ak platba neprejde, máte 14 dní na úhradu. Potom môžeme prístup do portálu obmedziť na čítanie a export dát – údaje nezmažeme."]],
    ["5. Pobočky a zmena návštevnosti", ["Pridaním fitka (pobočky) alebo zmenou návštevnosti sa cena prepočíta – pri pobočke hneď, pri zmene návštevnosti od ďalšej platby. Pomerný doplatok za zvyšok obdobia vám zobrazíme pred potvrdením."]],
    ["6. Zrušenie a vrátenie peňazí", ["Predplatné zrušíte kedykoľvek jedným klikom v portáli. Ktoré peniaze vám vrátime, určujú Podmienky vrátenia peňazí – výpočet uvidíte ešte pred zrušením."]],
    ["7. Dostupnosť služby", ["Snažíme sa o dostupnosť 99 % mesačne. Plánovanú údržbu ohlásime vopred. Pri výpadku dlhšom ako 24 hodín vám pomernú časť ceny vrátime podľa Podmienok vrátenia peňazí."]],
    ["8. Vaše povinnosti", ["Ako prevádzkovateľ fitka zodpovedáte za to, že údaje členov a zamestnancov spracúvate zákonne (máte právny základ, informujete ich, nevkladáte do poznámok údaje o zdraví bez súhlasu).",
      "Ak vo fitku prehrávate hudbu, potrebujete licencie na verejné prehrávanie (SOZA a SLOVGRAM) a hudobnú službu, ktorej podmienky dovoľujú prehrávanie v prevádzke. Spotify je podľa svojich podmienok určený na osobné použitie.",
      "Službu nepoužívate na nezákonné účely, nezasahujete do jej bezpečnosti a nesprístupňujete prístupy tretím osobám."]],
    ["9. Osobné údaje", ["Údaje vašich členov a zamestnancov spracúvame ako sprostredkovateľ podľa Zmluvy o spracúvaní osobných údajov, ktorá je súčasťou týchto podmienok. Vaše údaje ako zákazníka spracúvame podľa Zásad ochrany osobných údajov."]],
    ["10. Vaše dáta patria vám", ["Dáta, ktoré do portálu vložíte, patria vám. Kedykoľvek ich exportujete (Excel, JSON). Softvér NEXUS, jeho dizajn a texty patria NEXUS – licencia na používanie trvá počas predplatného."]],
    ["11. Zodpovednosť", ["NEXUS zodpovedá za škodu podľa Obchodného zákonníka. V rozsahu, ktorý zákon dovoľuje, nezodpovedáme za ušlý zisk ani za škodu spôsobenú nesprávnymi údajmi, ktoré zadal zákazník. AI asistent a cenový poradca dávajú odporúčania – rozhodnutie a jeho následky sú na vás."]],
    ["12. Skončenie zmluvy", ["Zmluva skončí zrušením predplatného na konci zaplateného obdobia, zmazaním účtu alebo pri závažnom porušení podmienok (po predchádzajúcom upozornení).",
      "Po skončení máte 30 dní na export dát, potom ich zmažeme. Faktúry uchovávame 10 rokov, lebo to vyžaduje zákon o účtovníctve."]],
    ["13. Zmeny podmienok a cien", ["Zmenu podmienok alebo ceny oznámime v portáli aspoň 30 dní vopred. Ak nesúhlasíte, môžete predplatné zrušiť bez poplatku a nevyčerpané celé mesiace vám vrátime."]],
    ["14. Spory a záverečné ustanovenia", ["Platí právo Slovenskej republiky. Spory sa pokúsime vyriešiť dohodou, inak ich rozhodnú súdy SR.", `Tieto podmienky platia od ${UCINNE}. Verzia, s ktorou ste súhlasili, je uložená vo vašom účte.`]]
  ] },
  "vratenie-penazi": { n: "Podmienky vrátenia peňazí a reklamácie", s: [
    ["1. Záruka vrátenia peňazí do 14 dní", ["Ak predplatné zrušíte do 14 dní od prvej platby, vrátime vám všetky doterajšie platby (vrátane doplatkov za pobočky). Záruka platí raz pre jedného zákazníka."]],
    ["2. Ročné predplatné", ["Pri zrušení ročného predplatného po 14 dňoch vám vrátime nevyčerpané celé mesiace: 1/12 ročnej platby za každý celý mesiac, ktorý zostáva do konca obdobia. Predplatné platí do konca posledného zaplateného (rozbehnutého) mesiaca, potom skončí.",
      "Príklad: ročná platba 1 420 € s DPH, zrušené keď zostáva 5 celých mesiacov → vrátime 591,67 €."]],
    ["3. Mesačné predplatné", ["Za začatý mesiac sa peniaze nevracajú. Predplatné platí do konca zaplateného mesiaca a ďalšia platba sa už nestrhne."]],
    ["4. Chybné platby a výpadky", ["Dvojitú alebo chybnú platbu vrátime celú do 14 dní od nahlásenia.",
      "Ak služba nebola dostupná dlhšie ako 24 hodín pre chybu na našej strane, vrátime pomernú časť ceny za čas výpadku."]],
    ["5. Ako požiadať", ["V portáli: Predplatné → Zrušiť predplatné. Sumu na vrátenie vám ukážeme vopred, ešte pred potvrdením. Alebo napíšte na " + PREV.email + ".",
      "Peniaze vrátime na pôvodnú kartu alebo účet do 14 dní a vystavíme dobropis. Za zrušenie ani za vrátenie peňazí nič neplatíte."]],
    ["6. Reklamácie", ["Ak služba nefunguje tak, ako má, napíšte nám na " + PREV.email + " s popisom problému. Prijatie potvrdíme do 2 pracovných dní a reklamáciu vybavíme do 30 dní. O výsledku vás budeme informovať e-mailom."]]
  ] },
  "ochrana-udajov": { n: "Zásady ochrany osobných údajov", s: [
    ["1. Prevádzkovateľ", [`Prevádzkovateľom osobných údajov zákazníkov portálu je ${PREV.forma}, ${PREV.sidlo}, IČO ${PREV.ico}. Kontakt pre ochranu osobných údajov: ${PREV.email}.`,
      "Údaje členov a zamestnancov vašich fitiek spracúvame ako sprostredkovateľ – prevádzkovateľom je vaše fitko (Zmluva o spracúvaní osobných údajov).",
      "Appka NEXUS pre členov má vlastné informácie o spracúvaní údajov priamo v appke (Nastavenia → Ochrana osobných údajov)."]],
    ["2. Aké údaje spracúvame, prečo a ako dlho", ["Účet majiteľa a kolegov – meno, e-mail, heslo (len ako bezpečný hash), rola. Účel: poskytovanie služby (čl. 6 ods. 1 písm. b GDPR). Doba: počas zmluvy + 30 dní.",
      "Fakturačné údaje a faktúry – firma, IČO, DIČ, adresa, platby. Účel: zákonná povinnosť (čl. 6 ods. 1 písm. c GDPR, zákon č. 431/2002 Z. z. o účtovníctve, zákon č. 222/2004 Z. z. o DPH). Doba: 10 rokov.",
      "Platobná karta – len značka, posledné 4 číslice a platnosť (celé číslo karty ani CVC nikdy neukladáme). Účel: automatická platba predplatného. Doba: kým kartu neodstránite.",
      "Súhlas s dokumentmi – ktorú verziu podmienok ste prijali a kedy. Účel: dôkaz o uzatvorení zmluvy (oprávnený záujem, čl. 6 ods. 1 písm. f GDPR). Doba: počas zmluvy + 4 roky.",
      "Bezpečnosť – záznam zmien v portáli (kto, kedy, čo) a IP adresa pri neúspešnom prihlásení. Účel: ochrana pred zneužitím (oprávnený záujem). Doba: záznam zmien posledných 500 udalostí, IP adresa len 15 minút v pamäti servera.",
      "Nezbierame viac, než treba: neukladáme meno na karte, presný dátum narodenia členov (len rok, nepovinne) ani polohu vášho zariadenia. Nepoužívame analytické ani reklamné cookies."]],
    ["3. AI asistent", ["Ak je zapnutý AI asistent, posielame poskytovateľovi AI (Google – Gemini alebo Anthropic – Claude) vašu otázku a súhrnné čísla fitka (počty členov, tržby, ceny permanentiek). Mená, e-maily ani telefóny členov AI nedostane. Do otázok preto nepíšte osobné údaje členov."]],
    ["4. Komu údaje poskytujeme", [`Hosting: ${PREV.hosting}.`, "Platobná brána (v ostrej prevádzke napr. Stripe) – spracúva údaje o karte pri platbe.",
      "Poskytovateľ AI (Google LLC alebo Anthropic PBC, USA) – len pri použití AI asistenta; prenos mimo EÚ na základe rozhodnutia o primeranosti (EU-US Data Privacy Framework) alebo štandardných zmluvných doložiek.",
      "OpenStreetMap Foundation (Spojené kráľovstvo, rozhodnutie o primeranosti) – mapové podklady pri výbere fitka, len po vašom súhlase. Spotify AB (Švédsko) – prehrávač hudby, len po vašom súhlase.",
      "Údaje nepredávame a nepoužívame na reklamu."]],
    ["5. Vaše práva", ["Máte právo na prístup k údajom, ich opravu, výmaz, obmedzenie spracúvania, prenosnosť a právo namietať. Súhlas (cookies, mapa, Spotify) môžete kedykoľvek odvolať v Nastaveniach cookies.",
      "V portáli si sami stiahnete všetky údaje (Nastavenia → Ochrana údajov → Export) a zmažete účet. Ostatné žiadosti vybavíme do 30 dní na " + PREV.email + ".",
      "Ak si myslíte, že s údajmi zaobchádzame nezákonne, môžete podať návrh na " + UOOU + "."]],
    ["6. Ako údaje chránime", ["Heslá ukladáme len ako hash (scrypt so soľou), prihlásenie drží bezpečná cookie, ktorú JavaScript nevidí. Počet pokusov o prihlásenie je obmedzený. Kolegovia vidia len to, čo ich rola dovoľuje (recepcia napr. nevidí financie ani výplaty). V ostrej prevádzke beží portál len cez šifrované spojenie HTTPS."]],
    ["7. Zmeny", [`Tieto zásady platia od ${UCINNE}. O podstatných zmenách vás upozorníme v portáli.`]]
  ] },
  "cookies": { n: "Zásady používania cookies", s: [
    ["1. Čo sú cookies", ["Cookies sú malé súbory, ktoré si prehliadač ukladá pre webovú stránku. Podobne funguje aj lokálne úložisko prehliadača (localStorage)."]],
    ["2. Čo používame", ["__TABULKA__"]],
    ["3. Bez reklamy a sledovania", ["Nepoužívame analytické, reklamné ani sledovacie cookies a nezdieľame vaše správanie na webe s nikým."]],
    ["4. Právny základ", ["Nevyhnutné cookies a úložisko (prihlásenie, vaša voľba cookies a témy) používame bez súhlasu, lebo bez nich služba, o ktorú žiadate, nefunguje (§ 109 ods. 8 zákona č. 452/2021 Z. z. o elektronických komunikáciách). Mapu a prehrávač Spotify načítame len s vaším súhlasom (čl. 6 ods. 1 písm. a GDPR)."]],
    ["5. Ako zmeniť voľbu", ["Voľbu zmeníte kedykoľvek odkazom „Nastavenia cookies“ dole na stránke alebo v portáli v Nastaveniach. Cookies môžete zmazať aj v nastaveniach prehliadača."]]
  ] },
  "spracuvanie": { n: "Zmluva o spracúvaní osobných údajov", s: [
    ["1. Zmluvné strany a predmet", ["Prevádzkovateľ: zákazník – prevádzkovateľ fitnescentra, ktorý sa zaregistroval do portálu NEXUS. Sprostredkovateľ: " + PREV.forma + ", IČO " + PREV.ico + ".",
      "Zmluva je uzatvorená podľa čl. 28 nariadenia (EÚ) 2016/679 (GDPR) a zákona č. 18/2018 Z. z. a je súčasťou Obchodných podmienok. Uzatvára sa súhlasom pri registrácii."]],
    ["2. Povaha, účel a doba spracúvania", ["Sprostredkovateľ spracúva osobné údaje len na prevádzku portálu a appky NEXUS: evidencia členov a permanentiek, vstupy do fitka, platby, rozvrh, komunikácia s členmi (oznamy, kampane), mzdy zamestnancov a súvisiace prehľady.",
      "Spracúvanie trvá počas zmluvy. Po jej skončení má prevádzkovateľ 30 dní na export, potom sprostredkovateľ údaje zmaže, ak zákon nevyžaduje inak."]],
    ["3. Dotknuté osoby a údaje", ["Členovia fitka a záujemcovia: meno, e-mail, telefón, kód na vstup, permanentky, platby, záznamy vstupov, nepovinne rok narodenia a pohlavie (štatistika) a poznámky.",
      "Zamestnanci prevádzkovateľa: meno, kontakt, pozícia, úväzok, mzda a smeny. Osobitné kategórie údajov (napr. zdravie) prevádzkovateľ do portálu nevkladá."]],
    ["4. Povinnosti sprostredkovateľa", ["Spracúva údaje len na zdokumentovaný pokyn prevádzkovateľa (nastavenia a akcie v portáli sú pokynom).",
      "Zaväzuje k mlčanlivosti každého, kto má k údajom prístup.",
      "Prijíma bezpečnostné opatrenia podľa čl. 32 GDPR: hashované heslá, role a oprávnenia, obmedzenie pokusov o prihlásenie, záznam zmien, šifrované spojenie, oddelené dáta každého zákazníka.",
      "Pomáha prevádzkovateľovi plniť práva dotknutých osôb – v portáli je export údajov člena, oprava a vymazanie (anonymizácia) a nastaviteľná automatická anonymizácia bývalých členov.",
      "Porušenie ochrany osobných údajov oznámi prevádzkovateľovi bez zbytočného odkladu, najneskôr do 48 hodín od zistenia.",
      "Po skončení zmluvy údaje vráti (export) a zmaže. Poskytne informácie potrebné na preukázanie súladu a umožní audit po dohode."]],
    ["5. Ďalší sprostredkovatelia", [`Prevádzkovateľ súhlasí s týmito ďalšími sprostredkovateľmi: hosting (${PREV.hosting}); platobná brána v ostrej prevádzke. Poskytovatelia AI (Google, Anthropic) nedostávajú osobné údaje členov, len súhrnné čísla.`,
      "O zmene ďalších sprostredkovateľov sprostredkovateľ informuje aspoň 30 dní vopred; prevádzkovateľ môže namietať a zmluvu bez poplatku ukončiť."]],
    ["6. Povinnosti prevádzkovateľa", ["Prevádzkovateľ má na spracúvanie právny základ, informuje dotknuté osoby (napr. v prevádzkovom poriadku fitka) a vkladá len údaje, ktoré potrebuje."]]
  ] }
};
// tabuľka cookies (Zásady cookies, bod 2)
const COOK = [["nexus_s", "Prihlásenie do portálu (bezpečná cookie, JavaScript ju nevidí)", "Nevyhnutná", "7 dní", "NEXUS"],
  ["nexus.suhlas.v1 (úložisko)", "Vaša voľba cookies – aby sme sa nepýtali stále dookola", "Nevyhnutná", "12 mesiacov", "NEXUS"],
  ["nexus.portal.tema (úložisko)", "Svetlá alebo tmavá téma, ktorú ste si zvolili", "Nevyhnutná (na vašu žiadosť)", "kým ju nezmeníte", "NEXUS"],
  ["Mapa OpenStreetMap", "Mapa pri výbere fitka. Nenastavuje cookies, poskytovateľ však uvidí vašu IP adresu.", "Externý obsah – len so súhlasom", "–", "OpenStreetMap Foundation"],
  ["Prehrávač Spotify", "Prehrávanie playlistov v sekcii Hudba. Spotify môže nastaviť vlastné cookies.", "Externý obsah – len so súhlasom", "podľa Spotify", "Spotify AB"]];
function dokHTML(id) {
  const d = DOK[id]; if (!d) return `<p>Dokument sa nenašiel.</p>`;
  return `<article class="pravne"><p class="mu sm">Účinné od ${UCINNE} · verzia ${VERZIA_DOK}</p><h1>${d.n}</h1>
   <div class="card banner in">${IKO.pozor}<div><b>Vzorový dokument – projekt SOČ</b><p class="mu sm">Pred ostrým spustením doplňte údaje prevádzkovateľa (texty v hranatých zátvorkách) a nechajte dokument skontrolovať advokátom.</p></div></div>
   ${d.s.map(([h, L]) => `<section><h2>${esc(h)}</h2>${L.map(p => p === "__TABULKA__" ? `<div class="tw"><table><thead><tr><th>Názov</th><th>Na čo slúži</th><th>Typ</th><th>Doba</th><th>Poskytovateľ</th></tr></thead><tbody>${COOK.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>` : `<p>${esc(p)}</p>`).join("")}</section>`).join("")}
   <nav class="pdok">${Object.entries(DOK).filter(([k]) => k !== id).map(([k, x]) => `<a href="#/pravne/${k}">${x.n}</a>`).join("")}<a data-a="cookieNast">Nastavenia cookies</a></nav></article>`;
}
const pravneOdkazy = () => Object.entries(DOK).map(([k, x]) => `<a href="#/pravne/${k}">${x.n}</a>`).join("") + `<a data-a="cookieNast">Nastavenia cookies</a>`;
// v portáli (prihlásený): sekcia „pravne“ je dostupná každej role
VIEWS.pravne = { t: "Právne dokumenty", h(id) { return `<button class="bk" data-go="nastavenia">‹ Nastavenia</button>` + dokHTML(DOK[id] ? id : "obchodne-podmienky") } };

/* ============================================================
   COOKIE LIŠTA – voľba sa uloží v prehliadači (nexus.suhlas.v1) na 12 mesiacov
   ============================================================ */
const SUHLAS_KLUC = "nexus.suhlas.v1";
let SUHLAS = (() => { try { const s = JSON.parse(localStorage.getItem(SUHLAS_KLUC) || "null"); return s && s.t > Date.now() - 365 * 864e5 ? s : null } catch (e) { return null } })();
const suhlas = k => !!SUHLAS?.[k]; // "mapy" | "spotify"
function ulozSuhlas(o) {
  SUHLAS = { mapy: !!o.mapy, spotify: !!o.spotify, t: Date.now(), v: VERZIA_DOK };
  try { localStorage.setItem(SUHLAS_KLUC, JSON.stringify(SUHLAS)) } catch (e) {}
  $("#cookieL")?.remove(); document.dispatchEvent(new Event("nexus-suhlas")); // mapa a prehrávač sa načítajú hneď
}
function cookieLista() {
  if (SUHLAS || $("#cookieL")) return;
  document.body.insertAdjacentHTML("beforeend", `<div class="cookieL" id="cookieL" role="dialog" aria-label="Cookies" aria-live="polite"><div><b>🍪 Cookies a externý obsah</b>
    <p>Používame len nevyhnutné cookies (prihlásenie) a v prehliadači si pamätáme tému a túto voľbu. Mapu OpenStreetMap a prehrávač Spotify načítame až s vaším súhlasom – tieto služby uvidia vašu IP adresu a Spotify môže nastaviť vlastné cookies. Žiadne reklamné ani analytické cookies. <a href="#/pravne/cookies">Zásady cookies</a></p></div>
    <div class="cookieB"><button class="btn g" data-a="cookieNie">Len nevyhnutné</button><button class="btn g" data-a="cookieNast">Nastaviť</button><button class="btn g" data-a="cookieAno">Prijať všetko</button></div></div>`);
}
AKC.cookieAno = () => ulozSuhlas({ mapy: true, spotify: true });
AKC.cookieNie = () => ulozSuhlas({ mapy: false, spotify: false });
AKC.cookieNast = () => {
  const d = $("#dlg2"), r = (k, n, p, dis) => `<label class="ckr"><span><b>${n}</b><small class="mu">${p}</small></span><input type="checkbox" data-ck="${k}" ${dis ? "checked disabled" : suhlas(k) ? "checked" : ""}></label>`;
  d.innerHTML = `<div class="dlgf"><h3>Nastavenia cookies</h3><p class="mu sm">Voliteľné položky sú predvolene vypnuté. Súhlas môžete kedykoľvek odvolať tu.</p>
    ${r("nutne", "Nevyhnutné", "Prihlásenie, vaša voľba cookies a téma. Bez nich portál nefunguje.", true)}${r("mapy", "Mapa (OpenStreetMap)", "Mapa fitiek pri registrácii. OpenStreetMap Foundation uvidí vašu IP adresu.")}${r("spotify", "Prehrávač Spotify", "Prehrávanie playlistov v sekcii Hudba. Spotify môže nastaviť vlastné cookies.")}
    <div class="dft"><a href="#/pravne/cookies" class="sm" data-a="cookieZavri">Zásady cookies</a><span style="flex:1"></span><button class="btn g" data-a="cookieNie2">Odmietnuť voliteľné</button><button class="btn" data-a="cookieUloz">Uložiť voľbu</button></div></div>`;
  if (!d.open) d.showModal();
};
AKC.cookieUloz = () => { const v = {}; $$("#dlg2 [data-ck]").forEach(i => v[i.dataset.ck] = i.checked); $("#dlg2").close(); ulozSuhlas(v) };
AKC.cookieNie2 = () => { $("#dlg2").close(); ulozSuhlas({}) };
AKC.cookieZavri = () => $("#dlg2").close();
// súhlas priamo z miesta použitia (napr. „Zobraziť mapu“) – rovnaký záznam ako v lište
AKC.povolit = el => ulozSuhlas({ ...SUHLAS, [el.dataset.v]: true });
cookieLista();
