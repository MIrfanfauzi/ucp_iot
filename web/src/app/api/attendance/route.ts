export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { supabaseAdmin } from '@/lib/supabase'

/**
 * GET /api/attendance
 * Query params:
 *   - date: YYYY-MM-DD (filter tanggal, default: semua)
 *   - scan_type: masuk|pulang|denied
 *   - user_id: UUID
 *   - limit: number (default 50)
 *   - offset: number (default 0)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const date = searchParams.get('date')
    const startDate = searchParams.get('start_date')
    const endDate = searchParams.get('end_date')
    const scanType = searchParams.get('scan_type')
    const userId = searchParams.get('user_id')
    const limit = parseInt(searchParams.get('limit') || '50')
    const offset = parseInt(searchParams.get('offset') || '0')

    let query = supabaseAdmin
      .from('attendance_logs')
      .select('*, users(id, full_name, nim, phone)', { count: 'exact' })
      .order('scanned_at', { ascending: false })
      .range(offset, offset + limit - 1)

    if (date) {
      const start = `${date}T00:00:00+07:00`
      const end = `${date}T23:59:59+07:00`
      query = query.gte('scanned_at', start).lte('scanned_at', end)
    } else {
      if (startDate) {
        query = query.gte('scanned_at', `${startDate}T00:00:00+07:00`)
      }
      if (endDate) {
        query = query.lte('scanned_at', `${endDate}T23:59:59+07:00`)
      }
    }

    if (scanType) {
      query = query.eq('scan_type', scanType)
    }

    if (userId) {
      query = query.eq('user_id', userId)
    }

    const { data, error, count } = await query

    if (error) throw error

    return NextResponse.json({ data, count, limit, offset })
  } catch (err) {
    console.error('[attendance GET] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

/**
 * DELETE /api/attendance
 * Body: { id: UUID }
 * Hapus log absensi (admin only)
 */
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json()
    const { id } = body

    if (!id) {
      return NextResponse.json({ error: 'ID diperlukan' }, { status: 400 })
    }

    const { error } = await supabaseAdmin
      .from('attendance_logs')
      .delete()
      .eq('id', id)

    if (error) throw error

    return NextResponse.json({ success: true })
  } catch (err) {
    console.error('[attendance DELETE] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
