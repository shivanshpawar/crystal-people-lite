import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { LoginForm } from '@/components/auth/login-form';
import { getAuthSession } from '@/lib/auth/session';
import { getDashboardPath } from '@/lib/auth/roles';

export const metadata: Metadata = {
  title: 'Sign in',
};

export default async function LoginPage() {
  const session = await getAuthSession();

  if (session) {
    redirect(getDashboardPath(session.profile.role));
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-slate-50 px-6 py-12">
      <section className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <header className="mb-8">
          <p className="mb-6 text-xs font-semibold tracking-widest text-slate-500 uppercase">
            Crystal People
          </p>

          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Welcome back.</h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Sign in to access your performance workspace.
          </p>
        </header>

        <LoginForm />

        <footer className="mt-8 border-t border-slate-100 pt-5">
          <p className="text-center text-xs leading-5 text-slate-500">
            Internal performance management workspace.
            <br />
            Contact your administrator for account access.
          </p>
        </footer>
      </section>
    </main>
  );
}
