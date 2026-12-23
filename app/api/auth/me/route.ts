import { getSessionFromCookies } from '@/lib/auth';

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) return Response.json({ user: null }, { status: 401 });
  return Response.json({
    user: { email: session.email, name: session.name, role: session.role },
  });
}
