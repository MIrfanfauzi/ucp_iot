'use client'

import { useState, useEffect } from 'react'
import { X, Clock, User, Shield, RefreshCw } from 'lucide-react'
import { formatDateID } from '@/lib/utils'

type HistoryEntry = {
  id: string
  card_uid: string
  action: string
  reason: string | null
  related_uid: string | null
  performed_by: string
  created_at: string
  users?: {
    full_name: string
    nim: string | null
  } | null
}

interface AuditModalProps {
  cardId: string
  cardUid: string
  ownerName: string
  onClose: () => void
}

export default function AuditModal({ cardId, cardUid, ownerName, onClose }: AuditModalProps) {
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function fetchHistory() {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/cards/reset?card_id=${cardId}`)
        if (!res.ok) throw new Error('Gagal memuat riwayat')
        const data = await res.json()
        setHistory(data.data || [])
      } catch (err: any) {
        setError(err.message || 'Terjadi kesalahan')
      } finally {
        setLoading(false)
      }
    }

    fetchHistory()
  }, [cardId])

  const getActionBadge = (action: string) => {
    switch (action) {
      case 'registered':
        return { label: 'Didaftarkan', color: 'var(--accent-green)', bg: 'rgba(72,187,120,0.1)' }
      case 'activated':
        return { label: 'Diaktifkan', color: 'var(--accent-green)', bg: 'rgba(72,187,120,0.1)' }
      case 'deactivated':
        return { label: 'Dinonaktifkan', color: 'var(--accent-orange)', bg: 'rgba(237,137,54,0.1)' }
      case 'transferred_from':
        return { label: 'Ditransfer (Lama)', color: 'var(--accent-orange)', bg: 'rgba(237,137,54,0.1)' }
      case 'transferred_to':
        return { label: 'Hasil Transfer', color: 'var(--accent-cyan)', bg: 'rgba(79,209,197,0.1)' }
      case 'lost':
        return { label: 'Dilaporkan Hilang', color: 'var(--accent-red)', bg: 'rgba(245,101,101,0.1)' }
      case 'reset':
        return { label: 'Direset', color: 'var(--accent-red)', bg: 'rgba(245,101,101,0.1)' }
      case 'revoked':
        return { label: 'Dicabut', color: 'var(--accent-red)', bg: 'rgba(245,101,101,0.1)' }
      case 'restored':
        return { label: 'Dipulihkan', color: 'var(--accent-green)', bg: 'rgba(72,187,120,0.1)' }
      default:
        return { label: action, color: 'var(--text-secondary)', bg: 'rgba(255,255,255,0.05)' }
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal-box" style={{ maxWidth: 600 }}>
        {/* Header */}
        <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>
              <Shield size={20} style={{ color: 'var(--accent-cyan)' }} />
              Audit Trail Kartu
            </h2>
            <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              UID: <code style={{ color: 'var(--accent-cyan)', fontFamily: 'monospace' }}>{cardUid}</code> • Pemilik: {ownerName}
            </p>
          </div>
          <button className="btn btn-ghost" style={{ padding: '0.4rem' }} onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="modal-body" style={{ maxHeight: '60vh', overflowY: 'auto', padding: '1.5rem' }}>
          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '2rem 0' }}>
              <RefreshCw size={24} className="spinner" style={{ color: 'var(--accent-cyan)' }} />
              <p style={{ marginTop: '0.75rem', fontSize: '0.9rem', color: 'var(--text-muted)' }}>Memuat riwayat audit...</p>
            </div>
          ) : error ? (
            <div style={{ textAlign: 'center', padding: '1.5rem', color: 'var(--accent-red)' }}>
              <p>{error}</p>
            </div>
          ) : history.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '2rem 0', color: 'var(--text-muted)' }}>
              <p style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>🗃️</p>
              <p style={{ fontSize: '0.9rem' }}>Belum ada catatan riwayat audit untuk kartu ini.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', position: 'relative', paddingLeft: '1.5rem' }}>
              {/* Vertical line timeline */}
              <div style={{
                position: 'absolute',
                left: '6px',
                top: '8px',
                bottom: '8px',
                width: '2px',
                background: 'rgba(255,255,255,0.06)'
              }} />

              {history.map((entry) => {
                const badge = getActionBadge(entry.action)
                return (
                  <div key={entry.id} style={{ position: 'relative' }}>
                    {/* Node dot on timeline */}
                    <div style={{
                      position: 'absolute',
                      left: '-23px',
                      top: '4px',
                      width: '12px',
                      height: '12px',
                      borderRadius: '50%',
                      background: badge.color,
                      border: '3px solid var(--bg-surface)',
                      boxShadow: `0 0 8px ${badge.color}`
                    }} />

                    {/* Timeline card content */}
                    <div style={{
                      background: 'rgba(255,255,255,0.02)',
                      border: '1px solid rgba(255,255,255,0.05)',
                      borderRadius: 10,
                      padding: '0.875rem 1.25rem',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.5rem'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <span style={{
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          color: badge.color,
                          background: badge.bg,
                          padding: '0.15rem 0.5rem',
                          borderRadius: 6,
                          textTransform: 'uppercase',
                          letterSpacing: '0.05em'
                        }}>
                          {badge.label}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Clock size={12} />
                          {formatDateID(entry.created_at)}
                        </span>
                      </div>

                      {entry.reason && (
                        <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                          <strong>Alasan:</strong> &ldquo;{entry.reason}&rdquo;
                        </p>
                      )}

                      {entry.related_uid && (
                        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                          Kartu Terkait: <code style={{ color: 'var(--accent-cyan)', fontFamily: 'monospace' }}>{entry.related_uid}</code>
                        </p>
                      )}

                      <div style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.75rem',
                        color: 'var(--text-muted)',
                        borderTop: '1px solid rgba(255,255,255,0.03)',
                        paddingTop: '0.4rem',
                        marginTop: '0.2rem'
                      }}>
                        <span>Oleh: <strong style={{ color: 'var(--text-secondary)' }}>{entry.performed_by}</strong></span>
                        {entry.users && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                            <User size={10} />
                            {entry.users.full_name}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="modal-footer" style={{ borderTop: '1px solid var(--border-color)', padding: '1rem 1.5rem' }}>
          <button className="btn btn-ghost" style={{ width: '100%' }} onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  )
}
