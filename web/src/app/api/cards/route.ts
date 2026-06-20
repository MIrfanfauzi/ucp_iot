export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

/**
 * GET /api/cards
 * List semua kartu RFID beserta info user pemilik
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('user_id')
    const isActive = searchParams.get('is_active')

    let query = supabaseAdmin
      .from('rfid_cards')
      .select('*, users(id, full_name, nim)', { count: 'exact' })
      .order('created_at', { ascending: false })

    if (userId) query = query.eq('user_id', userId)
    if (isActive !== null) query = query.eq('is_active', isActive === 'true')

    const { data, error, count } = await query
    if (error) throw error

    return NextResponse.json({ data, count })
  } catch (err) {
    console.error('[cards GET] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/cards
 * Daftarkan kartu RFID baru ke sistem
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { uid, user_id, label } = body

    if (!uid || !user_id) {
      return NextResponse.json(
        { error: 'UID dan user_id wajib diisi' },
        { status: 400 }
      )
    }

    const normalizedUID = uid.trim().toUpperCase()

    const { data, error } = await supabaseAdmin
      .from('rfid_cards')
      .insert({ uid: normalizedUID, user_id, label: label || 'Kartu Utama' })
      .select('*, users(id, full_name, nim)')
      .single()

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { error: `UID ${normalizedUID} sudah terdaftar` },
          { status: 409 }
        )
      }
      throw error
    }

    return NextResponse.json({ data }, { status: 201 })
  } catch (err) {
    console.error('[cards POST] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
