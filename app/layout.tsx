import type { Metadata, Viewport } from 'next';
import { RitualProvider } from '@/components/RitualContext';
import './globals.css';

function resolveSiteUrl(): string {
  const explicit = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicit) return explicit.startsWith('http') ? explicit : `https://${explicit}`;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  if (process.env.VERCEL_URL) return `https://${process.env.VERCEL_URL}`;
  return 'http://localhost:3000';
}

const SITE_TITLE = 'አይ ቡና · Ay Buna — Ethiopian Coffee Ceremony & Studio';
const SITE_DESCRIPTION =
  'Slow-roasted over embers. Poured with patience. Experience the Ethiopian coffee ceremony, discover single-origin highland beans, and craft your cup.';

export const viewport: Viewport = {
  themeColor: '#160c07',
  colorScheme: 'dark',
  width: 'device-width',
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(resolveSiteUrl()),
  title: {
    default: SITE_TITLE,
    template: '%s · አይ ቡና · Ay Buna',
  },
  description: SITE_DESCRIPTION,
  applicationName: 'Ay Buna',
  keywords: [
    'Ay Buna',
    'አይ ቡና',
    'Ethiopian coffee',
    'Ethiopian coffee ceremony',
    'Jebena buna',
    'Yirgacheffe',
    'Sidamo',
    'Harar',
    'Guji',
    'specialty coffee',
  ],
  alternates: {
    canonical: '/',
  },
  icons: {
    icon: '/icon.svg',
    apple: '/apple-icon.png',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: '/',
    siteName: 'አይ ቡና · Ay Buna',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [
      {
        url: '/images/og-home.png',
        width: 1200,
        height: 630,
        alt: 'አይ ቡና · Ay Buna — Clay jebena pouring Ethiopian coffee over traditional ceremony cups',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: ['/images/og-home.png'],
  },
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
