'use client';

import { useRef, useState } from 'react';
import { Icon } from '@/components/ui/artwork';
import { monthLabel } from '@/lib/performance';

type Props = {
  value: string;
  current: string;
  onChange: (month: string) => void;
  field?: boolean;
  disabled?: boolean;
};

export function MonthPicker({ value, current, onChange, field, disabled }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [year, setYear] = useState(Number((value || current).slice(0, 4)));
  const currentYear = Number(current.slice(0, 4));
  function select(month: string) {
    dialog.current?.close();
    if (month !== value) onChange(month);
  }
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        disabled={disabled}
        className={
          field
            ? 'control flex items-center gap-2 text-sm font-medium'
            : 'flex min-h-11 items-center gap-2 rounded-control px-2 text-[13px] font-medium hover:bg-muted sm:gap-2.5 sm:px-3 sm:text-sm'
        }
        onClick={() => {
          setYear(Number((value || current).slice(0, 4)));
          dialog.current?.showModal();
        }}
      >
        <Icon name="calendar" />
        <span className="sr-only">Review month, </span>
        {value ? monthLabel(value) : 'Select month'}
        <Icon name="down" className="ml-auto" />
      </button>
      <dialog
        ref={dialog}
        aria-label="Choose review month"
        className="m-auto w-[340px] max-w-[calc(100%-2rem)] rounded-dialog p-5"
        onClick={(event) => {
          if (event.target === event.currentTarget && !event.currentTarget.matches(':hover'))
            event.currentTarget.close();
        }}
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            className="icon-button"
            aria-label="Previous year"
            disabled={year <= 1}
            onClick={() => setYear(year - 1)}
          >
            <Icon name="arrow" className="rotate-180" />
          </button>
          <strong aria-live="polite" className="text-base">
            {year}
          </strong>
          <button
            type="button"
            className="icon-button"
            aria-label="Next year"
            disabled={year >= currentYear}
            onClick={() => setYear(year + 1)}
          >
            <Icon name="arrow" />
          </button>
        </div>
        <div className="my-3 grid grid-cols-3 gap-1">
          {Array.from({ length: 12 }, (_, i) => {
            const period = String(year).padStart(4, '0') + '-' + String(i + 1).padStart(2, '0');
            return (
              <button
                type="button"
                key={period}
                disabled={period > current}
                aria-pressed={period === value}
                aria-label={monthLabel(period)}
                onClick={() => select(period)}
                className="min-h-11 rounded-control font-medium enabled:hover:bg-muted aria-pressed:bg-brand aria-pressed:text-white aria-pressed:enabled:hover:bg-primary-hover"
              >
                {monthLabel(period, true)}
              </button>
            );
          })}
        </div>
        <div className="flex justify-between border-t border-border pt-2">
          <button type="button" className="action px-2" onClick={() => select(current)}>
            This month
          </button>
          <button type="button" className="action px-2" onClick={() => dialog.current?.close()}>
            Cancel
          </button>
        </div>
      </dialog>
    </>
  );
}
