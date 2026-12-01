import { userClient } from '@/lib/supabase';

// POST /api/auth/otp { email } — Supabase шлёт письмо со ссылкой/кодом (настоящий email)
export async function POST(req) {
  const { email } = await req.json().catch(() => ({}));
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
    return Response.json({ error: 'Введите корректный email' }, { status: 400 });
  }
  const siteUrl = process.env.SITE_URL || 'https://backend-beta-ten-61.vercel.app';
  const { error } = await userClient().auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, emailRedirectTo: siteUrl },
  });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true, note: 'Код отправлен. Действителен несколько минут.' });
}

export async function OPTIONS() { return new Response(null, { status: 204 }); }
