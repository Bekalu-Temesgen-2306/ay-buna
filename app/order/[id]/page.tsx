import type { Metadata } from 'next';
import OrderConfirmation from '@/components/OrderConfirmation';

export const metadata: Metadata = {
  title: 'Your Ritual Order',
  description: 'Track your Ay Buna coffee order and ceremony preparation status live.',
  robots: { index: false, follow: false },
};

export default async function OrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrderConfirmation id={id} />;
}
