import type { Language, Outcome, Role, SourceKind } from './types';

const number = new Intl.NumberFormat('en-IN');
export const count = (n: number) => number.format(n);
export const percent = (part: number, whole: number) =>
  whole ? `${Math.round((part / whole) * 100)}%` : '–';
export const plural = (n: number, one: string, many = `${one}s`) =>
  `${count(n)} ${n === 1 ? one : many}`;

export function seconds(ms: number | null | undefined): string {
  if (ms === null || ms === undefined) return '–';
  return ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(1)} s`;
}

export function bytes(n: number): string {
  if (!n) return '';
  return n < 1024 * 1024
    ? `${Math.max(1, Math.round(n / 1024))} KB`
    : `${(n / 1024 / 1024).toFixed(1)} MB`;
}

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const dayYear = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});
const time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' });
const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });

const midnight = (date: Date) =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

export function shortDate(iso: string): string {
  const date = new Date(iso);
  return date.getFullYear() === new Date().getFullYear() ? day.format(date) : dayYear.format(date);
}
export const fullDate = (iso: string) =>
  `${dayYear.format(new Date(iso))}, ${time.format(new Date(iso))}`;
export const clock = (iso: string) => time.format(new Date(iso));

/** "4 min", "14:20", "Yesterday", "Tue", "3 Dec": short enough for a list. */
export function ago(iso: string, now = Date.now()): string {
  const date = new Date(iso);
  const minutes = Math.floor((now - date.getTime()) / 60_000);
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes} min`;
  const days = Math.round((midnight(new Date(now)) - midnight(date)) / 86_400_000);
  if (days === 0) return time.format(date);
  if (days === 1) return 'Yesterday';
  if (days < 7) return weekday.format(date);
  return shortDate(iso);
}

/** "since 4 minutes", for somebody who waits. */
export function waited(iso: string, now = Date.now()): string {
  const minutes = Math.floor((now - new Date(iso).getTime()) / 60_000);
  if (minutes < 1) return 'less than a minute';
  if (minutes < 60) return plural(minutes, 'minute');
  const hours = Math.floor(minutes / 60);
  return hours < 48 ? plural(hours, 'hour') : plural(Math.floor(hours / 24), 'day');
}

export const LANGUAGE: Record<Language, string> = {
  en: 'English',
  ta: 'Tamil',
  tl: 'Tanglish',
  hi: 'Hindi',
  ar: 'Arabic',
};

export const KIND: Record<SourceKind, string> = {
  pdf: 'PDF',
  docx: 'Word',
  html: 'HTML',
  md: 'Markdown',
  txt: 'Text',
  sheet: 'Sheet',
  site: 'Website',
  qa: 'Answers',
};

export const OUTCOME: Record<Outcome, string> = {
  answered: 'Answered',
  partly: 'Answered in part',
  disagree: 'Sources disagree',
  unknown: 'Did not know',
  handoff: 'Asked for a person',
  smalltalk: 'Small talk',
  limit: 'Limit reached',
};

export const ROLE: Record<Role, { name: string; may: string }> = {
  viewer: { name: 'Viewer', may: 'Sees everything, changes nothing' },
  agent: { name: 'Agent', may: 'Answers visitors and unanswered questions' },
  admin: { name: 'Admin', may: 'Also manages sources, the widget and people' },
  owner: { name: 'Owner', may: 'Also the plan and deleting the workspace' },
};

const RANK: Role[] = ['viewer', 'agent', 'admin', 'owner'];
export const may = (role: Role | undefined, needed: Role) =>
  role !== undefined && RANK.indexOf(role) >= RANK.indexOf(needed);

/** "www.kuruvi.example/help/shops.html" without the noise in front. */
export const bare = (url: string) =>
  url.replace(/^https?:\/\//, '').replace(/\/(index\.html)?$/, '');

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join('');
