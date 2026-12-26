'use client';

import { IconCheck, IconPlayerPlay, IconPlus, IconX } from '@tabler/icons-react';
import { useState } from 'react';
import { Bones, Button, Card, CardHead, Empty, Page, Pill, Problem } from '@/components/ui/basics';
import { Choice, Field, Input, Switch } from '@/components/ui/form';
import { Dialog } from '@/components/ui/overlay';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useBot, useChange, useDesk, useWorkspace } from '@/lib/data';
import { ago, LANGUAGE, may, plural, seconds } from '@/lib/format';
import type { Exam, ExamQuestion, ExamResult, ExamRun } from '@/lib/types';

type Filter = 'all' | 'failed' | 'changed';

export default function ExamPage() {
  const { path } = useDesk();
  const role = useWorkspace().data?.role;
  const exam = useBot<Exam>('exam');
  const [filter, setFilter] = useState<Filter>('all');
  const [editing, setEditing] = useState<ExamQuestion | 'new' | null>(null);
  const [open, setOpen] = useState<string>();
  const start = useChange({ run: () => api(`${path}/exam/run`, 'POST') });
  const auto = useChange({ run: (examAuto: boolean) => api(path, 'PATCH', { examAuto }) });

  const runs = exam.data?.runs.slice(0, 6) ?? [];
  const shown = runs.filter((r) => r.status !== 'failed');
  const now = shown[0];
  const running = now?.status === 'running';
  // Hooks may not sit in a loop: up to six runs, each with its own query.
  const r0 = useRun(shown[0]);
  const r1 = useRun(shown[1]);
  const r2 = useRun(shown[2]);
  const r3 = useRun(shown[3]);
  const r4 = useRun(shown[4]);
  const r5 = useRun(shown[5]);
  const results = [r0, r1, r2, r3, r4, r5].slice(0, shown.length);

  if (exam.error && !exam.data)
    return <Problem error={exam.error} again={() => void exam.refetch()} />;
  if (!exam.data) return <Bones rows={8} />;
  const { questions } = exam.data;
  const agent = may(role, 'agent');
  const latest = results[0];
  const previous = results[1];
  const list = questions.filter((q) => {
    const result = latest?.get(q.id);
    if (filter === 'failed') return result && !result.passed;
    if (filter === 'changed')
      return result && previous?.get(q.id) && result.passed !== previous.get(q.id)!.passed;
    return true;
  });

  return (
    <Page
      wide
      title="Exam"
      note="Questions with a known right answer, some of them with no answer at all. Run it before and after you change a source or a setting."
      actions={
        agent && (
          <>
            <Button onClick={() => setEditing('new')}>
              <IconPlus size={17} /> Add a question
            </Button>
            <Button
              look="main"
              disabled={running || !questions.length}
              busy={start.isPending || running}
              onClick={() => start.mutate()}
            >
              {!running && !start.isPending && <IconPlayerPlay size={17} />}
              {running ? `${now.done} of ${now.total}` : 'Run the exam'}
            </Button>
          </>
        )
      }
    >
      {questions.length === 0 ? (
        <Card>
          <Empty title="No questions yet">
            Begin with ten questions that visitors really ask, and two that your sources cannot
            answer.
          </Empty>
        </Card>
      ) : (
        <Card>
          <CardHead
            title={
              now
                ? `${now.passed} of ${running ? now.done : now.total} passed`
                : plural(questions.length, 'question')
            }
            note={now && `${ago(now.startedAt)}. ${now.reason}. Setting: ${now.strictness}`}
          >
            <Choice
              label="Which questions"
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', text: 'All' },
                { value: 'failed', text: 'Failed' },
                { value: 'changed', text: 'Changed since the run before' },
              ]}
            />
          </CardHead>
          <div className="relative thin-scroll overflow-x-auto">
            <table className="w-full min-w-xl">
              <thead>
                <tr className="border-b border-line text-left text-sm text-soft">
                  <th className="py-2 pl-4 font-medium">Question</th>
                  <th className="px-3 font-medium">Should</th>
                  {[...shown].reverse().map((r) => (
                    <th
                      key={r.no}
                      title={`${r.reason}, ${r.strictness}`}
                      className="w-16 px-2 text-center font-medium num"
                    >
                      <span className="block">{ago(r.startedAt)}</span>
                      <span className="block font-normal">
                        {r.passed}/{r.total}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {list.map((q) => (
                  <QuestionRows
                    key={q.id}
                    q={q}
                    results={results}
                    open={open === q.id}
                    onOpen={() => setOpen(open === q.id ? undefined : q.id)}
                    onEdit={agent ? () => setEditing(q) : undefined}
                  />
                ))}
              </tbody>
            </table>
            {list.length === 0 && (
              <p className="px-4 py-8 text-center text-soft">
                {filter === 'failed' ? 'Everything passed.' : 'No question changed.'}
              </p>
            )}
          </div>
        </Card>
      )}
      {may(role, 'admin') && questions.length > 0 && (
        <div className="mt-5">
          <Switch
            label="Run it by itself when a source changes"
            note="A webhook can tell you how it went."
            checked={exam.data.auto}
            onChange={(on) => auto.mutate(on)}
          />
        </div>
      )}
      <Editor
        key={editing === null || editing === 'new' ? 'new' : editing.id}
        old={editing === 'new' ? undefined : (editing ?? undefined)}
        open={editing !== null}
        onClose={() => setEditing(null)}
      />
    </Page>
  );
}

function useRun(run: ExamRun | undefined) {
  const { data } = useBot<ExamRun & { results: ExamResult[] }>(`exam/runs/${run?.no}`, {
    enabled: run !== undefined,
  });
  return new Map(data?.no === run?.no ? data?.results.map((r) => [r.question, r]) : []);
}

function QuestionRows({
  q,
  results,
  open,
  onOpen,
  onEdit,
}: {
  q: ExamQuestion;
  results: Map<string, ExamResult>[];
  open: boolean;
  onOpen: () => void;
  onEdit?: () => void;
}) {
  const latest = results[0]?.get(q.id);
  return (
    <>
      <tr className="cursor-pointer border-b border-line hover:bg-wash" onClick={onOpen}>
        <td className="py-2 pr-2 pl-4">
          <button type="button" aria-expanded={open} className="text-left">
            {q.question}
          </button>
          {q.language !== 'en' && <Pill className="ml-2">{LANGUAGE[q.language]}</Pill>}
        </td>
        <td className="px-3 text-sm whitespace-nowrap text-soft">
          {q.expect === 'unknown'
            ? 'say it does not know'
            : q.mustSay.length
              ? `say ${q.mustSay.join(', ')}`
              : 'answer'}
        </td>
        {[...results].reverse().map((run, i) => {
          const result = run.get(q.id);
          return (
            <td key={i} className="px-2 text-center">
              {result ? (
                <span
                  className={cn(
                    'inline-grid size-6 place-items-center rounded-sm',
                    result.passed ? 'bg-green-tint text-green' : 'bg-red text-white',
                  )}
                  aria-label={result.passed ? 'passed' : 'failed'}
                >
                  {result.passed ? <IconCheck size={16} /> : <IconX size={16} />}
                </span>
              ) : (
                <span className="text-faint">–</span>
              )}
            </td>
          );
        })}
      </tr>
      {open && (
        <tr className="border-b border-line bg-wash">
          <td colSpan={2 + results.length} className="px-4 py-3">
            {latest ? (
              <div className="grid max-w-3xl gap-2">
                <p className={latest.passed ? 'text-green' : 'text-red'}>{latest.why}</p>
                <p className="whitespace-pre-wrap">{latest.text}</p>
                <p className="text-sm text-soft num">
                  {latest.score !== null && `How sure: ${Math.round(latest.score * 100)}%. `}
                  Took {seconds(latest.ms)}.
                </p>
              </div>
            ) : (
              <p className="text-soft">Not asked in the last run.</p>
            )}
            {onEdit && (
              <Button size="sm" className="mt-3" onClick={onEdit}>
                Change the question
              </Button>
            )}
          </td>
        </tr>
      )}
    </>
  );
}

function Editor({
  open,
  onClose,
  old,
}: {
  open: boolean;
  onClose: () => void;
  old?: ExamQuestion;
}) {
  const { path } = useDesk();
  const [question, setQuestion] = useState(old?.question ?? '');
  const [expect, setExpect] = useState<ExamQuestion['expect']>(old?.expect ?? 'answer');
  const [must, setMust] = useState(old?.mustSay.join(', ') ?? '');
  const save = useChange({
    run: () =>
      api(
        old ? `${path}/exam/questions/${old.id}` : `${path}/exam/questions`,
        old ? 'PUT' : 'POST',
        {
          question,
          expect,
          mustSay:
            expect === 'answer'
              ? must
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
              : [],
          source: old?.source ?? null,
        },
      ),
    done: () => {
      if (!old) {
        setQuestion('');
        setMust('');
      }
      onClose();
    },
  });
  const remove = useChange({
    run: () => api(`${path}/exam/questions/${old!.id}`, 'DELETE'),
    done: onClose,
  });
  return (
    <Dialog open={open} onClose={onClose} title={old ? 'Change the question' : 'New exam question'}>
      <form
        className="grid gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        <Field label="Question">
          <Input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            required
            minLength={3}
            maxLength={500}
          />
        </Field>
        <div className="grid justify-items-start gap-1.5">
          <span className="font-medium">The bot should</span>
          <Choice
            label="The bot should"
            value={expect}
            onChange={setExpect}
            options={[
              { value: 'answer', text: 'Answer it' },
              { value: 'unknown', text: 'Say it does not know' },
            ]}
          />
        </div>
        {expect === 'answer' && (
          <Field
            label="The answer has to contain"
            hint="Numbers or words, with commas between them"
          >
            <Input
              value={must}
              onChange={(e) => setMust(e.target.value)}
              placeholder="999, 200 Mbps"
            />
          </Field>
        )}
        <div className="flex justify-end gap-2">
          {old && (
            <Button look="danger" className="mr-auto" onClick={() => remove.mutate()}>
              Remove
            </Button>
          )}
          <Button type="submit" look="main" busy={save.isPending}>
            Save
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
