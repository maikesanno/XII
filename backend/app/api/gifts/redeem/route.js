import { adminClient, getUser, unauthorized } from '@/lib/supabase';

// POST /api/gifts/redeem { code } — активирует подарочный код, начисляет AI-кредиты
export async function POST(req) {
  const { user } = await getUser(req);
  if (!user) return unauthorized();
  const { code } = await req.json().catch(() => ({}));
  const normalized = (code || '').trim().toUpperCase();
  if (!normalized) return Response.json({ error: 'Укажите код' }, { status: 400 });

  const admin = adminClient();
  const { data: gift, error: gErr } = await admin.from('gift_codes').select('*').eq('code', normalized).maybeSingle();
  if (gErr) return Response.json({ error: gErr.message }, { status: 500 });
  if (!gift || !gift.active || gift.uses_left <= 0) {
    return Response.json({ error: 'Код не найден, неактивен или исчерпан' }, { status: 404 });
  }

  const { data: profile, error: pErr } = await admin.from('profiles').select('credits').eq('id', user.id).single();
  if (pErr) return Response.json({ error: pErr.message }, { status: 500 });

  const { error: updErr } = await admin.from('profiles').update({ credits: (profile.credits || 0) + gift.credits }).eq('id', user.id);
  if (updErr) return Response.json({ error: updErr.message }, { status: 500 });
  const { error: decErr } = await admin.from('gift_codes').update({ uses_left: gift.uses_left - 1 }).eq('code', normalized);
  if (decErr) return Response.json({ error: decErr.message }, { status: 500 });

  return Response.json({ ok: true, granted_credits: gift.credits, credits: (profile.credits || 0) + gift.credits });
}

export async function OPTIONS() { return new Response(null, { status: 204 }); }
