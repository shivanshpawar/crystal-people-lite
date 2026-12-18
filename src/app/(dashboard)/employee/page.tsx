import type { Metadata } from 'next';

import { PerformanceDashboard } from '@/components/employee/performance-dashboard';

import { requireRole } from '@/lib/auth/session';
import { ROLES } from '@/lib/auth/roles';
import { createClient } from '@/lib/supabase/server';
import { getEmployeePerformance } from '@/lib/services/review.service';
import { currentMonth } from '@/lib/validations/review';

import type { Profile } from '@/types/api.types';

export const metadata: Metadata = {
  title: 'My performance',
};

export default async function EmployeePage() {
  const { profile } = await requireRole(ROLES.EMPLOYEE);

  const employee: Profile = {
    id: profile.id,
    fullName: profile.full_name,
    employeeCode: profile.employee_code,
    department: profile.department,
    jobTitle: profile.job_title,
    role: profile.role,
  };

  const supabase = await createClient();

  const performance = await getEmployeePerformance(supabase, employee);

  return <PerformanceDashboard performance={performance} current={currentMonth()} />;
}
