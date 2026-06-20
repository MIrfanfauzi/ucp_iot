export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

/**
 * GET /api/users
 * GET semua user dengan filter opsional
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const isActive = searchParams.get('is_active')
    const search = searchParams.get('search')

    let query = supabaseAdmin
      .from('users')
      .select('*', { count: 'exact' })
      .order('full_name', { ascending: true })

    if (isActive !== null) {
      query = query.eq('is_active', isActive === 'true')
    }

    if (search) {
      query = query.or(
        `full_name.ilike.%${search}%,nim.ilike.%${search}%,email.ilike.%${search}%`
      )
    }

    const { data, error, count } = await query
    if (error) throw error

    return NextResponse.json({ data, count })
  } catch (err) {
    console.error('[users GET] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * POST /api/users
 * Tambah user baru
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { full_name, nim, phone, email, is_active } = body

    if (!full_name) {
      return NextResponse.json(
        { error: 'Nama lengkap wajib diisi' },
        { status: 400 }
      )
    }

    const { data, error } = await supabaseAdmin
      .from('users')
      .insert({ full_name, nim, phone, email, is_active: is_active ?? true })
      .select()
      .single()

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json(
          { error: 'NIM atau email sudah terdaftar' },
          { status: 409 }
        )
      }
      throw error
    }

    return NextResponse.json({ data }, { status: 201 })
  } catch (err) {
    console.error('[users POST] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
