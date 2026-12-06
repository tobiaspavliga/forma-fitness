# Prihlásenie NEXUS – nastavenie Supabase

Appka sa prihlasuje cez [Supabase](https://supabase.com) (zadarmo). Supabase ukladá účty a heslá (zahashované), posiela e-maily a zariadi prihlásenie cez Google a Facebook. Kód je v `src/ucet.js`, nastavenie v `src/config.js`.

## 1. Projekt a kľúče (5 min)
1. Na supabase.com sa zaregistruj → **New project** → názov `forma`, región **Central EU (Frankfurt)**, vymysli heslo databázy (ulož si ho).
2. **Project Settings → API** (alebo **Connect**): skopíruj **Project URL** a **anon / publishable** kľúč do `src/config.js`:
   ```js
   window.FORMA_SUPABASE={ url:"https://xxxx.supabase.co", key:"sb_publishable_…" };
   ```
   Kľúč `service_role` / secret **nikdy** do appky nedávaj.
3. **SQL Editor → New query** → vlož obsah `supabase/nastavenie.sql` → **Run** (úložisko profiloviek + zmazanie účtu).

## 2. Adresy, kam sa môže vrátiť prihlásenie
**Authentication → URL Configuration**
- Site URL: `https://tobiaspavliga.github.io/forma-fitness/`
- Redirect URLs (každú pridaj zvlášť cez **Add URL**):
  - `http://localhost:3000/**` – appka na počítači
  - `https://tobiaspavliga.github.io/forma-fitness/**` – verejná webová appka (GitHub Pages)
  - `sk.forma.fitness://login` – návrat do Android/iOS appky po prihlásení cez Google/Facebook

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

## Ako to funguje v appke
- Nastavenia → **Účet**: registrácia (meno, e-mail, heslo aspoň 8 znakov s písmenami aj číslicami), potvrdenie e-mailom, prihlásenie, zabudnuté heslo (odkaz v e-maile → nové heslo).
- Po prihlásení: zmena mena, profilovej fotky (zmenší sa na 256 px), nastavenie/zmena hesla, odhlásenie, zmazanie účtu (aj s fotkou).
- **Prvé spustenie** (`src/start.js`): tlačidlá „Pokračovať cez Google / Facebook“ na obrazovke Prihlásenie.
  - Web: presmeruje na Google/Facebook a späť na tú istú stránku.
  - Android/iOS: otvorí systémový prehliadač (`@capacitor/browser` – Google nepovolí prihlásenie vo vnútri appky) a vráti sa odkazom `sk.forma.fitness://login` (AndroidManifest.xml, Info.plist → `CFBundleURLTypes`).
  - Nový účet ešte doplní prezývku, pohlavie, vek, výšku a váhu (meno sa predvyplní z Google/Facebooku) – uložia sa do účtu, takže na ďalšom telefóne sa už pýtať nebude.
- Bez nastaveného Supabase tlačidlá len oznámia, že prihlásenie ešte nie je zapnuté. Apple zatiaľ nie je (potrebuje platený Apple Developer účet).
- Webová appka pridaná na plochu iPhonu: prihlásenie cez Google sa otvorí v Safari a späť sa vráti do Safari, nie do ikony na ploche (obmedzenie iOS) – tam použi e-mail.
