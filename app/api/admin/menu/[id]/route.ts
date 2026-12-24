import { requireAdminApi } from '@/lib/auth';
import { appendAudit, readStore, writeStore } from '@/lib/store';

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi('menu');
  if (auth instanceof Response) return auth;

  const { id } = await params;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return Response.json({ error: 'Invalid payload' }, { status: 400 });

  const store = readStore();
  const product = store.products.find((p) => p.id === id);
  if (!product) return Response.json({ error: 'Product not found' }, { status: 404 });

  const changes: string[] = [];

  if (typeof body.name === 'string' && body.name.trim()) {
    product.name = body.name.trim().slice(0, 60);
    changes.push('name');
  }
  if (typeof body.amharic === 'string' && body.amharic.trim()) {
    product.amharic = body.amharic.trim().slice(0, 40);
  }
  if (typeof body.tagline === 'string') product.tagline = body.tagline.trim().slice(0, 60);
  if (typeof body.description === 'string') product.description = body.description.trim().slice(0, 180);
  if (typeof body.basePrice === 'number' && Number.isFinite(body.basePrice) && body.basePrice > 0) {
    const prev = product.basePrice;
    product.basePrice = Math.round(body.basePrice);
    if (prev !== product.basePrice) changes.push(`price ${prev} → ${product.basePrice} ETB`);
  }
  if (typeof body.available === 'boolean' && body.available !== product.available) {
    product.available = body.available;
    changes.push(body.available ? 'marked available' : 'marked unavailable');
  }
  if (typeof body.featured === 'boolean') {
    product.featured = body.featured;
    changes.push(body.featured ? 'featured' : 'unfeatured');
  }
  if (typeof body.archived === 'boolean') {
    product.archived = body.archived;
    changes.push(body.archived ? 'archived' : 'restored');
  }
  if (typeof body.prepMinutes === 'number' && body.prepMinutes >= 1) {
    product.prepMinutes = Math.round(body.prepMinutes);
  }

  if (changes.length > 0) {
    appendAudit(
      store,
      { email: auth.email, role: auth.role },
      'product.updated',
      'product',
      product.id,
      `${product.name}: ${changes.join(', ')}`,
    );
  }

  writeStore(store);
  return Response.json({ product });
}

// Archive instead of hard-deleting so historical orders remain accurate
export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await requireAdminApi('menu');
  if (auth instanceof Response) return auth;

  const { id } = await params;
  const store = readStore();
  const product = store.products.find((p) => p.id === id);
  if (!product) return Response.json({ error: 'Product not found' }, { status: 404 });

  product.archived = true;
  product.available = false;
  appendAudit(
    store,
    { email: auth.email, role: auth.role },
    'product.archived',
    'product',
    product.id,
    `Archived "${product.name}" (preserved in order history).`,
  );
  writeStore(store);
  return Response.json({ ok: true, product });
}
