import { IconLoader2 } from '@tabler/icons-react';
import Link from 'next/link';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { initials } from '@/lib/format';

const LOOKS = {
  main: 'bg-blue text-white hover:bg-blue-deep',
  plain: 'border border-edge bg-white hover:border-faint hover:bg-wash',
  quiet: 'text-soft hover:bg-ink/6 hover:text-ink',
  danger: 'border border-red/40 bg-white text-red hover:bg-red-tint',
};
const SIZES = { md: 'h-9 px-3.5', sm: 'h-8 px-2.5 text-sm', icon: 'size-9' };

interface Style {
  look?: keyof typeof LOOKS;
  size?: keyof typeof SIZES;
}

const shape = ({ look = 'plain', size = 'md' }: Style, className?: string) =>
  cn(
    'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md font-medium whitespace-nowrap transition-colors disabled:opacity-50',
    LOOKS[look],
    SIZES[size],
    className,
  );

export function Button({
  look,
  size,
  busy,
  className,
  children,
  disabled,
  ...rest
}: ComponentProps<'button'> & Style & { busy?: boolean }) {
  return (
    <button
      type="button"
      className={shape({ look, size }, className)}
      disabled={disabled || busy}
      {...rest}
    >
      {busy && <IconLoader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

export function ButtonLink({
  look,
  size,
  className,
  ...rest
}: ComponentProps<typeof Link> & Style) {
  return <Link className={shape({ look, size }, className)} {...rest} />;
}

export function Card({ className, ...rest }: ComponentProps<'section'>) {
  return <section className={cn('rounded-lg border border-line bg-white', className)} {...rest} />;
}

export function CardHead({
  title,
  note,
  children,
}: {
  title: ReactNode;
  note?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="flex min-h-13 flex-wrap items-center gap-x-3 gap-y-1 border-b border-line px-4 py-2">
      <div className="min-w-0 flex-1">
        <h2 className="font-semibold">{title}</h2>
        {note && <p className="text-sm text-soft">{note}</p>}
      </div>
      {children}
    </header>
  );
}

const TONES = {
  grey: 'bg-ink/6 text-soft',
  blue: 'bg-blue-tint text-blue-deep',
  green: 'bg-green-tint text-green',
  red: 'bg-red-tint text-red',
  amber: 'bg-amber-tint text-amber',
};
export type Tone = keyof typeof TONES;

export function Pill({
  tone = 'grey',
  className,
  ...rest
}: ComponentProps<'span'> & { tone?: Tone }) {
  return (
    <span
      className={cn(
        'inline-flex h-5.5 shrink-0 items-center gap-1 rounded-sm px-1.5 text-xs font-medium whitespace-nowrap',
        TONES[tone],
        className,
      )}
      {...rest}
    />
  );
}

export function Avatar({ name, size = 28 }: { name: string; size?: number }) {
  return (
    <span
      aria-hidden
      className="grid shrink-0 place-items-center rounded-full bg-[#dde5f0] font-semibold text-[#33475f]"
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {initials(name) || '?'}
    </span>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mx-auto grid max-w-md justify-items-center gap-1 px-6 py-14 text-center">
      <p className="text-lg font-semibold">{title}</p>
      <div className="text-soft">{children}</div>
    </div>
  );
}

export const Bone = ({ className }: { className?: string }) => (
  <div aria-hidden className={cn('animate-pulse rounded-md bg-ink/7', className)} />
);
export const Bones = ({ rows = 5, className }: { rows?: number; className?: string }) => (
  <div role="status" aria-label="Loading" className="grid gap-3 p-4">
    {Array.from({ length: rows }, (_, i) => (
      <Bone key={i} className={cn('h-10', className)} />
    ))}
  </div>
);

export function Problem({ error, again }: { error: unknown; again?: () => void }) {
  return (
    <div
      role="alert"
      className="m-4 flex flex-wrap items-center gap-3 rounded-md bg-red-tint px-4 py-3 text-red"
    >
      <span className="flex-1">
        {error instanceof Error ? error.message : 'Something went wrong.'}
      </span>
      {again && (
        <Button size="sm" onClick={again}>
          Try again
        </Button>
      )}
    </div>
  );
}

/** Title of a page with its actions, and the page below it. */
export function Page({
  title,
  note,
  actions,
  children,
  wide,
}: {
  title: ReactNode;
  note?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <div className={cn('mx-auto w-full p-4 md:px-7 md:py-6', wide ? 'max-w-[90rem]' : 'max-w-6xl')}>
      <div className="mb-5 flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="min-w-60 flex-1">
          <h1 className="text-xl font-semibold">{title}</h1>
          {note && <p className="mt-0.5 max-w-[68ch] text-soft">{note}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}
