'use client';

import { useId, useState } from 'react';
import { categories, monthLabel } from '@/lib/performance';
import { Empty } from './shared';
import type { Ratings } from '@/types/api.types';

type Point = { month: string } & Record<keyof Ratings, number | null>;
const position = (score: number) => (5 - score) * 25;
const markers = ['rounded-full', 'rounded-[2px]', 'rotate-45 rounded-[1px]'];

function consecutive(previous: string, next: string) {
  const date = new Date(previous + '-01T00:00:00Z');
  date.setUTCMonth(date.getUTCMonth() + 1);
  return date.toISOString().slice(0, 7) === next;
}

export function Trend({
  points,
  title = 'Average monthly rating',
}: {
  points: Point[];
  title?: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const id = useId();
  const active = hovered === null ? null : points[hovered];
  const step = points.length > 1 ? 100 / (points.length - 1) : 0;
  const x = (index: number) => (points.length === 1 ? 50 : index * step);
  const hasRatings = points.some((point) => categories.some(({ key }) => point[key] !== null));
  return (
    <section className="panel section-pad" aria-labelledby={id}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={id} className="subheading">
          {title}
        </h2>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted-foreground sm:gap-x-5 sm:text-[13px]">
          {categories.map(({ label, color }, index) => (
            <span key={label} className="inline-flex items-center gap-1 sm:gap-2">
              <span className={`size-2.5 ${markers[index]}`} style={{ background: color }} />
              {label}
            </span>
          ))}
          <span className="hidden text-foreground xl:inline">
            {points.length === 1 ? '1 month' : points.length + ' months'}
          </span>
        </div>
      </div>
      {!hasRatings ? (
        <Empty title="No ratings for this period">Submitted scores will appear here.</Empty>
      ) : (
        <div
          className="relative mt-7 mr-4 mb-8 ml-9 h-40.5 sm:mr-6 sm:ml-12 sm:h-42.5"
          onMouseLeave={() => setHovered(null)}
        >
          {[5, 4, 3, 2, 1].map((score) => (
            <div
              key={score}
              className="absolute right-0 -left-3 border-t border-dashed border-border"
              style={{ top: position(score) + '%' }}
              aria-hidden="true"
            >
              <span className="caption absolute -left-5 -translate-y-1/2">{score}</span>
            </div>
          ))}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="absolute inset-0 size-full overflow-visible"
          >
            {categories.map(({ key, color }, series) =>
              points.map((point, i) => {
                const previous = points[i - 1];
                const score = point[key];
                if (
                  !previous ||
                  previous[key] === null ||
                  score === null ||
                  !consecutive(previous.month, point.month)
                )
                  return null;
                return (
                  <line
                    key={key + point.month}
                    x1={x(i - 1)}
                    y1={position(previous[key])}
                    x2={x(i)}
                    y2={position(score)}
                    stroke={color}
                    strokeWidth="2.5"
                    strokeDasharray={[undefined, '10 3', '5 4'][series]}
                    vectorEffect="non-scaling-stroke"
                  />
                );
              }),
            )}
          </svg>
          {points.map((point, index) => (
            <div key={point.month} className="absolute inset-y-0" style={{ left: x(index) + '%' }}>
              {categories.map(({ key, color }, series) => {
                const score = point[key];
                if (score === null) return null;
                // Separate coincident markers horizontally, keeping their exact y value.
                const tied = categories.filter((category) => point[category.key] === score);
                const offset =
                  (tied.findIndex((category) => category.key === key) - (tied.length - 1) / 2) * 10;
                return (
                  <span
                    key={key}
                    className={`absolute size-2.5 -translate-x-1/2 -translate-y-1/2 border-2 border-surface ${markers[series]}`}
                    style={{ top: position(score) + '%', left: offset, background: color }}
                  />
                );
              })}
              <span
                className="caption absolute top-full mt-3 -translate-x-1/2 whitespace-nowrap"
                aria-hidden="true"
              >
                {monthLabel(point.month, true)}
              </span>
              <button
                type="button"
                className="absolute inset-y-0 w-10 -translate-x-1/2 rounded-control sm:w-14"
                aria-label={
                  monthLabel(point.month) +
                  '. ' +
                  categories
                    .map(({ key, label }) => label + ' ' + (point[key] ?? 'unrated'))
                    .join(', ')
                }
                onMouseEnter={() => setHovered(index)}
                onFocus={() => setHovered(index)}
                onBlur={() => setHovered(null)}
                onClick={() => setHovered(index)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setHovered(null);
                }}
              />
            </div>
          ))}
          {active && hovered !== null && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 w-44 rounded-control bg-brand p-3 text-xs leading-5 text-white shadow-sm"
              style={{ left: `clamp(-1rem, calc(${x(hovered)}% - 5.5rem), 100% - 10rem)` }}
            >
              <p className="mb-1 font-semibold">{monthLabel(active.month)}</p>
              {categories.map(({ key, label }) => (
                <div key={key} className="flex justify-between">
                  <span>{label}</span>
                  <strong>{active[key] ?? '—'}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
