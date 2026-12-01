import { adminClient, getUser, isAdminEmail } from '@/lib/supabase';

// GET  /api/admin/items — весь каталог с числом позиций по разделам
// POST /api/admin/items { section, title, tags[], size, hot }
export async function GET(req) {
  const { user } = await getUser(req);
  if (!user || !isAdminEmail(user.email)) return Response.json({ error: 'Нужны права админа' }, { status: 403 });
  const { data, error } = await adminClient().from('items').select('*').order('section').order('title');
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ items: data });
}

export async function POST(req) {
  const { user } = await getUser(req);
  if (!user || !isAdminEmail(user.email)) return Response.json({ error: 'Нужны права админа' }, { status: 403 });
  const { section, title, tags, size, hot } = await req.json().catch(() => ({}));
  const allowed = ['plugins','kits','samples','midi','presets','projects','themes','banks','connects'];
  if (!allowed.includes(section) || !title?.trim()) return Response.json({ error: 'section и title обязательны; section ∈ ' + allowed.join(',') }, { status: 400 });
  const { data, error } = await adminClient().from('items')
    .insert({ section, title: title.trim(), tags: Array.isArray(tags) ? tags : [], size: size || null, hot: !!hot })
    .select('*').single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true, item: data });
}

export async function OPTIONS() { return new Response(null, { status: 204 }); }
