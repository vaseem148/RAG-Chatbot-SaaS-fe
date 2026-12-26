'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { Toaster } from 'sonner';
import { ApiError } from '@/lib/api';
import { TooltipProvider } from '@/components/ui/tooltip';

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 10_000,
            // Asking again does not help when the answer was a clear no.
            retry: (times, error) =>
              times < 2 &&
              !(error instanceof ApiError && error.status >= 400 && error.status < 500),
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <TooltipProvider>{children}</TooltipProvider>
      <Toaster
        position="bottom-center"
        toastOptions={{
          classNames: {
            toast: '!rounded-lg !border-0 !bg-rail !text-white !text-sm !font-sans !shadow-float',
            icon: '!text-white',
          },
        }}
      />
    </QueryClientProvider>
  );
}
