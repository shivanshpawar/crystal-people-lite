'use client';

import { useActionState } from 'react';
import { logout, type LogoutState } from '@/lib/auth/actions';
import { Icon } from '@/components/ui/artwork';

export function LogoutButton({
  compact = false,
  sidebar = false,
}: {
  compact?: boolean;
  sidebar?: boolean;
}) {
  const [state, formAction, pending] = useActionState<LogoutState, FormData>(logout, {});
  return (
    <form action={formAction} data-sign-out>
      <button
        type="submit"
        disabled={pending}
        title="Sign out"
        className={
          sidebar
            ? 'flex min-h-11 w-full items-center gap-3 rounded-control px-3 text-muted-foreground hover:bg-muted hover:text-foreground'
            : 'secondary'
        }
      >
        <Icon name="sign-out" />
        <span className={compact ? 'lg:sr-only' : ''}>{pending ? 'Signing out…' : 'Sign out'}</span>
      </button>
      {state.error && (
        <p role="alert" className="mt-2 text-xs text-error">
          {state.error}
        </p>
      )}
    </form>
  );
}
