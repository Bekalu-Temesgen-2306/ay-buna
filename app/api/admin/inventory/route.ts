import crypto from 'node:crypto';
import { requireAdminApi } from '@/lib/auth';
import { appendAudit, ensurePhase3Data, readStore, writeStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdminApi('inventory');
  if (auth instanceof Response) return auth;

  const store = ensurePhase3Data(readStore());
  return Response.json({
    inventory: store.inventory || [],
    movements: (store.stockMovements || []).slice(0, 25),
  });
}

export async function PATCH(req: Request) {
  const auth = await requireAdminApi('inventory');
  if (auth instanceof Response) return auth;

  const body = (await req.json().catch(() => null)) as {
    id?: string;
    type?: 'restock' | 'waste' | 'adjust';
    amount?: number;
    note?: string;
  } | null;

  const amount = Number(body?.amount);
  if (!body?.id || !Number.isFinite(amount) || amount === 0) {
    return Response.json({ error: 'Valid item id and non-zero amount required.' }, { status: 400 });
  }

  const store = ensurePhase3Data(readStore());
  const item = store.inventory!.find((i) => i.id === body.id);
  if (!item) return Response.json({ error: 'Inventory item not found.' }, { status: 404 });

  const type = body.type || (amount > 0 ? 'restock' : 'adjust');
  const delta = type === 'waste' ? -Math.abs(amount) : amount;
  item.stock = Math.max(0, Number((item.stock + delta).toFixed(2)));
  item.updatedAt = new Date().toISOString();

  const note = typeof body.note === 'string' && body.note.trim() ? body.note.trim().slice(0, 120) : type;
  store.stockMovements!.unshift({
    id: crypto.randomUUID(),
    itemId: item.id,
    itemName: item.name,
    type,
    delta: Number(delta.toFixed(2)),
    resultingStock: item.stock,
    note,
    createdAt: item.updatedAt,
  });
  store.stockMovements = store.stockMovements!.slice(0, 120);

  appendAudit(
    store,
    { email: auth.email, role: auth.role },
    `inventory.${type}`,
    'inventory',
    item.id,
    `${item.name}: ${delta > 0 ? '+' : ''}${delta} ${item.unit} (${note})`,
  );
  writeStore(store);

  return Response.json({ item, movements: store.stockMovements.slice(0, 25) });
}
