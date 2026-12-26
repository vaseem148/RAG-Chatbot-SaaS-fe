'use client';

import { IconArrowRight, IconExternalLink } from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import { Answer } from '@shared/answer';
import { OpenLink } from '@shared/icons';
import { linkToText, Page as Sheet } from '@shared/page';
import { readEvents } from '@shared/stream';
import type { Citation, CitedPage, Language, Message, Outcome, Part } from '@shared/types';
import { KindIcon, DESK_WORDS } from '@/components/desk/evidence';
import { Button } from '@/components/ui/basics';
import { cn } from '@/lib/cn';
import recorded from './answers.json';

interface Kept {
  question: string;
  language: Language;
  outcome: Outcome | null;
  parts: Part[];
  citations: Citation[];
  pages: ((CitedPage & { src?: string }) | null)[];
}

const KEPT = recorded as unknown as Kept[];
const API = '/api/w/pk_kuruvi_demo';

/** Asks the public demo bot, and fetches the pages it cites. */
async function askLive(question: string): Promise<Kept> {
  const response = await fetch(`${API}/ask`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ question, page: location.href }),
  });
  if (!response.ok) {
    const problem = (await response.json().catch(() => null)) as {
      error?: { message: string };
    } | null;
    throw new Error(problem?.error?.message ?? 'The demo does not answer right now.');
  }
  let talk = { id: '', visitor: '' };
  let said: Message | undefined;
  await readEvents(response, (name, data: never) => {
    if (name === 'conversation') talk = data;
    if (name === 'message' && (data as Message).role === 'bot') said = data;
    if (name === 'error') throw new Error((data as { message: string }).message);
  });
  if (!said) throw new Error('The answer was cut off. Please ask again.');
  const answer = said;
  const headers = { 'X-Sanad-Visitor': talk.visitor };
  const pages = await Promise.all(
    answer.citations.map(async (citation, index) => {
      if (!citation.open) return null;
      const at = `${API}/conversations/${talk.id}/messages/${answer.id}/sources/${index}`;
      const found = await fetch(at, { headers });
      if (!found.ok) return null;
      const page = (await found.json()) as CitedPage;
      const picture = page.picture ? await fetch(`${at}/picture`, { headers }) : null;
      return { ...page, src: picture?.ok ? URL.createObjectURL(await picture.blob()) : undefined };
    }),
  );
  return {
    question,
    language: answer.language,
    outcome: answer.outcome,
    parts: answer.parts,
    citations: answer.citations,
    pages,
  };
}

export function Bench() {
  const [shown, setShown] = useState(KEPT[0]!);
  const [open, setOpen] = useState(0);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const paper = useRef<HTMLDivElement>(null);

  const show = (next: Kept) => {
    setShown(next);
    setOpen(0);
    setProblem('');
  };
  const ask = async () => {
    setBusy(true);
    setProblem('');
    try {
      show(await askLive(text.trim()));
    } catch (error) {
      setProblem(error instanceof Error ? error.message : 'The demo does not answer right now.');
    } finally {
      setBusy(false);
    }
  };

  const page = shown.pages[open];
  const citation = shown.citations[open];
  const unknown = shown.outcome === 'unknown';
  useEffect(() => {
    const box = paper.current;
    const mark = box?.querySelector<HTMLElement>('[data-first]');
    if (!box) return;
    // Only the paper scrolls, never the page around it.
    box.scrollTop = mark
      ? box.scrollTop +
        mark.getBoundingClientRect().top -
        box.getBoundingClientRect().top -
        box.clientHeight * 0.4
      : 0;
  }, [shown, open]);

  return (
    <div className="overflow-hidden rounded-lg border border-edge bg-white lg:grid lg:h-[33rem] lg:grid-cols-[17rem_minmax(0,1fr)_minmax(0,1.15fr)] lg:grid-rows-[minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col border-line max-lg:border-b lg:border-r">
        <p className="px-4 pt-3.5 pb-1 text-sm text-soft">Questions to a fibre provider</p>
        <ul className="flex thin-scroll gap-1 overflow-x-auto px-2 pb-2 lg:grid lg:overflow-visible">
          {KEPT.map((k) => (
            <li key={k.question} className="shrink-0">
              <button
                type="button"
                dir="auto"
                aria-pressed={shown === k}
                onClick={() => show(k)}
                className="w-full rounded-md px-2.5 py-2 text-left hover:bg-page aria-pressed:bg-rail aria-pressed:text-white rtl:text-right"
              >
                {k.question}
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mt-auto grid gap-2 border-t border-line p-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (text.trim() && !busy) void ask();
          }}
        >
          <label htmlFor="own" className="text-sm text-soft">
            Your own question, answered live
          </label>
          <div className="flex gap-2">
            <input
              id="own"
              value={text}
              maxLength={500}
              onChange={(e) => setText(e.target.value)}
              placeholder="Can I pause my line?"
              className="h-9 min-w-0 flex-1 rounded-md border border-edge px-3 focus:border-blue focus:outline-2 focus:outline-offset-0 focus:outline-blue/25"
            />
            <Button
              type="submit"
              look="main"
              size="icon"
              busy={busy}
              disabled={!text.trim()}
              aria-label="Ask"
            >
              {!busy && <IconArrowRight size={18} />}
            </Button>
          </div>
          {problem && (
            <p role="alert" className="text-sm text-red">
              {problem}
            </p>
          )}
        </form>
      </div>

      <div
        aria-live="polite"
        dir={shown.language === 'ar' ? 'rtl' : undefined}
        className={cn(
          'min-w-0 thin-scroll overflow-y-auto p-5 max-lg:border-b max-lg:border-line md:p-6',
          busy && 'opacity-50',
        )}
      >
        <p className="mb-4 text-lg font-semibold">{shown.question}</p>
        <div className={cn(unknown && 'rounded-lg border border-dashed border-faint p-4')}>
          {unknown && <OpenLink size={24} className="mb-1.5 text-soft" />}
          <Answer
            parts={shown.parts}
            citations={shown.citations}
            words={DESK_WORDS}
            active={open}
            onOpen={setOpen}
          />
        </div>
        {unknown && (
          <p className="mt-4 text-sm text-soft">
            Now it stands on the team’s list of unanswered questions. When somebody writes the
            answer, the bot knows it.
          </p>
        )}
      </div>

      <div className="flex min-w-0 flex-col bg-[#e9edf2] max-lg:h-96 lg:border-l lg:border-line">
        {page && citation ? (
          <>
            <div className="flex h-12 shrink-0 items-center gap-2.5 border-b border-line bg-white px-4">
              <KindIcon kind={citation.kind} />
              <p className="min-w-0 flex-1 truncate font-medium">
                {citation.title}
                {citation.kind === 'pdf' && (
                  <span className="font-normal text-soft">, page {citation.page}</span>
                )}
              </p>
              {citation.url && (
                <a
                  href={linkToText(citation.url, citation.quote)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Open on the website"
                  className="grid size-9 place-items-center rounded-md text-soft hover:bg-page"
                >
                  <IconExternalLink size={18} />
                </a>
              )}
            </div>
            <div
              ref={paper}
              key={`${shown.question}/${open}`}
              tabIndex={0}
              role="region"
              aria-label={`Source: ${citation.title}`}
              className="relative min-h-0 flex-1 thin-scroll overflow-y-auto p-4"
            >
              <div className={page.picture ? undefined : 'bg-white p-6'}>
                <Sheet
                  page={page}
                  picture={page.src}
                  alt={`Page ${page.no} of ${citation.title}`}
                  marked={page.sentences}
                  exact={page.exact}
                />
              </div>
            </div>
          </>
        ) : (
          <p className="m-auto max-w-56 text-center text-soft">
            No page to show, because no page says it.
          </p>
        )}
      </div>
    </div>
  );
}
