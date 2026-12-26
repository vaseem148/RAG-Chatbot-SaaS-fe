import { IconNote, IconThumbDown, IconThumbUp, IconZoomScan } from '@tabler/icons-react';
import { Answer } from '@shared/answer';
import { OpenLink } from '@shared/icons';
import type { DeskMessage } from '@/lib/types';
import { cn } from '@/lib/cn';
import { clock, LANGUAGE, seconds } from '@/lib/format';
import { DESK_WORDS } from './evidence';

interface Props {
  message: DeskMessage;
  active: number | null;
  onOpen: (index: number) => void;
  /** Show how the answer was found. */
  onTrace?: () => void;
  traced?: boolean;
}

export function MessageRow({ message, active, onOpen, onTrace, traced }: Props) {
  if (message.role === 'event')
    return <p className="text-center text-sm text-soft">{message.text}</p>;

  if (message.role === 'visitor') {
    return (
      <div
        className="max-w-[80%] justify-self-start"
        dir={message.language === 'ar' ? 'rtl' : undefined}
      >
        <p className="rounded-lg rounded-tl-xs bg-[#e2e9f3] px-3.5 py-2 whitespace-pre-wrap">
          {message.text}
        </p>
        <p dir="ltr" className="mt-1 text-xs text-faint">
          {clock(message.at)}, {LANGUAGE[message.language]}
        </p>
      </div>
    );
  }

  if (message.role === 'person' || message.role === 'note') {
    const note = message.role === 'note';
    return (
      <div className="max-w-[80%] justify-self-end">
        <p
          className={cn(
            'rounded-lg rounded-tr-xs px-3.5 py-2 whitespace-pre-wrap',
            note ? 'border border-dashed border-edge bg-white' : 'bg-rail text-white',
          )}
        >
          {note && (
            <span className="mb-0.5 flex items-center gap-1 text-xs font-medium text-soft">
              <IconNote size={14} /> Note, only for the team
            </span>
          )}
          {message.text}
        </p>
        <p className="mt-1 text-right text-xs text-faint">
          {message.author}, {clock(message.at)}
        </p>
      </div>
    );
  }

  const unknown = message.outcome === 'unknown';
  return (
    <div className="w-full max-w-[88%] justify-self-end">
      <div
        className={cn(
          'rounded-lg border bg-white px-4 py-3',
          unknown ? 'border-dashed border-faint' : 'border-line',
          traced && 'outline-2 outline-blue',
        )}
        dir={message.language === 'ar' ? 'rtl' : undefined}
      >
        {unknown && <OpenLink size={22} className="mb-1 text-soft" />}
        <Answer
          parts={message.parts}
          citations={message.citations}
          words={DESK_WORDS}
          active={active}
          onOpen={onOpen}
        />
      </div>
      <div className="mt-1 flex flex-wrap items-center justify-end gap-x-3 gap-y-1 text-xs text-faint">
        {message.rating === 1 && (
          <span className="flex items-center gap-1 text-green">
            <IconThumbUp size={14} /> Helped
          </span>
        )}
        {message.rating === -1 && (
          <span className="flex items-center gap-1 text-red">
            <IconThumbDown size={14} /> Did not help
            {message.ratingNote && `: “${message.ratingNote}”`}
          </span>
        )}
        <span className="num">
          {message.writer === 'claude' ? 'Written by Claude' : 'Quoted'}
          {message.ms ? `, ${seconds(message.ms)}` : ''}, {clock(message.at)}
        </span>
        {onTrace && message.hasTrace && (
          <button
            type="button"
            aria-pressed={traced}
            onClick={onTrace}
            className="flex items-center gap-1 font-medium text-blue hover:underline"
          >
            <IconZoomScan size={14} /> How it was found
          </button>
        )}
      </div>
    </div>
  );
}
