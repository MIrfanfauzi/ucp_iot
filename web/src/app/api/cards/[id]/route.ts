export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

/**
 * PUT /api/cards/[id]
 * Update kartu (label, is_active, user_id)
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { label, is_active, user_id } = body

    const updatePayload: any = { label, is_active, user_id }
    if (is_active !== undefined) {
      updatePayload.status = is_active ? 'active' : 'inactive'
    }

    const { data, error } = await supabaseAdmin
      .from('rfid_cards')
      .update(updatePayload)
      .eq('id', id)
      .select('*, users(id, full_name, nim)')
      .single()

    if (error) throw error

    return NextResponse.json({ data })
  } catch (err) {
    console.error('[cards PUT] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/cards/[id]
 * Hapus kartu dari sistem
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const { error } = await supabaseAdmin.from('rfid_cards').delete().eq('id', id)
    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[cards DELETE] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
