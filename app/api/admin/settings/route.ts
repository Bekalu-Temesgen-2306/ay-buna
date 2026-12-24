import { requireAdminApi } from '@/lib/auth';
import { appendAudit, readStore, writeStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdminApi('settings');
  if (auth instanceof Response) return auth;

  const store = readStore();
  return Response.json({ settings: store.settings });
}

export async function PATCH(req: Request) {
  const auth = await requireAdminApi('settings');
  if (auth instanceof Response) return auth;

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: 'Invalid payload' }, { status: 400 });

  const store = readStore();
  const s = store.settings;

  if (typeof body.shopName === 'string' && body.shopName.trim()) s.shopName = body.shopName.trim().slice(0, 80);
  if (typeof body.address === 'string') s.address = body.address.trim().slice(0, 140);
  if (typeof body.phone === 'string') s.phone = body.phone.trim().slice(0, 40);
  if (typeof body.openTime === 'string') s.openTime = body.openTime.trim().slice(0, 10);
  if (typeof body.closeTime === 'string') s.closeTime = body.closeTime.trim().slice(0, 10);
  if (typeof body.pauseMessage === 'string') s.pauseMessage = body.pauseMessage.trim().slice(0, 180);
  if (typeof body.isAcceptingOrders === 'boolean') s.isAcceptingOrders = body.isAcceptingOrders;
  if (typeof body.cashEnabled === 'boolean') s.cashEnabled = body.cashEnabled;
  if (typeof body.telebirrEnabled === 'boolean') s.telebirrEnabled = body.telebirrEnabled;
  s.updatedAt = new Date().toISOString();

  appendAudit(
    store,
    { email: auth.email, role: auth.role },
    'settings.updated',
    'settings',
    'shop',
    `Updated settings (accepting orders: ${s.isAcceptingOrders ? 'Yes' : 'Paused'}).`,
  );
  writeStore(store);

  return Response.json({ settings: s });
}
