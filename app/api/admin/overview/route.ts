import { requireAdminApi } from '@/lib/auth';
import { readStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdminApi('overview');
  if (auth instanceof Response) return auth;

  const store = readStore();
  const today = new Date().toISOString().slice(0, 10);
  const todaysOrders = store.orders.filter((o) => o.createdAt.slice(0, 10) === today);

  const todaysSales = todaysOrders
    .filter((o) => o.orderStatus !== 'cancelled' && o.orderStatus !== 'rejected')
    .reduce((sum, o) => sum + o.total, 0);

  const pendingOrders = store.orders.filter((o) =>
    ['new', 'accepted', 'preparing'].includes(o.orderStatus),
  ).length;

  const unavailableProducts = store.products.filter(
    (p) => !p.archived && !p.available,
  ).length;

  const lowStockItems = (store.inventory || []).filter(
    (i) => i.stock <= i.lowThreshold,
  ).length;

  const paidRevenue = todaysOrders
    .filter((o) => o.paymentStatus === 'paid')
    .reduce((sum, o) => sum + o.total, 0);

  return Response.json({
    kpis: {
      todaysOrders: todaysOrders.length,
      todaysSales,
      paidRevenue,
      pendingOrders,
      unavailableProducts,
      lowStockItems,
    },
    settings: store.settings,
    recentOrders: store.orders.slice(0, 6),
    auditLogs: store.auditLogs.slice(0, 10),
  });
}
