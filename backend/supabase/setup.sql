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

-- ===== SEED =====

-- BeatVault — демо-данные каталога (выполнить ПОСЛЕ schema.sql)
insert into public.items (section, title, tags, size, hot) values
-- Плагины
('plugins','Saturator X','{trap,warm,vocal}','84 MB',true),
('plugins','Tape Warmth','{warm,lofi}','62 MB',true),
('plugins','Glue Comp','{drums,loud}','47 MB',false),
('plugins','Air EQ','{vocal,synth}','38 MB',false),
('plugins','Vocal Rider','{vocal,pop}','29 MB',false),
('plugins','Limiter Pro','{loud,master}','55 MB',true),
-- Драм-киты
('kits','Trap Essentials','{trap,808,drums}','142 MB',true),
('kits','Boom Bap Kit','{boom bap,drums}','120 MB',false),
('kits','Drill Pack','{drill,808}','96 MB',true),
('kits','LoFi Drums','{lofi,warm}','88 MB',false),
('kits','Hardwave Kit','{hard,bass}','110 MB',false),
-- Сэмплы
('samples','Dark Piano Loops','{dark,piano}','210 MB',true),
('samples','Vocal Chops','{vocal,trap}','340 MB',true),
('samples','808 One-Shots','{808,bass}','76 MB',false),
('samples','Guitar Plucks','{guitar,dark}','150 MB',false),
('samples','Vinyl Crackle','{lofi,warm}','18 MB',false),
-- MIDI
('midi','Piano Chords','{piano,dark}','2 MB',true),
('midi','Trap Melodies','{trap,melody}','3 MB',false),
('midi','Drill Basses','{drill,bass}','1 MB',false),
('midi','Chord Progressions','{piano,progressions}','2 MB',false),
-- Пресеты
('presets','Vocal Trap','{vocal,trap}','1 MB',true),
('presets','Master Loud','{loud,master}','1 MB',false),
('presets','Master Warm','{warm,master}','1 MB',false),
('presets','Bass Growl','{bass,synth}','1 MB',false),
-- Проекты
('projects','Beat Template','{trap,template}','24 MB',false),
('projects','Mix Template','{master,template}','31 MB',false),
('projects','Vocal Chain Project','{vocal,preset}','18 MB',false),
-- Темы / Банки / Коннекты
('themes','Neon Studio','{ui,theme}','4 MB',false),
('banks','Sound Bank Vol.1','{bank,samples}','1.2 GB',false),
('connects','Artist Connect','{connect,collab}','—',false),
('connects','Producer Connect','{connect,collab}','—',false)
ON CONFLICT DO NOTHING;

-- Подарочный код: +50 AI-кредитов, 100 активаций
insert into public.gift_codes (code, credits, uses_left, active) values ('VAULT2026', 50, 100, true)
on conflict (code) do nothing;
