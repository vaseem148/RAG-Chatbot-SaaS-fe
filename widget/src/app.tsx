import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Answer } from '../../shared/answer';
import { ClosedLink, OpenLink } from '../../shared/icons';
import { WORDS, fill, guess, type Words } from '../../shared/strings';
import type { Citation, Language, Message, Part } from '../../shared/types';
import { Refused, type Api, type Config, type Status } from './api';
import { Close, Dots, Human, Plus, Send } from './icons';
import { Reader } from './reader';
import type { Controls } from './index';

interface Props {
  api: Api;
  config: Config;
  onReady: (controls: Controls) => void;
}

interface Draft {
  step: string;
  parts: Part[];
  citations: Citation[];
}

const DAY = 24 * 60 * 60 * 1000;
const narrow = () => matchMedia('(max-width: 560px)').matches;

export function App({ api, config: given, onReady }: Props) {
  const [config, setConfig] = useState(given);
  const [open, setOpen] = useState(false);
  const [language, setLanguage] = useState<Language>(() =>
    guess(
      document.documentElement.lang === 'en' ? navigator.language : document.documentElement.lang,
    ),
  );
  const [talk, setTalk] = useState<string | undefined>(() => {
    const { talk, at = 0 } = api.saved;
    return Date.now() - at < DAY ? talk : undefined;
  });
  const [messages, setMessages] = useState<Message[]>([]);
  const [status, setStatus] = useState<Status>('bot');
  const [person, setPerson] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [text, setText] = useState('');
  const [problem, setProblem] = useState('');
  const [shown, setShown] = useState<{ message: Message; index: number } | null>(null);
  const [form, setForm] = useState(false);
  const [unread, setUnread] = useState(0);
  const [menu, setMenu] = useState(false);

  const words = WORDS[language];
  const busy = draft !== null;
  const launcher = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const isOpen = useRef(open);
  isOpen.current = open;

  const add = useCallback((message: Message) => {
    setMessages((all) =>
      all.some((m) => m.id === message.id)
        ? all.map((m) => (m.id === message.id ? message : m))
        : [...all.filter((m) => m.id !== 'sending'), message].sort((a, b) => a.seq - b.seq),
    );
  }, []);

  const load = useCallback(
    async (id: string) => {
      try {
        const saved = await api.talk(id);
        setMessages(saved.messages);
        setStatus(saved.status);
        setPerson(saved.person);
        const last = saved.messages.findLast((m) => m.role === 'visitor');
        if (last) setLanguage(last.language);
      } catch (error) {
        // The conversation is gone, for example because the company deletes old ones. Begin a new one.
        if (error instanceof Refused) {
          api.save({ talk: undefined });
          setTalk(undefined);
          setMessages([]);
        }
      }
    },
    [api],
  );

  // A conversation from before is only read when the chat opens. Most visitors never open it.
  const loaded = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (open && talk && loaded.current !== talk && !busy) {
      loaded.current = talk;
      if (messages.length === 0) void load(talk);
    }
  }, [open, talk, busy, messages.length, load]);

  const listen = Boolean(talk) && (open || status === 'waiting' || status === 'person');
  useEffect(() => {
    if (!listen || !talk) return;
    return api.live(talk, (event) => {
      if (event.type === 'message' && event.message) {
        add(event.message);
        if (event.message.role === 'person') {
          setPerson(event.message.author);
          setStatus('person');
          if (!isOpen.current) setUnread((n) => n + 1);
        }
      } else if (event.type === 'status' && event.status) {
        setStatus(event.status);
        if (event.status !== 'person') setPerson(null);
      } else if (event.type === 'resync') void load(talk);
    });
  }, [api, talk, listen, add, load]);

  const ask = useCallback(
    async (question: string) => {
      const clean = question.trim();
      if (!clean || busy) return;
      setProblem('');
      setText('');
      setMenu(false);
      setForm(false);
      setDraft({ step: '', parts: [], citations: [] });
      setMessages((all) => [
        ...all,
        { ...EMPTY, id: 'sending', seq: 1e9, role: 'visitor', text: clean },
      ]);
      let answered = false;
      try {
        await api.ask(clean, talk, {
          conversation: ({ id, visitor }) => {
            api.save({ talk: id, ...(visitor ? { visitor } : {}) });
            loaded.current = id;
            setTalk(id);
          },
          message: (message) => {
            add(message);
            answered = true;
            if (message.role === 'visitor') setLanguage(message.language);
            else setDraft(null);
          },
          step: ({ name, sources, passages }) =>
            setDraft(
              (d) =>
                d && {
                  ...d,
                  step:
                    name === 'write'
                      ? 'writing'
                      : passages
                        ? `reading:${passages}`
                        : `looking:${sources ?? ''}`,
                },
            ),
          part: ({ part, citations }) =>
            setDraft(
              (d) =>
                d && { ...d, parts: [...d.parts, part], citations: [...d.citations, ...citations] },
            ),
          error: ({ message }) => setProblem(message),
          done: () => undefined,
        });
      } catch (error) {
        if (!answered) {
          setMessages((all) => all.filter((m) => m.id !== 'sending'));
          setText(clean);
        }
        setProblem(error instanceof Refused ? error.message : 'offline');
      } finally {
        setDraft(null);
      }
    },
    [api, talk, busy, add],
  );

  const show = useCallback(() => {
    setOpen(true);
    setUnread(0);
  }, []);
  const hide = useCallback(() => {
    setOpen(false);
    setShown(null);
    setMenu(false);
    launcher.current?.focus();
  }, []);

  const latestAsk = useRef(ask);
  latestAsk.current = ask;
  const isBusy = useRef(busy);
  isBusy.current = busy;
  // The page may ask while an answer is still on its way.
  const next = useRef('');
  useEffect(() => {
    if (busy || !next.current) return;
    const question = next.current;
    next.current = '';
    void latestAsk.current(question);
  }, [busy]);
  useEffect(() => {
    onReady({
      open: show,
      close: hide,
      ask: (question) => {
        show();
        if (isBusy.current) next.current = question;
        else if (question.trim()) void latestAsk.current(question);
      },
      set: ({ look, ...rest }) =>
        setConfig((now) => ({ ...now, ...rest, look: { ...now.look, ...look } })),
    });
  }, [onReady, show, hide]);

  useEffect(() => {
    if (!open) return;
    if (!narrow()) input.current?.focus();
    // On a phone the chat covers the page, which must not scroll behind it.
    if (!narrow()) return;
    const page = document.documentElement;
    const before = page.style.overflow;
    page.style.overflow = 'hidden';
    return () => {
      page.style.overflow = before;
    };
  }, [open]);

  // Stay at the end, except when an answer is longer than the window: then its beginning matters.
  const count = messages.length;
  useLayoutEffect(() => {
    const box = list.current;
    const last = box?.querySelector<HTMLElement>('[data-last]');
    if (!box || !open) return;
    const top = last ? last.offsetTop - 12 : box.scrollHeight;
    box.scrollTo({
      top: last && last.offsetHeight > box.clientHeight - 40 ? top : box.scrollHeight,
    });
  }, [count, draft, open, form, problem, language]);

  const startAgain = () => {
    api.save({ talk: undefined });
    loaded.current = undefined;
    setTalk(undefined);
    setMessages([]);
    setStatus('bot');
    setPerson(null);
    setShown(null);
    setForm(false);
    setProblem('');
    setMenu(false);
    input.current?.focus();
  };

  const callPerson = async (name: string, email: string) => {
    if (!talk) return;
    try {
      add(await api.person(talk, name, email));
      setForm(false);
      setStatus('waiting');
    } catch (error) {
      setProblem(error instanceof Refused ? error.message : 'offline');
    }
  };

  const look = config.look;
  const onColour = useMemo(() => inkOn(look.colour), [look.colour]);
  const last = messages[messages.length - 1];
  const style = { '--brand': look.colour, '--on': onColour };

  return (
    <div
      className="root"
      style={style}
      data-side={look.side}
      data-corners={look.corners}
      dir={language === 'ar' ? 'rtl' : 'ltr'}
      lang={language === 'tl' ? 'ta-Latn' : language}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return;
        if (shown) setShown(null);
        else if (open) hide();
      }}
    >
      {!open && unread > 0 && last && (
        <button type="button" className="peek" onClick={show}>
          <b>{last.author}</b>
          <span>{last.text}</span>
        </button>
      )}
      <button
        ref={launcher}
        type="button"
        className="launch"
        aria-expanded={open}
        onClick={show}
        hidden={open}
      >
        <ClosedLink size={20} />
        <span>{look.launcher}</span>
        {unread > 0 && <em>{unread}</em>}
      </button>

      {open && (
        <div
          className="panel"
          role="dialog"
          aria-label={look.launcher}
          data-reading={shown ? '' : undefined}
        >
          {shown && talk && (
            <Reader
              key={`${shown.message.id}:${shown.index}`}
              api={api}
              talk={talk}
              message={shown.message}
              index={shown.index}
              words={words}
              onClose={() => setShown(null)}
            />
          )}
          <div className="chat">
            <header>
              <div>
                <strong>{config.company}</strong>
                <small>
                  {person
                    ? fill(words.withPerson, { name: person })
                    : fill(words.onlyFrom, { name: config.company })}
                </small>
              </div>
              <button
                type="button"
                className="plain"
                aria-label={words.more}
                aria-expanded={menu}
                onClick={() => setMenu(!menu)}
              >
                <Dots />
              </button>
              <button type="button" className="plain" aria-label={words.close} onClick={hide}>
                <Close />
              </button>
              {menu && (
                <div className="menu">
                  <button type="button" onClick={startAgain}>
                    <Plus size={17} /> {words.newChat}
                  </button>
                  {config.person && status === 'bot' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMenu(false);
                        if (talk) setForm(true);
                        else void ask(words.person);
                      }}
                    >
                      <Human size={17} /> {words.person}
                    </button>
                  )}
                </div>
              )}
            </header>

            <div className="talk" ref={list} role="log" aria-live="polite">
              <div className="hello">
                <p>{config.greeting}</p>
                {count === 0 && !busy && config.suggestions.length > 0 && (
                  <>
                    <small>{words.tryThese}</small>
                    {config.suggestions.map((question) => (
                      <button key={question} type="button" onClick={() => void ask(question)}>
                        {question}
                      </button>
                    ))}
                  </>
                )}
              </div>
              {messages.map((message, i) => (
                <Row
                  key={message.id}
                  message={message}
                  words={words}
                  last={i === count - 1 && !busy}
                  person={config.person && status === 'bot'}
                  active={shown?.message.id === message.id ? shown.index : null}
                  onOpen={(index) => setShown({ message, index })}
                  onPerson={() => setForm(true)}
                  onRate={(rating, note) => {
                    if (!talk) return;
                    void api.rate(talk, message.id, rating, note).catch(() => undefined);
                    setMessages((all) =>
                      all.map((m) => (m.id === message.id ? { ...m, rating } : m)),
                    );
                  }}
                />
              ))}
              {draft && (
                <div className="row bot" data-last="">
                  {draft.parts.length > 0 ? (
                    <Answer parts={draft.parts} citations={draft.citations} words={words} />
                  ) : (
                    <p className="step">{stepText(draft.step, words)}</p>
                  )}
                </div>
              )}
              {form && (
                <PersonForm
                  words={words}
                  needEmail={!config.personHere}
                  onSend={callPerson}
                  onCancel={() => setForm(false)}
                />
              )}
              {status === 'waiting' && !busy && <p className="note">{words.waiting}</p>}
              {problem && (
                <p className="problem" role="alert">
                  {problem === 'offline' ? words.offline : problem}
                </p>
              )}
            </div>

            <form
              className="write"
              onSubmit={(event) => {
                event.preventDefault();
                void ask(text);
              }}
            >
              <textarea
                ref={input}
                rows={1}
                value={text}
                placeholder={words.ask}
                aria-label={words.ask}
                maxLength={2000}
                enterkeyhint="send"
                onInput={(event) => setText(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
                    event.preventDefault();
                    void ask(text);
                  }
                }}
              />
              <button type="submit" aria-label={words.send} disabled={!text.trim() || busy}>
                <Send size={20} />
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

const EMPTY: Message = {
  id: '', seq: 0, role: 'visitor', text: '', language: 'en', author: '', parts: [], citations: [],
  outcome: null, writer: null, rating: null, at: '',
}; // prettier-ignore

function stepText(step: string, words: Words): string {
  const [name, n] = step.split(':');
  if (name === 'writing') return words.writing;
  if (name === 'reading') return fill(words.reading, { n: n ?? '' });
  return n ? fill(words.looking, { n }) : '…';
}

interface RowProps {
  message: Message;
  words: Words;
  last: boolean;
  person: boolean;
  active: number | null;
  onOpen: (index: number) => void;
  onPerson: () => void;
  onRate: (rating: -1 | 1, note?: string) => void;
}

function Row({ message, words, last, person, active, onOpen, onPerson, onRate }: RowProps) {
  const mark = last ? '' : undefined;
  if (message.role === 'event') {
    return (
      <p className="note" data-last={mark}>
        {message.text}
      </p>
    );
  }
  if (message.role === 'visitor') {
    return (
      <div className="row visitor" data-last={mark} dir="auto">
        {message.text}
      </div>
    );
  }
  if (message.role === 'person') {
    return (
      <div className="row person" data-last={mark}>
        <small>{message.author}</small>
        <p dir="auto">{message.text}</p>
      </div>
    );
  }
  const unknown = message.outcome === 'unknown';
  const rated = ['answered', 'partly', 'disagree'].includes(message.outcome ?? '');
  return (
    <div className="row bot" data-last={mark} data-unknown={unknown ? '' : undefined}>
      {unknown && <OpenLink size={22} className="open-sign" />}
      <Answer
        parts={message.parts}
        citations={message.citations}
        words={words}
        active={active}
        onOpen={onOpen}
      />
      {last && unknown && person && (
        <button type="button" className="call" onClick={onPerson}>
          <Human size={17} /> {words.person}
        </button>
      )}
      {last && rated && <Rate rating={message.rating} words={words} onRate={onRate} />}
    </div>
  );
}

function Rate({
  rating,
  words,
  onRate,
}: {
  rating: -1 | 1 | null;
  words: Words;
  onRate: (r: -1 | 1, note?: string) => void;
}) {
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);
  if (rating === 1 || sent) return <p className="rate">{words.thanks}</p>;
  if (rating === -1) {
    return (
      <form
        className="rate"
        onSubmit={(event) => {
          event.preventDefault();
          onRate(-1, note);
          setSent(true);
        }}
      >
        <input
          value={note}
          placeholder={words.whatMissing}
          aria-label={words.whatMissing}
          maxLength={500}
          onInput={(e) => setNote(e.currentTarget.value)}
        />
        <button type="submit">{words.leave}</button>
      </form>
    );
  }
  return (
    <p className="rate">
      {words.helped}
      <button type="button" onClick={() => onRate(1)}>
        {words.yes}
      </button>
      <button type="button" onClick={() => onRate(-1)}>
        {words.no}
      </button>
    </p>
  );
}

interface FormProps {
  words: Words;
  needEmail: boolean;
  onSend: (name: string, email: string) => Promise<void>;
  onCancel: () => void;
}

function PersonForm({ words, needEmail, onSend, onCancel }: FormProps) {
  const [sending, setSending] = useState(false);
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => first.current?.focus(), []);
  return (
    <form
      className="ask-person"
      data-last=""
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        setSending(true);
        void onSend(String(data.get('name')), String(data.get('email'))).finally(() =>
          setSending(false),
        );
      }}
    >
      <label>
        {words.yourName}
        <input ref={first} name="name" autocomplete="name" maxLength={120} />
      </label>
      <label>
        {words.yourEmail}
        <input
          name="email"
          type="email"
          autocomplete="email"
          maxLength={254}
          required={needEmail}
        />
        <small>{words.personHint}</small>
      </label>
      <div>
        <button type="submit" className="call" disabled={sending}>
          {words.call}
        </button>
        <button type="button" className="quiet" onClick={onCancel}>
          {words.cancel}
        </button>
      </div>
    </form>
  );
}

/** Black or white, whichever can be read better on the company's colour. */
function inkOn(hex: string): string {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return 1.05 / (light + 0.05) >= (light + 0.05) / 0.05 ? '#fff' : '#111';
}
