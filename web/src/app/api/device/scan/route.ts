export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import {
  sendWhatsApp,
  buildMasukMessage,
  buildPulangMessage,
} from '@/lib/fonnte'
import { formatTimeWIB, formatDateID, todayRange } from '@/lib/utils'

/**
 * POST /api/device/scan
 *
 * Endpoint yang dipanggil ESP32 setiap kali kartu di-tap.
 *
 * Request body: { "uid": "D2AD6906" }
 * Header: x-device-key: <DEVICE_SECRET_KEY>
 *
 * Response (granted):
 * { "granted": true, "name": "Muhammad Ridho", "scan_type": "masuk", "time": "07:30" }
 *
 * Response (denied):
 * { "granted": false, "reason": "Kartu tidak terdaftar" }
 */
export async function POST(request: NextRequest) {
  try {
    // ── 1. Validasi Device Key ───────────────────────────────
    const deviceKey = request.headers.get('x-device-key')
    const expectedKey = process.env.DEVICE_SECRET_KEY

    if (expectedKey && deviceKey !== expectedKey) {
      return NextResponse.json(
        { granted: false, reason: 'Unauthorized device' },
        { status: 401 }
      )
    }

    // ── 2. Parse Body ────────────────────────────────────────
    let body: { uid?: string }
    try {
      body = await request.json()
    } catch {
      return NextResponse.json(
        { granted: false, reason: 'Invalid JSON body' },
        { status: 400 }
      )
    }

    const uid = body.uid?.trim().toUpperCase()
    if (!uid) {
      return NextResponse.json(
        { granted: false, reason: 'UID tidak boleh kosong' },
        { status: 400 }
      )
    }

    // ── 3. Lookup Kartu RFID (any status, untuk cek transferred) ──
    const { data: card } = await supabaseAdmin
      .from('rfid_cards')
      .select('*, users(*)')
      .eq('uid', uid)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (!card) {
      // Kartu tidak terdaftar sama sekali → log denied
      await supabaseAdmin.from('attendance_logs').insert({
        user_id: null,
        rfid_uid: uid,
        scan_type: 'denied',
        whatsapp_sent: false,
        notes: 'Kartu tidak terdaftar di sistem',
        reason: 'unregistered',
      })
      return NextResponse.json({ granted: false, reason: 'Kartu tidak terdaftar' })
    }

    // Cek status kartu
    if (card.status === 'transferred') {
      const transferredTo = card.transferred_to_uid || 'kartu baru'
      await supabaseAdmin.from('attendance_logs').insert({
        user_id: card.user_id,
        rfid_uid: uid,
        scan_type: 'denied',
        whatsapp_sent: false,
        notes: `Kartu sudah ditransfer ke ${transferredTo}`,
        reason: 'using_transferred_card',
      })
      return NextResponse.json({
        granted: false,
        reason: 'Kartu sudah ditransfer',
        transferred_to: transferredTo,
        message: `Kartu ini sudah dipindah ke ${transferredTo}. Gunakan kartu baru!`,
      })
    }

    if (card.status === 'lost') {
      await supabaseAdmin.from('attendance_logs').insert({
        user_id: card.user_id, rfid_uid: uid, scan_type: 'denied',
        whatsapp_sent: false, notes: 'Kartu dilaporkan hilang', reason: 'lost_card',
      })
      return NextResponse.json({ granted: false, reason: 'Kartu dilaporkan hilang' })
    }

    if (card.status !== 'active') {
      await supabaseAdmin.from('attendance_logs').insert({
        user_id: card.user_id, rfid_uid: uid, scan_type: 'denied',
        whatsapp_sent: false, notes: `Kartu status: ${card.status}`, reason: card.status,
      })
      return NextResponse.json({ granted: false, reason: 'Kartu tidak aktif' })
    }

    const user = card.users
    if (!user || !user.is_active) {
      // User tidak aktif
      await supabaseAdmin.from('attendance_logs').insert({
        user_id: card.user_id,
        rfid_uid: uid,
        scan_type: 'denied',
        whatsapp_sent: false,
        notes: 'User tidak aktif',
      })

      return NextResponse.json({
        granted: false,
        reason: 'Akun tidak aktif',
      })
    }

    // ── 4. Auto-detect Scan Type ─────────────────────────────
    // Cek log hari ini untuk user ini
    const { start, end } = todayRange()
    const { data: todayLogs } = await supabaseAdmin
      .from('attendance_logs')
      .select('scan_type, scanned_at')
      .eq('user_id', user.id)
      .in('scan_type', ['masuk', 'pulang'])
      .gte('scanned_at', start)
      .lte('scanned_at', end)
      .order('scanned_at', { ascending: false })

    // Logika: kalau log terakhir = masuk → sekarang PULANG, dan sebaliknya
    // Kalau belum ada log hari ini → MASUK
    let scanType: 'masuk' | 'pulang' = 'masuk'
    if (todayLogs && todayLogs.length > 0) {
      const lastScan = todayLogs[0].scan_type
      scanType = lastScan === 'masuk' ? 'pulang' : 'masuk'
    }

    // ── 5. Simpan Log Absensi ────────────────────────────────
    const now = new Date().toISOString()
    const { data: newLog, error: insertError } = await supabaseAdmin
      .from('attendance_logs')
      .insert({
        user_id: user.id,
        rfid_uid: uid,
        scan_type: scanType,
        scanned_at: now,
        whatsapp_sent: false,
        notes: null,
      })
      .select()
      .single()

    if (insertError) {
      console.error('[scan] Insert error:', insertError)
      return NextResponse.json(
        { granted: false, reason: 'Database error' },
        { status: 500 }
      )
    }

    const timeStr = formatTimeWIB(now)
    const dateStr = formatDateID(now)

    // ── 6. Kirim WhatsApp (async, tidak blocking ESP32) ───────
    if (user.phone) {
      const message =
        scanType === 'masuk'
          ? buildMasukMessage(user.full_name, timeStr, dateStr)
          : buildPulangMessage(user.full_name, timeStr, dateStr)

      sendWhatsApp(user.phone, message)
        .then((sent) => {
          if (sent && newLog) {
            supabaseAdmin
              .from('attendance_logs')
              .update({ whatsapp_sent: true })
              .eq('id', newLog.id)
              .then(() => {})
          }
        })
        .catch(console.error)
    }

    // ── 7. Response ke ESP32 ─────────────────────────────────
    return NextResponse.json({
      granted: true,
      name: user.full_name,
      scan_type: scanType,
      time: timeStr,
    })
  } catch (err) {
    console.error('[scan] Unexpected error:', err)
    return NextResponse.json(
      { granted: false, reason: 'Internal server error' },
      { status: 500 }
    )
  }
}

// GET untuk health check / testing
export async function GET() {
  return NextResponse.json({
    status: 'ok',
    message: 'Sistem Absensi IoT UMY - Device API Ready',
    timestamp: new Date().toISOString(),
  })
}
