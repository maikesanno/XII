import { userClient, getUser, unauthorized } from '@/lib/supabase';

// GET /api/referral — код, статистика
// POST /api/referral { amount } — заявка на вывод (сохраняется как событие с отрицательной суммой? нет — отдельная логика ниже)
// Для MVP: вывод фиксируем событием с amount = -сумма; бухгалтeрия/статусы — в админке.
export async function GET(req) {
  const { user, token } = await getUser(req);
  if (!user) return unauthorized();
  const sb = userClient(token);
  const { data: profile, error: pErr } = await sb.from('profiles').select('referral_code').eq('id', user.id).single();
  if (pErr) return Response.json({ error: pErr.message }, { status: 500 });
  const { data: events, error: eErr } = await sb.from('referral_events').select('*').eq('referrer_id', user.id).order('created_at', { ascending: false });
  if (eErr) return Response.json({ error: eErr.message }, { status: 500 });
  const balance = (events || []).reduce((sum, e) => sum + Number(e.amount), 0);
  return Response.json({ referral_code: profile?.referral_code, link: `https://beatvault.app/r/${profile?.referral_code}`, events: events || [], balance });
}

export async function POST(req) {
  const { user, token } = await getUser(req);
  if (!user) return unauthorized();
  const { amount } = await req.json().catch(() => ({}));
  const sum = Number(amount);
  if (!(sum >= 500)) return Response.json({ error: 'Минимальная сумма вывода — 500 ₽' }, { status: 400 });
  // Списываем с реферального баланса событием
  const { data, error } = await userClient(token).from('referral_events').insert({ referrer_id: user.id, amount: -sum }).select('*').single();
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true, withdrawal: sum, event: data });
}

export async function OPTIONS() { return new Response(null, { status: 204 }); }
