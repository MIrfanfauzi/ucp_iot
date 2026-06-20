'use client'

import { useState } from 'react'
import { X, User, Phone, Mail, Hash } from 'lucide-react'
import type { User as UserType } from '@/lib/supabase'

interface UserModalProps {
  mode: 'add' | 'edit'
  user?: UserType
  onClose: () => void
  onSuccess: () => void
}

export default function UserModal({ mode, user, onClose, onSuccess }: UserModalProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    nim:       user?.nim       || '',
    phone:     user?.phone     || '',
    email:     user?.email     || '',
    is_active: user?.is_active ?? true,
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const url    = mode === 'add' ? '/api/users' : `/api/users/${user!.id}`
      const method = mode === 'add' ? 'POST' : 'PUT'

      const res = await fetch(url, {
        method,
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
        {/* Header */}
        <div className="modal-header">
          <div>
            <h2 style={{ fontWeight: 700, fontSize: '1.1rem' }}>
              {mode === 'add' ? '➕ Tambah User' : '✏️ Edit User'}
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.1rem' }}>
              {mode === 'add' ? 'Daftarkan mahasiswa / member lab' : `Edit data ${user?.full_name}`}
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={onClose} style={{ padding: '0.3rem' }}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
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
                <User size={11} style={{ display: 'inline', marginRight: 4 }} />
                Nama Lengkap *
              </label>
              <input
                className="form-input"
                type="text"
                required
                placeholder="Muhammad Ridho Rizqullah"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <label className="form-label">
                  <Hash size={11} style={{ display: 'inline', marginRight: 4 }} />
                  NIM
                </label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="20220001"
                  value={form.nim}
                  onChange={(e) => setForm({ ...form, nim: e.target.value })}
                />
              </div>
              <div>
                <label className="form-label">Status</label>
                <select
                  className="form-input"
                  value={form.is_active ? 'true' : 'false'}
                  onChange={(e) => setForm({ ...form, is_active: e.target.value === 'true' })}
                >
                  <option value="true">✅ Aktif</option>
                  <option value="false">❌ Non-aktif</option>
                </select>
              </div>
            </div>

            <div>
              <label className="form-label">
                <Phone size={11} style={{ display: 'inline', marginRight: 4 }} />
                Nomor WhatsApp
              </label>
              <input
                className="form-input"
                type="text"
                placeholder="628123456789"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                Format: 628xxx atau 08xxx (untuk notifikasi WhatsApp)
              </p>
            </div>

            <div>
              <label className="form-label">
                <Mail size={11} style={{ display: 'inline', marginRight: 4 }} />
                Email
              </label>
              <input
                className="form-input"
                type="email"
                placeholder="ridho@student.umy.ac.id"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              {loading ? (
                <><span className="spinner" style={{ width: 14, height: 14 }} /> Menyimpan...</>
              ) : (
                mode === 'add' ? '➕ Tambah' : '💾 Simpan'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
