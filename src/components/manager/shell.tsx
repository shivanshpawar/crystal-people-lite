'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import { Brand, Icon } from '@/components/ui/artwork';
import { LogoutButton } from '@/components/auth/logout-button';
import { getData, leaveWorkspace, RequestError } from '@/lib/api/client';
import { monthFor } from '@/lib/performance';
import { MonthPicker } from './month-picker';
import { Initials, RowsLoading } from './shared';
import type { Profile } from '@/types/api.types';

const destinations = [
  { label: 'Overview', icon: 'overview', href: '/manager' },
  { label: 'Employees', icon: 'employees', href: '/manager/employees' },
  { label: 'Reviews', icon: 'reviews', href: '/manager/reviews' },
] as const;

type Props = { name: string; id: string; current: string; children: ReactNode };

export function ManagerShell({ name, id, current, children }: Props) {
  const pathname = usePathname();
  const params = useSearchParams();
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [compact, setCompact] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const active =
    destinations.find(
      (item) =>
        item.href === pathname ||
        (item.href !== '/manager' && pathname.startsWith(item.href + '/')),
    ) ?? destinations[0];
  const creating = pathname === '/manager/reviews/new';
  const month = monthFor(params.get('month') ?? undefined, current);
  const [locked, setLocked] = useState(false);
  const [offline, setOffline] = useState(false);

  // Hide personal data when a background tab or a restored page might hold an old session.
  useEffect(() => {
    let controller: AbortController | undefined;
    function check() {
      controller?.abort();
      setLocked(true);
      if (document.hidden) return;
      controller = new AbortController();
      const signal = controller.signal;
      getData<Profile>('/api/me', signal)
        .then((profile) => {
          if (signal.aborted) return;
          if (profile.role !== 'manager' || profile.id !== id) return leaveWorkspace();
          setLocked(false);
          setOffline(false);
        })
        .catch((error) => {
          if (signal.aborted) return;
          if (error instanceof RequestError) {
            // The API client already started the redirect for an expired session.
            if (error.status === 401) return;
            if (error.status === 403) return leaveWorkspace();
          }
          setOffline(true);
        });
    }
    function restored(event: PageTransitionEvent) {
      if (event.persisted) check();
    }
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pageshow', restored);
    return () => {
      controller?.abort();
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pageshow', restored);
    };
  }, [id]);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    const close = () => drawer.current?.close();
    desktop.addEventListener('change', close);
    return () => desktop.removeEventListener('change', close);
  }, []);

  function changeMonth(next: string) {
    const query = new URLSearchParams(params);
    query.set('month', next);
    query.delete('submitted');
    startTransition(() => router.push(pathname + '?' + query.toString(), { scroll: false }));
  }
  function navigation(small: boolean) {
    const close = () => drawer.current?.close();
    return (
      <div className="flex h-full flex-col gap-2 overflow-y-auto px-4 py-4">
        <Link
          aria-label="Crystal People overview"
          href={'/manager?month=' + month}
          className="flex h-[72px] shrink-0 items-center justify-center"
          onClick={close}
        >
          <Brand variant={small ? 'symbol' : 'horizontal'} />
        </Link>
        <div className="border-t border-border" />
        <div className="flex h-12 shrink-0 items-center pl-3 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
          {!small && 'Workspace'}
        </div>
        <nav className="grid gap-2" aria-label="Manager">
          {destinations.map((item) => (
            <Link
              key={item.href}
              href={item.href + '?month=' + month}
              className="flex min-h-11 items-center gap-3 rounded-control px-3 text-muted-foreground transition-colors hover:bg-muted aria-[current]:bg-brand aria-[current]:font-medium aria-[current]:text-white"
              title={item.label}
              onClick={close}
              aria-current={active === item ? 'page' : undefined}
            >
              <Icon name={active === item ? `${item.icon}-active` : item.icon} />
              <span className={small ? 'sr-only' : ''}>{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="mt-auto border-t border-border pt-3">
          <div className="mb-2 flex items-center gap-3" title={name + ' · Manager'}>
            <Initials name={name} />
            <div className={small ? 'sr-only' : 'min-w-0 wrap-anywhere'}>
              <p className="font-semibold">{name}</p>
              <p className="caption">Manager</p>
            </div>
          </div>
          <LogoutButton sidebar compact={small} />
        </div>
      </div>
    );
  }

  return (
    <>
      {locked && (
        <div role="status" className="grid min-h-dvh place-content-center gap-4 text-center">
          {offline ? (
            <>
              <p>Unable to verify this session.</p>
              <button className="secondary" onClick={() => window.location.reload()}>
                Try again
              </button>
            </>
          ) : (
            'Checking session…'
          )}
        </div>
      )}
      <div id="workspace" hidden={locked}>
        <a className="sr-only z-50 bg-surface p-3 focus:not-sr-only focus:fixed" href="#main">
          Skip to content
        </a>
        <aside
          className={`fixed inset-y-0 left-0 z-20 hidden border-r border-border bg-surface lg:block ${compact ? 'w-[76px]' : 'w-[240px]'}`}
        >
          {navigation(compact)}
        </aside>
        <dialog
          ref={drawer}
          aria-label="Manager navigation"
          className="m-0 h-dvh max-h-dvh w-[290px] max-w-[90vw] bg-surface"
          onClick={(event) => {
            if (event.target === event.currentTarget) drawer.current?.close();
          }}
        >
          <button
            type="button"
            className="icon-button absolute top-2 right-1 text-2xl"
            aria-label="Close navigation"
            onClick={() => drawer.current?.close()}
          >
            ×
          </button>
          {navigation(false)}
        </dialog>
        <div className={compact ? 'lg:pl-[76px]' : 'lg:pl-[240px]'}>
          <header className="sticky top-0 z-10 border-b border-border bg-surface">
            <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-5 lg:px-8">
              <div className="flex min-w-0 items-center gap-1 sm:gap-3">
                <button
                  type="button"
                  className="icon-button -ml-2 lg:hidden"
                  aria-label="Open navigation"
                  aria-haspopup="dialog"
                  onClick={() => drawer.current?.showModal()}
                >
                  <Icon name="panel" />
                </button>
                <button
                  type="button"
                  className="icon-button -ml-3 hidden lg:inline-flex"
                  aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'}
                  aria-expanded={!compact}
                  onClick={() => setCompact(!compact)}
                >
                  <Icon name="panel" />
                </button>
                <nav
                  aria-label="Breadcrumb"
                  className="flex min-w-0 items-center gap-3 text-[13px] sm:text-sm"
                >
                  <span className="hidden text-muted-foreground sm:inline">Workspace</span>
                  <Icon name="right" className="hidden sm:block" />
                  {pathname === active.href ? (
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
                  )}
                </nav>
              </div>
              {creating ? (
                <Link
                  href={'/manager/reviews?month=' + month}
                  className="action text-muted-foreground"
                >
                  All reviews
                </Link>
              ) : (
                <MonthPicker
                  current={current}
                  value={month}
                  disabled={pending}
                  onChange={changeMonth}
                />
              )}
            </div>
          </header>
          <main
            id="main"
            tabIndex={-1}
            className="mx-auto max-w-[1440px] p-4 focus:outline-none sm:p-6 lg:p-8"
          >
            {pending ? (
              <div className="panel section-pad">
                <RowsLoading count={7} />
              </div>
            ) : (
              children
            )}
          </main>
        </div>
      </div>
    </>
  );
}
