'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import type { User } from '@/lib/supabase'
import { CreditCard, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react'

type Step = 'select' | 'waiting' | 'success' | 'error'

export default function PairPage() {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [step, setStep] = useState<Step>('select')
  const [sessionId, setSessionId] = useState('')
  const [sessionCode, setSessionCode] = useState('')
  const [countdown, setCountdown] = useState(0)
  const [result, setResult] = useState<{ user_name: string; new_uid: string } | null>(null)
  const [errorMsg, setErrorMsg] = useState('')
  const [starting, setStarting] = useState(false)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/users?is_active=true')
      const data = await res.json()
      setUsers(data.data || [])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchUsers() }, [fetchUsers])
  useEffect(() => () => {
    if (pollRef.current) clearInterval(pollRef.current)
    if (timerRef.current) clearInterval(timerRef.current)
  }, [])

  const startPairing = async () => {
    if (!selectedUser) return
    setStarting(true)
    setErrorMsg('')
    try {
      const res = await fetch('/api/cards/pair/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: selectedUser.id }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Gagal memulai pairing')
        return
      }

      setSessionId(data.session_id)
      setSessionCode(data.session_code)
      setCountdown(data.expires_in)
      setStep('waiting')

      // Countdown
      timerRef.current = setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) {
            clearInterval(timerRef.current!)
            setStep('error')
            setErrorMsg('Waktu habis. Silakan coba lagi.')
            return 0
          }
          return c - 1
        })
      }, 1000)

      // Poll status tiap 2 detik
      pollRef.current = setInterval(async () => {
        try {
          const pollRes = await fetch(`/api/cards/pair/status?session_id=${data.session_id}`)
          const pollData = await pollRes.json()
          if (pollData.status === 'success') {
            clearInterval(pollRef.current!)
            clearInterval(timerRef.current!)
            setResult({ user_name: pollData.user_name, new_uid: pollData.new_uid })
            setStep('success')
          }
        } catch { /* ignore */ }
      }, 2000)
    } catch {
      setErrorMsg('Terjadi kesalahan')
    } finally {
      setStarting(false)
    }
  }

  const reset = () => {
    if (pollRef.current) clearInterval(pollRef.current)
    if (timerRef.current) clearInterval(timerRef.current)
    setStep('select')
    setSelectedUser(null)
    setSessionId('')
    setSessionCode('')
    setCountdown(0)
    setResult(null)
    setErrorMsg('')
    fetchUsers()
  }

  const [search, setSearch] = useState('')
  const filtered = users.filter(u =>
    u.full_name.toLowerCase().includes(search.toLowerCase()) ||
    (u.nim || '').includes(search)
  )

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">🪪 Pairing Kartu RFID</h1>
        <p className="page-subtitle">Daftarkan kartu baru untuk mahasiswa yang belum punya kartu</p>
      </div>

      {/* Steps */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1.5rem', fontSize: '0.85rem' }}>
        {(['select', 'waiting', 'success'] as Step[]).map((s, i) => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{
              width: 28, height: 28, borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.75rem', fontWeight: 700,
              background: step === s ? 'linear-gradient(135deg, #43e97b, #38f9d7)' : 'var(--bg-card)',
              border: `1px solid ${step === s ? 'transparent' : 'var(--border-color)'}`,
              color: step === s ? '#0a1a0f' : 'var(--text-muted)',
            }}>
              {i + 1}
            </div>
            <span style={{ color: step === s ? 'var(--text-primary)' : 'var(--text-muted)' }}>
              {s === 'select' ? 'Pilih User' : s === 'waiting' ? 'Tap Kartu' : 'Selesai'}
            </span>
            {i < 2 && <span style={{ color: 'var(--text-muted)' }}>→</span>}
          </div>
        ))}
      </div>

      {/* STEP 1: Select User */}
      {step === 'select' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 380px', gap: '1rem', alignItems: 'start' }}>
          <div className="glass-card" style={{ padding: '1.5rem' }}>
            <h2 style={{ fontWeight: 700, marginBottom: '1rem', fontSize: '1rem' }}>👤 Pilih Mahasiswa</h2>
            <input
              className="form-input"
              placeholder="Cari nama atau NIM..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ marginBottom: '1rem' }}
            />
            {loading ? (
              <div className="empty-state"><span className="spinner" /></div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: 400, overflowY: 'auto' }}>
                {filtered.map((user) => (
                  <div
                    key={user.id}
                    onClick={() => setSelectedUser(user)}
                    style={{
                      padding: '0.75rem 1rem', borderRadius: 10, cursor: 'pointer',
                      border: `1px solid ${selectedUser?.id === user.id ? 'var(--accent-green)' : 'var(--border-color)'}`,
                      background: selectedUser?.id === user.id ? 'rgba(104,211,145,0.08)' : 'var(--bg-card)',
                      transition: 'all 0.15s',
                      display: 'flex', alignItems: 'center', gap: '0.75rem',
                    }}
                  >
                    <div style={{
                      width: 36, height: 36, borderRadius: '50%',
                      background: 'var(--gradient-brand)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '0.9rem', fontWeight: 700, color: '#fff', flexShrink: 0,
                    }}>
                      {user.full_name[0]}
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{user.full_name}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{user.nim || 'No NIM'}</div>
                    </div>
                    {selectedUser?.id === user.id && (
                      <CheckCircle size={16} style={{ marginLeft: 'auto', color: 'var(--accent-green)' }} />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {selectedUser && (
              <div className="glass-card" style={{ padding: '1.5rem' }}>
                <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>✅ Konfirmasi Pairing</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', fontSize: '0.875rem', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>User:</span>
                    <strong>{selectedUser.full_name}</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>NIM:</span>
                    <span>{selectedUser.nim || '—'}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>WhatsApp:</span>
                    <span style={{ color: 'var(--accent-green)' }}>{selectedUser.phone || '—'}</span>
                  </div>
                </div>
                {errorMsg && (
                  <div style={{ padding: '0.6rem', background: 'rgba(252,129,129,0.1)', borderRadius: 8, fontSize: '0.82rem', color: 'var(--accent-red)', marginBottom: '1rem' }}>
                    ⚠️ {errorMsg}
                  </div>
                )}
                <button
                  className="btn btn-success"
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={startPairing}
                  disabled={starting}
                >
                  {starting ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Memulai...</> : <><CreditCard size={15} /> Mulai Pairing</>}
                </button>
              </div>
            )}
            <div className="glass-card" style={{ padding: '1.25rem' }}>
              <h3 style={{ fontWeight: 600, marginBottom: '0.75rem', fontSize: '0.9rem' }}>💡 Cara Pairing</h3>
              <ol style={{ paddingLeft: '1.25rem', lineHeight: 2, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <li>Pilih mahasiswa yang akan didaftarkan</li>
                <li>Klik "Mulai Pairing"</li>
                <li>ESP32 masuk <strong>Pairing Mode</strong></li>
                <li>Mahasiswa tap kartu di ESP32 (maks 60 detik)</li>
                <li>Kartu otomatis terdaftar ✅</li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Waiting */}
      {step === 'waiting' && (
        <div style={{ maxWidth: 480, margin: '0 auto' }}>
          <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📡</div>
            <h2 style={{ fontWeight: 700, fontSize: '1.2rem', marginBottom: '0.5rem' }}>Menunggu Tap Kartu</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              Untuk: <strong>{selectedUser?.full_name}</strong>
            </p>
            <div style={{
              width: 90, height: 90, borderRadius: '50%', margin: '0 auto 1.5rem',
              border: `4px solid ${countdown > 30 ? 'var(--accent-green)' : 'var(--accent-orange)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1.6rem', fontWeight: 800,
              color: countdown > 30 ? 'var(--accent-green)' : 'var(--accent-orange)',
            }}>
              {countdown}
            </div>
            <div style={{ padding: '0.875rem', background: 'rgba(104,211,145,0.06)', borderRadius: 10, border: '1px solid rgba(104,211,145,0.15)', marginBottom: '1.5rem', fontSize: '0.85rem' }}>
              <span className="live-dot" style={{ marginRight: '0.5rem' }} />
              ESP32 sudah masuk Pairing Mode — minta mahasiswa tap kartu sekarang!
            </div>
            <button className="btn btn-ghost" onClick={reset} style={{ width: '100%', justifyContent: 'center' }}>Batalkan</button>
          </div>
        </div>
      )}

      {/* STEP 3: Success */}
      {step === 'success' && result && (
        <div style={{ maxWidth: 480, margin: '0 auto' }}>
          <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
            <div style={{ fontSize: '3.5rem', marginBottom: '1rem' }}>🎉</div>
            <h2 style={{ fontWeight: 700, color: 'var(--accent-green)', marginBottom: '0.5rem' }}>Pairing Berhasil!</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>{result.user_name}</p>
            <div style={{ padding: '1rem', background: 'var(--bg-card)', borderRadius: 12, marginBottom: '1.5rem' }}>
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.4rem' }}>UID KARTU BARU</div>
              <code style={{ color: 'var(--accent-green)', fontFamily: 'monospace', fontSize: '1.2rem', letterSpacing: '0.1em' }}>
                {result.new_uid}
              </code>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginBottom: '1.5rem', fontSize: '0.875rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-green)' }}>
                <CheckCircle size={15} /> Kartu terdaftar di sistem
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-green)' }}>
                <CheckCircle size={15} /> WhatsApp konfirmasi dikirim
              </div>
            </div>
            <button className="btn btn-success" onClick={reset} style={{ width: '100%', justifyContent: 'center' }}>
              <RefreshCw size={14} /> Pairing User Lain
            </button>
          </div>
        </div>
      )}

      {step === 'error' && (
        <div style={{ maxWidth: 480, margin: '0 auto' }}>
          <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
            <AlertCircle size={48} style={{ color: 'var(--accent-red)', marginBottom: '1rem' }} />
            <h2 style={{ fontWeight: 700, color: 'var(--accent-red)', marginBottom: '0.5rem' }}>Pairing Gagal</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>{errorMsg}</p>
            <button className="btn btn-ghost" onClick={reset} style={{ width: '100%', justifyContent: 'center' }}>Coba Lagi</button>
          </div>
        </div>
      )}
    </>
  )
}
