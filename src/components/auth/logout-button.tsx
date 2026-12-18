'use client';

import { useActionState } from 'react';
import { logout, type LogoutState } from '@/lib/auth/actions';
import { Icon } from '@/components/ui/artwork';

export function LogoutButton() {
  const [state, formAction, pending] = useActionState<LogoutState, FormData>(logout, {});
  return (
    <form action={formAction} data-sign-out>
      <button
        type="submit"
        disabled={pending}
        aria-live="polite"
        className="flex min-h-11 w-full items-center gap-3 rounded-control px-3 font-medium text-body hover:bg-error-bg hover:text-error focus-visible:bg-error-bg focus-visible:text-error"
      >
        <Icon name="sign-out" />
        {pending ? 'Signing out…' : 'Sign out'}
      </button>
      {state.error && (
        <p role="alert" className="mt-2 px-2 text-sm text-error">
          {state.error}
        </p>
      )}
    </form>
  );
}
