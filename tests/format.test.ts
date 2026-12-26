import { describe, expect, it } from 'vitest';
import { ago, bytes, percent, plural, seconds, waited } from '@/lib/format';

const now = new Date(2026, 11, 25, 15, 0).getTime();
const before = (minutes: number) => new Date(now - minutes * 60_000).toISOString();

describe('times', () => {
  it.each([
    [0, 'now'],
    [4, '4 min'],
    [59, '59 min'],
    [100, '13:20'],
    [60 * 20, 'Yesterday'],
    [60 * 24 * 3, 'Tue'],
    [60 * 24 * 20, '5 Dec'],
  ])('%i minutes ago is %s', (minutes, text) => {
    expect(ago(before(minutes), now)).toBe(text);
  });
  it('says how long somebody waits', () => {
    expect(waited(before(0), now)).toBe('less than a minute');
    expect(waited(before(1), now)).toBe('1 minute');
    expect(waited(before(300), now)).toBe('5 hours');
    expect(waited(before(60 * 72), now)).toBe('3 days');
  });
});

describe('numbers', () => {
  it('reads well', () => {
    expect(plural(1, 'chat')).toBe('1 chat');
    expect(plural(1200, 'chat')).toBe('1,200 chats');
    expect(percent(1, 3)).toBe('33%');
    expect(percent(0, 0)).toBe('–');
    expect(seconds(637)).toBe('637 ms');
    expect(seconds(2140)).toBe('2.1 s');
    expect(seconds(null)).toBe('–');
    expect(bytes(80 * 1024)).toBe('80 KB');
  });
});
