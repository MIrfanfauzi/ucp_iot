'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import type { RfidCard } from '@/lib/supabase'
import { ArrowRightLeft, RefreshCw, CheckCircle, Clock, AlertCircle } from 'lucide-react'

type Step = 'select' | 'waiting' | 'success' | 'error'

interface TransferSession {
  session_id: string
  session_code: string
  user_name: string
  old_uid: string
  expires_in: number
}

interface TransferResult {
  user_name: string
  old_uid: string
  new_uid: string
  preserved_logs: number
}

export default function TransferPage() {
  const [cards, setCards] = useState<RfidCard[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedCard, setSelectedCard] = useState<RfidCard | null>(null)
  const [step, setStep] = useState<Step>('select')
  const [session, setSession] = useState<TransferSession | null>(null)
  const [result, setResult] = useState<TransferResult | null>(null)
  const [countdown, setCountdown] = useState(0)
  const [errorMsg, setErrorMsg] = useState('')
  const [starting, setStarting] = useState(false)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchCards = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/cards?is_active=true')
      const data = await res.json()
      setCards((data.data || []).filter((c: RfidCard) => c.status === 'active'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { fetchCards() }, [fetchCards])

  // Cleanup
  useEffect(() => {
    return () => {
      if (pollRef.current) clearInterval(pollRef.current)
      if (timerRef.current) clearInterval(timerRef.current)
    }
  }, [])

  const startTransfer = async () => {
    if (!selectedCard) return
    setStarting(true)
    setErrorMsg('')
    try {
      const res = await fetch('/api/cards/transfer/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ old_uid: selectedCard.uid }),
      })
      const data = await res.json()
      if (!res.ok || !data.success) {
        setErrorMsg(data.error || 'Gagal memulai transfer')
        return
      }

      setSession(data)
      setCountdown(data.expires_in)
      setStep('waiting')

      // Countdown timer
      timerRef.current = setInterval(() => {
        setCountdown((c) => {
          if (c <= 1) {
            clearInterval(timerRef.current!)
            if (step === 'waiting') {
              setStep('error')
              setErrorMsg('Waktu habis. Silakan coba lagi.')
            }
            return 0
          }
          return c - 1
        })
      }, 1000)

      // Poll session status tiap 2 detik
      pollRef.current = setInterval(async () => {
        try {
          const pollRes = await fetch(`/api/cards/transfer/status?session_id=${data.session_id}`)
          const pollData = await pollRes.json()
          if (pollData.status === 'success') {
            clearInterval(pollRef.current!)
            clearInterval(timerRef.current!)
            setResult({
              user_name: pollData.user_name,
              old_uid: pollData.old_uid,
              new_uid: pollData.new_uid,
              preserved_logs: pollData.preserved_logs,
            })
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
    setSelectedCard(null)
    setSession(null)
    setResult(null)
    setErrorMsg('')
    setCountdown(0)
    fetchCards()
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">🔄 Transfer Kartu RFID</h1>
        <p className="page-subtitle">Pindahkan kartu rusak ke kartu baru — riwayat absensi tetap terjaga</p>
      </div>

      {/* Step indicator */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.5rem',
        marginBottom: '1.5rem',
        fontSize: '0.85rem',
      }}>
        {(['select', 'waiting', 'success'] as Step[]).map((s, i) => (
          <div key={s} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div style={{
              width: 28, height: 28, borderRadius: '50%',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '0.75rem', fontWeight: 700,
              background: step === s
                ? 'var(--gradient-blue)'
                : (i < ['select','waiting','success'].indexOf(step))
                  ? 'rgba(104,211,145,0.2)'
                  : 'var(--bg-card)',
              border: `1px solid ${step === s ? 'transparent' : 'var(--border-color)'}`,
              color: step === s ? '#fff' : 'var(--text-muted)',
            }}>
              {i + 1}
            </div>
            <span style={{ color: step === s ? 'var(--text-primary)' : 'var(--text-muted)' }}>
              {s === 'select' ? 'Pilih Kartu' : s === 'waiting' ? 'Tap Kartu Baru' : 'Selesai'}
            </span>
            {i < 2 && <span style={{ color: 'var(--text-muted)' }}>→</span>}
          </div>
        ))}
      </div>

      {/* STEP 1: Pilih Kartu */}
      {step === 'select' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', alignItems: 'start' }}>
          <div className="glass-card" style={{ padding: '1.5rem' }}>
            <h2 style={{ fontWeight: 700, marginBottom: '1rem', fontSize: '1rem' }}>
              💳 Pilih Kartu yang Akan Ditransfer
            </h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '1rem' }}>
              Pilih kartu yang rusak/ingin diganti. Riwayat absensi akan dipreserve.
            </p>
            {loading ? (
              <div className="empty-state"><span className="spinner" /></div>
            ) : cards.length === 0 ? (
              <div className="empty-state">
                <div className="empty-state-icon">💳</div>
                <p>Tidak ada kartu aktif</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {cards.map((card) => (
                  <div
                    key={card.id}
                    onClick={() => setSelectedCard(card)}
                    style={{
                      padding: '0.875rem 1rem',
                      borderRadius: 12,
                      border: `1px solid ${selectedCard?.id === card.id ? 'var(--accent-blue)' : 'var(--border-color)'}`,
                      background: selectedCard?.id === card.id ? 'rgba(99,179,237,0.08)' : 'var(--bg-card)',
                      cursor: 'pointer',
                      transition: 'all 0.15s',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.75rem',
                    }}
                  >
                    <div style={{
                      width: 36, height: 36, borderRadius: 8,
                      background: selectedCard?.id === card.id ? 'var(--gradient-blue)' : 'var(--bg-card)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '1rem', border: '1px solid var(--border-color)',
                    }}>
                      💳
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, fontFamily: 'monospace', letterSpacing: '0.05em' }}>
                        {card.uid}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                        {card.users?.full_name || '—'} {card.users?.nim ? `(${card.users.nim})` : ''}
                      </div>
                    </div>
                    {selectedCard?.id === card.id && (
                      <span style={{ color: 'var(--accent-blue)' }}>✓</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Info + Aksi */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {selectedCard && (
              <div className="glass-card" style={{ padding: '1.5rem' }}>
                <h3 style={{ fontWeight: 600, marginBottom: '1rem' }}>📋 Konfirmasi Transfer</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', fontSize: '0.875rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Kartu Lama:</span>
                    <code style={{ color: 'var(--accent-red)', fontFamily: 'monospace' }}>{selectedCard.uid}</code>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-muted)' }}>Pemilik:</span>
                    <span style={{ fontWeight: 500 }}>{selectedCard.users?.full_name || '—'}</span>
                  </div>
                  <div className="divider" />
                  <div style={{
                    padding: '0.75rem',
                    background: 'rgba(104,211,145,0.06)',
                    borderRadius: 8,
                    border: '1px solid rgba(104,211,145,0.15)',
                    fontSize: '0.8rem',
                    color: 'var(--text-secondary)',
                  }}>
                    ✅ Semua riwayat absensi akan tetap terjaga setelah transfer
                  </div>
                </div>
                {errorMsg && (
                  <div style={{ marginTop: '1rem', padding: '0.6rem', background: 'rgba(252,129,129,0.1)', borderRadius: 8, fontSize: '0.85rem', color: 'var(--accent-red)' }}>
                    ⚠️ {errorMsg}
                  </div>
                )}
                <button
                  className="btn btn-primary"
                  style={{ width: '100%', marginTop: '1.25rem', justifyContent: 'center' }}
                  onClick={startTransfer}
                  disabled={starting}
                >
                  {starting ? <><span className="spinner" style={{ width: 14, height: 14 }} /> Memulai...</> : <><ArrowRightLeft size={16} /> Mulai Transfer</>}
                </button>
              </div>
            )}

            <div className="glass-card" style={{ padding: '1.25rem' }}>
              <h3 style={{ fontWeight: 600, marginBottom: '0.75rem', fontSize: '0.9rem' }}>ℹ️ Cara Kerja Transfer</h3>
              <ol style={{ paddingLeft: '1.25rem', lineHeight: 2, fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                <li>Pilih kartu lama yang ingin diganti</li>
                <li>Klik "Mulai Transfer"</li>
                <li>ESP32 otomatis masuk <strong>Transfer Mode</strong></li>
                <li>Ridho tap kartu BARU di ESP32 (maks 90 detik)</li>
                <li>Sistem transfer otomatis — history preserved ✅</li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: Waiting */}
      {step === 'waiting' && session && (
        <div style={{ maxWidth: 520, margin: '0 auto' }}>
          <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>📡</div>
            <h2 style={{ fontWeight: 700, fontSize: '1.2rem', marginBottom: '0.5rem' }}>
              Menunggu Tap Kartu Baru
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', marginBottom: '1.5rem' }}>
              Untuk: <strong>{session.user_name}</strong> · Kartu Lama: <code style={{ color: 'var(--accent-red)' }}>{session.old_uid}</code>
            </p>

            {/* Countdown */}
            <div style={{
              width: 100, height: 100, borderRadius: '50%', margin: '0 auto 1.5rem',
              border: `4px solid ${countdown > 30 ? 'var(--accent-green)' : countdown > 10 ? 'var(--accent-orange)' : 'var(--accent-red)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1.8rem', fontWeight: 800,
              color: countdown > 30 ? 'var(--accent-green)' : countdown > 10 ? 'var(--accent-orange)' : 'var(--accent-red)',
              transition: 'border-color 0.5s, color 0.5s',
            }}>
              {countdown}
            </div>

            <div style={{
              padding: '1rem',
              background: 'rgba(99,179,237,0.06)',
              borderRadius: 12,
              border: '1px solid rgba(99,179,237,0.15)',
              marginBottom: '1.5rem',
              fontSize: '0.875rem',
            }}>
              <div style={{ marginBottom: '0.5rem' }}>
                <span className="live-dot" style={{ marginRight: '0.5rem' }} />
                ESP32 sudah masuk Transfer Mode
              </div>
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
                📋 Instruksi: Pergi ke ESP32 dan tap <strong>kartu BARU</strong> sekarang!
              </p>
            </div>

            <button className="btn btn-ghost" onClick={reset} style={{ width: '100%', justifyContent: 'center' }}>
              Batalkan Transfer
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Success */}
      {step === 'success' && result && (
        <div style={{ maxWidth: 520, margin: '0 auto' }}>
          <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
            <div style={{ fontSize: '3.5rem', marginBottom: '1rem' }}>🎉</div>
            <h2 style={{ fontWeight: 700, fontSize: '1.3rem', marginBottom: '0.5rem', color: 'var(--accent-green)' }}>
              Transfer Berhasil!
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>
              {result.user_name}
            </p>

            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '1rem',
              padding: '1rem', background: 'var(--bg-card)', borderRadius: 12, marginBottom: '1.5rem',
            }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>KARTU LAMA</div>
                <code style={{ color: 'var(--accent-red)', fontFamily: 'monospace', fontSize: '1rem' }}>{result.old_uid}</code>
              </div>
              <ArrowRightLeft size={20} style={{ color: 'var(--accent-blue)' }} />
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.3rem' }}>KARTU BARU</div>
                <code style={{ color: 'var(--accent-green)', fontFamily: 'monospace', fontSize: '1rem' }}>{result.new_uid}</code>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--accent-green)' }}>
                <CheckCircle size={16} /> {result.preserved_logs} riwayat absensi tetap terjaga
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--accent-green)' }}>
                <CheckCircle size={16} /> Notifikasi WhatsApp dikirim
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.875rem', color: 'var(--accent-green)' }}>
                <CheckCircle size={16} /> Kartu lama otomatis nonaktif
              </div>
            </div>

            <button className="btn btn-success" onClick={reset} style={{ width: '100%', justifyContent: 'center' }}>
              <RefreshCw size={14} /> Transfer Kartu Lain
            </button>
          </div>
        </div>
      )}

      {/* Error */}
      {step === 'error' && (
        <div style={{ maxWidth: 520, margin: '0 auto' }}>
          <div className="glass-card" style={{ padding: '2rem', textAlign: 'center' }}>
            <AlertCircle size={48} style={{ color: 'var(--accent-red)', marginBottom: '1rem' }} />
            <h2 style={{ fontWeight: 700, color: 'var(--accent-red)', marginBottom: '0.5rem' }}>Transfer Gagal</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem' }}>{errorMsg}</p>
            <button className="btn btn-ghost" onClick={reset} style={{ width: '100%', justifyContent: 'center' }}>
              Coba Lagi
            </button>
          </div>
        </div>
      )}
    </>
  )
}
