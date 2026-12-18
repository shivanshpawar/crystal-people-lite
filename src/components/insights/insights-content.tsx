import { monthLabel, rating } from '@/lib/performance';

import type {
  InsightCriterion,
  InsightsResult,
  PerformanceAnalytics,
} from '@/types/insights.types';

const criterionLabels: Record<InsightCriterion, string> = {
  outputQuality: 'Output quality',
  attendance: 'Attendance',
  teamwork: 'Teamwork',
};

function periodLabel(analytics: PerformanceAnalytics) {
  if (!analytics.reviewPeriod) return 'No review period';
  const { from, to } = analytics.reviewPeriod;
  return from === to ? monthLabel(from) : `${monthLabel(from)} – ${monthLabel(to)}`;
}

function Evidence({ months }: { months: string[] }) {
  return (
    <p className="caption mt-2">Evidence: {months.map((month) => monthLabel(month)).join(', ')}</p>
  );
}

export function InsightsContent({ result }: { result: InsightsResult }) {
  const { analytics, insights } = result;
  if (!insights) {
    return (
      <div className="rounded-control bg-muted px-4 py-5 text-center">
        <p className="font-semibold">No performance review history</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Insights will be available after a review is submitted.
        </p>
      </div>
    );
  }

  const generated = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(result.generatedAt));
  const planSections: [string, string[]][] = [
    ['Next 30 days', insights.developmentPlan.days30],
    ['Next 60 days', insights.developmentPlan.days60],
    ['Next 90 days', insights.developmentPlan.days90],
  ];

  return (
    <div className="mt-6 space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ['Reviews analyzed', analytics.analyzedReviewCount],
          ['Latest overall', rating(analytics.latestOverall)],
          ['Average overall', rating(analytics.averageOverall)],
          ['Review period', periodLabel(analytics)],
        ].map(([label, value]) => (
          <div key={label} className="rounded-control border border-border p-3">
            <p className="caption">{label}</p>
            <p className="mt-1 font-semibold wrap-anywhere">{value}</p>
          </div>
        ))}
      </div>

      <section aria-labelledby="insight-summary">
        <h3 id="insight-summary" className="label">
          Performance summary
        </h3>
        <p className="mt-2 leading-6 text-body wrap-anywhere">{insights.summary}</p>
        <p className="mt-3 leading-6 text-body wrap-anywhere">
          <span className="font-semibold">Trend: </span>
          {insights.trendInterpretation}
        </p>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-control border border-border p-4">
          <h3 className="label">Key strengths</h3>
          <div className="mt-3 space-y-4">
            {insights.strengths.map((item) => (
              <article key={item.title}>
                <p className="font-semibold">{item.title}</p>
                <p className="mt-1 text-sm leading-5 text-body">{item.explanation}</p>
                <Evidence months={item.evidenceMonths} />
              </article>
            ))}
          </div>
        </section>
        <section className="rounded-control border border-border p-4">
          <h3 className="label">Development opportunities</h3>
          <div className="mt-3 space-y-4">
            {insights.developmentAreas.map((item) => (
              <article key={item.title}>
                <p className="font-semibold">{item.title}</p>
                <p className="mt-1 text-sm leading-5 text-body">{item.explanation}</p>
                <p className="mt-2 text-sm leading-5 text-body">
                  <span className="font-semibold">Suggested action: </span>
                  {item.recommendedAction}
                </p>
                <Evidence months={item.evidenceMonths} />
              </article>
            ))}
          </div>
        </section>
      </div>

      <section aria-labelledby="insight-plan">
        <h3 id="insight-plan" className="label">
          30/60/90-day development plan
        </h3>
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {planSections.map(([label, actions]) => (
            <article key={label} className="rounded-control bg-muted p-4">
              <p className="font-semibold">{label}</p>
              <ul className="mt-2 list-disc space-y-1 pl-4 text-sm leading-5 text-body">
                {actions.map((action) => (
                  <li key={action}>{action}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div>
          <h3 className="label">Role-appropriate recommendations</h3>
          <ul className="mt-2 list-disc space-y-1 pl-4 leading-6 text-body">
            {insights.recommendations.map((recommendation) => (
              <li key={recommendation}>{recommendation}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="label">Evidence and limitations</h3>
          <ul className="mt-2 list-disc space-y-1 pl-4 leading-6 text-body">
            {analytics.analyzedReviewCount === 1 && (
              <li>Only one review is available, so no historical trend can be established.</li>
            )}
            {analytics.limitedHistory && <li>Only the six most recent reviews were analyzed.</li>}
            {insights.limitations.map((limitation) => (
              <li key={limitation}>{limitation}</li>
            ))}
          </ul>
        </div>
      </section>

      <div className="border-t border-border pt-4 text-xs leading-5 text-muted-foreground">
        <p>
          Strongest average:{' '}
          {analytics.strongestCriteria.map((key) => criterionLabels[key]).join(', ')}
          {' · '}Weakest average:{' '}
          {analytics.weakestCriteria.map((key) => criterionLabels[key]).join(', ')}
        </p>
        <p className="mt-1">
          Generated {generated} IST · AI-generated development support. Human review remains
          necessary.
        </p>
      </div>
    </div>
  );
}
