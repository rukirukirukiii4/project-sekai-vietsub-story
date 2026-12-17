-- =====================================================
-- SEKAI STORY - FULL SUPABASE SCHEMA
-- Chạy file này trong Supabase SQL Editor để dựng lại toàn bộ DB
-- =====================================================

-- 1. BẢNG PROFILES (User, Role & Hồ sơ cá nhân)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  avatar_url text,
  role text not null default 'guest' check (role in ('admin', 'guest')),
  cover_char_id text default 'miku',
  bio text default '',
  title_badge text default '',
  favorite_unit text default '',
  oshi_char_id text default '',
  game_id text default '',
  created_at timestamptz default now() not null
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Trigger bảo vệ: Chặn user tự sửa cột role thành admin
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and current_user not in ('postgres', 'service_role') then
    raise exception 'Không có quyền tự thay đổi role!';
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_role_trigger on public.profiles;
create trigger protect_profile_role_trigger
  before update on public.profiles
  for each row execute procedure public.protect_profile_role();

-- Trigger tự động tạo profile khi user đăng nhập lần đầu
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, email, display_name, avatar_url, role)
  values (
    new.id,
    new.email,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      new.raw_user_meta_data ->> 'display_name',
      split_part(coalesce(new.email, ''), '@', 1)
    ),
    coalesce(
      new.raw_user_meta_data ->> 'avatar_url',
      new.raw_user_meta_data ->> 'picture',
      ''
    ),
    'guest'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 2. BẢNG READING_PROGRESS (Tiến độ đọc & thời lượng xem theo User & Story)
create table if not exists public.reading_progress (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users(id) on delete cascade not null,
  event_id text not null,
  ep_index integer not null,
  watched_seconds double precision not null default 0,
  resume_seconds double precision not null default 0,
  duration_seconds double precision not null default 0,
  completed boolean not null default false,
  watched_at timestamptz default now() not null,
  updated_at timestamptz default now() not null,
  unique (user_id, event_id, ep_index)
);

alter table public.reading_progress enable row level security;

drop policy if exists "Users can view own progress" on public.reading_progress;
create policy "Users can view own progress"
  on public.reading_progress for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own progress" on public.reading_progress;
create policy "Users can insert own progress"
  on public.reading_progress for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own progress" on public.reading_progress;
create policy "Users can update own progress"
  on public.reading_progress for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own progress" on public.reading_progress;
create policy "Users can delete own progress"
  on public.reading_progress for delete
  using (auth.uid() = user_id);

-- 3. BẢNG EVENTS (Chapters, Cards & Credits dùng JSONB)
create table if not exists public.events (
  id text primary key,
  number text default '',
  title text not null,
  jp_title text default '',
  unit text not null,
  type text default 'event',
  key_story boolean default false,
  date text default '',
  banner text default '',
  bg_image text default '',
  logo text default '',
  bgm text default '',
  bgm_title text default '',
  credits jsonb not null default '{}'::jsonb,
  summary text default '',
  chapters jsonb not null default '[]'::jsonb,
  cards jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz default now() not null
);

alter table public.events enable row level security;
grant select on public.events to anon, authenticated;

drop policy if exists "Public read events" on public.events;
create policy "Public read events"
  on public.events for select to anon, authenticated
  using (true);

drop policy if exists "Admin write events" on public.events;
create policy "Admin write events"
  on public.events for all
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

-- 4. BẢNG CHARACTERS (26 nhân vật, Profile dùng JSONB)
create table if not exists public.characters (
  id text primary key,
  name text not null,
  jp_name text default '',
  en_name text default '',
  unit text not null,
  color text default '#00ccbb',
  avatar text default '',
  portrait text default '',
  voice_url text default '',
  profile jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0
);

alter table public.characters enable row level security;
grant select on public.characters to anon, authenticated;

drop policy if exists "Public read characters" on public.characters;
create policy "Public read characters"
  on public.characters for select to anon, authenticated
  using (true);

drop policy if exists "Admin write characters" on public.characters;
create policy "Admin write characters"
  on public.characters for all
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

-- 5. BẢNG SIDE_STORIES (Tách riêng từng thẻ, nối với characters)
create table if not exists public.side_stories (
  id text primary key,
  character_id text references public.characters(id) on delete cascade not null,
  title text not null,
  rarity text not null default '4',
  icon text default '',
  part1_url text default '',
  part2_url text default '',
  sort_order integer not null default 0,
  created_at timestamptz default now() not null
);

alter table public.side_stories enable row level security;
grant select on public.side_stories to anon, authenticated;

drop policy if exists "Public read side_stories" on public.side_stories;
create policy "Public read side_stories"
  on public.side_stories for select to anon, authenticated
  using (true);

drop policy if exists "Admin write side_stories" on public.side_stories;
create policy "Admin write side_stories"
  on public.side_stories for all
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'))
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'admin'));

-- 6. BẢNG NOTIFICATIONS (Thông báo Realtime) + RPC BROADCAST
create table if not exists public.notifications (
  id bigint generated always as identity primary key,
  user_id uuid references public.profiles(id) on delete cascade not null,
  actor_id uuid references public.profiles(id) on delete cascade,
  type text not null default 'new_story',
  title text not null,
  message text default '',
  link text default '',
  is_read boolean default false not null,
  created_at timestamptz default now() not null
);

alter table public.notifications enable row level security;

drop policy if exists "Users view own notifications" on public.notifications;
create policy "Users view own notifications"
  on public.notifications for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users update own notifications" on public.notifications;
create policy "Users update own notifications"
  on public.notifications for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users delete own notifications" on public.notifications;
create policy "Users delete own notifications"
  on public.notifications for delete to authenticated
  using (auth.uid() = user_id);

create or replace function public.broadcast_story_notification(
  p_type text,
  p_title text,
  p_message text,
  p_link text default '/'
)
returns integer
language plpgsql
security definer set search_path = ''
as $$
declare
  inserted_count integer;
begin
  if not exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  ) then
    raise exception 'Chỉ Admin mới có quyền gửi thông báo!';
  end if;

  insert into public.notifications (user_id, actor_id, type, title, message, link)
  select
    p.id,
    null,
    coalesce(nullif(trim(p_type), ''), 'new_story'),
    p_title,
    p_message,
    coalesce(nullif(trim(p_link), ''), '/')
  from public.profiles p;

  get diagnostics inserted_count = row_count;
  return inserted_count;
end;
$$;

grant execute on function public.broadcast_story_notification(text, text, text, text) to authenticated;

do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null;
end $$;

-- Quyền gọi Supabase Data API
grant select, update on public.profiles to authenticated;

grant select, insert, update, delete on public.reading_progress to authenticated;
grant usage, select on sequence public.reading_progress_id_seq to authenticated;

grant select on public.events to anon, authenticated;
grant insert, update, delete on public.events to authenticated;

grant select on public.characters to anon, authenticated;
grant insert, update, delete on public.characters to authenticated;

grant select on public.side_stories to anon, authenticated;
grant insert, update, delete on public.side_stories to authenticated;

grant select, update, delete on public.notifications to authenticated;