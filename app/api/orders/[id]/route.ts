import { readStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const store = readStore();
  const order = store.orders.find((o) => o.id === id);
  if (!order) {
    return Response.json({ error: 'Order not found' }, { status: 404 });
  }
  const lastPay = order.payments[order.payments.length - 1];
  const txRef = lastPay?.txRef;
  const canPayNow =
    order.paymentMethod === 'telebirr' &&
    order.orderStatus === 'accepted' &&
    (order.paymentStatus === 'pending' || order.paymentStatus === 'unpaid' || order.paymentStatus === 'failed') &&
    Boolean(txRef);

  return Response.json({
    id: order.id,
    code: order.code,
    total: order.total,
    saved: true,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    pickupNote: order.pickupNote,
    orderStatus: order.orderStatus,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    txRef,
    checkoutUrl: canPayNow && txRef ? `/pay/${encodeURIComponent(txRef)}` : undefined,
    rejectionReason: order.rejectionReason,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    summary: order.items.map((it) => ({
      title: it.productNameSnapshot,
      details: it.details,
      quantity: it.quantity,
      lineTotal: it.lineTotal,
      drinkId: it.productId,
    })),
  });
}
