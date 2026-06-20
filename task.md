

### 🎬 Demo 1: Absensi Pagi (Skenario Sehari-hari)

┌─────────────────────────────────────────────────────────────┐
│  WAKTU: 07:30 WIB - Pagi hari, Ridho masuk lab              │
└─────────────────────────────────────────────────────────────┘

T+0s   👤 Ridho jalan ke pintu lab
        ↓
T+2s   👆 Ridho tap kartu (D2AD6906) di RC522
        ↓
T+2.1s 🔌 ESP32 baca UID, kirim ke Vercel API
        ↓
T+2.3s 🌐 Vercel forward ke Supabase: lookup user dari UID
        ↓
T+2.4s 🗄️ Supabase return: user_id=Ridho, full_name="Muhammad Ridho"
        ↓
T+2.5s 🧠 Logic: cek log hari ini → kosong → scan_type='masuk'
        ↓
T+2.6s 💾 INSERT ke attendance_logs (id=1247, masuk, 07:30 WIB)
        ↓
T+2.7s 📡 Trigger Fonnte WhatsApp API (async)
        ↓
T+2.8s 🔌 ESP32 terima response: granted=true, name="Muhammad Ridho"
        ↓
T+3s   📺 OLED tampil:
        ┌─────────────────────┐
        │ == ABSENSI OK ==    │
        │ Muhammad Ridho      │
        │   ✅ MASUK          │
        │   07:30 WIB         │
        └─────────────────────┘
        🔊 Beep tinggi 2x
        💡 LED hijau menyala
        ↓
T+3.5s 📱 Ridho terima WhatsApp:
        ╔══════════════════════════════╗
        ║ 🟢 *ABSENSI BERHASIL*        ║
        ║                              ║
        ║ Halo Muhammad Ridho!         ║
        ║ Anda telah *MASUK* pada:     ║
        ║                              ║
        ║ 📅 Senin, 20 Juni 2026      ║
        ║ ⏰ 07:30 WIB                 ║
        ║ 📍 Lab IoT - UMY            ║
        ║                              ║
        ║ Selamat beraktivitas! 🎓     ║
        ╚══════════════════════════════╝
        ↓
T+4s   💻 Dashboard admin (yg sedang buka):
        - Counter "Hadir Hari Ini" → 24 → 25
        - Live feed scroll: +"Muhammad Ridho - MASUK - 07:30"
        - Toast notification (jika diaktifkan)
        ↓
T+6s   📺 OLED kembali ke standby:
        "READY - Tap your card"

DURASI TOTAL: ~4 detik (tap → notif diterima)

🎯 Justifikasi Pemilihan Teknologi
Layer	Pilihan	Alasan Mendalam
Frontend Framework	Next.js 15 (App Router)	Server Components mengurangi bundle size, SEO-friendly untuk dashboard, type-safe dengan TypeScript, dan deployment 1-klik via Vercel
Database	PostgreSQL (Supabase)	Mendukung query relasional kompleks untuk laporan absensi, Row Level Security built-in, free tier generous (500MB), open-source (no vendor lock-in)
Hosting	Vercel	Edge network global, HTTPS otomatis (wajib untuk ESP32), zero-config deployment, free tier 100GB/bulan cukup untuk skripsi
Hardware	ESP32 WROOM-32	WiFi+BT built-in, RAM 520KB cukup untuk SSL+JSON, harga terjangkau (~Rp 50rb), banyak library, dual-core support
WhatsApp	Fonnte	Provider lokal Indonesia, harga murah (~Rp 35/pesan), setup sederhana (scan QR), tidak perlu approval Meta Business
Real-time	Supabase Realtime	Built-in PostgreSQL replication via WebSocket, no extra service needed, dashboard live tanpa polling

## Aktor Sistem (Personas)

### 1️⃣ **Admin** (Dosen / Pengelola Lab / Pak Bayu)

**Karakteristik:**

- Punya akses penuh ke dashboard web
- Bertanggung jawab manajemen user & kartu
- Memantau kehadiran real-time
- Membuat laporan absensi

**Devices:** Laptop / Smartphone via browser

---

### 2️⃣ **Mahasiswa / Member** (Ridho, dll)

**Karakteristik:**

- Pemilik kartu RFID
- Tap kartu untuk absensi
- Terima notifikasi WhatsApp setiap aktivitas
- Bisa lihat history absensi pribadi

**Devices:** Kartu RFID + Smartphone (WhatsApp)

---

### 3️⃣ **ESP32 Device** (Hardware di Lab)

**Karakteristik:**

- Stationary di pintu masuk / lab
- Selalu online (24/7)
- Polling server tiap 3 detik untuk update mode
- Cache UID lokal (EEPROM) untuk offline mode

**Devices:** ESP32 + RC522 + OLED + Buzzer + LED

## 📚 USE CASES (Lengkap)

### 🟢 UC-01: Absensi Masuk Normal

**Aktor:** Mahasiswa

**Preconditions:**

- Kartu RFID sudah terdaftar di sistem
- ESP32 online & terkoneksi WiFi
- User status `is_active = true`

**Main Flow:**

1. Mahasiswa tap kartu di RC522
2. ESP32 baca UID kartu
3. ESP32 POST UID ke API `/api/device/scan`
4. Sistem lookup user dari UID
5. Sistem deteksi otomatis: ini scan pertama hari ini → tipe **MASUK**
6. Sistem simpan log absensi
7. Sistem trigger Fonnte → kirim WhatsApp ke mahasiswa
8. API return response: nama, jam, tipe
9. ESP32 tampilkan: nama + "MASUK" + jam di OLED
10. Buzzer beep 2x naik (success sound), LED hijau menyala

**Postconditions:**

- Record baru di tabel `attendance_logs`
- WhatsApp masuk ke HP mahasiswa
- Dashboard real-time update (admin yang sedang lihat)

**Why It Matters:**

> 🎯 **Alasan mendalam:** Auto-detect tipe scan (masuk/pulang) mengurangi human error & UX friction. Mahasiswa tidak perlu pilih tombol "masuk" atau "pulang" — sistem cerdas berdasarkan history hari itu.
> 

---

### 🔴 UC-02: Absensi Pulang Otomatis

**Aktor:** Mahasiswa

**Preconditions:**

- Mahasiswa sudah scan MASUK hari ini

**Main Flow:**

1. Mahasiswa tap kartu (lagi) di RC522
2. ESP32 baca UID, POST ke API
3. Sistem cek log hari ini → scan terakhir = "masuk"
4. Sistem set tipe scan = **PULANG**
5. Sistem simpan log + trigger WhatsApp
6. ESP32 tampilkan: nama + "PULANG" + jam
7. WhatsApp mahasiswa dengan pesan "PULANG"

**Why It Matters:**

> 🎯 **Alasan mendalam:** State machine berbasis history membuat sistem **stateless** di ESP32. ESP32 tidak perlu simpan state, semua logic ada di server. Ini bikin sistem **lebih reliable** karena ESP32 bisa restart kapan saja tanpa kehilangan konteks.
> 

---

### 🚫 UC-03: Kartu Tidak Terdaftar / Ditolak

**Aktor:** Orang asing dengan kartu RFID tidak terdaftar

**Main Flow:**

1. Orang asing tap kartu di ESP32
2. ESP32 baca UID, POST ke API
3. Sistem lookup → tidak ada di `rfid_cards` (atau status ≠ active)
4. Sistem log ke `attendance_logs` dengan `scan_type = 'denied'`
5. API return: `granted = false`
6. ESP32 tampilkan: "KARTU TIDAK TERDAFTAR"
7. Buzzer beep panjang nada rendah, LED merah menyala
8. **Optional:** Sistem kirim notif WhatsApp ke ADMIN tentang akses denied

**Why It Matters:**

> 🎯 **Alasan mendalam:** Logging denied attempts penting untuk **security audit & forensik**. Kalau ada pembobolan, admin bisa trace UID asing yang tap berkali-kali. Juga membantu deteksi **kartu hilang yang dipakai orang lain**.
>