'use client'

import { useState } from 'react'
import { X, AlertTriangle, ShieldAlert } from 'lucide-react'

interface ResetCardModalProps {
  cardId: string
  cardUid: string
  ownerName: string
  onClose: () => void
  onSuccess: () => void
}

export default function ResetCardModal({ cardId, cardUid, ownerName, onClose, onSuccess }: ResetCardModalProps) {
  const [statusType, setStatusType] = useState<'lost' | 'revoked'>('lost')
  const [reason, setReason] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const res = await fetch('/api/cards/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          card_id: cardId,
          reason: reason.trim() || undefined,
          new_status: statusType
        })
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Gagal melakukan reset kartu')

      onSuccess()
      onClose()
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay">
      <div className="modal-box" style={{ maxWidth: 420 }}>
        {/* Header */}
        <div className="modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>
            <ShieldAlert size={18} style={{ color: 'var(--accent-orange)' }} />
            Reset Kartu RFID
          </h2>
          <button className="btn btn-ghost" style={{ padding: '0.4rem' }} onClick={onClose} disabled={loading}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {/* Body */}
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1.25rem 1.5rem' }}>
            {error && (
              <div style={{
                background: 'rgba(245,101,101,0.1)',
                border: '1px solid rgba(245,101,101,0.2)',
                color: 'var(--accent-red)',
                padding: '0.75rem',
                borderRadius: 8,
                fontSize: '0.85rem'
              }}>
                {error}
              </div>
            )}

            <div style={{
              background: 'rgba(237,137,54,0.06)',
              border: '1px solid rgba(237,137,54,0.15)',
              borderRadius: 10,
              padding: '0.75rem 1rem',
              display: 'flex',
              gap: '0.75rem',
              alignItems: 'flex-start'
            }}>
              <AlertTriangle size={20} style={{ color: 'var(--accent-orange)', flexShrink: 0, marginTop: '2px' }} />
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                Aksi ini akan menonaktifkan kartu <code style={{ color: 'var(--accent-cyan)', fontFamily: 'monospace' }}>{cardUid}</code> milik <strong>{ownerName}</strong> secara permanen.
              </div>
            </div>

            {/* Status Type Select */}
            <div className="form-group">
              <label className="form-label">Tipe Reset</label>
              <div style={{ display: 'flex', gap: '1rem', marginTop: '0.25rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.875rem' }}>
                  <input
                    type="radio"
                    name="statusType"
                    value="lost"
                    checked={statusType === 'lost'}
                    onChange={() => setStatusType('lost')}
                    style={{ accentColor: 'var(--accent-orange)' }}
                  />
                  ⚠️ Hilang (Lost)
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', cursor: 'pointer', fontSize: '0.875rem' }}>
                  <input
                    type="radio"
                    name="statusType"
                    value="revoked"
                    checked={statusType === 'revoked'}
                    onChange={() => setStatusType('revoked')}
                    style={{ accentColor: 'var(--accent-red)' }}
                  />
                  🚫 Dicabut (Revoked)
                </label>
              </div>
            </div>

            {/* Reason Textarea */}
            <div className="form-group">
              <label htmlFor="reset-reason" className="form-label">Alasan Reset</label>
              <textarea
                id="reset-reason"
                className="form-input"
                style={{ minHeight: '80px', resize: 'vertical', paddingTop: '0.5rem' }}
                placeholder={statusType === 'lost' ? 'Contoh: Hilang di kantin' : 'Contoh: Pelanggaran tata tertib'}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Footer */}
          <div className="modal-footer" style={{ borderTop: '1px solid var(--border-color)', padding: '1rem 1.5rem', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
            <button type="button" className="btn btn-ghost" onClick={onClose} disabled={loading}>
              Batal
            </button>
            <button
              type="submit"
              className="btn"
              style={{
                background: statusType === 'lost' ? 'var(--accent-orange)' : 'var(--accent-red)',
                color: '#fff'
              }}
              disabled={loading}
            >
              {loading ? 'Memproses...' : `Reset ke ${statusType === 'lost' ? 'Lost' : 'Revoked'}`}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
