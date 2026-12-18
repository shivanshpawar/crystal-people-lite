import { Directory } from '@/components/manager/directory';
import { requireRole } from '@/lib/auth/session';
import { monthFor, type PageQuery } from '@/lib/performance';
import { getDirectory } from '@/lib/services/employee.service';
import { getOverview } from '@/lib/services/overview.service';
import { createClient } from '@/lib/supabase/server';
import { currentMonth } from '@/lib/validations/review';

export const metadata = { title: 'Monthly reviews' };

export default async function ReviewsPage({ searchParams }: { searchParams: Promise<PageQuery> }) {
  await requireRole('manager');
  const month = monthFor((await searchParams).month, currentMonth());
  const supabase = await createClient();
  const [employees, overview] = await Promise.all([
    getDirectory(supabase, { month }),
    getOverview(supabase, month),
  ]);
  const { completedReviews, pendingReviews, completionPercentage } = overview;
  return (
    <Directory
      key={month}
      initial={employees}
      summary={{ completedReviews, pendingReviews, completionPercentage }}
    />
  );
}
