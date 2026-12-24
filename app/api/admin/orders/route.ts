import { requireAdminApi } from '@/lib/auth';
import { readStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdminApi('orders');
  if (auth instanceof Response) return auth;

  const store = readStore();
  return Response.json({ orders: store.orders });
}
