export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

/**
 * GET /api/device/check-mode
 * ESP32 polling tiap 3 detik untuk cek apakah ada session aktif
 *
 * Response normal: { mode: "normal" }
 * Response pairing: { mode: "pairing", session_code: "473829", user_name: "Ahmad", expires_in: 45 }
 * Response transfer: { mode: "transfer", session_code: "473829", user_name: "Ridho", old_uid: "C712C906", expires_in: 60 }
 */
export async function GET(_req: NextRequest) {
  try {
    // Cek apakah ada session aktif (pending & belum expire)
    const { data: session } = await supabaseAdmin
      .from('device_sessions')
      .select('*, users:target_user_id(full_name), rfid_cards:old_card_id(uid, users(full_name))')
      .eq('status', 'pending')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (!session) {
      return NextResponse.json({ mode: 'normal' })
    }

    const now = new Date()
    const expiresAt = new Date(session.expires_at)
    const expiresIn = Math.max(0, Math.round((expiresAt.getTime() - now.getTime()) / 1000))

    if (session.mode === 'pairing') {
      const userName = (session.users as { full_name: string } | null)?.full_name || 'Unknown'
      return NextResponse.json({
        mode: 'pairing',
        session_id: session.id,
        session_code: session.session_code,
        user_name: userName,
        expires_in: expiresIn,
      })
    }

    if (session.mode === 'transfer') {
      // Ambil info kartu lama & user
      const cardData = session.rfid_cards as { uid: string; users: { full_name: string } | null } | null
      const userName = cardData?.users?.full_name || 'Unknown'
      const oldUid = session.old_card_uid || cardData?.uid || ''

      return NextResponse.json({
        mode: 'transfer',
        session_id: session.id,
        session_code: session.session_code,
        user_name: userName,
        old_uid: oldUid,
        expires_in: expiresIn,
      })
    }

    return NextResponse.json({ mode: 'normal' })
  } catch (err) {
    console.error('[check-mode] Error:', err)
    return NextResponse.json({ mode: 'normal' })
  }
}
