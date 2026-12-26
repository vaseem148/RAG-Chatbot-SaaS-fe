'use client';

import { IconArrowBackUp, IconArrowLeft, IconCheck, IconEyeOff, IconX } from '@tabler/icons-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { KindIcon } from '@/components/desk/evidence';
import { Bones, Button, Card, Empty, Page, Pill, Problem } from '@/components/ui/basics';
import { Choice, Field, Input, Textarea } from '@/components/ui/form';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useBot, useChange, useDesk, useWorkspace } from '@/lib/data';
import { ago, LANGUAGE, may, plural } from '@/lib/format';
import type { Gap, GapDetail } from '@/lib/types';

type Show = 'open' | 'answered' | 'ignored';

export default function GapsPage() {
  return (
    <Suspense>
      <Gaps />
    </Suspense>
  );
}

function Gaps() {
  const { desk } = useDesk();
  const router = useRouter();
  const params = useSearchParams();
  const no = Number(params.get('no')) || null;
  const [show, setShow] = useState<Show>('open');
  const list = useBot<{ items: Gap[]; counts: Record<Show, number> }>(`gaps?status=${show}`);
  const choose = (next: number | null) =>
    router.replace(next ? `${desk}/gaps?no=${next}` : `${desk}/gaps`, { scroll: false });
  const counts = list.data?.counts;
  return (
    <Page
      wide
      title="Unanswered questions"
      note="Visitors asked, and nothing in your sources answers it. Questions that mean the same are counted together, in all languages. Write the answer once and the bot knows it."
      actions={
        <Choice
          label="Which questions"
          value={show}
          onChange={(next) => {
            setShow(next);
            choose(null);
          }}
          options={[
            { value: 'open', text: `Open ${counts?.open ?? ''}` },
            { value: 'answered', text: `Answered ${counts?.answered ?? ''}` },
            { value: 'ignored', text: `Ignored ${counts?.ignored ?? ''}` },
          ]}
        />
      }
    >
      {list.error && !list.data && <Problem error={list.error} again={() => void list.refetch()} />}
      {!list.data && !list.error && <Bones />}
      {list.data?.items.length === 0 && !no && (
        <Card>
          <Empty title={show === 'open' ? 'Nothing is open' : 'Nothing here'}>
            {show === 'open'
              ? 'Every question so far found its answer in your sources.'
              : 'Questions move here when somebody has decided about them.'}
          </Empty>
        </Card>
      )}
      {list.data && (list.data.items.length > 0 || no) && (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <Card className={cn('overflow-hidden', no && 'hidden lg:block')}>
            <ul>
              {list.data.items.map((gap) => (
                <li key={gap.no} className="border-b border-line last:border-0">
                  <button
                    type="button"
                    aria-current={gap.no === no}
                    onClick={() => choose(gap.no)}
                    className="flex w-full items-start gap-3.5 px-4 py-3 text-left outline-offset-[-2px] hover:bg-wash aria-current:bg-blue-tint"
                  >
                    <span className="w-9 shrink-0 text-right text-lg leading-6 font-semibold num">
                      {gap.times}×
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block">{gap.question}</span>
                      <span className="text-sm text-soft">
                        {gap.languages.map((l) => LANGUAGE[l]).join(', ')}. Last asked:{' '}
                        {ago(gap.lastAt)}
                      </span>
                    </span>
                    {gap.status === 'checking' && <Pill tone="blue">Checking</Pill>}
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          {no ? (
            <Detail key={no} no={no} onBack={() => choose(null)} />
          ) : (
            <p className="hidden px-6 py-10 text-soft lg:block">Choose a question to answer it.</p>
          )}
        </div>
      )}
    </Page>
  );
}

function Detail({ no, onBack }: { no: number; onBack: () => void }) {
  const { desk, path } = useDesk();
  const agent = may(useWorkspace().data?.role, 'agent');
  const found = useBot<GapDetail>(`gaps/${no}`);
  const [question, setQuestion] = useState<string>();
  const [answer, setAnswer] = useState('');
  const [editing, setEditing] = useState(false);
  const save = useChange({
    run: () =>
      api(`${path}/gaps/${no}/answer`, 'POST', { question: question ?? gap?.question, answer }),
    done: () => setEditing(false),
    say: 'Saved. Now all these questions are asked again.',
  });
  const move = useChange({
    run: (status: 'open' | 'ignored') => api(`${path}/gaps/${no}/status`, 'POST', { status }),
    done: onBack,
  });
  const gap = found.data;
  if (found.error) return <Problem error={found.error} />;
  if (!gap) return <Bones />;
  const checked = gap.asked.filter((a) => a.works !== null);
  const works = checked.filter((a) => a.works).length;
  return (
    <Card>
      <div className="grid gap-5 p-5">
        <div>
          <Button look="quiet" size="sm" className="mb-2 -ml-2 lg:hidden" onClick={onBack}>
            <IconArrowLeft size={16} /> All questions
          </Button>
          <h2 className="text-lg font-semibold">{gap.question}</h2>
          <p className="text-soft">
            Asked {plural(gap.times, 'time')} since {ago(gap.firstAt)}
          </p>
        </div>

        {gap.answer && !editing && (
          <div className="rounded-md border border-line bg-wash px-4 py-3">
            <p className="text-sm text-soft">
              {gap.settledBy ?? gap.answer.by} wrote for “{gap.answer.question}”
            </p>
            <p className="mt-1 whitespace-pre-wrap">{gap.answer.answer}</p>
            {agent && gap.status !== 'checking' && (
              <Button
                size="sm"
                className="mt-3"
                onClick={() => {
                  setQuestion(gap.answer!.question);
                  setAnswer(gap.answer!.answer);
                  setEditing(true);
                }}
              >
                Change
              </Button>
            )}
          </div>
        )}
        {gap.status === 'checking' && (
          <p className="animate-pulse text-soft">
            Asking the bot these questions again, to see if your answer reaches them.
          </p>
        )}
        {checked.length > 0 && gap.status !== 'checking' && (
          <p className={works === checked.length ? 'text-green' : 'text-amber'}>
            The bot now answers {works} of {checked.length} of these.
            {works < checked.length &&
              ' For the rest, write the question closer to how people ask it.'}
          </p>
        )}

        {agent && (gap.status === 'open' || editing) && (!gap.answer || editing) && (
          <form
            className="grid gap-3.5"
            onSubmit={(e) => {
              e.preventDefault();
              save.mutate();
            }}
          >
            <Field label="Question">
              <Input
                value={question ?? gap.question}
                onChange={(e) => setQuestion(e.target.value)}
                required
                minLength={3}
                maxLength={500}
              />
            </Field>
            <Field
              label="Your answer"
              hint="Visitors read it as you write it. The first sentence should answer the question."
            >
              <Textarea
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                required
                maxLength={4000}
                className="min-h-28"
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" look="main" busy={save.isPending}>
                Save and check
              </Button>
              {!editing && (
                <Button look="quiet" onClick={() => move.mutate('ignored')}>
                  <IconEyeOff size={17} /> Not our topic
                </Button>
              )}
            </div>
          </form>
        )}
        {agent && gap.status === 'ignored' && (
          <Button className="justify-self-start" onClick={() => move.mutate('open')}>
            <IconArrowBackUp size={17} /> Open it again
          </Button>
        )}

        {gap.closest && (
          <div>
            <h3 className="text-sm text-soft">The closest thing in your sources</h3>
            <Link
              href={`${desk}/knowledge/${gap.closest.src}?page=${gap.closest.page}&s=${gap.closest.s.join(',')}`}
              className="mt-1 flex items-start gap-2.5 rounded-md border border-line px-3.5 py-2.5 hover:border-edge"
            >
              <KindIcon kind={gap.closest.kind} />
              <span>
                {gap.closest.quote} <span className="text-soft">{gap.closest.title}</span>
              </span>
            </Link>
          </div>
        )}

        <div>
          <h3 className="mb-1 text-sm text-soft">How people asked</h3>
          <ul>
            {gap.asked.map((a, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 border-t border-line py-2 first:border-0"
              >
                {a.works !== null &&
                  gap.status !== 'open' &&
                  (a.works ? (
                    <IconCheck size={18} className="mt-0.5 text-green" aria-label="answered now" />
                  ) : (
                    <IconX size={18} className="mt-0.5 text-red" aria-label="still not answered" />
                  ))}
                <span className="min-w-0 flex-1">{a.question}</span>
                {a.conversation && (
                  <Link
                    href={`${desk}/chats?id=${a.conversation}`}
                    className="text-sm whitespace-nowrap text-blue hover:underline"
                  >
                    {ago(a.at)}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}
