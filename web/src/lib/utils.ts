
/**
 * Format waktu WIB dari ISO string
 * e.g. "2026-06-20T07:30:00.000Z" → "14:30"
 */
export function formatTimeWIB(isoString: string): string {
  try {
    const date = new Date(isoString)
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).format(date).replace(/\./g, ':')
  } catch {
    return '--:--'
  }
}

/**
 * Format tanggal Indonesia dari ISO string
 * e.g. "2026-06-20T07:30:00.000Z" → "Senin, 20 Juni 2026"
 */
export function formatDateID(isoString: string): string {
  try {
    const date = new Date(isoString)
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(date)
  } catch {
    return '--'
  }
}

/**
 * Format tanggal pendek: "20 Jun 2026"
 */
export function formatDateShort(isoString: string): string {
  try {
    const date = new Date(isoString)
    return new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(date)
  } catch {
    return '--'
  }
}

/**
 * Format datetime lengkap: "20 Jun 2026, 07:30"
 */
export function formatDateTime(isoString: string): string {
  try {
    const date = new Date(isoString)
    const formattedDate = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(date)
    
    const formattedTime = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }).format(date).replace(/\./g, ':')
    
    return `${formattedDate}, ${formattedTime}`
  } catch {
    return '--'
  }
}

/**
 * Tanggal hari ini dalam format YYYY-MM-DD (WIB)
 * Digunakan untuk filter query Supabase
 */
export function todayWIB(): string {
  try {
    const now = new Date()
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Jakarta',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(now)
  } catch {
    const now = new Date()
    const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000)
    return wib.toISOString().split('T')[0]
  }
}

/**
 * Start & end of day dalam UTC untuk query Supabase
 */
export function todayRange(): { start: string; end: string } {
  const today = todayWIB()
  // WIB UTC+7 → mulai hari ini 00:00 WIB = 17:00 UTC hari sebelumnya
  const start = `${today}T00:00:00+07:00`
  const end = `${today}T23:59:59+07:00`
  return { start, end }
}

/**
 * Label scan_type → teks tampilan
 */
export function scanTypeLabel(scanType: string): string {
  const labels: Record<string, string> = {
    masuk: 'MASUK',
    pulang: 'PULANG',
    denied: 'DITOLAK',
  }
  return labels[scanType] || scanType.toUpperCase()
}

/**
 * Warna badge untuk scan_type
 */
export function scanTypeBadgeClass(scanType: string): string {
  const classes: Record<string, string> = {
    masuk: 'badge-masuk',
    pulang: 'badge-pulang',
    denied: 'badge-denied',
  }
  return classes[scanType] || 'badge-default'
}

/**
 * Capitalize first letter
 */
export function capitalize(str: string): string {
  return str.charAt(0).toUpperCase() + str.slice(1)
}
