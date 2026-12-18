import type { ReactNode } from 'react';

import { EmployeeShell } from '@/components/employee/shell';
import { requireRole } from '@/lib/auth/session';
import { ROLES } from '@/lib/auth/roles';
import { currentMonth } from '@/lib/validations/review';

export default async function EmployeeLayout({ children }: { children: ReactNode }) {
  const { profile, email } = await requireRole(ROLES.EMPLOYEE);

  return (
    <EmployeeShell id={profile.id} email={email} name={profile.full_name} current={currentMonth()}>
      {children}
    </EmployeeShell>
  );
}
