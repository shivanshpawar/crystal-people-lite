import Link from 'next/link';
import { CreateLink, PageHeader, Identity, Badge, Empty } from '@/components/manager/shared';
import { Trend } from '@/components/manager/trend';
import { Icon } from '@/components/ui/artwork';
import { requireRole } from '@/lib/auth/session';
import { getOverview } from '@/lib/services/overview.service';
import { createClient } from '@/lib/supabase/server';
import { currentMonth } from '@/lib/validations/review';
import {
  categories,
  monthFor,
  monthLabel,
  rating,
  reviewLink,
  type PageQuery,
} from '@/lib/performance';

export const metadata = { title: 'Team overview' };

function Metric({
  label,
  value,
  hint,
  icon,
  percent,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  icon: 'check' | 'reviews' | 'clock' | 'employees';
  percent: number | null;
  tone: string;
}) {
  return (
    <div className="panel flex min-h-[146px] flex-col justify-between gap-2 p-3.5 sm:p-5">
      <div className="flex justify-between gap-1 text-[13px] text-muted-foreground sm:text-sm">
        {label}
        <Icon name={icon} className="hidden sm:block" />
      </div>
      <p className="text-2xl font-semibold tracking-[-.03em] sm:text-[32px] sm:leading-10">
        {value}
      </p>
      <div className="flex gap-1" aria-hidden="true">
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i} className="h-[7px] flex-1 overflow-hidden rounded-full bg-muted">
            <span
              className={`block h-full rounded-full ${tone}`}
              style={{ width: Math.min(100, Math.max(0, (percent ?? 0) * 8 - i * 100)) + '%' }}
            />
          </span>
        ))}
      </div>
      <p className="caption">{hint}</p>
    </div>
  );
}

export default async function Overview({ searchParams }: { searchParams: Promise<PageQuery> }) {
  await requireRole('manager');
  const month = monthFor((await searchParams).month, currentMonth());
  const data = await getOverview(await createClient(), month);
  const {
    totalEmployees,
    completedReviews,
    pendingReviews,
    completionPercentage,
    averageOverallRating,
  } = data;
  const scores = [data.averageOutputQuality, data.averageAttendance, data.averageTeamwork];
  const pendingLink = '/manager/reviews?month=' + month + '&status=pending';

  return (
    <div className="stack">
      <PageHeader
        title="Team overview"
        description={`${monthLabel(month)} review cycle · ${totalEmployees} employees`}
      >
        {pendingReviews ? (
          <CreateLink month={month} />
        ) : (
          <Link className="secondary" href={'/manager/reviews?month=' + month}>
            View reviews <Icon name="arrow" />
          </Link>
        )}
      </PageHeader>
      <div className="grid gap-5 xl:grid-cols-2">
        <section aria-label="Review metrics" className="grid grid-cols-2 gap-3 sm:gap-4">
          <Metric
            label="Reviews complete"
            value={`${completedReviews} of ${totalEmployees}`}
            hint={`${pendingReviews} remaining`}
            icon="check"
            percent={completionPercentage}
            tone="bg-brand"
          />
          <Metric
            label="Average rating"
            value={rating(averageOverallRating)}
            hint={completedReviews ? `${completedReviews} submitted reviews` : 'No ratings yet'}
            icon="reviews"
            percent={averageOverallRating === null ? null : averageOverallRating * 20}
            tone="bg-success"
          />
          <Metric
            label="Completion rate"
            value={completionPercentage + '%'}
            hint="Monthly progress"
            icon="employees"
            percent={completionPercentage}
            tone="bg-info"
          />
          <Metric
            label="Pending reviews"
            value={String(pendingReviews)}
            hint={
              pendingReviews
                ? 'Awaiting feedback'
                : totalEmployees
                  ? 'All reviews complete'
                  : 'No employees'
            }
            icon="clock"
            percent={totalEmployees ? 100 - completionPercentage : 0}
            tone="bg-warning"
          />
        </section>
        <section
          aria-label="Pending review queue"
          className="panel flex flex-col px-4 pt-4 sm:px-6 sm:pt-6"
        >
          <div className="flex items-center justify-between gap-3 pb-3">
            <h2 className="subheading">Up next</h2>
            <Link
              className="flex min-h-8 items-center gap-2 text-[13px] font-medium text-muted-foreground hover:underline"
              href={pendingLink}
            >
              {pendingReviews > 3
                ? 'View all ' + pendingReviews + ' pending'
                : 'View pending reviews'}
              <Icon name="right" />
            </Link>
          </div>
          {data.pendingEmployees.length ? (
            <ul className="flex flex-1 flex-col">
              {data.pendingEmployees.slice(0, 3).map((employee) => (
                <li className="flex flex-1 border-t border-border" key={employee.id}>
                  <Link
                    className="group flex min-h-[72px] flex-1 items-center justify-between gap-2 py-3"
                    href={reviewLink(month, employee.id)}
                    aria-label={'Create review for ' + employee.fullName}
                  >
                    <Identity employee={employee} />
                    <span className="flex items-center gap-3 sm:gap-8">
                      <span className="hidden min-[410px]:inline">
                        <Badge status="pending" />
                      </span>
                      <Icon name="arrow" />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <Empty title={totalEmployees ? 'All reviews complete' : 'No employees'}>
              There are no pending reviews this month.
            </Empty>
          )}
        </section>
      </div>
      <Trend
        points={data.trend.map((item) => ({
          month: item.month,
          outputQuality: item.averageOutputQuality,
          attendance: item.averageAttendance,
          teamwork: item.averageTeamwork,
        }))}
      />
      <section
        aria-label="Monthly category averages"
        className="panel flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4"
      >
        {categories.map(({ key, label }, i) => (
          <div key={key} className="flex w-full items-center justify-between gap-3 sm:w-auto">
            <span className="text-sm text-muted-foreground">{label}</span>
            <strong className="font-semibold">{rating(scores[i])}</strong>
          </div>
        ))}
        <Link className="action" href={'/manager/employees?month=' + month}>
          View employees <Icon name="arrow" />
        </Link>
      </section>
    </div>
  );
}
