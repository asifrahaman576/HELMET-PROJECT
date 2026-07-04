#include "BluetoothSerial.h"
#include <MPU6050.h>
#include <Wire.h>

// ---------------- PIN DEFINITIONS ----------------
#define MOTOR_PIN 25
#define SW420_PIN 34
#define HALL_CLIP_PIN 27
#define BATT_SENSE_PIN 36
#define MPU_SDA 4
#define MPU_SCL 15

BluetoothSerial SerialBT;
MPU6050 mpu;

// -------- Radar variables --------
uint8_t frame[32];
int idx = 0;
int lastDist = -1;
unsigned long lastRadarUpdate = 0;

// -------- Crash detection --------
const float CRASH_THRESHOLD_G = 2.0;
const int VIBRATION_WINDOW_MS = 100;

// -------- Telemetry --------
unsigned long lastTelemetry = 0;
int lastSentPct = -1;
bool lastSentClipped = false;

void setup() {
  Serial.begin(115200);

  // Radar UART
  Serial2.begin(256000, SERIAL_8N1, 16, 17);

  // I2C for MPU
  Wire.begin(MPU_SDA, MPU_SCL);
  mpu.initialize();

  // Bluetooth
  SerialBT.begin("SmartHelmet_ESP32");

  pinMode(MOTOR_PIN, OUTPUT);
  digitalWrite(MOTOR_PIN, LOW);

  pinMode(SW420_PIN, INPUT);
  pinMode(HALL_CLIP_PIN, INPUT_PULLUP);
  pinMode(BATT_SENSE_PIN, INPUT);

  Serial.println("HELMETRON Online");
}

void loop() {

  // ================= RADAR READER =================
  while (Serial2.available()) {
    uint8_t b = Serial2.read();

    if (idx == 0 && b != 0xF4)
      continue;
    frame[idx++] = b;

    if (idx >= 4 && frame[idx - 4] == 0xF8 && frame[idx - 3] == 0xF7 &&
        frame[idx - 2] == 0xF6 && frame[idx - 1] == 0xF5) {

      lastDist = (frame[10] << 8) | frame[9]; // little endian
      lastRadarUpdate = millis();
      idx = 0;
    }

    if (idx >= 32)
      idx = 0;
  }

  if (millis() - lastRadarUpdate > 300) {
    lastDist = -1;
  }

  // ================= MOTOR + SERIAL DISPLAY =================
  bool detected = (lastDist > 0 && lastDist < 40);
  digitalWrite(MOTOR_PIN, detected ? HIGH : LOW);

  Serial.print("Distance: ");
  Serial.print(lastDist);
  if (detected) {
    Serial.println("  >>> Vehicle Detected <<<");
  } else {
    Serial.println();
  }

  // ================= CRASH DETECTION =================
  int16_t ax, ay, az;
  mpu.getAcceleration(&ax, &ay, &az);
  float gForce =
      sqrt(pow(ax / 16384.0, 2) + pow(ay / 16384.0, 2) + pow(az / 16384.0, 2));

  if (gForce > CRASH_THRESHOLD_G) {
    unsigned long t0 = millis();
    bool confirmed = false;
    while (millis() - t0 < VIBRATION_WINDOW_MS) {
      if (digitalRead(SW420_PIN) == HIGH) {
        confirmed = true;
        break;
      }
    }

    if (confirmed && SerialBT.connected()) {
      Serial.println("CRASH CONFIRMED!");
      SerialBT.println("CRASH:1");
      delay(2000);
    }
  }

  // ================= TELEMETRY =================
  if (SerialBT.connected()) {
    static unsigned long lastRefresh = 0;

    if (millis() - lastTelemetry > 1000) {
      lastTelemetry = millis();

      int rawBatt = analogRead(BATT_SENSE_PIN);
      float voltage = (rawBatt / 4095.0) * 3.3 * 2.0;
      int batteryPct =
          map(constrain(voltage * 100, 320, 420), 320, 420, 0, 100);
      bool isClipped = (digitalRead(HALL_CLIP_PIN) == LOW);

      // Send if changed OR every 1 second (High-speed sync)
      if (batteryPct != lastSentPct || isClipped != lastSentClipped ||
          millis() - lastRefresh > 1000) {
        SerialBT.print("BATTERY:");
        SerialBT.println(batteryPct);

        SerialBT.print("HELMET:");
        SerialBT.println(isClipped ? "WORN" : "NOT_WORN");

        lastSentPct = batteryPct;
        lastSentClipped = isClipped;
        lastRefresh = millis();
      }
    }
  } else {
    // Reset local cache when disconnected
    lastSentPct = -1;
    lastSentClipped = false;
  }

  delay(20);
}
