import crypto from 'node:crypto';
import { verifyChapaTransaction } from '@/lib/payments';
import { appendAudit, readStore, writeStore } from '@/lib/store';

// Chapa Asynchronous Webhook Handler (Phase 2 ready).
// Verifies HMAC-SHA256 signature AND re-verifies transaction amount/currency with Chapa API
// before marking an order paid (never trusts return URLs or unverified payloads).
export async function POST(req: Request) {
  const rawBody = await req.text();
  const webhookSecret = process.env.CHAPA_WEBHOOK_SECRET;

  if (webhookSecret) {
    const sig = req.headers.get('x-chapa-signature') || '';
    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(rawBody)
      .digest('hex');
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return Response.json({ error: 'Invalid webhook signature' }, { status: 401 });
    }
  }

  const payload = JSON.parse(rawBody || '{}') as { tx_ref?: string; event?: string };
  const txRef = payload.tx_ref;
  if (!txRef) return Response.json({ ok: true, ignored: true });

  const store = readStore();
  const order = store.orders.find((o) => o.payments.some((p) => p.txRef === txRef));
  if (!order) return Response.json({ ok: true, ignored: true });

  // Idempotent guard
  if (order.paymentStatus === 'paid') {
    return Response.json({ ok: true, alreadyPaid: true });
  }

  const verify = await verifyChapaTransaction(txRef, order.total);
  if (verify.verified) {
    order.paymentStatus = 'paid';
    if (order.orderStatus === 'new') order.orderStatus = 'accepted';
    order.updatedAt = new Date().toISOString();
    const pay = order.payments.find((p) => p.txRef === txRef);
    if (pay) {
      pay.status = 'paid';
      pay.verifiedAt = new Date().toISOString();
    }
    appendAudit(
      store,
      { email: 'chapa-webhook@aybuna.local', role: 'owner' },
      'payment.webhook_paid',
      'order',
      order.code,
      `Webhook verified ${order.total} ETB (${txRef}).`,
    );
    writeStore(store);
  }

  return Response.json({ ok: true });
}
