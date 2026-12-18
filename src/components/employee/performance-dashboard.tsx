import { Badge, Empty, Initials, PageHeader } from '@/components/manager/shared';
import { InsightsPanel } from '@/components/insights/insights-panel';
import { Trend } from '@/components/manager/trend';
import { categories, monthLabel, rating } from '@/lib/performance';

import { ReviewFeedback, ReviewHistory } from './review-history';

import type { EmployeePerformance } from '@/types/api.types';

type Props = {
  performance: EmployeePerformance;
  current: string;
};

export function PerformanceDashboard({ performance, current }: Props) {
  const { employee, latestReview, reviews, trend } = performance;

  const completed = reviews.some((review) => review.reviewMonth === current);

  // Limit the chart to the six most recent calendar months.
  // Keep missing months as null rather than displaying false zero ratings.
  const trendByMonth = new Map(trend.map((point) => [point.month, point]));

  const points = Array.from({ length: 6 }, (_, index) => {
    const date = new Date(`${current}-01T00:00:00Z`);

    date.setUTCMonth(date.getUTCMonth() - (5 - index));

    const month = date.toISOString().slice(0, 7);

    const point = trendByMonth.get(month);

    return {
      month,
      outputQuality: point?.outputQuality ?? null,
      attendance: point?.attendance ?? null,
      teamwork: point?.teamwork ?? null,
    };
  });

  return (
    <div className="stack">
      <PageHeader title="My performance" description="Your monthly ratings and manager feedback." />

      <section
        aria-label="My profile"
        className="panel section-pad flex flex-wrap items-center gap-x-10 gap-y-4"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3 max-xl:basis-full">
          <Initials name={employee.fullName} />
          <h2 className="subheading wrap-anywhere">{employee.fullName}</h2>
        </div>
        <dl className="grid w-full gap-3 border-t border-border pt-4 sm:grid-cols-3 xl:w-auto xl:max-w-2/3 xl:gap-8 xl:border-t-0 xl:pt-0">
          {[
            ['Employee code', employee.employeeCode],
            ['Department', employee.department],
            ['Designation', employee.jobTitle],
          ].map(([label, value]) => (
            <div key={label} className="flex min-w-0 items-baseline justify-between gap-3 sm:block">
              <dt className="caption shrink-0">{label}</dt>
              <dd className="text-right font-semibold wrap-anywhere sm:mt-1 sm:text-left">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section
        aria-label="Performance summary"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4"
      >
        <article className="panel section-pad col-span-2 flex flex-wrap items-center justify-between gap-2 sm:col-span-1 sm:block">
          <div>
            <h2 className="text-muted-foreground">Current review status</h2>
            <p className="mt-1 font-semibold sm:mt-3 sm:text-lg">{monthLabel(current)}</p>
          </div>
          <div data-testid="employee-review-status" className="sm:mt-2">
            <Badge status={completed ? 'completed' : 'pending'} />
          </div>
        </article>
        <article className="panel section-pad">
          <h2 className="text-muted-foreground">Latest overall rating</h2>
          <p
            data-testid="employee-overall-rating"
            className="mt-2 text-2xl font-semibold tracking-tight sm:text-[28px]"
          >
            {rating(latestReview?.overallRating ?? null)}
          </p>
          <p className="caption mt-1">
            {latestReview ? monthLabel(latestReview.reviewMonth) : 'No submitted review'}
          </p>
        </article>
        <article className="panel section-pad">
          <h2 className="text-muted-foreground">Total reviews</h2>
          <p
            data-testid="employee-review-count"
            className="mt-2 text-2xl font-semibold tracking-tight sm:text-[28px]"
          >
            {reviews.length}
          </p>
          <a
            href="#review-history"
            className="inline-flex min-h-6 items-center gap-2 text-[13px] font-medium underline underline-offset-4"
          >
            View history
          </a>
        </article>
      </section>
      <section aria-labelledby="latest-review-heading" className="panel section-pad">
        <h2 id="latest-review-heading" className="subheading mb-4">
          Latest review{latestReview && ' · ' + monthLabel(latestReview.reviewMonth)}
        </h2>
        {!completed && latestReview && (
          <p className="mb-4 rounded-control bg-warning-bg px-4 py-3 text-warning">
            Your {monthLabel(current)} review is pending. These ratings and comments are from{' '}
            {monthLabel(latestReview.reviewMonth)}.
          </p>
        )}

        {latestReview ? (
          <div className="space-y-6">
            <dl className="grid gap-3 sm:grid-cols-3">
              {categories.map(({ key, label, color }) => (
                <div
                  key={key}
                  className="grid grid-cols-[1fr_auto] items-center gap-2 rounded-control border border-border p-4 sm:block"
                >
                  <dt className="text-sm text-muted-foreground">{label}</dt>

                  <dd className="text-xl font-semibold tracking-tight sm:mt-2 sm:text-2xl">
                    {rating(latestReview[key])}
                  </dd>

                  <div aria-hidden="true" className="col-span-2 flex gap-1 sm:mt-4">
                    {Array.from({ length: 5 }, (_, index) => (
                      <span
                        key={index}
                        className="h-2 flex-1 rounded-full"
                        style={{
                          background: index < latestReview[key] ? color : 'var(--cp-muted)',
                        }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </dl>

            <div className="border-t border-border pt-5">
              <ReviewFeedback review={latestReview} />
            </div>
          </div>
        ) : (
          <Empty title="No performance ratings yet">
            Your output quality, attendance, teamwork and manager feedback will appear here once a
            review is submitted.
          </Empty>
        )}
      </section>

      <Trend points={points} title="Performance trend" />

      <InsightsPanel endpoint="/api/employee/insights" reviewCount={reviews.length} />

      <ReviewHistory reviews={reviews} />
    </div>
  );
}
