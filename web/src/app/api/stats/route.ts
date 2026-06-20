export const dynamic = 'force-dynamic'

import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { todayRange } from '@/lib/utils'

/**
 * GET /api/stats
 * Statistik untuk header dashboard
 */
export async function GET(_req: NextRequest) {
  try {
    const { start, end } = todayRange()

    // Jumlah user aktif
    const { count: totalUsers } = await supabaseAdmin
      .from('users')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true)

    // Hadir hari ini (unique user_id yang scan masuk hari ini)
    const { data: todayMasuk } = await supabaseAdmin
      .from('attendance_logs')
      .select('user_id')
      .eq('scan_type', 'masuk')
      .gte('scanned_at', start)
      .lte('scanned_at', end)

    const hadirHariIni = new Set(todayMasuk?.map((l) => l.user_id)).size

    // Total scan hari ini (masuk+pulang)
    const { count: totalScanHariIni } = await supabaseAdmin
      .from('attendance_logs')
      .select('*', { count: 'exact', head: true })
      .in('scan_type', ['masuk', 'pulang'])
      .gte('scanned_at', start)
      .lte('scanned_at', end)

    // Denied hari ini
    const { count: deniedHariIni } = await supabaseAdmin
      .from('attendance_logs')
      .select('*', { count: 'exact', head: true })
      .eq('scan_type', 'denied')
      .gte('scanned_at', start)
      .lte('scanned_at', end)

    return NextResponse.json({
      totalUsers: totalUsers || 0,
      hadirHariIni,
      totalScanHariIni: totalScanHariIni || 0,
      deniedHariIni: deniedHariIni || 0,
    })
  } catch (err) {
    console.error('[stats] Error:', err)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
