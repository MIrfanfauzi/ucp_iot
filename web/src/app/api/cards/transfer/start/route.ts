export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

/**
 * POST /api/cards/transfer/start
 * Admin mulai proses transfer kartu
 * Body: { old_uid: "C712C906" }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { old_uid } = body

    if (!old_uid) {
      return NextResponse.json({ error: 'old_uid wajib diisi' }, { status: 400 })
    }

    // Validasi kartu lama masih aktif
    const { data: oldCard } = await supabaseAdmin
      .from('rfid_cards')
      .select('*, users(*)')
      .eq('uid', old_uid.toUpperCase())
      .eq('status', 'active')
      .single()

    if (!oldCard) {
      return NextResponse.json({
        error: 'Kartu tidak ditemukan atau sudah tidak aktif'
      }, { status: 404 })
    }

    // Generate session code unik 6-digit via Supabase function
    const { data: codeData } = await supabaseAdmin.rpc('generate_session_code')
    const sessionCode = codeData || Math.floor(100000 + Math.random() * 900000).toString()

    // Buat session dengan expiry 90 detik
    const expiresAt = new Date(Date.now() + 90 * 1000).toISOString()

    const { data: session, error: sessionError } = await supabaseAdmin
      .from('device_sessions')
      .insert({
        session_code: sessionCode,
        mode: 'transfer',
        status: 'pending',
        old_card_uid: old_uid.toUpperCase(),
        old_card_id: oldCard.id,
        target_user_id: oldCard.user_id,
        expires_at: expiresAt,
      })
      .select()
      .single()

    if (sessionError) throw sessionError

    return NextResponse.json({
      success: true,
      session_id: session.id,
      session_code: sessionCode,
      user_name: oldCard.users?.full_name || 'Unknown',
      old_uid: old_uid.toUpperCase(),
      expires_at: expiresAt,
      expires_in: 90,
    })
  } catch (err) {
    console.error('[transfer/start] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
