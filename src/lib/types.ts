import type { Citation, Language, Message, Outcome, SourceKind } from '@shared/types';

export type * from '@shared/types';

export type Role = 'viewer' | 'agent' | 'admin' | 'owner';
export type PlanName = 'free' | 'team' | 'business';
export type Strictness = 'careful' | 'balanced' | 'helpful';

export interface Me {
  account: { id: string; name: string; email: string } | null;
  workspaces: {
    id: string;
    name: string;
    kind: 'demo' | 'normal';
    plan: PlanName;
    role: Role;
    expiresAt: string | null;
  }[];
  demo: boolean;
  ai: { on: boolean; model: string };
  models: boolean;
}

export interface Limits {
  name: string;
  price_usd: number;
  bots: number;
  sources: number;
  answers: number;
  site_pages: number;
  members: number;
  passages: number;
}

export interface BotSummary {
  id: string;
  name: string;
  purpose: 'public' | 'internal';
  enabled: boolean;
  key: string;
  sources: number;
  waiting: number;
  unread: number;
  gaps: number;
  conflicts: number;
}

export interface Workspace {
  id: string;
  name: string;
  kind: 'demo' | 'normal';
  role: Role;
  utcOffsetMin: number;
  retentionDays: number | null;
  createdAt: string;
  expiresAt: string | null;
  usage: {
    plan: PlanName;
    limits: Limits;
    used: { bots: number; sources: number; members: number; answers: number };
  };
  bots: BotSummary[];
  ai: { on: boolean; model: string };
  models: boolean;
}

export interface Look {
  colour: string;
  side: 'left' | 'right';
  launcher: string;
  corners: 'sharp' | 'soft' | 'round';
}

export interface Contact {
  company: string;
  person: boolean;
  hours: { days: number[]; from: string; to: string } | null;
}

export interface Bot {
  id: string;
  key: string;
  name: string;
  purpose: 'public' | 'internal';
  enabled: boolean;
  strictness: Strictness;
  instructions: string;
  greeting: string;
  suggestions: string[];
  look: Look;
  contact: Contact;
  allowedSites: string[];
  examAuto: boolean;
  createdAt: string;
  sites: {
    origin: string;
    allowed: boolean;
    opens: number;
    firstSeenAt: string;
    lastSeenAt: string;
  }[];
}

export interface Numbers {
  questions: number;
  answered: number;
  unknown: number;
  conversations: number;
  handoffs: number;
  good: number;
  bad: number;
  median_ms: number | null;
  cost: number;
}

export interface Day {
  day: string;
  answered: number;
  partly: number;
  disagree: number;
  unknown: number;
}

export interface Home {
  todo: {
    waiting: number;
    waiting_since: string | null;
    gaps: number;
    gap_times: number;
    conflicts: number;
    failed: number;
    sources: number;
    sites: number;
  };
  gaps: { no: number; question: string; language: Language; times: number; at: string }[];
  exam: { no: number; passed: number; total: number; finished_at: string } | null;
  conversations: {
    id: string;
    no: number;
    subject: string;
    status: Status;
    language: Language;
    unknowns: number;
    questions: number;
    rating: -1 | 1 | null;
    at: string;
  }[];
  week: { now: Numbers; before: Numbers; days: Day[] };
}

export interface Report {
  from: string;
  to: string;
  now: Numbers;
  before: Numbers;
  days: Day[];
  hours: [weekday: number, hour: number, count: number][];
  languages: { language: Language; n: number }[];
  sources: { no: number; title: string; kind: SourceKind; n: number; good: number; bad: number }[];
  unused: { no: number; title: string; kind: SourceKind }[];
}

export interface Source {
  no: number;
  id: string;
  kind: SourceKind;
  title: string;
  fileName: string | null;
  url: string | null;
  size: number;
  language: Language;
  openToVisitors: boolean;
  status: 'waiting' | 'reading' | 'learning' | 'ready' | 'failed';
  progress: number;
  note: string | null;
  version: number;
  pages: number;
  sentences: number;
  passages: number;
  muted: number[];
  refreshDays: number | null;
  addedAt: string;
  readAt: string | null;
  addedBy: string | null;
  used: number;
}

export interface SourceDetail extends Omit<Source, 'used' | 'addedBy'> {
  list: { no: number; title: string; url: string | null; picture: boolean }[];
}

export interface TeamAnswer {
  id: string;
  question: string;
  answer: string;
  by: string | null;
  createdAt: string;
  updatedAt: string;
}

export type Status = 'bot' | 'waiting' | 'person' | 'closed';

export interface Conversation {
  id: string;
  no: number;
  channel: 'widget' | 'desk' | 'api';
  status: Status;
  name: string;
  email: string;
  origin: string;
  pageUrl: string;
  language: Language;
  subject: string;
  questions: number;
  unknowns: number;
  rating: -1 | 1 | null;
  unread: boolean;
  waitingSince: string | null;
  createdAt: string;
  lastAt: string;
  assignedTo: string | null;
  person: string | null;
  lastText?: string;
  lastRole?: Message['role'];
}

export interface DeskMessage extends Message {
  ratingNote: string;
  ms: number | null;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  hasTrace: boolean;
}

export interface ConversationDetail extends Conversation {
  earlier: number;
  messages: DeskMessage[];
  visitorHere: boolean;
}

export interface Conversations {
  items: Conversation[];
  next: string | null;
  counts: { waiting: number; unread: number; mine: number };
}

export interface Trace {
  question: string;
  language: Language;
  missing: number;
  ms: Partial<
    Record<
      'embed' | 'meaning' | 'words' | 'load' | 'judge' | 'reader' | 'sentences' | 'claude',
      number
    >
  >;
  gate: {
    known: boolean;
    chance: number;
    needed: number;
    judge: number | null;
    reader: number | null;
    stranger: string;
    english: boolean;
  } | null;
  candidates: {
    src: number;
    title: string;
    page: number;
    heading: string;
    text: string;
    meaning: [rank: number, score: number] | null;
    words: [rank: number, score: number] | null;
    matched: string[];
    fused: number;
    score: number | null;
  }[];
  sentences?: { n: number; src: number; score: number; t: string }[];
  checks?: { t: string; ok: boolean; why: string }[];
  model: string;
  claude: string;
}

export interface Gap {
  no: number;
  question: string;
  language: Language;
  times: number;
  /** checking: somebody has answered, and the questions are being asked again */
  status: 'open' | 'checking' | 'answered' | 'ignored';
  closest: Citation | null;
  firstAt: string;
  lastAt: string;
  settledAt: string | null;
  languages: Language[];
}

export interface GapDetail extends Gap {
  settledBy: string | null;
  answer: TeamAnswer | null;
  asked: {
    question: string;
    language: Language;
    at: string;
    works: boolean | null;
    conversation: string | null;
    no: number | null;
  }[];
}

export interface ConflictSide {
  src: number;
  title: string;
  kind: SourceKind;
  page: number;
  sentence: number;
  quote: string;
  value: string;
  readAt: string | null;
  url: string | null;
}

export interface Conflict {
  id: string;
  status: 'open' | 'settled' | 'ignored';
  outdated: 'a' | 'b' | null;
  foundAt: string;
  settledAt: string | null;
  settledBy: string | null;
  a: ConflictSide;
  b: ConflictSide;
}

export interface ExamQuestion {
  id: string;
  question: string;
  language: Language;
  expect: 'answer' | 'unknown';
  mustSay: string[];
  source: number | null;
}

export interface ExamRun {
  no: number;
  status: 'running' | 'done' | 'failed';
  reason: string;
  strictness: Strictness;
  writer: 'quote' | 'claude';
  total: number;
  done: number;
  passed: number;
  startedAt: string;
  finishedAt: string | null;
}

export interface ExamResult {
  question: string;
  passed: boolean;
  before: boolean | null;
  outcome: Outcome;
  why: string;
  text: string;
  sources: number[];
  score: number | null;
  ms: number;
}

export interface Exam {
  questions: ExamQuestion[];
  runs: ExamRun[];
  auto: boolean;
}

export interface People {
  members: {
    id: string;
    name: string;
    email: string;
    role: Role;
    since: string;
    seenAt: string | null;
  }[];
  invites: { id: string; email: string; role: Role; expiresAt: string }[];
}

export interface Webhook {
  id: string;
  url: string;
  secret: string;
  events: string[];
  active: boolean;
  createdAt: string;
  last: { at: string; status: number | null; error: string | null } | null;
}

export interface Delivery {
  id: string;
  event: string;
  payload: object;
  attempts: number;
  status: number | null;
  error: string | null;
  ms: number | null;
  at: string;
  deliveredAt: string | null;
}

export interface ApiKey {
  id: string;
  name: string;
  hint: string;
  by: string | null;
  createdAt: string;
  lastUsedAt: string | null;
}

export interface AuditPage {
  items: { id: number; who: string; action: string; target: string; at: string }[];
  next: number | null;
}

export interface Hit {
  type: 'source' | 'conversation' | 'gap';
  no: number;
  id: string;
  text: string;
  more: string;
}
