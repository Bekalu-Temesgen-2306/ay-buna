import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { hasPermission, type Permission } from './permissions';
import { SESSION_COOKIE, verifySession, type SessionPayload } from './session';

// Root owner account comes from environment variables.
// In local development without ADMIN_PASSWORD set, a clear demo password is used.
export function getConfiguredAdmin() {
  const rawEmail = process.env.ADMIN_EMAIL || 'owner@aybuna.local';
  const rawPassword =
    process.env.ADMIN_PASSWORD || (process.env.NODE_ENV !== 'production' ? 'aybuna2026' : '');
  const email = rawEmail.replace(/^["']|["']$/g, '').toLowerCase().trim();
  const password = rawPassword.replace(/^["']|["']$/g, '');
  return { email, password, isDemoDefault: !process.env.ADMIN_PASSWORD };
}

export function safeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export async function getSessionFromCookies(): Promise<SessionPayload | null> {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value);
}

export async function requireAdminApi(perm?: Permission): Promise<SessionPayload | Response> {
  const session = await getSessionFromCookies();
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (perm && !hasPermission(session.role, perm)) {
    return Response.json(
      { error: `Forbidden: "${session.role}" role lacks "${perm}" permission.` },
      { status: 403 },
    );
  }
  return session;
}
