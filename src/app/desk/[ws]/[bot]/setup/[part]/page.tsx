'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Account,
  Behaviour,
  History,
  Keys,
  People,
  Plan,
  Webhooks,
  WorkspacePart,
} from '@/components/desk/setup';
import { Empty, Page } from '@/components/ui/basics';
import { useDesk } from '@/lib/data';

const PARTS: Record<string, { title: string; note?: string; part: () => React.ReactNode }> = {
  behaviour: { title: 'Behaviour', part: Behaviour },
  workspace: { title: 'Name and data', part: WorkspacePart },
  people: { title: 'People', part: People },
  plan: {
    title: 'Plan and usage',
    note: 'No payment is connected. You can switch plans to try the limits, nothing is charged.',
    part: Plan,
  },
  history: { title: 'History', part: History },
  keys: { title: 'API keys', part: Keys },
  webhooks: {
    title: 'Webhooks',
    note: 'Sanad calls your address. Each call is signed, and repeated for some hours when your side does not answer.',
    part: Webhooks,
  },
  account: { title: 'Name and password', part: Account },
};

export default function SetupPart() {
  const { desk } = useDesk();
  const { part } = useParams<{ part: string }>();
  const found = PARTS[part];
  if (!found) return <Empty title="There is no such page">Go back to Setup.</Empty>;
  const Part = found.part;
  return (
    <Page
      title={
        <>
          <Link href={`${desk}/setup`} className="font-normal text-soft hover:underline">
            Setup
          </Link>
          <span className="px-2 font-normal text-faint">/</span>
          {found.title}
        </>
      }
      note={found.note}
    >
      <Part />
    </Page>
  );
}
