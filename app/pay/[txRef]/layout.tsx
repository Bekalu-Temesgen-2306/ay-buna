import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Telebirr Checkout',
  description: 'Complete your Ay Buna order payment.',
  robots: { index: false, follow: false },
};

export default function PayLayout({ children }: { children: React.ReactNode }) {
  return children;
}
