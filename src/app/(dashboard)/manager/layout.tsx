import { requireRole } from '@/lib/auth/session';
import { currentMonth } from '@/lib/validations/review';
import { ManagerShell } from '@/components/manager/shell';

export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  const { profile, email } = await requireRole('manager');
  return (
    <ManagerShell name={profile.full_name} id={profile.id} email={email} current={currentMonth()}>
      {children}
    </ManagerShell>
  );
}
