export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

/**
 * GET /api/cards/transfer/status?session_id=xxx
 * Dashboard polling status transfer session
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const sessionId = searchParams.get('session_id')

    if (!sessionId) {
      return NextResponse.json({ error: 'session_id diperlukan' }, { status: 400 })
    }

    const { data: session } = await supabaseAdmin
      .from('device_sessions')
      .select('*')
      .eq('id', sessionId)
      .single()

    if (!session) {
      return NextResponse.json({ error: 'Session tidak ditemukan' }, { status: 404 })
    }

    // Jika success, ambil data detail
    if (session.status === 'success' && session.new_card_uid) {
      const { data: newCard } = await supabaseAdmin
        .from('rfid_cards')
        .select('*, users(full_name)')
        .eq('uid', session.new_card_uid)
        .single()

      return NextResponse.json({
        status: 'success',
        user_name: (newCard?.users as { full_name: string } | null)?.full_name || 'Unknown',
        old_uid: session.old_card_uid,
        new_uid: session.new_card_uid,
        preserved_logs: session.preserved_logs,
      })
    }

    // Cek apakah expired
    if (new Date(session.expires_at) < new Date() && session.status === 'pending') {
      await supabaseAdmin
        .from('device_sessions')
        .update({ status: 'expired' })
        .eq('id', sessionId)
      return NextResponse.json({ status: 'expired' })
    }

    const expiresIn = Math.max(0, Math.round(
      (new Date(session.expires_at).getTime() - Date.now()) / 1000
    ))

    return NextResponse.json({
      status: session.status,
      expires_in: expiresIn,
    })
  } catch (err) {
    console.error('[transfer/status] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
