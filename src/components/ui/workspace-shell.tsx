'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { getData, hideWorkspace, leaveWorkspace, RequestError } from '@/lib/api/client';
import type { Profile } from '@/types/api.types';
import { Brand, Icon } from './artwork';
import { ProfileDisclosure } from './profile-disclosure';

export type ShellProps = {
  id: string;
  name: string;
  email: string | null;
  current: string;
  children: ReactNode;
};

type Destination = {
  href: string;
  label: string;
  active: boolean;
  icon: 'overview' | 'employees' | 'reviews';
};

type Props = Omit<ShellProps, 'current'> & {
  role: Profile['role'];
  home: string;
  links: Destination[];
  breadcrumb: ReactNode;
  tools: ReactNode;
};

function useWorkspaceSession(id: string, role: Profile['role']) {
  const [state, setState] = useState<'ready' | 'checking' | 'offline'>('ready');
  const pending = useRef<AbortController | null>(null);

  const lock = useCallback(() => {
    pending.current?.abort();
    hideWorkspace();
    setState('checking');
  }, []);

  const check = useCallback(async () => {
    lock();
    if (document.hidden) return;
    const controller = new AbortController();
    pending.current = controller;
    const { signal } = controller;
    try {
      const profile = await getData<Profile>('/api/me', signal);
      if (signal.aborted) return;
      if (profile.id !== id || profile.role !== role) return leaveWorkspace();
      document.getElementById('workspace')?.removeAttribute('hidden');
      setState('ready');
    } catch (error) {
      if (signal.aborted) return;
      if (error instanceof RequestError && [401, 403].includes(error.status))
        return leaveWorkspace();
      setState('offline');
    }
  }, [id, role, lock]);

  useEffect(() => {
    function restored(event: PageTransitionEvent) {
      if (event.persisted) void check();
    }
    function freeze(event: PageTransitionEvent) {
      if (event.persisted) lock();
    }
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pagehide', freeze);
    window.addEventListener('pageshow', restored);
    return () => {
      pending.current?.abort();
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pagehide', freeze);
      window.removeEventListener('pageshow', restored);
    };
  }, [check, lock]);
  return { state, check };
}

export function WorkspaceShell({
  id,
  name,
  email,
  role,
  home,
  links,
  breadcrumb,
  tools,
  children,
}: Props) {
  const pathname = usePathname();
  const { state, check } = useWorkspaceSession(id, role);
  const [compact, setCompact] = useState(false);
  const title = role === 'manager' ? 'Manager' : 'Employee';
  const toggleLabel = compact ? 'Expand sidebar' : 'Collapse sidebar';
  const homeLabel =
    role === 'manager' ? 'Crystal People overview' : 'Crystal People employee workspace';
  const account = { name, email, role: title };

  function navigationLinks(mobile: boolean) {
    return links.map(({ href, label, icon, active }) => {
      const props = {
        href,
        title: label,
        'aria-current': active ? ('page' as const) : undefined,
        className: mobile
          ? 'flex min-h-11 min-w-11 flex-1 items-center justify-center gap-2 rounded-full text-[13px] font-semibold transition-colors hover:bg-muted aria-[current]:flex-none aria-[current]:bg-brand aria-[current]:px-4 aria-[current]:text-white'
          : 'flex min-h-11 items-center gap-3 rounded-control px-3 text-muted-foreground transition-colors hover:bg-muted aria-[current]:bg-brand aria-[current]:font-medium aria-[current]:text-white',
        children: (
          <>
            <Icon
              name={active ? `${icon}-active` : icon}
              className={mobile ? 'size-5' : undefined}
            />
            <span className={(mobile ? !active : compact) ? 'sr-only' : ''}>{label}</span>
          </>
        ),
      };
      return href.startsWith('#') ? <a key={label} {...props} /> : <Link key={label} {...props} />;
    });
  }

  return (
    <>
      {state !== 'ready' && (
        <div className="grid min-h-dvh place-content-center gap-4 p-4 text-center" role="status">
          {state === 'offline' ? (
            <>
              <p>Unable to verify this session.</p>
              <button className="secondary" type="button" onClick={check}>
                Try again
              </button>
            </>
          ) : (
            'Checking session…'
          )}
        </div>
      )}
      <div id="workspace" hidden={state !== 'ready'}>
        <a href="#main" className="sr-only z-50 bg-surface p-3 focus:not-sr-only focus:fixed">
          Skip to content
        </a>
        <aside
          aria-label="Sidebar"
          className={`fixed inset-y-0 left-0 z-20 hidden border-r border-border bg-surface lg:block ${compact ? 'w-19' : 'w-60'}`}
        >
          <div className="flex h-full flex-col">
            <div className="workspace-bar relative shrink-0 justify-center">
              <Link
                href={home}
                aria-label={homeLabel}
                className="flex min-h-11 items-center rounded-control"
              >
                <Brand variant={compact ? 'symbol' : 'horizontal'} />
              </Link>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-3">
              <div
                className={`flex h-16 items-center ${compact ? 'justify-center' : 'justify-between pl-3'}`}
              >
                {!compact && (
                  <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    Workspace
                  </span>
                )}
                <button
                  type="button"
                  className="icon-button"
                  title={toggleLabel}
                  aria-label={toggleLabel}
                  aria-expanded={!compact}
                  onClick={() => setCompact(!compact)}
                >
                  <Icon name="panel" />
                </button>
              </div>
              <nav className="grid gap-2" aria-label={title}>
                {navigationLinks(false)}
              </nav>
            </div>
            {state === 'ready' && (
              <ProfileDisclosure
                key={pathname + compact}
                {...account}
                variant={compact ? 'compact' : 'expanded'}
              />
            )}
          </div>
        </aside>
        <nav
          aria-label={title}
          className="fixed inset-x-0 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 mx-auto flex w-[calc(100%-2rem)] max-w-96 items-center rounded-full border border-border bg-surface p-1.5 shadow-[0_4px_20px_rgb(10_10_10/12%)] lg:hidden"
        >
          {navigationLinks(true)}
          {state === 'ready' && <ProfileDisclosure key={pathname} {...account} variant="mobile" />}
        </nav>
        <div className={compact ? 'lg:pl-19' : 'lg:pl-60'}>
          <header className="workspace-bar sticky top-0 z-10">
            <div className="mx-auto flex w-full max-w-360 items-center justify-between gap-2 px-2 sm:px-5 lg:px-8">
              <div className="flex min-w-0 items-center gap-1 sm:gap-3">
                {role === 'employee' ? (
                  <a href="#main" aria-label={homeLabel} className="icon-button lg:hidden">
                    <Brand variant="symbol" />
                  </a>
                ) : (
                  <Link href={home} aria-label={homeLabel} className="icon-button lg:hidden">
                    <Brand variant="symbol" />
                  </Link>
                )}
                <nav
                  aria-label="Breadcrumb"
                  className="flex min-w-0 items-center gap-3 text-[13px] sm:text-sm"
                >
                  <span className="hidden text-muted-foreground sm:inline">Workspace</span>
                  <Icon name="right" className="hidden sm:block" />
                  {breadcrumb}
                </nav>
              </div>
              {tools}
            </div>
          </header>
          <main
            id="main"
            tabIndex={-1}
            className="mx-auto max-w-360 p-4 focus:outline-none sm:p-6 max-lg:pb-[calc(6rem+env(safe-area-inset-bottom))] max-lg:**:focus:scroll-mb-24 lg:p-8"
          >
            {children}
          </main>
        </div>
      </div>
    </>
  );
}
