'use client';

import { useActionState, useState } from 'react';
import { login, type LoginState } from '@/app/(auth)/login/actions';
import { Icon } from '@/components/ui/artwork';

export function LoginForm() {
  const [state, formAction, pending] = useActionState<LoginState, FormData>(login, {});
  const [email, setEmail] = useState('');
  const [visible, setVisible] = useState(false);

  return (
    <form action={formAction} noValidate className="flex flex-col gap-6" aria-busy={pending}>
      {state.error && (
        <p role="alert" className="feedback">
          {state.error}
        </p>
      )}
      {(['email', 'password'] as const).map((field) => {
        const password = field === 'password';
        const message = state.fieldErrors?.[field]?.[0];
        return (
          <div key={field} className="space-y-2">
            <label htmlFor={field} className="label">
              {password ? 'Password' : 'Work email'}
            </label>
            <div className="relative flex items-center">
              <Icon
                name={password ? 'lock' : 'mail'}
                className="pointer-events-none absolute left-3.5"
              />
              <input
                id={field}
                name={field}
                type={password ? (visible ? 'text' : 'password') : 'email'}
                autoComplete={password ? 'current-password' : 'username'}
                placeholder={password ? 'Enter password' : 'name@company.com'}
                required
                maxLength={password ? 256 : 254}
                disabled={pending}
                {...(!password && {
                  value: email,
                  onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
                    setEmail(event.target.value),
                })}
                aria-invalid={!!message}
                aria-describedby={message ? field + '-error' : undefined}
                className={`control h-12 pl-11 ${password ? 'pr-14' : ''}`}
              />
              {password && (
                <button
                  type="button"
                  className="icon-button absolute right-1.5"
                  aria-label={visible ? 'Hide password' : 'Show password'}
                  aria-controls="password"
                  disabled={pending}
                  onClick={() => setVisible(!visible)}
                >
                  <Icon name="eye" />
                  {visible && <span className="absolute h-px w-5 rotate-45 bg-muted-foreground" />}
                </button>
              )}
            </div>
            {message && (
              <p role="alert" className="text-error" id={field + '-error'}>
                {message}
              </p>
            )}
          </div>
        );
      })}
      <button type="submit" disabled={pending} className="button" aria-live="polite">
        {pending ? 'Signing in…' : 'Sign in'}
        <Icon name="arrow-light" />
      </button>
    </form>
  );
}
