import Link from 'next/link';
import { Icon } from '@/components/ui/artwork';
import { reviewLink } from '@/lib/performance';
import type { ReactNode } from 'react';
import type { Employee } from '@/types/api.types';

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h1 className="title wrap-anywhere">{title}</h1>
        <p className="mt-1 text-muted-foreground">{description}</p>
      </div>
      {children}
    </header>
  );
}

export function CreateLink({ month, id }: { month: string; id?: string }) {
  return (
    <Link className="button" href={reviewLink(month, id)}>
      Create review <Icon name="arrow-light" />
    </Link>
  );
}

export function Initials({ name }: { name: string }) {
  const words = name.trim().split(/\s+/);
  return (
    <span
      aria-hidden="true"
      className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-xs font-semibold uppercase"
    >
      {words[0][0]}
      {words.length > 1 && words.at(-1)?.[0]}
    </span>
  );
}

export function Identity({ employee, code = false }: { employee: Employee; code?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <Initials name={employee.fullName} />
      <span className="min-w-0 wrap-anywhere">
        <span className="block font-semibold group-hover:underline">{employee.fullName}</span>
        <span className="caption block">
          {code && employee.employeeCode + ' · '}
          {employee.jobTitle}
        </span>
      </span>
    </span>
  );
}

export function Badge({ status }: { status: 'completed' | 'pending' }) {
  return status === 'completed' ? (
    <span className="badge min-w-24 bg-success-bg text-success">Completed</span>
  ) : (
    <span className="badge min-w-24 bg-warning-bg text-warning">Pending</span>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-3 py-10 text-center">
      <p className="font-semibold">{title}</p>
      {children && <div className="text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}

export function Retry({ message, retry }: { message: string; retry: () => void }) {
  return (
    <div className="feedback flex flex-wrap items-center justify-between gap-2" role="alert">
      {message}
      <button type="button" className="action" onClick={retry}>
        Try again
      </button>
    </div>
  );
}

export function RowsLoading({ count = 4 }: { count?: number }) {
  return (
    <div role="status" className="space-y-4 py-4">
      <span className="sr-only">Loading reviews…</span>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex items-center gap-3">
          <span className="skeleton size-9 rounded-full" />
          <span className="skeleton h-10 w-2/5" />
          <span className="skeleton ml-auto h-6 w-1/4" />
        </div>
      ))}
    </div>
  );
}
