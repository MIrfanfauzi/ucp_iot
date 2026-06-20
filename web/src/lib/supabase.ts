import { createClient, SupabaseClient } from '@supabase/supabase-js'

// ── Types ──
export type User = {
  id: string
  full_name: string
  nim: string | null
  phone: string | null
  email: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

export type RfidCard = {
  id: string
  uid: string
  user_id: string
  label: string
  is_active: boolean
  created_at: string
  users?: User
}

export type AttendanceLog = {
  id: string
  user_id: string | null
  rfid_uid: string
  scan_type: 'masuk' | 'pulang' | 'denied'
  scanned_at: string
  whatsapp_sent: boolean
  notes: string | null
  users?: User
}

// ── Browser client (used in React components for Realtime) ──
function createBrowserClient(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
  return createClient(url, key)
}

let _browserClient: SupabaseClient | null = null

export function getSupabaseBrowser(): SupabaseClient {
  if (!_browserClient) {
    _browserClient = createBrowserClient()
  }
  return _browserClient
}

// Proxy object for backward-compat with components using supabaseBrowser.xxx()
export const supabaseBrowser = new Proxy({} as SupabaseClient, {
  get(_target, prop: string) {
    return (getSupabaseBrowser() as unknown as Record<string, unknown>)[prop]
  },
})

// ── Server admin client (one per request, for API routes) ──
export function getSupabaseAdmin(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || ''
  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

// Proxy for API routes using supabaseAdmin.from(...)
export const supabaseAdmin = new Proxy({} as SupabaseClient, {
  get(_target, prop: string) {
    return (getSupabaseAdmin() as unknown as Record<string, unknown>)[prop]
  },
})
