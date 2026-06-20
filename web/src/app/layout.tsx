import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Sistem Absensi IoT - Lab UMY',
  description: 'Sistem absensi berbasis RFID menggunakan ESP32 dan Next.js untuk Lab IoT Universitas Muhammadiyah Yogyakarta',
  keywords: ['absensi', 'RFID', 'IoT', 'ESP32', 'UMY', 'Next.js'],
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="id">
      <head>
        <meta name="theme-color" content="#0a0f1e" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  )
}
