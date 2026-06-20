/*
  Project : Sistem Absensi RFID IoT - UMY Lab
  Board   : ESP32 DevKit V1
  Modules : RC522 (SPI), OLED SSD1306 (I2C), Buzzer, LED Hijau & Merah
  Author  : Muhammad Ridho Rizqullah

  Alur:
  1. ESP32 baca UID kartu RC522
  2. POST UID ke API Vercel /api/device/scan (HTTPS)
  3. Parse JSON response: granted, name, scan_type, time
  4. Tampil di OLED + Buzzer + LED sesuai status
  5. Kembali ke standby "READY - Tap your card"
*/

#include <SPI.h>
#include <MFRC522.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_SSD1306.h>
#include <WiFi.h>
#include <HTTPClient.h>
#include <WiFiClientSecure.h>
#include <ArduinoJson.h>

// ====== Konfigurasi WiFi ======
const char* WIFI_SSID     = "NAMA_WIFI_KAMU";       // ← ganti
const char* WIFI_PASSWORD = "PASSWORD_WIFI_KAMU";   // ← ganti

// ====== Konfigurasi API ======
const char* API_URL = "https://nama-proyek.vercel.app/api/device/scan"; // ← ganti domain Vercel kamu
const char* API_KEY = "YOUR_DEVICE_SECRET_KEY";  // ← sesuaikan dengan .env di Vercel (opsional)

// ====== Pin Definitions ======
#define SS_PIN      5      // RC522 SDA (SS)
#define RST_PIN     4      // RC522 RST
#define BUZZER_PIN  25
#define LED_GREEN   26
#define LED_RED     27

// ====== OLED Settings ======
#define SCREEN_WIDTH  128
#define SCREEN_HEIGHT 64
#define OLED_RESET    -1
#define OLED_ADDR     0x3C   // ganti ke 0x3D jika tidak menyala

Adafruit_SSD1306 display(SCREEN_WIDTH, SCREEN_HEIGHT, &Wire, OLED_RESET);
MFRC522 mfrc522(SS_PIN, RST_PIN);

// ====== State ======
bool wifiConnected = false;

// ====================================================
// SETUP
// ====================================================
void setup() {
  Serial.begin(115200);

  // --- Pin Mode ---
  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(LED_GREEN,  OUTPUT);
  pinMode(LED_RED,    OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);
  digitalWrite(LED_GREEN,  LOW);
  digitalWrite(LED_RED,    LOW);

  // --- SPI & RFID ---
  SPI.begin();
  mfrc522.PCD_Init();

  // --- OLED ---
  Wire.begin(21, 22);  // SDA=21, SCL=22
  if (!display.begin(SSD1306_SWITCHCAPVCC, OLED_ADDR)) {
    Serial.println(F("OLED tidak ditemukan!"));
    while (true);
  }

  // --- Splash Screen ---
  showSplash();
  delay(1500);

  // --- Koneksi WiFi ---
  connectWiFi();

  // --- Ready ---
  showStandby();
  Serial.println("System Ready. Tap your card...");
}

// ====================================================
// LOOP UTAMA
// ====================================================
void loop() {
  // Reconnect WiFi jika terputus
  if (WiFi.status() != WL_CONNECTED) {
    wifiConnected = false;
    showOLED("!! NO WiFi !!", "Reconnecting...", "", "");
    connectWiFi();
    showStandby();
  }

  // Cek apakah ada kartu baru
  if (!mfrc522.PICC_IsNewCardPresent()) return;
  if (!mfrc522.PICC_ReadCardSerial())   return;

  // --- Baca UID ---
  String uid = "";
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    if (mfrc522.uid.uidByte[i] < 0x10) uid += "0";
    uid += String(mfrc522.uid.uidByte[i], HEX);
  }
  uid.toUpperCase();

  Serial.print("UID Terbaca: ");
  Serial.println(uid);

  // --- Indikator: kartu terbaca ---
  showOLED("Membaca...", uid, "Harap tunggu", "");
  tone(BUZZER_PIN, 1000, 100);
  delay(150);
  noTone(BUZZER_PIN);

  // --- Kirim ke API ---
  processUID(uid);

  // --- Stop komunikasi RFID ---
  mfrc522.PICC_HaltA();
  mfrc522.PCD_StopCrypto1();
  delay(2500);

  // --- Kembali ke standby ---
  showStandby();
}

// ====================================================
// KONEKSI WIFI
// ====================================================
void connectWiFi() {
  Serial.printf("Menghubungkan ke WiFi: %s\n", WIFI_SSID);
  showOLED("Connecting WiFi", WIFI_SSID, "Mohon tunggu...", "");

  WiFi.mode(WIFI_STA);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  int retry = 0;
  while (WiFi.status() != WL_CONNECTED && retry < 20) {
    delay(500);
    Serial.print(".");
    retry++;
  }

  if (WiFi.status() == WL_CONNECTED) {
    wifiConnected = true;
    Serial.println("\nWiFi Terhubung! IP: " + WiFi.localIP().toString());
    showOLED("WiFi OK!", WiFi.localIP().toString(), "", "");
    delay(1000);
  } else {
    wifiConnected = false;
    Serial.println("\nGagal konek WiFi! Mode offline.");
    showOLED("WiFi GAGAL!", "Mode Offline", "Coba lagi nanti", "");
    delay(2000);
  }
}

// ====================================================
// PROSES UID → POST KE API → HANDLE RESPONSE
// ====================================================
void processUID(String uid) {
  if (!wifiConnected) {
    Serial.println("Offline - tidak bisa kirim ke server");
    showOLED("OFFLINE", "No WiFi", "Hubungkan dulu", "");
    playDenied();
    ledFlash(LED_RED, 3);
    return;
  }

  // --- HTTP POST ---
  WiFiClientSecure client;
  client.setInsecure(); // Untuk dev/skripsi; untuk produksi pakai setCACert()

  HTTPClient http;
  http.begin(client, API_URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-device-key", API_KEY);
  http.setTimeout(8000); // 8 detik timeout

  // Buat JSON body
  StaticJsonDocument<128> reqDoc;
  reqDoc["uid"] = uid;
  String reqBody;
  serializeJson(reqDoc, reqBody);

  Serial.println("POST ke API: " + reqBody);
  int httpCode = http.POST(reqBody);

  if (httpCode == 200) {
    String payload = http.getString();
    Serial.println("Response: " + payload);
    http.end();
    handleResponse(payload);

  } else {
    Serial.printf("HTTP Error: %d\n", httpCode);
    http.end();

    // Tampilkan error
    showOLED("SERVER ERROR", "Kode: " + String(httpCode), "Coba lagi", "");
    playDenied();
    ledFlash(LED_RED, 2);
  }
}

// ====================================================
// HANDLE JSON RESPONSE
// ====================================================
void handleResponse(String payload) {
  StaticJsonDocument<512> doc;
  DeserializationError err = deserializeJson(doc, payload);

  if (err) {
    Serial.println("JSON parse error: " + String(err.c_str()));
    showOLED("PARSE ERROR", "Bad Response", "", "");
    playDenied();
    return;
  }

  bool    granted   = doc["granted"]   | false;
  String  name      = doc["name"]      | "Unknown";
  String  scanType  = doc["scan_type"] | "unknown";
  String  timeStr   = doc["time"]      | "--:--";

  // Potong nama jika terlalu panjang untuk OLED
  if (name.length() > 16) name = name.substring(0, 16);

  if (granted) {
    if (scanType == "masuk") {
      // ✅ MASUK
      showOLED("== ABSENSI OK ==", name, "  MASUK", timeStr + " WIB");
      playGrantedMasuk();
      ledFlash(LED_GREEN, 2);

    } else if (scanType == "pulang") {
      // ✅ PULANG
      showOLED("== ABSENSI OK ==", name, "  PULANG", timeStr + " WIB");
      playGrantedPulang();
      ledFlash(LED_GREEN, 2);

    } else {
      // Granted tapi scan_type tidak dikenal
      showOLED("ABSENSI OK", name, scanType, timeStr + " WIB");
      playGrantedMasuk();
      ledFlash(LED_GREEN, 1);
    }

  } else {
    // ❌ DITOLAK
    String reason = doc["reason"] | "Tidak terdaftar";
    if (reason.length() > 16) reason = reason.substring(0, 16);
    showOLED("AKSES DITOLAK", "UID tidak dikenal", reason, "");
    playDenied();
    ledFlash(LED_RED, 3);
  }
}

// ====================================================
// TAMPILAN OLED
// ====================================================

// Splash screen saat boot
void showSplash() {
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);

  display.setTextSize(1);
  display.setCursor(15, 5);
  display.println("UMY - LAB IoT");

  display.drawLine(0, 16, 128, 16, SSD1306_WHITE);

  display.setTextSize(2);
  display.setCursor(8, 22);
  display.println("ABSENSI");

  display.setTextSize(2);
  display.setCursor(28, 42);
  display.println("RFID");

  display.display();
}

// Tampilan standby
void showStandby() {
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);

  display.setTextSize(1);
  display.setCursor(22, 0);
  display.println("== LAB IoT UMY ==");

  display.drawLine(0, 12, 128, 12, SSD1306_WHITE);

  display.setTextSize(1);
  display.setCursor(0, 18);
  display.println("     S I A P");

  display.setTextSize(1);
  display.setCursor(0, 35);
  display.println("Tap kartu RFID Anda");

  // Status WiFi
  display.drawLine(0, 52, 128, 52, SSD1306_WHITE);
  display.setTextSize(1);
  display.setCursor(0, 55);
  if (wifiConnected) {
    display.println("WiFi: OK");
  } else {
    display.println("WiFi: OFFLINE");
  }

  display.display();
}

// Tampilan generik 4 baris
void showOLED(String line1, String line2, String line3, String line4) {
  display.clearDisplay();
  display.setTextColor(SSD1306_WHITE);

  display.setTextSize(1);
  display.setCursor(0, 0);
  display.println(line1);

  display.drawLine(0, 12, 128, 12, SSD1306_WHITE);

  display.setTextSize(1);
  display.setCursor(0, 16);
  display.println(line2);

  display.setTextSize(1);
  display.setCursor(0, 32);
  display.println(line3);

  display.setTextSize(1);
  display.setCursor(0, 48);
  display.println(line4);

  display.display();
}

// ====================================================
// BUZZER
// ====================================================
void playGrantedMasuk() {
  // 2 beep naik (nada tinggi) → tanda MASUK
  tone(BUZZER_PIN, 1500, 150); delay(200);
  tone(BUZZER_PIN, 2000, 150); delay(200);
  noTone(BUZZER_PIN);
}

void playGrantedPulang() {
  // 2 beep turun (nada sedang) → tanda PULANG
  tone(BUZZER_PIN, 2000, 150); delay(200);
  tone(BUZZER_PIN, 1200, 150); delay(200);
  noTone(BUZZER_PIN);
}

void playDenied() {
  // 1 beep panjang nada rendah → ditolak
  tone(BUZZER_PIN, 400, 800);
  delay(900);
  noTone(BUZZER_PIN);
}

// ====================================================
// LED
// ====================================================
void ledFlash(int pin, int times) {
  for (int i = 0; i < times; i++) {
    digitalWrite(pin, HIGH);
    delay(300);
    digitalWrite(pin, LOW);
    delay(200);
  }
}