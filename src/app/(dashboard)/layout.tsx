import type { ReactNode } from 'react';

import { requireAuth } from '@/lib/auth/session';
import { LogoutButton } from '@/components/auth/logout-button';

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const session = await requireAuth();
  if (session.profile.role === 'manager') return children;

  return (
    <div className="min-h-dvh bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div>
            <p className="text-lg font-semibold tracking-tight text-slate-900">Crystal People</p>

            <p className="text-xs text-slate-500">Performance management workspace</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium text-slate-900">{session.profile.full_name}</p>

              <p className="text-xs text-slate-500 capitalize">{session.profile.role}</p>
            </div>

            <LogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-6 py-10">{children}</main>
    </div>
  );
}
