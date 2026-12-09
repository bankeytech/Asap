import { LogOut, type LucideIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useAuth } from '../hooks/useAuth'
import { PageTransition } from './PageTransition'

interface RoleShellProps {
  roleLabel: string
  accentClass: string
  icon: LucideIcon
  children: ReactNode
}

export function RoleShell({
  roleLabel,
  accentClass,
  icon: Icon,
  children,
}: RoleShellProps) {
  const { profile, signOut } = useAuth()
  const [signingOut, setSigningOut] = useState(false)

  async function handleLogout() {
    setSigningOut(true)
    try {
      await signOut()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-md items-center justify-between gap-3 px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${accentClass}`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-slate-900">
                CampusRide FUTA
              </p>
              <span className="inline-block text-xs font-medium text-slate-500">
                {roleLabel}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleLogout()}
            disabled={signingOut}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 active:bg-slate-100 disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" />
            <span>{signingOut ? 'Signing out…' : 'Logout'}</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-md px-4 py-5">
        <PageTransition className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
              Signed in as
            </p>
            <p className="mt-1 text-base font-semibold text-slate-900">
              {profile?.full_name || 'CampusRide User'}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              {profile?.phone && <span>{profile.phone}</span>}
              {profile?.student_id && <span>ID: {profile.student_id}</span>}
            </div>
          </section>

          {children}
        </PageTransition>
      </main>
    </div>
  )
}
