import { adminClient, getUser, PLAN_LIMITS, isAdminEmail } from '@/lib/supabase';

// PATCH /api/admin/users/:id/plan { plan } — изменить тариф пользователю (без списания)
export async function PATCH(req, { params }) {
  const { user } = await getUser(req);
  if (!user || !isAdminEmail(user.email)) return Response.json({ error: 'Нужны права админа' }, { status: 403 });
  const { plan } = await req.json().catch(() => ({}));
  if (!PLAN_LIMITS[plan]) return Response.json({ error: 'Неизвестный тариф' }, { status: 400 });
  const limits = PLAN_LIMITS[plan];
  const { data, error } = await adminClient().from('profiles')
    .update({ plan, credits: limits.credits, licenses: limits.licenses })
    .eq('id', params.id)
    .select('id,email,plan,credits,licenses')
    .single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true, profile: data });
}

export async function OPTIONS() { return new Response(null, { status: 204 }); }
