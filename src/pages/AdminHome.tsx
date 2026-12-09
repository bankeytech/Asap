import { ShieldCheck } from 'lucide-react'
import { RoleShell } from '../components/RoleShell'

export function AdminHome() {
  return (
    <RoleShell
      roleLabel="Admin"
      accentClass="bg-slate-900 text-white"
      icon={ShieldCheck}
    >
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Admin Console</h2>
        <p className="mt-1 text-sm text-slate-600">
          Your admin shell is ready. Landmarks, fares, driver approvals, and daily/weekly
          access passes will be managed here next.
        </p>
      </section>
    </RoleShell>
  )
}
