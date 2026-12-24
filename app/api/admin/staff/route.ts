import crypto from 'node:crypto';
import { getConfiguredAdmin, requireAdminApi } from '@/lib/auth';
import {
  appendAudit,
  ensurePhase3Data,
  hashPassword,
  readStore,
  writeStore,
  type StoreStaffUser,
  type UserRole,
} from '@/lib/store';

export const dynamic = 'force-dynamic';

const VALID_ROLES: UserRole[] = ['owner', 'manager', 'cashier', 'barista'];

export async function GET() {
  const auth = await requireAdminApi('staff');
  if (auth instanceof Response) return auth;

  const store = ensurePhase3Data(readStore());
  const owner = getConfiguredAdmin();

  const staff = (store.staffUsers || []).map(({ passwordHash: _ph, ...safe }) => safe);
  return Response.json({
    rootOwner: { email: owner.email, name: 'Shop Owner', role: 'owner' as const, active: true },
    staff,
  });
}

export async function POST(req: Request) {
  const auth = await requireAdminApi('staff');
  if (auth instanceof Response) return auth;

  const body = (await req.json().catch(() => null)) as {
    email?: string;
    name?: string;
    role?: string;
    password?: string;
  } | null;

  const email = typeof body?.email === 'string' ? body.email.toLowerCase().trim() : '';
  const name = typeof body?.name === 'string' ? body.name.trim().slice(0, 60) : '';
  const password = typeof body?.password === 'string' ? body.password : '';
  const role = VALID_ROLES.includes(body?.role as UserRole) ? (body!.role as UserRole) : 'barista';

  if (!email || !email.includes('@') || !name || password.length < 6) {
    return Response.json(
      { error: 'Valid email, name, and password (min 6 chars) are required.' },
      { status: 400 },
    );
  }

  const store = ensurePhase3Data(readStore());
  const owner = getConfiguredAdmin();
  if (
    email === owner.email ||
    (store.staffUsers || []).some((u) => u.email.toLowerCase() === email)
  ) {
    return Response.json({ error: 'An account with that email already exists.' }, { status: 409 });
  }

  const user: StoreStaffUser = {
    id: crypto.randomUUID(),
    email,
    name,
    role,
    passwordHash: hashPassword(password),
    active: true,
    createdAt: new Date().toISOString(),
  };

  store.staffUsers!.push(user);
  appendAudit(
    store,
    { email: auth.email, role: auth.role },
    'staff.created',
    'user',
    user.email,
    `Added staff account "${user.name}" (${user.role}).`,
  );
  writeStore(store);

  const { passwordHash: _ph, ...safe } = user;
  return Response.json({ user: safe }, { status: 201 });
}

export async function PATCH(req: Request) {
  const auth = await requireAdminApi('staff');
  if (auth instanceof Response) return auth;

  const body = (await req.json().catch(() => null)) as {
    id?: string;
    role?: string;
    active?: boolean;
  } | null;

  if (!body?.id) return Response.json({ error: 'Staff id required' }, { status: 400 });

  const store = ensurePhase3Data(readStore());
  const user = (store.staffUsers || []).find((u) => u.id === body.id);
  if (!user) return Response.json({ error: 'Staff member not found' }, { status: 404 });

  if (body.role && VALID_ROLES.includes(body.role as UserRole)) user.role = body.role as UserRole;
  if (typeof body.active === 'boolean') user.active = body.active;

  appendAudit(
    store,
    { email: auth.email, role: auth.role },
    'staff.updated',
    'user',
    user.email,
    `Updated ${user.name}: role=${user.role}, active=${user.active}.`,
  );
  writeStore(store);

  const { passwordHash: _ph, ...safe } = user;
  return Response.json({ user: safe });
}
