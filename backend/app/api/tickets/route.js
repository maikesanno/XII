import { userClient, getUser, unauthorized } from '@/lib/supabase';

// GET  /api/tickets — мои тикеты
// POST /api/tickets { subject, body }
// PATCH /api/tickets { id, status: 'escalated'|'closed' }
export async function GET(req) {
  const { user, token } = await getUser(req);
  if (!user) return unauthorized();
  const { data, error } = await userClient(token).from('tickets').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ tickets: data });
}

export async function POST(req) {
  const { user, token } = await getUser(req);
  if (!user) return unauthorized();
  const { subject, body } = await req.json().catch(() => ({}));
  if (!subject?.trim() || !body?.trim()) return Response.json({ error: 'subject и body обязательны' }, { status: 400 });
  const { data, error } = await userClient(token).from('tickets').insert({ user_id: user.id, subject: subject.trim(), body: body.trim() }).select('*').single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true, ticket: data });
}

export async function PATCH(req) {
  const { user, token } = await getUser(req);
  if (!user) return unauthorized();
  const { id, status } = await req.json().catch(() => ({}));
  if (!id || !['escalated', 'closed', 'open'].includes(status)) return Response.json({ error: 'id и status (open|escalated|closed) обязательны' }, { status: 400 });
  const { data, error } = await userClient(token).from('tickets').update({ status }).eq('id', id).eq('user_id', user.id).select('*').single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true, ticket: data });
}

export async function OPTIONS() { return new Response(null, { status: 204 }); }
