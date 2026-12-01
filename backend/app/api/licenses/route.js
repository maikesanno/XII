import { userClient, adminClient, getUser, unauthorized } from '@/lib/supabase';

// POST /api/licenses { track } — выдаёт лицензию, списывает 1 лицензию
// GET  /api/licenses — мои лицензии
export async function GET(req) {
  const { user, token } = await getUser(req);
  if (!user) return unauthorized();
  const { data, error } = await userClient(token).from('licenses_issued').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ licenses: data });
}

export async function POST(req) {
  const { user, token } = await getUser(req);
  if (!user) return unauthorized();
  const { track } = await req.json().catch(() => ({}));
  if (!track?.trim()) return Response.json({ error: 'Укажите название трека' }, { status: 400 });

  const sb = userClient(token);
  const { data: profile, error: pErr } = await sb.from('profiles').select('licenses').eq('id', user.id).single();
  if (pErr) return Response.json({ error: pErr.message }, { status: 500 });
  if (!profile || profile.licenses <= 0) {
    return Response.json({ error: 'Лицензии закончились. Оформите тариф Pro / Max / Ultra.' }, { status: 402 });
  }

  const licenseNo = 'BV-' + Date.now().toString(36).toUpperCase();
  const admin = adminClient();
  const { error: insErr } = await admin.from('licenses_issued').insert({ license_no: licenseNo, user_id: user.id, track: track.trim() });
  if (insErr) return Response.json({ error: insErr.message }, { status: 500 });
  const { error: updErr } = await admin.from('profiles').update({ licenses: profile.licenses - 1 }).eq('id', user.id);
  if (updErr) return Response.json({ error: updErr.message }, { status: 500 });

  return Response.json({
    ok: true,
    license: { license_no: licenseNo, track: track.trim(), licensee: user.email, issued_at: new Date().toISOString(), terms: 'royalty-free · коммерческое использование разрешено' },
    licenses_left: profile.licenses - 1,
  });
}

export async function OPTIONS() { return new Response(null, { status: 204 }); }
