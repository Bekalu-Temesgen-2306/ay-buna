import type { Metadata } from 'next';
import CupExperience from '@/components/CupExperience';

const TITLE = 'Craft your cup';
const DESCRIPTION =
  'Choose your Ethiopian coffee, explore optional highland single-origin beans, customize traditional touches, and order ahead.';

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/craft' },
  openGraph: {
    type: 'website',
    url: '/craft',
    siteName: 'አይ ቡና · Ay Buna',
    title: 'Craft your cup · አይ ቡና · Ay Buna',
    description: DESCRIPTION,
    images: [
      {
        url: '/images/og-craft.png',
        width: 1200,
        height: 630,
        alt: 'Traditional Ethiopian jebena coffee ceremony tray and roasting cups — Ay Buna Cup Studio',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Craft your cup · አይ ቡና · Ay Buna',
    description: DESCRIPTION,
    images: ['/images/og-craft.png'],
  },
};

export default function Craft() {
  return <CupExperience />;
}
