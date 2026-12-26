import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Answer } from '@shared/answer';
import { linkToText, Page } from '@shared/page';
import { readEvents } from '@shared/stream';
import { fill, guess, WORDS } from '@shared/strings';
import type { Citation, PageView } from '@shared/types';

const citation = (more: Partial<Citation> = {}): Citation => ({
  src: 1,
  title: 'Terms of service',
  kind: 'pdf',
  page: 2,
  heading: '',
  quote: 'A late fee of ₹100.',
  s: [4],
  open: true,
  ...more,
});
const answer = (props: Partial<Parameters<typeof Answer>[0]>) =>
  renderToStaticMarkup(
    <Answer parts={[]} citations={[citation()]} words={WORDS.en} onOpen={() => {}} {...props} />,
  );

describe('the stream of an answer', () => {
  const bytes = new TextEncoder().encode(
    'event: step\ndata: {"name":"read"}\n\n: keep-alive\n\nevent: message\ndata: {"text":"தாமதக் கட்டணம் ₹100"}\n\n',
  );

  it.each([1, 3, 7, 1000])('does not care where the network cuts it (%i bytes)', async (size) => {
    const body = new ReadableStream({
      start(out) {
        for (let at = 0; at < bytes.length; at += size) out.enqueue(bytes.slice(at, at + size));
        out.close();
      },
    });
    const heard: [string, unknown][] = [];
    await readEvents(new Response(body), (name, data) => heard.push([name, data]));
    expect(heard).toEqual([
      ['step', { name: 'read' }],
      ['message', { text: 'தாமதக் கட்டணம் ₹100' }],
    ]);
  });
});

describe('an answer', () => {
  it('leads to its page', () => {
    const html = answer({
      parts: [{ k: 'quote', t: 'A late fee of ₹100.', b: [14, 18], c: [0] }],
      active: 0,
    });
    expect(html).toContain('<strong>₹100</strong>');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('p. 2');
  });
  it('shows no title and no button for a closed source', () => {
    const html = answer({
      parts: [{ k: 'text', t: 'Ask us.', c: [0] }],
      citations: [citation({ open: false })],
    });
    expect(html).not.toContain('Terms of service');
    expect(html).not.toContain('<button');
  });
  it('puts two sources that disagree next to each other', () => {
    const html = answer({
      parts: [
        { k: 'quote', t: '₹100', side: 'a', c: [0] },
        { k: 'quote', t: '₹50', side: 'b', c: [1] },
      ],
      citations: [citation(), citation({ title: 'Pay your bill', kind: 'site' })],
    });
    expect(html.match(/sn-sides/g)).toHaveLength(1);
    expect(html).toContain('₹100');
    expect(html).toContain('₹50');
  });
  it('never writes the text of a document as HTML', () => {
    expect(
      answer({ parts: [{ k: 'quote', t: '<img src=x onerror=alert(1)>', c: [0] }] }),
    ).not.toContain('<img');
  });
});

describe('a page of a source', () => {
  const page: PageView = {
    no: 1,
    title: '',
    url: null,
    picture: false,
    ratio: null,
    marks: [],
    blocks: [
      {
        k: 'p',
        s: [
          [1, 'Bills are due in 10 days.'],
          [2, 'A late fee of ₹100 follows.'],
        ],
      },
    ],
  };
  it('marks the cited sentence and nothing else', () => {
    const html = renderToStaticMarkup(<Page page={page} alt="" marked={[2]} exact={[2, 14, 18]} />);
    expect(html.match(/<mark/g)).toHaveLength(1);
    expect(html).toMatch(/<mark data-first="">A late fee of <b>₹100<\/b> follows\./);
  });
});

describe('words', () => {
  it('exist in every language, with the same gaps to fill', () => {
    const gaps = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const [code, words] of Object.entries(WORDS)) {
      for (const [key, english] of Object.entries(WORDS.en)) {
        const text = words[key as keyof typeof words];
        expect(text, `${code}.${key}`).toBeTruthy();
        expect(gaps(text), `${code}.${key}`).toEqual(gaps(english));
      }
    }
  });
  it('fills gaps', () => expect(fill('p. {n}', { n: 4 })).toBe('p. 4'));
  it('takes the first language it speaks', () => {
    expect(guess('fr-FR', 'ta-IN')).toBe('ta');
    expect(guess(null, 'de')).toBe('en');
  });
});

describe('a link to the sentence on a website', () => {
  it('uses a text fragment', () => {
    const link = linkToText('https://shop.example/fees', 'A late fee, of ₹100.');
    expect(link).toMatch(/^https:\/\/shop\.example\/fees#:~:text=/);
    expect(decodeURIComponent(link)).toContain('A late fee');
  });
});
