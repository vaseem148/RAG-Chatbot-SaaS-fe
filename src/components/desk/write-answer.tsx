'use client';

import { useState } from 'react';
import { api } from '@/lib/api';
import { useChange, useDesk } from '@/lib/data';
import type { TeamAnswer } from '@/lib/types';
import { Button } from '../ui/basics';
import { Field, Input, Textarea } from '../ui/form';
import { Dialog } from '../ui/overlay';

/** Write or change an answer of the team. */
export function WriteAnswer({
  open,
  onClose,
  old,
}: {
  open: boolean;
  onClose: () => void;
  old?: TeamAnswer;
}) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={old ? 'Change the answer' : 'Write an answer'}
      note="For things that your documents do not say."
    >
      <Form onClose={onClose} old={old} />
    </Dialog>
  );
}

function Form({ onClose, old }: { onClose: () => void; old?: TeamAnswer }) {
  const { path } = useDesk();
  const [question, setQuestion] = useState(old?.question ?? '');
  const [answer, setAnswer] = useState(old?.answer ?? '');
  const save = useChange({
    run: () =>
      api(old ? `${path}/answers/${old.id}` : `${path}/answers`, old ? 'PATCH' : 'POST', {
        question,
        answer,
      }),
    done: onClose,
    say: 'Saved. The bot knows it now.',
  });
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      <Field label="Question" hint="As a visitor would ask it">
        <Input
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          required
          minLength={3}
          maxLength={500}
        />
      </Field>
      <Field label="Answer">
        <Textarea
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
          required
          maxLength={4000}
          className="min-h-32"
        />
      </Field>
      <Button type="submit" look="main" busy={save.isPending} className="justify-self-end">
        Save
      </Button>
    </form>
  );
}
