-- ============================================================
-- BeatVault — схема Supabase (выполнить в SQL Editor проекта)
-- ============================================================
create extension if not exists "pgcrypto";

-- ---------- Профили (1:1 с auth.users) ----------
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  email         text,
  name          text,
  plan          text not null default 'free' check (plan in ('free','pro','max','ultra')),
  credits       int  not null default 0,
  licenses      int  not null default 0,
  role          text not null default 'user' check (role in ('user','admin')),
  referral_code text unique not null default substr(md5(random()::text || clock_timestamp()::text), 1, 8),
  created_at    timestamptz not null default now()
);

-- Автосоздание профиля при регистрации
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, split_part(coalesce(new.email,'user@beatvault'), '@', 1))
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- Каталог ----------
create table if not exists public.items (
  id          uuid primary key default gen_random_uuid(),
  section     text not null check (section in ('plugins','kits','samples','midi','presets','projects','themes','banks','connects')),
  title       text not null,
  tags        text[] not null default '{}',
  size        text,
  downloads   int  not null default 0,
  hot         boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists items_section_idx on public.items(section);
create index if not exists items_tags_idx on public.items using gin (tags);
-- Защита от дублей при повторном запуске seed.sql
create unique index if not exists items_section_title_uniq on public.items (section, title);

create or replace function public.increment_item_download(p_id uuid)
returns void language sql security definer set search_path = public as $$
  update public.items set downloads = downloads + 1 where id = p_id;
$$;

-- ---------- Скачивания и избранное ----------
create table if not exists public.downloads (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  item_id    uuid references public.items(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.favorites (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  item_id    uuid not null references public.items(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- ---------- Подарочные коды ----------
create table if not exists public.gift_codes (
  code      text primary key,
  credits   int not null default 0,
  uses_left int not null default 1,
  active    boolean not null default true
);

-- ---------- Выданные лицензии ----------
create table if not exists public.licenses_issued (
  id          bigint generated always as identity primary key,
  license_no  text not null unique,
  user_id     uuid not null references public.profiles(id) on delete cascade,
  track       text not null,
  created_at  timestamptz not null default now()
);

-- ---------- Реферальные события ----------
create table if not exists public.referral_events (
  id          bigint generated always as identity primary key,
  referrer_id uuid not null references public.profiles(id) on delete cascade,
  referred_id uuid references public.profiles(id) on delete set null,
  amount      numeric(12,2) not null default 0,
  created_at  timestamptz not null default now()
);

-- ---------- Тикеты поддержки ----------
create table if not exists public.tickets (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  subject    text not null,
  body       text not null,
  status     text not null default 'open' check (status in ('open','escalated','closed')),
  created_at timestamptz not null default now()
);

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.profiles         enable row level security;
alter table public.items            enable row level security;
alter table public.downloads        enable row level security;
alter table public.favorites        enable row level security;
alter table public.licenses_issued  enable row level security;
alter table public.tickets          enable row level security;
alter table public.gift_codes       enable row level security;
alter table public.referral_events  enable row level security;

-- Профиль: вижу и обновляю только себя
drop policy if exists profiles_self on public.profiles;
create policy profiles_self on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);

-- Каталог: читают все (даже гости), изменяют только сервисный ключ
drop policy if exists items_read on public.items;
create policy items_read on public.items for select using (true);

-- Свои скачивания/избранное/лицензии/тикеты/рефералы
drop policy if exists downloads_self on public.downloads;
create policy downloads_self on public.downloads for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists favorites_self on public.favorites;
create policy favorites_self on public.favorites for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists licenses_self on public.licenses_issued;
create policy licenses_self on public.licenses_issued for select using (auth.uid() = user_id);
drop policy if exists tickets_self on public.tickets;
create policy tickets_self on public.tickets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists referrals_self on public.referral_events;
create policy referrals_self on public.referral_events for select using (auth.uid() = referrer_id);
-- gift_codes напрямую не читаются — активация только через service_role
