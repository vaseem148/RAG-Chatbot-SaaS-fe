'use client';

import { IconX } from '@tabler/icons-react';
import { Dialog as RadixDialog, DropdownMenu } from 'radix-ui';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Button } from './basics';

export function Dialog({
  open,
  onClose,
  title,
  note,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  note?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <RadixDialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-40 bg-rail/45" />
        <RadixDialog.Content
          {...(note ? {} : { 'aria-describedby': undefined })}
          className={cn(
            'fixed top-[9vh] left-1/2 z-50 max-h-[84vh] w-[calc(100vw-2rem)] -translate-x-1/2 overflow-y-auto rounded-lg bg-white shadow-float',
            wide ? 'max-w-3xl' : 'max-w-lg',
          )}
        >
          <header className="flex items-start gap-3 px-5 pt-4 pb-3">
            <div className="flex-1">
              <RadixDialog.Title className="text-lg font-semibold">{title}</RadixDialog.Title>
              {note && (
                <RadixDialog.Description className="text-soft">{note}</RadixDialog.Description>
              )}
            </div>
            <RadixDialog.Close asChild>
              <Button look="quiet" size="icon" aria-label="Close" className="-mt-1 -mr-2">
                <IconX size={18} />
              </Button>
            </RadixDialog.Close>
          </header>
          <div className="px-5 pb-5">{children}</div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}

/** A button that asks before it does something that cannot be undone. */
export function Confirm({
  title,
  text,
  action,
  onYes,
  children,
}: {
  title: string;
  text: ReactNode;
  action: string;
  onYes: () => void;
  children: (open: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {children(() => setOpen(true))}
      <Dialog open={open} onClose={() => setOpen(false)} title={title}>
        <p className="text-soft">{text}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button onClick={() => setOpen(false)}>Cancel</Button>
          <Button
            className="border-red bg-red text-white hover:border-red hover:bg-red/90"
            onClick={() => {
              setOpen(false);
              onYes();
            }}
          >
            {action}
          </Button>
        </div>
      </Dialog>
    </>
  );
}

export function Menu({
  trigger,
  children,
  align = 'end',
}: {
  trigger: ReactNode;
  children: ReactNode;
  align?: 'start' | 'end';
}) {
  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>{trigger}</DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align={align}
          sideOffset={5}
          collisionPadding={8}
          className="z-50 min-w-52 rounded-lg bg-white p-1.5 shadow-float"
        >
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

export function MenuItem({
  onSelect,
  icon,
  note,
  children,
  danger,
}: {
  onSelect: () => void;
  icon?: ReactNode;
  note?: ReactNode;
  children: ReactNode;
  danger?: boolean;
}) {
  return (
    <DropdownMenu.Item
      onSelect={onSelect}
      className={cn(
        'flex cursor-pointer items-start gap-2.5 rounded-md px-2.5 py-2 outline-none data-highlighted:bg-blue-tint',
        danger && 'text-red',
      )}
    >
      {icon && <span className="mt-0.5 text-soft">{icon}</span>}
      <span className="grid">
        <span>{children}</span>
        {note && <span className="text-sm text-soft">{note}</span>}
      </span>
    </DropdownMenu.Item>
  );
}
export const MenuLine = () => <DropdownMenu.Separator className="my-1.5 h-px bg-line" />;
