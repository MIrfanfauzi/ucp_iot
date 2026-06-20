'use client'

import { useState, useEffect, useCallback } from 'react'
import CardModal from '@/components/CardModal'
import AuditModal from '@/components/AuditModal'
import ResetCardModal from '@/components/ResetCardModal'
import type { RfidCard } from '@/lib/supabase'
import { formatDateShort } from '@/lib/utils'
import { Plus, Trash2, RefreshCw, ToggleLeft, ToggleRight, History, ShieldAlert } from 'lucide-react'

export default function CardsPage() {
  const [cards, setCards] = useState<RfidCard[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [activeAudit, setActiveAudit] = useState<{ id: string; uid: string; ownerName: string } | null>(null)
  const [activeReset, setActiveReset] = useState<{ id: string; uid: string; ownerName: string } | null>(null)

  const fetchCards = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/cards')
      const data = await res.json()
      setCards(data.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchCards()
  }, [fetchCards])

  const toggleActive = async (card: RfidCard) => {
    const nextActive = card.status !== 'active'
    try {
      await fetch(`/api/cards/${card.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ is_active: nextActive }),
      })
      fetchCards()
    } catch (err) {
      console.error(err)
    }
  }

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/cards/${id}`, { method: 'DELETE' })
      setDeleteConfirm(null)
      fetchCards()
    } catch (err) {
      console.error(err)
    }
  }

  const getStatusBadge = (status: RfidCard['status'] | string) => {
    switch (status) {
      case 'active':
        return <span className="badge badge-active">✅ Aktif</span>
      case 'inactive':
        return <span className="badge badge-inactive">❌ Nonaktif</span>
      case 'transferred':
        return <span className="badge" style={{ background: 'rgba(237,137,54,0.1)', color: 'var(--accent-orange)', border: '1px solid rgba(237,137,54,0.2)' }}>🔄 Ditransfer</span>
      case 'lost':
        return <span className="badge" style={{ background: 'rgba(245,101,101,0.1)', color: 'var(--accent-red)', border: '1px solid rgba(245,101,101,0.2)' }}>⚠️ Hilang</span>
      case 'revoked':
        return <span className="badge" style={{ background: 'rgba(245,101,101,0.1)', color: 'var(--accent-red)', border: '1px solid rgba(245,101,101,0.2)' }}>🚫 Dicabut</span>
      default:
        return <span className="badge badge-inactive">{status}</span>
    }
  }

  return (
    <>
      {showModal && (
        <CardModal
          onClose={() => setShowModal(false)}
          onSuccess={fetchCards}
        />
      )}

      {deleteConfirm && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: 380 }}>
            <div className="modal-header">
              <h2 style={{ fontWeight: 700 }}>⚠️ Hapus Kartu</h2>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Yakin ingin menghapus kartu ini dari sistem? Kartu tidak akan bisa digunakan untuk absensi.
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

      {activeAudit && (
        <AuditModal
          cardId={activeAudit.id}
          cardUid={activeAudit.uid}
          ownerName={activeAudit.ownerName}
          onClose={() => setActiveAudit(null)}
        />
      )}

      {activeReset && (
        <ResetCardModal
          cardId={activeReset.id}
          cardUid={activeReset.uid}
          ownerName={activeReset.ownerName}
          onClose={() => setActiveReset(null)}
          onSuccess={fetchCards}
        />
      )}

      {/* Header */}
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">🪪 Kartu RFID</h1>
          <p className="page-subtitle">Manajemen kartu RFID yang terdaftar di sistem</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-ghost btn-sm" onClick={fetchCards}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button className="btn btn-success" onClick={() => setShowModal(true)}>
            <Plus size={15} /> Daftarkan Kartu
          </button>
        </div>
      </div>

      {/* Info Banner */}
      <div style={{
        padding: '0.875rem 1.25rem',
        background: 'rgba(99,179,237,0.06)',
        border: '1px solid rgba(99,179,237,0.15)',
        borderRadius: 12,
        marginBottom: '1rem',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        fontSize: '0.85rem',
        color: 'var(--text-secondary)',
      }}>
        <span style={{ fontSize: '1.2rem' }}>💡</span>
        <span>
          Untuk mendapatkan UID kartu, buka Serial Monitor Arduino saat kartu di-tap ke RC522.
          UID akan muncul dalam format HEX (contoh: <code style={{ fontFamily: 'monospace', color: 'var(--accent-cyan)' }}>D2AD6906</code>).
        </span>
      </div>

      {/* Table */}
      <div className="glass-card">
        {loading ? (
          <div className="empty-state">
            <span className="spinner" />
            <p style={{ marginTop: '0.75rem' }}>Memuat data...</p>
          </div>
        ) : cards.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">🪪</div>
            <p>Belum ada kartu terdaftar</p>
            <button className="btn btn-success" style={{ marginTop: '1rem' }} onClick={() => setShowModal(true)}>
              <Plus size={14} /> Daftarkan Kartu Pertama
            </button>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>UID Kartu</th>
                  <th>Label</th>
                  <th>Pemilik</th>
                  <th>NIM</th>
                  <th>Status</th>
                  <th>Didaftarkan</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {cards.map((card, idx) => (
                  <tr key={card.id}>
                    <td style={{ color: 'var(--text-muted)' }}>{idx + 1}</td>
                    <td>
                      <code style={{
                        fontFamily: 'monospace',
                        fontSize: '0.9rem',
                        color: 'var(--accent-cyan)',
                        background: 'rgba(79,209,197,0.08)',
                        padding: '0.15rem 0.4rem',
                        borderRadius: 5,
                        letterSpacing: '0.1em',
                      }}>
                        {card.uid}
                      </code>
                    </td>
                    <td style={{ fontSize: '0.875rem' }}>{card.label}</td>
                    <td>
                      <div style={{ fontWeight: 500 }}>
                        {card.users?.full_name || '—'}
                      </div>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                      {card.users?.nim || '—'}
                    </td>
                    <td>
                      {getStatusBadge(card.status)}
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {formatDateShort(card.created_at)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => toggleActive(card)}
                          title={card.status === 'active' ? 'Nonaktifkan' : 'Aktifkan'}
                          style={{ color: card.status === 'active' ? 'var(--accent-orange)' : 'var(--accent-green)' }}
                        >
                          {card.status === 'active' ? <ToggleRight size={15} /> : <ToggleLeft size={15} />}
                        </button>
                        {card.status === 'active' && (
                          <button
                            className="btn btn-ghost btn-sm"
                            onClick={() => setActiveReset({ id: card.id, uid: card.uid, ownerName: card.users?.full_name || '—' })}
                            title="Reset Kartu (Hilang/Dicabut)"
                            style={{ color: 'var(--accent-orange)' }}
                          >
                            <ShieldAlert size={14} />
                          </button>
                        )}
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => setActiveAudit({ id: card.id, uid: card.uid, ownerName: card.users?.full_name || '—' })}
                          title="Riwayat Audit Kartu"
                          style={{ color: 'var(--accent-cyan)' }}
                        >
                          <History size={14} />
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => setDeleteConfirm(card.id)}
                          title="Hapus kartu"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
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
