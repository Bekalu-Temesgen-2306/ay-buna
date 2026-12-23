import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { SESSION_COOKIE, verifySession, type SessionPayload } from './session';

// Default owner account comes from environment variables.
// In local development without ADMIN_PASSWORD set, a clear demo account is enabled.
export function getConfiguredAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'owner@aybuna.local').toLowerCase().trim();
  const password = process.env.ADMIN_PASSWORD || (process.env.NODE_ENV !== 'production' ? 'aybuna2026' : '');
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

export async function requireAdminApi(): Promise<SessionPayload | Response> {
  const session = await getSessionFromCookies();
  if (!session) {
    return Response.json({ error: 'Unauthorized' }, { status: 401 });
  }
  return session;
}
