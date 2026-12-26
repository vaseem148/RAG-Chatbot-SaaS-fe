import { readEvents } from '../../shared/stream';
import type { Citation, CitedPage, Message, Part } from '../../shared/types';

export interface Config {
  name: string;
  company: string;
  greeting: string;
  suggestions: string[];
  look: {
    colour: string;
    side: 'left' | 'right';
    launcher: string;
    corners: 'sharp' | 'soft' | 'round';
  };
  person: boolean;
  personHere: boolean;
  ready: boolean;
}

export type Status = 'bot' | 'waiting' | 'person' | 'closed';

export interface Talk {
  id: string;
  status: Status;
  person: string | null;
  messages: Message[];
}

export interface Events {
  conversation: (data: { id: string; no: number; visitor?: string }) => void;
  message: (data: Message) => void;
  step: (data: { name: 'search' | 'read' | 'write'; sources?: number; passages?: number }) => void;
  part: (data: { part: Part; citations: Citation[] }) => void;
  error: (data: { code: string; message: string }) => void;
  done: () => void;
}

export class Refused extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

/** The visitor's token lives in the storage of the website, so each website has its own visitors. */
export class Api {
  private readonly store: string;

  constructor(
    private readonly base: string,
    key: string,
  ) {
    this.base = `${base}/api/w/${encodeURIComponent(key)}`;
    this.store = `sanad:${key}`;
  }

  get saved(): { visitor?: string; talk?: string; at?: number } {
    try {
      return JSON.parse(localStorage.getItem(this.store) ?? '{}') as object;
    } catch {
      return this.memory;
    }
  }

  private memory: { visitor?: string; talk?: string; at?: number } = {};

  save(change: { visitor?: string; talk?: string | undefined }) {
    this.memory = { ...this.saved, ...change, at: Date.now() };
    try {
      localStorage.setItem(this.store, JSON.stringify(this.memory));
    } catch {
      // Storage is blocked: the conversation lasts as long as the page.
    }
  }

  private async call(path: string, init: RequestInit = {}): Promise<Response> {
    const response = await fetch(this.base + path, {
      ...init,
      credentials: 'omit',
      headers: {
        ...(init.body ? { 'content-type': 'application/json' } : {}),
        'X-Sanad-Visitor': this.saved.visitor ?? '',
      },
    });
    if (response.ok) return response;
    const problem = (await response.json().catch(() => null)) as {
      error?: { code: string; message: string };
    } | null;
    throw new Refused(
      problem?.error?.code ?? 'ERROR',
      problem?.error?.message ?? `Error ${response.status}`,
    );
  }

  private json = <T>(response: Response) => response.json() as Promise<T>;

  config = () => this.call('/config').then(this.json<Config>);
  talk = (id: string) => this.call(`/conversations/${id}`).then(this.json<Talk>);
  person = (id: string, name: string, email: string) =>
    this.call(`/conversations/${id}/person`, {
      method: 'POST',
      body: JSON.stringify({ name, email }),
    }).then(this.json<Message>);
  rate = (id: string, message: string, rating: -1 | 0 | 1, note = '') =>
    this.call(`/conversations/${id}/messages/${message}/rate`, {
      method: 'POST',
      body: JSON.stringify({ rating, note }),
    });
  page = (id: string, message: string, index: number) =>
    this.call(`/conversations/${id}/messages/${message}/sources/${index}`).then(
      this.json<CitedPage>,
    );
  picture = async (id: string, message: string, index: number) =>
    URL.createObjectURL(
      await (
        await this.call(`/conversations/${id}/messages/${message}/sources/${index}/picture`)
      ).blob(),
    );

  async ask(question: string, talk: string | undefined, on: Events): Promise<void> {
    const response = await this.call('/ask', {
      method: 'POST',
      body: JSON.stringify({ question, conversation: talk, page: location.href.slice(0, 2000) }),
    });
    await readEvents(response, (name, data) => on[name as keyof Events]?.(data));
  }

  /** Messages of people arrive here. Comes back by itself when the line breaks. */
  live(
    id: string,
    on: (event: { type: string; message?: Message; status?: Status }) => void,
  ): () => void {
    const stop = new AbortController();
    let wait = 1000;
    const run = async () => {
      while (!stop.signal.aborted) {
        try {
          const response = await this.call(`/conversations/${id}/live`, { signal: stop.signal });
          wait = 1000;
          await readEvents(response, (name, data) => {
            if (name === 'event') on(data);
          });
        } catch (problem) {
          if (problem instanceof Refused) return;
          wait = Math.min(wait * 2, 30_000);
        }
        if (!stop.signal.aborted) await new Promise((done) => setTimeout(done, wait));
        if (!stop.signal.aborted) on({ type: 'resync' });
      }
    };
    void run();
    return () => stop.abort();
  }
}
