import type { Metadata } from 'next';

import { requireRole } from '@/lib/auth/session';
import { ROLES } from '@/lib/auth/roles';

export const metadata: Metadata = {
  title: 'Employee Dashboard',
};

export default async function EmployeePage() {
  const session = await requireRole(ROLES.EMPLOYEE);

  return (
    <section className="space-y-6">
      <div>
        <p className="mb-2 text-sm font-medium text-slate-500">Employee workspace</p>

        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
          Welcome, {session.profile.full_name}.
        </h1>

        <p className="mt-2 text-sm text-slate-600">
          Understand your performance and professional growth.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="mb-4 flex items-center gap-2">
          <span className="size-2 rounded-full bg-emerald-500" />

          <p className="text-sm font-medium text-emerald-700">Employee authorization verified</p>
        </div>

        <dl className="grid gap-4 sm:grid-cols-3">
          <div>
            <dt className="text-xs text-slate-500">Employee code</dt>
            <dd className="mt-1 text-sm font-medium">{session.profile.employee_code}</dd>
          </div>

          <div>
            <dt className="text-xs text-slate-500">Department</dt>
            <dd className="mt-1 text-sm font-medium">{session.profile.department}</dd>
          </div>

          <div>
            <dt className="text-xs text-slate-500">Designation</dt>
            <dd className="mt-1 text-sm font-medium">{session.profile.job_title}</dd>
          </div>
        </dl>
      </div>

      <p className="text-sm text-slate-500">
        Performance history, manager feedback and Crystal Insights will be implemented in the
        upcoming milestones.
      </p>
    </section>
  );
}
