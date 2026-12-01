import { adminClient, getUser, unauthorized, PLAN_LIMITS, isAdminEmail } from '@/lib/supabase';

// POST /api/account/plan { plan: 'free'|'pro'|'max'|'ultra' }
// ВНИМАНИЕ: оплата НЕ списывается — тариф меняется напрямую (по ТЗ проекта).
// При подключении ЮKassa/Stripe этот эндпоинт должен вызываться только из вебхука оплаты.
export async function POST(req) {
  const { user } = await getUser(req);
  if (!user) return unauthorized();
  const { plan } = await req.json().catch(() => ({}));
  if (!PLAN_LIMITS[plan]) return Response.json({ error: 'Неизвестный тариф' }, { status: 400 });

  const admin = adminClient();
  const limits = PLAN_LIMITS[plan];
  const { data, error } = await admin.from('profiles')
    .update({ plan, credits: limits.credits, licenses: limits.licenses })
    .eq('id', user.id)
    .select('plan, credits, licenses')
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true, ...data });
}

export async function PATCH(req) {
  // Админ может менять тариф любому пользователю: { user_id, plan }
  const { user } = await getUser(req);
  if (!user || !isAdminEmail(user.email)) return Response.json({ error: 'Нужны права админа' }, { status: 403 });
  const { user_id, plan } = await req.json().catch(() => ({}));
  if (!user_id || !PLAN_LIMITS[plan]) return Response.json({ error: 'user_id и корректный plan обязательны' }, { status: 400 });
  const limits = PLAN_LIMITS[plan];
  const { data, error } = await adminClient().from('profiles')
    .update({ plan, credits: limits.credits, licenses: limits.licenses })
    .eq('id', user_id).select('id,email,plan').single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true, profile: data });
}

export async function OPTIONS() { return new Response(null, { status: 204 }); }
