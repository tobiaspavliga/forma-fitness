/* ============================================================
   NEXUS – OVLÁDAČ TURNIKETU (ESP32, Arduino IDE)
   Čo robí:
   1) čítačka QR (UART, napr. GM861S / GM65) prečíta kód → POST /api/turniket/kod → server rozhodne
   2) zároveň sa stále pýta servera GET /api/turniket/cakaj (long polling) – keď člen vstúpi
      cez QR pri pulte alebo NFC nálepku, server odpovie {"otvor":true} a turniket sa otvorí
   Režim vyberá SERVER svojou odpoveďou, ovládač netreba prehrávať:
     • bez "wiegand" → rozhoduje NEXUS, ovládač zopne relé
     • s "wiegand"   → rozhoduje riadiaca jednotka fitka, ovládač jej len pošle číslo karty (relé nezopne)
   Keď sa niečo pokazí (sieť, server, zlá odpoveď), ovládač NIČ neotvorí.

   REŽIM 1 – RELÉ (rozhoduje NEXUS)

     [čítačka QR]--UART-->[ESP32]--GPIO-->[modul relé]
                                            COM o----+---- vstup OPEN (tlačidlo) na doske turniketu
                                            NO  o----+---- GND / COM toho istého vstupu
                                         (tlačidlo na recepcii ostáva zapojené paralelne)

     Kontakt relé je suchý kontakt: ide IBA paralelne na tlačidlový vstup „OPEN“.
     Nikdy ho nezapájaj do sieťového napätia, napájania motora ani zámku na 230 V.

   REŽIM 2 – WIEGAND (rozhoduje systém fitka)

     [čítačka QR]--UART-->[ESP32] D0 --[R]-->|optočlen / tranzistor|-- D0  \
                                  D1 --[R]-->|optočlen / tranzistor|-- D1   > vstup čítačky na riadiacej
                                                              GND --- GND  /  jednotke fitka → turniket

     ESP32 má 3,3 V a vstupy čítačky bývajú 5 V: NIKDY nepripájaj GPIO priamo na D0/D1.
     Použi tranzistory s otvoreným kolektorom alebo optočleny. Tie signál otočia, preto je na pine
     ESP32 logika opačná (pozri WIEGAND_AKTIVNE).

   BEZPEČNOSŤ OSÔB (platí pre oba režimy)
     • Núdzový východ a uvoľnenie pri požiari (EPS) musia fungovať úplne BEZ tejto dosky – aj keď
       je vypnutá, pokazená alebo odpojená.
     • Zapojenie NO/NC aj celú montáž musí schváliť servisný technik turniketu a technik požiarnej ochrany.

   Piny (Wi-Fi, „ESP32 Dev Module“):
     čítačka QR: TX → GPIO16 (RX2), RX → GPIO17 (TX2), 5 V, GND (režim UART, 9600 Bd; výstup čítačky musí mať 3,3 V)
     relé IN → GPIO26, LED zelená GPIO25, červená GPIO27 (cez 220 Ω), bzučiak GPIO33 (voliteľný)
     Wiegand D0 → GPIO32, D1 → GPIO13
   Piny s káblom (#define KABEL, Olimex ESP32-POE-ISO s modulom WROOM) – GPIO17 a 25–27 tam používa Ethernet:
     čítačka QR: TX → GPIO36, RX → GPIO4; relé GPIO32; LED zelená GPIO33, červená GPIO13; bzučiak GPIO14
     Wiegand D0 → GPIO16, D1 → GPIO5       (pred zapojením over podľa schémy svojej dosky)
   Pri štarte ESP32 sú piny chvíľu „vo vzduchu“ – na vstup relé daj rezistor 10 kΩ do neaktívnej úrovne.

   Knižnica: ArduinoJson 7 (Správca knižníc). Arduino-ESP32 2.x alebo 3.x.
   ============================================================ */

// #define KABEL              // odkomentuj pre Ethernet (Olimex ESP32-POE-ISO), inak Wi-Fi
// #define LEN_NA_SKUSANIE    // LEN na stole: dovolí bežať bez certifikátu (server cez http://). V ostrej prevádzke NIKDY!

#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>
#include <time.h>
#include <esp_task_wdt.h>
#include <driver/gpio.h>
#ifdef KABEL
#include <ETH.h>
#endif

// ---- nastavenie (portál → Turnikety a vstup → Ovládač) ----
const char* WIFI_SSID = "nazov-wifi";
const char* WIFI_HESLO = "heslo-wifi";
const char* SERVER = "https://forma-fitness-kqlx.onrender.com"; // adresa servera NEXUS
const char* KLUC = "ID.KLUC";                                     // „id.kľúč“ turniketu z portálu

/* Koreňový certifikát servera – bez neho ovládač nepobeží. Ako ho získať:
     1) otvor adresu servera v prehliadači → zámok → Certifikát → karta s cestou / reťazcom certifikátov
     2) vyber NAJVYŠŠÍ (koreňový) certifikát a exportuj ho vo formáte Base64 / PEM
     3) otvor súbor v poznámkovom bloku a vlož celý text (aj riadky BEGIN a END) sem:
          const char* CA_CERT = R"CERT(
          -----BEGIN CERTIFICATE-----
          ...
          -----END CERTIFICATE-----
          )CERT";
   Dá sa vložiť aj viac certifikátov za sebou (ak hosting mení vydavateľa). Sleduj dátum platnosti. */
const char* CA_CERT = "";

// ---- relé a Wiegand ----
const int RELE_AKTIVNE = HIGH;        // úroveň, pri ktorej je relé zopnuté (veľa modulov má LOW)
const int RELE_KLUD = RELE_AKTIVNE == HIGH ? LOW : HIGH;
const uint32_t IMPULZ_MS = 500;       // ako dlho relé „drží tlačidlo“
const int WIEGAND_AKTIVNE = HIGH;     // HIGH na pine = tranzistor zopne a stiahne linku D0/D1 na nulu
const int WIEGAND_KLUD = WIEGAND_AKTIVNE == HIGH ? LOW : HIGH;

#ifdef KABEL
const int CITACKA_RX = 36, CITACKA_TX = 4;
const int RELE = 32, LED_OK = 33, LED_NIE = 13, BZUCIAK = 14;
const int WIEGAND_D0 = 16, WIEGAND_D1 = 5;
#else
const int CITACKA_RX = 16, CITACKA_TX = 17;
const int RELE = 26, LED_OK = 25, LED_NIE = 27, BZUCIAK = 33;
const int WIEGAND_D0 = 32, WIEGAND_D1 = 13;
#endif

// ---- časovanie a limity ----
const int WDT_S = 90;                 // watchdog; musí byť dlhší ako long polling (30 s) aj s pripájaním
const int CAKAJ_TIMEOUT_MS = 30000;   // server drží spojenie až 25 s
const int KOD_TIMEOUT_MS = 5000;
const size_t MAX_KOD = 200;
const uint32_t TICHO_MS = 60;         // čítačka bez Enteru: po takom tichu je kód celý
const uint32_t OPAKOVANIE_MS = 5000;  // ten istý kód v tomto čase ignorujeme

// spojenie so serverom – každá úloha má vlastné, aby sa dalo znova použiť
struct Spojenie {
  WiFiClientSecure tls;
  WiFiClient obycajne;               // len pre LEN_NA_SKUSANIE (http://)
  HTTPClient http;
};
Spojenie spKod, spCakaj;

HardwareSerial Citacka(2);
SemaphoreHandle_t zamokVystupu;       // relé a Wiegand smie naraz používať len jedna úloha
portMUX_TYPE zamokImpulzu = portMUX_INITIALIZER_UNLOCKED;
volatile uint32_t ledOkDo = 0, ledNieDo = 0;

// nastaví výstup tak, aby ani na okamih neskočil do aktívnej úrovne
void vystup(int pin, int klud) {
  gpio_set_level((gpio_num_t)pin, klud); // úroveň ešte pred zapnutím výstupu
  pinMode(pin, OUTPUT);
  digitalWrite(pin, klud);
}

// ---- svetlá a pípanie ----
void signalOk() { ledNieDo = 0; digitalWrite(LED_NIE, LOW); digitalWrite(LED_OK, HIGH); ledOkDo = millis() + 1500; tone(BZUCIAK, 2000, 120); }
void signalNie() { digitalWrite(LED_NIE, HIGH); ledNieDo = millis() + 1500; tone(BZUCIAK, 400, 150); delay(250); tone(BZUCIAK, 400, 150); }
void zhasniLed() {
  if (ledOkDo && (int32_t)(millis() - ledOkDo) >= 0) { digitalWrite(LED_OK, LOW); ledOkDo = 0; }
  if (ledNieDo && (int32_t)(millis() - ledNieDo) >= 0) { digitalWrite(LED_NIE, LOW); ledNieDo = 0; }
}

// ---- Wiegand 26 / 34 bitov: [párna parita prvej polovice][údaje][nepárna parita druhej polovice] ----
uint64_t wiegandRamec(int bity, uint32_t hodnota) {
  int n = bity - 2, pol = n / 2;
  uint32_t horna = hodnota >> pol;
  uint32_t dolna = hodnota & ((1UL << pol) - 1);
  uint64_t parna = __builtin_popcount(horna) & 1;
  uint64_t neparna = (__builtin_popcount(dolna) & 1) ^ 1;
  return (parna << (bity - 1)) | ((uint64_t)hodnota << 1) | neparna;
}

void wiegandPosli(int bity, uint32_t hodnota) {
  uint64_t r = wiegandRamec(bity, hodnota);
  for (int i = bity - 1; i >= 0; i--) {
    int pin = ((r >> i) & 1) ? WIEGAND_D1 : WIEGAND_D0;
    portENTER_CRITICAL(&zamokImpulzu);   // impulz 50 µs nesmie nič natiahnuť
    digitalWrite(pin, WIEGAND_AKTIVNE);
    delayMicroseconds(50);
    digitalWrite(pin, WIEGAND_KLUD);
    portEXIT_CRITICAL(&zamokImpulzu);
    delayMicroseconds(1950);             // perióda 2 ms
  }
}

// JEDINÉ miesto, kde sa hýbe relé a Wiegand. bity = 0 → relé, inak číslo pre systém fitka.
void pusti(int bity, uint32_t hodnota) {
  if (xSemaphoreTake(zamokVystupu, pdMS_TO_TICKS(3000)) != pdTRUE) return;
  signalOk();
  if (bity == 0) {
    digitalWrite(RELE, RELE_AKTIVNE);
    delay(IMPULZ_MS);
    digitalWrite(RELE, RELE_KLUD);
  } else {
    wiegandPosli(bity, hodnota);
  }
  delay(200); // medzera pred ďalším impulzom / rámcom
  xSemaphoreGive(zamokVystupu);
}

// text čísla → uint32; vráti false, ak to nie je číslo alebo sa nezmestí do rámca
bool citajCislo(const char* s, int bity, uint32_t& cislo) {
  if (bity != 26 && bity != 34) return false;
  uint64_t strop = bity == 26 ? 0xFFFFFFULL : 0xFFFFFFFFULL, v = 0;
  if (!*s) return false;
  for (; *s; s++) {
    if (*s < '0' || *s > '9') return false;
    v = v * 10 + (*s - '0');
    if (v > strop) return false;
  }
  cislo = (uint32_t)v;
  return true;
}

// spracuje odpoveď servera (HTTP 200); na serial ide len výsledok a dôvod, nikdy nie kód ani kľúč
void rozhodni(const String& odpoved, bool oznamOdmietnutie) {
  JsonDocument d;
  if (deserializeJson(d, odpoved) || !d["otvor"].is<bool>()) {
    Serial.println("ZATVORENÉ (zlá odpoveď servera)");
    signalNie();
    return;
  }
  const char* dovod = d["dovod"] | "";
  if (!d["otvor"].as<bool>()) {
    if (oznamOdmietnutie) { Serial.println(String("ZATVORENÉ ") + dovod); signalNie(); }
    return;
  }
  if (d["wiegand"].isNull()) {
    Serial.println(String("OTVOR (relé) ") + dovod);
    pusti(0, 0);
    return;
  }
  int bity = d["wiegand"]["bity"] | 0;
  const char* text = d["wiegand"]["hodnota"] | "";
  uint32_t cislo = 0;
  if (!citajCislo(text, bity, cislo)) {
    Serial.println("ZATVORENÉ (zlé číslo pre Wiegand)");
    signalNie();
    return;
  }
  Serial.println(String("POSLANÉ systému fitka (Wiegand) ") + dovod);
  pusti(bity, cislo);
}

// ---- sieť ----
bool sietOk() {
#ifdef KABEL
  return ETH.linkUp() && (uint32_t)ETH.localIP() != 0;
#else
  return WiFi.status() == WL_CONNECTED;
#endif
}
bool casOk() { return time(nullptr) > 1700000000; } // bez správneho času sa certifikát nedá overiť
bool jeHttps() { return String(SERVER).startsWith("https://"); }

void sietStart() {
#ifdef KABEL
  // Olimex ESP32-POE-ISO: LAN8720, adresa 0, napájanie GPIO12, MDC 23, MDIO 18, hodiny z GPIO17
#if ESP_ARDUINO_VERSION >= ESP_ARDUINO_VERSION_VAL(3, 0, 0)
  ETH.begin(ETH_PHY_LAN8720, 0, 23, 18, 12, ETH_CLOCK_GPIO17_OUT);
#else
  ETH.begin(0, 12, 23, 18, ETH_PHY_LAN8720, ETH_CLOCK_GPIO17_OUT);
#endif
#else
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.setSleep(false);
  WiFi.begin(WIFI_SSID, WIFI_HESLO);
#endif
  configTime(0, 0, "pool.ntp.org", "time.google.com", "time.cloudflare.com");
}

// hlási zmeny stavu siete a po dlhšom výpadku skúsi Wi-Fi pripojiť odznova
void sietStrazi() {
  static bool bola = false;
  static uint32_t od = 0;
  bool je = sietOk();
  if (je != bola) { bola = je; od = millis(); Serial.println(je ? "Sieť OK" : "Sieť vypadla"); }
#ifndef KABEL
  if (!je && millis() - od > 30000) { od = millis(); WiFi.disconnect(); WiFi.begin(WIFI_SSID, WIFI_HESLO); }
#endif
}

// požiadavka na server; vráti HTTP kód (záporný pri chybe spojenia), telo dá do odpoved
int poziadavka(Spojenie& s, const char* cesta, const String& telo, int timeoutMs, String& odpoved) {
  odpoved = "";
  if (!sietOk() || (jeHttps() && !casOk())) return -1;
  WiFiClient& klient = jeHttps() ? (WiFiClient&)s.tls : s.obycajne;
  int kod = -1;
  for (int pokus = 0; pokus < 2; pokus++) {
    esp_task_wdt_reset();
    bool stare = klient.connected(); // spojenie z minulej požiadavky
    s.http.setReuse(true);
    s.http.setConnectTimeout(5000);
    s.http.setTimeout(timeoutMs);
    if (!s.http.begin(klient, String(SERVER) + cesta)) return -1;
    s.http.addHeader("Authorization", String("Bearer ") + KLUC);
    s.http.addHeader("Content-Type", "application/json");
    kod = telo.length() ? s.http.POST(telo) : s.http.GET();
    if (kod == 200) odpoved = s.http.getString();
    s.http.end();
    if (kod != 200) klient.stop();
    // server medzitým zavrel staré spojenie → raz to skús s novým
    if (!(stare && (kod == HTTPC_ERROR_SEND_HEADER_FAILED || kod == HTTPC_ERROR_SEND_PAYLOAD_FAILED ||
                    kod == HTTPC_ERROR_NOT_CONNECTED || kod == HTTPC_ERROR_CONNECTION_LOST))) break;
  }
  return kod;
}

void vypisChybu(int kod) {
  if (kod == 401) Serial.println("Server: neznámy turniket alebo zlý kľúč");
  else if (kod == 503) Serial.println("Server ešte štartuje");
  else Serial.println(String("Server nedostupný (") + kod + ")");
}

// úloha na druhom jadre: čaká na príkaz „otvor“ zo servera (vstup cez appku – QR pri pulte / NFC)
void cakajUloha(void*) {
  esp_task_wdt_add(NULL);
  for (;;) {
    esp_task_wdt_reset();
    if (!sietOk() || (jeHttps() && !casOk())) { delay(1000); continue; }
    String odpoved;
    int kod = poziadavka(spCakaj, "/api/turniket/cakaj", "", CAKAJ_TIMEOUT_MS, odpoved);
    if (kod == 200) { rozhodni(odpoved, false); delay(100); } // {"otvor":false} = nič sa nedeje
    else { vypisChybu(kod); delay(kod == 401 ? 15000 : 3000); }
  }
}

void watchdogStart() {
#if ESP_ARDUINO_VERSION >= ESP_ARDUINO_VERSION_VAL(3, 0, 0)
  esp_task_wdt_config_t cfg = { .timeout_ms = WDT_S * 1000, .idle_core_mask = 0, .trigger_panic = true };
  if (esp_task_wdt_reconfigure(&cfg) != ESP_OK) esp_task_wdt_init(&cfg);
#else
  esp_task_wdt_init(WDT_S, true);
#endif
  esp_task_wdt_add(NULL); // hlavná slučka
}

// bez certifikátu alebo bez https ovládač nepracuje – bliká červená a píše prečo
void skontrolujNastavenie() {
#ifdef LEN_NA_SKUSANIE
  Serial.println("POZOR: režim LEN NA SKÚŠANIE – nepoužívaj pri skutočnom vstupe!");
#else
  while (!strlen(CA_CERT) || !jeHttps()) {
    Serial.println("STOJÍM: vyplň CA_CERT (koreňový certifikát servera) a adresu servera s https://");
    digitalWrite(LED_NIE, HIGH); delay(500);
    digitalWrite(LED_NIE, LOW); delay(1500);
  }
#endif
}

void setup() {
  // najprv výstupy do pokoja – turniket ostáva zatvorený
  vystup(RELE, RELE_KLUD);
  vystup(WIEGAND_D0, WIEGAND_KLUD);
  vystup(WIEGAND_D1, WIEGAND_KLUD);
  vystup(LED_OK, LOW);
  vystup(LED_NIE, LOW);
  Serial.begin(115200);
  skontrolujNastavenie();

  Citacka.begin(9600, SERIAL_8N1, CITACKA_RX, CITACKA_TX);
  zamokVystupu = xSemaphoreCreateMutex();
  spKod.tls.setCACert(CA_CERT);  spKod.tls.setHandshakeTimeout(10);
  spCakaj.tls.setCACert(CA_CERT); spCakaj.tls.setHandshakeTimeout(10);
  sietStart(); // nečaká – pripojenie dobehne na pozadí
  watchdogStart();
  xTaskCreatePinnedToCore(cakajUloha, "cakaj", 12000, nullptr, 1, nullptr, 0);
}

// ---- čítačka ----
char riadok[MAX_KOD + 1];
size_t dlzka = 0;
bool pridlhy = false;
uint32_t poslednyZnak = 0;
char minulyKod[MAX_KOD + 1] = "";
uint32_t minulyCas = 0;

// zahodí všetko, čo čítačka poslala počas spracovania (aj rozbehnutý riadok)
void zahodVstup() {
  uint32_t start = millis(), ticho = millis();
  while (millis() - ticho < TICHO_MS && millis() - start < 1000) {
    while (Citacka.available()) { Citacka.read(); ticho = millis(); }
    delay(2);
  }
  dlzka = 0; pridlhy = false;
}

void spracujKod() {
  riadok[dlzka] = 0;
  bool zly = pridlhy || dlzka == 0;
  dlzka = 0; pridlhy = false;
  if (zly) return; // príliš dlhý riadok zahadzujeme celý
  // čítačka v nepretržitom režime posiela ten istý kód dookola
  if (!strcmp(riadok, minulyKod) && millis() - minulyCas < OPAKOVANIE_MS) { minulyCas = millis(); return; }
  strcpy(minulyKod, riadok);

  JsonDocument z; z["kod"] = (const char*)riadok;
  String telo, odpoved;
  serializeJson(z, telo);
  int kod = poziadavka(spKod, "/api/turniket/kod", telo, KOD_TIMEOUT_MS, odpoved);
  if (kod == 200) rozhodni(odpoved, true);
  else { vypisChybu(kod); signalNie(); }
  minulyCas = millis();
  zahodVstup();
}

// hlavná slučka: čítačka pošle text kódu, väčšinou ukončený Enterom (CR/LF)
void loop() {
  esp_task_wdt_reset();
  sietStrazi();
  zhasniLed();
  while (Citacka.available()) {
    char ch = Citacka.read();
    poslednyZnak = millis();
    if (ch == '\r' || ch == '\n') spracujKod();
    else if (dlzka < MAX_KOD) riadok[dlzka++] = ch;
    else pridlhy = true;
  }
  if ((dlzka || pridlhy) && !Citacka.available() && millis() - poslednyZnak >= TICHO_MS) spracujKod(); // čítačka bez Enteru
  delay(5);
}
