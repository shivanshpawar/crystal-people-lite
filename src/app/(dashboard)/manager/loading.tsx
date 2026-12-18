import { RowsLoading } from '@/components/manager/shared';

export default function Loading() {
  return (
    <div className="stack" aria-busy="true">
      <div className="skeleton h-9 w-56" />
      <div className="skeleton h-4 w-2/5" />
      <div className="panel section-pad">
        <RowsLoading count={7} />
      </div>
    </div>
  );
}
