export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

/**
 * POST /api/cards/pair/start
 * Admin mulai pairing kartu baru untuk user tertentu
 * Body: { user_id: "uuid" }
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { user_id } = body

    if (!user_id) {
      return NextResponse.json({ error: 'user_id wajib diisi' }, { status: 400 })
    }

    // Cek user ada
    const { data: user } = await supabaseAdmin
      .from('users')
      .select('*')
      .eq('id', user_id)
      .eq('is_active', true)
      .single()

    if (!user) {
      return NextResponse.json({ error: 'User tidak ditemukan atau tidak aktif' }, { status: 404 })
    }

    // Generate session code
    const { data: codeData } = await supabaseAdmin.rpc('generate_session_code')
    const sessionCode = codeData || Math.floor(100000 + Math.random() * 900000).toString()

    // Expiry 60 detik untuk pairing
    const expiresAt = new Date(Date.now() + 60 * 1000).toISOString()

    const { data: session, error: sessionError } = await supabaseAdmin
      .from('device_sessions')
      .insert({
        session_code: sessionCode,
        mode: 'pairing',
        status: 'pending',
        target_user_id: user_id,
        expires_at: expiresAt,
      })
      .select()
      .single()

    if (sessionError) throw sessionError

    return NextResponse.json({
      success: true,
      session_id: session.id,
      session_code: sessionCode,
      user_name: user.full_name,
      user_id: user.id,
      expires_at: expiresAt,
      expires_in: 60,
    })
  } catch (err) {
    console.error('[pair/start] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
