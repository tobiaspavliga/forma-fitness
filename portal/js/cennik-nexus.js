/* ============================================================
   CENNÍK PREDPLATNÉHO NEXUS – koľko platí fitko nám za portál + appku pre členov
   Rovnaký výpočet používa webstránka (kalkulačka) aj server (platba) – jeden súbor, žiadne rozdiely.
   Cena jedného fitka = základ + NÁVŠTEVNOSŤ s klesajúcou sadzbou (nie plocha ani počet členov):
     návštevnosť = priemerný počet ľudí, ktorí prídu do fitka za deň (vstupy)
     cena = 19 € + 5 × (ľudí denne)^0,6  → kam chodí viac ľudí, platí viac, ale za 1 návštevu menej
     (50 ľudí denne ≈ 71 €, 150 ≈ 120 €, 400 ≈ 201 €, 1 000 ≈ 334 € mesačne)
   Pri registrácii fitko návštevnosť odhadne. Keď používa turniket NEXUS, server pri každej platbe
   vezme skutočný priemer vstupov za posledných 28 dní (server/portal-firma.js navstevnost) –
   keď chodí menej ľudí (napr. v lete), fitko platí menej.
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
    // od – do = priemerný počet ľudí za deň
    { id: "start", n: "Štart", od: 0, do: 80, popis: "Menšie fitko alebo štúdio" },
    { id: "standard", n: "Štandard", od: 80, do: 250, popis: "Bežné fitko v meste" },
    { id: "profi", n: "Profi", od: 250, do: 600, popis: "Veľké fitko s viacerými zónami" },
    { id: "max", n: "Max", od: 600, do: Infinity, popis: "Fitness centrum alebo wellness" }
  ];
  const r2 = x => Math.round(x * 100) / 100;
  const NAV_MIN = 20;          // menej ako 20 ľudí denne sa počíta ako 20 (najnižšia cena)
  const DNI_MESIAC = 30;       // na prepočet „koľko stojí 1 návšteva“
  const balik = nav => BALIKY.find(b => nav <= b.do) || BALIKY[3];
  const cenaFitka = nav => Math.round(19 + 5 * Math.pow(Math.max(NAV_MIN, +nav || 0), 0.6)); // mesačne za 1 fitko
  const naNavstevu = (cena, nav) => Math.round(cena / (Math.max(1, +nav || 0) * DNI_MESIAC) * 1e4) / 1e4; // € za 1 návštevu (vstup)
  const zlavaSiet = n => n >= 10 ? 0.2 : n >= 4 ? 0.15 : n >= 2 ? 0.1 : 0;
  const MESIACE_ROCNE = 10; // pri ročnej platbe sa platí 10 mesiacov
  const DPH = 0.23;          // sadzba DPH (SR) – ak by prevádzkovateľ nebol platiteľ DPH, nastaví sa 0
  const sDph = x => r2(x * (1 + DPH)), dph = x => r2(x * DPH);
  // čo sa NEPLATÍ – zobrazuje web aj registrácia
  const BEZ_POPLATKOV = ["Bez poplatku za zriadenie", "Bez poplatku za počet registrovaných členov – platíte len za ľudí, ktorí naozaj chodia", "Bez poplatku za import starej databázy", "Bez poplatku za zrušenie – zrušíte jedným klikom", "Bez viazanosti pri mesačnej platbe"];
  // výpočet pre zoznam fitiek [{nav}] (nav = ľudí za deň) a obdobie "mesacne" | "rocne"
  function vypocet(fitka, obdobie) {
    const F = (fitka || []).filter(f => +f.nav > 0), z = zlavaSiet(F.length);
    const polozky = F.map(f => ({ nav: Math.round(+f.nav), balik: balik(+f.nav).n, cena: cenaFitka(f.nav) }));
    const sucet = polozky.reduce((a, p) => a + p.cena, 0), mesacne = r2(sucet * (1 - z)), nav = polozky.reduce((a, p) => a + p.nav, 0);
    const rocne = obdobie === "rocne";
    return { polozky, sucet, zlava: z, mesacne, nav, naNavstevu: nav ? naNavstevu(mesacne, nav) : 0, obdobie: rocne ? "rocne" : "mesacne",
      platba: rocne ? r2(mesacne * MESIACE_ROCNE) : mesacne, // suma jednej platby
      mesacneEfektivne: rocne ? r2(mesacne * MESIACE_ROCNE / 12) : mesacne, usporaRok: rocne ? r2(mesacne * (12 - MESIACE_ROCNE)) : 0,
      platbaDph: dph(rocne ? mesacne * MESIACE_ROCNE : mesacne), platbaSDph: sDph(rocne ? mesacne * MESIACE_ROCNE : mesacne) }; // čo sa naozaj zaplatí
  }
  E.NEXUS_CENNIK = { BALIKY, balik, cenaFitka, naNavstevu, NAV_MIN, DNI_MESIAC, zlavaSiet, vypocet, MESIACE_ROCNE, DPH, sDph, dph, BEZ_POPLATKOV };
})(typeof module !== "undefined" ? module.exports : window);
