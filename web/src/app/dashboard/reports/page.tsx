'use client'

import { useState, useEffect, useCallback } from 'react'
import type { AttendanceLog, User } from '@/lib/supabase'
import { formatDateID, formatTimeWIB } from '@/lib/utils'
import { FileSpreadsheet, Printer, RefreshCw, Calendar, Users, ClipboardList } from 'lucide-react'

export default function ReportsPage() {
  const getInitialStartDate = () => {
    const now = new Date()
    const firstDay = new Date(now.getFullYear(), now.getMonth(), 1)
    return firstDay.toISOString().split('T')[0]
  }

  const getInitialEndDate = () => {
    return new Date().toISOString().split('T')[0]
  }

  const [startDate, setStartDate] = useState(getInitialStartDate())
  const [endDate, setEndDate] = useState(getInitialEndDate())
  const [userId, setUserId] = useState('')
  const [scanType, setScanType] = useState('')
  
  const [users, setUsers] = useState<User[]>([])
  const [logs, setLogs] = useState<AttendanceLog[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ masuk: 0, pulang: 0, denied: 0 })

  // Fetch users list for dropdown
  useEffect(() => {
    async function fetchUsers() {
      try {
        const res = await fetch('/api/users')
        const data = await res.json()
        setUsers(data.data || [])
      } catch (err) {
        console.error('Error fetching users:', err)
      }
    }
    fetchUsers()
  }, [])

  // Fetch report data based on current filters
  const fetchReport = useCallback(async () => {
    setLoading(true)
    try {
      let url = `/api/attendance?limit=1000` // Ambil hingga 1000 log untuk reporting
      if (startDate) url += `&start_date=${startDate}`
      if (endDate) url += `&end_date=${endDate}`
      if (userId) url += `&user_id=${userId}`
      if (scanType) url += `&scan_type=${scanType}`

      const res = await fetch(url)
      const data = await res.json()
      const fetchedLogs: AttendanceLog[] = data.data || []
      
      setLogs(fetchedLogs)

      // Calculate stats based on retrieved data
      const newStats = { masuk: 0, pulang: 0, denied: 0 }
      fetchedLogs.forEach((log) => {
        if (log.scan_type === 'masuk') newStats.masuk++
        else if (log.scan_type === 'pulang') newStats.pulang++
        else if (log.scan_type === 'denied') newStats.denied++
      })
      setStats(newStats)
    } catch (err) {
      console.error('Error fetching reports:', err)
    } finally {
      setLoading(false)
    }
  }, [startDate, endDate, userId, scanType])

  useEffect(() => {
    fetchReport()
  }, [fetchReport])

  // Export to CSV helper
  const handleExportCSV = () => {
    if (logs.length === 0) return

    const headers = ['No', 'Nama Mahasiswa', 'NIM', 'Tipe Scan', 'Waktu WIB', 'Status WhatsApp', 'Alasan/Notes']
    const rows = logs.map((log, index) => [
      index + 1,
      log.users?.full_name || 'Orang Asing/Kartu Lama',
      log.users?.nim || '—',
      log.scan_type.toUpperCase(),
      `${formatDateID(log.scanned_at)} ${formatTimeWIB(log.scanned_at)}`,
      log.whatsapp_sent ? 'Terkirim' : 'Gagal/Tidak Ada Nomor',
      log.notes || log.reason || '—'
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', `laporan_absensi_${startDate}_to_${endDate}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handlePrint = () => {
    window.print()
  }

  return (
    <>
      <style jsx global>{`
        @media print {
          /* Sembunyikan sidebar, header control, dan filter saat cetak */
          .sidebar, 
          .page-header div:last-child, 
          .glass-card:first-of-type,
          button,
          nav {
            display: none !important;
          }
          main {
            margin-left: 0 !important;
            padding: 0 !important;
            background: #fff !important;
            color: #000 !important;
          }
          .glass-card {
            background: none !important;
            border: none !important;
            box-shadow: none !important;
            padding: 0 !important;
          }
          .data-table {
            color: #000 !important;
            border-collapse: collapse;
            width: 100%;
          }
          .data-table th, .data-table td {
            border: 1px solid #ddd !important;
            color: #000 !important;
            padding: 6px 10px !important;
            background: none !important;
          }
          .page-title {
            color: #000 !important;
            font-size: 1.5rem !important;
            margin-bottom: 0.5rem !important;
          }
          .page-subtitle {
            color: #555 !important;
            font-size: 0.9rem !important;
            margin-bottom: 1.5rem !important;
          }
          .badge {
            border: none !important;
            background: none !important;
            padding: 0 !important;
            color: #000 !important;
          }
        }
      `}</style>

      {/* Header */}
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">📊 Laporan Absensi</h1>
          <p className="page-subtitle">Generate dan export laporan kehadiran bulanan atau kustom rentang tanggal</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-ghost btn-sm" onClick={fetchReport} disabled={loading}>
            <RefreshCw size={14} className={loading ? 'spinner' : ''} /> Refresh
          </button>
          <button className="btn btn-ghost btn-sm" style={{ color: 'var(--accent-cyan)' }} onClick={handlePrint} disabled={logs.length === 0 || loading}>
            <Printer size={14} /> Cetak PDF
          </button>
          <button className="btn btn-success" onClick={handleExportCSV} disabled={logs.length === 0 || loading}>
            <FileSpreadsheet size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Filters Form */}
      <div className="glass-card" style={{ marginBottom: '1.5rem', padding: '1.25rem 1.5rem' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', alignItems: 'end' }}>
          
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <Calendar size={13} style={{ color: 'var(--accent-cyan)' }} /> Tanggal Mulai
            </label>
            <input
              type="date"
              className="form-input"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <Calendar size={13} style={{ color: 'var(--accent-cyan)' }} /> Tanggal Selesai
            </label>
            <input
              type="date"
              className="form-input"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <Users size={13} style={{ color: 'var(--accent-cyan)' }} /> Filter Mahasiswa
            </label>
            <select
              className="form-input"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              style={{ paddingRight: '1rem' }}
            >
              <option value="">Semua Mahasiswa</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name} ({u.nim || 'NIM Kosong'})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
              <ClipboardList size={13} style={{ color: 'var(--accent-cyan)' }} /> Tipe Absensi
            </label>
            <select
              className="form-input"
              value={scanType}
              onChange={(e) => setScanType(e.target.value)}
            >
              <option value="">Semua Tipe</option>
              <option value="masuk">🟢 Absen Masuk</option>
              <option value="pulang">🔴 Absen Pulang</option>
              <option value="denied">⚠️ Akses Ditolak</option>
            </select>
          </div>

        </div>
      </div>

      {/* Stats Summary */}
      <div className="stats-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(72,187,120,0.1)', color: 'var(--accent-green)' }}>🟢</div>
          <div className="stat-value">{stats.masuk}</div>
          <div className="stat-label">Total Absen Masuk</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(245,101,101,0.1)', color: 'var(--accent-orange)' }}>🔴</div>
          <div className="stat-value">{stats.pulang}</div>
          <div className="stat-label">Total Absen Pulang</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" style={{ background: 'rgba(254,178,178,0.1)', color: 'var(--accent-red)' }}>⚠️</div>
          <div className="stat-value">{stats.denied}</div>
          <div className="stat-label">Akses Ditolak / Gagal</div>
        </div>
      </div>

      {/* Results Table */}
      <div className="glass-card">
        {loading ? (
          <div className="empty-state">
            <span className="spinner" />
            <p style={{ marginTop: '0.75rem' }}>Mengekstrak data laporan...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <p>Tidak ada data absensi untuk filter yang ditentukan</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Nama Mahasiswa</th>
                  <th>NIM</th>
                  <th>Tipe</th>
                  <th>Tanggal & Waktu WIB</th>
                  <th>WhatsApp</th>
                  <th>Alasan/Notes</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log, index) => (
                  <tr key={log.id}>
                    <td style={{ color: 'var(--text-muted)' }}>{index + 1}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>
                        {log.users?.full_name || 'Orang Asing / Kartu Lama'}
                      </div>
                    </td>
                    <td>
                      <code style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
                        {log.users?.nim || '—'}
                      </code>
                    </td>
                    <td>
                      <span className={`badge ${
                        log.scan_type === 'masuk' ? 'badge-active' : 
                        log.scan_type === 'pulang' ? 'badge-inactive' : 'badge-danger'
                      }`} style={{
                        background: log.scan_type === 'denied' ? 'rgba(245,101,101,0.1)' : undefined,
                        color: log.scan_type === 'denied' ? 'var(--accent-red)' : undefined,
                        border: log.scan_type === 'denied' ? '1px solid rgba(245,101,101,0.2)' : undefined
                      }}>
                        {log.scan_type === 'masuk' ? 'MASUK' : 
                         log.scan_type === 'pulang' ? 'PULANG' : 'DITOLAK'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.85rem' }}>
                      <span style={{ color: 'var(--text-primary)' }}>{formatDateID(log.scanned_at)}</span>
                      <span style={{ color: 'var(--text-muted)', marginLeft: '0.5rem' }}>{formatTimeWIB(log.scanned_at)}</span>
                    </td>
                    <td>
                      <span style={{ 
                        fontSize: '0.8rem', 
                        color: log.whatsapp_sent ? 'var(--accent-green)' : 'var(--text-muted)' 
                      }}>
                        {log.whatsapp_sent ? '🟢 Terkirim' : '❌ Gagal'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                      {log.notes || log.reason || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  )
}
