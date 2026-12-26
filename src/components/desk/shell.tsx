'use client';

import {
  IconArrowsDiff,
  IconBooks,
  IconChartBar,
  IconChecklist,
  IconChevronDown,
  IconHome,
  IconLogout,
  IconMessages,
  IconMessageQuestion,
  IconPlus,
  IconSearch,
  IconSettings,
  IconTestPipe,
  IconWorld,
} from '@tabler/icons-react';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ClosedLink } from '@shared/icons';
import { api, ApiError } from '@/lib/api';
import { useDesk, useLive, useMe, useNow, useWorkspace, type Line } from '@/lib/data';
import { cn } from '@/lib/cn';
import { may, waited } from '@/lib/format';
import { Avatar, Bones, Button, ButtonLink, Empty, Problem } from '../ui/basics';
import { Menu, MenuItem, MenuLine } from '../ui/overlay';
import { Tip } from '../ui/tooltip';
import { NewBot } from './new-bot';
import { Search } from './search';

export function Shell({ children }: { children: React.ReactNode }) {
  const { bot } = useDesk();
  const workspace = useWorkspace();
  const router = useRouter();
  const signedOut = workspace.error instanceof ApiError && workspace.error.status === 401;
  useEffect(() => {
    if (signedOut) router.replace('/sign-in');
  }, [signedOut, router]);

  if (workspace.error && !workspace.data) {
    if (signedOut) return null;
    if (
      workspace.error instanceof ApiError &&
      workspace.error.status < 500 &&
      workspace.error.status
    ) {
      return (
        <Empty title="This workspace is not here">
          It was deleted, or your account does not belong to it. Demo workspaces are deleted after a
          day.
          <p className="mt-4">
            <ButtonLink href="/" look="main">
              Back to the start
            </ButtonLink>
          </p>
        </Empty>
      );
    }
    return <Problem error={workspace.error} again={() => void workspace.refetch()} />;
  }
  if (!workspace.data) return <Bones />;
  if (!workspace.data.bots.some((b) => b.id === bot)) {
    return (
      <Empty title="This bot is not here">
        <NewBotOrFirst />
      </Empty>
    );
  }
  return <Frame>{children}</Frame>;
}

function NewBotOrFirst() {
  const { data } = useWorkspace();
  const [open, setOpen] = useState(false);
  const first = data?.bots[0];
  return (
    <div className="mt-4">
      {first ? (
        <ButtonLink look="main" href={`/desk/${data.id}/${first.id}`}>
          Open {first.name}
        </ButtonLink>
      ) : (
        <Button look="main" onClick={() => setOpen(true)}>
          Make a bot
        </Button>
      )}
      <NewBot open={open} onClose={() => setOpen(false)} />
    </div>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  const line = useLive((event) => {
    if (event.type === 'conversation' && event.status === 'waiting')
      toast('A visitor asks for a person.');
  });
  return (
    <div className="grid h-dvh grid-cols-1 grid-rows-[3.5rem_minmax(0,1fr)_auto] md:grid-cols-[5rem_minmax(0,1fr)] md:grid-rows-[3.5rem_minmax(0,1fr)]">
      <Rail />
      <TopBar line={line} />
      <main className="min-h-0 min-w-0 overflow-y-auto">{children}</main>
    </div>
  );
}

function Rail() {
  const { desk, bot } = useDesk();
  const { data } = useWorkspace();
  const path = usePathname();
  const now = data?.bots.find((b) => b.id === bot);
  const items = [
    { to: '', text: 'Home', icon: IconHome },
    {
      to: '/chats',
      text: 'Chats',
      icon: IconMessages,
      badge: now?.unread,
      urgent: Boolean(now?.waiting),
    },
    { to: '/knowledge', text: 'Knowledge', icon: IconBooks },
    { to: '/gaps', text: 'Unanswered', icon: IconMessageQuestion, badge: now?.gaps },
    { to: '/conflicts', text: 'Conflicts', icon: IconArrowsDiff, badge: now?.conflicts },
    { to: '/exam', text: 'Exam', icon: IconChecklist },
    { to: '/try', text: 'Try it', icon: IconTestPipe },
    { to: '/reports', text: 'Reports', icon: IconChartBar },
    { to: '/widget', text: 'Widget', icon: IconWorld },
    { to: '/setup', text: 'Setup', icon: IconSettings },
  ];
  return (
    <nav
      aria-label="Desk"
      className="row-start-3 flex thin-scroll overflow-x-auto bg-rail text-[#b9c6d8] md:row-span-2 md:row-start-1 md:flex-col md:overflow-x-hidden md:overflow-y-auto"
    >
      <Link
        href={desk}
        aria-label="Sanad, home"
        className="hidden h-14 shrink-0 place-items-center text-white md:grid"
      >
        <ClosedLink size={30} />
      </Link>
      {items.map(({ to, text, icon: Icon, badge, urgent }) => {
        const here = to ? path.startsWith(desk + to) : path === desk;
        return (
          <Link
            key={to}
            href={desk + to}
            aria-current={here ? 'page' : undefined}
            className={cn(
              'relative grid min-w-18 shrink-0 justify-items-center gap-1 px-1 py-2.5 text-xs outline-offset-[-3px] hover:text-white focus-visible:outline-white md:last:mt-auto',
              here && 'bg-rail-on text-white',
            )}
          >
            <Icon size={22} stroke={1.5} />
            {text}
            {Boolean(badge) && (
              <span
                className={cn(
                  'absolute top-1 left-1/2 ml-1.5 min-w-5 rounded-full border-2 border-rail px-1 text-center text-[0.6875rem] leading-4 font-semibold num',
                  urgent ? 'bg-[#e5533a] text-white' : 'bg-[#d3dfef] text-rail',
                )}
              >
                {badge! > 99 ? '99+' : badge}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

const LINE: Record<Line, { text: string; dot: string }> = {
  live: { text: 'Live: changes appear by themselves', dot: 'bg-[#2fa36f]' },
  connecting: { text: 'Connecting', dot: 'bg-edge' },
  broken: { text: 'The live line is broken. Trying again.', dot: 'bg-[#e5533a]' },
};

function TopBar({ line }: { line: Line }) {
  const { ws, bot, desk } = useDesk();
  const { data } = useWorkspace();
  const { data: me } = useMe();
  const router = useRouter();
  const client = useQueryClient();
  const now = useNow();
  const [searching, setSearching] = useState(false);
  const [making, setMaking] = useState(false);
  const current = data?.bots.find((b) => b.id === bot);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearching(true);
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  return (
    <header className="flex min-w-0 items-center gap-2 border-b border-line bg-white px-3 md:px-5">
      <Menu
        align="start"
        trigger={
          <button
            type="button"
            className="flex min-w-0 items-center gap-2 rounded-md px-2 py-1 text-left hover:bg-wash"
          >
            <span className="grid min-w-0 leading-tight">
              <span className="truncate font-semibold">{current?.name}</span>
              <span className="truncate text-xs text-soft">{data?.name}</span>
            </span>
            <IconChevronDown size={16} className="shrink-0 text-faint" />
          </button>
        }
      >
        {data?.bots.map((b) => (
          <MenuItem
            key={b.id}
            onSelect={() => router.push(`/desk/${ws}/${b.id}`)}
            note={`${b.purpose === 'internal' ? 'For the team only' : 'On your website'}, ${b.sources} sources`}
          >
            <span className={cn(b.id === bot && 'font-semibold')}>{b.name}</span>
          </MenuItem>
        ))}
        {may(data?.role, 'admin') && (
          <MenuItem onSelect={() => setMaking(true)} icon={<IconPlus size={17} />}>
            New bot
          </MenuItem>
        )}
        {me && me.workspaces.length > 1 && <MenuLine />}
        {me?.workspaces
          .filter((w) => w.id !== ws)
          .map((w) => (
            <MenuItem
              key={w.id}
              note="Another workspace"
              onSelect={() =>
                void api<{ bots: { id: string }[] }>(`/ws/${w.id}`).then((next) =>
                  router.push(`/desk/${w.id}/${next.bots[0]?.id ?? 'new'}`),
                )
              }
            >
              {w.name}
            </MenuItem>
          ))}
      </Menu>

      <button
        type="button"
        onClick={() => setSearching(true)}
        className="ml-auto flex h-9 items-center gap-2 rounded-md border border-line bg-wash px-2.5 text-soft hover:border-edge md:mx-auto md:w-full md:max-w-md"
      >
        <IconSearch size={17} />
        <span className="hidden md:inline">Search chats, sources and questions</span>
        <kbd className="ml-auto hidden rounded-sm border border-line bg-white px-1.5 font-sans text-xs md:inline">
          Ctrl K
        </kbd>
      </button>

      {data?.expiresAt && (
        <Tip
          side="bottom"
          text="Your own copy of a made-up company. Change what you like, nobody else sees it."
        >
          <span tabIndex={0} className="hidden text-sm whitespace-nowrap text-soft lg:inline">
            Demo,{' '}
            {waited(new Date(2 * now - new Date(data.expiresAt).getTime()).toISOString(), now)} left
          </span>
        </Tip>
      )}
      <Tip side="bottom" text={LINE[line].text}>
        <span
          tabIndex={0}
          role="status"
          aria-label={LINE[line].text}
          className="grid size-7 shrink-0 place-items-center"
        >
          <span className={cn('size-2 rounded-full', LINE[line].dot)} />
        </span>
      </Tip>
      <Menu
        trigger={
          <button type="button" aria-label="Your account" className="shrink-0 rounded-full">
            <Avatar name={me?.account?.name ?? ''} size={32} />
          </button>
        }
      >
        <div className="px-2.5 py-1.5">
          <p className="font-medium">{me?.account?.name}</p>
          <p className="max-w-64 truncate text-sm text-soft">{me?.account?.email}</p>
        </div>
        <MenuLine />
        <MenuItem
          icon={<IconSettings size={17} />}
          onSelect={() => router.push(`${desk}/setup/account`)}
        >
          Name and password
        </MenuItem>
        <MenuItem
          icon={<IconLogout size={17} />}
          onSelect={() =>
            void api('/auth/sign-out', 'POST').then(() => {
              client.clear();
              router.push('/');
            })
          }
        >
          Sign out
        </MenuItem>
      </Menu>
      <Search open={searching} onClose={() => setSearching(false)} />
      <NewBot open={making} onClose={() => setMaking(false)} />
    </header>
  );
}
