// ================= UNO_Relay_Driver_Servo_Tracker.ino =================
// Ports:
//   - USB Serial (monitor / manual typing)
//   - SoftwareSerial Link on D8 (RX) / D9 (TX)  <-- connect to ESP32 TX2/RX2
//
// Relays / Servos:
//   - Fan relay  : D6 (active-HIGH)
//   - Pump relay : D7 (active-HIGH)
//   - Window servo : D4  (manual via WIN commands; 0=closed .. 90=open)
//   - Solar servo  : D5  (auto-tracking via LDRs A0/A1)
//
// Commands (case-insensitive, line-based; unchanged from your working code):
//   FAN ON | FAN OFF
//   PUMP ON | PUMP OFF
//   WIN <0-180> | WIN OPEN | WIN CLOSE
//   STATUS?        -> "FAN=ON PUMP=OFF WIN=90"
//   GET            -> {"pump":true,"fan":false,"win":90,"solar":123,"ldr1":..., "ldr2":...}

#include <SoftwareSerial.h>
#include <Servo.h>

// --------- UART to ESP32 (same pins as your working sketch) ----------
const uint8_t UNO_RX_PIN = 8;   // UNO receives on D8  (from ESP32 TX2 / GPIO17)
const uint8_t UNO_TX_PIN = 9;   // UNO transmits on D9 (to   ESP32 RX2 / GPIO16)
SoftwareSerial Link(UNO_RX_PIN, UNO_TX_PIN);     // RX, TX

// --------- Relays + Servos pins --------------------------------------
const uint8_t RELAY_FAN_PIN   = 6;   // D6
const uint8_t RELAY_PUMP_PIN  = 7;   // D7
const uint8_t SERVO_WIN_PIN   = 4;   // D4  (window)
const uint8_t SOLAR_SERVO_PIN = 5;   // D5  (solar tracker)

// Active level (true => HIGH means ON)
const bool FAN_ACTIVE_LOW  = false;
const bool PUMP_ACTIVE_LOW = false;

// --------- LDRs for solar tracker ------------------------------------
const uint8_t LDR1_PIN = A0;     // left/right sensor #1
const uint8_t LDR2_PIN = A1;     // sensor #2
int   trackerError = 5;          // tolerance band, same as your code
int   solarPos     = 90;         // start centered
unsigned long lastTrackMs = 0;
const unsigned long TRACK_INTERVAL_MS = 100; // run tracker every 100ms

Servo winServo;
Servo solarServo;

bool fanOn   = false;
bool pumpOn  = false;
int  winPos  = 0;      // 0..180

// ------------- tiny helpers ------------------------------------------
static inline void digitalWriteActive(uint8_t pin, bool activeLow, bool on) {
  digitalWrite(pin, on ? (activeLow ? LOW : HIGH) : (activeLow ? HIGH : LOW));
}
void setFan(bool on)  { fanOn  = on; digitalWriteActive(RELAY_FAN_PIN,  FAN_ACTIVE_LOW,  on); }
void setPump(bool on) { pumpOn = on; digitalWriteActive(RELAY_PUMP_PIN, PUMP_ACTIVE_LOW, on); }
void setWindow(int deg) {
  if (deg < 0) deg = 0; if (deg > 180) deg = 180;
  winPos = deg;
  winServo.write(winPos);
}
void setSolar(int deg) {
  if (deg < 0) deg = 0; if (deg > 180) deg = 180;
  solarPos = deg;
  solarServo.write(solarPos);
}

// reply to the same stream where the command came from
void replyStatus(Stream &s) {
  s.print(F("FAN="));   s.print(fanOn ? F("ON") : F("OFF"));
  s.print(F(" PUMP=")); s.print(pumpOn ? F("ON") : F("OFF"));
  s.print(F(" WIN="));  s.println(winPos);
}
void replyOK(Stream &s, const __FlashStringHelper* what) {
  s.print(F("OK ")); s.println(what);
}
void replyErr(Stream &s, const String& msg) {
  s.print(F("ERR ")); s.println(msg);
}
void replyJSON(Stream &s, int l1=-1, int l2=-1) {
  s.print(F("{\"pump\":")); s.print(pumpOn ? F("true") : F("false"));
  s.print(F(",\"fan\":"));  s.print(fanOn  ? F("true") : F("false"));
  s.print(F(",\"win\":"));  s.print(winPos);
  s.print(F(",\"solar\":")); s.print(solarPos);
  if (l1 >= 0) { s.print(F(",\"ldr1\":")); s.print(l1); }
  if (l2 >= 0) { s.print(F(",\"ldr2\":")); s.print(l2); }
  s.println(F("}"));
}

// normalize: trim, collapse multiple spaces to single, and uppercase copy
String normalize(const String& in) {
  String t = in; t.trim();
  String out; out.reserve(t.length());
  bool lastSpace = false;
  for (size_t i=0;i<t.length();++i){
    char c = t[i];
    if (c=='\r' || c=='\n' || c=='\t') c=' ';
    if (c==' ') {
      if (!lastSpace) { out += ' '; lastSpace = true; }
    } else {
      out += (char)toupper((unsigned char)c);
      lastSpace = false;
    }
  }
  return out;
}

void handleCmd(Stream &dst, const String& raw) {
  String cmd = normalize(raw);
  if (!cmd.length()) return;

  // FAN
  if (cmd == F("FAN ON"))   { setFan(true);  replyOK(dst, F("FAN ON"));  return; }
  if (cmd == F("FAN OFF"))  { setFan(false); replyOK(dst, F("FAN OFF")); return; }

  // PUMP
  if (cmd == F("PUMP ON"))  { setPump(true);  replyOK(dst, F("PUMP ON"));  return; }
  if (cmd == F("PUMP OFF")) { setPump(false); replyOK(dst, F("PUMP OFF")); return; }

  // WINDOW presets
  if (cmd == F("WIN OPEN"))  { setWindow(90);  replyOK(dst, F("WIN 90")); return; }
  if (cmd == F("WIN CLOSE")) { setWindow(0);   replyOK(dst, F("WIN 0"));  return; }

  // WINDOW numeric: "WIN <num>"
  if (cmd.startsWith(F("WIN "))) {
    int val = cmd.substring(4).toInt();
    if (val==0 && cmd.substring(4) != F("0")) { replyErr(dst, String(F("UNKNOWN: ")) + raw); return; }
    setWindow(val);
    dst.print(F("OK WIN ")); dst.println(winPos);
    return;
  }

  // STATUS / GET
  if (cmd == F("STATUS?")) { replyStatus(dst); return; }
  if (cmd == F("GET"))     { replyJSON(dst);   return; }

  // not matched
  replyErr(dst, String(F("UNKNOWN: ")) + raw);
}

// -------------------- Solar tracker task -------------------------------
void runSolarTracker() {
  unsigned long now = millis();
  if (now - lastTrackMs < TRACK_INTERVAL_MS) return;
  lastTrackMs = now;

  int R1 = analogRead(LDR1_PIN);   // LDR1 on A0
  int R2 = analogRead(LDR2_PIN);   // LDR2 on A1

  // Optional: lightweight logging (comment out if too chatty)
  // Serial.print(F("LDR1=")); Serial.print(R1);
  // Serial.print(F(" LDR2=")); Serial.println(R2);

  int diff = R1 - R2;
  if (abs(diff) <= trackerError) {
    // within tolerance: do nothing
  } else if (diff > 0) {
    // LDR1 brighter -> turn one step toward it
    setSolar(solarPos - 1);
  } else {
    // LDR2 brighter -> turn the other way
    setSolar(solarPos + 1);
  }
}

// -------------------- setup/loop ---------------------------------------
String bufUSB, bufLink;

void setup() {
  Serial.begin(9600);
  Link.begin(9600);

  pinMode(RELAY_FAN_PIN,  OUTPUT);
  pinMode(RELAY_PUMP_PIN, OUTPUT);
  pinMode(LDR1_PIN, INPUT);
  pinMode(LDR2_PIN, INPUT);

  setFan(false);
  setPump(false);

  winServo.attach(SERVO_WIN_PIN);
  setWindow(0); // window closed at boot

  solarServo.attach(SOLAR_SERVO_PIN);
  setSolar(solarPos); // center at boot

  Serial.println(F("UNO Ready ✅ (Fan=D6, Pump=D7, Win=D4 manual, Solar=D5 auto). Listening on USB and D8/D9."));
}

void loop() {
  // ---- solar tracker runs periodically ----
  runSolarTracker();

  // ---- read from ESP32 link ----
  while (Link.available()) {
    char c = (char)Link.read();
    if (c=='\n' || c=='\r') {
      if (bufLink.length()) { handleCmd(Link, bufLink); bufLink=""; }
    } else {
      bufLink += c;
      if (bufLink.length() > 120) bufLink = ""; // simple overflow guard
    }
  }

  // ---- read from USB ----
  while (Serial.available()) {
    char c = (char)Serial.read();
    if (c=='\n' || c=='\r') {
      if (bufUSB.length()) { handleCmd(Serial, bufUSB); bufUSB=""; }
    } else {
      bufUSB += c;
      if (bufUSB.length() > 120) bufUSB = ""; // simple overflow guard
    }
  }
}
