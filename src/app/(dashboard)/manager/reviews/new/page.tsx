import { requireRole } from '@/lib/auth/session';
import { createClient } from '@/lib/supabase/server';
import { getDirectory } from '@/lib/services/employee.service';
import { currentMonth, employeeIdSchema } from '@/lib/validations/review';
import { monthFor, type PageQuery } from '@/lib/performance';
import { ReviewForm } from '@/components/manager/review-form';

export const metadata = { title: 'Create review' };

export default async function NewReview({ searchParams }: { searchParams: Promise<PageQuery> }) {
  await requireRole('manager');
  const query = await searchParams;
  const current = currentMonth();
  const month = monthFor(query.month, current);
  const directory = await getDirectory(await createClient(), { month });
  const parsed = employeeIdSchema.safeParse(query.employeeId);
  const employeeId = parsed.success ? parsed.data.toLowerCase() : '';
  const valid = directory.employees.some((employee) => employee.id === employeeId);
  return (
    <ReviewForm
      key={month + employeeId}
      initial={directory}
      current={current}
      initialEmployee={valid ? employeeId : ''}
      invalidEmployee={query.employeeId !== undefined && !valid}
      invalidMonth={query.month !== undefined && query.month !== month}
    />
  );
}
