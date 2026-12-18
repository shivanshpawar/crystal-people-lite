import { Directory } from '@/components/manager/directory';
import { requireRole } from '@/lib/auth/session';
import { monthFor, type PageQuery } from '@/lib/performance';
import { getDirectory } from '@/lib/services/employee.service';
import { createClient } from '@/lib/supabase/server';
import { currentMonth } from '@/lib/validations/review';

export const metadata = { title: 'Employees' };

export default async function EmployeesPage({
  searchParams,
}: {
  searchParams: Promise<PageQuery>;
}) {
  await requireRole('manager');
  const month = monthFor((await searchParams).month, currentMonth());
  const employees = await getDirectory(await createClient(), { month });
  return <Directory key={month} initial={employees} />;
}
