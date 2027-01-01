import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'አይ ቡና · Ay Buna',
    short_name: 'Ay Buna',
    description:
      'Slow-roasted over embers. Poured with patience. Ethiopian coffee ceremony and cup studio.',
    start_url: '/',
    display: 'standalone',
    background_color: '#160c07',
    theme_color: '#160c07',
    icons: [
      {
        src: '/icon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
      },
      {
        src: '/apple-icon.png',
        sizes: '180x180',
        type: 'image/png',
      },
    ],
  };
}
