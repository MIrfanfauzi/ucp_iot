'use client'

import { useEffect, useRef, useState } from 'react'
import { supabaseBrowser, type AttendanceLog } from '@/lib/supabase'
import { formatDateTime, scanTypeLabel } from '@/lib/utils'
import { Wifi, WifiOff } from 'lucide-react'

interface LiveFeedProps {
  initialLogs: AttendanceLog[]
  onNewScan?: (log: AttendanceLog) => void
}

export default function LiveFeed({ initialLogs, onNewScan }: LiveFeedProps) {
  const [logs, setLogs] = useState<AttendanceLog[]>(initialLogs)
  const [connected, setConnected] = useState(false)
  const feedRef = useRef<HTMLDivElement>(null)
  const [newIds, setNewIds] = useState<Set<string>>(new Set())

  useEffect(() => {
    const channel = supabaseBrowser
      .channel('attendance-live')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'attendance_logs',
        },
        async (payload) => {
          // Fetch log baru beserta data user
          const { data } = await supabaseBrowser
            .from('attendance_logs')
            .select('*, users(id, full_name, nim, phone)')
            .eq('id', payload.new.id)
            .single()

          if (data) {
            const newLog = data as AttendanceLog
            setLogs((prev) => [newLog, ...prev.slice(0, 49)])
            setNewIds((prev) => new Set(prev).add(newLog.id))

            // Remove animasi setelah 3 detik
            setTimeout(() => {
              setNewIds((prev) => {
                const next = new Set(prev)
                next.delete(newLog.id)
                return next
              })
            }, 3000)

            onNewScan?.(newLog)

            // Scroll ke atas
            feedRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
          }
        }
      )
      .subscribe((status) => {
        setConnected(status === 'SUBSCRIBED')
      })

    return () => {
      supabaseBrowser.removeChannel(channel)
    }
  }, [onNewScan])

  return (
    <div className="glass-card" style={{ height: '420px', display: 'flex', flexDirection: 'column' }}>
      {/* Header */}
      <div style={{
        padding: '1rem 1.25rem',
        borderBottom: '1px solid var(--border-color)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span className="live-dot" />
          <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Live Feed Absensi</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.75rem' }}>
          {connected ? (
            <>
              <Wifi size={13} style={{ color: 'var(--accent-green)' }} />
              <span style={{ color: 'var(--accent-green)' }}>Real-time</span>
            </>
          ) : (
            <>
              <WifiOff size={13} style={{ color: 'var(--text-muted)' }} />
              <span style={{ color: 'var(--text-muted)' }}>Connecting...</span>
            </>
          )}
        </div>
      </div>

      {/* Feed List */}
      <div
        ref={feedRef}
        style={{ flex: 1, overflowY: 'auto', padding: '0.5rem' }}
      >
        {logs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📋</div>
            <p>Belum ada log hari ini</p>
          </div>
        ) : (
          logs.map((log) => (
            <FeedItem
              key={log.id}
              log={log}
              isNew={newIds.has(log.id)}
            />
          ))
        )}
      </div>
    </div>
  )
}

function FeedItem({ log, isNew }: { log: AttendanceLog; isNew: boolean }) {
  const name = log.users?.full_name || 'Unknown'
  const nim = log.users?.nim || ''
  const time = formatDateTime(log.scanned_at)
  const type = log.scan_type

  const colors = {
    masuk:  { dot: 'var(--accent-green)',  bg: 'rgba(104,211,145,0.06)' },
    pulang: { dot: 'var(--accent-orange)', bg: 'rgba(246,173,85,0.06)' },
    denied: { dot: 'var(--accent-red)',    bg: 'rgba(252,129,129,0.06)' },
  }
  const c = colors[type] || colors.denied

  return (
    <div
      className={isNew ? 'animate-slide-in' : ''}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        padding: '0.65rem 0.75rem',
        borderRadius: '10px',
        background: isNew ? c.bg : 'transparent',
        border: isNew ? `1px solid ${c.dot}22` : '1px solid transparent',
        transition: 'all 0.3s ease',
        marginBottom: '0.25rem',
      }}
    >
      {/* Dot */}
      <div style={{
        width: 10, height: 10,
        borderRadius: '50%',
        background: c.dot,
        flexShrink: 0,
        boxShadow: isNew ? `0 0 8px ${c.dot}` : 'none',
      }} />

      {/* Info */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: '0.875rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {type === 'denied' ? `UID: ${log.rfid_uid}` : name}
        </div>
        {nim && (
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {nim}
          </div>
        )}
      </div>

      {/* Badge + Time */}
      <div style={{ textAlign: 'right', flexShrink: 0 }}>
        <span className={`badge badge-${type}`}>{scanTypeLabel(type)}</span>
        <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
          {time}
        </div>
      </div>
    </div>
  )
}
