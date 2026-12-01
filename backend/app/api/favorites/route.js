import { userClient, getUser, unauthorized } from '@/lib/supabase';

// GET  /api/favorites            — список id избранного
// POST /api/favorites            { item_id } — добавить
export async function GET(req) {
  const { user, token } = await getUser(req);
  if (!user) return unauthorized();
  const { data, error } = await userClient(token).from('favorites').select('item_id, items(section,title,tags,size)');
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ favorites: data });
}

export async function POST(req) {
  const { user, token } = await getUser(req);
  if (!user) return unauthorized();
  const { item_id } = await req.json().catch(() => ({}));
  if (!item_id) return Response.json({ error: 'item_id обязателен' }, { status: 400 });
  const { error } = await userClient(token).from('favorites').upsert({ user_id: user.id, item_id }, { onConflict: 'user_id,item_id' });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}

export async function OPTIONS() { return new Response(null, { status: 204 }); }
