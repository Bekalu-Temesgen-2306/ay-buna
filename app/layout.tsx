import type { Metadata } from 'next';
import { RitualProvider } from '@/components/RitualContext';
import './globals.css';

export const metadata: Metadata = {
  title: 'አይ ቡና · Ay Buna — Ethiopian Coffee Ceremony & Studio',
  description:
    'An interactive Ethiopian coffee roasting ceremony and single-origin cup studio. Roast over embers, pour from the jebena, and stamp your Abol, Tona, and Bereka journal.',
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Serif+Ethiopic:wght@300;400;600;700&family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap"
        />
      </head>
      <body>
        <RitualProvider>{children}</RitualProvider>
      </body>
    </html>
  );
}
