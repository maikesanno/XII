import { userClient } from '@/lib/supabase';

// GET /api/catalog?section=kits&q=trap&sort=pop|new|az&limit=50
export async function GET(req) {
  const url = new URL(req.url);
  const section = url.searchParams.get('section');
  const q = (url.searchParams.get('q') || '').trim();
  const sort = url.searchParams.get('sort') || 'pop';
  const limit = Math.min(100, parseInt(url.searchParams.get('limit') || '50', 10));

  let query = userClient().from('items').select('*').limit(limit);
  if (section) query = query.eq('section', section);
  if (q) query = query.or(`title.ilike.%${q}%,tags.cs.{${q}}`);
  if (sort === 'new') query = query.order('created_at', { ascending: false });
  else if (sort === 'az') query = query.order('title', { ascending: true });
  else query = query.order('downloads', { ascending: false });

  const { data, error } = await query;
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ items: data });
}

export async function OPTIONS() { return new Response(null, { status: 204 }); }
