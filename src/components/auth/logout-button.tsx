'use client';

import { useActionState } from 'react';

import { logout, type LogoutState } from '@/lib/auth/actions';

const initialState: LogoutState = {};

export function LogoutButton() {
  const [state, formAction, pending] = useActionState(logout, initialState);

  return (
    <form action={formAction}>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
      >
        {pending ? 'Signing out...' : 'Sign out'}
      </button>

      {state.error && (
        <p role="alert" className="mt-2 text-xs text-red-600">
          {state.error}
        </p>
      )}
    </form>
  );
}
