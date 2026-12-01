#!/usr/bin/env node
/* Интерактивное создание backend/.env.local
   Запуск: node setup-env.js
   Берите значения здесь: Supabase → ваш проект → Project Settings → API */
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise(res => rl.question(q, a => res(a.trim())));

(async () => {
  console.log('=== BeatVault — настройка .env.local ===\n');
  console.log('Откройте: supabase.com → ваш проект → Project Settings → API\n');

  const url = await ask('Project URL (https://xxxx.supabase.co): ');
  const anon = await ask('anon public key: ');
  const service = await ask('service_role key (СЕКРЕТНО): ');
  const admins = await ask('ADMIN_EMAILS (через запятую): ');

  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url)) { console.error('\n✗ URL должен выглядеть как https://xxxx.supabase.co'); process.exit(1); }
  if (anon.length < 20 || service.length < 20) { console.error('\n✗ Ключи выглядят слишком короткими'); process.exit(1); }

  const env = [
    `NEXT_PUBLIC_SUPABASE_URL=${url.replace(/\/$/, '')}`,
    `NEXT_PUBLIC_SUPABASE_ANON_KEY=${anon}`,
    `SUPABASE_SERVICE_ROLE_KEY=${service}`,
    `ADMIN_EMAILS=${admins}`,
    '',
  ].join('\n');

  const target = path.join(__dirname, '.env.local');
  fs.writeFileSync(target, env, { mode: 0o600 });
  rl.close();
  console.log('\n✓ Сохранено в backend/.env.local (права 600, файл в .gitignore)');
  console.log('\nДальше:');
  console.log('  npm run dev        # http://localhost:3000 → /admin');
})().catch(e => { console.error(e); process.exit(1); });
