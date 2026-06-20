### 🎬 Demo 2: Transfer Kartu (Skenario 3 — INI YANG KAMU PILIH)
```
┌─────────────────────────────────────────────────────────────┐
│  KONTEKS: Ridho lapor kartu C712C906 patah                  │
│  GOAL: Pindah ke kartu baru D2AD6906 tanpa kehilangan       │
│        47 history absensi sebelumnya                         │
└─────────────────────────────────────────────────────────────┘

T+0s    👨‍🏫 Admin (Pak Dosen) buka dashboard di laptop
         ↓
T+30s   🖱️ Klik menu "Kartu" → tab "Transfer Kartu"
         ↓
T+45s   👀 Dashboard tampilkan list semua kartu aktif:
         ┌─────────────────────────────────────────┐
         │ 💳 Kartu Aktif:                         │
         │ ☐ A1B2C3D4 - Budi Santoso (20230140132)│
         │ ☑ C712C906 - Muhammad Ridho ⭐         │
         │ ☐ FFEEDDCC - Siti Nurhaliza             │
         └─────────────────────────────────────────┘
         ↓
T+50s   ✅ Admin pilih kartu Ridho → klik "Mulai Transfer"
         ↓
T+50.5s 🌐 POST /api/cards/transfer/start
         - body: { old_uid: "C712C906", device_id: "ESP32_LAB" }
         ↓
T+50.7s 🗄️ Supabase function create_transfer_session():
         - Generate session_code: "473829"
         - Expires: T+50.7+90s
         - INSERT ke device_sessions (status: pending)
         ↓
T+51s   💻 Dashboard pindah ke "Step 2: Waiting"
         ┌─────────────────────────────────────────┐
         │  📡 Menunggu Tap Kartu Baru             │
         │                                          │
         │  Untuk: Muhammad Ridho                  │
         │  Kartu Lama: C712C906                   │
         │                                          │
         │  ⏱️ 90 detik                             │
         │                                          │
         │  📋 Instruksi: Pergi ke ESP32,          │
         │     tap kartu BARU sekarang!            │
         └─────────────────────────────────────────┘
         ↓
T+53s   🔌 ESP32 polling /api/device/check-mode (interval 3s)
         ↓
T+53.2s 🔌 ESP32 terima: mode="transfer", session_code="473829"
         ↓
T+53.5s 🔌 ESP32 masuk Transfer Mode:
         💡 LED hijau & merah berkedip bergantian (5x)
         🔊 Beep ascending: 1000Hz → 1500Hz → 2000Hz
         📺 OLED tampil:
         ┌─────────────────────┐
         │ == TRANSFER MODE == │
         │ User:               │
         │ Muhammad Ridho      │
         │ Lama: C712C906      │
         │ Tap kartu BARU...   │
         └─────────────────────┘
         ↓
T+70s   🏃 Ridho jalan ke ESP32 (dengan kartu baru di tangan)
         ↓
T+80s   👆 Ridho tap kartu BARU (D2AD6906) di RC522
         ↓
T+80.2s 🔌 ESP32 baca UID: D2AD6906
         ↓
T+80.3s 🔌 Validasi lokal: D2AD6906 ≠ C712C906 ✅
         ↓
T+80.4s 🌐 POST /api/cards/transfer/complete
         - body: { session_code: "473829", uid: "D2AD6906" }
         ↓
T+80.7s 🗄️ Supabase function complete_transfer_session():
         1. Validate session_code (valid, not expired) ✅
         2. Call transfer_card_safe():
            a. Validate kartu lama (C712C906) aktif ✅
            b. Validate kartu baru (D2AD6906) belum aktif ✅
            c. Count attendance_logs Ridho → 47 logs
            d. INSERT rfid_cards baru:
               - uid: D2AD6906
               - user_id: <Ridho>
               - status: active
               - registration_method: transfer
            e. UPDATE kartu lama:
               - status: transferred
               - transferred_to_uid: D2AD6906
               - transferred_at: NOW()
            f. INSERT 2x ke card_history:
               - entry 1: action='transferred_from'
               - entry 2: action='transferred_to'
            g. ⭐ attendance_logs TIDAK DIUBAH (47 logs preserved!)
         3. UPDATE device_sessions: status='success'
         ↓
T+81s   🔌 ESP32 terima response: success=true, preserved_logs=47
         ↓
T+81.2s 🔌 ESP32 tampilkan success:
         💡 LED hijau ON
         🔊 Beep ascending success
         📺 OLED tampil:
         ┌─────────────────────┐
         │ == TRANSFER OK! ==  │
         │ Muhammad Ridho      │
         │ Lama: C712C906      │
         │ Baru: D2AD6906      │
         │ 47 logs preserved   │
         └─────────────────────┘
         ↓
T+81.5s 📡 Supabase Realtime push UPDATE → Dashboard
         ↓
T+81.7s 💻 Dashboard pindah ke "Step 3: Success"
         ┌─────────────────────────────────────────┐
         │  🎉 TRANSFER BERHASIL!                  │
         │                                          │
         │  Muhammad Ridho                         │
         │                                          │
         │   [C712C906] → [D2AD6906]              │
         │                                          │
         │  ✅ 47 riwayat absensi tetap terjaga    │
         │  ✅ Notifikasi WhatsApp dikirim          │
         │  ✅ Kartu lama otomatis nonaktif         │
         └─────────────────────────────────────────┘
         ↓
T+82s   📡 Fonnte API kirim WhatsApp ke Ridho
         ↓
T+85s   📱 Ridho terima WhatsApp:
         ╔══════════════════════════════════╗
         ║ 🔄 *KARTU ANDA TELAH DIPINDAH*   ║
         ║                                  ║
         ║ Halo Muhammad Ridho!             ║
         ║                                  ║
         ║ Kartu RFID Anda telah berhasil   ║
         ║ dipindahkan:                     ║
         ║                                  ║
         ║ 📤 Kartu Lama: C712C906 (nonaktif)║
         ║ 📥 Kartu Baru: D2AD6906 (aktif) ✅║
         ║                                  ║
         ║ 📊 47 riwayat absensi tetap      ║
         ║    terjaga                       ║
         ║                                  ║
         ║ Silakan gunakan kartu baru.      ║
         ║                                  ║
         ║ Jika ini bukan permintaan Anda,  ║
         ║ segera hubungi admin.            ║
         ╚══════════════════════════════════╝
         ↓
T+90s   🔌 ESP32 auto-exit transfer mode
         📺 OLED kembali: "READY - Tap your card"

DURASI TOTAL: ~90 detik (admin click → semua selesai)
```
Demo 3: Test Kartu Baru Setelah Transfer

┌─────────────────────────────────────────────────────────────┐
│  KONTEKS: 1 jam setelah transfer, Ridho test kartu baru     │
│  EXPECTED: Berfungsi normal, history kumulatif terjaga      │
└─────────────────────────────────────────────────────────────┘

T+0s    👆 Ridho tap kartu BARU (D2AD6906) di ESP32
         ↓
T+0.3s  🌐 API lookup: D2AD6906 → active, owner=Ridho ✅
         ↓
T+0.5s  🧠 Logic determine_scan_type():
         - Cek attendance_logs Ridho HARI INI
         - Found: scan terakhir 07:30 = 'masuk'
         - Result: scan_type = 'pulang' ✅
         ↓
T+0.7s  💾 INSERT log absensi #48 (Ridho, D2AD6906, pulang)
         ↓
T+0.9s  🔌 ESP32 tampilkan:
         ┌─────────────────────┐
         │ Muhammad Ridho      │
         │   🔴 PULANG         │
         │   12:45 WIB         │
         └─────────────────────┘
         ↓
T+1s    📱 Ridho terima WhatsApp PULANG normally

✅ VERIFIKASI HISTORY:
   - Total scan Ridho di system: 48 (47 lama + 1 baru)
   - Kartu lama (C712C906): status=transferred (tidak bisa tap)
   - Kartu baru (D2AD6906): status=active
   - Statistik kehadiran kumulatif: TETAP AKURAT


Demo 4: Ridho Lupa, Tap Kartu LAMA
┌─────────────────────────────────────────────────────────────┐
│  KONTEKS: Ridho lupa kartu lama sudah ditransfer            │
│  EXPECTED: Sistem reject dengan pesan informatif            │
└─────────────────────────────────────────────────────────────┘

T+0s    👆 Ridho tap kartu LAMA (C712C906) by mistake
         ↓
T+0.3s  🌐 API lookup: C712C906 → status='transferred' ❌
         ↓
T+0.5s  🧠 Sistem detect: kartu ini sudah ditransfer
         Ambil transferred_to_uid: D2AD6906
         ↓
T+0.7s  💾 Log ke attendance_logs:
         - scan_type='denied'
         - reason='using_transferred_card'
         ↓
T+0.9s  🔌 ESP32 tampilkan pesan spesifik:
         ┌─────────────────────┐
         │ ⚠️ KARTU LAMA       │
         │ Sudah ditransfer ke │
         │ D2AD6906            │
         │ Gunakan kartu baru! │
         └─────────────────────┘
         🔊 Beep error rendah
         💡 LED merah
         ↓
T+1s    💡 Ridho ingat, ambil kartu baru, tap → berhasil ✅


### 🆕 UC-04: Daftarkan Kartu Baru (Pairing Mode)

**Aktor:** Admin + Mahasiswa baru

**Preconditions:**

- User sudah terdaftar (data nama, NIM, WhatsApp)
- ESP32 online

**Main Flow:**

1. Admin login dashboard → buka `/cards/pair`
2. Admin pilih user dari dropdown (misal: "Ahmad Wijaya")
3. Admin klik "Mulai Pairing"
4. Sistem generate `session_code` 6-digit + expiry 60 detik
5. Sistem simpan session di `device_sessions`
6. ESP32 polling endpoint `/api/device/check-mode` (tiap 3 detik)
7. ESP32 detect mode = "pairing" → masuk **Pairing Mode**
8. ESP32 OLED tampil: "PAIRING MODE - Daftar untuk: Ahmad Wijaya"
9. Mahasiswa baru tap kartu di ESP32
10. ESP32 baca UID, POST ke `/api/cards/pair/complete`
11. Sistem validate session + UID belum terpakai
12. Sistem INSERT ke `rfid_cards` dengan link ke user
13. Sistem log ke `card_history` (action: 'registered')
14. ESP32 tampilkan "PAIRED!" + nama user
15. Dashboard real-time update via Supabase Realtime
16. WhatsApp ke mahasiswa: "Kartu Anda telah didaftarkan"

**Why It Matters:**

> 🎯 **Alasan mendalam:** Pairing code 6-digit + expiry mencegah **kartu salah daftar**. Skenario buruk yang dihindari: 2 admin start pairing bersamaan di 2 dashboard, lalu satu mahasiswa tap kartu — tanpa session code, sistem tidak tahu kartu ini untuk siapa. Dengan session code, satu device satu pairing → no ambiguity.
> 

---

### 🔄 UC-05: Transfer Kartu (Skenario 3 — KARTU RUSAK) ⭐

**Aktor:** Admin + Mahasiswa lama (kartu rusak)

**Preconditions:**

- Mahasiswa sudah punya kartu aktif (misal: C712C906) dengan history absensi
- Mahasiswa punya kartu baru (misal: D2AD6906)
- ESP32 online

**Main Flow:**

1. Mahasiswa Ridho lapor: "Pak/Bu, kartu saya rusak"
2. Admin buka dashboard → `/cards/transfer`
3. Dashboard tampilkan list kartu aktif → admin pilih kartu Ridho (C712C906)
4. Admin klik "Mulai Transfer"
5. Sistem validate kartu lama masih aktif
6. Sistem generate `session_code` + expiry 90 detik
7. ESP32 detect mode = "transfer" → masuk **Transfer Mode**
8. ESP32 OLED tampil:
    
    ```
    == TRANSFER MODE ==
    User: Muhammad Ridho
    Lama: C712C906
    Tap kartu BARU...
    ```
    
9. LED kuning bergantian (visual indicator transfer mode)
10. Admin/Ridho tap kartu baru (D2AD6906) di ESP32
11. ESP32 POST ke `/api/cards/transfer/complete`
12. Sistem execute `transfer_card_safe()`:
    - ✅ Validate UID baru ≠ UID lama
    - ✅ Validate UID baru belum aktif untuk user lain
    - ✅ INSERT kartu baru (status: active, registration_method: transfer)
    - ✅ UPDATE kartu lama (status: transferred, transferred_to_uid: D2AD6906)
    - ✅ Log ke `card_history`: 2 entry (transferred_from + transferred_to)
    - ⭐ **`attendance_logs` TIDAK DIUBAH** (history preserved!)
13. ESP32 tampilkan "TRANSFER OK!" + jumlah log yang preserved
14. Dashboard real-time update → step "success"
15. WhatsApp Ridho: pesan transfer + total log terjaga

**Postconditions:**

- Kartu lama: status = `transferred`, masih tersimpan di DB
- Kartu baru: status = `active`, link ke user Ridho
- 47 log absensi Ridho dari kartu lama **TETAP ADA**
- Total absensi Ridho = log kartu lama + log kartu baru (kontinyu)

**Why It Matters:**

> 🎯 **Alasan mendalam — INI YANG PALING PENTING:**
> 
> 
> **❌ Pendekatan naif (DELETE + INSERT):**
> 
> - Hapus kartu lama → semua FK ke `attendance_logs` rusak
> - History absensi hilang
> - Statistik kehadiran reset 0
> 
> **✅ Pendekatan ini (UPDATE STATUS + INSERT BARU):**
> 
> - Kartu lama tetap di DB, status `transferred`
> - `attendance_logs` query by `user_id` → semua log lama + baru tetap akurat
> - Statistik kehadiran kontinyu
> - Audit trail jelas: kapan transfer, alasan apa, oleh siapa
> 
> **Bonus:** Kalau Ridho ketemu kartu lama (tidak jadi rusak), admin bisa **reaktivasi** kartu lama dengan reverse transfer.
> 

---

### 🚨 UC-06: Reset Kartu (Hilang)

**Aktor:** Admin + Mahasiswa (kartu hilang)

**Main Flow:**

1. Mahasiswa lapor: "Kartu saya hilang"
2. Admin buka `/cards` → search kartu Ridho
3. Admin klik tombol "Reset" pada kartu C712C906
4. Admin input alasan: "Hilang di kantin"
5. Sistem execute `reset_card()`:
    - UPDATE status = `lost`
    - Log ke `card_history` (action: 'reset')
6. Kartu lama tidak bisa dipakai lagi (tap → DENIED)
7. WhatsApp Ridho: "Kartu Anda telah direset (hilang)"
8. Admin **lanjut Pairing Mode (UC-04)** untuk daftar kartu pengganti

**Why It Matters:**

> 🎯 **Alasan mendalam:** Soft delete (UPDATE status) > Hard delete (DELETE record) karena:
> 
> - **Audit trail** terjaga untuk laporan keamanan
> - **Recovery** kalau ternyata kartu ketemu (status bisa di-restore)
> - **FK integrity** — log absensi lama tetap punya referensi kartu

---

### **📊** UC-07: Lihat Dashboard Real-time

**Aktor:** Admin

**Main Flow:**

1. Admin login → masuk `/dashboard`
2. Sistem subscribe ke Supabase Realtime untuk tabel `attendance_logs`
3. Dashboard tampilkan:
    - **Stat cards:** Total hadir hari ini, Total masuk, Total pulang
    - **Live scan feed:** 10 scan terakhir (update real-time tanpa refresh)
    - **Chart:** Grafik absensi per jam
4. Setiap ada user tap kartu di ESP32:
    - Server INSERT ke `attendance_logs`
    - PostgreSQL trigger NOTIFY → Supabase Realtime
    - WebSocket push ke browser admin
    - Dashboard auto-update dengan animasi
5. Admin lihat siapa baru tap kartu **dalam < 1 detik**

**Why It Matters:**

> 🎯 **Alasan mendalam:** Real-time dashboard pakai PostgreSQL LISTEN/NOTIFY native (bukan polling). Ini berarti:
> 
> - **Hemat resource server** (no recurring HTTP calls)
> - **Latency rendah** (<500ms dari ESP32 tap → dashboard update)
> - **Skalabilitas** — 100 admin nonton bareng = 100 WebSocket, tidak ada beban di Vercel

---

### 📋 UC-08: Generate Laporan Bulanan

**Aktor:** Admin

**Main Flow:**

1. Admin buka `/reports`
2. Admin pilih rentang tanggal (misal: 1-30 Juni 2026)
3. Admin pilih filter: All Users / Per Department / Per User
4. Sistem query SQL agregat:
    
    SQL
    
    SELECT user_name, COUNT(*) as total_days, ...
    
    FROM attendance_logs
    
    WHERE scan_type = 'masuk' AND date BETWEEN ...
    
    GROUP BY user_id
    
    Show more lines
    
5. Tampilkan tabel + chart
6. Admin klik "Export Excel" / "Export PDF"
7. Sistem generate file → download

**Why It Matters:**

> 🎯 **Alasan mendalam:** SQL agregat di PostgreSQL **jauh lebih cepat** dibanding iterasi di JavaScript. Untuk 10rb log → SQL ~50ms, JS ~3-5 detik. Ini alasan kenapa **PostgreSQL > NoSQL** untuk sistem yang butuh laporan.
> 

---

### 👤 UC-09: Manajemen User (CRUD)

**Aktor:** Admin

**Main Flow:**

1. Admin buka `/users`
2. Lihat list semua mahasiswa (search, filter, pagination)
3. Klik "Tambah User":
    - Input: NIM, Nama, WhatsApp, Email, Jurusan
    - Validasi: NIM unik, WA format 628xxx
    - Save → INSERT ke `users`
4. Klik user → edit / nonaktifkan / hapus
5. Nonaktifkan user → semua kartunya otomatis `revoked`

**Why It Matters:**

> 🎯 **Alasan mendalam:** Validasi nomor WhatsApp di frontend & backend (format `628xxx`) wajib karena Fonnte API butuh format spesifik. Validasi double-layer (Zod + DB constraint) mencegah notifikasi gagal di production.
> 

---

### 🔄 UC-10: Kartu Lama Coba Dipakai (Setelah Transfer)

**Aktor:** Mahasiswa Ridho (yang lupa kartu sudah ditransfer)

**Main Flow:**

1. Ridho lupa, tap kartu LAMA (C712C906) di ESP32
2. ESP32 POST ke `/api/device/scan`
3. Sistem lookup `rfid_cards` WHERE uid = 'C712C906' AND status = 'active'
4. **Tidak ditemukan** (status sudah `transferred`)
5. Sistem return `granted = false` dengan pesan khusus:
    
    > "Kartu ini sudah ditransfer ke UID D2AD6906. Gunakan kartu baru."
    > 
6. ESP32 tampilkan pesan + buzzer error
7. **Optional:** Log denied dengan flag `reason = 'using_transferred_card'`

**Why It Matters:**

> 🎯 **Alasan mendalam:** Pesan error spesifik > pesan generic. Mahasiswa langsung tahu masalahnya (bukan "kartu tidak terdaftar" yang ambigu). Mengurangi support ticket ke admin.
> 

---

### 🔍 UC-11: Audit Trail Kartu

**Aktor:** Admin (untuk forensik/audit)

**Main Flow:**

1. Admin buka detail kartu (misal: C712C906)
2. Sistem tampilkan riwayat lengkap:
    
    ```
    📅 2026-06-20 — registered → linked to Ridho
    📅 2026-07-15 — transferred_from → ke D2AD6906 (alasan: rusak)
    📅 2026-07-16 — transferred_to → dari C712C906 (alasan: rusak)
    ```
    
3. Admin lihat siapa admin yang melakukan, alasan, timestamp
4. Bisa cross-reference dengan log absensi user

**Why It Matters:**

> 🎯 **Alasan mendalam:** Audit trail penting untuk:
> 
> - **Compliance** (kalau project dipakai di institusi serius)
> - **Forensik** (kasus pelanggaran/manipulasi)
> - **Debugging** ("Kok kartu saya tidak bisa dipakai?" → admin trace history)