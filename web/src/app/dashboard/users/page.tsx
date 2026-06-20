'use client'

import { useState, useEffect, useCallback } from 'react'
import UserModal from '@/components/UserModal'
import type { User } from '@/lib/supabase'
import { formatDateShort } from '@/lib/utils'
import { Plus, Search, Pencil, Trash2, RefreshCw } from 'lucide-react'

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [modalMode, setModalMode] = useState<'add' | 'edit' | null>(null)
  const [selectedUser, setSelectedUser] = useState<User | undefined>()
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const params = new URLSearchParams()
      if (search) params.set('search', search)
      const res = await fetch(`/api/users?${params}`)
      const data = await res.json()
      setUsers(data.data || [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [search])

  useEffect(() => {
    const debounce = setTimeout(fetchUsers, 300)
    return () => clearTimeout(debounce)
  }, [fetchUsers])

  const handleDelete = async (id: string) => {
    try {
      await fetch(`/api/users/${id}`, { method: 'DELETE' })
      setDeleteConfirm(null)
      fetchUsers()
    } catch (err) {
      console.error(err)
    }
  }

  return (
    <>
      {/* Modal */}
      {modalMode && (
        <UserModal
          mode={modalMode}
          user={selectedUser}
          onClose={() => { setModalMode(null); setSelectedUser(undefined) }}
          onSuccess={fetchUsers}
        />
      )}

      {/* Confirm Delete */}
      {deleteConfirm && (
        <div className="modal-overlay">
          <div className="modal-box" style={{ maxWidth: 380 }}>
            <div className="modal-header">
              <h2 style={{ fontWeight: 700 }}>⚠️ Konfirmasi Hapus</h2>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                Yakin ingin menghapus user ini? Semua kartu RFID miliknya juga akan dihapus. Tindakan ini tidak bisa dibatalkan.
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
          <h1 className="page-title">👥 Data Mahasiswa</h1>
          <p className="page-subtitle">Kelola daftar mahasiswa / member Lab IoT</p>
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <button className="btn btn-ghost btn-sm" onClick={fetchUsers}>
            <RefreshCw size={14} /> Refresh
          </button>
          <button
            className="btn btn-primary"
            onClick={() => { setSelectedUser(undefined); setModalMode('add') }}
          >
            <Plus size={15} /> Tambah User
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <div className="glass-card" style={{ padding: '1rem 1.25rem', marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <Search size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          <input
            className="form-input"
            type="text"
            placeholder="Cari nama, NIM, atau email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ border: 'none', background: 'transparent', padding: '0' }}
          />
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', flexShrink: 0 }}>
            {users.length} user
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="glass-card">
        {loading ? (
          <div className="empty-state">
            <span className="spinner" />
            <p style={{ marginTop: '0.75rem' }}>Memuat data...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">👥</div>
            <p>Belum ada user{search ? ` dengan kata kunci "${search}"` : ''}</p>
          </div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Nama Lengkap</th>
                  <th>NIM</th>
                  <th>WhatsApp</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Bergabung</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user, idx) => (
                  <tr key={user.id}>
                    <td style={{ color: 'var(--text-muted)' }}>{idx + 1}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{user.full_name}</div>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}>
                      {user.nim || '—'}
                    </td>
                    <td style={{ fontSize: '0.85rem' }}>
                      {user.phone ? (
                        <a
                          href={`https://wa.me/${user.phone}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ color: 'var(--accent-green)', textDecoration: 'none' }}
                        >
                          {user.phone}
                        </a>
                      ) : '—'}
                    </td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                      {user.email || '—'}
                    </td>
                    <td>
                      <span className={`badge ${user.is_active ? 'badge-active' : 'badge-inactive'}`}>
                        {user.is_active ? '✅ Aktif' : '❌ Nonaktif'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      {formatDateShort(user.created_at)}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button
                          className="btn btn-ghost btn-sm"
                          onClick={() => { setSelectedUser(user); setModalMode('edit') }}
                          title="Edit user"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => setDeleteConfirm(user.id)}
                          title="Hapus user"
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
