'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useTransition } from 'react';
import { Icon } from '@/components/ui/artwork';
import { WorkspaceShell, type ShellProps } from '@/components/ui/workspace-shell';
import { monthFor } from '@/lib/performance';
import { MonthPicker } from './month-picker';
import { RowsLoading } from './shared';

const destinations = [
  { label: 'Overview', icon: 'overview', href: '/manager' },
  { label: 'Employees', icon: 'employees', href: '/manager/employees' },
  { label: 'Reviews', icon: 'reviews', href: '/manager/reviews' },
] as const;

export function ManagerShell({ current, children, ...account }: ShellProps) {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const active =
    destinations.find(
      (item) =>
        item.href === pathname ||
        (item.href !== '/manager' && pathname.startsWith(item.href + '/')),
    ) ?? destinations[0];
  const creating = pathname === '/manager/reviews/new';
  const month = monthFor(params.get('month') ?? undefined, current);
  const links = destinations.map((item) => ({
    ...item,
    href: item.href + '?month=' + month,
    active: active === item,
  }));

  function changeMonth(next: string) {
    const query = new URLSearchParams(params);
    query.set('month', next);
    query.delete('submitted');
    startTransition(() => router.push(pathname + '?' + query.toString(), { scroll: false }));
  }

  return (
    <WorkspaceShell
      {...account}
      role="manager"
      home={links[0].href}
      links={links}
      breadcrumb={
        pathname === active.href ? (
          <strong className="font-semibold">{active.label}</strong>
        ) : (
          <>
            <Link
              href={active.href + '?month=' + month}
              className="text-muted-foreground hover:underline"
            >
              {active.label}
            </Link>
            <Icon name="right" className="hidden sm:block" />
            <strong className="hidden font-semibold sm:inline">
              {creating ? 'New review' : 'Performance'}
            </strong>
          </>
        )
      }
      tools={
        creating ? (
          <Link href={'/manager/reviews?month=' + month} className="action text-muted-foreground">
            All reviews
          </Link>
        ) : (
          <MonthPicker current={current} value={month} disabled={pending} onChange={changeMonth} />
        )
      }
    >
      {pending ? (
        <div className="panel section-pad">
          <RowsLoading count={7} />
        </div>
      ) : (
        children
      )}
    </WorkspaceShell>
  );
}
