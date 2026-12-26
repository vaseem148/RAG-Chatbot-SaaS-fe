import { ClosedLink } from './icons';
import type { Citation, Part } from './types';

/**
 * The parts of an answer, each with the way to its source. No hooks and no React import, because the
 * widget compiles this file with Preact.
 */
interface Props {
  parts: Part[];
  citations: Citation[];
  words: AnswerWords;
  /** The citation that is open at the moment. */
  active?: number | null;
  onOpen?: (index: number) => void;
}

export interface AnswerWords {
  page: string; // "p. {n}"
  closed: string;
  oneSays: string;
  otherSays: string;
}

export function Answer({ parts, citations, words, active, onOpen }: Props) {
  const chip = (index: number) => {
    const citation = citations[index];
    if (!citation) return null;
    const label = citation.open ? citation.title : words.closed;
    const page = pageLabel(citation, words);
    if (!citation.open || !onOpen) {
      return (
        <span key={index} className="sn-chip" data-still="">
          <ClosedLink size={14} />
          <span>{label}</span>
          {page && <small>{page}</small>}
        </span>
      );
    }
    return (
      <button
        key={index}
        type="button"
        className="sn-chip"
        aria-pressed={active === index}
        onClick={() => onOpen(index)}
      >
        <ClosedLink size={14} />
        <span>{label}</span>
        {page && <small>{page}</small>}
      </button>
    );
  };
  const chips = (list: number[]) => <span className="sn-chips">{list.map(chip)}</span>;

  const sides = parts.filter((p) => p.k === 'quote' && p.side);
  return (
    <div className="sn-answer">
      {parts.map((part, i) => {
        switch (part.k) {
          case 'say':
            return <p key={i}>{part.t}</p>;
          case 'lead':
            return (
              <p key={i} className="sn-lead">
                {part.t}
              </p>
            );
          case 'quote':
            if (part.side) {
              // Two sources that say different things stand next to each other, drawn with the first one.
              if (part.side === 'b' && sides.length > 1) return null;
              return (
                <div key={i} className="sn-sides">
                  {sides.map((side) =>
                    side.k === 'quote' ? (
                      <div key={side.side}>
                        <small>{side.side === 'a' ? words.oneSays : words.otherSays}</small>
                        <p>{withExact(side.t, side.b)}</p>
                        {chips(side.c)}
                      </div>
                    ) : null,
                  )}
                </div>
              );
            }
            return (
              <div key={i} className="sn-quote">
                <p>{withExact(part.t, part.b)}</p>
                {chips(part.c)}
              </div>
            );
          case 'list':
            return (
              <div key={i} className="sn-quote">
                {part.intro && <p>{part.intro}</p>}
                <ul className="sn-list">
                  {part.items.map((item, n) => (
                    <li
                      key={n}
                      data-hit={
                        part.hits.includes(n) && part.hits.length < part.items.length
                          ? ''
                          : undefined
                      }
                    >
                      <i>{item.o || '–'}</i>
                      <span>{item.t}</span>
                    </li>
                  ))}
                </ul>
                {chips(part.c)}
              </div>
            );
          case 'table':
            return (
              <div key={i} className="sn-quote">
                <Rows rows={part.rows} hits={part.hits} exact={part.exact} />
                {chips(part.c)}
              </div>
            );
          case 'text':
            return (
              <p key={i} className="sn-text">
                {part.t} {part.c.length > 0 && chips(part.c)}
              </p>
            );
          case 'missing':
            return (
              <p key={i} className="sn-missing">
                {part.t}
              </p>
            );
          case 'closest':
            return (
              <div key={i} className="sn-closest">
                <p>{part.t}</p>
                {part.c.map((c) => {
                  const citation = citations[c];
                  return citation?.open ? (
                    <blockquote key={c}>
                      {citation.quote}
                      {chip(c)}
                    </blockquote>
                  ) : null;
                })}
              </div>
            );
        }
      })}
    </div>
  );
}

function pageLabel(citation: Citation, words: AnswerWords): string {
  // Websites and written answers have no page numbers that a reader would know.
  if (!citation.open || !citation.page || citation.kind !== 'pdf') return '';
  return words.page.replace('{n}', String(citation.page));
}

function withExact(text: string, exact?: [number, number]) {
  if (!exact) return text;
  const [from, to] = exact;
  return (
    <>
      {text.slice(0, from)}
      <strong>{text.slice(from, to)}</strong>
      {text.slice(to)}
    </>
  );
}

/** A single row reads best as pairs, several rows as a table. */
function Rows({
  rows,
  hits,
  exact,
}: {
  rows: [string, string][][];
  hits: number[];
  exact?: [number, number];
}) {
  const first = rows[0];
  if (!first) return null;
  if (rows.length === 1) {
    return (
      <dl className="sn-pairs">
        {first.map(([name, value], c) => (
          <div key={c} data-hit={exact?.[1] === c ? '' : undefined}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <div className="sn-scroll" tabIndex={0}>
      <table className="sn-table">
        <thead>
          <tr>
            {first.map(([name], c) => (
              <th key={c} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} data-hit={hits.includes(r) && hits.length < rows.length ? '' : undefined}>
              {row.map(([, value], c) => (
                <td
                  key={c}
                  data-short={value.length < 18 ? '' : undefined}
                  data-exact={exact?.[0] === r && exact[1] === c ? '' : undefined}
                >
                  {value}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
