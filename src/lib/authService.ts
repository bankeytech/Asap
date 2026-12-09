import { isSupabaseConfigured, supabase } from './supabase'
import type { Profile } from './types'

export interface AuthSession {
  userId: string
  phone: string | null
}

export interface SendOtpParams {
  phone: string
  mode: 'login' | 'signup'
  fullName?: string
  studentId?: string
}

export interface VerifyOtpParams {
  phone: string
  token: string
  signupProfile?: {
    fullName: string
    studentId?: string
  }
}

export interface ProfileUpdate {
  full_name?: string
  student_id?: string | null
}

/**
 * Provider-agnostic auth contract.
 * Swap out `supabaseAuthService` below to change the underlying auth backend
 * without editing any UI components or route guards.
 */
export interface AuthService {
  isConfigured: boolean
  sendOtp(params: SendOtpParams): Promise<void>
  verifyOtp(params: VerifyOtpParams): Promise<AuthSession | null>
  getSession(): Promise<AuthSession | null>
  getProfile(userId: string): Promise<Profile | null>
  updateProfile(userId: string, patch: ProfileUpdate): Promise<Profile>
  signOut(): Promise<void>
  onAuthStateChange(callback: (session: AuthSession | null) => void): () => void
}

/**
 * Normalizes Nigerian and E.164 phone numbers into `+234...` / `+<country>...` format.
 * Examples:
 *   08012345678    -> +2348012345678
 *   2348012345678  -> +2348012345678
 *   +2348012345678 -> +2348012345678
 */
export function normalizePhone(raw: string): string {
  const cleaned = raw.replace(/[\s\-()]/g, '')
  if (!cleaned) return ''

  if (cleaned.startsWith('+')) {
    return cleaned
  }
  if (cleaned.startsWith('0') && cleaned.length === 11) {
    return `+234${cleaned.slice(1)}`
  }
  if (cleaned.startsWith('234') && cleaned.length === 13) {
    return `+${cleaned}`
  }
  return cleaned
}

export function isValidE164Phone(phone: string): boolean {
  return /^\+[1-9]\d{7,14}$/.test(phone)
}

function assertConfigured(): void {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase is not configured. Copy .env.example to .env and set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.',
    )
  }
}

function mapSupabaseError(message: string, mode?: 'login' | 'signup'): string {
  const lower = message.toLowerCase()
  if (mode === 'login' && lower.includes('signups not allowed')) {
    return 'No account found for this phone number. Switch to Sign Up to create one.'
  }
  if (lower.includes('token has expired') || lower.includes('invalid')) {
    return 'Invalid or expired OTP code. Please double-check and try again.'
  }
  return message
}

const supabaseAuthService: AuthService = {
  isConfigured: isSupabaseConfigured,

  async sendOtp({ phone, mode, fullName, studentId }) {
    assertConfigured()
    const normalized = normalizePhone(phone)
    if (!isValidE164Phone(normalized)) {
      throw new Error('Enter a valid phone number (e.g. 08012345678 or +2348012345678).')
    }

    const metadata =
      mode === 'signup'
        ? {
            full_name: fullName?.trim() ?? '',
            student_id: studentId?.trim() || null,
          }
        : undefined

    const { error } = await supabase.auth.signInWithOtp({
      phone: normalized,
      options: {
        shouldCreateUser: mode === 'signup',
        data: metadata,
      },
    })

    if (error) {
      throw new Error(mapSupabaseError(error.message, mode))
    }
  },

  async verifyOtp({ phone, token, signupProfile }) {
    assertConfigured()
    const normalized = normalizePhone(phone)
    const code = token.trim()

    if (!/^\d{6}$/.test(code)) {
      throw new Error('Enter the 6-digit OTP code.')
    }

    const { data, error } = await supabase.auth.verifyOtp({
      phone: normalized,
      token: code,
      type: 'sms',
    })

    if (error) {
      throw new Error(mapSupabaseError(error.message))
    }

    const user = data.user
    if (!user) return null

    // If signup form supplied name/student ID, ensure profile has them saved
    // (covers cases where the DB trigger created an empty full_name or user re-verified).
    if (signupProfile?.fullName.trim()) {
      const existing = await this.getProfile(user.id)
      if (existing && (!existing.full_name || signupProfile.studentId?.trim())) {
        await this.updateProfile(user.id, {
          full_name: existing.full_name || signupProfile.fullName.trim(),
          student_id: existing.student_id ?? (signupProfile.studentId?.trim() || null),
        })
      }
    }

    return {
      userId: user.id,
      phone: user.phone ?? null,
    }
  },

  async getSession() {
    if (!isSupabaseConfigured) return null
    const { data, error } = await supabase.auth.getSession()
    if (error || !data.session?.user) return null
    return {
      userId: data.session.user.id,
      phone: data.session.user.phone ?? null,
    }
  },

  async getProfile(userId: string) {
    if (!isSupabaseConfigured) return null
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, phone, role, student_id, created_at')
      .eq('id', userId)
      .maybeSingle()

    if (error) {
      throw new Error(error.message)
    }

    return data as Profile | null
  },

  async updateProfile(userId: string, patch: ProfileUpdate) {
    assertConfigured()
    const { data, error } = await supabase
      .from('profiles')
      .update({
        ...(patch.full_name !== undefined ? { full_name: patch.full_name } : {}),
        ...(patch.student_id !== undefined ? { student_id: patch.student_id } : {}),
      })
      .eq('id', userId)
      .select('id, full_name, phone, role, student_id, created_at')
      .single()

    if (error) {
      throw new Error(error.message)
    }

    return data as Profile
  },

  async signOut() {
    if (!isSupabaseConfigured) return
    const { error } = await supabase.auth.signOut()
    if (error) {
      throw new Error(error.message)
    }
  },

  onAuthStateChange(callback) {
    if (!isSupabaseConfigured) {
      return () => {}
    }

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        callback({
          userId: session.user.id,
          phone: session.user.phone ?? null,
        })
      } else {
        callback(null)
      }
    })

    return () => {
      data.subscription.unsubscribe()
    }
  },
}

export const authService: AuthService = supabaseAuthService
