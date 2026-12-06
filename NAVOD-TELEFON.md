# Návod: prihlásenie cez Google/Facebook a AI fotka jedla na telefóne

## A) Prihlásenie cez Google a Facebook

Prihlásenie zariaďuje Supabase. Kód v appke je hotový (`src/ucet.js`), treba len nastaviť účty.

1. **Supabase projekt** (ak ešte nie je): podľa `supabase/NAVOD.md`, kroky 1–3:
   - na [supabase.com](https://supabase.com) vytvor projekt;
   - spusti `supabase/nastavenie.sql` (SQL Editor → Run);
   - do `src/config.js` vlož **Project URL** a **publishable (anon) kľúč**. Nikdy nie service_role ani secret.
2. **Adresy presmerovania**: Supabase → **Authentication → URL Configuration**:
   - Site URL: adresa appky (napr. `http://localhost:3000` alebo zverejnená adresa z časti B);
   - Redirect URLs: rovnaká adresa s `/**` na konci (napr. `https://forma-xxxx.onrender.com/**`).
3. **Google** (zadarmo, ~10 min):
   - [console.cloud.google.com](https://console.cloud.google.com) → nový projekt → **APIs & Services → OAuth consent screen**. Zvoľ External, názov NEXUS a svoj e-mail.
   - **Credentials → Create credentials → OAuth client ID** → Web application.
   - Do **Authorized redirect URIs** daj `https://<tvoj-projekt>.supabase.co/auth/v1/callback`.
   - Client ID a Client secret vlož v Supabase: **Authentication → Sign In / Providers → Google** → Enable → Save.
4. **Facebook** (zadarmo):
   - [developers.facebook.com](https://developers.facebook.com) → **Create app** → „Authenticate and request data from users with Facebook Login“.
   - **Facebook Login → Settings → Valid OAuth Redirect URIs**: tá istá adresa `…/auth/v1/callback`.
   - **App settings → Basic**: App ID a App Secret vlož v Supabase: **Sign In / Providers → Facebook** → Enable → Save.
   - Kým je appka vo vývojovom režime, prihlásia sa len ľudia v **App roles** (ty a testeri).
5. Vyskúšaj: Nastavenia → Účet → „Pokračovať cez Google“.

> Na telefóne prihlásenie cez Google/Facebook zatiaľ funguje vo **webovej verzii** (otvorená v prehliadači telefónu, časť B).
> V nainštalovanej APK funguje e-mail + heslo. Google/Facebook tam potrebujú ešte „deep link“ (návrat z prehliadača späť do appky), čo je ďalší krok vývoja.

## B) AI fotka jedla (a recepty, produkty komunity, sociál) na telefóne

Na počítači beží server `npm start` na `localhost`. Telefón ho nevidí, preto server treba **zverejniť na internete**. Napríklad cez Render.com (má aj bezplatný plán):

1. Nahraj projekt na GitHub (už je: `tobiaspavliga/forma-fitness`).
2. [render.com](https://render.com) → prihlás sa cez GitHub → **New → Web Service** → vyber repozitár.
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Plán: Free
3. **Environment → Add Environment Variable**: `GEMINI_API_KEY` = tvoj kľúč z [aistudio.google.com](https://aistudio.google.com/apikey) (zadarmo).
   - Kľúč patrí iba sem, nie do kódu ani na GitHub.
4. Po nasadení dostaneš adresu, napr. `https://forma-xxxx.onrender.com`.
   - Otvor ju v telefóne s `?app` na konci, napr. `https://forma-xxxx.onrender.com/?app`. Appka ide hneď, vrátane fotky jedla.
   - V Chrome → ⋮ → „Pridať na plochu“ ju máš ako ikonu.
   - **iPhone:** otvor adresu v **Safari** → tlačidlo **Zdieľať** (štvorec so šípkou) → **Pridať na plochu** → Pridať.
     Na ploche pribudne ikona NEXUS. Appka sa z nej otvorí na celú obrazovku bez lišty Safari (`index.html` + `src/manifest.json`, ikony `src/ikony/`).
     Appka z plochy má na iPhone vlastné uložené dáta, oddelené od Safari.
5. **Pre APK (nainštalovaná appka)**:
   - do `src/config.js` napíš `window.FORMA_API="https://forma-xxxx.onrender.com";`
   - potom spusti:
     ```powershell
     npm run apk
     ```
   - Nový `NEXUS.apk` nainštaluj do telefónu. Appka bude posielať fotky jedla na zverejnený server.

**Dobré vedieť**
- Bezplatný server na Render po 15 minútach nečinnosti zaspí. Prvá požiadavka potom trvá ~30–50 s.
- Bezplatný server nemá trvalý disk. Recepty, produkty komunity a príspevky (`server/data/`) sa po reštarte zmažú. Trvalé riešenie je presunúť ich do Supabase (ďalší krok v CLAUDE.md).
- Čiarové kódy: skenovanie kamerou ide na Androide (Chrome aj APK). Na iPhone v Safari sa číslo pod kódom napíše ručne.
