import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/anek-latin/wght.css';
import '@fontsource-variable/anek-tamil/wght.css';
import '@fontsource-variable/anek-devanagari/wght.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css';
import './globals.css';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: {
    default: 'Sanad: a website chat that shows where its answers are written',
    template: '%s · Sanad',
  },
  description:
    'Give it your documents. It answers visitors with the exact sentence marked in the page, and says “I don’t know” when it is not there.',
};
export const viewport: Viewport = { themeColor: '#17253b' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
