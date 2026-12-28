import { NextResponse } from 'next/server';
import { getConfiguredAdmin, safeEqual } from '@/lib/auth';
import { defaultAdminHome } from '@/lib/permissions';
import { SESSION_COOKIE, signSession } from '@/lib/session';
import { appendAudit, ensurePhase3Data, readStore, verifyPasswordHash, writeStore } from '@/lib/store';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    email?: unknown;
    password?: unknown;
  } | null;

  const email = typeof body?.email === 'string' ? body.email.toLowerCase().trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!email || !password) {
    return Response.json({ error: 'Email and password are required.' }, { status: 400 });
  }

  const store = ensurePhase3Data(readStore());
  const owner = getConfiguredAdmin();

  if (!owner.password && (store.staffUsers || []).length === 0) {
    return Response.json(
      {
        error:
          'Admin credentials are not configured yet. Add ADMIN_EMAIL and ADMIN_PASSWORD in Vercel Environment Variables (Production), then redeploy.',
      },
      { status: 503 },
    );
  }

  let matchedUser: { email: string; name: string; role: 'owner' | 'manager' | 'cashier' | 'barista' } | null = null;

  // 1. Check root Owner account
  if (owner.password && safeEqual(email, owner.email) && safeEqual(password, owner.password)) {
    matchedUser = { email: owner.email, name: 'Shop Owner', role: 'owner' };
  }

  // 2. Check active Staff accounts (manager, cashier, barista, additional owners)
  if (!matchedUser) {
    const staff = (store.staffUsers || []).find(
      (u) => u.email.toLowerCase() === email && u.active,
    );
    if (staff && verifyPasswordHash(password, staff.passwordHash)) {
      matchedUser = { email: staff.email, name: staff.name, role: staff.role };
    }
  }

  if (!matchedUser) {
    return Response.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  const token = await signSession(matchedUser);
  appendAudit(
    store,
    { email: matchedUser.email, role: matchedUser.role },
    'auth.login',
    'user',
    matchedUser.email,
    `${matchedUser.name} (${matchedUser.role}) signed in.`,
  );
  writeStore(store);

  const res = NextResponse.json({
    ok: true,
    user: matchedUser,
    redirectTo: defaultAdminHome(matchedUser.role),
  });
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 12,
  });
  return res;
}
