'use client';

import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Bones, Problem } from '@/components/ui/basics';
import { api } from '@/lib/api';
import type { Me, Workspace } from '@/lib/types';

/** Finds the first workspace and its first bot, and goes there. */
export default function Desk() {
  const router = useRouter();
  const start = useQuery({
    queryKey: ['start'],
    staleTime: 0,
    queryFn: async () => {
      const me = await api<Me>('/me');
      if (!me.account) return '/sign-in';
      const first = me.workspaces[0];
      if (!first) return '/sign-up';
      const workspace = await api<Workspace>(`/ws/${first.id}`);
      return workspace.bots[0]
        ? `/desk/${first.id}/${workspace.bots[0].id}`
        : `/desk/${first.id}/new`;
    },
  });
  useEffect(() => {
    if (start.data) router.replace(start.data);
  }, [start.data, router]);
  return start.error ? (
    <Problem error={start.error} again={() => void start.refetch()} />
  ) : (
    <Bones />
  );
}
