# NEXUS – fitness platforma (SOČ)

Jedna kódová základňa (HTML + CSS + JS) → **web**, **Android appka** a **iOS appka**.
Mobilné appky vznikajú cez [Capacitor](https://capacitorjs.com) – web sa zabalí do natívneho obalu.

## 0. Stiahnutie projektu na inom počítači (GitHub)
Repozitár: https://github.com/tobiaspavliga/forma-fitness
1. Nainštaluj [Git](https://git-scm.com) a [Node.js](https://nodejs.org) (20+).
2. Stiahni projekt a nainštaluj knižnice:
   ```
   git clone https://github.com/tobiaspavliga/forma-fitness.git
   cd forma-fitness
   npm install
   ```
3. Spusti `npm start` (web) alebo `npm run apk` (nový NEXUS.apk pre Android).

**Spoločná práca (napr. s kamarátom):**
- pred začatím práce stiahni najnovšie zmeny: `git pull`
- po práci nahraj svoje zmeny:
  ```
  git add -A
  git commit -m "Krátky popis zmeny"
  git push
  ```
- Kamarát môže nahrávať zmeny, až keď ho majiteľ pridá: na GitHube *Settings → Collaborators → Add people*.

## 1. Web (najrýchlejšie na úpravy)
1. Nainštaluj [Node.js](https://nodejs.org) (verzia 20 alebo novšia).
2. V priečinku projektu spusti `npm install` (iba prvýkrát).
3. `npm start` → otvor http://localhost:3000
   - http://localhost:3000/?app → ukážka, ako to vyzerá v telefóne (celá obrazovka, bez hornej lišty)

## 1b. Portál majiteľa fitka (samostatná web stránka)
1. `npm start` → otvor **http://localhost:3000/portal/** – najprv sa ukáže webstránka NEXUS (funkcie, cenník, kalkulačka).
2. *Vypočítať cenu* → *Pokračovať k registrácii*: zadáš fitká (návštevnosť – koľko ľudí denne príde), účet a zaplatíš (ukážková platba –
   testovacia karta `4242 4242 4242 4242`, ľubovoľná budúca platnosť a CVC). Môžeš zaškrtnúť ukážkové dáta.
3. Starú databázu z iného systému nahráš v *Import dát* (Excel .xlsx alebo CSV).
4. *Oznamy pre členov* sa hneď zobrazia v appke (banner na Domove + Gym sociál). Vpravo dole je **AI asistent**
   (s kľúčom v `.env` odpovedá cez Gemini/Claude, bez kľúča z návodu a dát fitka) a v Cenníku **AI cenový poradca**.
5. Portál je prepojený s appkou: cenník v appke sa berie z portálu a kúpa permanentky alebo vstup cez NFC v appke
   (http://localhost:3000/?app) sa v portáli objaví okamžite.
6. Kolegom (recepcia, tréner, manažér) vytvoríš prístup v *Nastavenia → Tím a prístupy*, ďalšie fitko v *Predplatné → Pridať pobočku*.
Údaje portálu sú v `server/data/portal.json` (nie je na GitHube). Zmazaním súboru začneš od nuly.

## 2. Android appka (dá sa na Windows)
1. Nainštaluj **[Android Studio](https://developer.android.com/studio)** (obsahuje aj Javu a Android SDK).
   Pri prvom spustení nechaj stiahnuť predvolené SDK.
2. V priečinku projektu spusti:
   ```
   npm run android
   ```
   Skopíruje web do appky a otvorí projekt v Android Studiu.
3. V Android Studiu vyber telefón (USB s povoleným *Ladením USB* alebo emulátor) a stlač ▶ **Run**.
4. Súbor APK na poslanie: *Build → Build App Bundle(s) / APK(s) → Build APK(s)*.
   Na zverejnenie v Google Play treba podpísaný *.aab* (*Build → Generate Signed App Bundle*) a vývojársky účet (25 $ jednorazovo).

## 3. iOS appka (iPhone)
Apple dovoľuje zostaviť iOS appku **iba na Macu s Xcode**.
1. Skopíruj projekt na Mac, nainštaluj Node.js a Xcode (App Store).
2. `npm install` a potom `npm run ios` → otvorí sa Xcode.
3. V Xcode: *Signing & Capabilities → Team* = tvoje Apple ID, pripoj iPhone a stlač ▶.
   (S bezplatným Apple ID appka v telefóne funguje 7 dní; na App Store / TestFlight treba Apple Developer Program – 99 $/rok.)

## Po každej zmene kódu
Upravuj iba `index.html` a `src/`. Potom spusti `npm run sync` (alebo `npm run android` / `npm run ios`),
čím sa zmeny prenesú do natívnych projektov. Priečinok `www/` sa generuje automaticky – needituj ho.

## Ikona a splash screen
Zdroj ikony je `assets/icon.html` → `assets/icon-only.png`. Po zmene ikony:
`npx capacitor-assets generate --iconBackgroundColor "#000000" --splashBackgroundColor "#000000"`

## Práca s Claude Code
Claude si sám prečíta `CLAUDE.md`, kde je popis projektu a pravidlá.
