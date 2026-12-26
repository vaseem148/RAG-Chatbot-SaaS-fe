'use client';

import {
  IconChevronLeft,
  IconChevronRight,
  IconDownload,
  IconRefresh,
  IconTrash,
} from '@tabler/icons-react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { KindIcon, MarkedPage } from '@/components/desk/evidence';
import { WriteAnswer } from '@/components/desk/write-answer';
import { Bones, Button, Card, Pill, Problem } from '@/components/ui/basics';
import { Choice, Input, Select, Switch } from '@/components/ui/form';
import { Confirm, Dialog } from '@/components/ui/overlay';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useBot, useChange, useDesk, useWorkspace } from '@/lib/data';
import { bare, bytes, count, fullDate, KIND, LANGUAGE, may, shortDate } from '@/lib/format';
import type { SourceDetail, TeamAnswer } from '@/lib/types';

export default function SourcePage() {
  return (
    <Suspense>
      <Source />
    </Suspense>
  );
}

function Source() {
  const { desk, path } = useDesk();
  const { no } = useParams<{ no: string }>();
  const router = useRouter();
  const params = useSearchParams();
  const role = useWorkspace().data?.role;
  const found = useBot<SourceDetail>(`sources/${no}`);
  const page = Number(params.get('page')) || 1;
  const marked = (params.get('s') ?? '').split(',').filter(Boolean).map(Number);
  const [view, setView] = useState<'pages' | 'passages'>('pages');
  const [picked, setPicked] = useState<number>();

  const change = useChange({
    run: (body: object) => api(`${path}/sources/${no}`, 'PATCH', body),
    say: 'Saved',
  });
  const again = useChange({
    run: () => api(`${path}/sources/${no}/again`, 'POST'),
    say: 'It will be read again',
  });
  const remove = useChange({
    run: () => api(`${path}/sources/${no}`, 'DELETE'),
    done: () => router.push(`${desk}/knowledge`),
    say: 'Source removed',
  });
  const mute = useChange({
    run: (body: { sentence: number; outdated: boolean }) =>
      api(`${path}/sources/${no}/outdated`, 'POST', body),
    done: () => setPicked(undefined),
    say: (_, { outdated }) =>
      outdated ? 'The bot does not use this sentence any more' : 'The bot uses this sentence again',
  });

  if (found.error && !found.data) return <Problem error={found.error} />;
  if (!found.data) return <Bones rows={8} />;
  const s = found.data;
  if (s.kind === 'qa') return <Answers title={s.title} />;
  const admin = may(role, 'admin');
  const to = (p: number) => router.replace(`${desk}/knowledge/${no}?page=${p}`, { scroll: false });
  return (
    <div className="grid h-full grid-rows-[auto_minmax(0,1fr)]">
      <header className="flex flex-wrap items-center gap-3 border-b border-line bg-white px-4 py-2.5 md:px-6">
        <KindIcon kind={s.kind} size={24} />
        <div className="min-w-52 flex-1">
          <p className="text-sm text-soft">
            <Link href={`${desk}/knowledge`} className="hover:underline">
              Knowledge
            </Link>
          </p>
          <h1 className="truncate text-lg leading-tight font-semibold">{s.title}</h1>
        </div>
        <Choice
          label="View"
          value={view}
          onChange={setView}
          options={[
            { value: 'pages', text: 'Pages' },
            { value: 'passages', text: 'As the bot sees it' },
          ]}
        />
      </header>
      <div className="grid min-h-0 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_19rem] lg:overflow-hidden">
        <div className="flex min-h-0 flex-col bg-[#e9edf2]">
          {s.status !== 'ready' && s.sentences === 0 ? (
            <p className="p-8 text-soft">
              {s.status === 'failed'
                ? (s.note ?? 'This source could not be read.')
                : 'Sanad is reading this source.'}
            </p>
          ) : view === 'passages' ? (
            <Passages no={s.no} />
          ) : (
            <>
              <nav
                aria-label="Pages"
                className="flex items-center gap-2 border-b border-line bg-white px-3 py-1.5"
              >
                <Button
                  look="quiet"
                  size="icon"
                  aria-label="Page before"
                  disabled={page <= 1}
                  onClick={() => to(page - 1)}
                >
                  <IconChevronLeft size={18} />
                </Button>
                {s.kind === 'site' ? (
                  <Select
                    aria-label="Page"
                    value={page}
                    onChange={(e) => to(Number(e.target.value))}
                    className="max-w-96 min-w-0 flex-1"
                  >
                    {s.list.map((p) => (
                      <option key={p.no} value={p.no}>
                        {p.title || (p.url && bare(p.url))}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <span className="text-sm num">
                    Page {page} of {s.pages}
                  </span>
                )}
                <Button
                  look="quiet"
                  size="icon"
                  aria-label="Next page"
                  disabled={page >= s.pages}
                  onClick={() => to(page + 1)}
                >
                  <IconChevronRight size={18} />
                </Button>
              </nav>
              <div className="min-h-0 flex-1 thin-scroll overflow-y-auto">
                <div className="mx-auto max-w-4xl">
                  <MarkedPage
                    key={page}
                    src={s.no}
                    page={page}
                    sentences={picked ? [picked] : marked}
                    muted={s.muted}
                    onSentence={may(role, 'agent') ? setPicked : undefined}
                  />
                </div>
              </div>
            </>
          )}
        </div>
        <aside
          aria-label="About this source"
          className="grid thin-scroll content-start gap-6 overflow-y-auto border-l border-line bg-white p-5"
        >
          <dl className="grid grid-cols-[6rem_1fr] gap-x-3 gap-y-2">
            <Fact name="Type">{[KIND[s.kind], bytes(s.size)].filter(Boolean).join(', ')}</Fact>
            <Fact name="Language">{LANGUAGE[s.language]}</Fact>
            <Fact name="Inside">
              {count(s.sentences)} sentences in {count(s.passages)} passages
            </Fact>
            <Fact name="Read">{s.readAt ? fullDate(s.readAt) : 'Not yet'}</Fact>
            {s.version > 1 && <Fact name="Version">{s.version}</Fact>}
            {s.url && (
              <Fact name="Address">
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener"
                  className="break-all text-blue hover:underline"
                >
                  {bare(s.url)}
                </a>
              </Fact>
            )}
          </dl>
          {s.note && s.status === 'ready' && (
            <p className="rounded-md bg-amber-tint px-3 py-2 text-sm text-amber">{s.note}</p>
          )}
          {admin && (
            <>
              <Switch
                label="Visitors can open it"
                note={
                  s.openToVisitors
                    ? 'They see the page with the sentence marked.'
                    : 'The bot uses it, but does not name it.'
                }
                checked={s.openToVisitors}
                onChange={(openToVisitors) => change.mutate({ openToVisitors })}
              />
              <Rename key={s.title} title={s.title} onSave={(title) => change.mutate({ title })} />
              {s.kind === 'site' && (
                <label className="grid gap-1.5">
                  <span className="font-medium">Read it again</span>
                  <Select
                    value={s.refreshDays ?? ''}
                    onChange={(e) =>
                      change.mutate({ refreshDays: e.target.value ? Number(e.target.value) : null })
                    }
                  >
                    <option value="1">Every day</option>
                    <option value="7">Every week</option>
                    <option value="30">Every month</option>
                    <option value="">Only when I say so</option>
                  </Select>
                </label>
              )}
            </>
          )}
          {s.muted.length > 0 && (
            <p className="text-sm text-soft">
              {count(s.muted.length)} sentences are marked as outdated. Click one in the page to use
              it again.
            </p>
          )}
          <div className="grid gap-2">
            {s.fileName && (
              <a
                href={`/api${path}/sources/${s.no}/file`}
                className="flex items-center gap-2 text-blue hover:underline"
              >
                <IconDownload size={17} /> Download the file
              </a>
            )}
            {admin && (
              <>
                <button
                  type="button"
                  onClick={() => again.mutate()}
                  className="flex items-center gap-2 text-blue hover:underline"
                >
                  <IconRefresh size={17} /> Read it again now
                </button>
                <Confirm
                  title={`Remove “${s.title}”?`}
                  text="The bot forgets everything that is only written here. Old chats keep their answers."
                  action="Remove"
                  onYes={() => remove.mutate()}
                >
                  {(ask) => (
                    <button
                      type="button"
                      onClick={ask}
                      className="flex items-center gap-2 text-red hover:underline"
                    >
                      <IconTrash size={17} /> Remove this source
                    </button>
                  )}
                </Confirm>
              </>
            )}
          </div>
        </aside>
      </div>
      <Dialog
        open={picked !== undefined}
        onClose={() => setPicked(undefined)}
        title={
          picked && s.muted.includes(picked)
            ? 'Use this sentence again?'
            : 'Is this sentence outdated?'
        }
      >
        <p className="text-soft">
          {picked && s.muted.includes(picked)
            ? 'The bot may quote it again.'
            : 'The file stays as it is, but the bot does not use the sentence any more.'}
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button onClick={() => setPicked(undefined)}>Cancel</Button>
          <Button
            look="main"
            busy={mute.isPending}
            onClick={() =>
              picked && mute.mutate({ sentence: picked, outdated: !s.muted.includes(picked) })
            }
          >
            {picked && s.muted.includes(picked) ? 'Use it again' : 'It is outdated'}
          </Button>
        </div>
      </Dialog>
    </div>
  );
}

const Fact = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <>
    <dt className="text-soft">{name}</dt>
    <dd className="min-w-0">{children}</dd>
  </>
);

function Rename({ title, onSave }: { title: string; onSave: (title: string) => void }) {
  const [text, setText] = useState(title);
  return (
    <form
      className="grid gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(text);
      }}
    >
      <label htmlFor="source-title" className="font-medium">
        Title
      </label>
      <div className="flex gap-2">
        <Input
          id="source-title"
          value={text}
          onChange={(e) => setText(e.target.value)}
          required
          maxLength={200}
        />
        {text !== title && <Button type="submit">Save</Button>}
      </div>
    </form>
  );
}

interface Passage {
  ord: number;
  page: number;
  heading: string;
  text: string;
  words: number;
}

function Passages({ no }: { no: number }) {
  const found = useBot<Passage[]>(`sources/${no}/passages`);
  if (!found.data) return found.error ? <Problem error={found.error} /> : <Bones />;
  return (
    <div className="min-h-0 flex-1 thin-scroll overflow-y-auto p-4 md:p-6">
      <p className="mb-4 max-w-[68ch] text-soft">
        A source is cut into passages where its headings are. The search finds a passage; the marker
        then goes to the sentence inside it.
      </p>
      <ol className="grid max-w-4xl gap-3">
        {found.data.map((p) => (
          <li key={p.ord} className="rounded-lg border border-line bg-white px-4 py-3">
            <p className="flex gap-3 text-sm text-soft">
              <span className="min-w-0 flex-1 truncate">{p.heading}</span>
              <span className="num">
                page {p.page}, {p.words} words
              </span>
            </p>
            <p className="mt-1 whitespace-pre-wrap">{p.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Answers({ title }: { title: string }) {
  const { desk, path } = useDesk();
  const agent = may(useWorkspace().data?.role, 'agent');
  const found = useBot<TeamAnswer[]>('answers');
  const [editing, setEditing] = useState<TeamAnswer | 'new' | null>(null);
  const remove = useChange({
    run: (id: string) => api(`${path}/answers/${id}`, 'DELETE'),
    say: 'Answer removed',
  });
  return (
    <div className="mx-auto max-w-4xl p-4 md:px-7 md:py-6">
      <p className="text-sm text-soft">
        <Link href={`${desk}/knowledge`} className="hover:underline">
          Knowledge
        </Link>
      </p>
      <div className="mb-5 flex items-center gap-3">
        <h1 className="flex-1 text-xl font-semibold">{title}</h1>
        {agent && (
          <Button look="main" onClick={() => setEditing('new')}>
            Write an answer
          </Button>
        )}
      </div>
      {!found.data && <Bones />}
      <ul className="grid gap-3">
        {found.data?.map((a) => (
          <li key={a.id}>
            <Card className="p-4">
              <p className="font-semibold">{a.question}</p>
              <p className="mt-1 whitespace-pre-wrap">{a.answer}</p>
              <div className="mt-2 flex items-center gap-1 text-sm text-soft">
                <span className="flex-1">
                  {a.by ?? 'Somebody who left'}, {shortDate(a.updatedAt)}
                </span>
                {agent && (
                  <>
                    <Button size="sm" look="quiet" onClick={() => setEditing(a)}>
                      Change
                    </Button>
                    <Confirm
                      title="Remove this answer?"
                      text={a.question}
                      action="Remove"
                      onYes={() => remove.mutate(a.id)}
                    >
                      {(ask) => (
                        <Button size="sm" look="quiet" className={cn('text-red')} onClick={ask}>
                          Remove
                        </Button>
                      )}
                    </Confirm>
                  </>
                )}
              </div>
            </Card>
          </li>
        ))}
      </ul>
      {found.data?.length === 0 && <Pill>No answers yet</Pill>}
      <WriteAnswer
        key={editing === null || editing === 'new' ? 'new' : editing.id}
        open={editing !== null}
        onClose={() => setEditing(null)}
        old={editing === 'new' ? undefined : (editing ?? undefined)}
      />
    </div>
  );
}
