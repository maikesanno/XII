import { userClient } from '@/lib/supabase';

// POST /api/auth/verify { email, token } — проверяет код из письма, возвращает session
export async function POST(req) {
  const { email, token } = await req.json().catch(() => ({}));
  if (!email || !token) return Response.json({ error: 'email и token обязательны' }, { status: 400 });
  const { data, error } = await userClient().auth.verifyOtp({ email, token, type: 'email' });
  if (error) return Response.json({ error: error.message }, { status: 400 });
  const s = data.session;
  return Response.json({
    ok: true,
    access_token: s?.access_token,
    refresh_token: s?.refresh_token,
    expires_at: s?.expires_at,
    user: { id: data.user?.id, email: data.user?.email },
  });
}

export async function OPTIONS() { return new Response(null, { status: 204 }); }
