import { redirect } from 'next/navigation';

import { getAuthSession } from '@/lib/auth/session';
import { getDashboardPath } from '@/lib/auth/roles';

export default async function HomePage() {
  const session = await getAuthSession();

  if (!session) {
    redirect('/login');
  }

  redirect(getDashboardPath(session.profile.role));
}
