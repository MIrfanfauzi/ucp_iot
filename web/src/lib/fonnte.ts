/**
 * Fonnte WhatsApp API Integration
 * Docs: https://fonnte.com/docs
 */

const FONNTE_TOKEN = process.env.FONNTE_TOKEN!
const LAB_NAME = process.env.NEXT_PUBLIC_LAB_NAME || 'Lab IoT - UMY'

export async function sendWhatsApp(phone: string, message: string): Promise<boolean> {
  if (!FONNTE_TOKEN) {
    console.warn('[Fonnte] Token tidak ada, skip WhatsApp')
    return false
  }

  // Pastikan format nomor benar (62xxx)
  const normalizedPhone = normalizePhone(phone)
  if (!normalizedPhone) {
    console.warn('[Fonnte] Nomor tidak valid:', phone)
    return false
  }

  try {
    const formData = new FormData()
    formData.append('target', normalizedPhone)
    formData.append('message', message)
    formData.append('delay', '2')
    formData.append('countryCode', '62')

    const res = await fetch('https://api.fonnte.com/send', {
      method: 'POST',
      headers: {
        Authorization: FONNTE_TOKEN,
      },
      body: formData,
    })

    const data = await res.json()
    if (data.status) {
      console.log('[Fonnte] Pesan terkirim ke', normalizedPhone)
      return true
    } else {
      console.error('[Fonnte] Gagal kirim:', data.reason)
      return false
    }
  } catch (err) {
    console.error('[Fonnte] Error:', err)
    return false
  }
}

// ── Template Pesan ──────────────────────────────────────────

export function buildMasukMessage(name: string, time: string, date: string): string {
  return `🟢 *ABSENSI BERHASIL*

Halo ${name}!
Anda telah *MASUK* pada:

📅 ${date}
⏰ ${time} WIB
📍 ${LAB_NAME}

Selamat beraktivitas! 🎓`
}

export function buildPulangMessage(name: string, time: string, date: string): string {
  return `🔵 *ABSENSI PULANG*

Halo ${name}!
Anda telah *PULANG* pada:

📅 ${date}
⏰ ${time} WIB
📍 ${LAB_NAME}

Terima kasih, sampai jumpa besok! 👋`
}

export function buildTransferMessage(name: string, oldUid: string, newUid: string, preservedLogs: number): string {
  return `🔄 *KARTU ANDA TELAH DIPINDAH*

Halo ${name}!

Kartu RFID Anda telah berhasil dipindahkan:

📤 Kartu Lama: ${oldUid} (nonaktif)
📥 Kartu Baru: ${newUid} (aktif) ✅

📊 ${preservedLogs} riwayat absensi tetap terjaga

Silakan gunakan kartu baru.

Jika ini bukan permintaan Anda, segera hubungi admin.`
}

export function buildPairingMessage(name: string, newUid: string): string {
  return `✅ *KARTU RFID DIDAFTARKAN*

Halo ${name}!

Kartu RFID Anda telah berhasil didaftarkan:

🪪 UID: ${newUid}
📍 ${LAB_NAME}

Silakan gunakan kartu ini untuk absensi.

Jika ini bukan permintaan Anda, segera hubungi admin.`
}

export function buildCardResetMessage(name: string, uid: string, reason: string): string {
  return `⚠️ *KARTU RFID DIRESET*

Halo ${name}!

Kartu RFID Anda dengan UID ${uid} telah direset.

Alasan: ${reason}

Kartu tersebut tidak dapat digunakan lagi.
Silakan hubungi admin untuk mendaftarkan kartu pengganti.`
}

export function buildDeniedAdminMessage(uid: string, time: string): string {
  return `🔴 *AKSES DITOLAK*

Terjadi percobaan akses dengan kartu tidak terdaftar:

🔑 UID: ${uid}
⏰ ${time} WIB
📍 ${LAB_NAME}

Harap segera cek sistem! ⚠️`
}


// ── Helpers ──────────────────────────────────────────────────

function normalizePhone(phone: string): string | null {
  if (!phone) return null
  // Hapus semua non-digit
  const digits = phone.replace(/\D/g, '')
  // Konversi 08xx → 628xx
  if (digits.startsWith('0')) return '62' + digits.slice(1)
  if (digits.startsWith('62')) return digits
  if (digits.startsWith('8')) return '62' + digits
  return null
}
