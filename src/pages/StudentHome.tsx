import { GraduationCap } from 'lucide-react'
import { RoleShell } from '../components/RoleShell'

export function StudentHome() {
  return (
    <RoleShell
      roleLabel="Student"
      accentClass="bg-emerald-100 text-emerald-900"
      icon={GraduationCap}
    >
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Student Home</h2>
        <p className="mt-1 text-sm text-slate-600">
          Your student dashboard is ready. Landmark ride requests and in-app chat will live
          here next.
        </p>
      </section>
    </RoleShell>
  )
}
