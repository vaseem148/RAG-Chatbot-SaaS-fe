'use client';

import { IconPlus, IconX } from '@tabler/icons-react';
import { useEffect, useRef, useState } from 'react';
import { Bones, Button, Card, CardHead, Empty, Page, Pill, Problem } from '@/components/ui/basics';
import { Choice, Copy, Field, Input, Switch, Textarea } from '@/components/ui/form';
import { api } from '@/lib/api';
import { cn } from '@/lib/cn';
import { useBot, useChange, useDesk, useWorkspace } from '@/lib/data';
import { ago, bare, may } from '@/lib/format';
import type { Bot, Contact, Look } from '@/lib/types';

const COLOURS = ['#1b5fd0', '#0b6e4f', '#a1321f', '#6a3d7c', '#8a5a00', '#1c2733'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

interface Draft {
  greeting: string;
  suggestions: string[];
  look: Look;
  contact: Contact;
}

const draftOf = (bot: Bot): Draft => ({
  greeting: bot.greeting,
  suggestions: bot.suggestions,
  look: bot.look,
  contact: bot.contact,
});

export default function WidgetPage() {
  const bot = useBot<Bot>('');
  if (bot.error && !bot.data) return <Problem error={bot.error} />;
  if (!bot.data) return <Bones rows={8} />;
  if (bot.data.purpose === 'internal')
    return (
      <Page title="Widget">
        <Card>
          <Empty title="This bot is for the team">
            It answers only here in the desk. Make a second bot for your visitors.
          </Empty>
        </Card>
      </Page>
    );
  return <Studio key={bot.data.id} bot={bot.data} />;
}

function Studio({ bot }: { bot: Bot }) {
  const { path } = useDesk();
  const admin = may(useWorkspace().data?.role, 'admin');
  const [draft, setDraft] = useState(() => draftOf(bot));
  const [saved, setSaved] = useState(() => JSON.stringify(draftOf(bot)));
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(false);
  const save = useChange({
    run: () =>
      api(path, 'PATCH', { ...draft, suggestions: draft.suggestions.filter((s) => s.trim()) }),
    done: () => setSaved(JSON.stringify(draft)),
    say: 'Saved. Your website shows it with the next page view.',
  });
  const turn = useChange({
    run: (enabled: boolean) => api(path, 'PATCH', { enabled }),
    say: (_, on) => (on ? 'The chat is on' : 'The chat is off, on every website'),
  });

  useEffect(() => {
    const listen = (event: MessageEvent) =>
      event.origin === location.origin && event.data?.sanadPreview && setReady(true);
    addEventListener('message', listen);
    return () => removeEventListener('message', listen);
  }, []);
  useEffect(() => {
    if (!ready) return;
    const { greeting, suggestions, look, contact } = draft;
    frame.current?.contentWindow?.postMessage(
      {
        sanad: {
          greeting,
          suggestions: suggestions.filter(Boolean),
          look,
          company: contact.company,
        },
      },
      location.origin,
    );
  }, [draft, ready]);

  const set = (change: Partial<Draft>) => setDraft((d) => ({ ...d, ...change }));
  const look = (change: Partial<Look>) => set({ look: { ...draft.look, ...change } });
  const contact = (change: Partial<Contact>) => set({ contact: { ...draft.contact, ...change } });
  const hours = draft.contact.hours;
  const changed = JSON.stringify(draft) !== saved;

  return (
    <Page
      wide
      title="Widget"
      note="The chat on your website. The preview is the real thing, ask it something."
      actions={
        admin && (
          <>
            {changed && (
              <Button look="quiet" onClick={() => setDraft(JSON.parse(saved) as Draft)}>
                Undo changes
              </Button>
            )}
            <Button
              look="main"
              disabled={!changed}
              busy={save.isPending}
              onClick={() => save.mutate()}
            >
              Save
            </Button>
          </>
        )
      }
    >
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_30rem]">
        <div className="grid gap-5">
          <Install bot={bot} />
          <fieldset disabled={!admin} className="grid gap-5">
            <Card>
              <CardHead title="Look" />
              <div className="grid gap-5 p-4 sm:grid-cols-2">
                <div className="grid content-start gap-1.5">
                  <span className="font-medium">Colour</span>
                  <div className="flex flex-wrap items-center gap-2">
                    {COLOURS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        aria-label={c}
                        aria-pressed={draft.look.colour === c}
                        onClick={() => look({ colour: c })}
                        className="size-8 rounded-md outline-offset-2 aria-pressed:outline-2 aria-pressed:outline-ink"
                        style={{ background: c }}
                      />
                    ))}
                    <input
                      type="color"
                      aria-label="Another colour"
                      value={draft.look.colour}
                      onChange={(e) => look({ colour: e.target.value })}
                      className="h-8 w-11 cursor-pointer rounded-md border border-edge bg-white p-0.5"
                    />
                  </div>
                </div>
                <Field label="Text on the button">
                  <Input
                    value={draft.look.launcher}
                    maxLength={30}
                    onChange={(e) => look({ launcher: e.target.value })}
                  />
                </Field>
                <div className="grid content-start justify-items-start gap-1.5">
                  <span className="font-medium">Corners</span>
                  <Choice
                    label="Corners"
                    value={draft.look.corners}
                    onChange={(corners) => look({ corners })}
                    options={[
                      { value: 'sharp', text: 'Sharp' },
                      { value: 'soft', text: 'Soft' },
                      { value: 'round', text: 'Round' },
                    ]}
                  />
                </div>
                <div className="grid content-start justify-items-start gap-1.5">
                  <span className="font-medium">Side</span>
                  <Choice
                    label="Side"
                    value={draft.look.side}
                    onChange={(side) => look({ side })}
                    options={[
                      { value: 'left', text: 'Left' },
                      { value: 'right', text: 'Right' },
                    ]}
                  />
                </div>
              </div>
            </Card>
            <Card>
              <CardHead title="Words" />
              <div className="grid gap-5 p-4">
                <Field label="Company name">
                  <Input
                    value={draft.contact.company}
                    maxLength={80}
                    onChange={(e) => contact({ company: e.target.value })}
                  />
                </Field>
                <Field label="Greeting">
                  <Textarea
                    value={draft.greeting}
                    maxLength={300}
                    onChange={(e) => set({ greeting: e.target.value })}
                  />
                </Field>
                <div className="grid gap-1.5">
                  <span className="font-medium">Questions to start with</span>
                  {draft.suggestions.map((s, i) => (
                    <div key={i} className="flex gap-1.5">
                      <Input
                        aria-label={`Question ${i + 1}`}
                        value={s}
                        maxLength={120}
                        onChange={(e) =>
                          set({
                            suggestions: draft.suggestions.map((x, n) =>
                              n === i ? e.target.value : x,
                            ),
                          })
                        }
                      />
                      <Button
                        look="quiet"
                        size="icon"
                        aria-label={`Remove question ${i + 1}`}
                        onClick={() =>
                          set({ suggestions: draft.suggestions.filter((_, n) => n !== i) })
                        }
                      >
                        <IconX size={17} />
                      </Button>
                    </div>
                  ))}
                  {draft.suggestions.length < 6 && (
                    <Button
                      size="sm"
                      look="quiet"
                      className="justify-self-start"
                      onClick={() => set({ suggestions: [...draft.suggestions, ''] })}
                    >
                      <IconPlus size={16} /> Add a question
                    </Button>
                  )}
                </div>
              </div>
            </Card>
            <Card>
              <CardHead title="People" />
              <div className="grid gap-5 p-4">
                <Switch
                  label="Visitors can ask for a person"
                  note="You find them under Chats. When nobody is there, the chat asks for an email address."
                  checked={draft.contact.person}
                  onChange={(person) => contact({ person })}
                />
                {draft.contact.person && (
                  <Switch
                    label="Only at certain hours"
                    checked={hours !== null}
                    onChange={(on) =>
                      contact({
                        hours: on ? { days: [0, 1, 2, 3, 4], from: '09:00', to: '18:00' } : null,
                      })
                    }
                  />
                )}
                {draft.contact.person && hours && (
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex gap-1">
                      {DAYS.map((d, i) => (
                        <button
                          key={d}
                          type="button"
                          aria-pressed={hours.days.includes(i)}
                          onClick={() =>
                            contact({
                              hours: {
                                ...hours,
                                days: hours.days.includes(i)
                                  ? hours.days.filter((x) => x !== i)
                                  : [...hours.days, i].sort(),
                              },
                            })
                          }
                          className="h-9 rounded-md border border-edge px-2.5 text-sm aria-pressed:border-rail aria-pressed:bg-rail aria-pressed:text-white"
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                    <Input
                      type="time"
                      aria-label="From"
                      className="w-28"
                      value={hours.from}
                      onChange={(e) => contact({ hours: { ...hours, from: e.target.value } })}
                    />
                    <span>to</span>
                    <Input
                      type="time"
                      aria-label="Until"
                      className="w-28"
                      value={hours.to}
                      onChange={(e) => contact({ hours: { ...hours, to: e.target.value } })}
                    />
                  </div>
                )}
              </div>
            </Card>
          </fieldset>
          <Sites bot={bot} admin={admin} />
          {admin && (
            <Card className="p-4">
              <Switch
                label={bot.enabled ? 'The chat is on' : 'The chat is off'}
                note="Off means: the button disappears from every website at once."
                checked={bot.enabled}
                onChange={(on) => turn.mutate(on)}
              />
            </Card>
          )}
        </div>
        <div className="xl:sticky xl:top-5">
          <iframe
            ref={frame}
            title="Preview of the chat"
            src={`/preview.html?bot=${bot.key}`}
            className="h-[46rem] max-h-[calc(100dvh-7rem)] w-full rounded-lg border border-line bg-white"
          />
        </div>
      </div>
    </Page>
  );
}

const RESULTS: Record<string, { tone: 'green' | 'amber' | 'red'; text: string }> = {
  found: { tone: 'green', text: 'The code is there, with this bot.' },
  other_bot: { tone: 'amber', text: 'There is a Sanad chat, but with another bot.' },
  incomplete: { tone: 'amber', text: 'The script is there, but data-bot is missing.' },
  missing: { tone: 'red', text: 'The code is not on this page.' },
};

function Install({ bot }: { bot: Bot }) {
  const { path } = useDesk();
  const [url, setUrl] = useState('');
  const [result, setResult] = useState<{
    result: string;
    url: string;
    allowed: boolean;
    policy: boolean;
  } | null>(null);
  const origin = typeof location === 'undefined' ? '' : location.origin;
  const code = `<script src="${origin}/widget.js" data-bot="${bot.key}" async></script>`;
  const check = useChange({
    run: () => api<NonNullable<typeof result>>(`${path}/check`, 'POST', { url }),
    done: setResult,
  });
  return (
    <Card>
      <CardHead
        title="Put it on your website"
        note="Paste this line before </body>, on every page that should have the chat."
      >
        <Copy text={code} label="Copy the line" />
      </CardHead>
      <div className="grid gap-4 p-4">
        <pre className="thin-scroll overflow-x-auto rounded-md bg-rail px-4 py-3 font-mono text-sm text-[#dbe6f5]">
          <code>{code}</code>
        </pre>
        <form
          className="flex flex-wrap gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            check.mutate();
          }}
        >
          <Input
            aria-label="Page to check"
            placeholder="www.example.com"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
            className="min-w-52 flex-1"
          />
          <Button type="submit" busy={check.isPending}>
            Is it there?
          </Button>
        </form>
        {result && (
          <div role="status" className="grid gap-1">
            <p
              className={cn(
                { green: 'text-green', amber: 'text-amber', red: 'text-red' }[
                  RESULTS[result.result]?.tone ?? 'red'
                ],
              )}
            >
              {RESULTS[result.result]?.text}
            </p>
            {!result.allowed && (
              <p className="text-amber">
                {bare(result.url)} is not on the list of allowed websites below.
              </p>
            )}
            {result.policy && (
              <p className="text-amber">
                The page has a Content-Security-Policy. It must name {origin} under script-src and
                connect-src.
              </p>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}

function Sites({ bot, admin }: { bot: Bot; admin: boolean }) {
  const { path } = useDesk();
  const [site, setSite] = useState('');
  const change = useChange({
    run: (allowedSites: string[]) => api(path, 'PATCH', { allowedSites }),
    done: () => setSite(''),
  });
  const blocked = bot.sites.filter((s) => !s.allowed);
  return (
    <Card>
      <CardHead
        title="Allowed websites"
        note={
          bot.allowedSites.length
            ? 'The chat appears only here. *.example.com means all of its subdomains.'
            : 'Every website may show this chat. Add yours to stop others.'
        }
      />
      <ul>
        {bot.allowedSites.map((name) => {
          const seen = bot.sites.find((s) => s.allowed && bare(s.origin) === name);
          return (
            <li
              key={name}
              className="flex items-center gap-3 border-b border-line py-1.5 pr-2 pl-4"
            >
              <span className="flex-1">{name}</span>
              <span className="text-sm text-soft">
                {seen
                  ? `Opened ${seen.opens} times, last ${ago(seen.lastSeenAt)}`
                  : 'Not seen there yet'}
              </span>
              {admin && (
                <Button
                  look="quiet"
                  size="icon"
                  aria-label={`Remove ${name}`}
                  onClick={() => change.mutate(bot.allowedSites.filter((s) => s !== name))}
                >
                  <IconX size={17} />
                </Button>
              )}
            </li>
          );
        })}
        {blocked.map((s) => (
          <li key={s.origin} className="flex items-center gap-3 border-b border-line px-4 py-2">
            <span className="flex-1">
              {bare(s.origin)} <Pill tone="red">Blocked</Pill>
            </span>
            <span className="text-sm text-soft">Tried {s.opens} times</span>
            {admin && (
              <Button
                size="sm"
                onClick={() => change.mutate([...bot.allowedSites, bare(s.origin)])}
              >
                Allow it
              </Button>
            )}
          </li>
        ))}
      </ul>
      {admin && (
        <form
          className="flex gap-2 p-4"
          onSubmit={(e) => {
            e.preventDefault();
            change.mutate([...bot.allowedSites, site]);
          }}
        >
          <Input
            aria-label="Website to allow"
            placeholder="www.example.com"
            value={site}
            onChange={(e) => setSite(e.target.value)}
            required
          />
          <Button type="submit">Allow</Button>
        </form>
      )}
    </Card>
  );
}
