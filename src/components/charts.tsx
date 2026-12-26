'use client';

import { useState } from 'react';
import type { Day } from '@/lib/types';
import { count, shortDate } from '@/lib/format';
import { cn } from '@/lib/cn';

/** Checked for colour blindness as neighbours. Orange is weak on white, so the values are also in a table. */
const SERIES = [
  { key: 'answered', name: 'Answered', colour: '#2a6fdb', of: (d: Day) => d.answered + d.partly },
  { key: 'disagree', name: 'Sources disagree', colour: '#0f9d8a', of: (d: Day) => d.disagree },
  { key: 'unknown', name: 'Did not know', colour: '#e08a1e', of: (d: Day) => d.unknown },
] as const;

const total = (d: Day) => SERIES.reduce((sum, s) => sum + s.of(d), 0);
const dayName = (day: string) => shortDate(`${day}T12:00:00`);

function niceTop(max: number): number {
  if (max <= 4) return 4;
  const size = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 5, 8, 10].map((n) => n * size).find((n) => n >= max)!;
}

/** Questions per day, stacked by how they ended. */
export function DayColumns({ days, height = 220 }: { days: Day[]; height?: number }) {
  const [at, setAt] = useState<number | null>(null);
  const top = niceTop(Math.max(...days.map(total), 1));
  const every = Math.ceil(days.length / 8);
  const now = at === null ? null : days[at];
  return (
    <figure>
      <ul className="mb-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-soft">
        {SERIES.map((s) => (
          <li key={s.key} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-xs" style={{ background: s.colour }} /> {s.name}
          </li>
        ))}
      </ul>
      <div className="relative" onPointerLeave={() => setAt(null)}>
        <div className="grid grid-cols-[2rem_1fr] gap-x-2">
          <div className="relative text-right text-xs text-faint num" style={{ height }}>
            {[1, 0.5, 0].map((share) => (
              <span
                key={share}
                className="absolute right-0 -translate-y-1/2"
                style={{ top: `${(1 - share) * 100}%` }}
              >
                {count(top * share)}
              </span>
            ))}
          </div>
          <div className="relative" style={{ height }}>
            {[0, 50, 100].map((y) => (
              <span
                key={y}
                className="absolute inset-x-0 border-t border-line"
                style={{ top: `${y}%` }}
              />
            ))}
            <div className="absolute inset-0 flex items-end">
              {days.map((d, i) => (
                <button
                  key={d.day}
                  type="button"
                  aria-label={`${dayName(d.day)}: ${SERIES.map((s) => `${s.name} ${s.of(d)}`).join(', ')}`}
                  onPointerEnter={() => setAt(i)}
                  onFocus={() => setAt(i)}
                  onBlur={() => setAt(null)}
                  className={cn(
                    'flex h-full min-w-0 flex-1 cursor-default flex-col-reverse items-center gap-[2px] outline-offset-0',
                    at === i && 'bg-ink/5',
                  )}
                >
                  {SERIES.filter((s) => s.of(d) > 0).map((s, n, shown) => (
                    <span
                      key={s.key}
                      className={cn(
                        'w-[64%] max-w-6 shrink-0',
                        n === shown.length - 1 && 'rounded-t-[4px]',
                      )}
                      style={{
                        background: s.colour,
                        height: `calc(${(s.of(d) / top) * 100}% - ${n ? 2 : 0}px)`,
                      }}
                    />
                  ))}
                </button>
              ))}
            </div>
          </div>
          <span />
          <div className="mt-1.5 flex text-xs text-faint">
            {days.map((d, i) => (
              <span key={d.day} className="flex-1 text-center whitespace-nowrap">
                {i % every === 0 && (
                  <span className={cn('-mx-6', i % (2 * every) !== 0 && 'max-sm:hidden')}>
                    {dayName(d.day)}
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
        {now && (
          <div
            className="pointer-events-none absolute top-0 z-10 w-44 rounded-md bg-white px-3 py-2 text-sm shadow-float"
            style={
              at! < days.length / 2
                ? { left: `calc(2.5rem + ${((at! + 1) / days.length) * 90}%)` }
                : { right: `${((days.length - at!) / days.length) * 90 + 6}%` }
            }
          >
            <p className="mb-1 text-soft">{dayName(now.day)}</p>
            {SERIES.map((s) => (
              <p key={s.key} className="flex items-center gap-2">
                <span className="h-0.5 w-3" style={{ background: s.colour }} />
                <b className="font-semibold num">{s.of(now)}</b>{' '}
                <span className="text-soft">{s.name}</span>
              </p>
            ))}
          </div>
        )}
      </div>
    </figure>
  );
}

export function DayTable({ days }: { days: Day[] }) {
  return (
    <table className="w-full text-sm num">
      <thead>
        <tr className="border-b border-line text-left text-soft">
          <th className="py-1.5 font-medium">Day</th>
          {SERIES.map((s) => (
            <th key={s.key} className="py-1.5 text-right font-medium">
              {s.name}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {days.map((d) => (
          <tr key={d.day} className="border-b border-line">
            <td className="py-1.5">{dayName(d.day)}</td>
            {SERIES.map((s) => (
              <td key={s.key} className="py-1.5 text-right">
                {s.of(d)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/** When people ask: one hue, darker is more. */
export function HourMap({ hours }: { hours: [number, number, number][] }) {
  const map = new Map(hours.map(([day, hour, n]) => [`${day}-${hour}`, n]));
  const most = Math.max(1, ...hours.map(([, , n]) => n));
  return (
    <div className="relative thin-scroll overflow-x-auto">
      <table className="w-full min-w-xl table-fixed border-separate border-spacing-[2px] text-xs text-faint">
        <thead>
          <tr>
            <th className="w-10" />
            {Array.from({ length: 24 }, (_, h) => (
              <th key={h} className="font-normal num">
                {h % 3 === 0 ? h : ''}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {WEEKDAYS.map((name, d) => (
            <tr key={name}>
              <th className="text-left font-normal text-soft">{name}</th>
              {Array.from({ length: 24 }, (_, h) => {
                const n = map.get(`${d + 1}-${h}`) ?? 0;
                return (
                  <td
                    key={h}
                    title={`${name} ${h}:00, ${n} questions`}
                    className="h-6 rounded-xs"
                    style={{
                      background: n
                        ? `color-mix(in oklab, #12479b ${12 + (n / most) * 88}%, #fff)`
                        : '#eef1f5',
                    }}
                  >
                    <span className="sr-only">{n}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** One bar for each thing, longest first. */
export function Bars({
  rows,
}: {
  rows: { key: string; name: React.ReactNode; n: number; more?: React.ReactNode }[];
}) {
  const most = Math.max(1, ...rows.map((r) => r.n));
  return (
    <ul className="grid grid-cols-1 gap-2.5">
      {rows.map((row) => (
        <li key={row.key} className="grid grid-cols-1 gap-1">
          <span className="flex items-baseline justify-between gap-3">
            <span className="min-w-0 truncate">{row.name}</span>
            <span className="text-sm text-soft">{row.more}</span>
          </span>
          <span className="flex items-center gap-2">
            <span
              className="h-2.5 rounded-r-[4px] bg-[#2a6fdb]"
              style={{ width: `${(row.n / most) * 88}%` }}
            />
            <span className="text-sm num">{count(row.n)}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
