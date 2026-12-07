/* ============================================================
   CENNÍK PREDPLATNÉHO NEXUS – koľko platí fitko nám za portál + appku pre členov
   Rovnaký výpočet používa webstránka (kalkulačka) aj server (platba) – jeden súbor, žiadne rozdiely.
   Cena jedného fitka = základ + plocha s klesajúcou sadzbou:
     cena = 19 € + 2,6 × m²^0,62  → väčšie fitko je drahšie, ale lacnejšie na 1 m²
     (150 m² ≈ 77 €, 500 m² ≈ 142 €, 1 000 m² ≈ 207 €, 2 500 m² ≈ 352 € mesačne)
   Sieť fitiek: 2–3 fitká −10 %, 4–9 −15 %, 10+ −20 %. Ročná platba = 10 mesiacov (2 zadarmo).
   Ceny sú BEZ DPH (zákazníci sú firmy). DPH sa pripočíta vždy viditeľne – v kalkulačke,
   pred platbou aj na faktúre (žiadne skryté poplatky). Sadzba DPH v SR je 23 % (od 1. 1. 2025).
   Žiadne ďalšie poplatky: zriadenie, import dát, počet členov ani zrušenie sa neplatia.
   ============================================================ */
// premenovanie FORMA → NEXUS: nastavenia portálu zo starých kľúčov „forma.*“ presunieme na „nexus.*“ (len v prehliadači)
if (typeof window !== "undefined") try { for (let i = localStorage.length; i--;) { const k = localStorage.key(i); if (k?.startsWith("forma.")) { const n = "nexus." + k.slice(6);
  if (localStorage.getItem(n) == null) localStorage.setItem(n, localStorage.getItem(k)); localStorage.removeItem(k) } } } catch (e) {}
(function (E) {
  const BALIKY = [
    { id: "start", n: "Štart", od: 0, do: 300, popis: "Menšie fitko alebo štúdio" },
    { id: "standard", n: "Štandard", od: 300, do: 800, popis: "Bežné fitko v meste" },
    { id: "profi", n: "Profi", od: 800, do: 1500, popis: "Veľké fitko s viacerými zónami" },
    { id: "max", n: "Max", od: 1500, do: Infinity, popis: "Fitness centrum alebo wellness" }
  ];
  const r2 = x => Math.round(x * 100) / 100;
  const balik = m2 => BALIKY.find(b => m2 <= b.do) || BALIKY[3];
  const cenaFitka = m2 => Math.round(19 + 2.6 * Math.pow(Math.max(80, +m2 || 0), 0.62)); // mesačne za 1 fitko
  const zlavaSiet = n => n >= 10 ? 0.2 : n >= 4 ? 0.15 : n >= 2 ? 0.1 : 0;
  const MESIACE_ROCNE = 10; // pri ročnej platbe sa platí 10 mesiacov
  const DPH = 0.23;          // sadzba DPH (SR) – ak by prevádzkovateľ nebol platiteľ DPH, nastaví sa 0
  const sDph = x => r2(x * (1 + DPH)), dph = x => r2(x * DPH);
  // čo sa NEPLATÍ – zobrazuje web aj registrácia
  const BEZ_POPLATKOV = ["Bez poplatku za zriadenie", "Bez poplatku za počet členov", "Bez poplatku za import starej databázy", "Bez poplatku za zrušenie – zrušíte jedným klikom", "Bez viazanosti pri mesačnej platbe"];
  // výpočet pre zoznam fitiek [{m2}] a obdobie "mesacne" | "rocne"
  function vypocet(fitka, obdobie) {
    const F = (fitka || []).filter(f => +f.m2 > 0), z = zlavaSiet(F.length);
    const polozky = F.map(f => ({ m2: Math.round(+f.m2), balik: balik(+f.m2).n, cena: cenaFitka(f.m2) }));
    const sucet = polozky.reduce((a, p) => a + p.cena, 0), mesacne = r2(sucet * (1 - z)), m2 = polozky.reduce((a, p) => a + p.m2, 0);
    const rocne = obdobie === "rocne";
    return { polozky, sucet, zlava: z, mesacne, m2, naM2: m2 ? r2(mesacne / m2) : 0, obdobie: rocne ? "rocne" : "mesacne",
      platba: rocne ? r2(mesacne * MESIACE_ROCNE) : mesacne, // suma jednej platby
      mesacneEfektivne: rocne ? r2(mesacne * MESIACE_ROCNE / 12) : mesacne, usporaRok: rocne ? r2(mesacne * (12 - MESIACE_ROCNE)) : 0,
      platbaDph: dph(rocne ? mesacne * MESIACE_ROCNE : mesacne), platbaSDph: sDph(rocne ? mesacne * MESIACE_ROCNE : mesacne) }; // čo sa naozaj zaplatí
  }
  E.NEXUS_CENNIK = { BALIKY, balik, cenaFitka, zlavaSiet, vypocet, MESIACE_ROCNE, DPH, sDph, dph, BEZ_POPLATKOV };
})(typeof module !== "undefined" ? module.exports : window);
