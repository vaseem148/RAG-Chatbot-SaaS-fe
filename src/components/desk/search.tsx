'use client';

import { IconFileText, IconMessage, IconMessageQuestion, IconSearch } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';
import { Dialog } from 'radix-ui';
import { useDeferredValue, useState } from 'react';
import { useBot, useDesk } from '@/lib/data';
import { cn } from '@/lib/cn';
import type { Hit } from '@/lib/types';

const TYPES = {
  source: { icon: IconFileText, text: 'Source' },
  conversation: { icon: IconMessage, text: 'Chat' },
  gap: { icon: IconMessageQuestion, text: 'Unanswered' },
};

const PAGES: [string, string][] = [
  ['Home', ''],
  ['Chats', '/chats'],
  ['Knowledge', '/knowledge'],
  ['Unanswered questions', '/gaps'],
  ['Conflicts between sources', '/conflicts'],
  ['Exam', '/exam'],
  ['Try the bot', '/try'],
  ['Reports', '/reports'],
  ['Widget and embed code', '/widget'],
  ['People', '/setup/people'],
  ['API keys', '/setup/keys'],
  ['Webhooks', '/setup/webhooks'],
  ['Plan', '/setup/plan'],
];

export function Search({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-rail/45" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed top-[10vh] left-1/2 z-50 w-[calc(100vw-2rem)] max-w-xl -translate-x-1/2 overflow-hidden rounded-lg bg-white shadow-float"
        >
          <Dialog.Title className="sr-only">Search</Dialog.Title>
          {open && <Inside onClose={onClose} />}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Inside({ onClose }: { onClose: () => void }) {
  const { desk } = useDesk();
  const router = useRouter();
  const [text, setText] = useState('');
  const [at, setAt] = useState(0);
  const q = useDeferredValue(text.trim());
  const found = useBot<Hit[]>(`find?q=${encodeURIComponent(q)}`, { enabled: q.length >= 2 });

  const rows = [
    ...PAGES.filter(([name]) => name.toLowerCase().includes(q.toLowerCase()))
      .slice(0, q ? 3 : 20)
      .map(([name, to]) => ({ key: to, icon: null, text: name, kind: 'Page', to: desk + to })),
    ...(q.length >= 2 ? (found.data ?? []) : []).map((hit) => ({
      key: `${hit.type}${hit.no}`,
      icon: TYPES[hit.type].icon,
      text: hit.text,
      kind: TYPES[hit.type].text,
      to:
        hit.type === 'source'
          ? `${desk}/knowledge/${hit.no}`
          : hit.type === 'gap'
            ? `${desk}/gaps?no=${hit.no}`
            : `${desk}/chats?id=${hit.id}`,
    })),
  ];
  const go = (to: string | undefined) => {
    if (!to) return;
    onClose();
    router.push(to);
  };
  return (
    <>
      <div className="flex items-center gap-3 border-b border-line px-4">
        <IconSearch size={19} className="text-faint" />
        <input
          autoFocus
          role="combobox"
          aria-expanded
          aria-controls="found"
          aria-activedescendant={rows[at] ? `found-${at}` : undefined}
          value={text}
          placeholder="Search chats, sources and questions"
          className="h-13 flex-1 bg-transparent text-lg outline-none placeholder:text-faint"
          onChange={(e) => {
            setText(e.target.value);
            setAt(0);
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') setAt((n) => Math.min(n + 1, rows.length - 1));
            else if (e.key === 'ArrowUp') setAt((n) => Math.max(n - 1, 0));
            else if (e.key === 'Enter') go(rows[at]?.to);
            else return;
            e.preventDefault();
          }}
        />
      </div>
      <ul id="found" role="listbox" className="max-h-[52vh] thin-scroll overflow-y-auto p-1.5">
        {rows.map((row, i) => (
          <li
            key={row.key}
            id={`found-${i}`}
            role="option"
            aria-selected={i === at}
            onMouseMove={() => setAt(i)}
            onClick={() => go(row.to)}
            className={cn(
              'flex cursor-pointer items-center gap-3 rounded-md px-3 py-2',
              i === at && 'bg-blue-tint',
            )}
          >
            {row.icon ? <row.icon size={18} stroke={1.6} className="shrink-0 text-soft" /> : null}
            <span className="flex-1 truncate">{row.text}</span>
            <span className="text-sm text-faint">{row.kind}</span>
          </li>
        ))}
        {rows.length === 0 && (
          <li className="px-3 py-6 text-center text-soft">
            {found.isFetching ? 'Searching' : `Nothing found for “${q}”.`}
          </li>
        )}
      </ul>
    </>
  );
}
