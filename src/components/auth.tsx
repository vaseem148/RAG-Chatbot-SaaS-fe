'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { ClosedLink } from '@shared/icons';
import { api, textOf } from '@/lib/api';
import type { Role } from '@/lib/types';
import { ROLE } from '@/lib/format';
import { Bones, Button, Problem } from './ui/basics';
import { Field, Input } from './ui/form';

export function Brand() {
  return (
    <Link href="/" className="inline-flex items-center gap-2 text-xl font-semibold">
      <ClosedLink size={28} /> Sanad
    </Link>
  );
}

function Frame({
  title,
  note,
  children,
  foot,
}: {
  title: string;
  note?: ReactNode;
  children: ReactNode;
  foot?: ReactNode;
}) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-sm content-center gap-6 px-5 py-10">
      <Brand />
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {note && <p className="mt-1 text-soft">{note}</p>}
      </div>
      {children}
      {foot && <p className="text-soft">{foot}</p>}
    </main>
  );
}

/** Sends the fields of a form to the API and goes to the desk. */
function useEnter(path: string) {
  const router = useRouter();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const send = async (body: object = {}) => {
    setBusy(true);
    setProblem('');
    try {
      await api(path, 'POST', body);
      client.clear();
      router.push('/desk');
    } catch (error) {
      setProblem(textOf(error));
      setBusy(false);
    }
  };
  const form = (more: object = {}) => ({
    onSubmit: (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      void send({ ...Object.fromEntries(new FormData(event.currentTarget)), ...more });
    },
  });
  return { busy, problem, send, form };
}

const Wrong = ({ text }: { text: string }) =>
  text ? (
    <p role="alert" className="rounded-md bg-red-tint px-3 py-2 text-red">
      {text}
    </p>
  ) : null;

export function DemoButton({ children, className }: { children: ReactNode; className?: string }) {
  const { busy, problem, send } = useEnter('/demo');
  return (
    <span className="inline-grid justify-items-start gap-2">
      <Button look="main" busy={busy} className={className} onClick={() => void send()}>
        {children}
      </Button>
      <Wrong text={problem} />
    </span>
  );
}

export function SignIn() {
  const { busy, problem, form } = useEnter('/auth/sign-in');
  return (
    <Frame
      title="Sign in"
      foot={
        <>
          No account?{' '}
          <Link className="text-blue underline" href="/sign-up">
            Make one
          </Link>
        </>
      }
    >
      <form className="grid gap-4" {...form()}>
        <Field label="Email address">
          <Input name="email" type="email" autoComplete="email" required autoFocus />
        </Field>
        <Field label="Password">
          <Input name="password" type="password" autoComplete="current-password" required />
        </Field>
        <Wrong text={problem} />
        <Button type="submit" look="main" busy={busy}>
          Sign in
        </Button>
      </form>
      <div className="border-t border-line pt-5">
        <p className="mb-2 text-soft">
          Just looking? Take a workspace with two months of chats in it.
        </p>
        <DemoButton className="border border-edge bg-white text-ink hover:bg-wash">
          Open the demo
        </DemoButton>
      </div>
    </Frame>
  );
}

export function SignUp() {
  const { busy, problem, form } = useEnter('/auth/sign-up');
  return (
    <Frame
      title="Make a workspace"
      foot={
        <>
          Already here?{' '}
          <Link className="text-blue underline" href="/sign-in">
            Sign in
          </Link>
        </>
      }
    >
      <form className="grid gap-4" {...form({ utcOffsetMin: -new Date().getTimezoneOffset() })}>
        <Field label="Company">
          <Input name="company" autoComplete="organization" required maxLength={120} autoFocus />
        </Field>
        <Field label="Your name">
          <Input name="name" autoComplete="name" required maxLength={120} />
        </Field>
        <Field label="Email address">
          <Input name="email" type="email" autoComplete="email" required />
        </Field>
        <Field label="Password" hint="At least 10 characters">
          <Input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
          />
        </Field>
        <Wrong text={problem} />
        <Button type="submit" look="main" busy={busy}>
          Make the workspace
        </Button>
      </form>
    </Frame>
  );
}

export function Join() {
  const { token } = useParams<{ token: string }>();
  const invite = useQuery({
    queryKey: ['invite', token],
    queryFn: () =>
      api<{ workspace: string; role: Role; email: string; inviter: string; hasAccount: boolean }>(
        `/invites/${token}`,
      ),
  });
  const { busy, problem, form } = useEnter(`/invites/${token}/accept`);
  if (invite.error)
    return (
      <Frame title="This link does not work">
        <Problem error={invite.error} />
      </Frame>
    );
  if (!invite.data) return <Bones />;
  const { workspace, role, email, inviter, hasAccount } = invite.data;
  return (
    <Frame
      title={`Join ${workspace}`}
      note={`${inviter} invited you as ${ROLE[role].name.toLowerCase()}. ${ROLE[role].may}.`}
    >
      <form className="grid gap-4" {...form(hasAccount ? { name: '' } : {})}>
        <Field label="Email address">
          <Input value={email} disabled readOnly />
        </Field>
        {!hasAccount && (
          <Field label="Your name">
            <Input name="name" autoComplete="name" required maxLength={120} />
          </Field>
        )}
        <Field
          label={hasAccount ? 'Your password' : 'Choose a password'}
          hint={
            hasAccount ? 'You already have an account with this address' : 'At least 10 characters'
          }
        >
          <Input
            name="password"
            type="password"
            autoComplete={hasAccount ? 'current-password' : 'new-password'}
            minLength={hasAccount ? 1 : 10}
            required
          />
        </Field>
        <Wrong text={problem} />
        <Button type="submit" look="main" busy={busy}>
          Join
        </Button>
      </form>
    </Frame>
  );
}
