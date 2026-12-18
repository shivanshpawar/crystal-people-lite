'use client';

import { Retry } from '@/components/manager/shared';

export default function EmployeeError({ retry }: { retry: () => void }) {
  return (
    <section className="panel section-pad stack">
      <div>
        <h1 className="title">Performance unavailable</h1>

        <p className="mt-2 text-muted-foreground">
          We were unable to load your performance records.
        </p>
      </div>

      <Retry message="Check your connection and try again." retry={retry} />
    </section>
  );
}
