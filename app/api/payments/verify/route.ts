import { verifyChapaTransaction } from '@/lib/payments';
import { appendAudit, readStore, writeStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

// Look up payment transaction by txRef for /pay/[txRef] and server-side verify
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const txRef = searchParams.get('tx_ref') || '';
  if (!txRef) {
    return Response.json({ error: 'Missing tx_ref' }, { status: 400 });
  }

  const store = readStore();
  const order = store.orders.find((o) => o.payments.some((p) => p.txRef === txRef));
  if (!order) {
    return Response.json({ error: 'Transaction not found' }, { status: 404 });
  }

  // If Chapa key is configured and still pending, verify directly with Chapa API
  if (process.env.CHAPA_SECRET_KEY && order.paymentStatus === 'pending') {
    const result = await verifyChapaTransaction(txRef, order.total);
    if (result.verified) {
      order.paymentStatus = 'paid';
      order.orderStatus = order.orderStatus === 'new' ? 'accepted' : order.orderStatus;
      order.updatedAt = new Date().toISOString();
      const pay = order.payments.find((p) => p.txRef === txRef);
      if (pay) {
        pay.status = 'paid';
        pay.verifiedAt = new Date().toISOString();
      }
      appendAudit(
        store,
        { email: 'chapa-verify@aybuna.local', role: 'owner' },
        'payment.verified',
        'order',
        order.code,
        `Verified ${order.total} ETB via Chapa (${txRef}).`,
      );
      writeStore(store);
    }
  }

  return Response.json({
    orderId: order.id,
    code: order.code,
    customerName: order.customerName,
    total: order.total,
    currency: 'ETB',
    paymentStatus: order.paymentStatus,
    orderStatus: order.orderStatus,
    txRef,
    items: order.items,
  });
}

// Local test-mode simulator action (blocked when CHAPA_SECRET_KEY is configured in production)
export async function POST(req: Request) {
  if (process.env.NODE_ENV === 'production' && process.env.CHAPA_SECRET_KEY) {
    return Response.json(
      { error: 'Simulator disabled when live gateway is active.' },
      { status: 403 },
    );
  }

  const body = (await req.json().catch(() => null)) as {
    txRef?: string;
    outcome?: 'paid' | 'failed';
  } | null;

  if (!body?.txRef || !['paid', 'failed'].includes(String(body.outcome))) {
    return Response.json({ error: 'Invalid verification request' }, { status: 400 });
  }

  const store = readStore();
  const order = store.orders.find((o) => o.payments.some((p) => p.txRef === body.txRef));
  if (!order) {
    return Response.json({ error: 'Transaction not found' }, { status: 404 });
  }

  const pay = order.payments.find((p) => p.txRef === body.txRef);

  // Idempotent: never double-transition an already paid order
  if (order.paymentStatus === 'paid') {
    return Response.json({ ok: true, orderId: order.id, paymentStatus: 'paid', alreadyPaid: true });
  }

  order.paymentStatus = body.outcome === 'paid' ? 'paid' : 'failed';
  if (body.outcome === 'paid' && order.orderStatus === 'new') {
    order.orderStatus = 'accepted';
  }
  order.updatedAt = new Date().toISOString();

  if (pay) {
    pay.status = order.paymentStatus;
    if (body.outcome === 'paid') pay.verifiedAt = new Date().toISOString();
  }

  appendAudit(
    store,
    { email: 'telebirr-test@aybuna.local', role: 'cashier' },
    `payment.${order.paymentStatus}`,
    'order',
    order.code,
    `Test-mode Telebirr ${order.paymentStatus} for ${order.code} (${order.total} ETB, ${body.txRef}).`,
  );
  writeStore(store);

  return Response.json({
    ok: true,
    orderId: order.id,
    code: order.code,
    paymentStatus: order.paymentStatus,
    orderStatus: order.orderStatus,
  });
}
