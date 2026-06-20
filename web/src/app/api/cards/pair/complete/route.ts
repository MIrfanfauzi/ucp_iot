export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { sendWhatsApp, buildPairingMessage } from '@/lib/fonnte'

/**
 * POST /api/cards/pair/complete
 * ESP32 mengirim UID kartu baru yang di-tap
 * Body: { session_code: "473829", uid: "AABBCCDD" }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { session_code, uid } = body

    if (!session_code || !uid) {
      return NextResponse.json({ error: 'session_code dan uid wajib diisi' }, { status: 400 })
    }

    const newUid = uid.trim().toUpperCase()

    // Jalankan atomic pairing function
    // Pertama ambil session_id dari session_code
    const { data: session } = await supabaseAdmin
      .from('device_sessions')
      .select('id')
      .eq('session_code', session_code)
      .eq('mode', 'pairing')
      .eq('status', 'pending')
      .gt('expires_at', new Date().toISOString())
      .single()

    if (!session) {
      return NextResponse.json({
        success: false,
        error: 'Session tidak valid atau sudah expire'
      }, { status: 400 })
    }

    const { data: result, error: rpcError } = await supabaseAdmin
      .rpc('register_card_pairing', {
        p_new_uid: newUid,
        p_session_id: session.id,
      })

    if (rpcError) throw rpcError

    const pairResult = result as {
      success: boolean
      error?: string
      user_name?: string
      user_phone?: string
      new_uid?: string
      card_id?: string
    }

    if (!pairResult.success) {
      return NextResponse.json({
        success: false,
        error: pairResult.error || 'Pairing gagal'
      }, { status: 400 })
    }

    // Kirim WhatsApp (async)
    if (pairResult.user_phone) {
      sendWhatsApp(
        pairResult.user_phone,
        buildPairingMessage(pairResult.user_name || 'User', pairResult.new_uid || newUid)
      ).catch(console.error)
    }

    return NextResponse.json({
      success: true,
      user_name: pairResult.user_name,
      new_uid: pairResult.new_uid,
      card_id: pairResult.card_id,
    })
  } catch (err) {
    console.error('[pair/complete] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
