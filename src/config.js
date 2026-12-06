/* ============================================================
   KONFIGURÁCIA – adresa a verejný kľúč projektu Supabase (prihlásenie, účty, profilovky)
   Nájdeš ich v Supabase: Project Settings → API → Project URL a „anon public“ (publishable) kľúč.
   Verejný kľúč môže byť v appke – údaje chránia pravidlá v databáze (supabase/nastavenie.sql).
   NIKDY sem nedávaj „service_role“ / secret kľúč.
   ============================================================ */
window.FORMA_SUPABASE={
 url:"https://wxxxmolwrtgfmxpxhdxg.supabase.co",   // projekt „nexus“ (organizácia NEXUS, Free)
 key:"sb_publishable_hemiqtTs3o8pvhfMH7gcxg_pMYI3gLz" // verejný (publishable) kľúč – smie byť v appke aj na GitHube
};

// adresa nášho servera (AI fotka jedla, recepty, produkty komunity, sociál) – v natívnej appke povinná,
// na webe ostane prázdna (server je tá istá adresa). Napr. "https://forma-xxxx.onrender.com" – návod v NAVOD-TELEFON.md
// Na počítači (localhost) appka používa lokálny server (natívna appka beží tiež na „localhost“, preto test Capacitoru); inde (GitHub Pages, APK, appka z plochy) server na Renderi.
window.FORMA_API=window.FORMA_API||(/^(localhost|127.0.0.1)$/.test(location.hostname)&&!window.Capacitor?.isNativePlatform?.()?"":"https://forma-fitness-kqlx.onrender.com");
