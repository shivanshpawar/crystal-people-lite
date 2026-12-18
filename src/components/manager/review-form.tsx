'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Icon } from '@/components/ui/artwork';
import { RequestError, submitReview, useData } from '@/lib/api/client';
import { categories, employeeLink, monthLabel, rating } from '@/lib/performance';
import { createReviewSchema } from '@/lib/validations/review';
import { MonthPicker } from './month-picker';
import { Badge, Empty, Identity, PageHeader, Retry, RowsLoading } from './shared';
import type { EmployeeDirectory, EmployeeHistory, Ratings } from '@/types/api.types';

type Props = {
  initial: EmployeeDirectory;
  current: string;
  initialEmployee: string;
  invalidEmployee: boolean;
  invalidMonth: boolean;
};

function PreviousReviews({ employeeId, month }: { employeeId: string; month: string }) {
  const { data, loading, error, retry } = useData<EmployeeHistory>(
    employeeId ? '/api/manager/employees/' + employeeId + '/reviews' : null,
  );
  return (
    <aside className="panel section-pad">
      <h2 className="subheading mb-4">Previous reviews</h2>
      {loading ? (
        <RowsLoading count={3} />
      ) : error ? (
        <Retry message={error} retry={retry} />
      ) : !employeeId ? (
        <p className="text-muted-foreground">Select an employee to see their review history.</p>
      ) : !data?.reviews.length ? (
        <Empty title="No previous reviews" />
      ) : (
        <>
          {data.reviews.slice(0, 3).map((review) => (
            <Link
              key={review.id}
              className="flex min-h-16 items-center justify-between gap-3 border-t border-border hover:underline"
              href={employeeLink(employeeId, review.reviewMonth)}
            >
              {monthLabel(review.reviewMonth)}{' '}
              <strong className="font-semibold">{rating(review.overallRating)}</strong>
            </Link>
          ))}
          <Link href={employeeLink(employeeId, month)} className="action">
            View history <Icon name="arrow" />
          </Link>
        </>
      )}
    </aside>
  );
}

function confirmDiscard() {
  return window.confirm('Discard your unsaved ratings and feedback?');
}

export function ReviewForm({
  initial,
  current,
  initialEmployee,
  invalidEmployee,
  invalidMonth,
}: Props) {
  const [employeeId, setEmployeeId] = useState(initialEmployee);
  const [month, setMonth] = useState(invalidMonth ? '' : initial.month);
  const [scores, setScores] = useState<Partial<Ratings>>({});
  const [comment, setComment] = useState('');
  const [attempted, setAttempted] = useState(false);
  const [failure, setFailure] = useState<RequestError | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const inFlight = useRef(false);
  const { data, loading, error, retry } = useData<EmployeeDirectory>(
    month && month !== initial.month ? '/api/manager/employees?month=' + month : null,
  );
  const directory = month === initial.month || !month ? initial : data;
  const selected = directory?.employees.find((entry) => entry.id === employeeId);
  const pending = directory?.employees.filter((entry) => entry.status === 'pending') ?? [];
  const completed = !!month && selected?.status === 'completed';
  const dirty = Object.keys(scores).length > 0 || !!comment;
  const { outputQuality, attendance, teamwork } = scores;
  const average =
    outputQuality && attendance && teamwork ? (outputQuality + attendance + teamwork) / 3 : null;
  const count = Array.from(comment.trim()).length;
  const unavailable = !!error || loading || completed || (!!month && !pending.length);

  useEffect(() => {
    if (!dirty || saved) return;
    function leaving(event: BeforeUnloadEvent) {
      if (!inFlight.current && !document.getElementById('workspace')?.hidden)
        event.preventDefault();
    }
    function navigate(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        !(event.target instanceof Element)
      )
        return;
      if (!event.target.closest('a:not([href^="#"]), [data-sign-out] button')) return;
      if (inFlight.current || !confirmDiscard()) {
        event.preventDefault();
        event.stopPropagation();
      }
    }
    window.addEventListener('beforeunload', leaving);
    document.addEventListener('click', navigate, true);
    return () => {
      window.removeEventListener('beforeunload', leaving);
      document.removeEventListener('click', navigate, true);
    };
  }, [dirty, saved]);

  function choose(id: string, period: string) {
    if (inFlight.current || (dirty && !confirmDiscard())) return;
    setScores({});
    setComment('');
    setFailure(null);
    setAttempted(false);
    setEmployeeId(id);
    setMonth(period);
    const query = new URLSearchParams();
    if (period) query.set('month', period);
    if (id) query.set('employeeId', id);
    window.history.replaceState(null, '', '?' + query);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current || unavailable) return;
    setAttempted(true);
    setFailure(null);
    const input = createReviewSchema.safeParse({
      employeeId,
      reviewMonth: month,
      outputQuality,
      attendance,
      teamwork,
      comment,
    });
    if (!input.success || !selected || selected.status !== 'pending') {
      const form = event.currentTarget;
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid] input')?.focus(),
      );
      return;
    }
    inFlight.current = true;
    setSubmitting(true);
    try {
      const review = await submitReview(input.data);
      setSaved(true);
      // A new document discards prior route snapshots, including the pending queue.
      window.location.replace(
        employeeLink(review.employeeId, review.reviewMonth) + '&submitted=' + review.id,
      );
    } catch (cause) {
      inFlight.current = false;
      setFailure(cause instanceof RequestError ? cause : new RequestError(0));
      setSubmitting(false);
    }
  }

  return (
    <div className="stack">
      <PageHeader
        title="Monthly review"
        description={
          [month && monthLabel(month), selected?.department].filter(Boolean).join(' / ') ||
          'Choose an employee and a review month.'
        }
      />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.97fr)_minmax(0,1fr)]">
        <form
          className="panel section-pad stack"
          onSubmit={submit}
          noValidate
          aria-busy={submitting}
        >
          <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_210px]">
            <div className="min-w-0">
              <label htmlFor="review-employee" className="label mb-2">
                Employee
              </label>
              <select
                id="review-employee"
                className="control truncate px-2"
                value={employeeId}
                disabled={submitting || loading || !directory}
                required
                aria-invalid={attempted && !employeeId}
                onChange={(e) => choose(e.target.value, month)}
              >
                <option value="">Select employee</option>
                {completed && (
                  <option value={selected.id} disabled>
                    {selected.fullName} · Completed
                  </option>
                )}
                {(month ? pending : initial.employees).map((entry) => (
                  <option key={entry.id} value={entry.id}>
                    {entry.fullName} · {entry.employeeCode}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <div className="label mb-2">Review month</div>
              <MonthPicker
                field
                value={month}
                current={current}
                disabled={submitting}
                onChange={(period) => choose(employeeId, period)}
              />
            </div>
          </div>
          {(!month || (invalidEmployee && !employeeId)) && (
            <p role="alert" className="feedback">
              {!month
                ? 'Choose a valid current or previous month.'
                : 'This employee is unavailable. Choose another employee.'}
            </p>
          )}
          {loading && <RowsLoading count={1} />}
          {error && <Retry message={error} retry={retry} />}
          {selected && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
              <Identity employee={selected} code />
              {month && <Badge status={selected.status} />}
            </div>
          )}
          {completed && (
            <div role="status" className="text-body">
              A review already exists for this month.{' '}
              <Link href={employeeLink(employeeId, month)} className="action">
                View review <Icon name="arrow" />
              </Link>
            </div>
          )}
          {!loading && !error && !completed && month && !pending.length && (
            <Empty
              title={initial.totalEmployees ? 'All employees reviewed' : 'No employees available'}
            >
              Choose another review month.
            </Empty>
          )}
          {!unavailable && (
            <>
              {categories.map(({ key, label }) => {
                const missing = attempted && !scores[key];
                return (
                  <fieldset
                    key={key}
                    className="min-w-0"
                    disabled={submitting}
                    data-invalid={missing || undefined}
                  >
                    <legend className="mb-2.5 w-full text-base font-semibold tracking-tight">
                      {label}
                    </legend>
                    <div className="grid grid-cols-5 gap-2 sm:gap-3">
                      {[1, 2, 3, 4, 5].map((score) => (
                        <label key={score} className="relative">
                          <input
                            className="peer absolute inset-0 size-full cursor-pointer opacity-0 disabled:cursor-wait"
                            type="radio"
                            name={key}
                            value={score}
                            required
                            checked={scores[key] === score}
                            onChange={() => setScores({ ...scores, [key]: score })}
                          />
                          <span className="flex h-12 items-center justify-center rounded-control border border-input-border text-base font-semibold transition-colors peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white peer-hover:border-brand peer-hover:bg-muted peer-checked:peer-hover:bg-primary-hover peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus">
                            {score}
                          </span>
                        </label>
                      ))}
                    </div>
                    {missing && (
                      <p className="mt-1 text-sm text-error">
                        Select a rating for {label.toLowerCase()}.
                      </p>
                    )}
                  </fieldset>
                );
              })}
              <div className="flex items-center justify-between rounded-control bg-background px-4 py-3">
                <span className="font-medium">Overall rating</span>
                <output className="font-semibold" aria-live="polite">
                  {average === null ? 'Rate all three areas' : rating(average)}
                </output>
              </div>
              <div>
                <label
                  htmlFor="feedback"
                  className="mb-2.5 block text-base font-semibold tracking-tight"
                >
                  Manager feedback
                </label>
                <textarea
                  id="feedback"
                  className="control block min-h-36 resize-y p-4 leading-6"
                  placeholder="Describe specific contributions and areas for growth."
                  required
                  disabled={submitting}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  aria-describedby="feedback-count"
                  aria-invalid={count > 2000 || (attempted && !count)}
                />
                <div id="feedback-count" className="caption mt-2 flex justify-between gap-2">
                  <span className="text-error">
                    {count > 2000
                      ? 'Keep feedback within 2,000 characters.'
                      : attempted && !count
                        ? 'Enter feedback.'
                        : ''}
                  </span>
                  <span>{count} / 2,000</span>
                </div>
              </div>
            </>
          )}
          {attempted && (!employeeId || !month || !average || !count || count > 2000) && (
            <p className="feedback" role="alert">
              Choose an employee and month, rate all three areas and enter valid feedback.
            </p>
          )}
          {failure && (
            <div className="feedback" role="alert">
              {failure.message}{' '}
              {failure.status === 409 && (
                <Link className="action" href={employeeLink(employeeId, month)}>
                  View review
                </Link>
              )}
            </div>
          )}
          <p className="caption">Submitted reviews cannot be edited or deleted.</p>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
            <Link
              href={'/manager/reviews?month=' + (month || current)}
              className="action text-muted-foreground"
            >
              Cancel
            </Link>
            <button
              className="button"
              type="submit"
              disabled={
                submitting || unavailable || !month || count > 2000 || failure?.status === 409
              }
            >
              {saved ? 'Submitted' : submitting ? 'Submitting…' : 'Submit review'}
              <Icon name="arrow-light" />
            </button>
          </div>
          <span role="status" className="sr-only">
            {saved ? 'Review submitted' : submitting ? 'Submitting review…' : ''}
          </span>
        </form>
        <PreviousReviews employeeId={employeeId} month={month || current} />
      </div>
    </div>
  );
}
