'use client'

import { useEffect, useState, useCallback } from 'react'
import StatsCard from '@/components/StatsCard'
import LiveFeed from '@/components/LiveFeed'
import ToastNotification from '@/components/ToastNotification'
import { formatDateTime, scanTypeLabel, todayWIB } from '@/lib/utils'
import type { AttendanceLog } from '@/lib/supabase'
import { RefreshCw, Calendar } from 'lucide-react'

interface Stats {
  totalUsers: number
  hadirHariIni: number
  totalScanHariIni: number
  deniedHariIni: number
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({
    totalUsers: 0,
    hadirHariIni: 0,
    totalScanHariIni: 0,
    deniedHariIni: 0,
  })
  const [recentLogs, setRecentLogs] = useState<AttendanceLog[]>([])
  const [latestScan, setLatestScan] = useState<AttendanceLog | null>(null)
  const [loading, setLoading] = useState(true)
  const [lastUpdated, setLastUpdated] = useState('')

  const fetchData = useCallback(async () => {
    try {
      const [statsRes, logsRes] = await Promise.all([
        fetch('/api/stats'),
        fetch(`/api/attendance?date=${todayWIB()}&limit=20`),
      ])

      const statsData = await statsRes.json()
      const logsData = await logsRes.json()

      setStats(statsData)
      setRecentLogs(logsData.data || [])
      setLastUpdated(new Date().toLocaleTimeString('id-ID'))
    } catch (err) {
      console.error('Fetch error:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchData()
    // Refresh stats tiap 30 detik
    const interval = setInterval(fetchData, 30000)
    return () => clearInterval(interval)
  }, [fetchData])

  const handleNewScan = useCallback((log: AttendanceLog) => {
    setLatestScan(log)
    // Update stats
    setStats((prev) => ({
      ...prev,
      hadirHariIni: log.scan_type === 'masuk' ? prev.hadirHariIni + 1 : prev.hadirHariIni,
      totalScanHariIni: log.scan_type !== 'denied' ? prev.totalScanHariIni + 1 : prev.totalScanHariIni,
      deniedHariIni: log.scan_type === 'denied' ? prev.deniedHariIni + 1 : prev.deniedHariIni,
    }))
  }, [])

  return (
    <>
      {/* Toast */}
      <ToastNotification log={latestScan} />

      {/* Header */}
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">📊 Dashboard</h1>
          <p className="page-subtitle" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Calendar size={13} />
            {new Date().toLocaleDateString('id-ID', {
              weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'
            })}
            {lastUpdated && (
              <span style={{ color: 'var(--text-muted)' }}>
                · Diperbarui {lastUpdated}
              </span>
            )}
          </p>
        </div>
        <button
          className="btn btn-ghost btn-sm"
          onClick={fetchData}
          disabled={loading}
          title="Refresh data"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(4, 1fr)',
        gap: '1rem',
        marginBottom: '1.5rem',
      }}>
        <StatsCard
          title="Hadir Hari Ini"
          value={stats.hadirHariIni}
          icon="✅"
          colorClass="green"
          subtitle="Mahasiswa sudah absen masuk"
        />
        <StatsCard
          title="Total Scan Hari Ini"
          value={stats.totalScanHariIni}
          icon="📡"
          colorClass="default"
          subtitle="Masuk + pulang"
        />
        <StatsCard
          title="Total Member"
          value={stats.totalUsers}
          icon="👥"
          colorClass="purple"
          subtitle="Pengguna aktif terdaftar"
        />
        <StatsCard
          title="Akses Ditolak"
          value={stats.deniedHariIni}
          icon="🚫"
          colorClass="orange"
          subtitle="Hari ini"
        />
      </div>

      {/* Live Feed + Recent Table */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1.4fr',
        gap: '1rem',
        alignItems: 'start',
      }}>
        {/* Live Feed */}
        <LiveFeed initialLogs={recentLogs} onNewScan={handleNewScan} />

        {/* Recent Log Table */}
        <div className="glass-card">
          <div style={{
            padding: '1rem 1.25rem',
            borderBottom: '1px solid var(--border-color)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>
              📋 Log Terbaru Hari Ini
            </span>
            <a href="/dashboard/attendance" style={{ fontSize: '0.78rem', color: 'var(--accent-blue)', textDecoration: 'none' }}>
              Lihat semua →
            </a>
          </div>

          <div style={{ overflowX: 'auto' }}>
            {recentLogs.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">📋</div>
                <p>Belum ada absensi hari ini</p>
              </div>
            ) : (
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Nama</th>
                    <th>Status</th>
                    <th>Waktu</th>
                    <th>WA</th>
                  </tr>
                </thead>
                <tbody>
                  {recentLogs.slice(0, 10).map((log) => (
                    <tr key={log.id}>
                      <td>
                        <div style={{ fontWeight: 500 }}>
                          {log.scan_type === 'denied'
                            ? <span style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: 'var(--accent-red)' }}>{log.rfid_uid}</span>
                            : log.users?.full_name || '—'
                          }
                        </div>
                        {log.users?.nim && (
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{log.users.nim}</div>
                        )}
                      </td>
                      <td>
                        <span className={`badge badge-${log.scan_type}`}>
                          {scanTypeLabel(log.scan_type)}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {formatDateTime(log.scanned_at)}
                      </td>
                      <td>
                        <span style={{ fontSize: '1rem' }}>
                          {log.whatsapp_sent ? '✅' : '—'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
