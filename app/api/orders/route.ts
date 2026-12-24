import crypto from 'node:crypto';
import { formatDrinkLabel, isLine, normalizeLine } from '@/lib/menu';
import { initiatePayment, type PaymentMethod } from '@/lib/payments';
import {
  computeLiveUnitPrice,
  deductRecipeStock,
  makeOrderCode,
  readStore,
  writeStore,
  type StoreOrder,
  type StoreOrderItem,
} from '@/lib/store';

interface OrderRequestBody {
  items?: unknown;
  customerName?: unknown;
  customerPhone?: unknown;
  pickupNote?: unknown;
  paymentMethod?: unknown;
}

export async function POST(req: Request) {
  const raw: unknown = await req.json().catch(() => null);

  let rawItems: unknown = raw;
  let customerName = '';
  let customerPhone = '';
  let pickupNote = '';
  let paymentMethod: PaymentMethod = 'cash';

  if (raw && !Array.isArray(raw) && typeof raw === 'object') {
    const obj = raw as OrderRequestBody;
    rawItems = obj.items;
    if (typeof obj.customerName === 'string') customerName = obj.customerName.trim().slice(0, 80);
    if (typeof obj.customerPhone === 'string') customerPhone = obj.customerPhone.trim().slice(0, 32);
    if (typeof obj.pickupNote === 'string') pickupNote = obj.pickupNote.trim().slice(0, 160);
    if (obj.paymentMethod === 'telebirr') paymentMethod = 'telebirr';
  }

  if (
    !Array.isArray(rawItems) ||
    rawItems.length === 0 ||
    rawItems.length > 30 ||
    !rawItems.every(isLine)
  ) {
    return Response.json({ error: 'Invalid order items.' }, { status: 400 });
  }

  const store = readStore();

  if (!store.settings.isAcceptingOrders) {
    return Response.json(
      { error: store.settings.pauseMessage || 'Online orders are temporarily paused.' },
      { status: 503 },
    );
  }

  if (paymentMethod === 'telebirr' && !store.settings.telebirrEnabled) {
    paymentMethod = 'cash';
  }
  if (paymentMethod === 'cash' && !store.settings.cashEnabled && store.settings.telebirrEnabled) {
    paymentMethod = 'telebirr';
  }

  const lines = rawItems.map(normalizeLine);
  const orderItems: StoreOrderItem[] = [];

  for (const l of lines) {
    const live = computeLiveUnitPrice(store, l);
    if (!live.available) {
      return Response.json(
        { error: `${live.productName} is currently unavailable.` },
        { status: 409 },
      );
    }
    const lbl = formatDrinkLabel(l);
    orderItems.push({
      productId: l.d,
      productNameSnapshot: live.productName,
      unitPriceSnapshot: live.unitPrice,
      quantity: l.quantity,
      lineTotal: live.unitPrice * l.quantity,
      details: lbl.details,
      customizations: {
        origin: l.origin,
        size: l.size,
        shots: l.shots,
        milk: l.milk,
        sugar: l.sugar,
        iceLevel: l.iceLevel,
        temp: l.temp,
        salt: l.salt,
        herb: l.herb,
        spice: l.spice,
      },
    });
  }

  const total = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const id = crypto.randomUUID();
  const code = makeOrderCode();
  const now = new Date().toISOString();
  const originUrl = new URL(req.url).origin;
  const initPay = await initiatePayment({
    orderId: id,
    orderCode: code,
    method: paymentMethod,
    amount: total,
    customerName: customerName || 'Guest',
    customerPhone,
    baseUrl: originUrl,
  });

  // Accept-Before-Payment: Telebirr orders start UNPAID awaiting shop acceptance!
  // This prevents charging customers for out-of-stock ingredients or kitchen rushes.
  const initialPaymentStatus = paymentMethod === 'telebirr' ? 'unpaid' : initPay.status;

  const order: StoreOrder = {
    id,
    code,
    customerName: customerName || 'Guest',
    customerPhone,
    pickupNote,
    orderStatus: 'new',
    paymentMethod,
    paymentStatus: initialPaymentStatus,
    subtotal: total,
    total,
    rejectionReason: '',
    items: orderItems,
    payments: [
      {
        id: crypto.randomUUID(),
        provider: initPay.provider,
        txRef: initPay.txRef,
        amount: total,
        currency: 'ETB',
        status: initialPaymentStatus,
        createdAt: now,
      },
    ],
    createdAt: now,
    updatedAt: now,
  };

  store.orders.unshift(order);
  deductRecipeStock(store, order);
  writeStore(store);

  return Response.json(
    {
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
      txRef: initPay.txRef,
      checkoutUrl: undefined, // Revealed on /order/[id] only AFTER shop accepts!
      paymentMode: initPay.mode,
      createdAt: order.createdAt,
      summary: order.items.map((it) => ({
        title: it.productNameSnapshot,
        details: it.details,
        quantity: it.quantity,
        lineTotal: it.lineTotal,
        drinkId: it.productId,
      })),
    },
    { status: 201 },
  );
}
