# FORMA – pokyny pre Claude Code

Projekt na SOČ: fitness platforma. Cieľ: **mobilná appka pre Android a iOS** (Capacitor) + web dashboard majiteľa.
- **Mobilná appka cvičenca** (5 záložiek: Domov, Tréningy, Strava, Progres, Profil) – `src/mobile.js`
- **Web dashboard majiteľa fitka** (analytika, členovia, turniket, stroje, financie) – `src/dashboard.js`
- V natívnej appke (`html.native`) je skrytý prepínač na dashboard a appka ide na celú obrazovku.
- Celá obrazovka (`html.full`): natívna appka aj dotykový prehliadač ≤ 600 px (`pointer:coarse`); na počítači s myšou je aj v úzkom okne rám iPhonu. `fit()` v `native.js` meria `visualViewport` → `--app-h`, `--app-y`, trieda `kb` (otvorená klávesnica skryje spodnú lištu). Bočný okraj obsahu je `--gx` (namiesto pevných 16px). Dashboard na mobile: `?dash`.
- `?app` na počítači (okno > 600 px): rám presne ako iPhone 17 Pro (402×874 bodov) v strede, celý sa rovnomerne zmenší podľa okna (`--ph-s` z `fit()`), prepínač hore je skrytý.
- Hlavné obrazovky (záložky) nemajú hornú lištu – nadpis a tlačidlo `V.r` sú v `.h1r` priamo v obsahu (`.scr.nohd`), obsah ide až po vrch displeja. Podstránky majú lištu `.hd` so Späť: je vnútri `.scr`, `position:sticky`, priesvitná s rozmazaním; v natívnej appke obsahuje aj výšku status baru (`--sat`).

## Štruktúra
- `index.html` – kostra stránky, načíta štýly a skripty v poradí
- `src/styles.css` – dizajn (tokeny na `:root`, akcent `#0799a5`, tmavý OLED + svetlý režim cez `data-theme`; sekcia „Natívna appka“ pre `html.native`)
- `src/data.js` – mock „databáza“ `DB` (členovia, tréningy, jedlá, štatistiky)
- `src/helpers.js` – QR kód a stĺpcový graf v SVG
- Svalová mapa: obrázok postavy `src/img/telo.webp` (vygenerovaný v Gemini, zdroj `assets/telo-zdroj.webp`) + masky partií `src/img/sval-*.png` a `src/telo.js` (`TELO`). Vyrába ich `scripts/svaly.js` (`npm i --no-save sharp` a `node scripts/svaly.js`; body svalov v `BODY`). `body()`/`fbody()` v `mobile.js` položia na obrázok farebné vrstvy cez CSS `mask-image`; farba podľa % týždenného cieľa sérií (`pcol`: málo = svetlomodrá, cieľ = tmavá #0799a5; `GOAL`). Série sa berú zo skutočných tréningov `DB.wks[dátum][cvik]` (`logSets`), cvik dá hlavnej partii 1 sériu a pomocným svalom časť (`SYN`, `zasah`). Karta dňa farbí podľa `dayMap`.
- `src/cviky.js` – knižnica cvikov `LIB` (~380 cvikov s variáciami Barbell/Dumbbell/Cable/Machine…; `[názov, partia, sval, vybavenie]`), partie `LIBG`. `MU()` hľadá najprv v `DB.lib` (vlastné/staršie cviky), potom v `LIB`.
- `src/cviky-popis.js` – detail cviku (`VIEWS.cvik`, `cvHTML` – aj v `exercise`): animovaná postavička vlastným SVG (`POHYB` – vzory pohybu, polohy a→b, končatiny cez IK `ik()`, pomôcka podľa vybavenia `EQN`), zapojené svaly (`zasah`), technika (`TECH` rodiny + `CVP` poznámka pre každý z 216 základných cvikov, `CVA` slovenské názvy → knižnica), moje výkony (odhad 1RM Epley, rekord, tabuľka 1–12 opak., graf z `DB.sess`). Vo výbere cviku ťuk na názov = detail s tlačidlom Pridať (`cvOpen`, `cvAdd`), ＋ = rovno pridať; v tréningu ⓘ pri názve.
- `src/workout.js` – Split (`DB.ex`, editor s poradím cvikov, uloženie), Rutiny (`DB.rut` – cyklus dní od dátumu → `wOf(dátum)` v `mobile.js` určí tréning dňa), výber cviku z knižnice a obrazovka tréningu (`DB.wo`: série kg × opak., zahrievacie, unilaterálne, odfajknutie → oddych `RT`). Ukončenie zapíše `DB.log`, `DB.sess`, `DB.prev`, `DB.done[dátum]`. Stav dňa: `dstate()` (d/s/t/f/r). Obrazovka bez hornej lišty: `V.nohd`, krok po vykreslení `V.after`.
- Tréningy: jediné tlačidlo „⇄ Zmeniť dnešný plán“ → panel `dplan` (v workout.js) s mojimi splitmi a Voľnom, zapíše `DB.plan[dátum]`. Karta dňa: postava so svalmi daného tréningu (vo voľne žiadne) a „Začať tréning“ (vo voľne prázdny tréning `free`).
- `src/potraviny.js` – databáza bežných jedál `POTR` (~320, kategórie `PKAT` ako v kalorických tabuľkách, vlastné orientačné hodnoty na 100 g, porcia). `src/potraviny-obr.js` – adresy obrázkov `POBR` z Wikipédie (voľné licencie), vyrába `node scripts/obrazky.js`; kľúč = článok (`w`) alebo názov v appke pre ručne vybrané fotky (`scripts/obrazky-vyber.json`: `File:` z Commons alebo fotka z Open Food Facts; dopyty v `obrazky-hladanie.json`). `fimg` uprednostní `POBR[názov]`, obrázok vyplní celú ikonu (`object-fit:cover`).
- `src/strava.js` – výber jedla (hľadanie bez diakritiky, kategórie, detail s hodnotami na 100 g, zápis v gramoch) a AI fotka jedla (`foto` → `scan`). Zjedené jedlo je záznam v `DB.fm[jedlo]` s hodnotami pre zjedené množstvo (`entry()`); staršie čísla = index do `DB.fdb` (`fe()` v mobile.js).
- `src/kofein.js` – kofeín v mg/100 g (pole `caf`) k potravinám + kategórie Káva/čaj, Energetické nápoje (EÚ bežne 32 mg/100 ml), Predtréningovky (mg na dávku prepočítané na 100 g), Iontové nápoje; načíta sa hneď po `potraviny.js`. Karta „Kofeín dnes“ (`kofHTML` v strava.js): súčet `sum("caf")`, limit `DB.g2.caf` (dospelí 400 mg, mladiství ~3 mg/kg – EFSA) sa nastavuje v Nastavenia → Ciele a parametre (spolu s makrami), filter „S kofeínom“. Na konci Stravy je poznámka s podčiarknutým „Nastaviť“ (akcia `goals` → rovno na podstránku).
- `src/predtreningovky.js` – značkové predtréningovky (Veiny Galaxy, GymBeam, Nutrend, BioTechUSA, Scitec, Myprotein, Redcon1, Ghost, Gorilla Mode, Bucked Up, Kaged, C4) a kategória „Kofeínové žuvačky a tablety“: kofeín a zloženie na 1 dávku (`z`, zobrazí detail jedla), obrázok = vlastná SVG ilustrácia balenia (`svg`, `fimg` ju uprednostní). Načíta sa hneď po `kofein.js` (ešte bez `esc`/`f1`).
- Strava: jedlá dňa sa zbaľujú šípkou (`mfold`, stav `ST.mo`; šípka je pri každom jedle, aj prázdnom). Percentá makier svetlomodré (`--today`), pruhy farebné podľa `pc()` (zelená → oranžová → červená). V karte Kalórie ťuk na „zjedené“ = zápis jedla (`mealNow`), na „spálené“ = obrazovka `activity`. Recepty komunity a „Vytvoriť vlastné jedlo“ sú vo výbere jedla (kategórie Recepty/Moje jedlá a riadok pod zoznamom), nie na hlavnej obrazovke.
- `src/suplementy.js` – databáza `SUPL` (~40 suplementov: dávka, kedy, poznámka podľa EFSA/ISSN, obrázok `w` cez `POBR`). V Strave len fajka „dnes užité“ (`.tk`, zapnutá = akcent), dole „＋ Pridať suplement“ → `suppick` (hľadanie + vlastný).
- `src/recepty.js` + `server/recepty.js` – recepty komunity zdieľané cez server (`GET/POST /api/recepty`, `POST /api/recepty/<id>/hodnotenie`, súbor `server/data/recepty.json` – nie je na GitHube). Editor `recnew` (suroviny z `POTR` + gramy), server prepočíta hodnoty (na 100 g `h100` aj porciu `hp`) a AI napíše postup (`postupReceptu` v ai-jedlo.js). Zoznam `recepty` zoradený podľa hviezdičiek, hľadanie aj v surovinách, cache `DB.recC`. V jedálnom výbere ako id `r<id>`.
- `src/odznaky.js` – achievementy v Progrese (38 v 6 kategóriách) počítané z údajov appky (`odznaky()`, `odzHTML()`), počítadlá `DB.cnt` (jedlá z AI fotky, vstupy, ranné vstupy).
- Domov: karta „Obsadenosť fitka“ (`occHTML` v mobile.js) z `DB.occ` (pípnutia turniketu cez appku, rovnaké ako v dashboarde), farba plynule zelená → červená, najlepší čas z `DB.hourly`, stĺpec aktuálnej hodiny svetlomodrý s popisom „teraz“.
- `src/kody.js` + `server/produkty.js` – čiarové kódy: tlačidlo „Načítať čiarový kód“ vo výbere jedla → obrazovka `kod` (kamera cez `BarcodeDetector`, inak ručne číslo). Hľadá v `KODY` (EAN → názov v `POTR`, `p.kod`), potom produkty komunity `KOMP` (`GET/POST /api/produkty`, `server/data/produkty.json`, id `k<kód>`), potom Open Food Facts; nenájdený → `kodnew` (názov, fotka, hodnoty na 100 g) → vidia ho všetci.
- `src/produkty.js` – značkové produkty z Open Food Facts priamo z appky (CORS): hľadanie `search.openfoodfacts.org` po pauze 0,7 s + slovenské výrazy aj po anglicky (`OFF_EN`), živiny až po otvorení (`/api/v2/product/<kód>`), cache v `OFF`. Id produktu vo výbere: `o<kód>`. Limity OFF: hľadanie ~10/min, produkt 15/min na IP.
- `server/ai-jedlo.js` – `POST /api/jedlo-foto`: JSON schéma (názov, gramy, hodnoty na 100 g, `match` na názov z `POTR`). AI podľa kľúča v `.env`: `GEMINI_API_KEY` → Google Gemini zadarmo (Interactions API `/v1beta/interactions`, modely `GEMINI_MODELY`: `GEMINI_MODEL`/`gemini-4-hydrogen` → `gemini-3.8-flash` → `gemini-3.5-flash-lite` – pri 503/429/timeoute ide na ďalší, bezplatné modely bývajú preťažené; text v `steps[type=model_output].content[type=text]`), `ANTHROPIC_API_KEY` → Claude Opus 5.5 (platené, záložný model pri odmietnutí); `AI_PROVIDER` vynúti voľbu; bez kľúča ukážka. Kľúč vloží `powershell -ExecutionPolicy Bypass -File .\scripts\nastav-kluc.ps1` (vzor `.env.example`). V natívnej appke treba zverejnený server a `window.FORMA_API`.
- `src/mobile.js` – router so zásobníkom obrazoviek na záložku (`S[tab]`), obrazovky v `VIEWS`, akcie v `ACT` (event delegation cez `data-a`)
- `src/social.js` + `server/social.js` – Gym sociál na Domove so skutočnými používateľmi (žiadni vymyslení): `POST /api/social {op, me, …}` (op: stav, profil, fol, post, pdel, like, cm, cml, msg, oznam), súbor `server/data/social.json`. V appke som vždy `"me"`, skutočné id (`myId()`: Supabase účet, inak `ST.sid`) pozná len `soc()`. Príspevok musí mať fotku (text bez fotky = poznámka), vo feede sú len fotky + oznamy fitka. Cache `DB.soc` (`SO`), obnova každých 15 s a pri otvorení obrazovky sociálu. Rad hore = ja + koho sledujem + lupa „Nájsť“ (`find`). Oznamy píše fitko (účet `fitko`) z dashboardu, sekcia Oznamy. Split/tréningy/sledovaní/správy pošle server len pri vzájomnom sledovaní. Panely zdola cez `SH` + `SHEETS`, otvára `data-a="sheet" data-v="<panel>"`.
- `src/settings.js` – záložka Nastavenia: sekcie s ikonami (`srow`/`sec`) a podstránky (account, plan, cards, goals, supps, notif, appset). Účet je v `src/ucet.js` (nižšie). Karty `DB.cards` ukladajú len značku + posledné 4 číslice (Luhn kontrola). Kúpa permanentky vyžaduje kartu alebo Google/Apple Pay.
- `src/ucet.js` – skutočné prihlásenie cez Supabase Auth (`SB`, knižnica `src/vendor/supabase.js` = `@supabase/supabase-js` UMD, adresa a publishable kľúč v `src/config.js`): e-mail + heslo (registrácia s potvrdením, zabudnuté heslo → `pwd` „reset“), Google a Facebook cez OAuth (len na webe; v natívnej appke chýba deep link), zmena mena, hesla a profilovky (Storage bucket `avatars/<uid>/`), odhlásenie, zmazanie účtu (`rpc zmaz_ucet`). `ST.auth` je getter z `AU.user` – neukladá sa. Nastavenie projektu: `supabase/NAVOD.md` + `supabase/nastavenie.sql`. Apple prihlásenie nie je (platený Apple Developer).
- `src/dashboard.js` – dashboard majiteľa
- `src/native.js` – mobilná vrstva: `NATIVE` detekcia, ukladanie `DB`/`ST` do localStorage (kľúč `forma.v1`, nový deň vynuluje denné údaje), Android tlačidlo Späť, haptika, status bar. Pluginy cez `window.Capacitor.Plugins` (bez bundlera).
- `src/main.js` – prepínač medzi mobilom a dashboardom
- `server/server.js` – backend bez závislostí (statické súbory – len `index.html` a `src/`, nikdy `.env` – + ukážkové `/api/*`)
- `scripts/build.js` – skopíruje `index.html` + `src/` do `www/` (webDir Capacitoru)
- `capacitor.config.json` – appId `sk.forma.fitness`, názov FORMA
- `android/`, `ios/` – vygenerované natívne projekty (meniť len manifest/Info.plist, nie web súbory v nich)
- `assets/` – zdroj ikony a splash screenu

## Pravidlá
- Texty v UI nemaž ani neskracuj sám – čo dať preč, vyberie používateľ (pripomienka učiteľa „menej je viac“ rieši on).
- Píš po slovensky (UI aj komentáre), kód krátky a okomentovaný, aby sa dal obhájiť pred komisiou.
- Skripty sú klasické (nie moduly) a zdieľajú globálny scope – zachovaj poradie v `index.html` (`native.js` je pred `main.js`).
- Nová obrazovka = funkcia v `VIEWS` vracajúca `{t, h, r}`; navigácia cez `data-a="go" data-v="<view>"`.
- Nové údaje ukladaj do `DB` alebo `ST` – vtedy sa automaticky uložia v telefóne. Objekty, na ktoré vedú odkazy (napr. `DB.split`), nenahrádzaj, iba meň ich obsah.
- Nekopíruj cudziu grafiku (napr. anatómiu z iných appiek) – používaj vlastnú alebo licencovanú.
- Po zmene webu spusti `npm run sync`, aby sa zmena dostala do Android/iOS projektu.
- Test mobilného režimu v prehliadači: `http://localhost:3000/?app`.
- Ďalší krok: dáta appky v Supabase (tréningy, strava, permanentka – zdieľané medzi cvičencom a majiteľom), OAuth v natívnej appke cez deep link.

## GitHub
- Verejný repozitár https://github.com/tobiaspavliga/forma-fitness (vetva `main`). Fotky/screenshoty v koreni, `www/` a APK sa nenahrávajú (`.gitignore`).
- Commity s adresou `…@users.noreply.github.com` (súkromný e-mail nedávať do verejného repa).

## Návody pre používateľa
- `NAVOD-TELEFON.md` – Google/Facebook prihlásenie a zverejnenie servera (Render), aby AI fotka išla aj na telefóne (`window.FORMA_API` v `src/config.js`).

## Spustenie
- Web: `npm start` → http://localhost:3000
- Android: `npm run android` (treba Android Studio)
- Nový APK jedným príkazom: `npm run apk` → `FORMA.apk` v koreni (`scripts/apk.js`: build + cap sync + Gradle; Java 21 Temurin z `C:\Program Files\Eclipse Adoptium` – Gradle 8.14 nebeží na Jave 25 z Android Studia; SDK v `%LOCALAPPDATA%\Android\Sdk`)
- iOS: `npm run ios` (treba Mac + Xcode)
