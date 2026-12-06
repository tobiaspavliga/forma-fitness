/* ============================================================
   NEXUS – OVLÁDAČ TURNIKETU (ESP32, Arduino IDE)
   Čo robí:
   1) čítačka QR (UART, napr. GM861S / GM65) prečíta QR z appky člena → POST /api/turniket/kod
      → server overí podpis a permanentku → {"otvor":true} → relé na 0,5 s „stlačí“ vstup turniketu
   2) zároveň sa stále pýta servera GET /api/turniket/cakaj (long polling) – keď člen vstúpi
      cez QR pri pulte alebo NFC nálepku, server odpovie {"otvor":true} a turniket sa otvorí
   Zapojenie:
     čítačka QR: TX → GPIO16 (RX2), RX → GPIO17 (TX2), 5 V, GND (režim UART, 9600 Bd, „sense/continuous“)
     relé:       IN → GPIO26 (kontakt relé paralelne s tlačidlom / vstupom „OPEN“ riadiacej dosky turniketu)
     LED:        zelená GPIO25, červená GPIO27 (cez rezistor 220 Ω), voliteľne bzučiak GPIO33
   Knižnica: ArduinoJson 7 (Správca knižníc). Doska: „ESP32 Dev Module“ (alebo Olimex ESP32-POE-ISO pre kábel).
   ============================================================ */
#include <WiFi.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <ArduinoJson.h>

// ---- nastavenie (portál → Turnikety a vstup → Ovládač) ----
const char* WIFI_SSID = "nazov-wifi";
const char* WIFI_HESLO = "heslo-wifi";
const char* SERVER = "https://forma-fitness-kqlx.onrender.com"; // adresa servera NEXUS
const char* KLUC = "ID.KLUC";                                     // „id.kľúč“ turniketu z portálu
// koreňový certifikát servera (napr. ISRG Root X1 / GTS Root R1) – s ním ovládač overí, že hovorí so skutočným serverom.
// Prázdny = bez overenia (len na skúšanie – v ostrej prevádzke vždy vyplniť!)
const char* CA_CERT = "";

const int RELE = 26, LED_OK = 25, LED_NIE = 27, BZUCIAK = 33;
HardwareSerial Citacka(2);

// HTTPS požiadavka na server; vráti telo odpovede (alebo "" pri chybe)
String poziadavka(const char* cesta, const String& telo, int timeoutMs) {
  WiFiClientSecure tls;
  if (strlen(CA_CERT)) tls.setCACert(CA_CERT); else tls.setInsecure();
  HTTPClient http; http.setTimeout(timeoutMs);
  if (!http.begin(tls, String(SERVER) + cesta)) return "";
  http.addHeader("Authorization", String("Bearer ") + KLUC);
  http.addHeader("Content-Type", "application/json");
  int kod = telo.length() ? http.POST(telo) : http.GET();
  String odp = kod > 0 ? http.getString() : "";
  http.end();
  return odp;
}

// otvorenie turniketu = krátke zopnutie relé + zelená LED; odmietnutie = červená LED a dvojité pípnutie
void otvor() { digitalWrite(LED_OK, HIGH); digitalWrite(RELE, HIGH); tone(BZUCIAK, 2000, 120); delay(500); digitalWrite(RELE, LOW); delay(1000); digitalWrite(LED_OK, LOW); }
void odmietni() { digitalWrite(LED_NIE, HIGH); tone(BZUCIAK, 400, 150); delay(250); tone(BZUCIAK, 400, 150); delay(1200); digitalWrite(LED_NIE, LOW); }

// úloha na druhom jadre: čaká na príkaz „otvor“ zo servera (vstup cez appku – QR pri pulte / NFC)
void cakajUloha(void*) {
  for (;;) {
    if (WiFi.status() != WL_CONNECTED) { delay(1000); continue; }
    String odp = poziadavka("/api/turniket/cakaj", "", 30000); // server drží spojenie až 25 s
    JsonDocument d;
    if (odp.length() && !deserializeJson(d, odp) && d["otvor"] == true) { Serial.println("OTVOR (appka)"); otvor(); }
    else if (!odp.length()) delay(3000); // server nedostupný → chvíľu počkaj
  }
}

void setup() {
  Serial.begin(115200);
  Citacka.begin(9600, SERIAL_8N1, 16, 17);
  pinMode(RELE, OUTPUT); pinMode(LED_OK, OUTPUT); pinMode(LED_NIE, OUTPUT);
  WiFi.begin(WIFI_SSID, WIFI_HESLO);
  while (WiFi.status() != WL_CONNECTED) { delay(300); Serial.print("."); }
  Serial.println("\nWiFi OK: " + WiFi.localIP().toString());
  xTaskCreatePinnedToCore(cakajUloha, "cakaj", 12000, nullptr, 1, nullptr, 0);
}

// hlavná slučka: čítačka pošle text QR ukončený Enterom (CR/LF)
String riadok;
void loop() {
  while (Citacka.available()) {
    char ch = Citacka.read();
    if (ch == '\r' || ch == '\n') {
      if (riadok.length()) {
        Serial.println("QR: " + riadok);
        JsonDocument z; z["kod"] = riadok; String telo; serializeJson(z, telo);
        String odp = poziadavka("/api/turniket/kod", telo, 6000);
        JsonDocument d;
        if (odp.length() && !deserializeJson(d, odp) && d["otvor"] == true) otvor();
        else { Serial.println(String("Nepustený: ") + (const char*)(d["text"] | "server nedostupný")); odmietni(); }
        riadok = "";
      }
    } else if (riadok.length() < 120) riadok += ch;
  }
  delay(5);
}
