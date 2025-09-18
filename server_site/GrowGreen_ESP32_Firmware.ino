// === ESP32 ===
// Sensors + WhatsApp + Auto logic + UART commands to UNO + WebSocket (send NPK + states + environment)
// Non-blocking loop (no delay), heartbeat enabled.

#include <WiFi.h>
#include <WebSocketsClient.h>
#include <ArduinoJson.h>
#include <ThingESP.h>
#include <DHT.h>

// ===== WiFi =====
const char* ssid     = "realme 9";
const char* password = "12345678910";

// ===== WebSocket (backend) =====
// TIP: Prefer your PC's LAN IP (192.168.x.x or 10.x.x.x). 172.17.* is a Docker/WSL subnet.
// It looks connected in your log, but using a LAN IP is safer across networks.
const char* websocket_host = "172.17.114.119";
const uint16_t websocket_port = 5000;
const char* websocket_path = "/";

WebSocketsClient webSocket;

// ===== ThingESP (WhatsApp) =====
ThingESP32 thing("fardin10", "growgreen", "rakibfardin");

// ===== Pins (as you gave) =====
#define LDR_PIN     34
#define LED1_PIN    18
#define DHT_PIN     19
#define LED2_PIN     4
#define GAS_PIN     35
#define SOIL_PIN    33
#define SERVO_PIN   27   // not used here (servo is on UNO), kept for mapping
#define SOLAR_PIN   32

#define UNO_RX 16   // ESP32 RX2  <- UNO TX via divider
#define UNO_TX 17   // ESP32 TX2  -> UNO RX

// ===== DHT =====
#define DHTTYPE DHT21
DHT dht(DHT_PIN, DHTTYPE);

// ===== Simple thresholds =====
const float TEMP_ON_C   = 28.0;   // fan ON
const float TEMP_OFF_C  = 26.0;   // fan OFF
const float HUM_ON_PCT  = 80.0;   // fan ON
const float HUM_OFF_PCT = 75.0;   // fan OFF

const int   GAS_OPEN_RAW  = 2000; // window OPEN
const int   GAS_CLOSE_RAW = 1800; // window CLOSE

const int   SOIL_DRY_ON   = 60;   // pump ON when >= 60% dry (0=wet,100=dry)

// Light % (0=bright, 100=dark)
const int   LIGHT_BOTH_ON = 70;   // both leds ON
const int   LIGHT_ONE_ON  = 50;   // led1 ON only

// ===== ADC helpers =====
const float ADC_VREF = 3.3f;
const int   ADC_MAX  = 4095;
static float adcToV(int a){ return (a * ADC_VREF) / (float)ADC_MAX; }

// Solar divider (adjust to your resistors if different)
const float R1_SOLAR = 30000.0f;
const float R2_SOLAR =  7500.0f;
static float solarVFromADC(int a){
  float v = adcToV(a);
  return v * ((R1_SOLAR + R2_SOLAR) / R2_SOLAR);
}

// ===== States =====
bool led1 = false;
bool led2 = false;
bool fan  = false;
bool pump = false;
bool windowOpen = false;

bool led1Manual = false;
bool led2Manual = false;
bool fanManual  = false;
bool pumpManual = false;

// ===== Timers =====
unsigned long lastNPKms   = 0;
unsigned long lastSendMs  = 0;
unsigned long lastPrintMs = 0;
const unsigned long NPK_PERIOD_MS   = 6000;
const unsigned long SEND_PERIOD_MS  = 6000;
const unsigned long PRINT_PERIOD_MS = 2000;

// ===== NPK (demo) =====
int N_val = 20, P_val = 30, K_val = 17;

// ===== UART buffer from UNO =====
String unoBuf = "";

// ---------- Simple setters ----------
void setLED1(bool on){
  led1 = on;
  digitalWrite(LED1_PIN, on ? HIGH : LOW);
}
void setLED2(bool on){
  led2 = on;
  digitalWrite(LED2_PIN, on ? HIGH : LOW);
}
void sendUNO(const char* line){
  Serial.print("[UART->UNO] "); Serial.println(line);
  Serial2.println(line);
}
void setFan(bool on){
  if (fan == on) return;
  fan = on;
  sendUNO(on ? "FAN ON" : "FAN OFF");
}
void setPump(bool on){
  if (pump == on) return;
  pump = on;
  sendUNO(on ? "PUMP ON" : "PUMP OFF");
}
void setWindow(bool open){
  if (windowOpen == open) return;
  windowOpen = open;
  sendUNO(open ? "WIN 90" : "WIN 0");
}

// ---------- helpers ----------
static float lightPctFromRaw(int raw){ // 0=bright, 100=dark
  float p = 100.0f * (ADC_MAX - raw) / (float)ADC_MAX;
  if (p < 0) p = 0; if (p > 100) p = 100; return p;
}
static float soilDryPctFromRaw(int raw){ // 0=wet, 100=dry
  float p = 100.0f - (raw * 100.0f / (float)ADC_MAX);
  if (p < 0) p = 0; if (p > 100) p = 100; return p;
}

// ---------- tasks ----------
void npkUpdate(){
  unsigned long now = millis();
  if (now - lastNPKms < NPK_PERIOD_MS) return;
  lastNPKms = now;
  N_val = random(10, 60);
  P_val = random(10, 60);
  K_val = random(10, 60);
  Serial.printf("NPK: N=%d P=%d K=%d\n", N_val, P_val, K_val);
}

// Send NPK + states + sensor fields expected by backend
void sendToBackend(){
  unsigned long now = millis();
  if (now - lastSendMs < SEND_PERIOD_MS) return;
  lastSendMs = now;

  // Read right before sending
  int   lightRaw = analogRead(LDR_PIN);
  float lightPct = lightPctFromRaw(lightRaw);

  int   gasRaw   = analogRead(GAS_PIN);

  int   soilRaw  = analogRead(SOIL_PIN);
  float soilDry  = soilDryPctFromRaw(soilRaw);
  float soilMoisturePct = 100.0f - soilDry; // backend expects moisture %

  float tempC    = dht.readTemperature();
  float humPct   = dht.readHumidity();

  float solarV   = solarVFromADC(analogRead(SOLAR_PIN));

  StaticJsonDocument<384> doc;
  doc["type"] = "npk_update";
  // email is NOT included (server uses /session/attach)
  doc["N"] = N_val;
  doc["P"] = P_val;
  doc["K"] = K_val;

  if (!isnan(tempC))  doc["temperature"]  = tempC;
  if (!isnan(humPct)) doc["humidity"]     = humPct;
  doc["soilMoisture"] = soilMoisturePct;  // %
  doc["gas"]          = gasRaw;           // raw ADC
  doc["light"]        = lightPct;         // %
  doc["solarVoltage"] = solarV;           // volts

  // actuator states
  doc["led1"] = led1;
  doc["led2"] = led2;
  doc["fan"]  = fan;
  doc["pump"] = pump;
  doc["window"] = windowOpen;

  char out[512];
  size_t n = serializeJson(doc, out);
  webSocket.sendTXT(out, n);

  Serial.println("Sent to backend:");
  Serial.println(out);
}

// ---------- WebSocket events ----------
void webSocketEvent(WStype_t type, uint8_t* payload, size_t length) {
  if (type == WStype_CONNECTED)    Serial.println("WS connected");
  if (type == WStype_DISCONNECTED) Serial.println("WS disconnected");
  if (type == WStype_TEXT) {
    Serial.print("WS IN: ");
    Serial.write(payload, length);
    Serial.println();
  }
}

// ---------- WhatsApp ----------
String HandleResponse(String q) {
  Serial.print("[WA] Command: "); Serial.println(q);
  q.toLowerCase();

  if (q == "led1 on")   { setLED1(true);  led1Manual = true;  return "LED1 ON (manual)"; }
  if (q == "led1 off")  { setLED1(false); led1Manual = true;  return "LED1 OFF (manual)"; }
  if (q == "led1 auto") { led1Manual = false;                 return "LED1 AUTO"; }
  if (q == "led2 on")   { setLED2(true);  led2Manual = true;  return "LED2 ON (manual)"; }
  if (q == "led2 off")  { setLED2(false); led2Manual = true;  return "LED2 OFF (manual)"; }
  if (q == "led2 auto") { led2Manual = false;                 return "LED2 AUTO"; }

  if (q == "pump on")   { setPump(true);  pumpManual = true;  return "Pump ON (manual)"; }
  if (q == "pump off")  { setPump(false); pumpManual = true;  return "Pump OFF (manual)"; }
  if (q == "pump auto") { pumpManual = false;                 return "Pump AUTO"; }

  if (q == "fan on")    { setFan(true);   fanManual = true;   return "Fan ON (manual)"; }
  if (q == "fan off")   { setFan(false);  fanManual = true;   return "Fan OFF (manual)"; }
  if (q == "fan auto")  { fanManual = false;                  return "Fan AUTO"; }

  if (q == "window open")  { setWindow(true);  return "Window OPEN (90°)"; }
  if (q == "window close") { setWindow(false); return "Window CLOSED (0°)"; }

  if (q == "status") {
    String s = "LED1=" + String(led1 ? "ON":"OFF")
             + " LED2=" + String(led2 ? "ON":"OFF")
             + " FAN="  + String(fan  ? "ON":"OFF")
             + " PUMP=" + String(pump ? "ON":"OFF")
             + " WIN="  + String(windowOpen ? "OPEN":"CLOSE")
             + " | N="  + String(N_val)
             + " P="    + String(P_val)
             + " K="    + String(K_val);
    return s;
  }

  if (q == "temperature") { float t = dht.readTemperature(); return "Temp: " + String(isnan(t)?-1:t,1) + " C"; }
  if (q == "humidity")    { float h = dht.readHumidity();    return "Hum: "  + String(isnan(h)?-1:h,1) + " %"; }
  if (q == "soil moisture"){
    int raw = analogRead(SOIL_PIN);
    float moist = 100.0f - soilDryPctFromRaw(raw);
    return "Soil moisture: " + String(moist,1) + " %";
  }
  if (q == "gas"){ int gas = analogRead(GAS_PIN); return "Gas raw: " + String(gas); }
  if (q == "light"){
    int raw = analogRead(LDR_PIN);
    float lp = lightPctFromRaw(raw);
    return "Light: " + String(lp,1) + "% (0=bright,100=dark)";
  }
  if (q == "solar"){
    float v = solarVFromADC(analogRead(SOLAR_PIN));
    return "Solar: " + String(v,2) + " V";
  }
  if (q == "npk"){
    return "N=" + String(N_val) + " P=" + String(P_val) + " K=" + String(K_val);
  }

  return "Unknown command";
}

// ---------- Setup ----------
void setup() {
  Serial.begin(115200);
  Serial2.begin(9600, SERIAL_8N1, UNO_RX, UNO_TX);

  pinMode(LED1_PIN, OUTPUT);
  pinMode(LED2_PIN, OUTPUT);
  setLED1(false);
  setLED2(false);

  dht.begin();
  randomSeed(esp_random());

  WiFi.setSleep(false); // keep WiFi responsive for WS
  WiFi.begin(ssid, password);
  Serial.print("WiFi:");
  while (WiFi.status() != WL_CONNECTED) { delay(200); Serial.print("."); }
  Serial.println(" OK");

  webSocket.begin(websocket_host, websocket_port, websocket_path);
  webSocket.onEvent(webSocketEvent);
  webSocket.setReconnectInterval(3000);
  // Ping every 15s, expect pong within 3s, allow 2 misses
  webSocket.enableHeartbeat(15000, 3000, 2);

  thing.SetWiFi(ssid, password);
  thing.initDevice();

  Serial.println("ESP32 READY");
}

// ---------- Loop ----------
void loop() {
  // MUST be called very frequently
  webSocket.loop();
  thing.Handle();

  // Read UART from UNO (non-blocking)
  while (Serial2.available() > 0) {
    char c = (char)Serial2.read();
    if (c == '\n' || c == '\r') {
      if (unoBuf.length() > 0) {
        Serial.print("[UNO->UART] ");
        Serial.println(unoBuf);
        unoBuf = "";
      }
    } else {
      unoBuf += c;
      if (unoBuf.length() > 120) unoBuf = ""; // guard
    }
  }

  // Periodic tasks via millis (no delay)
  unsigned long now = millis();

  if (now - lastPrintMs >= PRINT_PERIOD_MS) {
    lastPrintMs = now;
    int   lightRaw = analogRead(LDR_PIN);
    float lightPct = lightPctFromRaw(lightRaw);
    int   gasRaw   = analogRead(GAS_PIN);
    int   soilRaw  = analogRead(SOIL_PIN);
    float soilDry  = soilDryPctFromRaw(soilRaw);
    float tempC    = dht.readTemperature();
    float humPct   = dht.readHumidity();
    float solarV   = solarVFromADC(analogRead(SOLAR_PIN));

    Serial.printf("LIGHT%%: %.1f\n", lightPct);
    Serial.printf("GAS: %d\n", gasRaw);
    Serial.printf("SOIL dry%%: %.1f\n", soilDry);
    Serial.printf("TEMP: %.1f\n", isnan(tempC)?-1:tempC);
    Serial.printf("HUM: %.1f\n", isnan(humPct)?-1:humPct);
    Serial.printf("SOLARV: %.2f\n", solarV);

    // Auto decisions (fast and cheap)
    if (!led1Manual && !led2Manual) {
      if (lightPct >= LIGHT_BOTH_ON) { setLED1(true); setLED2(true); }
      else if (lightPct >= LIGHT_ONE_ON) { setLED1(true); setLED2(false); }
      else { setLED1(false); setLED2(false); }
    }

    if (!fanManual) {
      bool needOn  = (!isnan(tempC) && tempC >= TEMP_ON_C) || (!isnan(humPct) && humPct >= HUM_ON_PCT);
      bool needOff = (!isnan(tempC) && tempC <= TEMP_OFF_C) && (!isnan(humPct) && humPct <= HUM_OFF_PCT);
      if (needOn)  setFan(true);
      if (needOff) setFan(false);
    }

    if (!pumpManual) {
      float soilDry = soilDryPctFromRaw(soilRaw);
      if (soilDry >= SOIL_DRY_ON) setPump(true);
      else                        setPump(false);
    }

    if (gasRaw >= GAS_OPEN_RAW)  setWindow(true);
    if (gasRaw <= GAS_CLOSE_RAW) setWindow(false);
  }

  npkUpdate();
  sendToBackend();
}
