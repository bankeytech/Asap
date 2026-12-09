import { Car } from 'lucide-react'
import { RoleShell } from '../components/RoleShell'

export function DriverHome() {
  return (
    <RoleShell
      roleLabel="Driver"
      accentClass="bg-amber-100 text-amber-900"
      icon={Car}
    >
      <section className="rounded-2xl border border-dashed border-slate-300 bg-white p-5">
        <h2 className="text-base font-semibold text-slate-900">Driver Home</h2>
        <p className="mt-1 text-sm text-slate-600">
          Your driver shell is ready. Access pass status, online toggle, and incoming ride
          requests will live here next.
        </p>
      </section>
    </RoleShell>
  )
}
