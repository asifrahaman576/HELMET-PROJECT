// LEFT = Serial2 (16,17)
// RIGHT = Serial1 (21,22)

void setup() {
  Serial.begin(115200);

  Serial1.begin(256000, SERIAL_8N1, 21, 22); // Right
  Serial2.begin(256000, SERIAL_8N1, 16, 17); // Left
}

void printHex(HardwareSerial &ser, const char* tag) {
  while (ser.available()) {
    uint8_t b = ser.read();
    Serial.print(tag);
    Serial.print(": ");
    if (b < 16) Serial.print("0");
    Serial.print(b, HEX);
    Serial.print(" ");
    delay(2);
  }
}

void loop() {
  printHex(Serial2, "L");  // Left sensor
  printHex(Serial1, "R");  // Right sensor
}
