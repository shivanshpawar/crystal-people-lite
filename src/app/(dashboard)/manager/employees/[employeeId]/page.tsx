import Link from 'next/link';
import { notFound } from 'next/navigation';
import { InsightsPanel } from '@/components/insights/insights-panel';
import { Icon } from '@/components/ui/artwork';
import { Badge, CreateLink, Empty, Initials } from '@/components/manager/shared';
import { Trend } from '@/components/manager/trend';
import { ApiError } from '@/lib/api/errors';
import { requireRole } from '@/lib/auth/session';
import { getEmployeeHistory } from '@/lib/services/employee.service';
import { createClient } from '@/lib/supabase/server';
import { currentMonth, employeeIdSchema } from '@/lib/validations/review';
import {
  categories,
  monthFor,
  monthLabel,
  rating,
  submittedAt,
  type PageQuery,
} from '@/lib/performance';
import type { Review } from '@/types/api.types';

export const metadata = { title: 'Employee performance' };

function ReviewContent({ review }: { review: Review }) {
  return (
    <div className="space-y-5">
      <dl className="grid gap-3 border-y border-border py-4 sm:grid-cols-3">
        {categories.map(({ key, label }) => (
          <div key={key} className="flex items-center justify-between gap-3 sm:justify-start">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-semibold">{rating(review[key])}</dd>
          </div>
        ))}
      </dl>
      <div>
        <h3 className="label">Manager feedback</h3>
        <p className="mt-2 leading-6 whitespace-pre-wrap text-body wrap-anywhere">
          {review.comment}
        </p>
        <p className="caption mt-3">
          Submitted <time dateTime={review.createdAt}>{submittedAt(review.createdAt)}</time>
        </p>
      </div>
    </div>
  );
}

type Props = { params: Promise<{ employeeId: string }>; searchParams: Promise<PageQuery> };

export default async function EmployeeDetail({ params, searchParams }: Props) {
  await requireRole('manager');
  const id = employeeIdSchema.safeParse((await params).employeeId);
  if (!id.success) notFound();
  const query = await searchParams;
  const month = monthFor(query.month, currentMonth());
  const { employee, reviews } = await getEmployeeHistory(await createClient(), id.data).catch(
    (error) => {
      if (error instanceof ApiError && error.status === 404) notFound();
      throw error;
    },
  );
  const selected = reviews.find((review) => review.reviewMonth === month);
  const featured = selected ?? reviews[0];
  const remaining = reviews.filter((review) => review.id !== featured?.id);
  const points = reviews
    .slice(0, 6)
    .reverse()
    .map(({ reviewMonth, outputQuality, attendance, teamwork }) => ({
      month: reviewMonth,
      outputQuality,
      attendance,
      teamwork,
    }));

  return (
    <div className="stack">
      <Link
        href={'/manager/employees?month=' + month}
        className="action w-fit text-muted-foreground"
      >
        <Icon name="arrow" className="rotate-180" />
        Back to employees
      </Link>
      {selected && query.submitted === selected.id && (
        <p
          role="status"
          className="rounded-control bg-success-bg px-4 py-3 font-medium text-success"
        >
          Review submitted for {employee.fullName} · {monthLabel(month)}
        </p>
      )}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-4">
          <Initials name={employee.fullName} />
          <div>
            <h1 className="title wrap-anywhere">{employee.fullName}</h1>
            <p className="mt-1 text-muted-foreground wrap-anywhere">
              {employee.employeeCode} · {employee.department} · {employee.jobTitle}
            </p>
          </div>
        </div>
        {selected ? <Badge status="completed" /> : <CreateLink month={month} id={employee.id} />}
      </header>
      {!selected && (
        <p className="text-muted-foreground">No review submitted for {monthLabel(month)}.</p>
      )}
      {featured ? (
        <>
          <section className="panel section-pad">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="caption mb-1">
                  {featured === reviews[0] ? 'Latest review' : 'Selected review'}
                </p>
                <h2 className="subheading">{monthLabel(featured.reviewMonth)}</h2>
              </div>
              <div className="text-right">
                <p className="caption">Overall rating</p>
                <p className="text-2xl font-semibold tracking-tight">
                  {rating(featured.overallRating)}
                </p>
              </div>
            </div>
            <ReviewContent review={featured} />
          </section>
          <Trend points={points} title="Performance trend" />
          <InsightsPanel
            key={employee.id}
            endpoint={`/api/manager/employees/${employee.id}/insights`}
            reviewCount={reviews.length}
          />
          {remaining.length > 0 && (
            <section className="panel section-pad">
              <h2 className="subheading mb-3">Review history</h2>
              {remaining.map((review) => (
                <details key={review.id} className="border-t border-border open:pb-5">
                  <summary className="py-4 font-medium">
                    <span className="float-right font-semibold">
                      {rating(review.overallRating)}
                    </span>
                    {monthLabel(review.reviewMonth)}{' '}
                    {review === reviews[0] && <span className="caption"> · Latest</span>}
                  </summary>
                  <ReviewContent review={review} />
                </details>
              ))}
            </section>
          )}
        </>
      ) : (
        <section className="panel">
          <Empty title="No review history">
            Submitted reviews and performance trends will appear here.
          </Empty>
        </section>
      )}
    </div>
  );
}
