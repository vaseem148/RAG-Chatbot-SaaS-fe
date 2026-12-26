'use client';

import {
  IconArrowLeft,
  IconDotsVertical,
  IconDownload,
  IconLock,
  IconRobot,
  IconSend2,
  IconTrash,
  IconUserCheck,
  IconX,
} from '@tabler/icons-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useDeferredValue, useEffect, useRef, useState } from 'react';
import { Evidence } from '@/components/desk/evidence';
import { MessageRow } from '@/components/desk/message';
import { StatusPill } from '@/components/desk/status';
import { TraceView } from '@/components/desk/trace';
import { Avatar, Bones, Button, Empty, Pill, Problem } from '@/components/ui/basics';
import { Input, Select } from '@/components/ui/form';
import { Confirm, Menu, MenuItem } from '@/components/ui/overlay';
import { api, download } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useBot, useChange, useDesk, useWorkspace } from '@/lib/data';
import { ago, bare, fullDate, LANGUAGE, may, plural } from '@/lib/format';
import type { Conversation, ConversationDetail, Conversations, DeskMessage } from '@/lib/types';

const SHOW = [
  ['all', 'All chats'],
  ['waiting', 'Waiting for a person'],
  ['mine', 'Mine'],
  ['unknown', 'Did not know something'],
  ['bad', 'Did not help'],
  ['closed', 'Closed'],
] as const;

export default function ChatsPage() {
  return (
    <Suspense>
      <Chats />
    </Suspense>
  );
}

function Chats() {
  const { desk, path } = useDesk();
  const router = useRouter();
  const params = useSearchParams();
  const show = params.get('show') ?? 'all';
  const id = params.get('id');
  const [q, setQ] = useState('');
  const [language, setLanguage] = useState('');
  const [pages, setPages] = useState<string[]>(['']);
  const search = useDeferredValue(q.trim());
  const query = `show=${show}&q=${encodeURIComponent(search)}${language && `&language=${language}`}`;
  const go = (change: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(change))
      if (value) next.set(key, value);
      else next.delete(key);
    router.replace(`${desk}/chats?${next}`, { scroll: false });
  };
  const again = () => setPages(['']);

  return (
    <div className="grid h-full md:grid-cols-[21rem_minmax(0,1fr)]">
      <section
        aria-label="Chats"
        className={cn(
          'flex min-h-0 flex-col border-r border-line bg-white',
          id && 'hidden md:flex',
        )}
      >
        <div className="grid gap-2 border-b border-line p-3">
          <div className="flex items-center gap-2">
            <Select
              aria-label="Which chats"
              value={show}
              className="flex-1 font-semibold"
              onChange={(e) => {
                again();
                go({ show: e.target.value === 'all' ? null : e.target.value });
              }}
            >
              {SHOW.map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </Select>
            <Menu
              trigger={
                <Button look="quiet" size="icon" aria-label="More">
                  <IconDotsVertical size={18} />
                </Button>
              }
            >
              {[30, 90, 365].map((days) => (
                <MenuItem
                  key={days}
                  icon={<IconDownload size={17} />}
                  onSelect={() => download(`/api${path}/conversations.csv?days=${days}`)}
                >
                  CSV of the last {days} days
                </MenuItem>
              ))}
            </Menu>
          </div>
          <div className="flex gap-2">
            <Input
              type="search"
              aria-label="Search in chats"
              placeholder="Search"
              value={q}
              onChange={(e) => {
                again();
                setQ(e.target.value);
              }}
            />
            <Select
              aria-label="Language"
              value={language}
              onChange={(e) => {
                again();
                setLanguage(e.target.value);
              }}
            >
              <option value="">Any language</option>
              {Object.entries(LANGUAGE).map(([code, name]) => (
                <option key={code} value={code}>
                  {name}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <div className="min-h-0 flex-1 thin-scroll overflow-y-auto">
          {pages.map((before, i) => (
            <List
              key={before}
              address={`conversations?${query}${before && `&before=${encodeURIComponent(before)}`}`}
              chosen={id}
              onChoose={(next) => go({ id: next })}
              onMore={i === pages.length - 1 ? (next) => setPages([...pages, next]) : undefined}
            />
          ))}
        </div>
      </section>
      <div className={cn('min-h-0 min-w-0', !id && 'hidden md:block')}>
        {id ? (
          <Conversation key={id} id={id} onBack={() => go({ id: null })} />
        ) : (
          <Empty title="Choose a chat">
            Answers, notes and the search behind each answer appear here.
          </Empty>
        )}
      </div>
    </div>
  );
}

function List({
  address,
  chosen,
  onChoose,
  onMore,
}: {
  address: string;
  chosen: string | null;
  onChoose: (id: string) => void;
  onMore?: (before: string) => void;
}) {
  const found = useBot<Conversations>(address);
  if (found.error) return <Problem error={found.error} again={() => void found.refetch()} />;
  if (!found.data) return <Bones rows={7} className="h-14" />;
  const { items, next } = found.data;
  if (!items.length && !address.includes('before='))
    return <Empty title="No chats here">Try another filter.</Empty>;
  return (
    <>
      <ul>
        {items.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              aria-current={c.id === chosen}
              onClick={() => onChoose(c.id)}
              className="grid w-full grid-cols-1 gap-0.5 border-b border-line px-3.5 py-2.5 text-left outline-offset-[-2px] hover:bg-wash aria-current:bg-blue-tint"
            >
              <span className="flex items-baseline gap-2">
                <span className={cn('min-w-0 flex-1 truncate', c.unread && 'font-semibold')}>
                  {c.subject}
                </span>
                {c.unread && <span className="size-2 rounded-full bg-blue" aria-label="unread" />}
                <span className="text-xs text-faint">{ago(c.lastAt)}</span>
              </span>
              <span className="truncate text-sm text-soft">{c.lastText}</span>
              <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-faint empty:hidden">
                <StatusPill status={c.status} person={c.person} />
                {c.unknowns > 0 && <Pill>Did not know</Pill>}
                {c.rating === -1 && <Pill tone="amber">Did not help</Pill>}
                {c.language !== 'en' && <Pill>{LANGUAGE[c.language]}</Pill>}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {next && onMore && (
        <p className="p-3 text-center">
          <Button size="sm" onClick={() => onMore(next)}>
            Older chats
          </Button>
        </p>
      )}
    </>
  );
}

type Side =
  { kind: 'source'; message: string; index: number } | { kind: 'trace'; message: string } | null;

function Conversation({ id, onBack }: { id: string; onBack: () => void }) {
  const { path } = useDesk();
  const role = useWorkspace().data?.role;
  const talk = useBot<ConversationDetail>(`conversations/${id}`);
  const [side, setSide] = useState<Side>(null);
  const end = useRef<HTMLDivElement>(null);
  const count = talk.data?.messages.length;
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [count]);

  const status = useChange({
    run: (next: 'person' | 'bot' | 'closed') =>
      api(`${path}/conversations/${id}/status`, 'POST', { status: next }),
  });
  const remove = useChange({
    run: () => api(`${path}/conversations/${id}`, 'DELETE'),
    done: onBack,
    say: 'Chat deleted',
  });

  if (talk.error && !talk.data)
    return <Problem error={talk.error} again={() => void talk.refetch()} />;
  if (!talk.data) return <Bones rows={6} />;
  const c = talk.data;
  const agent = may(role, 'agent');
  const source =
    side?.kind === 'source'
      ? c.messages.find((m) => m.id === side.message)?.citations[side.index]
      : undefined;
  const open = Boolean(source) || side?.kind === 'trace';

  return (
    <div
      className={cn(
        'grid h-full',
        open ? 'xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]' : 'xl:grid-cols-[minmax(0,1fr)_17rem]',
      )}
    >
      <section
        aria-label="Conversation"
        className={cn('flex min-h-0 min-w-0 flex-col', open && 'hidden xl:flex')}
      >
        <header className="flex min-h-14 flex-wrap items-center gap-2 border-b border-line bg-white px-3 py-2 md:px-5">
          <Button
            look="quiet"
            size="icon"
            aria-label="Back to the list"
            className="-ml-2 md:hidden"
            onClick={onBack}
          >
            <IconArrowLeft size={19} />
          </Button>
          <div className="min-w-32 flex-1">
            <h1 className="truncate font-semibold">{c.name || `Visitor ${c.no}`}</h1>
            <p className="text-sm text-soft">
              {c.visitorHere ? 'Has the chat open now' : `Last seen ${ago(c.lastAt)}`}
            </p>
          </div>
          <StatusPill status={c.status} person={c.person} />
          {agent && c.channel === 'widget' && c.status !== 'person' && (
            <Button
              size="sm"
              look={c.status === 'waiting' ? 'main' : 'plain'}
              busy={status.isPending}
              onClick={() => status.mutate('person')}
            >
              <IconUserCheck size={16} /> Take over
            </Button>
          )}
          {agent && c.status === 'person' && (
            <Button size="sm" busy={status.isPending} onClick={() => status.mutate('bot')}>
              <IconRobot size={16} /> Give back to the bot
            </Button>
          )}
          {agent && (
            <Confirm
              title="Delete this chat?"
              text="The questions and answers are gone for good, also from the reports."
              action="Delete"
              onYes={() => remove.mutate()}
            >
              {(ask) => (
                <Menu
                  trigger={
                    <Button look="quiet" size="icon" aria-label="More">
                      <IconDotsVertical size={18} />
                    </Button>
                  }
                >
                  {c.status !== 'closed' && (
                    <MenuItem
                      icon={<IconLock size={17} />}
                      onSelect={() => status.mutate('closed')}
                    >
                      Close the chat
                    </MenuItem>
                  )}
                  {may(role, 'admin') && (
                    <MenuItem danger icon={<IconTrash size={17} />} onSelect={ask}>
                      Delete
                    </MenuItem>
                  )}
                </Menu>
              )}
            </Confirm>
          )}
        </header>
        <div className="min-h-0 flex-1 thin-scroll overflow-y-auto">
          <div className="mx-auto grid max-w-3xl gap-4 px-3 py-5 md:px-5">
            {c.messages.map((m) => (
              <MessageRow
                key={m.id}
                message={m}
                active={side?.kind === 'source' && side.message === m.id ? side.index : null}
                onOpen={(index) => setSide({ kind: 'source', message: m.id, index })}
                traced={side?.kind === 'trace' && side.message === m.id}
                onTrace={() =>
                  setSide(
                    side?.kind === 'trace' && side.message === m.id
                      ? null
                      : { kind: 'trace', message: m.id },
                  )
                }
              />
            ))}
            <div ref={end} />
          </div>
        </div>
        {agent && c.channel === 'widget' && <Reply id={id} status={c.status} />}
      </section>

      {source && <Evidence citation={source} onClose={() => setSide(null)} />}
      {side?.kind === 'trace' && (
        <aside
          aria-label="How the answer was found"
          className="flex min-h-0 flex-col border-l border-line bg-white"
        >
          <header className="flex min-h-14 items-center border-b border-line pr-2 pl-5">
            <h2 className="flex-1 font-semibold">How it was found</h2>
            <Button look="quiet" size="icon" aria-label="Close" onClick={() => setSide(null)}>
              <IconX size={18} />
            </Button>
          </header>
          <div className="min-h-0 thin-scroll overflow-y-auto">
            <TraceView key={side.message} message={side.message} />
          </div>
        </aside>
      )}
      {!open && <Facts talk={c} />}
    </div>
  );
}

function Facts({ talk }: { talk: ConversationDetail }) {
  const rows: [string, React.ReactNode][] = [
    [
      'Email',
      talk.email && (
        <a className="text-blue hover:underline" href={`mailto:${talk.email}`}>
          {talk.email}
        </a>
      ),
    ],
    ['Language', LANGUAGE[talk.language]],
    ['Began', fullDate(talk.createdAt)],
    ['On the page', talk.pageUrl && bare(talk.pageUrl)],
    [
      'Questions',
      `${talk.questions}${talk.unknowns ? `, ${talk.unknowns} without an answer` : ''}`,
    ],
    ['Before', talk.earlier ? plural(talk.earlier, 'earlier chat') : 'First chat'],
  ];
  return (
    <aside
      aria-label="About the visitor"
      className="hidden border-l border-line bg-white p-5 xl:block"
    >
      <div className="mb-5 flex items-center gap-3">
        <Avatar name={talk.name || 'Visitor'} size={38} />
        <div className="min-w-0">
          <p className="truncate font-semibold">{talk.name || `Visitor ${talk.no}`}</p>
          <p className="text-sm text-soft">Chat {talk.no}</p>
        </div>
      </div>
      <dl className="grid gap-3.5">
        {rows.map(([name, value]) =>
          value ? (
            <div key={name}>
              <dt className="text-sm text-soft">{name}</dt>
              <dd className="break-words">{value}</dd>
            </div>
          ) : null,
        )}
      </dl>
    </aside>
  );
}

function Reply({ id, status }: { id: string; status: Conversation['status'] }) {
  const { path } = useDesk();
  const [text, setText] = useState('');
  const [note, setNote] = useState(false);
  const send = useChange({
    run: () => api<DeskMessage>(`${path}/conversations/${id}/messages`, 'POST', { text, note }),
    done: () => setText(''),
  });
  const go = () => text.trim() && !send.isPending && send.mutate();
  return (
    <form
      className={cn('border-t border-line px-3 py-3 md:px-5', note ? 'bg-wash' : 'bg-white')}
      onSubmit={(e) => {
        e.preventDefault();
        go();
      }}
    >
      <div className="mx-auto max-w-3xl">
        <div role="tablist" className="mb-2 flex gap-4 text-sm">
          {[false, true].map((value) => (
            <button
              key={String(value)}
              type="button"
              role="tab"
              aria-selected={note === value}
              onClick={() => setNote(value)}
              className="border-b-2 border-transparent pb-1 text-soft aria-selected:border-blue aria-selected:font-medium aria-selected:text-ink"
            >
              {value ? 'Note for the team' : 'Reply'}
            </button>
          ))}
          {!note && status !== 'person' && (
            <span className="ml-auto text-faint">The bot goes quiet when you reply</span>
          )}
        </div>
        <div className="flex items-end gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                go();
              }
            }}
            aria-label={note ? 'Note' : 'Reply'}
            placeholder={note ? 'Only your team sees this' : 'Write to the visitor'}
            rows={1}
            maxLength={4000}
            className="field-sizing-content max-h-40 min-h-9 flex-1 resize-none rounded-md border border-edge bg-white px-3 py-1.5 focus:border-blue focus:outline-2 focus:outline-offset-0 focus:outline-blue/25"
          />
          <Button type="submit" look="main" busy={send.isPending} disabled={!text.trim()}>
            <IconSend2 size={17} /> {note ? 'Save' : 'Send'}
          </Button>
        </div>
      </div>
    </form>
  );
}
