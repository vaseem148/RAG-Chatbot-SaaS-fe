'use client';

import { IconDownload } from '@tabler/icons-react';
import Link from 'next/link';
import { useState } from 'react';
import { Bars, DayColumns, DayTable, HourMap } from '@/components/charts';
import { KindIcon } from '@/components/desk/evidence';
import { Bones, Button, Card, CardHead, Empty, Page, Problem } from '@/components/ui/basics';
import { Choice } from '@/components/ui/form';
import { download } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useBot, useDesk, useWorkspace } from '@/lib/data';
import { count, LANGUAGE, percent, seconds } from '@/lib/format';
import type { Report } from '@/lib/types';

export default function ReportsPage() {
  const { desk, path } = useDesk();
  const claude = useWorkspace().data?.ai.on;
  const [days, setDays] = useState<'7' | '30' | '90'>('30');
  const [table, setTable] = useState(false);
  const found = useBot<Report>(`report?days=${days}`);
  const r = found.data;
  return (
    <Page
      wide
      title="Reports"
      actions={
        <>
          <Choice
            label="Time"
            value={days}
            onChange={setDays}
            options={[
              { value: '7', text: '7 days' },
              { value: '30', text: '30 days' },
              { value: '90', text: '90 days' },
            ]}
          />
          <Button onClick={() => download(`/api${path}/conversations.csv?days=${days}`)}>
            <IconDownload size={17} /> CSV
          </Button>
        </>
      }
    >
      {found.error && !r && <Problem error={found.error} again={() => void found.refetch()} />}
      {!r && !found.error && <Bones />}
      {r && r.now.questions === 0 && (
        <Card>
          <Empty title="No questions in this time">Numbers appear with the first visitors.</Empty>
        </Card>
      )}
      {r && r.now.questions > 0 && (
        <div
          className={cn(
            'grid grid-cols-1 gap-5 transition-opacity',
            found.isPlaceholderData && 'opacity-60',
          )}
        >
          <Card>
            <dl className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6">
              <Tile
                name="Questions"
                value={count(r.now.questions)}
                before={r.before.questions ? count(r.before.questions) : ''}
              />
              <Tile
                name="Answered"
                value={percent(r.now.answered, r.now.questions)}
                before={r.before.questions ? percent(r.before.answered, r.before.questions) : ''}
              />
              <Tile
                name="Said it helped"
                value={percent(r.now.good, r.now.good + r.now.bad)}
                before={
                  r.before.good + r.before.bad
                    ? percent(r.before.good, r.before.good + r.before.bad)
                    : ''
                }
              />
              <Tile
                name="Asked for a person"
                value={count(r.now.handoffs)}
                before={r.before.conversations ? count(r.before.handoffs) : ''}
              />
              <Tile
                name="Time to answer, median"
                value={seconds(r.now.median_ms)}
                before={r.before.median_ms ? seconds(r.before.median_ms) : ''}
              />
              <Tile
                name="Paid for Claude"
                value={`$${r.now.cost.toFixed(2)}`}
                before={claude ? '' : 'answers are quoted'}
                plain
              />
            </dl>
          </Card>
          <Card>
            <CardHead title="Questions a day">
              <Button size="sm" look="quiet" aria-pressed={table} onClick={() => setTable(!table)}>
                {table ? 'Show the chart' : 'Show as a table'}
              </Button>
            </CardHead>
            <div className="p-4">
              {table ? <DayTable days={r.days} /> : <DayColumns days={r.days} />}
            </div>
          </Card>
          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Card>
              <CardHead
                title="When people ask"
                note="Hours of the workspace’s time zone, darker is more"
              />
              <div className="p-4">
                <HourMap hours={r.hours} />
              </div>
            </Card>
            <Card>
              <CardHead title="Languages" />
              <div className="p-4">
                <Bars
                  rows={r.languages.map((l) => ({
                    key: l.language,
                    name: LANGUAGE[l.language],
                    n: l.n,
                    more: percent(l.n, r.now.questions),
                  }))}
                />
              </div>
            </Card>
          </div>
          <Card>
            <CardHead
              title="Sources behind the answers"
              note={
                r.unused.length
                  ? `Not used once: ${r.unused.map((s) => s.title).join(', ')}`
                  : 'Every source was used at least once'
              }
            />
            <div className="p-4">
              <Bars
                rows={r.sources.map((s) => ({
                  key: String(s.no),
                  n: s.n,
                  name: (
                    <Link
                      href={`${desk}/knowledge/${s.no}`}
                      className="inline-flex items-center gap-2 hover:underline"
                    >
                      <KindIcon kind={s.kind} size={18} /> {s.title}
                    </Link>
                  ),
                  more: s.good + s.bad > 0 && `${s.good} helped, ${s.bad} did not`,
                }))}
              />
            </div>
          </Card>
        </div>
      )}
    </Page>
  );
}

function Tile({
  name,
  value,
  before,
  plain,
}: {
  name: string;
  value: string;
  before: string;
  plain?: boolean;
}) {
  return (
    <div className="border-b border-line px-4 py-3.5 xl:border-r xl:border-b-0 xl:last:border-r-0">
      <dt className="text-sm text-soft">{name}</dt>
      <dd className="text-2xl font-semibold">{value}</dd>
      {before && <dd className="text-xs text-faint">{plain ? before : `before: ${before}`}</dd>}
    </div>
  );
}
