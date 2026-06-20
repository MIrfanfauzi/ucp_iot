'use client'

import { useState, useEffect } from 'react'
import { X, CreditCard, Tag } from 'lucide-react'
import type { User } from '@/lib/supabase'

interface CardModalProps {
  onClose: () => void
  onSuccess: () => void
}

export default function CardModal({ onClose, onSuccess }: CardModalProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [users, setUsers] = useState<User[]>([])
  const [form, setForm] = useState({
    uid: '',
    user_id: '',
    label: 'Kartu Utama',
  })

  // Ambil daftar user untuk dropdown
  useEffect(() => {
    fetch('/api/users?is_active=true')
      .then((r) => r.json())
      .then((d) => setUsers(d.data || []))
      .catch(console.error)
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // Validasi UID format hex
    const uidRegex = /^[0-9A-Fa-f]{4,20}$/
    if (!uidRegex.test(form.uid.trim())) {
      setError('UID harus berupa karakter HEX (contoh: D2AD6906)')
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Terjadi kesalahan')
        return
      }

      onSuccess()
      onClose()
    } catch {
      setError('Gagal menghubungi server')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="modal-overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-box">
        <div className="modal-header">
          <div>
            <h2 style={{ fontWeight: 700, fontSize: '1.1rem' }}>🪪 Daftarkan Kartu RFID</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
              Hubungkan UID kartu ke akun mahasiswa
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ padding: '0.3rem' }}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>

            {error && (
              <div style={{
                padding: '0.6rem 0.875rem',
                background: 'rgba(252,129,129,0.1)',
                border: '1px solid rgba(252,129,129,0.3)',
                borderRadius: 8,
                fontSize: '0.85rem',
                color: 'var(--accent-red)',
              }}>
                ⚠️ {error}
              </div>
            )}

            <div>
              <label className="form-label">
                <CreditCard size={11} style={{ display: 'inline', marginRight: 4 }} />
                UID Kartu RFID *
              </label>
              <input
                className="form-input"
                type="text"
                required
                placeholder="D2AD6906"
                value={form.uid}
                onChange={(e) => setForm({ ...form, uid: e.target.value.toUpperCase() })}
                style={{ fontFamily: 'monospace', letterSpacing: '0.1em' }}
              />
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                💡 Buka Serial Monitor Arduino saat kartu di-tap untuk melihat UID
              </p>
            </div>

            <div>
              <label className="form-label">Pemilik Kartu *</label>
              <select
                className="form-input"
                required
                value={form.user_id}
                onChange={(e) => setForm({ ...form, user_id: e.target.value })}
              >
                <option value="">-- Pilih Mahasiswa --</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name} {u.nim ? `(${u.nim})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="form-label">
                <Tag size={11} style={{ display: 'inline', marginRight: 4 }} />
                Label Kartu
              </label>
              <input
                className="form-input"
                type="text"
                placeholder="Kartu KTM / Kartu Cadangan"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
              />
            </div>

            {/* Info */}
            <div style={{
              padding: '0.75rem',
              background: 'rgba(99,179,237,0.06)',
              border: '1px solid rgba(99,179,237,0.15)',
              borderRadius: 10,
              fontSize: '0.8rem',
              color: 'var(--text-secondary)',
            }}>
              <strong style={{ color: 'var(--accent-blue)' }}>ℹ️ Cara dapatkan UID:</strong>
              <ol style={{ marginTop: '0.4rem', marginLeft: '1.2rem', lineHeight: 1.8 }}>
                <li>Upload sketch <code>ardui.ino</code> ke ESP32</li>
                <li>Buka Serial Monitor (115200 baud)</li>
                <li>Tap kartu ke RC522</li>
                <li>UID muncul di Serial Monitor</li>
              </ol>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-success" disabled={loading}>
              {loading ? (
                <><span className="spinner" style={{ width: 14, height: 14 }} /> Mendaftarkan...</>
              ) : (
                '🪪 Daftarkan Kartu'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
