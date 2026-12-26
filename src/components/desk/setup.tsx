'use client';

import { useQueryClient } from '@tanstack/react-query';
import { IconTrash } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useBot, useChange, useDesk, useMe, useShared, useWorkspace } from '@/lib/data';
import { ago, count, fullDate, may, ROLE, seconds, shortDate } from '@/lib/format';
import type {
  ApiKey,
  AuditPage,
  Bot,
  Delivery,
  Limits,
  People as PeopleList,
  PlanName,
  Role,
  Strictness,
  Webhook,
  Workspace,
} from '@/lib/types';
import { Avatar, Bones, Button, Card, CardHead, Empty, Pill } from '../ui/basics';
import { Copy, Field, Input, Select, Switch, Textarea } from '../ui/form';
import { Confirm, Dialog } from '../ui/overlay';

/* The numbers are in sanad/engine/gate.py. */
const STRICT: { value: Strictness; name: string; needs: string; text: string }[] = [
  {
    value: 'careful',
    name: 'Careful',
    needs: '70%',
    text: 'For medicine, law or money. Says “I don’t know” more often, also when it could have answered.',
  },
  { value: 'balanced', name: 'Balanced', needs: '55%', text: 'Right for most websites.' },
  {
    value: 'helpful',
    name: 'Helpful',
    needs: '30%',
    text: 'Answers more, and sometimes with something that only sounds related.',
  },
];

export function Behaviour() {
  const { path, ws } = useDesk();
  const router = useRouter();
  const workspace = useWorkspace().data;
  const { data: bot } = useBot<Bot>('');
  const change = useChange({ run: (body: Partial<Bot>) => api(path, 'PATCH', body), say: 'Saved' });
  const remove = useChange({
    run: () => api(path, 'DELETE'),
    done: () => router.push(`/desk/${ws}/new`),
    say: 'Bot deleted',
  });
  if (!bot) return <Bones />;
  const admin = may(workspace?.role, 'admin');
  return (
    <fieldset disabled={!admin} className="grid max-w-3xl gap-5">
      <Card>
        <CardHead
          title="How sure must it be?"
          note="Before each answer Sanad estimates the chance that your sources really answer the question. Below the line it says “I don’t know”."
        />
        <div role="radiogroup" aria-label="How sure must it be" className="grid">
          {STRICT.map((s) => (
            <button
              key={s.value}
              type="button"
              role="radio"
              aria-checked={bot.strictness === s.value}
              onClick={() => change.mutate({ strictness: s.value })}
              className="flex items-start gap-4 border-b border-line px-4 py-3.5 text-left outline-offset-[-2px] last:border-0 hover:bg-wash aria-checked:bg-blue-tint"
            >
              <span
                className={cn(
                  'mt-1 size-4 shrink-0 rounded-full border-2',
                  bot.strictness === s.value ? 'border-[5px] border-blue' : 'border-edge',
                )}
              />
              <span className="flex-1">
                <span className="font-medium">{s.name}</span>
                <span className="block text-soft">{s.text}</span>
              </span>
              <span className="text-soft num">{s.needs}</span>
            </button>
          ))}
        </div>
      </Card>
      <Card>
        <CardHead title="Who writes the answer" />
        <div className="grid gap-4 p-4">
          <p>
            {workspace?.ai.on ? (
              <>
                Claude ({workspace.ai.model}) writes from the passages that were found. A sentence
                without a source is left out.
              </>
            ) : (
              <>
                No key for Claude is set, so the bot quotes your sources word for word. With a key
                on the server, Claude writes the answers in full sentences and in the visitor’s
                language.
              </>
            )}
          </p>
          <SaveText
            key={bot.instructions}
            label="Instructions for Claude"
            hint={workspace?.ai.on ? undefined : 'Used as soon as Claude is on'}
            value={bot.instructions}
            max={2000}
            onSave={(instructions) => change.mutate({ instructions })}
            long
            placeholder="Say “you”, not “sir”. Mention the app when it can do the same."
          />
        </div>
      </Card>
      <Card className="grid gap-4 p-4">
        <SaveText
          key={bot.name}
          label="Name of the bot"
          hint="Only your team sees it"
          value={bot.name}
          max={80}
          onSave={(name) => change.mutate({ name })}
        />
      </Card>
      {admin && (
        <Confirm
          title={`Delete “${bot.name}”?`}
          text="Its sources, chats, answers and exam are gone for good, and the chat disappears from your website."
          action="Delete the bot"
          onYes={() => remove.mutate()}
        >
          {(ask) => (
            <Button look="danger" className="justify-self-start" onClick={ask}>
              <IconTrash size={17} /> Delete this bot
            </Button>
          )}
        </Confirm>
      )}
    </fieldset>
  );
}

function SaveText({
  label,
  hint,
  value,
  max,
  long,
  placeholder,
  onSave,
}: {
  label: string;
  hint?: string;
  value: string;
  max: number;
  long?: boolean;
  placeholder?: string;
  onSave: (text: string) => void;
}) {
  const [text, setText] = useState(value);
  const props = {
    value: text,
    maxLength: max,
    placeholder,
    onChange: (e: { target: { value: string } }) => setText(e.target.value),
  };
  return (
    <form
      className="grid gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(text);
      }}
    >
      <Field label={label} hint={hint}>
        {long ? <Textarea {...props} /> : <Input {...props} required />}
      </Field>
      {text !== value && (
        <Button type="submit" className="justify-self-start">
          Save
        </Button>
      )}
    </form>
  );
}

const ZONES = Array.from({ length: 53 }, (_, i) => -720 + i * 30);
const zone = (min: number) =>
  `UTC${min < 0 ? '−' : '+'}${Math.floor(Math.abs(min) / 60)}:${String(Math.abs(min) % 60).padStart(2, '0')}`;

export function WorkspacePart() {
  const { wsPath } = useDesk();
  const router = useRouter();
  const client = useQueryClient();
  const { data } = useWorkspace();
  const change = useChange({
    run: (body: Partial<Workspace>) => api(wsPath, 'PATCH', body),
    say: 'Saved',
  });
  const remove = useChange({
    run: () => api(wsPath, 'DELETE'),
    done: () => {
      client.clear();
      router.push('/');
    },
  });
  if (!data) return <Bones />;
  return (
    <fieldset disabled={!may(data.role, 'admin')} className="grid max-w-3xl gap-5">
      <Card className="grid gap-5 p-4">
        <SaveText
          key={data.name}
          label="Name of the workspace"
          value={data.name}
          max={120}
          onSave={(name) => change.mutate({ name })}
        />
        <Field label="Time zone" hint="For reports, opening hours and the month of your plan">
          <Select
            value={data.utcOffsetMin}
            onChange={(e) => change.mutate({ utcOffsetMin: Number(e.target.value) })}
          >
            {[...new Set([...ZONES, data.utcOffsetMin])]
              .sort((a, b) => a - b)
              .map((min) => (
                <option key={min} value={min}>
                  {zone(min)}
                </option>
              ))}
          </Select>
        </Field>
        <Field
          label="Delete chats after"
          hint="Counted from the last message. Deleted chats also leave the reports."
        >
          <Select
            value={data.retentionDays ?? ''}
            onChange={(e) =>
              change.mutate({ retentionDays: e.target.value ? Number(e.target.value) : null })
            }
          >
            <option value="">Never</option>
            {[30, 90, 180, 365].map((days) => (
              <option key={days} value={days}>
                {days} days
              </option>
            ))}
          </Select>
        </Field>
      </Card>
      {data.role === 'owner' && (
        <Confirm
          title={`Delete “${data.name}”?`}
          text="All bots, sources, chats and people of this workspace are gone for good."
          action="Delete everything"
          onYes={() => remove.mutate()}
        >
          {(ask) => (
            <Button look="danger" className="justify-self-start" onClick={ask}>
              <IconTrash size={17} /> Delete this workspace
            </Button>
          )}
        </Confirm>
      )}
    </fieldset>
  );
}

const ROLES: Role[] = ['viewer', 'agent', 'admin', 'owner'];

export function People() {
  const { wsPath } = useDesk();
  const me = useMe().data?.account?.id;
  const role = useWorkspace().data?.role;
  const found = useShared<PeopleList>('people');
  const [email, setEmail] = useState('');
  const [as, setAs] = useState<Role>('agent');
  const [link, setLink] = useState('');
  const invite = useChange({
    run: () => api<{ link: string }>(`${wsPath}/invites`, 'POST', { email, role: as }),
    done: ({ link }) => {
      setLink(link);
      setEmail('');
    },
  });
  const change = useChange({
    run: ({ id, role }: { id: string; role: Role }) =>
      api(`${wsPath}/people/${id}`, 'PATCH', { role }),
    say: 'Role changed',
  });
  const remove = useChange({
    run: (id: string) => api(`${wsPath}/people/${id}`, 'DELETE'),
    say: 'Removed from the workspace',
  });
  const cancel = useChange({
    run: (id: string) => api(`${wsPath}/invites/${id}`, 'DELETE'),
    say: 'The link does not work any more',
  });
  if (!found.data) return <Bones />;
  const admin = may(role, 'admin');
  const roles = ROLES.filter((r) => may(role, r));
  return (
    <div className="grid max-w-4xl gap-5">
      <Card>
        <ul>
          {found.data.members.map((p) => (
            <li
              key={p.id}
              className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 last:border-0"
            >
              <Avatar name={p.name} size={34} />
              <div className="min-w-48 flex-1">
                <p className="font-medium">
                  {p.name} {p.id === me && <span className="font-normal text-soft">(you)</span>}
                </p>
                <p className="text-sm text-soft">{p.email}</p>
              </div>
              <span className="text-sm text-soft">
                {p.seenAt ? `Here ${ago(p.seenAt)}` : 'Not here yet'}
              </span>
              {admin && p.id !== me && may(role, p.role) ? (
                <>
                  <Select
                    aria-label={`Role of ${p.name}`}
                    title={ROLE[p.role].may}
                    value={p.role}
                    onChange={(e) => change.mutate({ id: p.id, role: e.target.value as Role })}
                  >
                    {roles.map((r) => (
                      <option key={r} value={r}>
                        {ROLE[r].name}
                      </option>
                    ))}
                  </Select>
                  <Confirm
                    title={`Remove ${p.name}?`}
                    text="They lose access at once. What they wrote stays."
                    action="Remove"
                    onYes={() => remove.mutate(p.id)}
                  >
                    {(ask) => (
                      <Button
                        look="quiet"
                        size="icon"
                        aria-label={`Remove ${p.name}`}
                        onClick={ask}
                      >
                        <IconTrash size={17} />
                      </Button>
                    )}
                  </Confirm>
                </>
              ) : (
                <Pill>{ROLE[p.role].name}</Pill>
              )}
            </li>
          ))}
          {found.data.invites.map((i) => (
            <li
              key={i.id}
              className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3 last:border-0"
            >
              <span className="min-w-48 flex-1">{i.email}</span>
              <span className="text-sm text-soft">Invited, until {shortDate(i.expiresAt)}</span>
              <Pill>{ROLE[i.role].name}</Pill>
              {admin && (
                <Button size="sm" look="quiet" onClick={() => cancel.mutate(i.id)}>
                  Cancel
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Card>
      {admin && (
        <Card>
          <CardHead
            title="Invite somebody"
            note="You get a link and send it yourself. It works once, for seven days."
          />
          <form
            className="flex flex-wrap items-end gap-3 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              invite.mutate();
            }}
          >
            <div className="min-w-56 flex-1">
              <Field label="Email address">
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </Field>
            </div>
            <Field label="Role">
              <Select value={as} onChange={(e) => setAs(e.target.value as Role)}>
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {ROLE[r].name}
                  </option>
                ))}
              </Select>
            </Field>
            <Button type="submit" look="main" busy={invite.isPending}>
              Make the link
            </Button>
            <p className="w-full text-sm text-soft">{ROLE[as].may}.</p>
          </form>
          {link && <Secret text={link} note="Send this link. You cannot see it again." />}
        </Card>
      )}
    </div>
  );
}

const Secret = ({ text, note }: { text: string; note: string }) => (
  <div className="mx-4 mb-4 flex flex-wrap items-center gap-3 rounded-md bg-green-tint px-3 py-2.5">
    <code className="min-w-0 flex-1 font-mono text-sm break-all">{text}</code>
    <Copy text={text} />
    <p className="w-full text-sm text-soft">{note}</p>
  </div>
);

const LIMITS: { key: 'bots' | 'sources' | 'members' | 'answers'; name: string }[] = [
  { key: 'answers', name: 'Answers this month' },
  { key: 'sources', name: 'Sources' },
  { key: 'members', name: 'People' },
  { key: 'bots', name: 'Bots' },
];

export function Plan() {
  const { wsPath } = useDesk();
  const { data } = useWorkspace();
  const plans = useShared<Record<PlanName, Limits>>('plans').data;
  const change = useChange({
    run: (plan: PlanName) => api(`${wsPath}/plan`, 'PUT', { plan }),
    say: 'Plan changed',
  });
  if (!data || !plans) return <Bones />;
  const { usage } = data;
  return (
    <div className="grid gap-5">
      <Card>
        <dl className="grid sm:grid-cols-2 lg:grid-cols-4">
          {LIMITS.map(({ key, name }) => {
            const share = usage.used[key] / usage.limits[key];
            return (
              <div
                key={key}
                className="border-b border-line p-4 lg:border-r lg:border-b-0 lg:last:border-0"
              >
                <dt className="text-sm text-soft">{name}</dt>
                <dd className="mt-0.5 num">
                  <span className="text-xl font-semibold">{count(usage.used[key])}</span> of{' '}
                  {count(usage.limits[key])}
                </dd>
                <dd
                  className={cn(
                    'mt-2 h-1.5 overflow-hidden rounded-full',
                    share > 0.9 ? 'bg-red-tint' : 'bg-[#d5e2f7]',
                  )}
                >
                  <span
                    className={cn(
                      'block h-full rounded-full',
                      share > 0.9 ? 'bg-red' : 'bg-[#2a6fdb]',
                    )}
                    style={{ width: `${Math.min(100, share * 100)}%` }}
                  />
                </dd>
              </div>
            );
          })}
        </dl>
      </Card>
      <Card className="relative thin-scroll overflow-x-auto">
        <table className="w-full min-w-xl num">
          <thead>
            <tr className="border-b border-line">
              <td />
              {Object.entries(plans).map(([key, plan]) => (
                <th
                  key={key}
                  className={cn('px-4 py-3 text-left', key === usage.plan && 'bg-blue-tint')}
                >
                  <span className="block text-lg font-semibold">{plan.name}</span>
                  <span className="font-normal text-soft">
                    {plan.price_usd ? `$${plan.price_usd} a month` : 'free'}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(
              [
                ['answers', 'Answers a month'],
                ['bots', 'Bots'],
                ['sources', 'Sources'],
                ['site_pages', 'Pages of one website'],
                ['members', 'People'],
              ] as const
            ).map(([key, name]) => (
              <tr key={key} className="border-b border-line">
                <th className="px-4 py-2 text-left font-normal text-soft">{name}</th>
                {Object.entries(plans).map(([plan, limits]) => (
                  <td key={plan} className={cn('px-4 py-2', plan === usage.plan && 'bg-blue-tint')}>
                    {count(limits[key])}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <td />
              {(Object.keys(plans) as PlanName[]).map((plan) => (
                <td key={plan} className={cn('px-4 py-3', plan === usage.plan && 'bg-blue-tint')}>
                  {plan === usage.plan ? (
                    'Your plan'
                  ) : (
                    <Button
                      size="sm"
                      disabled={data.role !== 'owner' || change.isPending}
                      onClick={() => change.mutate(plan)}
                    >
                      Switch to {plans[plan].name}
                    </Button>
                  )}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </Card>
    </div>
  );
}

export function History() {
  const [pages, setPages] = useState<(number | null)[]>([null]);
  return (
    <Card>
      {pages.map((before, i) => (
        <AuditRows
          key={before ?? 0}
          before={before}
          onMore={i === pages.length - 1 ? (next) => setPages([...pages, next]) : undefined}
        />
      ))}
    </Card>
  );
}

function AuditRows({ before, onMore }: { before: number | null; onMore?: (next: number) => void }) {
  const { data } = useShared<AuditPage>(before ? `audit?before=${before}` : 'audit');
  if (!data) return <Bones />;
  return (
    <>
      <ul>
        {data.items.map((row) => (
          <li key={row.id} className="flex flex-wrap gap-x-4 border-b border-line px-4 py-2.5">
            <span className="w-40 text-soft">{fullDate(row.at)}</span>
            <span className="w-36 font-medium">{row.who}</span>
            <span className="min-w-52 flex-1">
              {row.action}
              {row.target && <span className="text-soft">: {row.target}</span>}
            </span>
          </li>
        ))}
      </ul>
      {data.next && onMore && (
        <p className="p-3 text-center">
          <Button size="sm" onClick={() => onMore(data.next!)}>
            Older
          </Button>
        </p>
      )}
    </>
  );
}

export function Keys() {
  const { wsPath } = useDesk();
  const admin = may(useWorkspace().data?.role, 'admin');
  const found = useShared<ApiKey[]>('keys');
  const [name, setName] = useState('');
  const [fresh, setFresh] = useState('');
  const make = useChange({
    run: () => api<{ key: string }>(`${wsPath}/keys`, 'POST', { name }),
    done: ({ key }) => {
      setFresh(key);
      setName('');
    },
  });
  const remove = useChange({
    run: (id: string) => api(`${wsPath}/keys/${id}`, 'DELETE'),
    say: 'The key does not work any more',
  });
  if (!admin)
    return (
      <Card>
        <Empty title="Only for admins">Ask an admin of this workspace for a key.</Empty>
      </Card>
    );
  if (!found.data) return <Bones />;
  const origin = typeof location === 'undefined' ? '' : location.origin;
  const example = `curl ${origin}/api/v1/ask \\\n  -H "Authorization: Bearer sanad_sk_…" \\\n  -H "Content-Type: application/json" \\\n  -d '{"question": "How long does a refund take?"}'`;
  return (
    <div className="grid max-w-3xl gap-5">
      <Card>
        <form
          className="flex items-end gap-3 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            make.mutate();
          }}
        >
          <div className="flex-1">
            <Field label="New key for">
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                maxLength={80}
                placeholder="Our CRM"
              />
            </Field>
          </div>
          <Button type="submit" look="main" busy={make.isPending}>
            Make a key
          </Button>
        </form>
        {fresh && <Secret text={fresh} note="Copy it now. Sanad keeps only a fingerprint of it." />}
        <ul>
          {found.data.map((k) => (
            <li
              key={k.id}
              className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-2.5"
            >
              <span className="min-w-32 flex-1 font-medium">{k.name}</span>
              <code className="font-mono text-sm text-soft">{k.hint}</code>
              <span className="text-sm text-soft">
                {k.lastUsedAt ? `Used ${ago(k.lastUsedAt)}` : 'Never used'}
              </span>
              <Confirm
                title={`Delete the key “${k.name}”?`}
                text="Programs that use it stop working at once."
                action="Delete"
                onYes={() => remove.mutate(k.id)}
              >
                {(ask) => (
                  <Button look="quiet" size="icon" aria-label={`Delete ${k.name}`} onClick={ask}>
                    <IconTrash size={17} />
                  </Button>
                )}
              </Confirm>
            </li>
          ))}
        </ul>
      </Card>
      <Card>
        <CardHead
          title="Ask a question"
          note="The answer says if it is known, and brings the sentences it rests on."
        >
          <Copy text={example} />
        </CardHead>
        <pre className="relative thin-scroll overflow-x-auto rounded-b-lg bg-rail px-4 py-3 font-mono text-sm text-[#dbe6f5]">
          {example}
        </pre>
      </Card>
    </div>
  );
}

const EVENTS: Record<string, string> = {
  'conversation.waiting': 'A visitor waits for a person',
  'gap.opened': 'A new question without an answer',
  'source.failed': 'A source could not be read',
  'exam.finished': 'An exam is finished',
};

export function Webhooks() {
  const { wsPath } = useDesk();
  const admin = may(useWorkspace().data?.role, 'admin');
  const found = useShared<Webhook[]>('webhooks');
  const [url, setUrl] = useState('');
  const [events, setEvents] = useState(Object.keys(EVENTS));
  const [log, setLog] = useState<Webhook | null>(null);
  const make = useChange({
    run: () => api(`${wsPath}/webhooks`, 'POST', { url, events }),
    done: () => setUrl(''),
  });
  const change = useChange({
    run: ({ id, active }: { id: string; active: boolean }) =>
      api(`${wsPath}/webhooks/${id}`, 'PATCH', { active }),
  });
  const remove = useChange({
    run: (id: string) => api(`${wsPath}/webhooks/${id}`, 'DELETE'),
    say: 'Webhook removed',
  });
  if (!admin)
    return (
      <Card>
        <Empty title="Only for admins">Ask an admin of this workspace.</Empty>
      </Card>
    );
  if (!found.data) return <Bones />;
  return (
    <div className="grid max-w-3xl gap-5">
      {found.data.map((hook) => (
        <Card key={hook.id} className="grid gap-3 p-4">
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <p className="font-semibold break-all">{hook.url}</p>
              <p className="text-sm text-soft">{hook.events.map((e) => EVENTS[e]).join('. ')}</p>
            </div>
            {hook.last && (
              <Pill tone={hook.last.error ? 'red' : 'green'}>
                {hook.last.error ? 'Last call failed' : `Answered ${hook.last.status}`}
              </Pill>
            )}
          </div>
          <p className="flex flex-wrap items-center gap-2 text-sm text-soft">
            Secret for the signature <code className="font-mono">{hook.secret.slice(0, 10)}…</code>{' '}
            <Copy text={hook.secret} />
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={() => setLog(hook)}>
              Calls
            </Button>
            <Button
              size="sm"
              look="quiet"
              className="text-red"
              onClick={() => remove.mutate(hook.id)}
            >
              Remove
            </Button>
            <div className="ml-auto">
              <Switch
                label="On"
                checked={hook.active}
                onChange={(active) => change.mutate({ id: hook.id, active })}
              />
            </div>
          </div>
        </Card>
      ))}
      <Card>
        <CardHead title="New webhook" />
        <form
          className="grid gap-4 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            make.mutate();
          }}
        >
          <Field label="Address">
            <Input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              required
              placeholder="https://example.com/sanad"
            />
          </Field>
          <fieldset className="grid gap-2">
            <legend className="mb-1.5 font-medium">Call it when</legend>
            {Object.entries(EVENTS).map(([key, text]) => (
              <label key={key} className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  className="size-4 accent-blue"
                  checked={events.includes(key)}
                  onChange={(e) =>
                    setEvents(e.target.checked ? [...events, key] : events.filter((x) => x !== key))
                  }
                />
                {text}
              </label>
            ))}
          </fieldset>
          <Button
            type="submit"
            look="main"
            className="justify-self-start"
            busy={make.isPending}
            disabled={!events.length}
          >
            Add it
          </Button>
        </form>
      </Card>
      <Dialog open={log !== null} onClose={() => setLog(null)} title="Calls" note={log?.url} wide>
        {log && <Calls hook={log.id} />}
      </Dialog>
    </div>
  );
}

function Calls({ hook }: { hook: string }) {
  const { wsPath } = useDesk();
  const { data } = useShared<Delivery[]>(`webhooks/${hook}/deliveries`);
  const test = useChange({
    run: () => api(`${wsPath}/webhooks/${hook}/test`, 'POST'),
    say: 'Test call sent. Open this list again in a moment.',
  });
  return (
    <div className="grid gap-3">
      <Button
        size="sm"
        className="justify-self-start"
        busy={test.isPending}
        onClick={() => test.mutate()}
      >
        Send a test
      </Button>
      {!data && <Bones />}
      {data?.length === 0 && <p className="text-soft">No calls yet.</p>}
      <ul>
        {data?.map((d) => (
          <li key={d.id} className="flex flex-wrap items-center gap-3 border-t border-line py-2">
            <Pill tone={d.deliveredAt ? 'green' : 'red'}>{d.status ?? 'No answer'}</Pill>
            <span className="min-w-40 flex-1">
              {d.event}
              {d.error && <span className="block text-sm text-soft">{d.error}</span>}
            </span>
            <span className="text-sm text-soft num">
              {d.attempts > 1 && `${d.attempts} tries, `}
              {seconds(d.ms)}, {fullDate(d.at)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Account() {
  const client = useQueryClient();
  const { data } = useMe();
  const [now, setNow] = useState('');
  const [next, setNext] = useState('');
  const rename = useChange({
    run: (name: string) => api('/me', 'PATCH', { name }),
    done: () => void client.invalidateQueries({ queryKey: ['me'] }),
    say: 'Saved',
  });
  const password = useChange({
    run: () => api('/me/password', 'POST', { now, new: next }),
    done: () => {
      setNow('');
      setNext('');
    },
    say: 'Password changed. Other devices are signed out.',
  });
  if (!data?.account) return <Bones />;
  return (
    <div className="grid max-w-xl gap-5">
      <Card className="p-4">
        <SaveText
          key={data.account.name}
          label="Your name"
          hint="Visitors see it when you join a chat"
          value={data.account.name}
          max={120}
          onSave={(name) => rename.mutate(name)}
        />
      </Card>
      <Card>
        <form
          className="grid gap-4 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            password.mutate();
          }}
        >
          <Field label="Password now">
            <Input
              type="password"
              autoComplete="current-password"
              value={now}
              onChange={(e) => setNow(e.target.value)}
              required
            />
          </Field>
          <Field label="New password" hint="At least 10 characters">
            <Input
              type="password"
              autoComplete="new-password"
              minLength={10}
              value={next}
              onChange={(e) => setNext(e.target.value)}
              required
            />
          </Field>
          <Button type="submit" className="justify-self-start" busy={password.isPending}>
            Change the password
          </Button>
        </form>
      </Card>
    </div>
  );
}
