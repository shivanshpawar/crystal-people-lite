import { Empty } from '@/components/manager/shared';
import { Icon } from '@/components/ui/artwork';
import { categories, monthLabel, rating, submittedAt } from '@/lib/performance';

import type { Review } from '@/types/api.types';

export function ReviewFeedback({ review }: { review: Review }) {
  return (
    <div>
      <h3 className="label">Manager feedback</h3>

      <p className="mt-2 leading-6 whitespace-pre-wrap text-body wrap-anywhere">{review.comment}</p>

      <p className="caption mt-3">
        Submitted <time dateTime={review.createdAt}>{submittedAt(review.createdAt)}</time>
      </p>
    </div>
  );
}

export function ReviewHistory({ reviews }: { reviews: Review[] }) {
  return (
    <section
      id="review-history"
      tabIndex={-1}
      aria-labelledby="review-history-heading"
      className="panel section-pad"
    >
      <h2 id="review-history-heading" className="subheading mb-4">
        Review history
      </h2>

      {reviews.length === 0 ? (
        <Empty title="No review history">
          Your monthly reviews will appear here after your manager submits them.
        </Empty>
      ) : (
        <div>
          {reviews.map((review) => (
            <details key={review.id} className="group border-t border-border open:pb-5">
              <summary className="flex min-h-16 list-none items-center justify-between gap-3 py-4 [&::-webkit-details-marker]:hidden">
                <span className="flex min-w-0 items-center gap-2 font-semibold">
                  <span className="hidden size-10 shrink-0 place-items-center rounded-control bg-muted min-[380px]:grid">
                    <Icon name="calendar" />
                  </span>
                  {monthLabel(review.reviewMonth)}
                </span>

                <span className="flex shrink-0 items-center gap-2">
                  <span className="font-semibold">{rating(review.overallRating)}</span>

                  <Icon name="down" className="transition-transform group-open:rotate-180" />
                </span>
              </summary>

              <div className="space-y-5 rounded-control bg-background p-4">
                <dl className="grid gap-4 border-b border-border pb-4 sm:grid-cols-3">
                  {categories.map(({ key, label }) => (
                    <div key={key} className="flex items-center justify-between gap-3 sm:block">
                      <dt className="text-muted-foreground">{label}</dt>

                      <dd className="font-semibold sm:mt-1">{rating(review[key])}</dd>
                    </div>
                  ))}
                </dl>

                <ReviewFeedback review={review} />
              </div>
            </details>
          ))}
        </div>
      )}
    </section>
  );
}
