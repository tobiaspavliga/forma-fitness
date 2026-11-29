# FORMA – pokyny pre Claude Code

Projekt na SOČ: fitness platforma. Cieľ: **mobilná appka pre Android a iOS** (Capacitor) + web dashboard majiteľa.
- **Mobilná appka cvičenca** (5 záložiek: Domov, Tréningy, Strava, Progres, Profil) – `src/mobile.js`
- **Web dashboard majiteľa fitka** (analytika, členovia, turniket, stroje, financie) – `src/dashboard.js`
- V natívnej appke (`html.native`) je skrytý prepínač na dashboard a appka ide na celú obrazovku.
- Celá obrazovka (`html.full`): natívna appka aj prehliadač ≤ 600 px. `fit()` v `native.js` meria `visualViewport` → `--app-h`, `--app-y`, trieda `kb` (otvorená klávesnica skryje spodnú lištu). Bočný okraj obsahu je `--gx` (namiesto pevných 16px). Dashboard na mobile: `?dash`.

## Štruktúra
- `index.html` – kostra stránky, načíta štýly a skripty v poradí
- `src/styles.css` – dizajn (tokeny na `:root`, akcent `#0799a5`, tmavý OLED + svetlý režim cez `data-theme`; sekcia „Natívna appka“ pre `html.native`)
- `src/data.js` – mock „databáza“ `DB` (členovia, tréningy, jedlá, štatistiky)
- `src/helpers.js` – QR kód a stĺpcový graf v SVG
- `src/mobile.js` – router so zásobníkom obrazoviek na záložku (`S[tab]`), obrazovky v `VIEWS`, akcie v `ACT` (event delegation cez `data-a`)
- `src/social.js` – Gym sociál na Domove: rad používateľov s poznámkami (zelená bodka = vo fitku, pri mne „+“ = nový príspevok), feed príspevkov, profily, follow, správy. Split/tréningy/sledovaní/správy len pri vzájomnom sledovaní (`mutual()`). Dáta `DB.users`, `DB.feed`, `DB.dm`. Panely zdola (komentáre, zdieľanie, menu „+“, zväčšený QR) cez `SH` + `SHEETS`, otvára `data-a="sheet" data-v="<panel>"`.
- `src/settings.js` – záložka Nastavenia: sekcie s ikonami (`srow`/`sec`) a podstránky (account, plan, cards, goals, supps, notif, appset). Prihlásenie Google/Apple/Facebook/e-mail je simulácia (`ST.auth`), karty `DB.cards` ukladajú len značku + posledné 4 číslice (Luhn kontrola). Kúpa permanentky vyžaduje kartu alebo Google/Apple Pay.
- `src/dashboard.js` – dashboard majiteľa
- `src/native.js` – mobilná vrstva: `NATIVE` detekcia, ukladanie `DB`/`ST` do localStorage (kľúč `forma.v1`, nový deň vynuluje denné údaje), Android tlačidlo Späť, haptika, status bar. Pluginy cez `window.Capacitor.Plugins` (bez bundlera).
- `src/main.js` – prepínač medzi mobilom a dashboardom
- `server/server.js` – backend bez závislostí (statické súbory + ukážkové `/api/*`)
- `scripts/build.js` – skopíruje `index.html` + `src/` do `www/` (webDir Capacitoru)
- `capacitor.config.json` – appId `sk.forma.fitness`, názov FORMA
- `android/`, `ios/` – vygenerované natívne projekty (meniť len manifest/Info.plist, nie web súbory v nich)
- `assets/` – zdroj ikony a splash screenu

## Pravidlá
- Píš po slovensky (UI aj komentáre), kód krátky a okomentovaný, aby sa dal obhájiť pred komisiou.
- Skripty sú klasické (nie moduly) a zdieľajú globálny scope – zachovaj poradie v `index.html` (`native.js` je pred `main.js`).
- Nová obrazovka = funkcia v `VIEWS` vracajúca `{t, h, r}`; navigácia cez `data-a="go" data-v="<view>"`.
- Nové údaje ukladaj do `DB` alebo `ST` – vtedy sa automaticky uložia v telefóne. Objekty, na ktoré vedú odkazy (napr. `DB.split`), nenahrádzaj, iba meň ich obsah.
- Nekopíruj cudziu grafiku (napr. anatómiu z iných appiek) – používaj vlastnú alebo licencovanú.
- Po zmene webu spusti `npm run sync`, aby sa zmena dostala do Android/iOS projektu.
- Test mobilného režimu v prehliadači: `http://localhost:3000/?app`.
- Ďalší krok: napojenie na backend/Supabase (prihlásenie, zdieľané dáta medzi cvičencom a majiteľom).

## GitHub
- Verejný repozitár https://github.com/tobiaspavliga/forma-fitness (vetva `main`). Fotky/screenshoty v koreni, `www/` a APK sa nenahrávajú (`.gitignore`).
- Commity s adresou `…@users.noreply.github.com` (súkromný e-mail nedávať do verejného repa).

## Spustenie
- Web: `npm start` → http://localhost:3000
- Android: `npm run android` (treba Android Studio)
- Nový APK jedným príkazom: `npm run apk` → `FORMA.apk` v koreni (`scripts/apk.js`: build + cap sync + Gradle, Java z Android Studia)
- iOS: `npm run ios` (treba Mac + Xcode)
