import { requireAdminApi } from '@/lib/auth';
import { ensurePhase3Data, estimateOrderCogs, readStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdminApi('reports');
  if (auth instanceof Response) return auth;

  const store = ensurePhase3Data(readStore());
  const activeOrders = store.orders.filter(
    (o) => o.orderStatus !== 'cancelled' && o.orderStatus !== 'rejected',
  );
  const cancelledCount = store.orders.filter(
    (o) => o.orderStatus === 'cancelled' || o.orderStatus === 'rejected',
  ).length;

  const grossSales = activeOrders.reduce((s, o) => s + o.total, 0);
  const paidRevenue = activeOrders
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((s, o) => s + o.total, 0);
  const cashDue = activeOrders
    .filter((o) => o.paymentStatus === 'cash_due')
    .reduce((s, o) => s + o.total, 0);
  const avgOrderValue = activeOrders.length
    ? Math.round(grossSales / activeOrders.length)
    : 0;

  const estimatedCogs = activeOrders.reduce((s, o) => s + estimateOrderCogs(store, o), 0);
  const grossProfit = grossSales - estimatedCogs;
  const grossMarginPct = grossSales > 0 ? Math.round((grossProfit / grossSales) * 100) : 0;

  const expenses = store.expenses || [];
  const totalExpenses = expenses.reduce((s, e) => s + e.amountEtb, 0);
  const estimatedNetProfit = grossProfit - totalExpenses;

  const drinkCounts = new Map<string, { name: string; qty: number; revenue: number }>();
  for (const o of activeOrders) {
    for (const it of o.items) {
      const cur = drinkCounts.get(it.productId) || {
        name: it.productNameSnapshot,
        qty: 0,
        revenue: 0,
      };
      cur.qty += it.quantity;
      cur.revenue += it.lineTotal;
      drinkCounts.set(it.productId, cur);
    }
  }
  const bestSellers = Array.from(drinkCounts.values()).sort((a, b) => b.revenue - a.revenue);

  return Response.json({
    metrics: {
      totalOrders: activeOrders.length,
      cancelledCount,
      grossSales,
      paidRevenue,
      cashDue,
      avgOrderValue,
      estimatedCogs,
      grossProfit,
      grossMarginPct,
      totalExpenses,
      estimatedNetProfit,
    },
    bestSellers,
    expenses,
    paymentBreakdown: {
      cash: activeOrders.filter((o) => o.paymentMethod === 'cash').length,
      telebirr: activeOrders.filter((o) => o.paymentMethod === 'telebirr').length,
    },
  });
}
