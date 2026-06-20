export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { sendWhatsApp, buildTransferMessage } from '@/lib/fonnte'

/**
 * POST /api/cards/transfer/complete
 * ESP32 mengirim UID kartu baru untuk menyelesaikan transfer
 * Body: { session_code: "473829", uid: "D2AD6906" }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { session_code, uid } = body

    if (!session_code || !uid) {
      return NextResponse.json({ error: 'session_code dan uid wajib diisi' }, { status: 400 })
    }

    const newUid = uid.trim().toUpperCase()

    // Validasi session masih valid
    const { data: session } = await supabaseAdmin
      .from('device_sessions')
      .select('*')
      .eq('session_code', session_code)
      .eq('mode', 'transfer')
      .eq('status', 'pending')
      .gt('expires_at', new Date().toISOString())
      .single()

    if (!session) {
      return NextResponse.json({
        success: false,
        error: 'Session tidak valid, sudah expire, atau sudah digunakan'
      }, { status: 400 })
    }

    // Validasi UID baru ≠ UID lama
    if (newUid === session.old_card_uid) {
      return NextResponse.json({
        success: false,
        error: 'UID baru tidak boleh sama dengan UID lama'
      }, { status: 400 })
    }

    // Jalankan fungsi atomic transfer di Supabase
    const { data: result, error: rpcError } = await supabaseAdmin
      .rpc('transfer_card_safe', {
        p_old_uid: session.old_card_uid,
        p_new_uid: newUid,
        p_session_id: session.id,
        p_reason: 'Kartu rusak/perlu diganti',
      })

    if (rpcError) throw rpcError

    const transferResult = result as {
      success: boolean
      error?: string
      user_name?: string
      user_phone?: string
      old_uid?: string
      new_uid?: string
      preserved_logs?: number
    }

    if (!transferResult.success) {
      return NextResponse.json({
        success: false,
        error: transferResult.error || 'Transfer gagal'
      }, { status: 400 })
    }

    // Kirim WhatsApp notifikasi (async)
    if (transferResult.user_phone) {
      sendWhatsApp(
        transferResult.user_phone,
        buildTransferMessage(
          transferResult.user_name || 'User',
          transferResult.old_uid || session.old_card_uid,
          transferResult.new_uid || newUid,
          transferResult.preserved_logs || 0,
        )
      ).catch(console.error)
    }

    return NextResponse.json({
      success: true,
      user_name: transferResult.user_name,
      old_uid: transferResult.old_uid,
      new_uid: transferResult.new_uid,
      preserved_logs: transferResult.preserved_logs,
    })
  } catch (err) {
    console.error('[transfer/complete] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
