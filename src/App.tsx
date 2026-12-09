import { LazyMotion, domAnimation } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AuthProvider, useAuth } from './hooks/useAuth'
import { ROLE_HOME_PATH } from './lib/types'
import { AdminHome } from './pages/AdminHome'
import { AuthPage } from './pages/AuthPage'
import { DriverHome } from './pages/DriverHome'
import { StudentHome } from './pages/StudentHome'

function RoleRedirect() {
  const { session, profile, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-800" />
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/auth" replace />
  }

  if (!profile) {
    // Route through /student so ProtectedRoute renders the profile recovery UI.
    return <Navigate to="/student" replace />
  }

  return <Navigate to={ROLE_HOME_PATH[profile.role]} replace />
}

export function App() {
  return (
    <LazyMotion features={domAnimation} strict>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<RoleRedirect />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route
              path="/student"
              element={
                <ProtectedRoute allowedRole="student">
                  <StudentHome />
                </ProtectedRoute>
              }
            />
            <Route
              path="/driver"
              element={
                <ProtectedRoute allowedRole="driver">
                  <DriverHome />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRole="admin">
                  <AdminHome />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </LazyMotion>
  )
}

export default App
