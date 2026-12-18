import type { Metadata } from 'next';
import { redirect } from 'next/navigation';

import { LoginForm } from '@/components/auth/login-form';
import { Brand } from '@/components/ui/artwork';
import { getAuthSession } from '@/lib/auth/session';
import { getDashboardPath } from '@/lib/auth/roles';

export const metadata: Metadata = { title: 'Sign in' };

export default async function LoginPage() {
  const session = await getAuthSession();
  if (session) redirect(getDashboardPath(session.profile.role));

  return (
    <main className="flex min-h-dvh items-center justify-center px-4 py-8">
      <section
        className="panel flex w-full max-w-[432px] flex-col gap-6 p-6 sm:p-[35px]"
        aria-labelledby="welcome"
      >
        <div className="flex h-[68px] items-center justify-center">
          <Brand variant="primary" />
        </div>
        <header className="text-center">
          <h1 id="welcome" className="title">
            Welcome back
          </h1>
          <p className="mt-1.5 leading-5 text-muted-foreground">Sign in with your work account.</p>
        </header>
        <LoginForm />
        <p className="text-center text-[13px] leading-5 text-muted-foreground">
          Need access? Contact your administrator.
        </p>
      </section>
    </main>
  );
}
