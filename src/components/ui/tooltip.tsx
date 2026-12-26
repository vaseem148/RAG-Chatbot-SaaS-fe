'use client';

import { Tooltip } from 'radix-ui';

export const TooltipProvider = ({ children }: { children: React.ReactNode }) => (
  <Tooltip.Provider delayDuration={250}>{children}</Tooltip.Provider>
);

/** A short explanation next to a control. The control has its own name, this adds to it. */
export function Tip({
  text,
  side = 'top',
  children,
}: {
  text: React.ReactNode;
  side?: 'top' | 'right' | 'bottom' | 'left';
  children: React.ReactNode;
}) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>{children}</Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side={side}
          sideOffset={6}
          collisionPadding={8}
          className="z-50 max-w-72 rounded-md bg-rail px-2.5 py-1.5 text-xs text-white shadow-float"
        >
          {text}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}
