import type { Block, PageView } from './types';

/**
 * One page of a source with the cited sentences marked: the picture of a PDF page with the marker drawn
 * over it, or the text of any other source. No hooks, see answer.tsx.
 */
interface Props {
  page: PageView;
  /** Address of the picture, once it is there. */
  picture?: string;
  alt: string;
  marked: number[];
  exact?: [number, number, number] | null;
  /** Sentences that somebody has declared outdated. */
  muted?: number[];
  onSentence?: (n: number) => void;
}

export function Page({ page, picture, alt, marked, exact, muted, onSentence }: Props) {
  if (page.picture) {
    return (
      <div className="sn-sheet" style={{ aspectRatio: `1 / ${page.ratio ?? 1.414}` }}>
        {picture && <img src={picture} alt={alt} draggable={false} />}
        {picture &&
          page.marks.map((mark, m) => (
            <span key={mark.n}>
              {mark.lines.map((box, i) => (
                <i
                  key={i}
                  className="sn-stroke"
                  data-first={m === 0 && i === 0 ? '' : undefined}
                  style={place(box, i + m)}
                />
              ))}
              {mark.words.map((box, i) => (
                <i key={`w${i}`} className="sn-under" style={place(box, i + m)} />
              ))}
            </span>
          ))}
      </div>
    );
  }
  const first = page.blocks
    .flatMap((block) => block.s.map(([n]) => n))
    .find((n) => marked.includes(n));
  const sentence = ([n, text]: [number, string]) => {
    const on = marked.includes(n);
    const inner = on && exact?.[0] === n ? withWords(text, exact[1], exact[2]) : text;
    const old = muted?.includes(n);
    if (on) {
      return (
        <mark
          key={n}
          data-first={n === first ? '' : undefined}
          data-old={old ? '' : undefined}
          onClick={onSentence && (() => onSentence(n))}
        >
          {inner}{' '}
        </mark>
      );
    }
    return (
      <span key={n} data-old={old ? '' : undefined} onClick={onSentence && (() => onSentence(n))}>
        {inner}{' '}
      </span>
    );
  };
  return (
    <div className="sn-paper">
      {group(page.blocks).map((piece, i) => draw(piece, i, sentence, marked))}
    </div>
  );
}

type Piece = Block | Block[];

/** Rows that belong to one table come one after the other with the same column names. */
function group(blocks: Block[]): Piece[] {
  const pieces: Piece[] = [];
  for (const block of blocks) {
    const last = pieces[pieces.length - 1];
    if (block.k === 'tr' && Array.isArray(last) && names(last[0]!) === names(block))
      last.push(block);
    else pieces.push(block.k === 'tr' ? [block] : block);
  }
  return pieces;
}

const names = (block: Block) => (block.c ?? []).map((cell) => cell[0]).join('|');

function draw(
  piece: Piece,
  key: number,
  sentence: (s: [number, string]) => unknown,
  marked: number[],
) {
  if (Array.isArray(piece)) {
    const head = piece[0]!.c ?? [];
    return (
      <div key={key} className="sn-scroll" tabIndex={0}>
        <table className="sn-table">
          <thead>
            <tr>
              {head.map(([name], c) => (
                <th key={c} scope="col">
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {piece.map((row, r) => {
              const on = row.s.some(([n]) => marked.includes(n));
              return (
                <tr key={r} data-mark={on ? '' : undefined} data-first={on ? '' : undefined}>
                  {(row.c ?? []).map(([, value], c) => (
                    <td key={c} data-short={value.length < 18 ? '' : undefined}>
                      {value}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }
  const inside = piece.s.map(sentence) as never;
  if (piece.k === 'h') {
    if ((piece.l ?? 2) <= 1) return <h3 key={key}>{inside}</h3>;
    return <h4 key={key}>{inside}</h4>;
  }
  if (piece.k === 'li') {
    return (
      <div
        key={key}
        className="sn-item"
        style={{ marginInlineStart: `${((piece.l ?? 1) - 1) * 1.2}em` }}
      >
        <i>{piece.o || '•'}</i>
        <div>{inside}</div>
      </div>
    );
  }
  return <p key={key}>{inside}</p>;
}

function withWords(text: string, from: number, to: number) {
  return (
    <>
      {text.slice(0, from)}
      <b>{text.slice(from, to)}</b>
      {text.slice(to)}
    </>
  );
}

function place([x0, y0, x1, y1]: [number, number, number, number], order: number) {
  return {
    left: `${x0 / 100}%`,
    top: `${y0 / 100}%`,
    width: `${(x1 - x0) / 100}%`,
    height: `${(y1 - y0) / 100}%`,
    animationDelay: `${0.25 + Math.min(order, 8) * 0.18}s`,
  };
}

/** A link that makes the browser jump to the sentence on the real page. */
export function linkToText(url: string, quote: string): string {
  const words = quote.replace(/\s+/g, ' ').trim().split(' ');
  if (!words[0]) return url;
  const code = (list: string[]) => encodeURIComponent(list.join(' ')).replace(/-/g, '%2D');
  const text =
    words.length > 10 ? `${code(words.slice(0, 5))},${code(words.slice(-4))}` : code(words);
  return `${url.split('#')[0]}#:~:text=${text}`;
}
