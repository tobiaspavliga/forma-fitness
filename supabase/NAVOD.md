# Prihlásenie NEXUS – nastavenie Supabase

Appka sa prihlasuje cez [Supabase](https://supabase.com) (zadarmo). Supabase ukladá účty a heslá (zahashované), posiela e-maily a zariadi prihlásenie cez Google a Facebook. Kód je v `src/ucet.js`, nastavenie v `src/config.js`.

## 1. Projekt a kľúče (5 min)
1. Na supabase.com sa zaregistruj → **New project** → názov `nexus`, región **Central EU (Frankfurt)**, vymysli heslo databázy (ulož si ho).
2. **Project Settings → API** (alebo **Connect**): skopíruj **Project URL** a **anon / publishable** kľúč do `src/config.js`:
   ```js
   window.NEXUS_SUPABASE={ url:"https://xxxx.supabase.co", key:"sb_publishable_…" };
   ```
   Kľúč `service_role` / secret **nikdy** do appky nedávaj.
3. **SQL Editor → New query** → vlož obsah `supabase/nastavenie.sql` → **Run** (úložisko profiloviek, zmazanie účtu a tabuľka **pouzivatelia** so všetkými údajmi používateľov). Po každej zmene súboru ho spusti znova – dá sa to opakovane.

Náš projekt `nexus` už existuje: Project URL je `https://wxxxmolwrtgfmxpxhdxg.supabase.co`, takže adresa pre Google/Facebook (callback) je
`https://wxxxmolwrtgfmxpxhdxg.supabase.co/auth/v1/callback`.

## 2. Adresy, kam sa môže vrátiť prihlásenie
**Authentication → URL Configuration**
- Site URL: `https://tobiaspavliga.github.io/forma-fitness/`
- Redirect URLs (každú pridaj zvlášť cez **Add URL**):
  - `http://localhost:3000/**` – appka na počítači
  - `https://tobiaspavliga.github.io/forma-fitness/**` – verejná webová appka (GitHub Pages)
  - `sk.nexus.fitness://login` – návrat do Android/iOS appky po prihlásení cez Google/Facebook
    (appka sa predtým volala `sk.forma.fitness` – starú adresu `sk.forma.fitness://login` môžeš zmazať)

## 3. E-mail a heslo
Je zapnuté automaticky (**Authentication → Sign In / Providers → Email**, „Confirm email“ zapnuté).
Pozor: vstavaný odosielač e-mailov Supabase posiela len na adresy členov tímu projektu a len pár e-mailov za hodinu. Na testovanie stačí tvoj e-mail. Pre ostatných používateľov nastav vlastné SMTP (**Authentication → Emails → SMTP Settings**, napr. Brevo alebo Resend zadarmo).

## 4. Google (zadarmo, ~10 min)
1. [console.cloud.google.com](https://console.cloud.google.com) → nový projekt → **APIs & Services → OAuth consent screen** (External, názov NEXUS, tvoj e-mail). Kým je v režime **Testing**, prihlásia sa len e-maily pridané v **Test users** – pridaj tam seba a testerov, alebo daj **Publish app**.
2. **Credentials → Create credentials → OAuth client ID** → typ **Web application**.
   - Authorized redirect URI: `https://xxxx.supabase.co/auth/v1/callback` (tvoja Project URL + `/auth/v1/callback`)
3. Client ID a Client secret vlož v Supabase: **Authentication → Sign In / Providers → Google** → Enable → Save.

## 5. Facebook (zadarmo)
1. [developers.facebook.com](https://developers.facebook.com) → **Create app** → použitie „Authenticate and request data from users with Facebook Login“.
2. **Facebook Login → Settings** → Valid OAuth Redirect URIs: `https://xxxx.supabase.co/auth/v1/callback`
3. **App settings → Basic**: App ID a App Secret vlož v Supabase: **Authentication → Sign In / Providers → Facebook** → Enable → Save.
4. Kým je appka na Facebooku vo vývojovom režime, prihlásia sa len ľudia pridaní v **App roles** (ty a testeri). Pre všetkých ju treba zverejniť (Facebook chce adresu zásad ochrany súkromia).
5. V **Use cases → Authentication → Permissions** pridaj `email` (inak Supabase nedostane e-mail a prihlásenie skončí chybou).

## 6. Databáza používateľov (tabuľka `pouzivatelia`)
- Vytvorí ju `nastavenie.sql` (krok 1.3). Každý nový účet (e-mail, Google, Facebook) v nej má hneď riadok: e-mail, meno, prezývka, spôsob prihlásenia, kedy vznikol.
- Stĺpec **data** = všetko z appky: tréningy a série, splity a rutiny, jedlá, voda, kofeín, váha, suplementy, odznaky, ciele a nastavenia. Appka (`src/cloud.js`) ho pošle do 3 s po každej zmene a pri zatvorení appky.
- Po prihlásení na inom telefóne (aj cez Google) si appka údaje stiahne – pokračuješ tam, kde si skončil.
- Prezeranie: Supabase → **Table Editor → pouzivatelia** (všetci používatelia) a **Authentication → Users** (účty).
- Bezpečnosť: pravidlá RLS – prihlásený používateľ číta a mení len svoj riadok, cudzie údaje appka nedostane. Zmazanie účtu zmaže aj jeho riadok.
- Nastavenia → **Účet** v appke ukazuje, kedy sa údaje naposledy uložili do databázy.

## 6b. Gym sociál natrvalo (hľadanie kamarátov, príspevky, správy)
Bezplatný Render po každom reštarte (aj po uspaní pri nečinnosti) zmaže svoje súbory – bez tohto kroku by profily, príspevky a správy zmizli a kamaráta by si nenašiel.
1. Spusti znova `supabase/nastavenie.sql` (vytvorí tabuľku `server_data`).
2. Supabase → **Project Settings → API Keys** → **Secret keys** → skopíruj kľúč `sb_secret_…` (alebo starý `service_role`). Tento kľúč NIKDY nedávaj do appky ani na GitHub.
3. Render → služba `forma-fitness` → **Environment** → **Add Environment Variable**: `SUPABASE_SERVICE_KEY` = skopírovaný kľúč → **Save, rebuild and deploy**.
4. Kontrola: otvor `https://forma-fitness-kqlx.onrender.com/api/health` – musí tam byť `"trvale":true`. V Supabase → **Table Editor → server_data** pribudnú riadky `social:u:…`.

## 7. Ukážkové účty fitiek (M GYM, TATRA GYM Poprad, Century Gym SNV)
Skutočný účet, ktorý sa po prihlásení otvorí s permanentkou M GYM, splitom Upper / Lower / Rest, 8 týždňami tréningov, jedlami s kofeínom, suplementami a nastaveniami. Fitko, oznamy (Otvorenie gymu…) a Gym sociál s členmi a príspevkami M GYM bežia pre tento účet priamo v telefóne (`src/mgym.js`, `src/ukazka-api.js`).
1. E-mail pre účet si vytvor sám (napr. nový Gmail) – appka ho nepotrebuje overovať.
2. Supabase → **Authentication → Users → Add user → Create new user**: e-mail, heslo, zaškrtni **Auto Confirm User** → **Create user**.
3. Otvor appku s `?mgym` na konci adresy, napr. `https://tobiaspavliga.github.io/forma-fitness/?mgym` (ak si v nej prihlásený iným účtom, najprv sa odhlás).
4. Na obrazovke Prihlásenie zadaj e-mail a heslo účtu M GYM → údaje sa uložia do databázy a po prihlásení na inom telefóne (aj v Android appke) sa načítajú samé.
5. (Nepovinné – zatiaľ nevytvorené, stačia ukážky bez účtu.) Rovnako pre ďalšie fitká – každé má **vlastného** používateľa (vlastný e-mail, kroky 1–2) a vlastnú adresu:
   - TATRA GYM Poprad: `https://tobiaspavliga.github.io/forma-fitness/?tatragym`
   - Century Gym Spišská Nová Ves: `https://tobiaspavliga.github.io/forma-fitness/?century`
   Pred otvorením ďalšieho účtu sa v appke odhlás (Nastavenia → Účet).

Ukážky bez prihlásenia (na predvádzanie vo fitku): `ukazka.html` (M GYM), `ukazka-tatragym.html`, `ukazka-century.html`.

## Ako to funguje v appke
- Nastavenia → **Účet**: registrácia (meno, e-mail, heslo aspoň 8 znakov s písmenami aj číslicami), potvrdenie e-mailom, prihlásenie, zabudnuté heslo (odkaz v e-maile → nové heslo).
- Po prihlásení: zmena mena, profilovej fotky (zmenší sa na 256 px), nastavenie/zmena hesla, odhlásenie, zmazanie účtu (aj s fotkou).
- **Prvé spustenie** (`src/start.js`): tlačidlá „Pokračovať cez Google / Facebook“ na obrazovke Prihlásenie.
  - Web: presmeruje na Google/Facebook a späť na tú istú stránku.
  - Android/iOS: otvorí systémový prehliadač (`@capacitor/browser` – Google nepovolí prihlásenie vo vnútri appky) a vráti sa odkazom `sk.nexus.fitness://login` (AndroidManifest.xml, Info.plist → `CFBundleURLTypes`).
  - Nový účet ešte doplní prezývku, pohlavie, vek, výšku a váhu (meno sa predvyplní z Google/Facebooku) – uložia sa do účtu, takže na ďalšom telefóne sa už pýtať nebude.
- Bez nastaveného Supabase tlačidlá len oznámia, že prihlásenie ešte nie je zapnuté. Apple zatiaľ nie je (potrebuje platený Apple Developer účet).
- Webová appka pridaná na plochu iPhonu: prihlásenie cez Google sa otvorí v Safari a späť sa vráti do Safari, nie do ikony na ploche (obmedzenie iOS) – tam použi e-mail.
