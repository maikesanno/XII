import { userClient, getUser, unauthorized } from '@/lib/supabase';

// POST /api/catalog/:id/download — авторизованным: пишет в downloads, увеличивает счётчик.
// В реальном продукте здесь — выдача подписанной ссылки на файл в S3/R2.
export async function POST(req, { params }) {
  const { user, token } = await getUser(req);
  if (!user) return unauthorized();
  const sb = userClient(token);

  const { data: item, error: itemErr } = await sb.from('items').select('id,title').eq('id', params.id).maybeSingle();
  if (itemErr || !item) return Response.json({ error: 'Элемент не найден' }, { status: 404 });

  await sb.from('downloads').insert({ user_id: user.id, item_id: item.id });
  await sb.rpc('increment_item_download', { p_id: item.id }); // может не сработать у анона — не критично

  return Response.json({
    ok: true,
    title: item.title,
    message: 'Скачивание начнётся (в демо файл не отдаётся). В проде — подписанная ссылка из S3.',
    download_url: null,
  });
}

export async function OPTIONS() { return new Response(null, { status: 204 }); }
