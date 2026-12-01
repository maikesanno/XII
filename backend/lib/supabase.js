import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

export const ENV_MISSING = !url || !anon;
export const ENV_ERROR = 'Supabase не настроен: создайте backend/.env.local по образцу .env.example (см. backend/README.md)';

// «Пустой» клиент, если ключи не заданы: любой запрос возвращает понятную ошибку JSON вместо падения.
function stubClient() {
  const error = { message: ENV_ERROR };
  const chainHandler = {
    get(_t, prop) {
      if (prop === 'then') return (resolve) => resolve({ data: null, error });
      return () => chainable;
    },
  };
  const chainable = new Proxy(function () {}, chainHandler);
  return {
    from: () => chainable,
    rpc: async () => ({ data: null, error }),
    auth: {
      getUser: async () => ({ data: {}, error }),
      signInWithOtp: async () => ({ error }),
      verifyOtp: async () => ({ data: {}, error }),
    },
  };
}

// Клиент «от имени пользователя» (RLS применяется)
export function userClient(accessToken) {
  if (ENV_MISSING) return stubClient();
  return createClient(url, anon, {
    global: { headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {} },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

// Сервисный клиент (обходит RLS) — ТОЛЬКО сервер
export function adminClient() {
  if (!url || !service) return stubClient();
  return createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
}

// Достаёт пользователя из Authorization: Bearer <access_token>
export async function getUser(req) {
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return { user: null, token: null };
  const { data, error } = await userClient(token).auth.getUser(token);
  if (error || !data?.user) return { user: null, token: null };
  return { user: data.user, token };
}

export function isAdminEmail(email) {
  const list = (process.env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  return !!email && list.includes(email.toLowerCase());
}

export const PLAN_LIMITS = {
  free:  { licenses: 0,   credits: 0   },
  pro:   { licenses: 5,   credits: 100 },
  max:   { licenses: 20,  credits: 250 },
  ultra: { licenses: 9999, credits: 600 },
};

export function unauthorized() {
  return Response.json({ error: ENV_MISSING ? ENV_ERROR : 'unauthorized' }, { status: ENV_MISSING ? 503 : 401 });
}
