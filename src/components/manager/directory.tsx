'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/ui/artwork';
import { useData } from '@/lib/api/client';
import { employeeLink, monthLabel, rating, reviewLink } from '@/lib/performance';
import { Badge, CreateLink, Empty, Identity, PageHeader, Retry, RowsLoading } from './shared';
import type { DirectoryEntry, EmployeeDirectory, ManagerOverview } from '@/types/api.types';

type Summary = Pick<
  ManagerOverview,
  'pendingReviews' | 'completedReviews' | 'completionPercentage'
>;

function RowAction({ entry, month }: { entry: DirectoryEntry; month: string }) {
  const completed = entry.status === 'completed';
  const label = completed ? 'View review' : 'Start review';
  return (
    <Link
      href={completed ? employeeLink(entry.id, month) : reviewLink(month, entry.id)}
      className="action whitespace-nowrap"
      aria-label={label + ' for ' + entry.fullName}
    >
      {label}
      <Icon name="arrow" />
    </Link>
  );
}

function EmployeeRows({ entries, month }: { entries: DirectoryEntry[]; month: string }) {
  return (
    <>
      <table className="hidden w-full table-fixed text-left md:table">
        <caption className="sr-only">Employee performance for {monthLabel(month)}</caption>
        <thead className="text-[13px] text-muted-foreground">
          <tr className="h-14 [&_th]:font-medium">
            <th scope="col" className="w-[31%]">
              Employee
            </th>
            <th scope="col" className="w-[21%]">
              Department
            </th>
            <th scope="col" className="w-[18%]">
              <span className="hidden xl:inline">{monthLabel(month).split(' ')[0]} review</span>
              <span className="xl:hidden">Status</span>
            </th>
            <th scope="col" className="w-[13%]">
              Rating
            </th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry) => (
            <tr key={entry.id} className="border-t border-border hover:bg-background">
              <th scope="row" className="py-3 pr-2 font-normal">
                <Link
                  href={employeeLink(entry.id, month)}
                  className="group flex min-h-11"
                  aria-label={'Performance history for ' + entry.fullName}
                >
                  <Identity employee={entry} code />
                </Link>
              </th>
              <td className="wrap-anywhere pr-2">{entry.department}</td>
              <td>
                <Badge status={entry.status} />
              </td>
              <td className="whitespace-nowrap font-medium">
                {rating(entry.review?.overallRating ?? null)}
              </td>
              <td>
                <RowAction entry={entry} month={month} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <ul className="divide-y divide-border md:hidden">
        {entries.map((entry) => (
          <li key={entry.id} className="py-4">
            <Link
              href={employeeLink(entry.id, month)}
              className="group flex min-h-11 items-center justify-between gap-2"
              aria-label={'Performance history for ' + entry.fullName}
            >
              <Identity employee={entry} code />
              <Icon name="right" />
            </Link>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] text-muted-foreground">{entry.department}</span>
              <Badge status={entry.status} />
            </div>
            <div className="mt-1 flex items-center justify-between gap-3 text-[13px]">
              <span>
                {entry.review ? 'Rating ' + rating(entry.review.overallRating) : 'No rating'}
              </span>
              <RowAction entry={entry} month={month} />
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export function Directory({ initial, summary }: { initial: EmployeeDirectory; summary?: Summary }) {
  const { month, totalEmployees } = initial;
  const departments = [...new Set(initial.employees.map((entry) => entry.department))].sort();
  const params = useSearchParams();
  const search = params.get('search')?.slice(0, 100) ?? '';
  const department =
    departments.find((d) => d.toLowerCase() === params.get('department')?.toLowerCase()) ?? '';
  const status = ['pending', 'completed'].find((value) => value === params.get('status')) ?? '';
  const [draft, setDraft] = useState(search);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const filters = new URLSearchParams({ month });
  if (search.trim()) filters.set('search', search.trim());
  if (department) filters.set('department', department);
  if (status) filters.set('status', status);
  const filtered = filters.size > 1;
  const { data, loading, error, retry } = useData<EmployeeDirectory>(
    filtered ? '/api/manager/employees?' + filters : null,
  );
  const result = filtered ? data : initial;

  useEffect(() => {
    function restore() {
      clearTimeout(timer.current);
      setDraft(new URLSearchParams(window.location.search).get('search') ?? '');
    }
    window.addEventListener('popstate', restore);
    return () => {
      clearTimeout(timer.current);
      window.removeEventListener('popstate', restore);
    };
  }, []);

  function update(field: string, value: string) {
    const query = new URLSearchParams(window.location.search);
    query.set('month', month);
    if (value) query.set(field, value);
    else query.delete(field);
    if (field === 'search') window.history.replaceState(null, '', '?' + query);
    else window.history.pushState(null, '', '?' + query);
  }

  function reset() {
    clearTimeout(timer.current);
    setDraft('');
    window.history.pushState(null, '', '?month=' + month);
  }

  const statuses = [
    { key: '', label: 'All reviews', count: totalEmployees },
    { key: 'pending', label: 'Pending', count: summary?.pendingReviews },
    { key: 'completed', label: 'Completed', count: summary?.completedReviews },
  ];
  const entries = result?.employees ?? [];
  const ordered = summary
    ? entries.toSorted((a, b) => Number(!!a.review) - Number(!!b.review))
    : entries;
  return (
    <div className="stack">
      <PageHeader
        title={summary ? 'Monthly reviews' : 'Employees'}
        description={
          summary
            ? `${monthLabel(month)} · ${summary.completedReviews} of ${totalEmployees} complete (${summary.completionPercentage}%)`
            : `${totalEmployees} employees across ${departments.length} departments`
        }
      >
        {summary && summary.pendingReviews > 0 && <CreateLink month={month} />}
      </PageHeader>
      <section
        className="panel section-pad"
        aria-label={summary ? 'Review queue' : 'Employee directory'}
      >
        {summary && (
          <div className="mb-5 grid grid-cols-3 gap-1 border-b border-border pb-3 sm:flex sm:flex-wrap">
            {statuses.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={status === item.key}
                onClick={() => update('status', item.key)}
                className="min-h-11 rounded-control px-1 py-2 text-[13px] font-medium text-muted-foreground hover:bg-background aria-pressed:bg-muted aria-pressed:text-foreground sm:px-4 sm:text-sm"
              >
                {item.label}{' '}
                <span className="block font-semibold sm:ml-1 sm:inline sm:font-medium">
                  {item.count}
                </span>
              </button>
            ))}
          </div>
        )}
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <label className="relative flex w-full min-w-0 items-center md:mr-auto md:max-w-87 md:flex-1">
            <span className="sr-only">Search employees</span>
            <Icon name="search" className="pointer-events-none absolute left-3.5" />
            <input
              className="control border-border pl-11 placeholder:text-body"
              type="search"
              placeholder="Search employees"
              maxLength={100}
              value={draft}
              onChange={(e) => {
                const value = e.target.value;
                setDraft(value);
                clearTimeout(timer.current);
                timer.current = setTimeout(() => update('search', value.trim()), 300);
              }}
            />
          </label>
          {(filtered || draft) && (
            <button
              type="button"
              className="action order-last text-[13px] text-muted-foreground sm:order-0"
              onClick={reset}
            >
              Clear filters
            </button>
          )}
          <label className="relative flex w-full min-w-0 items-center min-[360px]:flex-1 sm:w-auto sm:flex-none">
            <span className="sr-only">Department</span>
            <Icon
              name="sliders"
              className="pointer-events-none absolute left-3.5 hidden sm:block"
            />
            <select
              className="control truncate border-border px-2 text-[13px] sm:w-auto sm:pl-10"
              value={department}
              onChange={(e) => update('department', e.target.value)}
            >
              <option value="">All departments</option>
              {departments.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          {!summary && (
            <select
              aria-label="Review status"
              className="control border-border px-2 text-[13px] min-[360px]:w-auto min-[360px]:max-w-[45%]"
              value={status}
              onChange={(e) => update('status', e.target.value)}
            >
              <option value="">All statuses</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
            </select>
          )}
        </div>
        <div aria-live="polite" className="sr-only">
          {loading ? 'Loading results' : result && result.count + ' employees found'}
        </div>
        {loading ? (
          <RowsLoading count={6} />
        ) : error ? (
          <Retry message={error} retry={retry} />
        ) : entries.length ? (
          <EmployeeRows entries={ordered} month={month} />
        ) : (
          <Empty
            title={
              !totalEmployees
                ? 'No employees yet'
                : summary && !search && !department && status
                  ? status === 'pending'
                    ? 'No pending reviews'
                    : 'No submitted reviews'
                  : 'No matching employees'
            }
          >
            {filtered
              ? 'Adjust your filters or try another review month.'
              : 'Employees will appear here once added.'}
          </Empty>
        )}
        {result && (
          <p className="caption border-t border-border pt-4">
            Showing {result.count} of {totalEmployees} employees
          </p>
        )}
      </section>
    </div>
  );
}
