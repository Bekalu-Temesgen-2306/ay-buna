import { requireAdminApi } from '@/lib/auth';
import {
  appendAudit,
  readStore,
  writeStore,
  type StoreProduct,
} from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await requireAdminApi('menu');
  if (auth instanceof Response) return auth;

  const store = readStore();
  return Response.json({
    products: store.products.sort((a, b) => a.sortOrder - b.sortOrder),
    origins: store.origins,
    modifiers: store.modifiers,
  });
}

export async function POST(req: Request) {
  const auth = await requireAdminApi('menu');
  if (auth instanceof Response) return auth;

  const body = (await req.json().catch(() => null)) as Partial<StoreProduct> | null;
  const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 60) : '';
  const amharic = typeof body?.amharic === 'string' ? body.amharic.trim().slice(0, 40) : name;
  const basePrice = Number(body?.basePrice);

  if (!name || !Number.isFinite(basePrice) || basePrice <= 0) {
    return Response.json({ error: 'Name and positive base price are required.' }, { status: 400 });
  }

  const store = readStore();
  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `drink-${Date.now()}`;

  const id = store.products.some((p) => p.id === slug)
    ? `${slug}-${Math.floor(Math.random() * 900 + 100)}`
    : slug;

  const product: StoreProduct = {
    id,
    name,
    amharic,
    category: typeof body?.category === 'string' && body.category.trim() ? body.category.trim() : 'Coffee',
    tagline: typeof body?.tagline === 'string' ? body.tagline.trim().slice(0, 60) : 'House specialty',
    description:
      typeof body?.description === 'string' && body.description.trim()
        ? body.description.trim().slice(0, 180)
        : 'Freshly roasted Ethiopian coffee crafted to order.',
    imageUrl:
      typeof body?.imageUrl === 'string' && body.imageUrl.trim()
        ? body.imageUrl.trim()
        : '/images/buna-ceremony.jpg',
    basePrice: Math.round(basePrice),
    prepMinutes: Math.max(1, Math.round(Number(body?.prepMinutes) || 6)),
    intensity: ([1, 2, 3, 4, 5].includes(Number(body?.intensity))
      ? Number(body?.intensity)
      : 3) as 1 | 2 | 3 | 4 | 5,
    caffeineMg: Math.max(0, Math.round(Number(body?.caffeineMg) || 85)),
    available: body?.available !== false,
    featured: Boolean(body?.featured),
    archived: false,
    sortOrder: store.products.length,
    hasSize: Boolean(body?.hasSize),
    hasShots: Boolean(body?.hasShots),
    hasMilk: Boolean(body?.hasMilk),
    hasTemp: Boolean(body?.hasTemp),
    hasIce: Boolean(body?.hasIce),
    isTraditional: Boolean(body?.isTraditional),
    notes: Array.isArray(body?.notes) ? body.notes.slice(0, 4).map(String) : ['Roasted cocoa', 'Warm spice'],
    stats: { body: 75, sweetness: 60, brightness: 70, aroma: 84 },
  };

  store.products.push(product);
  appendAudit(
    store,
    { email: auth.email, role: auth.role },
    'product.created',
    'product',
    product.id,
    `Added "${product.name}" at ${product.basePrice} ETB.`,
  );
  writeStore(store);

  return Response.json({ product }, { status: 201 });
}

// Update origin availability/price or modifier price deltas cleanly
export async function PATCH(req: Request) {
  const auth = await requireAdminApi('menu');
  if (auth instanceof Response) return auth;

  const body = (await req.json().catch(() => null)) as {
    kind?: 'origin' | 'modifier';
    id?: string;
    available?: boolean;
    enabled?: boolean;
    priceDelta?: number;
  } | null;

  const store = readStore();

  if (body?.kind === 'origin' && body.id) {
    const orig = store.origins.find((o) => o.id === body.id);
    if (!orig) return Response.json({ error: 'Origin not found' }, { status: 404 });
    if (typeof body.available === 'boolean') orig.available = body.available;
    if (typeof body.priceDelta === 'number' && Number.isFinite(body.priceDelta)) {
      orig.priceDelta = Math.round(body.priceDelta);
    }
    appendAudit(
      store,
      { email: auth.email, role: auth.role },
      'origin.updated',
      'origin',
      orig.id,
      `Updated ${orig.name} (${orig.available ? 'Available' : 'Unavailable'}, +${orig.priceDelta} ETB).`,
    );
    writeStore(store);
    return Response.json({ origin: orig });
  }

  if (body?.kind === 'modifier' && body.id) {
    const mod = store.modifiers.find((m) => m.id === body.id);
    if (!mod) return Response.json({ error: 'Modifier not found' }, { status: 404 });
    if (typeof body.enabled === 'boolean') mod.enabled = body.enabled;
    if (typeof body.priceDelta === 'number' && Number.isFinite(body.priceDelta)) {
      mod.priceDelta = Math.round(body.priceDelta);
    }
    appendAudit(
      store,
      { email: auth.email, role: auth.role },
      'modifier.updated',
      'modifier',
      mod.id,
      `Updated modifier "${mod.label}" (${mod.enabled ? 'Enabled' : 'Disabled'}, ${mod.priceDelta} ETB).`,
    );
    writeStore(store);
    return Response.json({ modifier: mod });
  }

  return Response.json({ error: 'Invalid update payload' }, { status: 400 });
}
