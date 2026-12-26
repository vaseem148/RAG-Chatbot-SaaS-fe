import { useEffect, useRef, useState } from 'preact/hooks';
import { Page, linkToText } from '../../shared/page';
import { fill, type Words } from '../../shared/strings';
import type { CitedPage, Message } from '../../shared/types';
import { Refused, type Api } from './api';
import { Back, Close, Outside } from './icons';

interface Props {
  api: Api;
  talk: string;
  message: Message;
  index: number;
  words: Words;
  onClose: () => void;
}

/** The document next to the chat, opened at the sentence that carries the answer. */
export function Reader({ api, talk, message, index, words, onClose }: Props) {
  const [page, setPage] = useState<CitedPage | null>(null);
  const [picture, setPicture] = useState<string>();
  const [problem, setProblem] = useState('');
  const box = useRef<HTMLDivElement>(null);
  const citation = message.citations[index];

  useEffect(() => {
    let made: string | undefined;
    let gone = false;
    void (async () => {
      try {
        const found = await api.page(talk, message.id, index);
        if (gone) return;
        setPage(found);
        if (found.picture) {
          made = await api.picture(talk, message.id, index);
          if (gone) URL.revokeObjectURL(made);
          else setPicture(made);
        }
      } catch (error) {
        if (!gone) setProblem(error instanceof Refused ? error.message : words.offline);
      }
    })();
    return () => {
      gone = true;
      if (made) URL.revokeObjectURL(made);
    };
  }, [api, talk, message.id, index, words.offline]);

  useEffect(() => {
    const first = box.current?.querySelector<HTMLElement>('[data-first]');
    if (first && box.current) {
      const top = first.getBoundingClientRect().top - box.current.getBoundingClientRect().top;
      box.current.scrollTop += top - box.current.clientHeight * 0.34;
    }
  }, [page, picture]);

  const title = page?.title || citation?.title || '';
  return (
    <section className="reader" aria-label={title}>
      <header>
        <button type="button" className="plain back" aria-label={words.back} onClick={onClose}>
          <Back />
        </button>
        <div>
          <strong>{title}</strong>
          {citation && (citation.heading || page?.kind === 'pdf') && (
            <small>
              {[page?.kind === 'pdf' && fill(words.page, { n: citation.page }), citation.heading]
                .filter(Boolean)
                .join(' · ')}
            </small>
          )}
        </div>
        {page?.url && citation && (
          <a
            className="plain"
            href={linkToText(page.url, citation.quote)}
            target="_blank"
            rel="noopener"
            title={words.openPage}
            aria-label={words.openPage}
          >
            <Outside />
          </a>
        )}
        <button type="button" className="plain shut" aria-label={words.close} onClick={onClose}>
          <Close />
        </button>
      </header>
      <div className="leaf" ref={box} tabIndex={0} data-kind={page?.picture ? 'picture' : 'text'}>
        {problem ? <p className="problem">{problem}</p> : null}
        {!page && !problem ? <p className="step">{words.loadingPage}</p> : null}
        {page && (
          <Page
            page={page}
            picture={picture}
            alt={title}
            marked={page.sentences}
            exact={page.exact}
          />
        )}
      </div>
    </section>
  );
}
