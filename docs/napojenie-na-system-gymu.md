# Napojenie NEXUS na turniket alebo systém fitka

Návod pre majiteľa fitka, servisného technika turniketu a dodávateľa systému. Stav k 22. 12. 2026.

> **Čo je vyskúšané a čo nie.** Server, appka, portál a simulátor turniketu sú otestované. Program pre dosku ESP32
> ešte nebežal na skutočnej doske a nič z toho zatiaľ nebolo pripojené k skutočnému turniketu.
> Prvé zapojenie preto rob ako skúšku mimo otváracích hodín, s technikom a so zapnutou recepciou.

## Ako to funguje

1. Člen má v appke NEXUS QR kód. Mení sa každých 10 sekúnd, platí najviac asi 20 sekúnd a len na jeden vstup.
2. Čítačka pri turnikete kód prečíta a pošle ho na server NEXUS.
3. Server overí, že kód patrí tomuto členovi, je čerstvý a ešte nebol použitý.
4. Turniket sa otvorí – buď o tom rozhodne NEXUS, alebo doterajší systém fitka.

## Ktorý spôsob vybrať

| | A) Rozhoduje NEXUS | D1) Systém fitka cez Wiegand | D2) Systém fitka cez internet (API) |
|---|---|---|---|
| Kde sú permanentky | v portáli NEXUS | v doterajšom systéme | v doterajšom systéme |
| Čo sa zapája | relé na vstup „OPEN“ turniketu | dva vodiče D0/D1 na vstup čítačky | nič, upraví sa softvér |
| Kto to spraví | technik turniketu | technik riadiacej jednotky | dodávateľ systému |
| Kedy | nové fitko, alebo prechod na NEXUS | systém má byť zachovaný a má voľný vstup čítačky Wiegand | dodávateľ je ochotný spolupracovať |

## Čo zistiť vo fitku

1. Značka a typ **turniketu** a jeho riadiacej dosky. Má vstup „OPEN“ / „tlačidlo recepcie“ (suchý kontakt)?
2. Značka a typ **QR čítačky** a ako posiela kód (UART/RS-232, USB, Wiegand, sieť). Prečíta QR z displeja a pošle **celý text** (asi 45 znakov)?
   Čítačka, ktorá posiela len krátke číslo, sa nedá použiť.
3. Názov **systému fitka** a kontakt na dodávateľa. Pri D1: má voľný vstup čítačky **Wiegand** 26 alebo 34 bitov?
4. Vie systém vyexportovať členov aj s **číslami kariet** (CSV/Excel)?
5. Je pri turnikete internet (najlepšie kábel) a zásuvka?
6. Ako sa turniket uvoľní pri **požiari a výpadku prúdu**?

## Príprava v portáli (všetky spôsoby)

1. **Turnikety a vstup → Pridať turniket.** Vyber, kto rozhoduje (NEXUS / Systém fitka), smer (Vstup / Odchod) a pri Wiegande počet bitov.
2. **Ovládač** → skopíruj adresu servera a kľúč. Každý turniket má svoj. Kľúč neposielaj verejne; keď unikne, vygeneruj nový.
3. Členov nahraj cez **Import**. Pri spôsobe D vyplň aj stĺpec **Číslo karty (systém fitka)**:
   `1234567`, alebo `123,45678` (kód zariadenia, číslo karty) – presne tak, ako ich vedie doterajší systém.
4. Telefón člena spáruj na recepcii: **Členovia → člen → Spárovať telefón**. Najprv over totožnosť. Kód platí 15 minút a raz.
   Ukradnutý telefón: **Zablokovať telefón** – prestane platiť hneď.

## A) Rozhoduje NEXUS (relé)

Doska ESP32 s relé sa pripojí medzi čítačku a turniket. Zapojenie, piny a nastavenie sú na začiatku súboru
`hardware/turniket-esp32/turniket-esp32.ino`. Relé ide **len** na bezpotenciálový vstup „OPEN“, paralelne k tlačidlu recepcie.

## D1) Rozhoduje systém fitka (Wiegand)

Tá istá doska sa pre riadiacu jednotku tvári ako čítačka kariet. NEXUS overí telefón a doska pošle **číslo karty člena**.
Jednotka rozhodne tak, ako keby priložil kartu. Zmena permanentky sa teda robí v doterajšom systéme.

- Vodiče D0/D1 pripájaj cez optočleny alebo tranzistory (ESP32 má 3,3 V, jednotka býva 5 V).
- Ak jednotka číslo nepozná, sedí zvyčajne zlý počet bitov (26/34) alebo iný tvar čísla.
- NEXUS nevie, či jednotka člena pustila. V histórii preto ostane „čaká na systém fitka“ a taký vstup sa **nepočíta do obsadenosti**.

## D2) Napojenie cez API (pre dodávateľa systému)

Všetky volania idú cez HTTPS s hlavičkou `Authorization: Bearer <kľúč turniketu>`. Kľúč patrí na server alebo do zariadenia, nikdy do webovej stránky.

### Overenie kódu

```http
POST /api/turniket/kod
Content-Type: application/json

{"kod":"F2:FIT-5ABBE2:NXS-71674-PS:179793339:j2lWPbuYoTqeTR2T"}
```

Text z čítačky pošli celý a bez úprav. Odpoveď pri turnikete v režime „Systém fitka“:

```json
{"otvor":true,"dovod":"OK","rezim":"system","id":"aB3xY9k","text":"Vitaj, Peter!","karta":"123,45678",
 "wiegand":{"bity":26,"hodnota":"8106606"},"clen":"NXS-71674-PS","obsadenost":12}
```

`otvor:true` tu znamená „telefón je overený“. Podľa `karta` nájdi člena u seba, skontroluj permanentku a rozhodni.
V režime „NEXUS“ je permanentka už overená a pole `karta` ani `wiegand` nepríde.

Odmietnutie má stav 200, `otvor:false`, `dovod` a `text` pre displej:

| `dovod` | Význam |
|---|---|
| `NEZNAMY_KOD` | nie je to QR z appky NEXUS |
| `STARA_APPKA` | člen má starú verziu appky |
| `INE_FITKO`, `NEZNAMY_CLEN` | kód patrí inam alebo člen neexistuje |
| `NESPAROVANY` | telefón nie je spárovaný alebo je zablokovaný |
| `VYPRSANY`, `POUZITY` | starý kód (napr. screenshot) alebo už použitý |
| `NEPLATNY_PODPIS` | sfalšovaný kód alebo starý telefón |
| `BEZ_PERMANENTKY`, `ZMRAZENA` | permanentka neplatí (len režim NEXUS) |
| `UZ_VNUTRI` | člen je už vo fitku (len režim NEXUS) |
| `BEZ_KARTY` | členovi chýba číslo karty (len režim Systém fitka) |
| `CHYBA` | chyba servera |

Stav `401` = zlý kľúč, `503` = server sa práve spúšťa (skús o chvíľu).
**Pravidlo:** pri inej odpovedi než 200 s `otvor:true`, pri chybe siete alebo po 5 sekundách nechaj zatvorené. Ten istý kód neposielaj znova – druhýkrát by bol `POUZITY`.

### Potvrdenie prechodu (odporúčané)

```http
POST /api/turniket/prechod

{"id":"aB3xY9k","presiel":true}
```

`id` je z predošlej odpovede. Pri `true` sa príchod započíta do návštev a obsadenosti, pri `false` sa v histórii ukáže ako odmietnutý systémom fitka.

### Otvorenie na diaľku (nepovinné)

`GET /api/turniket/cakaj` drží spojenie najviac 25 sekúnd a vráti `{"otvor":true,…}`, keď člen vstúpi cez tablet alebo NFC, alebo keď otvorí recepcia.
Po odpovedi hneď zavolaj znova. Nastav časový limit aspoň 30 sekúnd. V režime „Systém fitka“ príde aj `karta` a `wiegand`.

## Vyskúšanie bez turniketu

```
node scripts/turniket-sim.js <adresa servera> <kľúč turniketu>
```

Simulátor sa správa ako doska: vypíše OTVOR, ZATVORENÉ s dôvodom alebo Wiegand rámec.

### Skúška pred spustením

- [ ] platný kód otvorí a telefón ukáže výsledok
- [ ] ten istý kód druhýkrát neotvorí; screenshot starší ako pol minúty neotvorí
- [ ] člen bez permanentky neprejde
- [ ] zablokovaný telefón neprejde
- [ ] po vytiahnutí internetu ostane turniket zatvorený a recepcia ho vie otvoriť tlačidlom
- [ ] po výpadku prúdu sa ovládač sám pripojí
- [ ] núdzový východ funguje aj s odpojenou doskou

## Bezpečnosť osôb

Uvoľnenie turniketu pri požiari a núdzový východ musia fungovať **úplne bez NEXUS** – aj keď je doska vypnutá alebo pokazená.
Zapojenie musí schváliť servisný technik turniketu a technik požiarnej ochrany.

## Čo treba pred ostrou prevádzkou

- Server, ktorý **nezaspáva**. Bezplatný Render po nečinnosti zaspí a prvý člen by čakal aj vyše 10 sekúnd.
- Na serveri nastavený `SUPABASE_SERVICE_KEY`, inak sa údaje po reštarte stratia (`/api/health` musí ukazovať `"portalTrvale":true`).
- Nové verzie servera nasadzovať mimo otváracích hodín.
- Zmluva o spracúvaní osobných údajov medzi fitkom a prevádzkovateľom NEXUS a informácia členom.

## Čo systém nevyrieši

- Kto požičia kamarátovi **celý odomknutý telefón**, toho kód pustí. Pomôže jednoosobový turniket a recepcia.
- Kód poslaný naživo (videohovor) sa dá použiť do asi 20 sekúnd – ale len raz a pravý člen potom neprejde.
- Na iPhone sa screenshot nedá zakázať. Nevadí to, lebo kód rýchlo vyprší.
- **Bez internetu vo fitku** NEXUS nikoho nepustí. Vtedy otvára recepcia alebo doterajšie karty.
