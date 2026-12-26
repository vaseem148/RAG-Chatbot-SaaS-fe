/** What the API sends about answers and documents. The desk and the widget both use it. */

export type Language = 'en' | 'ta' | 'tl' | 'hi' | 'ar';
export type SourceKind = 'pdf' | 'docx' | 'html' | 'md' | 'txt' | 'sheet' | 'site' | 'qa';
export type Outcome =
  'answered' | 'partly' | 'disagree' | 'unknown' | 'handoff' | 'smalltalk' | 'limit';

/** Where a statement comes from: a source, a page in it and the numbers of the sentences. */
export interface Citation {
  src: number;
  title: string;
  kind: SourceKind;
  page: number;
  heading: string;
  quote: string;
  s: number[];
  /** Closed sources may be used for answers, but visitors cannot open them. */
  open: boolean;
  url?: string;
  /** The exact words in one of the sentences: sentence number, start, end. */
  w?: [number, number, number] | null;
}

export type Cell = [name: string, value: string];

export type Part =
  | { k: 'say'; t: string; ask?: string }
  | { k: 'lead'; t: string }
  | { k: 'quote'; t: string; b?: [number, number]; side?: 'a' | 'b'; c: number[] }
  | { k: 'list'; intro: string; items: { o: string; t: string }[]; hits: number[]; c: number[] }
  | { k: 'table'; rows: Cell[][]; hits: number[]; exact?: [number, number]; c: number[] }
  | { k: 'text'; t: string; c: number[] }
  | { k: 'missing'; t: string; new?: boolean }
  | { k: 'closest'; t: string; c: number[] };

export interface Message {
  id: string;
  seq: number;
  role: 'visitor' | 'bot' | 'person' | 'note' | 'event';
  text: string;
  language: Language;
  author: string;
  parts: Part[];
  citations: Citation[];
  outcome: Outcome | null;
  writer: 'quote' | 'claude' | null;
  rating: -1 | 1 | null;
  at: string;
}

export interface Block {
  k: 'h' | 'p' | 'li' | 'tr';
  s: [number: number, text: string][];
  l?: number;
  o?: string;
  g?: number;
  c?: Cell[];
}

export interface Mark {
  n: number;
  /** Rectangles on the page, in ten thousandths of its width and height. */
  lines: [number, number, number, number][];
  words: [number, number, number, number][];
}

export interface PageView {
  no: number;
  title: string;
  url: string | null;
  blocks: Block[];
  picture: boolean;
  /** Height divided by width. */
  ratio: number | null;
  marks: Mark[];
}

export interface CitedPage extends PageView {
  kind: SourceKind;
  pages: number;
  sentences: number[];
  exact: [number, number, number] | null;
}
