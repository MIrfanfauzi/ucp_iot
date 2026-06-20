-- ============================================================
-- Sistem Absensi RFID IoT - UMY Lab
-- Jalankan SQL ini di Supabase SQL Editor
-- Dashboard: https://supabase.com → SQL Editor → New Query
-- ============================================================

-- ============================================================
-- 1. TABEL USERS (Mahasiswa / Member Lab)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.users (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name   TEXT NOT NULL,
  nim         TEXT UNIQUE,                    -- NIM Mahasiswa
  phone       TEXT,                           -- Nomor WhatsApp (62xxx)
  email       TEXT UNIQUE,
  is_active   BOOLEAN DEFAULT true NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  updated_at  TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ============================================================
-- 2. TABEL RFID_CARDS (Kartu RFID milik user)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.rfid_cards (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  uid         TEXT NOT NULL UNIQUE,           -- UID kartu (HEX, uppercase, e.g. "D2AD6906")
  user_id     UUID REFERENCES public.users(id) ON DELETE CASCADE,
  label       TEXT DEFAULT 'Kartu Utama',     -- Label/nama kartu
  is_active   BOOLEAN DEFAULT true NOT NULL,
  created_at  TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ============================================================
-- 3. TABEL ATTENDANCE_LOGS (Log Absensi)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.attendance_logs (
  id              UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id         UUID REFERENCES public.users(id) ON DELETE SET NULL,
  rfid_uid        TEXT NOT NULL,              -- UID yang di-scan (untuk audit)
  scan_type       TEXT NOT NULL CHECK (scan_type IN ('masuk', 'pulang', 'denied')),
  scanned_at      TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  whatsapp_sent   BOOLEAN DEFAULT false NOT NULL,
  notes           TEXT                        -- Catatan tambahan / reason denied
);

-- ============================================================
-- 4. INDEX untuk performa query
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_attendance_user_id ON public.attendance_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_attendance_scanned_at ON public.attendance_logs(scanned_at DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_scan_type ON public.attendance_logs(scan_type);
CREATE INDEX IF NOT EXISTS idx_rfid_uid ON public.rfid_cards(uid);

-- ============================================================
-- 5. ROW LEVEL SECURITY (RLS) - Aktifkan dulu
-- ============================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rfid_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_logs ENABLE ROW LEVEL SECURITY;

-- Policy: service role bisa semua (untuk API routes server-side)
CREATE POLICY "Service role full access - users"
  ON public.users FOR ALL USING (true);

CREATE POLICY "Service role full access - rfid_cards"
  ON public.rfid_cards FOR ALL USING (true);

CREATE POLICY "Service role full access - attendance_logs"
  ON public.attendance_logs FOR ALL USING (true);

-- ============================================================
-- 6. REALTIME - Aktifkan untuk tabel attendance_logs
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.attendance_logs;

-- ============================================================
-- 7. DATA CONTOH (Opsional - untuk testing)
-- ============================================================
INSERT INTO public.users (full_name, nim, phone, email) VALUES
  ('Muhammad Ridho Rizqullah', '20220001', '628123456789', 'ridho@student.umy.ac.id'),
  ('Ahmad Fauzi', '20220002', '628987654321', 'fauzi@student.umy.ac.id')
ON CONFLICT DO NOTHING;

-- Kartu untuk Ridho (UID: D2AD6906 sesuai task.md)
INSERT INTO public.rfid_cards (uid, user_id, label)
SELECT 'D2AD6906', id, 'Kartu KTM Ridho'
FROM public.users WHERE nim = '20220001'
ON CONFLICT DO NOTHING;
