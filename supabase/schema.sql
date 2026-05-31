-- StudentHub schema for self-hosted Supabase.
-- Run this in the SQL editor of your Supabase instance.
-- All tables enable RLS; policies are minimal starter rules — tighten as needed.

-- ---------- profiles ----------
create table if not exists public.profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  full_name     text not null,
  initials      text,
  avatar_color  text default 'bg-slate-200 text-slate-700',
  headline      text,
  bio           text,
  tags          text[] default '{}',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- ---------- journeys ----------
create table if not exists public.journeys (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(id) on delete cascade,
  title       text not null,
  published   boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists public.journey_steps (
  id          uuid primary key default gen_random_uuid(),
  journey_id  uuid not null references public.journeys(id) on delete cascade,
  year        int not null,
  title       text not null,
  description text,
  emoji       text default '🏆',
  color       text default 'bg-violet-500',
  created_at  timestamptz not null default now()
);

create index if not exists journey_steps_journey_idx
  on public.journey_steps(journey_id, year);

-- ---------- posts ----------
create table if not exists public.posts (
  id              uuid primary key default gen_random_uuid(),
  author_id       uuid not null references public.profiles(id) on delete cascade,
  content         text not null,
  likes_count     int  not null default 0,
  comments_count  int  not null default 0,
  created_at      timestamptz not null default now()
);

create index if not exists posts_created_idx on public.posts(created_at desc);

create table if not exists public.post_likes (
  post_id  uuid not null references public.posts(id) on delete cascade,
  user_id  uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.post_comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts(id) on delete cascade,
  author_id  uuid not null references public.profiles(id) on delete cascade,
  content    text not null,
  created_at timestamptz not null default now()
);

-- Trigger: keep likes_count and comments_count in sync
create or replace function public.bump_post_counter()
returns trigger language plpgsql as $$
begin
  if (tg_op = 'INSERT' and tg_table_name = 'post_likes') then
    update public.posts set likes_count = likes_count + 1 where id = new.post_id;
  elsif (tg_op = 'DELETE' and tg_table_name = 'post_likes') then
    update public.posts set likes_count = greatest(likes_count - 1, 0) where id = old.post_id;
  elsif (tg_op = 'INSERT' and tg_table_name = 'post_comments') then
    update public.posts set comments_count = comments_count + 1 where id = new.post_id;
  elsif (tg_op = 'DELETE' and tg_table_name = 'post_comments') then
    update public.posts set comments_count = greatest(comments_count - 1, 0) where id = old.post_id;
  end if;
  return null;
end $$;

drop trigger if exists trg_post_likes_count on public.post_likes;
create trigger trg_post_likes_count
after insert or delete on public.post_likes
for each row execute function public.bump_post_counter();

drop trigger if exists trg_post_comments_count on public.post_comments;
create trigger trg_post_comments_count
after insert or delete on public.post_comments
for each row execute function public.bump_post_counter();

-- Convenience: toggle_like RPC used by src/api/posts.js
create or replace function public.toggle_like(p_post_id uuid)
returns void language plpgsql security definer as $$
declare
  uid uuid := auth.uid();
begin
  if exists (select 1 from public.post_likes where post_id = p_post_id and user_id = uid) then
    delete from public.post_likes where post_id = p_post_id and user_id = uid;
  else
    insert into public.post_likes(post_id, user_id) values (p_post_id, uid);
  end if;
end $$;

-- ---------- friendships ----------
create table if not exists public.friendships (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles(id) on delete cascade,
  friend_id  uuid not null references public.profiles(id) on delete cascade,
  status     text not null default 'pending' check (status in ('pending','accepted','blocked')),
  created_at timestamptz not null default now(),
  unique (user_id, friend_id)
);

-- ---------- projects ----------
create table if not exists public.projects (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles(id) on delete cascade,
  title        text not null,
  description  text,
  tags         text[] default '{}',
  cover_emoji  text default '📦',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- ---------- RLS ----------
alter table public.profiles       enable row level security;
alter table public.journeys       enable row level security;
alter table public.journey_steps  enable row level security;
alter table public.posts          enable row level security;
alter table public.post_likes     enable row level security;
alter table public.post_comments  enable row level security;
alter table public.friendships    enable row level security;
alter table public.projects       enable row level security;

-- profiles: anyone signed in can read; owner can write
create policy "profiles read"  on public.profiles for select using (true);
create policy "profiles write" on public.profiles for all   using (auth.uid() = id) with check (auth.uid() = id);

-- journeys: read your own + published ones; write your own
create policy "journeys read"   on public.journeys for select using (auth.uid() = user_id or published);
create policy "journeys write"  on public.journeys for all    using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- journey_steps: same scope as parent journey
create policy "steps read" on public.journey_steps for select using (
  exists(select 1 from public.journeys j where j.id = journey_id and (j.user_id = auth.uid() or j.published))
);
create policy "steps write" on public.journey_steps for all using (
  exists(select 1 from public.journeys j where j.id = journey_id and j.user_id = auth.uid())
) with check (
  exists(select 1 from public.journeys j where j.id = journey_id and j.user_id = auth.uid())
);

-- posts: anyone signed in can read; only author can mutate
create policy "posts read"  on public.posts for select using (true);
create policy "posts write" on public.posts for all   using (auth.uid() = author_id) with check (auth.uid() = author_id);

-- likes: read all, write your own
create policy "likes read"  on public.post_likes for select using (true);
create policy "likes write" on public.post_likes for all   using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- comments: read all, write your own
create policy "comments read"  on public.post_comments for select using (true);
create policy "comments write" on public.post_comments for all   using (auth.uid() = author_id) with check (auth.uid() = author_id);

-- friendships: read your edges; write your own
create policy "friendships read"  on public.friendships for select using (auth.uid() in (user_id, friend_id));
create policy "friendships write" on public.friendships for all   using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- projects: anyone signed in can read; owner writes
create policy "projects read"  on public.projects for select using (true);
create policy "projects write" on public.projects for all   using (auth.uid() = user_id) with check (auth.uid() = user_id);
