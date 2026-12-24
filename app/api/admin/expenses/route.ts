import crypto from 'node:crypto';
import { requireAdminApi } from '@/lib/auth';
import {
  appendAudit,
  ensurePhase3Data,
  readStore,
  writeStore,
  type StoreExpense,
} from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  const auth = await requireAdminApi('reports');
  if (auth instanceof Response) return auth;

  const body = (await req.json().catch(() => null)) as {
    label?: string;
    category?: StoreExpense['category'];
    amountEtb?: number;
  } | null;

  const label = typeof body?.label === 'string' ? body.label.trim().slice(0, 80) : '';
  const amount = Number(body?.amountEtb);
  if (!label || !Number.isFinite(amount) || amount <= 0) {
    return Response.json({ error: 'Label and positive amount required.' }, { status: 400 });
  }

  const store = ensurePhase3Data(readStore());
  const now = new Date().toISOString();
  const expense: StoreExpense = {
    id: crypto.randomUUID(),
    label,
    category: ['Rent', 'Utilities', 'Staff', 'Supplies', 'Other'].includes(String(body?.category))
      ? (body!.category as StoreExpense['category'])
      : 'Supplies',
    amountEtb: Math.round(amount),
    date: now.slice(0, 10),
    createdAt: now,
  };
  store.expenses!.unshift(expense);

  appendAudit(
    store,
    { email: auth.email, role: auth.role },
    'expense.created',
    'expense',
    expense.id,
    `Logged expense "${expense.label}" (${expense.amountEtb} ETB).`,
  );
  writeStore(store);

  return Response.json({ expense }, { status: 201 });
}
