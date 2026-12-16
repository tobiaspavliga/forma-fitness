/* ============================================================
   KONFIGURÁCIA – adresa a verejný kľúč projektu Supabase (prihlásenie, účty, profilovky)
   Nájdeš ich v Supabase: Project Settings → API → Project URL a „anon public“ (publishable) kľúč.
   Verejný kľúč môže byť v appke – údaje chránia pravidlá v databáze (supabase/nastavenie.sql).
   NIKDY sem nedávaj „service_role“ / secret kľúč.
   ============================================================ */
// premenovanie FORMA → NEXUS: uložené dáta zo starých kľúčov „forma.*“ presunieme na „nexus.*“ (nič sa nestratí)
// (rovnaký kód je aj na začiatku portal/js/cennik-nexus.js – portál sa načítava zvlášť)
try{for(let i=localStorage.length;i--;){const k=localStorage.key(i);if(k?.startsWith("forma.")){const n="nexus."+k.slice(6);
 if(localStorage.getItem(n)==null)localStorage.setItem(n,localStorage.getItem(k));localStorage.removeItem(k)}}}catch(e){}

window.NEXUS_SUPABASE={
 url:"https://wxxxmolwrtgfmxpxhdxg.supabase.co",   // projekt „nexus“ (organizácia NEXUS, Free)
 key:"sb_publishable_hemiqtTs3o8pvhfMH7gcxg_pMYI3gLz" // verejný (publishable) kľúč – smie byť v appke aj na GitHube
};

// verejná web appka – sem vedie odkaz z e-mailu „zabudnuté heslo“, keď si ho vypýtaš v natívnej appke
window.NEXUS_WEB="https://tobiaspavliga.github.io/forma-fitness/";

// adresa nášho servera (AI fotka jedla, recepty, produkty komunity, sociál) – v natívnej appke povinná,
// na webe ostane prázdna (server je tá istá adresa). Napr. "https://nexus-xxxx.onrender.com" – návod v NAVOD-TELEFON.md
// Na počítači (localhost) appka používa lokálny server (natívna appka beží tiež na „localhost“, preto test Capacitoru); inde (GitHub Pages, APK, appka z plochy) server na Renderi.
window.NEXUS_API=window.NEXUS_API||(/^(localhost|127.0.0.1)$/.test(location.hostname)&&!window.Capacitor?.isNativePlatform?.()?"":"https://forma-fitness-kqlx.onrender.com");
