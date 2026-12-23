import { readStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

export async function GET() {
  const store = readStore();
  return Response.json({
    products: store.products
      .filter((p) => !p.archived)
      .sort((a, b) => a.sortOrder - b.sortOrder),
    origins: store.origins,
    modifiers: store.modifiers,
    settings: store.settings,
  });
}
