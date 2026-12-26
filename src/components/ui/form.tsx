'use client';

import { IconCheck, IconCopy } from '@tabler/icons-react';
import { Switch as RadixSwitch } from 'radix-ui';
import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Button } from './basics';

const box =
  'w-full rounded-md border border-edge bg-white px-3 placeholder:text-faint hover:border-faint focus:border-blue focus:outline-2 focus:outline-offset-0 focus:outline-blue/25 disabled:bg-wash disabled:text-soft';

export const Input = ({ className, ...rest }: ComponentProps<'input'>) => (
  <input className={cn(box, 'h-9', className)} {...rest} />
);
export const Textarea = ({ className, ...rest }: ComponentProps<'textarea'>) => (
  <textarea className={cn(box, 'field-sizing-content min-h-20 py-2', className)} {...rest} />
);
export const Select = ({ className, ...rest }: ComponentProps<'select'>) => (
  <select className={cn(box, 'h-9 w-auto pr-7', className)} {...rest} />
);

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <label className="grid gap-1.5">
      <span className="font-medium">{label}</span>
      {children}
      {hint && <span className="text-sm text-soft">{hint}</span>}
    </label>
  );
}

export function Switch({
  label,
  note,
  checked,
  onChange,
  disabled,
}: {
  label: ReactNode;
  note?: ReactNode;
  checked: boolean;
  onChange: (on: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <RadixSwitch.Root
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        disabled={disabled}
        className="mt-0.5 h-5 w-9 shrink-0 rounded-full bg-edge p-0.5 transition-colors data-[state=checked]:bg-blue"
      >
        <RadixSwitch.Thumb className="block size-4 rounded-full bg-white transition-transform data-[state=checked]:translate-x-4" />
      </RadixSwitch.Root>
      <label htmlFor={id} className="grid">
        <span>{label}</span>
        {note && <span className="text-sm text-soft">{note}</span>}
      </label>
    </div>
  );
}

/** One of a few, all visible. */
export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; text: ReactNode }[];
  onChange: (value: T) => void;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="inline-flex rounded-md border border-edge bg-white p-0.5"
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          onClick={() => onChange(option.value)}
          className="h-7.5 rounded-[4px] px-3 text-sm font-medium text-soft hover:text-ink aria-checked:bg-rail aria-checked:text-white"
        >
          {option.text}
        </button>
      ))}
    </div>
  );
}

export function Copy({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      size="sm"
      onClick={() =>
        void navigator.clipboard.writeText(text).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        })
      }
    >
      {done ? <IconCheck size={16} /> : <IconCopy size={16} />}
      {done ? 'Copied' : label}
    </Button>
  );
}
