'use client'

import { useState, useEffect, useCallback } from 'react'
import type { AttendanceLog } from '@/lib/supabase'
import { formatDateTime, scanTypeLabel, todayWIB } from '@/lib/utils'
import { RefreshCw, Filter, Download, Trash2, Search } from 'lucide-react'

export default function AttendancePage() {
  const [logs, setLogs] = useState<AttendanceLog[]>([])
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  // Filters
  const [dateFilter, setDateFilter] = useState(todayWIB())
  const [typeFilter, setTypeFilter] = useState('')
  const [searchFilter, setSearchFilter] = useState('')

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams({ limit: '100' })
      if (dateFilter) params.set('date', dateFilter)
      if (typeFilter) params.set('scan_type', typeFilter)

      const res = await fetch(`/api/attendance?${params}`)
      const data = await res.json()

      let filtered = data.data || []
      if (searchFilter) {
        const q = searchFilter.toLowerCase()
        filtered = filtered.filter((log: AttendanceLog) =>
          log.users?.full_name?.toLowerCase().includes(q) ||
          log.users?.nim?.toLowerCase().includes(q) ||
          log.rfid_uid.toLowerCase().includes(q)
        )
      }

      setLogs(filtered)
      setTotal(data.count || 0)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [dateFilter, typeFilter, searchFilter])

  useEffect(() => {
    const debounce = setTimeout(fetchLogs, 300)
    return () => clearTimeout(debounce)
  }, [fetchLogs])

  const handleDelete = async (id: string) => {
    try {
      await fetch('/api/attendance', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      })
      setDeleteConfirm(null)
      fetchLogs()
    } catch (err) {
      console.error(err)
    }
  }

  // Export CSV
  const exportCSV = () => {
    const headers = ['No', 'Nama', 'NIM', 'UID Kartu', 'Status', 'Waktu', 'WA Terkirim']
    const rows = logs.map((log, i) => [
      i + 1,
      log.users?.full_name || '(Tidak dikenal)',
      log.users?.nim || '',
      log.rfid_uid,
      scanTypeLabel(log.scan_type),
      formatDateTime(log.scanned_at),
      log.whatsapp_sent ? 'Ya' : 'Tidak',
    ])

    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `absensi-${dateFilter || 'semua'}.csv`
    a.click()
  }

  return (
    <>
      {deleteConfirm && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: 380 }}>
            <div className="modal-header">
              <h2 style={{ fontWeight: 700 }}>⚠️ Hapus Log</h2>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Yakin ingin menghapus catatan absensi ini? Data tidak bisa dikembalikan.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setDeleteConfirm(null)}>Batal</button>
              <button className="btn btn-danger" onClick={() => handleDelete(deleteConfirm)}>
                <Trash2 size={14} /> Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">📋 Log Absensi</h1>
          <p className="page-subtitle">Riwayat lengkap scan RFID</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-ghost btn-sm" onClick={fetchLogs}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button className="btn btn-ghost btn-sm" onClick={exportCSV} disabled={logs.length === 0}>
            <Download size={14} /> Export CSV
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card" style={{ padding: '1rem 1.25rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <Filter size={14} style={{ color: 'var(--text-muted)' }} />

          {/* Date */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <label className="form-label" style={{ marginBottom: 0 }}>Tanggal:</label>
            <input
              className="form-input"
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              style={{ width: 160 }}
            />
          </div>

          {/* Type */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <label className="form-label" style={{ marginBottom: 0 }}>Status:</label>
            <select
              className="form-input"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              style={{ width: 140 }}
            >
              <option value="">Semua</option>
              <option value="masuk">✅ Masuk</option>
              <option value="pulang">👋 Pulang</option>
              <option value="denied">🚫 Ditolak</option>
            </select>
          </div>

          {/* Search */}
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Search size={13} style={{ color: 'var(--text-muted)' }} />
            <input
              className="form-input"
              type="text"
              placeholder="Cari nama / NIM / UID..."
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              style={{ background: 'transparent', border: 'none', padding: 0 }}
            />
          </div>

          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
            {logs.length} record
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="glass-card">
        {loading ? (
          <div className="empty-state">
            <span className="spinner" />
            <p style={{ marginTop: '0.75rem' }}>Memuat log absensi...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <p>Tidak ada data absensi untuk filter ini</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Nama / UID</th>
                  <th>NIM</th>
                  <th>Status</th>
                  <th>Waktu Scan</th>
                  <th>WA</th>
                  <th>Catatan</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log, idx) => (
                  <tr key={log.id}>
                    <td style={{ color: 'var(--text-muted)' }}>{idx + 1}</td>
                    <td>
                      {log.scan_type === 'denied' ? (
                        <code style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: 'var(--accent-red)' }}>
                          {log.rfid_uid}
                        </code>
                      ) : (
                        <span style={{ fontWeight: 500 }}>{log.users?.full_name || '—'}</span>
                      )}
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {log.users?.nim || '—'}
                    </td>
                    <td>
                      <span className={`badge badge-${log.scan_type}`}>
                        {scanTypeLabel(log.scan_type)}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
                      {formatDateTime(log.scanned_at)}
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span title={log.whatsapp_sent ? 'WA terkirim' : 'WA belum terkirim'}>
                        {log.whatsapp_sent ? '✅' : '—'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)', maxWidth: 160 }}>
                      {log.notes || '—'}
                    </td>
                    <td>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => setDeleteConfirm(log.id)}
                        title="Hapus log"
                      >
                        <Trash2 size={12} />
                      </button>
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
