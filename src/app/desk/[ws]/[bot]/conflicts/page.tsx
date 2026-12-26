'use client';

import { IconArrowBackUp } from '@tabler/icons-react';
import Link from 'next/link';
import { useState } from 'react';
import { KindIcon } from '@/components/desk/evidence';
import { Bones, Button, Card, Empty, Page, Problem } from '@/components/ui/basics';
import { Choice } from '@/components/ui/form';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useBot, useChange, useDesk, useWorkspace } from '@/lib/data';
import { may, shortDate } from '@/lib/format';
import type { Conflict, ConflictSide } from '@/lib/types';

type Show = Conflict['status'];
type Decision = { id: string; status: Show; outdated?: 'a' | 'b' };

export default function ConflictsPage() {
  const { path } = useDesk();
  const agent = may(useWorkspace().data?.role, 'agent');
  const [show, setShow] = useState<Show>('open');
  const found = useBot<{ items: Conflict[]; counts: Record<Show, number> }>(
    `conflicts?status=${show}`,
  );
  const decide = useChange({
    run: ({ id, ...rest }: Decision) => api(`${path}/conflicts/${id}`, 'POST', rest),
    say: (_, { status }) =>
      status === 'settled'
        ? 'The outdated sentence is not used any more'
        : status === 'ignored'
          ? 'Both stay as they are'
          : 'Open again',
  });
  const counts = found.data?.counts;
  return (
    <Page
      title="Conflicts"
      note="Two of your sources say the same thing with a different number. Until you decide, the bot tells visitors both and asks them to check."
      actions={
        <Choice
          label="Which conflicts"
          value={show}
          onChange={setShow}
          options={[
            { value: 'open', text: `Open ${counts?.open ?? ''}` },
            { value: 'settled', text: `Settled ${counts?.settled ?? ''}` },
            { value: 'ignored', text: `Both right ${counts?.ignored ?? ''}` },
          ]}
        />
      }
    >
      {found.error && !found.data && (
        <Problem error={found.error} again={() => void found.refetch()} />
      )}
      {!found.data && !found.error && <Bones />}
      {found.data?.items.length === 0 && (
        <Card>
          <Empty title={show === 'open' ? 'Your sources agree' : 'Nothing here'}>
            {show === 'open' && 'They are compared again each time you add or change one.'}
          </Empty>
        </Card>
      )}
      <div className="grid gap-5">
        {found.data?.items.map((c) => (
          <Card key={c.id}>
            <div className="grid md:grid-cols-2">
              {(['a', 'b'] as const).map((side) => (
                <Side
                  key={side}
                  side={c[side]}
                  old={c.outdated === side}
                  className={side === 'b' ? 'border-t border-line md:border-t-0 md:border-l' : ''}
                >
                  {agent && c.status === 'open' && (
                    <Button
                      size="sm"
                      onClick={() =>
                        decide.mutate({
                          id: c.id,
                          status: 'settled',
                          outdated: side === 'a' ? 'b' : 'a',
                        })
                      }
                    >
                      {c[side].value} is right
                    </Button>
                  )}
                </Side>
              ))}
            </div>
            <footer className="flex flex-wrap items-center gap-3 border-t border-line px-5 py-2.5 text-sm text-soft">
              <span className="flex-1">
                Found {shortDate(c.foundAt)}
                {c.settledBy &&
                  c.settledAt &&
                  `. ${c.settledBy} decided on ${shortDate(c.settledAt)}`}
              </span>
              {agent &&
                (c.status === 'open' ? (
                  <Button
                    size="sm"
                    look="quiet"
                    onClick={() => decide.mutate({ id: c.id, status: 'ignored' })}
                  >
                    Both are right
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    look="quiet"
                    onClick={() => decide.mutate({ id: c.id, status: 'open' })}
                  >
                    <IconArrowBackUp size={16} /> Decide again
                  </Button>
                ))}
            </footer>
          </Card>
        ))}
      </div>
    </Page>
  );
}

function Side({
  side,
  old,
  className,
  children,
}: {
  side: ConflictSide;
  old: boolean;
  className: string;
  children: React.ReactNode;
}) {
  const { desk } = useDesk();
  const at = side.quote.indexOf(side.value);
  return (
    <div className={cn('grid content-start gap-3 p-5', className)}>
      <Link
        href={`${desk}/knowledge/${side.src}?page=${side.page}&s=${side.sentence}`}
        className="flex items-center gap-2.5 hover:underline"
      >
        <KindIcon kind={side.kind} />
        <span className="font-semibold">{side.title}</span>
        {side.kind === 'pdf' && <span className="text-sm text-soft">page {side.page}</span>}
      </Link>
      <p className={cn('text-lg', old && 'text-faint line-through')}>
        {at < 0 ? (
          side.quote
        ) : (
          <>
            {side.quote.slice(0, at)}
            <b className={cn('font-semibold', !old && 'bg-marker')}>{side.value}</b>
            {side.quote.slice(at + side.value.length)}
          </>
        )}
      </p>
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-soft">{side.readAt && `Read ${shortDate(side.readAt)}`}</span>
        {children}
      </div>
    </div>
  );
}
