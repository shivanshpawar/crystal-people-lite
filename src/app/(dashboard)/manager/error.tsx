'use client';

import { Retry } from '@/components/manager/shared';

export default function ManagerError({ retry }: { retry: () => void }) {
  return (
    <section className="panel section-pad stack">
      <h1 className="title">Workspace unavailable</h1>
      <Retry
        message="We couldn’t load this view. Check your connection and try again."
        retry={retry}
      />
    </section>
  );
}
