'use client';

import { useBot } from '@/lib/data';
import { cn } from '@/lib/cn';
import { seconds } from '@/lib/format';
import type { Trace } from '@/lib/types';
import { Bones, Pill, Problem } from '../ui/basics';

const STEPS: [keyof Trace['ms'], string, string][] = [
  ['embed', 'Embed', 'The question becomes 384 numbers'],
  ['meaning', 'By meaning', 'Nearest passages, compared one by one'],
  ['words', 'By words', 'BM25 over stems'],
  ['load', 'Load', 'Read the passages'],
  ['judge', 'Judge', 'A cross-encoder reads question and passage together'],
  ['reader', 'Reader', 'Looks for the exact words of the answer'],
  ['sentences', 'Sentences', 'Which sentences carry it'],
  ['claude', 'Claude', 'Writes, with citations'],
];

/** Everything the bot looked at before it answered, or before it said that it does not know. */
export function TraceView({ message }: { message: string }) {
  const found = useBot<Trace>(`messages/${message}/trace`);
  if (found.error) return <Problem error={found.error} />;
  if (!found.data) return <Bones />;
  const { ms, gate, candidates = [], sentences = [], checks = [] } = found.data;
  const steps = STEPS.filter(([key]) => ms[key] !== undefined);
  const total = steps.reduce((sum, [key]) => sum + ms[key]!, 0);
  const longest = Math.max(1, ...steps.map(([key]) => ms[key]!));
  const best = Math.max(...candidates.map((c) => c.score ?? -99));
  return (
    <div className="grid gap-7 p-4 md:p-5">
      {gate && (
        <section>
          <h3 className="font-semibold">Does it know the answer?</h3>
          <Gate gate={gate} />
        </section>
      )}

      <section>
        <h3 className="font-semibold">
          Where the time went <span className="font-normal text-soft">{seconds(total)}</span>
        </h3>
        <ul className="mt-2 grid gap-1">
          {steps.map(([key, name, what]) => (
            <li
              key={key}
              title={what}
              className="grid grid-cols-[6rem_1fr_4rem] items-center gap-3 text-sm"
            >
              <span className="text-soft">{name}</span>
              <span
                className="block h-2 rounded-r-sm bg-[#2a6fdb]"
                style={{ width: `${Math.max(1, (ms[key]! / longest) * 100)}%` }}
              />
              <span className="text-right num">{seconds(ms[key])}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3 className="font-semibold">Passages it found</h3>
        <p className="text-sm text-soft">
          Two searches vote, then the judge reads the best ones. Its score decides the order.
        </p>
        <div className="relative mt-2 thin-scroll overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-soft">
                <th className="py-1.5 pr-3 font-medium">Passage</th>
                <th className="px-2 text-right font-medium">Meaning</th>
                <th className="px-2 text-right font-medium">Words</th>
                <th className="pl-2 text-right font-medium">Judge</th>
              </tr>
            </thead>
            <tbody>
              {candidates.map((c, i) => (
                <tr
                  key={i}
                  className={cn('border-b border-line align-top', c.score === null && 'text-faint')}
                >
                  <td className="max-w-0 min-w-52 py-2 pr-3">
                    <p className="truncate font-medium">
                      {c.title}
                      {c.heading && (
                        <span className="font-normal text-soft">
                          , {c.heading.split(' › ').at(-1)}
                        </span>
                      )}
                    </p>
                    <p className="line-clamp-2 text-soft">{c.text}</p>
                  </td>
                  <td className="px-2 py-2 text-right num">
                    {c.meaning ? `#${c.meaning[0]}` : '–'}
                  </td>
                  <td className="px-2 py-2 text-right num" title={c.matched.join(', ')}>
                    {c.words ? `#${c.words[0]}` : '–'}
                  </td>
                  <td
                    className={cn('py-2 pl-2 text-right num', c.score === best && 'font-semibold')}
                  >
                    {c.score === null ? 'not read' : c.score.toFixed(1)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {sentences.length > 0 && (
        <section>
          <h3 className="font-semibold">Sentences, best first</h3>
          <ol className="mt-2 grid gap-1.5 text-sm">
            {sentences.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="w-10 shrink-0 text-right text-soft num">{s.score.toFixed(1)}</span>
                <span>{s.t}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {checks.length > 0 && (
        <section>
          <h3 className="font-semibold">What Claude wrote, checked</h3>
          <ul className="mt-2 grid gap-1.5 text-sm">
            {checks.map((c, i) => (
              <li key={i} className="flex items-start gap-2">
                <Pill tone={c.ok ? 'green' : 'red'}>
                  {c.ok ? 'has a source' : `left out: ${c.why}`}
                </Pill>
                <span>{c.t}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** How sure it was, and how sure it had to be. */
function Gate({ gate }: { gate: NonNullable<Trace['gate']> }) {
  const at = (share: number) => `${Math.round(share * 100)}%`;
  return (
    <div className="mt-1">
      <p>
        {gate.known ? 'Yes. ' : 'No, so it said “I don’t know”. '}
        <span className="text-soft">
          The chance that these sources answer the question is{' '}
          <b className="font-semibold text-ink num">{at(gate.chance)}</b>, and it needs{' '}
          {at(gate.needed)} to speak.
        </span>
      </p>
      <div className="relative mt-3 mb-6 h-2.5 rounded-full bg-[#d5e2f7]">
        <div className="h-full rounded-full bg-[#2a6fdb]" style={{ width: at(gate.chance) }} />
        <div
          className="absolute -top-1.5 h-5.5 border-l-[1.5px] border-dashed border-soft"
          style={{ left: at(gate.needed) }}
        >
          <span className="absolute top-full -translate-x-1/2 text-xs whitespace-nowrap text-soft num">
            needed {at(gate.needed)}
          </span>
        </div>
      </div>
      {gate.stranger && (
        <p className="text-sm text-soft">
          The word “{gate.stranger}” is in none of the sources. That counts against an answer.
        </p>
      )}
    </div>
  );
}
