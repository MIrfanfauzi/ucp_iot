'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  CreditCard,
  ClipboardList,
  LogOut,
  Wifi,
  FileBarChart,
} from 'lucide-react'

const navItems = [
  { href: '/dashboard',            icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/dashboard/attendance', icon: ClipboardList,   label: 'Log Absensi' },
  { href: '/dashboard/reports',    icon: FileBarChart,    label: 'Laporan Absensi' },
  { href: '/dashboard/users',      icon: Users,           label: 'Data Mahasiswa' },
  { href: '/dashboard/cards',      icon: CreditCard,      label: 'Kartu RFID' },
]

export default function Sidebar() {
  const pathname = usePathname()

  return (
    <div className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <div style={{
            width: 36, height: 36,
            borderRadius: 10,
            background: 'linear-gradient(135deg, #667eea, #764ba2)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.1rem',
            flexShrink: 0,
          }}>
            📡
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: '0.9rem', lineHeight: 1.2 }}>
              Absensi IoT
            </div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              Lab IoT - UMY
            </div>
          </div>
        </div>

        {/* Status indikator */}
        <div style={{
          marginTop: '0.875rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.4rem',
          fontSize: '0.72rem',
          color: 'var(--accent-green)',
        }}>
          <span className="live-dot" style={{ width: 6, height: 6 }} />
          <span>Sistem Aktif</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="sidebar-nav">
        <div style={{
          fontSize: '0.68rem',
          fontWeight: 600,
          color: 'var(--text-muted)',
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          padding: '0 0.5rem',
          marginBottom: '0.5rem',
        }}>
          Menu
        </div>

        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = pathname === item.href ||
            (item.href !== '/dashboard' && pathname.startsWith(item.href))

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={17} />
              {item.label}
            </Link>
          )
        })}
      </nav>

      {/* Bottom */}
      <div style={{
        padding: '1rem 0.75rem',
        borderTop: '1px solid var(--border-color)',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.5rem 0.875rem',
          borderRadius: 10,
          background: 'rgba(99,179,237,0.06)',
          border: '1px solid rgba(99,179,237,0.12)',
          marginBottom: '0.5rem',
        }}>
          <Wifi size={14} style={{ color: 'var(--accent-cyan)' }} />
          <div>
            <div style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--accent-cyan)' }}>
              ESP32 Ready
            </div>
            <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
              /api/device/scan
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
