'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import { useChange, useDesk } from '@/lib/data';
import { cn } from '@/lib/cn';
import { Button } from '../ui/basics';
import { Field, Input } from '../ui/form';
import { Dialog } from '../ui/overlay';

const PURPOSES = [
  { value: 'public', title: 'For visitors', text: 'Runs as a chat on your website.' },
  {
    value: 'internal',
    title: 'For the team',
    text: 'Answers only here in the desk, for example from a staff handbook.',
  },
] as const;

export function NewBot({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { ws, wsPath } = useDesk();
  const router = useRouter();
  const [name, setName] = useState('');
  const [purpose, setPurpose] = useState<'public' | 'internal'>('public');
  const make = useChange({
    run: () => api<{ id: string }>(`${wsPath}/bots`, 'POST', { name, purpose }),
    done: ({ id }) => {
      onClose();
      router.push(`/desk/${ws}/${id}/knowledge`);
    },
  });
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="New bot"
      note="Each bot has its own sources, chats and exam."
    >
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          make.mutate();
        }}
      >
        <Field label="Name">
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={80}
            placeholder="Customer help"
          />
        </Field>
        <div role="radiogroup" aria-label="Who it is for" className="grid gap-2 sm:grid-cols-2">
          {PURPOSES.map((p) => (
            <button
              key={p.value}
              type="button"
              role="radio"
              aria-checked={purpose === p.value}
              onClick={() => setPurpose(p.value)}
              className={cn(
                'rounded-md border px-3.5 py-3 text-left',
                purpose === p.value ? 'border-blue bg-blue-tint' : 'border-edge hover:border-faint',
              )}
            >
              <b className="font-semibold">{p.title}</b>
              <span className="block text-sm text-soft">{p.text}</span>
            </button>
          ))}
        </div>
        <Button type="submit" look="main" busy={make.isPending} className="justify-self-end">
          Make the bot
        </Button>
      </form>
    </Dialog>
  );
}
