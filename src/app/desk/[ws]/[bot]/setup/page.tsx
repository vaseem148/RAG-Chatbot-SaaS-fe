'use client';

import {
  IconAdjustments,
  IconBuilding,
  IconCreditCard,
  IconHistory,
  IconKey,
  IconUserCircle,
  IconUsers,
  IconWebhook,
} from '@tabler/icons-react';
import Link from 'next/link';
import { Page } from '@/components/ui/basics';
import { useDesk } from '@/lib/data';

const GROUPS = [
  {
    name: 'This bot',
    colour: '#1b5fd0',
    links: [
      {
        to: 'behaviour',
        icon: IconAdjustments,
        text: 'Behaviour',
        note: 'How sure it must be before it answers, its name, deleting it',
      },
    ],
  },
  {
    name: 'Workspace',
    colour: '#177a50',
    links: [
      {
        to: 'workspace',
        icon: IconBuilding,
        text: 'Name and data',
        note: 'Time zone, how long chats are kept',
      },
      {
        to: 'people',
        icon: IconUsers,
        text: 'People',
        note: 'Who works here and what they may do',
      },
      {
        to: 'plan',
        icon: IconCreditCard,
        text: 'Plan and usage',
        note: 'What is used and where the limits are',
      },
      { to: 'history', icon: IconHistory, text: 'History', note: 'Who changed what' },
    ],
  },
  {
    name: 'For developers',
    colour: '#c5361d',
    links: [
      { to: 'keys', icon: IconKey, text: 'API keys', note: 'Ask the bot from your own programs' },
      {
        to: 'webhooks',
        icon: IconWebhook,
        text: 'Webhooks',
        note: 'Get told when somebody waits or a question has no answer',
      },
    ],
  },
  {
    name: 'You',
    colour: '#9a5b00',
    links: [
      { to: 'account', icon: IconUserCircle, text: 'Name and password', note: 'Your own account' },
    ],
  },
];

export default function SetupPage() {
  const { desk } = useDesk();
  return (
    <Page title="Setup">
      <div className="grid gap-x-10 gap-y-9 md:grid-cols-2">
        {GROUPS.map((group) => (
          <section key={group.name}>
            <h2 className="border-b-2 pb-2 font-semibold" style={{ borderColor: group.colour }}>
              {group.name}
            </h2>
            <ul>
              {group.links.map(({ to, icon: Icon, text, note }) => (
                <li key={to} className="border-b border-line">
                  <Link
                    href={`${desk}/setup/${to}`}
                    className="group flex items-start gap-3.5 px-1 py-3.5"
                  >
                    <Icon size={24} stroke={1.5} color={group.colour} className="mt-0.5 shrink-0" />
                    <span>
                      <span className="font-medium group-hover:text-blue group-hover:underline">
                        {text}
                      </span>
                      <span className="block text-sm text-soft">{note}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Page>
  );
}
