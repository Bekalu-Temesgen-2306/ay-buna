import { NextResponse } from 'next/server';
import { getConfiguredAdmin, safeEqual } from '@/lib/auth';
import { SESSION_COOKIE, signSession } from '@/lib/session';
import { appendAudit, readStore, writeStore } from '@/lib/store';

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as {
    email?: unknown;
    password?: unknown;
  } | null;

  const email = typeof body?.email === 'string' ? body.email.toLowerCase().trim() : '';
  const password = typeof body?.password === 'string' ? body.password : '';

  const admin = getConfiguredAdmin();
  if (!admin.password) {
    return Response.json(
      { error: 'Admin password is not configured on this server.' },
      { status: 503 },
    );
  }

  if (!safeEqual(email, admin.email) || !safeEqual(password, admin.password)) {
    return Response.json({ error: 'Invalid email or password.' }, { status: 401 });
  }

  const token = await signSession({
    email: admin.email,
    name: 'Shop Owner',
    role: 'owner',
  });

  const store = readStore();
  appendAudit(
    store,
    { email: admin.email, role: 'owner' },
    'auth.login',
    'user',
    admin.email,
    'Signed in to Ay Buna Admin workspace.',
  );
  writeStore(store);

  const res = NextResponse.json({
    ok: true,
    user: { email: admin.email, name: 'Shop Owner', role: 'owner' },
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
