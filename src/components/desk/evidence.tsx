'use client';

import {
  IconExternalLink,
  IconFileSpreadsheet,
  IconFileText,
  IconFileTypePdf,
  IconMarkdown,
  IconMessage2Check,
  IconWorld,
  IconX,
} from '@tabler/icons-react';
import Link from 'next/link';
import { useEffect, useRef } from 'react';
import { Page as Sheet, linkToText } from '@shared/page';
import { WORDS } from '@shared/strings';
import type { Citation, PageView, SourceKind } from '@shared/types';
import { useBot, useDesk } from '@/lib/data';
import { Bone, Button, ButtonLink, Problem } from '../ui/basics';

/** The words around an answer in the desk. The answer itself is shown in the visitor's language. */
export const DESK_WORDS = { ...WORDS.en, closed: 'Closed source' };

const KINDS: Record<SourceKind, { icon: typeof IconWorld; colour: string }> = {
  pdf: { icon: IconFileTypePdf, colour: '#c5361d' },
  docx: { icon: IconFileText, colour: '#1b5fd0' },
  html: { icon: IconFileText, colour: '#536171' },
  txt: { icon: IconFileText, colour: '#536171' },
  md: { icon: IconMarkdown, colour: '#536171' },
  sheet: { icon: IconFileSpreadsheet, colour: '#177a50' },
  site: { icon: IconWorld, colour: '#0d7285' },
  qa: { icon: IconMessage2Check, colour: '#9a5b00' },
};

export function KindIcon({ kind, size = 20 }: { kind: SourceKind; size?: number }) {
  const { icon: Icon, colour } = KINDS[kind];
  return <Icon size={size} stroke={1.6} color={colour} className="shrink-0" aria-hidden />;
}

interface MarkedProps {
  src: number;
  page: number;
  sentences: number[];
  exact?: [number, number, number] | null;
  muted?: number[];
  onSentence?: (n: number) => void;
}

/** A page of a source with marked sentences. Scrolls to the first mark. */
export function MarkedPage({ src, page, sentences, exact, muted, onSentence }: MarkedProps) {
  const { path } = useDesk();
  const query = new URLSearchParams();
  if (sentences.length) query.set('s', sentences.join(','));
  if (exact) query.set('w', exact.join(','));
  const view = useBot<PageView>(`sources/${src}/pages/${page}?${query}`);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (view.data && sentences.length)
      box.current?.querySelector('[data-first]')?.scrollIntoView({ block: 'center' });
  }, [view.data, sentences.length]);
  if (view.error) return <Problem error={view.error} again={() => void view.refetch()} />;
  if (!view.data) return <Bone className="m-5 h-96" />;
  return (
    <div
      ref={box}
      className={view.data.picture ? 'p-4 md:p-5' : 'mx-auto max-w-[68ch] bg-white p-6 md:p-8'}
    >
      <Sheet
        page={view.data}
        picture={view.data.picture ? `/api${path}/sources/${src}/pages/${page}/picture` : undefined}
        alt={`Page ${page}`}
        marked={sentences}
        exact={exact}
        muted={muted}
        onSentence={onSentence}
      />
    </div>
  );
}

/** The document next to an answer. */
export function Evidence({ citation, onClose }: { citation: Citation; onClose: () => void }) {
  const { desk } = useDesk();
  return (
    <aside
      aria-label={`Source: ${citation.title}`}
      className="flex h-full min-h-0 flex-col bg-[#e9edf2]"
    >
      <header className="flex min-h-14 items-center gap-2.5 border-b border-line bg-white pr-2 pl-4">
        <KindIcon kind={citation.kind} />
        <div className="min-w-0 flex-1">
          <Link
            href={`${desk}/knowledge/${citation.src}?page=${citation.page}`}
            className="block truncate font-semibold hover:underline"
          >
            {citation.title}
          </Link>
          <p className="truncate text-sm text-soft">
            {citation.kind === 'pdf' && `Page ${citation.page}`}
            {citation.kind === 'pdf' && citation.heading && ', '}
            {citation.heading}
          </p>
        </div>
        {citation.url && (
          <ButtonLink
            look="quiet"
            size="icon"
            href={linkToText(citation.url, citation.quote)}
            target="_blank"
            aria-label="Open on the website"
          >
            <IconExternalLink size={18} />
          </ButtonLink>
        )}
        <Button look="quiet" size="icon" aria-label="Close the source" onClick={onClose}>
          <IconX size={18} />
        </Button>
      </header>
      <div className="min-h-0 flex-1 thin-scroll overflow-y-auto">
        <MarkedPage
          key={`${citation.src}/${citation.page}/${citation.s.join()}`}
          src={citation.src}
          page={citation.page}
          sentences={citation.s}
          exact={citation.w}
        />
      </div>
    </aside>
  );
}
