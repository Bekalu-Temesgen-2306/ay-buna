// Payment provider layer for Ay Buna.
// Supports Cash on Pickup explicitly + Chapa Hosted Checkout (Telebirr / ETB).
// - When CHAPA_SECRET_KEY is configured, calls Chapa's live/test v1 API.
// - When CHAPA_SECRET_KEY is unset, routes to the branded local /pay/[txRef]
//   test-mode simulator so the full redirect -> verify flow works safely offline.

export type PaymentMethod = 'cash' | 'telebirr';
export type PaymentStatus =
  | 'unpaid'
  | 'pending'
  | 'cash_due'
  | 'paid'
  | 'failed'
  | 'refunded';

export interface InitiatedPayment {
  txRef: string;
  provider: 'cash' | 'chapa_telebirr';
  status: PaymentStatus;
  checkoutUrl?: string;
  mode: 'counter' | 'chapa_live' | 'test_simulator';
}

export interface VerifyResult {
  verified: boolean;
  status: PaymentStatus;
  amount?: number;
  currency?: string;
  reason?: string;
}

export async function initiatePayment(params: {
  orderId: string;
  orderCode: string;
  method: PaymentMethod;
  amount: number;
  customerName: string;
  customerPhone?: string;
  baseUrl: string;
}): Promise<InitiatedPayment> {
  const { orderId, orderCode, method, amount, customerName, customerPhone, baseUrl } = params;

  if (method === 'cash') {
    return {
      txRef: `CASH-${orderCode}-${Date.now().toString(36).toUpperCase()}`,
      provider: 'cash',
      status: 'cash_due',
      mode: 'counter',
    };
  }

  const txRef = `AYB-${orderCode}-${orderId.slice(0, 6).toUpperCase()}`;
  const chapaKey = process.env.CHAPA_SECRET_KEY;

  if (chapaKey) {
    try {
      const res = await fetch('https://api.chapa.co/v1/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${chapaKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: String(amount),
          currency: 'ETB',
          tx_ref: txRef,
          first_name: customerName || 'Guest',
          phone_number: customerPhone || undefined,
          callback_url: `${baseUrl}/api/payments/chapa/webhook`,
          return_url: `${baseUrl}/order/${orderId}?tx_ref=${encodeURIComponent(txRef)}`,
          customization: {
            title: 'Ay Buna Coffee',
            description: `Order ${orderCode}`,
          },
        }),
      });
      const json = (await res.json().catch(() => null)) as {
        status?: string;
        data?: { checkout_url?: string };
      } | null;

      if (res.ok && json?.status === 'success' && json.data?.checkout_url) {
        return {
          txRef,
          provider: 'chapa_telebirr',
          status: 'pending',
          checkoutUrl: json.data.checkout_url,
          mode: 'chapa_live',
        };
      }
    } catch (err) {
      console.error('Chapa initialize failed, falling back to test simulator:', err);
    }
  }

  // Branded local test-mode checkout simulator (never charges real money)
  return {
    txRef,
    provider: 'chapa_telebirr',
    status: 'pending',
    checkoutUrl: `/pay/${encodeURIComponent(txRef)}`,
    mode: 'test_simulator',
  };
}

export async function verifyChapaTransaction(
  txRef: string,
  expectedAmount: number,
): Promise<VerifyResult> {
  const chapaKey = process.env.CHAPA_SECRET_KEY;
  if (!chapaKey) {
    return { verified: false, status: 'pending', reason: 'Test simulator mode' };
  }

  try {
    const res = await fetch(
      `https://api.chapa.co/v1/transaction/verify/${encodeURIComponent(txRef)}`,
      {
        headers: { Authorization: `Bearer ${chapaKey}` },
        cache: 'no-store',
      },
    );
    const json = (await res.json().catch(() => null)) as {
      status?: string;
      data?: { status?: string; amount?: number | string; currency?: string };
    } | null;

    if (!res.ok || json?.status !== 'success' || !json.data) {
      return { verified: false, status: 'failed', reason: 'Gateway verification failed' };
    }

    const paidAmount = Number(json.data.amount);
    const currency = String(json.data.currency || '').toUpperCase();
    if (json.data.status !== 'success') {
      return { verified: false, status: 'failed', reason: `Status: ${json.data.status}` };
    }
    if (currency !== 'ETB' || Math.round(paidAmount) !== Math.round(expectedAmount)) {
      return {
        verified: false,
        status: 'failed',
        reason: 'Amount or currency mismatch',
      };
    }

    return { verified: true, status: 'paid', amount: paidAmount, currency };
  } catch {
    return { verified: false, status: 'pending', reason: 'Network verification error' };
  }
}
