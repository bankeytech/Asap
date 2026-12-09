import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { authService, type AuthSession } from '../lib/authService'
import type { Profile } from '../lib/types'

interface AuthContextValue {
  session: AuthSession | null
  profile: Profile | null
  loading: boolean
  profileError: string | null
  refreshProfile: () => Promise<Profile | null>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [profileError, setProfileError] = useState<string | null>(null)

  const loadProfile = useCallback(async (userId: string) => {
    setProfileError(null)
    try {
      const nextProfile = await authService.getProfile(userId)
      setProfile(nextProfile)
      return nextProfile
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load profile.'
      setProfileError(message)
      setProfile(null)
      return null
    }
  }, [])

  useEffect(() => {
    let active = true

    async function bootstrap() {
      try {
        const currentSession = await authService.getSession()
        if (!active) return
        setSession(currentSession)
        if (currentSession) {
          await loadProfile(currentSession.userId)
        } else {
          setProfile(null)
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void bootstrap()

    const unsubscribe = authService.onAuthStateChange((nextSession) => {
      if (!active) return
      setSession(nextSession)

      if (!nextSession) {
        setProfile(null)
        setProfileError(null)
        setLoading(false)
        return
      }

      setLoading(true)
      void loadProfile(nextSession.userId).finally(() => {
        if (active) setLoading(false)
      })
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [loadProfile])

  const refreshProfile = useCallback(async () => {
    if (!session) return null
    return loadProfile(session.userId)
  }, [session, loadProfile])

  const signOut = useCallback(async () => {
    await authService.signOut()
    setSession(null)
    setProfile(null)
    setProfileError(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      profile,
      loading,
      profileError,
      refreshProfile,
      signOut,
    }),
    [session, profile, loading, profileError, refreshProfile, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider.')
  }
  return ctx
}
