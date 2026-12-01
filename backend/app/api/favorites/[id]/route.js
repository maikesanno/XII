import { userClient, getUser, unauthorized } from '@/lib/supabase';

// DELETE /api/favorites/:id — убрать из избранного (:id = item_id)
export async function DELETE(req, { params }) {
  const { user, token } = await getUser(req);
  if (!user) return unauthorized();
  const { error } = await userClient(token).from('favorites').delete().eq('user_id', user.id).eq('item_id', params.id);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}

export async function OPTIONS() { return new Response(null, { status: 204 }); }
