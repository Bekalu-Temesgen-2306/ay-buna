import { requireAdminApi } from '@/lib/auth';
import { hasPermission } from '@/lib/permissions';
import {
  appendAudit,
  readStore,
  writeStore,
  type OrderStatus,
} from '@/lib/store';
import type { PaymentStatus } from '@/lib/payments';

const ALLOWED_STATUS: OrderStatus[] = [
  'new',
  'accepted',
  'preparing',
  'ready',
  'completed',
  'rejected',
  'cancelled',
];

const ALLOWED_PAYMENT_STATUS: PaymentStatus[] = [
  'unpaid',
  'pending',
  'cash_due',
  'paid',
  'failed',
  'refunded',
];

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi('orders');
  if (auth instanceof Response) return auth;

  const { id } = await params;
  const body = (await req.json().catch(() => null)) as {
    orderStatus?: OrderStatus;
    paymentStatus?: PaymentStatus;
    rejectionReason?: string;
  } | null;

  const store = readStore();
  const order = store.orders.find((o) => o.id === id);
  if (!order) return Response.json({ error: 'Order not found' }, { status: 404 });

  const changes: string[] = [];

  if (body?.orderStatus && ALLOWED_STATUS.includes(body.orderStatus)) {
    const prev = order.orderStatus;
    order.orderStatus = body.orderStatus;
    changes.push(`status ${prev} → ${body.orderStatus}`);

    // Accept-Before-Payment: accepting a Telebirr order unlocks payment cleanly
    if (
      body.orderStatus === 'accepted' &&
      order.paymentMethod === 'telebirr' &&
      order.paymentStatus === 'unpaid'
    ) {
      order.paymentStatus = 'pending';
      const lastPay = order.payments[order.payments.length - 1];
      if (lastPay) lastPay.status = 'pending';
      changes.push('payment requested (Telebirr)');
    }
  }

  if (typeof body?.rejectionReason === 'string') {
    order.rejectionReason = body.rejectionReason.trim().slice(0, 180);
  }

  if (body?.paymentStatus && ALLOWED_PAYMENT_STATUS.includes(body.paymentStatus)) {
    const permNeeded = body.paymentStatus === 'refunded' ? 'refunds' : 'payments';
    if (!hasPermission(auth.role, permNeeded)) {
      return Response.json(
        { error: `Role "${auth.role}" cannot update payment status.` },
        { status: 403 },
      );
    }
    const prev = order.paymentStatus;
    order.paymentStatus = body.paymentStatus;
    const lastPay = order.payments[order.payments.length - 1];
    if (lastPay) {
      lastPay.status = body.paymentStatus;
      if (body.paymentStatus === 'paid' || body.paymentStatus === 'refunded') {
        lastPay.verifiedAt = new Date().toISOString();
      }
    }
    changes.push(`payment ${prev} → ${body.paymentStatus}`);
  }

  order.updatedAt = new Date().toISOString();

  if (changes.length > 0) {
    appendAudit(
      store,
      { email: auth.email, role: auth.role },
      'order.updated',
      'order',
      order.code,
      `${order.code}: ${changes.join(', ')}${order.rejectionReason ? ` (${order.rejectionReason})` : ''}`,
    );
  }

  writeStore(store);
  return Response.json({ order });
}
