import Sidebar from '@/components/Sidebar'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Dashboard | Absensi IoT UMY',
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{
        marginLeft: 240,
        flex: 1,
        padding: '2rem',
        minHeight: '100vh',
        background: 'var(--bg-primary)',
      }}>
        {children}
      </main>
    </div>
  )
}
