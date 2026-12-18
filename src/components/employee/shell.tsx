'use client';

import { useSyncExternalStore } from 'react';
import { Icon } from '@/components/ui/artwork';
import { WorkspaceShell, type ShellProps } from '@/components/ui/workspace-shell';
import { monthLabel } from '@/lib/performance';

function subscribe(notify: () => void) {
  window.addEventListener('hashchange', notify);
  return () => window.removeEventListener('hashchange', notify);
}

export function EmployeeShell({ current, children, ...account }: ShellProps) {
  const history = useSyncExternalStore(
    subscribe,
    () => location.hash === '#review-history',
    () => false,
  );
  return (
    <WorkspaceShell
      {...account}
      role="employee"
      home="/employee"
      links={[
        { label: 'My performance', icon: 'overview', href: '#main', active: !history },
        { label: 'Review history', icon: 'reviews', href: '#review-history', active: history },
      ]}
      breadcrumb={
        <strong className="font-semibold">{history ? 'Review history' : 'My performance'}</strong>
      }
      tools={
        <div className="flex shrink-0 items-center gap-2 pr-2 text-xs font-medium sm:text-sm">
          <Icon name="calendar" className="hidden min-[360px]:block" />
          <span>{monthLabel(current)}</span>
        </div>
      }
    >
      {children}
    </WorkspaceShell>
  );
}
