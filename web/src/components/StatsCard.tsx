'use client'

import { useEffect, useRef, useState } from 'react'

interface StatsCardProps {
  title: string
  value: number
  icon: string
  colorClass?: 'green' | 'orange' | 'purple' | 'default'
  subtitle?: string
}

export default function StatsCard({
  title,
  value,
  icon,
  colorClass = 'default',
  subtitle,
}: StatsCardProps) {
  const [displayed, setDisplayed] = useState(0)
  const prevValue = useRef(value)

  useEffect(() => {
    // Animasi angka naik
    if (value === prevValue.current && displayed === value) return

    const start = displayed
    const end = value
    const duration = 600
    const startTime = performance.now()

    const animate = (currentTime: number) => {
      const elapsed = currentTime - startTime
      const progress = Math.min(elapsed / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3) // ease-out cubic

      setDisplayed(Math.round(start + (end - start) * eased))

      if (progress < 1) {
        requestAnimationFrame(animate)
      }
    }

    requestAnimationFrame(animate)
    prevValue.current = value
  }, [value])

  const gradients = {
    green:   'var(--gradient-green)',
    orange:  'var(--gradient-orange)',
    purple:  'var(--gradient-brand)',
    default: 'var(--gradient-blue)',
  }

  const glows = {
    green:   'rgba(104, 211, 145, 0.15)',
    orange:  'rgba(246, 173, 85, 0.15)',
    purple:  'rgba(183, 148, 244, 0.15)',
    default: 'rgba(99, 179, 237, 0.15)',
  }

  return (
    <div
      className={`stat-card ${colorClass}`}
      style={{
        background: `radial-gradient(ellipse at top right, ${glows[colorClass]}, transparent 60%), var(--bg-card)`,
      }}
    >
      {/* Icon */}
      <div style={{
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'space-between',
        marginBottom: '1rem',
      }}>
        <div style={{
          width: 44, height: 44,
          borderRadius: 12,
          background: gradients[colorClass],
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.3rem',
        }}>
          {icon}
        </div>
      </div>

      {/* Value */}
      <div style={{
        fontSize: '2.2rem',
        fontWeight: 800,
        letterSpacing: '-0.04em',
        lineHeight: 1,
        background: gradients[colorClass],
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
        marginBottom: '0.4rem',
        animation: 'countUp 0.4s ease',
      }}>
        {displayed}
      </div>

      {/* Title */}
      <div style={{
        fontSize: '0.875rem',
        fontWeight: 600,
        color: 'var(--text-primary)',
        marginBottom: '0.2rem',
      }}>
        {title}
      </div>

      {/* Subtitle */}
      {subtitle && (
        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          {subtitle}
        </div>
      )}
    </div>
  )
}
