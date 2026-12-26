'use client';

import {
  IconAlertTriangle,
  IconArrowsDiff,
  IconChevronRight,
  IconCircleCheck,
  IconMessageQuestion,
  IconUserQuestion,
  IconWorldOff,
} from '@tabler/icons-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { DayColumns } from '@/components/charts';
import { Bones, ButtonLink, Card, CardHead, Page, Pill, Problem } from '@/components/ui/basics';
import { useBot, useDesk, useMe, useNow } from '@/lib/data';
import { ago, count, LANGUAGE, percent, plural, seconds, waited } from '@/lib/format';
import type { Home, Numbers } from '@/lib/types';
import { StatusPill } from '@/components/desk/status';

export default function HomePage() {
  const { desk } = useDesk();
  const { data: me } = useMe();
  const home = useBot<Home>('home');
  if (home.error && !home.data)
    return <Problem error={home.error} again={() => void home.refetch()} />;
  if (!home.data) return <Bones rows={8} />;
  const { todo, gaps, exam, conversations, week } = home.data;
  const first = me?.account?.name.split(' ')[0];
  return (
    <Page title={first ? `${greeting()}, ${first}` : greeting()}>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Card>
          <CardHead title="Needs you" />
          <Todo todo={todo} />
        </Card>

        <Card>
          <CardHead
            title="Last 7 days"
            note={`${count(week.now.questions)} questions in ${plural(week.now.conversations, 'chat')}`}
          >
            <ButtonLink look="quiet" size="sm" href={`${desk}/reports`}>
              Reports
            </ButtonLink>
          </CardHead>
          <div className="px-4 pt-3 pb-4">
            <dl className="mb-3 grid grid-cols-3 gap-4">
              <Figure
                name="Answered"
                value={percent(week.now.answered, week.now.questions)}
                before={share(week.before)}
              />
              <Figure
                name="Time to answer"
                value={seconds(week.now.median_ms)}
                before={week.before.median_ms ? seconds(week.before.median_ms) : ''}
              />
              <Figure
                name="Said it helped"
                value={percent(week.now.good, week.now.good + week.now.bad)}
                before={percent(week.before.good, week.before.good + week.before.bad)}
              />
            </dl>
            <DayColumns days={week.days} height={150} />
          </div>
        </Card>

        <Card>
          <CardHead title="Asked most, no answer yet">
            <ButtonLink look="quiet" size="sm" href={`${desk}/gaps`}>
              All {todo.gaps}
            </ButtonLink>
          </CardHead>
          {gaps.length === 0 && (
            <p className="px-4 py-6 text-soft">Every question so far had an answer.</p>
          )}
          <ul>
            {gaps.map((gap) => (
              <li key={gap.no} className="border-b border-line last:border-0">
                <Link
                  href={`${desk}/gaps?no=${gap.no}`}
                  className="flex items-center gap-3 px-4 py-2.5 hover:bg-wash"
                >
                  <span className="w-9 text-right font-semibold num">{gap.times}×</span>
                  <span className="min-w-0 flex-1 truncate">{gap.question}</span>
                  <span className="text-sm text-faint">{LANGUAGE[gap.language]}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <div className="grid gap-5">
          {exam && (
            <Card>
              <CardHead
                title="Last exam"
                note={`${ago(exam.finished_at)}, ${exam.passed} of ${exam.total} questions passed`}
              >
                <ButtonLink look="quiet" size="sm" href={`${desk}/exam`}>
                  See what failed
                </ButtonLink>
              </CardHead>
              <div aria-hidden className="flex flex-wrap gap-[3px] p-4">
                {Array.from({ length: exam.total }, (_, i) => (
                  <span
                    key={i}
                    className={
                      i < exam.passed
                        ? 'size-3.5 rounded-xs bg-[#2fa36f]'
                        : 'size-3.5 rounded-xs border-[1.5px] border-[#d8523a]'
                    }
                  />
                ))}
              </div>
            </Card>
          )}
          <Card>
            <CardHead title="Latest chats">
              <ButtonLink look="quiet" size="sm" href={`${desk}/chats`}>
                All chats
              </ButtonLink>
            </CardHead>
            {conversations.length === 0 && (
              <p className="px-4 py-6 text-soft">
                No chats yet. Put the widget on your website to get the first one.
              </p>
            )}
            <ul>
              {conversations.map((c) => (
                <li key={c.id} className="border-b border-line last:border-0">
                  <Link
                    href={`${desk}/chats?id=${c.id}`}
                    className="flex items-center gap-3 px-4 py-2.5 hover:bg-wash"
                  >
                    <span className="min-w-0 flex-1 truncate">{c.subject}</span>
                    {c.unknowns > 0 && c.status === 'bot' && <Pill>Did not know</Pill>}
                    <StatusPill status={c.status} />
                    <span className="w-18 text-right text-sm text-faint">{ago(c.at)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </Page>
  );
}

const share = (n: Numbers) => (n.questions ? percent(n.answered, n.questions) : '');

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
}

function Figure({ name, value, before }: { name: string; value: string; before: string }) {
  return (
    <div>
      <dt className="text-sm text-soft">{name}</dt>
      <dd className="text-2xl font-semibold">{value}</dd>
      {before && before !== '–' && <dd className="text-xs text-faint">week before: {before}</dd>}
    </div>
  );
}

function Todo({ todo }: { todo: Home['todo'] }) {
  const { desk } = useDesk();
  const now = useNow();
  const rows: { key: string; icon: ReactNode; text: string; note: string; to: string }[] = [];
  if (todo.waiting)
    rows.push({
      key: 'waiting',
      icon: <IconUserQuestion className="text-red" />,
      text:
        todo.waiting === 1
          ? 'A visitor waits for a person'
          : `${todo.waiting} visitors wait for a person`,
      note: todo.waiting_since ? `Since ${waited(todo.waiting_since, now)}` : '',
      to: '/chats?show=waiting',
    });
  if (todo.failed)
    rows.push({
      key: 'failed',
      icon: <IconAlertTriangle className="text-red" />,
      text: `${plural(todo.failed, 'source')} could not be read`,
      note: 'The bot does not know what is in there',
      to: '/knowledge',
    });
  if (todo.conflicts)
    rows.push({
      key: 'conflicts',
      icon: <IconArrowsDiff className="text-amber" />,
      text: `${plural(todo.conflicts, 'place')} where your sources disagree`,
      note: 'Say which one is right',
      to: '/conflicts',
    });
  if (todo.gaps)
    rows.push({
      key: 'gaps',
      icon: <IconMessageQuestion className="text-blue" />,
      text: `${plural(todo.gaps, 'question')} without an answer`,
      note: `Asked ${plural(todo.gap_times, 'time')}`,
      to: '/gaps',
    });
  if (!todo.sources)
    rows.push({
      key: 'sources',
      icon: <IconAlertTriangle className="text-amber" />,
      text: 'The bot has nothing to read yet',
      note: 'Add a document or your website',
      to: '/knowledge',
    });
  else if (!todo.sites)
    rows.push({
      key: 'sites',
      icon: <IconWorldOff className="text-soft" />,
      text: 'The widget is on no website yet',
      note: 'One line of code',
      to: '/widget',
    });
  if (!rows.length)
    return (
      <p className="flex items-center gap-2 px-4 py-6 text-soft">
        <IconCircleCheck className="text-green" /> Nothing. Everybody got an answer.
      </p>
    );
  return (
    <ul>
      {rows.map((row) => (
        <li key={row.key} className="border-b border-line last:border-0">
          <Link href={desk + row.to} className="flex items-center gap-3.5 px-4 py-3 hover:bg-wash">
            {row.icon}
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{row.text}</span>
              <span className="text-sm text-soft">{row.note}</span>
            </span>
            <IconChevronRight size={18} className="text-faint" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
