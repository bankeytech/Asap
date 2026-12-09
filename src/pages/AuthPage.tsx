import {
  AlertCircle,
  ArrowLeft,
  Car,
  KeyRound,
  Loader2,
  Phone,
  User,
  IdCard,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { PageTransition } from '../components/PageTransition'
import { useAuth } from '../hooks/useAuth'
import { authService, normalizePhone } from '../lib/authService'
import { ROLE_HOME_PATH } from '../lib/types'

type AuthMode = 'login' | 'signup'
type Step = 'phone' | 'otp'

export function AuthPage() {
  const { session, profile, loading, refreshProfile } = useAuth()
  const navigate = useNavigate()

  const [mode, setMode] = useState<AuthMode>('login')
  const [step, setStep] = useState<Step>('phone')
  const [phone, setPhone] = useState('')
  const [fullName, setFullName] = useState('')
  const [studentId, setStudentId] = useState('')
  const [otp, setOtp] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)

  if (!loading && session && profile) {
    return <Navigate to={ROLE_HOME_PATH[profile.role]} replace />
  }

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode)
    setStep('phone')
    setOtp('')
    setError(null)
    setInfo(null)
  }

  async function handleSendOtp(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setInfo(null)

    if (mode === 'signup' && !fullName.trim()) {
      setError('Please enter your full name.')
      return
    }

    setSubmitting(true)
    try {
      await authService.sendOtp({
        phone,
        mode,
        fullName: mode === 'signup' ? fullName : undefined,
        studentId: mode === 'signup' ? studentId : undefined,
      })
      setStep('otp')
      setInfo(`Enter the 6-digit OTP for ${normalizePhone(phone)}.`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send OTP.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleVerifyOtp(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      const verifiedSession = await authService.verifyOtp({
        phone,
        token: otp,
        signupProfile:
          mode === 'signup'
            ? { fullName, studentId: studentId.trim() || undefined }
            : undefined,
      })

      if (verifiedSession) {
        const nextProfile =
          (await refreshProfile()) ?? (await authService.getProfile(verifiedSession.userId))
        if (nextProfile) {
          navigate(ROLE_HOME_PATH[nextProfile.role], { replace: true })
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'OTP verification failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col justify-center bg-slate-50 px-4 py-8">
      <PageTransition className="mx-auto w-full max-w-md space-y-5">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-900 text-white shadow-xs">
            <Car className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-xl font-bold tracking-tight text-slate-900">
            CampusRide FUTA
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Quick campus rides across FUTA landmarks
          </p>
        </div>

        {!authService.isConfigured && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <p>
              Supabase credentials are missing. Copy <code>.env.example</code> to{' '}
              <code>.env</code> and add your project URL and anon key.
            </p>
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`min-h-10 rounded-lg text-sm font-semibold transition ${
                mode === 'login'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode('signup')}
              className={`min-h-10 rounded-lg text-sm font-semibold transition ${
                mode === 'signup'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign Up
            </button>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          {info && !error && (
            <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
              {info}
            </div>
          )}

          {step === 'phone' ? (
            <form onSubmit={(e) => void handleSendOtp(e)} className="mt-4 space-y-4">
              {mode === 'signup' && (
                <>
                  <div>
                    <label
                      htmlFor="full-name"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Full Name
                    </label>
                    <div className="relative mt-1.5">
                      <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="full-name"
                        type="text"
                        required
                        autoComplete="name"
                        placeholder="e.g. Adebayo Tunde"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="min-h-11 w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-800 focus:ring-2 focus:ring-emerald-800/15 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="student-id"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Student ID{' '}
                      <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <div className="relative mt-1.5">
                      <IdCard className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        id="student-id"
                        type="text"
                        placeholder="e.g. CSC/21/0123"
                        value={studentId}
                        onChange={(e) => setStudentId(e.target.value)}
                        className="min-h-11 w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-800 focus:ring-2 focus:ring-emerald-800/15 focus:outline-none"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label
                  htmlFor="phone"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Phone Number
                </label>
                <div className="relative mt-1.5">
                  <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="phone"
                    type="tel"
                    inputMode="tel"
                    required
                    autoComplete="tel"
                    placeholder="08012345678 or +2348012345678"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="min-h-11 w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-800 focus:ring-2 focus:ring-emerald-800/15 focus:outline-none"
                  />
                </div>
                <p className="mt-1.5 text-xs text-slate-500">
                  We never share your phone number with drivers or riders.
                </p>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800 active:bg-emerald-950 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{submitting ? 'Sending OTP…' : 'Send SMS Code'}</span>
              </button>
            </form>
          ) : (
            <form onSubmit={(e) => void handleVerifyOtp(e)} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="otp"
                  className="block text-xs font-semibold text-slate-700"
                >
                  6-Digit Verification Code
                </label>
                <div className="relative mt-1.5">
                  <KeyRound className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    required
                    placeholder="123456"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    className="min-h-11 w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-center text-lg font-semibold tracking-[0.35em] text-slate-900 placeholder:tracking-normal placeholder:text-slate-400 focus:border-emerald-800 focus:ring-2 focus:ring-emerald-800/15 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting || otp.length < 6}
                className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-4 text-sm font-semibold text-white transition hover:bg-emerald-800 active:bg-emerald-950 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{submitting ? 'Verifying…' : 'Verify & Continue'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep('phone')
                  setOtp('')
                  setError(null)
                  setInfo(null)
                }}
                className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Change phone number
              </button>
            </form>
          )}
        </div>

        <p className="text-center text-xs text-slate-500">
          Dev mode: use a Supabase test phone number &amp; fixed OTP.
        </p>
      </PageTransition>
    </div>
  )
}
