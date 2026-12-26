'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { api, ApiError, textOf } from './api';
import type { Me, Workspace } from './types';

/** Where we are: the workspace and the bot of the address, and the start of their API paths. */
export function useDesk() {
  const { ws, bot } = useParams<{ ws: string; bot: string }>();
  return {
    ws,
    bot,
    desk: `/desk/${ws}/${bot}`,
    wsPath: `/ws/${ws}`,
    path: `/ws/${ws}/bots/${bot}`,
  };
}

export const useMe = () =>
  useQuery({ queryKey: ['me'], queryFn: () => api<Me>('/me'), staleTime: 60_000 });

export function useWorkspace() {
  const { ws, wsPath } = useDesk();
  return useQuery({ queryKey: ['ws', ws], queryFn: () => api<Workspace>(wsPath) });
}

/** Data of this bot. The key is the address, so that live events can say which addresses are old. */
export function useBot<T>(address: string, options: { enabled?: boolean; every?: number } = {}) {
  const { bot, path } = useDesk();
  return useQuery({
    queryKey: ['bot', bot, address],
    queryFn: () => api<T>(address ? `${path}/${address}` : path),
    enabled: options.enabled,
    refetchInterval: options.every,
    placeholderData: keepPreviousData,
  });
}

/** Data of the workspace: people, keys, webhooks. */
export function useShared<T>(address: string) {
  const { ws, wsPath } = useDesk();
  return useQuery({
    queryKey: ['shared', ws, address],
    queryFn: () => api<T>(`${wsPath}/${address}`),
  });
}

interface Change<In, Out> {
  run: (input: In) => Promise<Out>;
  done?: (out: Out, input: In) => void;
  /** Shown when it worked. */
  say?: string | ((out: Out, input: In) => string);
}

/** Change something. Problems become a message, and everything on the screen is read again. */
export function useChange<In = void, Out = unknown>({ run, done, say }: Change<In, Out>) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: run,
    onSuccess: (out, input) => {
      if (say) toast.success(typeof say === 'function' ? say(out, input) : say);
      done?.(out, input);
      return refresh(client);
    },
    onError: (error) => toast.error(textOf(error)),
  });
}

const refresh = (client: QueryClient) =>
  client.invalidateQueries({
    predicate: ({ queryKey }) => queryKey[0] !== 'me' && queryKey[0] !== 'page',
  });

type LiveEvent = { type: string; bot?: string; [more: string]: unknown };

/** Which parts of the screen are old after an event. */
const TOUCHES: Record<string, string[]> = {
  message: ['conversations', 'home'],
  conversation: ['conversations', 'home'],
  source: ['sources', 'home'],
  gap: ['gaps', 'home'],
  conflicts: ['conflicts', 'home'],
  exam: ['exam', 'home'],
};

export type Line = 'connecting' | 'live' | 'broken';

/** One stream for the whole desk. It only says what has changed; the data is read again by its owner. */
export function useLive(onEvent?: (event: LiveEvent) => void): Line {
  const { ws, wsPath } = useDesk();
  const client = useQueryClient();
  const [line, setLine] = useState<Line>('connecting');
  useEffect(() => {
    const stream = new EventSource(`/api${wsPath}/live`);
    let timer: ReturnType<typeof setTimeout> | undefined;
    const old = new Set<string>();
    const flush = () => {
      timer = undefined;
      const parts = [...old];
      old.clear();
      void client.invalidateQueries({ predicate: ({ queryKey }) => isOld(queryKey, ws, parts) });
    };
    let first = true;
    stream.addEventListener('ready', () => {
      setLine('live');
      // After a break something may have happened that nobody told us.
      if (!first) void refresh(client);
      first = false;
    });
    stream.addEventListener('event', (message) => {
      const event = JSON.parse((message as MessageEvent<string>).data) as LiveEvent;
      onEvent?.(event);
      for (const part of TOUCHES[event.type] ?? [
        'conversations',
        'sources',
        'gaps',
        'conflicts',
        'exam',
        'home',
      ])
        old.add(part);
      // A busy minute brings many events: read at most twice a second.
      timer ??= setTimeout(flush, 500);
    });
    stream.onerror = () => setLine('broken');
    return () => {
      clearTimeout(timer);
      stream.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the listener may change without a new stream
  }, [ws, wsPath, client]);
  return line;
}

function isOld(key: QueryKey, ws: string, parts: string[]): boolean {
  if (key[0] === 'ws') return key[1] === ws;
  return key[0] === 'bot' && parts.some((part) => String(key[2]).startsWith(part));
}

export const isGone = (error: unknown) =>
  error instanceof ApiError && [401, 403, 404].includes(error.status);

/** The time, ticking, for "waiting for 4 minutes". */
export function useNow(every = 30_000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), every);
    return () => clearInterval(timer);
  }, [every]);
  return now;
}
