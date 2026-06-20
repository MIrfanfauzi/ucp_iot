export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { sendWhatsApp, buildCardResetMessage } from '@/lib/fonnte'

/**
 * POST /api/cards/reset
 * Admin mereset (menonaktifkan) kartu yang hilang/rusak
 * Body: { card_id: "uuid", reason: "Hilang di kantin", new_status: "lost"|"revoked" }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { card_id, reason, new_status } = body

    if (!card_id) {
      return NextResponse.json({ error: 'card_id wajib diisi' }, { status: 400 })
    }

    const status = new_status === 'revoked' ? 'revoked' : 'lost'

    // Ambil data kartu
    const { data: card } = await supabaseAdmin
      .from('rfid_cards')
      .select('*, users(*)')
      .eq('id', card_id)
      .single()

    if (!card) {
      return NextResponse.json({ error: 'Kartu tidak ditemukan' }, { status: 404 })
    }

    // Update status kartu
    const { error: updateError } = await supabaseAdmin
      .from('rfid_cards')
      .update({ status, is_active: false })
      .eq('id', card_id)

    if (updateError) throw updateError

    // Log audit trail
    await supabaseAdmin.from('card_history').insert({
      card_id,
      card_uid: card.uid,
      user_id: card.user_id,
      action: status === 'lost' ? 'lost' : 'revoked',
      reason: reason || 'Tidak ada alasan',
    })

    // Kirim WhatsApp ke user (async)
    if (card.users?.phone) {
      sendWhatsApp(
        card.users.phone,
        buildCardResetMessage(card.users.full_name, card.uid, reason || 'Tidak ada alasan')
      ).catch(console.error)
    }

    return NextResponse.json({
      success: true,
      uid: card.uid,
      new_status: status,
      user_name: card.users?.full_name,
    })
  } catch (err) {
    console.error('[cards/reset] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * GET /api/cards/reset - card history untuk audit trail
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const cardUid = searchParams.get('uid')
    const cardId = searchParams.get('card_id')
    const limit = parseInt(searchParams.get('limit') || '50')

    let query = supabaseAdmin
      .from('card_history')
      .select('*, users(full_name, nim)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .limit(limit)

    if (cardUid) query = query.eq('card_uid', cardUid.toUpperCase())
    if (cardId) query = query.eq('card_id', cardId)

    const { data, error, count } = await query
    if (error) throw error

    return NextResponse.json({ data, count })
  } catch (err) {
    console.error('[cards/reset GET] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
