# BeatVault — бэкенд (Next.js API + Supabase)

Всё сохраняется на сервере: профили, тарифы, AI-кредиты, лицензии, избранное, скачивания, тикеты, рефералка, подарочные коды. Авторизация — **настоящий OTP на email** через Supabase Auth (письмо реально приходит; встроенный SMTP Supabase — до ~2 писем/час, для прода подключите свой SMTP в Auth → SMTP Settings).

## 1. Создайте проект Supabase (5 минут)

1. supabase.com → New project → любая ближняя к вам зона (например, Frankfurt).
2. SQL Editor → вставьте и выполните `supabase/schema.sql`, затем `supabase/seed.sql` (демо-каталог ~30 позиций + код `VAULT2026` на +50 кредитов).
3. Auth → Providers → Email включён (по умолчанию). Auth → SMTP Settings — опционально свой SMTP.
4. Project Settings → API: скопируйте `Project URL`, `anon key`, `service_role key`.

## 2. Настройте и запустите

```bash
cd beatvault/backend
cp .env.example .env.local   # впишите URL и ключи + ADMIN_EMAILS=ваша_почта
npm install
npm run dev                  # http://localhost:3000  → /admin
```

Продакшен: `npm run build && npm start`. Деплой: любая Node-платформа (Vercel проще всего: тот же `.env` в настройках проекта).

## 3. Включите бэкенд во фронтенде

В открытом сайте (порт 8000) откройте DevTools → Console и выполните:

```js
localStorage.bv_api = 'http://localhost:3000'   // адрес бэкенда
```

После обновления страницы `backend-sync.js` перенаправит OTP-вход, смену тарифа, лицензии, подарочные коды, тикеты, вывод средств и каталог на сервер. Если сервер недоступен — всё молча вернётся в демо-режим (код 1234, localStorage).

## 4. Админка

`http://localhost:3000/admin` — защищена `ADMIN_EMAILS`:
1) введите свою почту → «Отправить код»; 2) введите код из письма → токен подставится сам;
3) «Загрузить пользователей» → можно менять тариф (pro/max/ultra) любому — без списания денег.
Также `POST /api/admin/items` для добавления контента, `GET /api/admin/items` — список.

## 5. API (Authorization: Bearer <access_token> после /verify)

| Метод | Путь | Что делает |
|---|---|---|
| POST | /api/auth/otp | Отправить код на email (настоящий) |
| POST | /api/auth/verify | Проверить код → вернуть access_token |
| GET  | /api/catalog?section=&q=&sort= | Каталог (поиск, фильтры) |
| POST | /api/catalog/:id/download | Зафиксировать скачивание |
| GET/POST | /api/favorites | Список / добавить избранное |
| DELETE | /api/favorites/:item_id | Убрать из избранного |
| GET  | /api/account | Профиль + лимиты тарифа |
| POST | /api/account/plan | Выбрать тариф (без списания! подключите ЮKassa/Stripe-webhook) |
| PATCH | /api/account/plan | То же, но вызов админом (если ВНЕШНИЙ billing) |
| GET/POST/PATCH | /api/tickets | Тикеты: список / создать / эскалировать·закрыть |
| GET/POST | /api/licenses | Мои лицензии / выдать новую (списывает 1) |
| POST | /api/gifts/redeem | Активация подарочного кода |
| GET/POST | /api/referral | Ссылка, баланс / заявка на вывод (мин. 500 ₽) |
| GET  | /api/admin/users | Пользователи + сводка по тарифам (админ) |
| PATCH | /api/admin/users/:id/plan | Сменить тариф пользователю (админ) |
| GET/POST | /api/admin/items | Каталог целиком / добавить позицию (админ) |

Пример:
```bash
curl -X POST http://localhost:3000/api/auth/otp -H 'Content-Type: application/json' -d '{"email":"you@example.com"}'
```

## Безопасность

- `service_role` применяется только на сервере и только в admin/gift/license-эндпоинтах.
- RLS включён на всех таблицах: пользователь видит и меняет только своё.
- CORS открыт (`*`) в `next.config.js` — для прода замените на ваш домен.
- Тариф меняется **без оплаты** по ТЗ; для боевого биллинга вызывайте смену плана из вебхука платёжной системы.
- Файлы каталога (mp3/zip) пока не отдаются: `download` фиксирует факт скачивания. Для прода — S3/R2 + подписанные ссылки (в `/api/catalog/:id/download` верните `download_url`).
