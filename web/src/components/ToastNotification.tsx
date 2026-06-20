'use client'

import { useEffect, useState } from 'react'
import { type AttendanceLog } from '@/lib/supabase'
import { formatDateTime, scanTypeLabel } from '@/lib/utils'
import { X } from 'lucide-react'

interface Toast {
  id: string
  log: AttendanceLog
}

interface ToastNotificationProps {
  log: AttendanceLog | null
}

export default function ToastNotification({ log }: ToastNotificationProps) {
  const [toasts, setToasts] = useState<Toast[]>([])

  useEffect(() => {
    if (!log) return

    const toast: Toast = {
      id: `${log.id}-${Date.now()}`,
      log,
    }

    setToasts((prev) => [toast, ...prev.slice(0, 4)])

    // Auto-dismiss setelah 5 detik
    const timer = setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== toast.id))
    }, 5000)

    return () => clearTimeout(timer)
  }, [log])

  const dismiss = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }

  if (toasts.length === 0) return null

  return (
    <div className="toast-container">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
      ))}
    </div>
  )
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  const { log } = toast
  const type = log.scan_type
  const name = log.users?.full_name || `UID: ${log.rfid_uid}`

  const icons = {
    masuk:  '✅',
    pulang: '👋',
    denied: '🚫',
  }

  const titles = {
    masuk:  'Absensi Masuk',
    pulang: 'Absensi Pulang',
    denied: 'Akses Ditolak',
  }

  return (
    <div className={`toast ${type}`}>
      <div style={{ fontSize: '1.4rem', lineHeight: 1 }}>{icons[type] || '📋'}</div>
      <div style={{ flex: 1 }}>
        <div style={{ fontWeight: 700, fontSize: '0.875rem', marginBottom: '0.1rem' }}>
          {titles[type] || 'Scan Baru'}
        </div>
        <div style={{ fontSize: '0.8rem', color: 'var(--text-primary)' }}>{name}</div>
        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
          {formatDateTime(log.scanned_at)}
        </div>
      </div>
      <button
        onClick={onDismiss}
        style={{
          background: 'none',
          border: 'none',
          color: 'var(--text-muted)',
          cursor: 'pointer',
          padding: '0.1rem',
          borderRadius: '4px',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
        }}
      >
        <X size={14} />
      </button>
    </div>
  )
}
