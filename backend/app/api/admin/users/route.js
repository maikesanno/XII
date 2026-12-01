import { adminClient, getUser, isAdminEmail } from '@/lib/supabase';

// GET /api/admin/users — список пользователей (только ADMIN_EMAILS)
export async function GET(req) {
  const { user } = await getUser(req);
  if (!user || !isAdminEmail(user.email)) return Response.json({ error: 'Нужны права админа' }, { status: 403 });
  const admin = adminClient();
  const { data, error } = await admin.from('profiles')
    .select('id,email,name,plan,credits,licenses,role,referral_code,created_at')
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  const counts = data.reduce((acc, p) => { acc[p.plan] = (acc[p.plan] || 0) + 1; return acc; }, {});
  return Response.json({ users: data, total: data.length, by_plan: counts });
}

export async function OPTIONS() { return new Response(null, { status: 204 }); }
