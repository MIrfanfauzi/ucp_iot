-- ============================================================
-- SCHEMA LANJUTAN - UC-04 s/d UC-11
-- Jalankan di Supabase SQL Editor setelah schema.sql
-- ============================================================

-- ============================================================
-- 1. UPDATE tabel rfid_cards (tambah kolom baru)
-- ============================================================
ALTER TABLE public.rfid_cards
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active'
    CHECK (status IN ('active', 'inactive', 'transferred', 'lost', 'revoked')),
  ADD COLUMN IF NOT EXISTS transferred_to_uid TEXT,
  ADD COLUMN IF NOT EXISTS transferred_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS registration_method TEXT DEFAULT 'manual'
    CHECK (registration_method IN ('manual', 'pairing', 'transfer'));

-- Migrate existing is_active ke status
UPDATE public.rfid_cards SET status = 'active'   WHERE is_active = true;
UPDATE public.rfid_cards SET status = 'inactive'  WHERE is_active = false;

-- ============================================================
-- 2. TABEL device_sessions (untuk pairing & transfer mode)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.device_sessions (
  id            UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_code  TEXT NOT NULL UNIQUE,       -- 6-digit code
  mode          TEXT NOT NULL CHECK (mode IN ('pairing', 'transfer')),
  status        TEXT NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'success', 'expired', 'cancelled')),

  -- Untuk pairing: target user
  target_user_id UUID REFERENCES public.users(id) ON DELETE SET NULL,

  -- Untuk transfer: kartu lama
  old_card_uid  TEXT,
  old_card_id   UUID REFERENCES public.rfid_cards(id) ON DELETE SET NULL,

  -- Result (diisi setelah selesai)
  new_card_uid  TEXT,
  preserved_logs INTEGER,

  -- Timing
  expires_at    TIMESTAMPTZ NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  completed_at  TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_sessions_code   ON public.device_sessions(session_code);
CREATE INDEX IF NOT EXISTS idx_sessions_status ON public.device_sessions(status);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON public.device_sessions(expires_at);

-- ============================================================
-- 3. TABEL card_history (audit trail semua aksi kartu)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.card_history (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  card_id     UUID REFERENCES public.rfid_cards(id) ON DELETE SET NULL,
  card_uid    TEXT NOT NULL,
  user_id     UUID REFERENCES public.users(id) ON DELETE SET NULL,
  action      TEXT NOT NULL
              CHECK (action IN (
                'registered', 'activated', 'deactivated',
                'transferred_from', 'transferred_to',
                'lost', 'reset', 'revoked', 'restored'
              )),
  reason      TEXT,
  related_uid TEXT,                   -- UID kartu terkait (transfer)
  session_id  UUID REFERENCES public.device_sessions(id) ON DELETE SET NULL,
  performed_by TEXT DEFAULT 'admin', -- bisa 'admin' atau user_id admin
  created_at  TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_card_history_card_id ON public.card_history(card_id);
CREATE INDEX IF NOT EXISTS idx_card_history_uid     ON public.card_history(card_uid);
CREATE INDEX IF NOT EXISTS idx_card_history_user_id ON public.card_history(user_id);

-- ============================================================
-- 4. UPDATE attendance_logs: tambah kolom reason & session_id
-- ============================================================
ALTER TABLE public.attendance_logs
  ADD COLUMN IF NOT EXISTS reason TEXT;  -- detail alasan denied

-- ============================================================
-- 5. RLS Policies untuk tabel baru
-- ============================================================
ALTER TABLE public.device_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.card_history    ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access - device_sessions"
  ON public.device_sessions FOR ALL USING (true);

CREATE POLICY "Service role full access - card_history"
  ON public.card_history FOR ALL USING (true);

-- ============================================================
-- 6. FUNCTION: Generate session code 6-digit unik
-- ============================================================
CREATE OR REPLACE FUNCTION generate_session_code()
RETURNS TEXT AS $$
DECLARE
  code TEXT;
  exists BOOLEAN;
BEGIN
  LOOP
    code := LPAD(FLOOR(RANDOM() * 1000000)::TEXT, 6, '0');
    SELECT EXISTS(
      SELECT 1 FROM public.device_sessions
      WHERE session_code = code AND status = 'pending' AND expires_at > NOW()
    ) INTO exists;
    EXIT WHEN NOT exists;
  END LOOP;
  RETURN code;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 7. FUNCTION: transfer_card_safe (atomic transfer dengan
--    audit trail, history preservation guaranteed)
-- ============================================================
CREATE OR REPLACE FUNCTION transfer_card_safe(
  p_old_uid       TEXT,
  p_new_uid       TEXT,
  p_session_id    UUID,
  p_reason        TEXT DEFAULT 'Kartu rusak/perlu diganti'
)
RETURNS JSONB AS $$
DECLARE
  v_old_card      public.rfid_cards%ROWTYPE;
  v_new_card      public.rfid_cards%ROWTYPE;
  v_user          public.users%ROWTYPE;
  v_preserved     INTEGER;
  v_new_card_id   UUID;
BEGIN
  -- 1. Lock & ambil data kartu lama
  SELECT * INTO v_old_card
  FROM public.rfid_cards
  WHERE uid = p_old_uid AND status = 'active'
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Kartu lama tidak ditemukan atau sudah tidak aktif'
    );
  END IF;

  -- 2. Ambil data user
  SELECT * INTO v_user FROM public.users WHERE id = v_old_card.user_id;

  -- 3. Validasi: UID baru belum aktif
  SELECT * INTO v_new_card
  FROM public.rfid_cards
  WHERE uid = p_new_uid AND status = 'active';

  IF FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'UID baru sudah terdaftar dan aktif untuk user lain'
    );
  END IF;

  -- 4. Hitung logs yang akan dipreserve
  SELECT COUNT(*) INTO v_preserved
  FROM public.attendance_logs
  WHERE user_id = v_old_card.user_id;

  -- 5. INSERT kartu baru
  INSERT INTO public.rfid_cards (uid, user_id, label, status, registration_method, is_active)
  VALUES (p_new_uid, v_old_card.user_id, 'Kartu Pengganti', 'active', 'transfer', true)
  RETURNING id INTO v_new_card_id;

  -- 6. UPDATE kartu lama → transferred
  UPDATE public.rfid_cards
  SET status            = 'transferred',
      is_active         = false,
      transferred_to_uid = p_new_uid,
      transferred_at    = NOW()
  WHERE id = v_old_card.id;

  -- 7. Log audit trail
  INSERT INTO public.card_history (card_id, card_uid, user_id, action, reason, related_uid, session_id)
  VALUES
    (v_old_card.id, p_old_uid, v_old_card.user_id, 'transferred_from', p_reason, p_new_uid, p_session_id),
    (v_new_card_id,  p_new_uid, v_old_card.user_id, 'transferred_to',   p_reason, p_old_uid, p_session_id);

  -- 8. Update session result
  UPDATE public.device_sessions
  SET status        = 'success',
      new_card_uid  = p_new_uid,
      preserved_logs = v_preserved,
      completed_at  = NOW()
  WHERE id = p_session_id;

  RETURN jsonb_build_object(
    'success',        true,
    'user_name',      v_user.full_name,
    'user_phone',     v_user.phone,
    'old_uid',        p_old_uid,
    'new_uid',        p_new_uid,
    'preserved_logs', v_preserved,
    'new_card_id',    v_new_card_id
  );
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 8. FUNCTION: register_card_pairing (atomic pairing)
-- ============================================================
CREATE OR REPLACE FUNCTION register_card_pairing(
  p_new_uid    TEXT,
  p_session_id UUID
)
RETURNS JSONB AS $$
DECLARE
  v_session   public.device_sessions%ROWTYPE;
  v_user      public.users%ROWTYPE;
  v_new_card_id UUID;
  v_exists    BOOLEAN;
BEGIN
  -- 1. Ambil & validasi session
  SELECT * INTO v_session
  FROM public.device_sessions
  WHERE id = p_session_id AND status = 'pending' AND expires_at > NOW()
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Session tidak valid atau sudah expire');
  END IF;

  -- 2. Cek UID belum terdaftar
  SELECT EXISTS(SELECT 1 FROM public.rfid_cards WHERE uid = p_new_uid AND status = 'active')
  INTO v_exists;

  IF v_exists THEN
    RETURN jsonb_build_object('success', false, 'error', 'UID sudah terdaftar di sistem');
  END IF;

  -- 3. Ambil user
  SELECT * INTO v_user FROM public.users WHERE id = v_session.target_user_id;

  -- 4. INSERT kartu baru
  INSERT INTO public.rfid_cards (uid, user_id, label, status, registration_method, is_active)
  VALUES (p_new_uid, v_session.target_user_id, 'Kartu Utama', 'active', 'pairing', true)
  RETURNING id INTO v_new_card_id;

  -- 5. Log audit trail
  INSERT INTO public.card_history (card_id, card_uid, user_id, action, reason, session_id)
  VALUES (v_new_card_id, p_new_uid, v_session.target_user_id, 'registered', 'Pairing via dashboard', p_session_id);

  -- 6. Update session
  UPDATE public.device_sessions
  SET status = 'success', new_card_uid = p_new_uid, completed_at = NOW()
  WHERE id = p_session_id;

  RETURN jsonb_build_object(
    'success',    true,
    'user_name',  v_user.full_name,
    'user_phone', v_user.phone,
    'new_uid',    p_new_uid,
    'card_id',    v_new_card_id
  );
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 9. REALTIME untuk device_sessions (polling dashboard)
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.device_sessions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.card_history;
