'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { LogoutButton } from '@/components/auth/logout-button';
import { Initials } from '@/components/manager/shared';
import { Icon } from './artwork';

type Props = {
  name: string;
  role: string;
  email: string | null;
  variant: 'expanded' | 'compact' | 'mobile';
};

export function ProfileDisclosure({ name, role, email, variant }: Props) {
  const mobile = variant === 'mobile';
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function close() {
      setOpen(false);
    }
    function outside(event: Event) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) close();
    }
    function escape(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      close();
      trigger.current?.focus();
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', escape);
    const desktop = window.matchMedia('(min-width: 1024px)');
    desktop.addEventListener('change', close);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', escape);
      desktop.removeEventListener('change', close);
    };
  }, [open]);

  const label = name + ' · ' + role;
  return (
    <div
      ref={root}
      className={
        mobile ? 'min-w-11 flex-1' : 'relative mx-3 mb-3 shrink-0 border-t border-border pt-3'
      }
    >
      <button
        ref={trigger}
        type="button"
        aria-label={'Profile, ' + label}
        title={label}
        aria-controls={panelId}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={
          mobile
            ? 'flex min-h-11 w-full items-center justify-center rounded-full text-muted-foreground hover:bg-muted'
            : `flex min-h-12 w-full items-center gap-2.5 rounded-control py-2 text-left hover:bg-muted aria-expanded:bg-muted ${variant === 'compact' ? 'justify-center' : 'px-2'}`
        }
      >
        {mobile ? (
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          >
            <circle cx="12" cy="7.5" r="4" />
            <path d="M4.5 20.5v-1a5 5 0 0 1 5-5h5a5 5 0 0 1 5 5v1Z" strokeLinejoin="round" />
          </svg>
        ) : (
          <Initials name={name} />
        )}
        {variant === 'expanded' && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{name}</span>
              <span className="caption block">{role}</span>
            </span>
            <Icon name="down" className="shrink-0 rotate-180" />
          </>
        )}
      </button>
      <div
        id={panelId}
        hidden={!open}
        role="group"
        aria-label="Account"
        className={`absolute bottom-full z-10 w-70 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-card border border-border bg-surface p-2 shadow-[0_4px_16px_rgb(10_10_10/8%)] ${mobile ? 'right-0 mb-3 max-h-[calc(100dvh-7rem-env(safe-area-inset-bottom))]' : 'left-0 mb-1 max-h-[calc(100dvh-7rem)]'}`}
      >
        <div className="mb-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-2 border-b border-border px-2 pt-2 pb-4 wrap-anywhere">
          <Initials name={name} />
          <div>
            <p className="font-semibold">{name}</p>
            <p className="caption">{role}</p>
          </div>
          {email && <p className="caption col-span-2">{email}</p>}
        </div>
        <LogoutButton />
      </div>
    </div>
  );
}
