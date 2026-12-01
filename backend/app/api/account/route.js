import { userClient, getUser, unauthorized, PLAN_LIMITS } from '@/lib/supabase';

// GET /api/account — профиль + лимиты тарифа
export async function GET(req) {
  const { user, token } = await getUser(req);
  if (!user) return unauthorized();
  let { data: profile, error } = await userClient(token).from('profiles').select('*').eq('id', user.id).maybeSingle();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  if (!profile) return Response.json({ error: 'Профиль не найден' }, { status: 404 });
  return Response.json({
    profile: { email: profile.email, name: profile.name, plan: profile.plan, credits: profile.credits, licenses: profile.licenses, referral_code: profile.referral_code, created_at: profile.created_at },
    limits: PLAN_LIMITS[profile.plan] || PLAN_LIMITS.free,
  });
}

export async function OPTIONS() { return new Response(null, { status: 204 }); }
