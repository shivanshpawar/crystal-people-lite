import { RowsLoading } from '@/components/manager/shared';

export default function EmployeeLoading() {
  return (
    <div className="stack" role="status" aria-label="Loading employee performance">
      <div className="skeleton h-9 w-48" />
      <div className="skeleton h-4 w-3/5" />
      <div className="panel section-pad">
        <div className="skeleton h-40 sm:h-28 xl:h-12" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className={
              index === 0 ? 'panel section-pad col-span-2 sm:col-span-1' : 'panel section-pad'
            }
          >
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton mt-3 h-10 w-1/2" />
            <div className="skeleton mt-3 h-4 w-1/3" />
          </div>
        ))}
      </div>
      <div className="panel section-pad">
        <RowsLoading count={4} />
      </div>
      <div className="panel section-pad">
        <div className="skeleton h-44" />
      </div>
    </div>
  );
}
