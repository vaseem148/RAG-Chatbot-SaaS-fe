'use client';

import { IconRefresh, IconSend2 } from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import { readEvents } from '@shared/stream';
import type { Citation, Part } from '@shared/types';
import { Answer } from '@shared/answer';
import { DESK_WORDS, Evidence } from '@/components/desk/evidence';
import { MessageRow } from '@/components/desk/message';
import { TraceView } from '@/components/desk/trace';
import { Button, Empty } from '@/components/ui/basics';
import { type ApiError, send, textOf } from '@/lib/api';
import { useBot, useDesk } from '@/lib/data';
import type { Bot, DeskMessage } from '@/lib/types';

/** Ask like a visitor, and look into the search while it works. Nothing here counts in the reports. */
export default function TryPage() {
  const { path } = useDesk();
  const bot = useBot<Bot>('').data;
  const [messages, setMessages] = useState<DeskMessage[]>([]);
  const [talk, setTalk] = useState<string>();
  const [draft, setDraft] = useState<{ step: string; parts: Part[]; citations: Citation[] } | null>(
    null,
  );
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');
  const [chosen, setChosen] = useState<string>();
  const [cited, setCited] = useState<{ message: string; index: number } | null>(null);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [messages, draft]);

  const ask = async (question: string) => {
    if (!question.trim() || draft) return;
    setText('');
    setProblem('');
    setCited(null);
    setDraft({ step: 'Searching', parts: [], citations: [] });
    try {
      const response = await send(`${path}/ask`, 'POST', { question, conversation: talk });
      await readEvents(response, (name, data: never) => {
        if (name === 'conversation') setTalk((data as { id: string }).id);
        else if (name === 'message') {
          const message = data as DeskMessage;
          setMessages((all) => [...all, message]);
          if (message.role === 'bot') {
            setDraft(null);
            if (message.hasTrace) setChosen(message.id);
          }
        } else if (name === 'step') {
          const step = data as { name: string; passages?: number };
          setDraft(
            (d) =>
              d && {
                ...d,
                step:
                  step.name === 'write'
                    ? 'Writing'
                    : step.passages
                      ? `Reading ${step.passages} passages`
                      : 'Searching',
              },
          );
        } else if (name === 'part') {
          const { part, citations } = data as { part: Part; citations: Citation[] };
          setDraft(
            (d) =>
              d && { ...d, parts: [...d.parts, part], citations: [...d.citations, ...citations] },
          );
        } else if (name === 'error') setProblem((data as ApiError).message);
      });
    } catch (error) {
      setProblem(textOf(error));
      setText(question);
    } finally {
      setDraft(null);
    }
  };

  const source = cited && messages.find((m) => m.id === cited.message)?.citations[cited.index];
  return (
    <div className="grid h-full lg:grid-cols-2">
      <section aria-label="Test chat" className="flex min-h-0 flex-col">
        <header className="flex min-h-14 items-center gap-3 border-b border-line bg-white px-5">
          <h1 className="flex-1 font-semibold">Try it</h1>
          {messages.length > 0 && (
            <Button
              size="sm"
              look="quiet"
              onClick={() => {
                setMessages([]);
                setTalk(undefined);
                setChosen(undefined);
                setCited(null);
              }}
            >
              <IconRefresh size={16} /> Start again
            </Button>
          )}
        </header>
        <div className="min-h-0 flex-1 thin-scroll overflow-y-auto px-5 py-5">
          {messages.length === 0 && !draft && (
            <div className="mx-auto mt-8 max-w-md">
              <p className="text-lg font-semibold">Ask what a visitor would ask</p>
              <p className="mt-1 text-soft">
                On the right you see how the answer was found. These chats do not count in the
                reports.
              </p>
              <ul className="mt-4 grid gap-2">
                {[...(bot?.suggestions ?? []), 'Who won the cricket world cup?'].map((q) => (
                  <li key={q}>
                    <button
                      type="button"
                      onClick={() => void ask(q)}
                      className="w-full rounded-md border border-edge bg-white px-3.5 py-2 text-left hover:border-blue"
                    >
                      {q}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="grid gap-4">
            {messages.map((m) => (
              <MessageRow
                key={m.id}
                message={m}
                active={cited?.message === m.id ? cited.index : null}
                onOpen={(index) => setCited({ message: m.id, index })}
                traced={!cited && chosen === m.id}
                onTrace={() => {
                  setChosen(m.id);
                  setCited(null);
                }}
              />
            ))}
            {draft && (
              <div className="w-full max-w-[88%] justify-self-end rounded-lg border border-line bg-white px-4 py-3">
                {draft.parts.length ? (
                  <Answer parts={draft.parts} citations={draft.citations} words={DESK_WORDS} />
                ) : (
                  <p className="animate-pulse text-soft">{draft.step}</p>
                )}
              </div>
            )}
            {problem && (
              <p role="alert" className="rounded-md bg-red-tint px-4 py-2.5 text-red">
                {problem}
              </p>
            )}
            <div ref={end} />
          </div>
        </div>
        <form
          className="flex gap-2 border-t border-line bg-white p-3 md:px-5"
          onSubmit={(e) => {
            e.preventDefault();
            void ask(text);
          }}
        >
          <input
            autoFocus
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Question"
            placeholder="Write a question, in any of the five languages"
            maxLength={2000}
            className="h-9 min-w-0 flex-1 rounded-md border border-edge px-3 focus:border-blue focus:outline-2 focus:outline-offset-0 focus:outline-blue/25"
          />
          <Button type="submit" look="main" disabled={!text.trim() || Boolean(draft)}>
            <IconSend2 size={17} /> Ask
          </Button>
        </form>
      </section>
      <section
        aria-label="Behind the answer"
        className="min-h-0 thin-scroll overflow-y-auto border-l border-line bg-white"
      >
        {source ? (
          <Evidence citation={source} onClose={() => setCited(null)} />
        ) : chosen ? (
          <TraceView key={chosen} message={chosen} />
        ) : (
          <Empty title="The search behind the answer">
            Which passages it found, by meaning and by words, how sure it was, and where the time
            went.
          </Empty>
        )}
      </section>
    </div>
  );
}
