# 📡 Sistem Absensi RFID IoT - Lab UMY

Sistem absensi berbasis RFID menggunakan **ESP32 + RC522** yang terhubung ke dashboard web **Next.js 15** dengan notifikasi **WhatsApp otomatis** via Fonnte.

## 🏗️ Arsitektur Sistem

```
[Kartu RFID] → [ESP32 + RC522] → [Vercel API] → [Supabase DB]
                                       ↓
                              [Fonnte WhatsApp API]
                                       ↓
                              [HP Mahasiswa / Admin]
                                       ↓
                          [Dashboard Real-time (Supabase Realtime)]
```

## 🚀 Quick Start

### 1. Clone & Install

```bash
cd f:\UMY\IOT\ucpakhir\web
npm install
```

### 2. Setup Environment

Salin `.env.local.example` ke `.env.local` dan isi nilainya:

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
FONNTE_TOKEN=your_token
DEVICE_SECRET_KEY=iot-umy-secret-2026
```

### 3. Setup Database Supabase

1. Buka [supabase.com](https://supabase.com) → buat project baru
2. Masuk ke **SQL Editor** → klik **New Query**
3. Copy-paste isi `supabase/schema.sql` → klik **Run**
4. Done! Tabel `users`, `rfid_cards`, `attendance_logs` sudah terbuat

### 4. Setup WhatsApp Fonnte

1. Daftar di [fonnte.com](https://fonnte.com)
2. Tambah device → scan QR dengan WhatsApp kamu
3. Salin token → masukkan ke `.env.local` sebagai `FONNTE_TOKEN`

### 5. Jalankan Lokal

```bash
npm run dev
```

Akses: [http://localhost:3000](http://localhost:3000)

---

## 📡 API Endpoint untuk ESP32

### POST `/api/device/scan`

Dipanggil ESP32 setiap kartu di-tap.

**Request:**
```http
POST https://your-domain.vercel.app/api/device/scan
Content-Type: application/json
x-device-key: iot-umy-secret-2026

{
  "uid": "D2AD6906"
}
```

**Response (berhasil - masuk):**
```json
{
  "granted": true,
  "name": "Muhammad Ridho",
  "scan_type": "masuk",
  "time": "07:30"
}
```

**Response (ditolak):**
```json
{
  "granted": false,
  "reason": "Kartu tidak terdaftar"
}
```

---

## 🛠️ Setup ESP32

1. Buka `f:\UMY\IOT\ucpakhir\ardui.ino` di Arduino IDE
2. Edit konfigurasi:
   ```cpp
   const char* WIFI_SSID     = "NamaWiFi";
   const char* WIFI_PASSWORD = "PasswordWiFi";
   const char* API_URL       = "https://your-project.vercel.app/api/device/scan";
   const char* API_KEY       = "iot-umy-secret-2026";
   ```
3. Install library via Library Manager:
   - `MFRC522` by GithubCommunity
   - `Adafruit SSD1306`
   - `Adafruit GFX Library`
   - `ArduinoJson` by Benoit Blanchon
4. Upload ke ESP32

---

## 🌐 Deploy ke Vercel

```bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy dari folder web
vercel

# Set environment variables
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
vercel env add SUPABASE_SERVICE_ROLE_KEY
vercel env add FONNTE_TOKEN
vercel env add DEVICE_SECRET_KEY
```

Atau deploy via GitHub: push ke repo → connect di [vercel.com](https://vercel.com) → set env vars di Settings.

---

## 📁 Struktur Proyek

```
web/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── device/scan/     ← Endpoint ESP32
│   │   │   ├── attendance/      ← Log absensi
│   │   │   ├── users/           ← Manajemen user
│   │   │   ├── cards/           ← Manajemen kartu RFID
│   │   │   └── stats/           ← Statistik dashboard
│   │   ├── dashboard/
│   │   │   ├── page.tsx         ← Dashboard utama
│   │   │   ├── attendance/      ← Halaman log absensi
│   │   │   ├── users/           ← Halaman manajemen user
│   │   │   └── cards/           ← Halaman kartu RFID
│   │   ├── globals.css          ← Design system dark mode
│   │   └── layout.tsx
│   ├── components/
│   │   ├── LiveFeed.tsx         ← Real-time feed Supabase
│   │   ├── StatsCard.tsx        ← Kartu statistik animasi
│   │   ├── ToastNotification.tsx← Pop-up notif scan baru
│   │   ├── UserModal.tsx        ← Form tambah/edit user
│   │   ├── CardModal.tsx        ← Form daftarkan kartu
│   │   └── Sidebar.tsx          ← Navigasi dashboard
│   └── lib/
│       ├── supabase.ts          ← Supabase client + types
│       ├── fonnte.ts            ← WhatsApp API
│       └── utils.ts             ← Helpers (format waktu WIB, dll)
└── supabase/
    └── schema.sql               ← SQL setup database
```

---

## 📊 Alur Sistem

```
T+0s   Mahasiswa tap kartu RFID
T+2s   ESP32 baca UID → POST ke /api/device/scan
T+2.3s API lookup UID di database
T+2.4s Cek log hari ini → auto detect MASUK/PULANG
T+2.5s INSERT attendance_logs
T+2.6s Trigger Fonnte WhatsApp (async)
T+2.7s Return response ke ESP32
T+3s   OLED tampil nama + status + waktu
T+3.5s Mahasiswa terima WhatsApp
T+4s   Dashboard admin update real-time (Supabase Realtime)
```

---

## 👤 Author

**Muhammad Ridho Rizqullah**  
Universitas Muhammadiyah Yogyakarta - Lab IoT  
Proyek Akhir IoT 2026
