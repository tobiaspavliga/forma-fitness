# Vstup do fitka cez QR a NFC – ako to reálne funguje

Stav k 22. 12. 2026. Porovnanie možností; samotné zapojenie je v [napojenie-na-system-gymu.md](napojenie-na-system-gymu.md).

## TL;DR

| Spôsob | Funguje na iPhone | Funguje na Androide | Dá sa skopírovať / oklamať? | Odporúčanie |
|---|---|---|---|---|
| **A) Rotujúci QR v appke → čítačka na turnikete** | áno | áno | screenshot nefunguje (kód sa mení každých 10 s, každý kód sa dá použiť len raz) | **hlavný spôsob – nasadiť hneď** |
| **B) Appka naskenuje QR fitka na pulte** | áno | áno | vytlačený kód sa dá odfotiť → treba **tablet s meniacim sa kódom** | doplnok (recepcia, druhý vchod) |
| **C) Telefón priložený k NFC nálepke (NTAG 424 DNA)** | áno (Core NFC) | áno | nálepku nejde naklonovať (kryptografia + počítadlo) | doplnok – „ťuk a vojdi“ |
| D) Telefón sa správa ako karta (HCE) – priložíš k čítačke ako bankovú kartu | len v EHP a len so **súhlasom Apple** | áno, zadarmo | – | dnes nereálne pre iPhone |
| E) Permanentka v Apple / Google Wallet s NFC | áno | áno | – | potrebné schválenie Apple/Google + špeciálne čítačky (VAS / Smart Tap) |

**Krátko:** QR z appky na existujúcej čítačke je najlacnejší a dostatočne bezpečný spôsob. NFC „ako s kartou“ na iPhone bežné fitko reálne nezíska. NFC sa ale dá urobiť opačne – **telefón číta nálepku pri vchode** – a to funguje na iPhone aj Androide a nálepka sa nedá skopírovať.

## Ako to robia iní

- **Basic-Fit** – osobný QR kód v appke, ktorý sa neustále obnovuje. Screenshot preto nefunguje a kód funguje vždy len na jednom telefóne. Zdroj: <https://www.basic-fit.com/en-be/qrcode>
- **PureGym** – osobný QR kód v appke na vstup, tiež obnovovaný. Zdroj: <https://www.puregym.com/us/puregym-us-app>, <https://apps.apple.com/gb/app/id588860938>
- Spoločné: **appka ukáže kód → čítačka na turnikete → server rozhodne**. Kód nie je uložený v čítačke, je podpísaný a časovo obmedzený. Presne to robí NEXUS v režime A.

## A) QR z appky → čítačka na turnikete (hlavný spôsob)

Čo je už v kóde (`src/vstup.js`, `server/vstup.js`, `hardware/turniket-esp32/`):

1. Člen dostane od servera raz **tajný kľúč** – až keď je prihlásený a recepcia mu spáruje telefón jednorazovým kódom. Kľúč je len v jeho telefóne a na serveri, portál ho neukazuje.
2. Appka ukazuje QR `F2:<fitko>:<kód člena>:<okno>:<podpis>`. Podpis = HMAC-SHA256(kľúč, fitko + kód + 10-sekundové okno), takže **kód sa mení každých 10 s** a platí najviac asi 20 s.
3. Čítačka na turnikete pošle text kódu ovládaču (ESP32), ten na server. Server overí podpis, čas, platnosť permanentky a že **toto okno ešte nebolo použité** (jedno okno = jeden vstup). Ak je všetko v poriadku → otvor.

Čo to rieši: screenshot ani preposlaný kód nefunguje (asi po 20 sekundách je neplatný a použitý kód sa nedá zopakovať), nikto si nevyrobí cudzí kód bez kľúča.

**Čo treba overiť s M GYM:** akú čítačku pri turnikete majú a čo s prečítaným kódom robí dnes. Typicky je to čítačka, ktorá kód pošle ako text (USB „klávesnica“ alebo UART/Wiegand) do riadiacej jednotky turniketu. Sú dve možnosti:
- **rozhoduje NEXUS:** medzi čítačku a turniket sa dá ovládač ESP32, ktorý kód pošle na server a pri „OK“ zopne relé,
- **rozhoduje ich systém:** NEXUS overí telefón a odovzdá číslo karty člena – cez Wiegand alebo API.

## B) Appka naskenuje QR na pulte

Pre miesta bez čítačky (recepcia, bočný vchod). Člen v appke ťukne **„📷 QR pri vstupe“** a naskenuje kód fitka.

- **Vytlačený QR na papieri sa nedá zabezpečiť** – niekto ho odfotí a „vstupuje“ z domu. Preto u nás vytlačený kód ide zapnúť len výnimočne (`t.tlac`).
- Správne riešenie: **tablet na pulte s meniacim sa kódom** (portál → Turnikety → zobraziť QR). Kód `FT1` je podpísaný kľúčom turniketu a mení sa každých 30 s, takže fotka nefunguje.
- Server zároveň overí podpis člena (rovnaký kľúč ako v A), takže nikto nevojde „za iného“.

## C) NFC – telefón priložený k nálepke

Toto je **NFC, ktoré reálne funguje aj na iPhone**: telefón **číta** nálepku (to Apple povoľuje cez Core NFC odjakživa), nie sa tvári ako karta.

- Pri vchode je nálepka **NTAG 424 DNA** (cca 1 – 3 € za kus). Pri každom priložení vygeneruje odkaz s **počítadlom a kryptografickým podpisom** (SUN, AES-CMAC). Kľúč z nálepky sa nedá prečítať, takže ju **nejde naklonovať** a starý odkaz nefunguje druhýkrát.
- Telefón otvorí appku (Android) alebo odkaz (iPhone), appka pridá podpis člena a server otvorí turniket.
- Lacné obyčajné nálepky (NTAG 213/215) sa dajú skopírovať za pár sekúnd – **na vstup nepoužívať**.

## D) Telefón ako karta (HCE) – prečo nie teraz

- **Android:** aplikácia môže emulovať kartu (HCE) zadarmo. Funguje s čítačkami kariet (ISO 14443).
- **iPhone:** od iOS 17.4 Apple v EHP povoľuje NFC transakcie aplikácií tretích strán, **ale len s osobitným oprávnením od Apple** (zmluva, poplatky, bezpečnostné požiadavky). Apple uvádza aj firemné preukazy a členstvá, ale schválenie pre malé fitko nie je isté a proces je dlhý. Zdroje: <https://developer.apple.com/support/hce-transactions-in-apps>, <https://developer.apple.com/kr/support/nfc-se-platform/>
- Turniket by navyše potreboval čítačku, ktorá s takou „kartou“ vie komunikovať.

→ Riešenie, ktoré funguje len na Androide, pre fitko nestačí. Odporúčame **A + C**.

## E) Apple / Google Wallet s NFC

Wallet permanentka, ktorú stačí priložiť (ako lístky do kina či kartičky obchodov), vyžaduje:
- **Apple:** NFC certifikát pre Wallet passy (Apple ho schvaľuje individuálne) a čítačku s podporou **Apple VAS**,
- **Google:** Smart Tap a čítačku s jeho podporou.

Je to riešenie pre veľké siete (Basic-Fit, hotely, štadióny). Pre M GYM teraz nedáva zmysel. Obyčajný Wallet pass **s QR** (bez NFC) sa dá urobiť bez schvaľovania – možné neskoršie rozšírenie.

## Dá sa to urobiť „neoklamateľné“?

Úprimne: **úplne nie – a to neplatí pre žiadne fitko.** Kryptografia zabráni kopírovaniu (screenshot, naklonovaná nálepka, preposlaný kód) a zopakovaniu starého kódu. Nevie však overiť, **kto drží telefón**. Ak člen požičia kamarátovi celý telefón aj s appkou, kryptografia to nezistí – rovnako ako pri kartičke.

Čo to rieši v praxi (od najúčinnejšieho):

1. **Jednoosobový turniket** (otočný, nie krídlový) – proti prechádzaniu dvoch ľudí naraz (najčastejší podvod).
2. **Anti-passback** – **už funguje** (90 minút alebo do odchodu): po vstupe sa tým istým členstvom nedá vojsť znova, kým neodíde.
3. **Jeden telefón na účet** – **už funguje:** server vydá kľúč len raz, druhý telefón ho nedostane. Nový telefón = recepcia klikne „Spárovať telefón“ a starý prestane platiť (Basic-Fit to robí podobne).
4. **Odomknutie appky Face ID / odtlačkom** pred zobrazením kódu – požičaný odomknutý telefón stále funguje, ale „pošli mi to cez správu“ už nie.
5. **Fotka člena na recepcii** – pri vstupe sa na tablete recepcie ukáže fotka toho, komu kód patrí. Recepčná vidí, či sedí.
6. **História odmietnutých pokusov v portáli** – **už funguje:** vypršané, použité aj sfalšované kódy s časom a dôvodom.

S kombináciou **A + C + body 1 – 5** je podvádzanie ťažšie ako pri dnešných kartičkách a takmer nemožné bez fyzického požičania telefónu.

## Ďalšie kroky

1. Zistiť typ QR čítačky a turniketu v M GYM (značka, kam posiela prečítaný kód).
2. Zapojiť ovládač alebo napojiť ich systém podľa [napojenie-na-system-gymu.md](napojenie-na-system-gymu.md) – najprv cez `scripts/turniket-sim.js`.
3. Tablet na pulte s rotujúcim kódom namiesto vytlačeného QR.
4. Voliteľne: 1 – 2 nálepky NTAG 424 DNA pri vchode (návod na nahratie je v portáli → Turnikety a vstup).
5. Doplniť: Face ID pred zobrazením QR, fotku člena na tablete recepcie (zatiaľ nie je hotové).
