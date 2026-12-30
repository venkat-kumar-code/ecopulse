-- EcoPulse Initial Supabase Schema with Row Level Security (RLS)
-- Run in Supabase SQL Editor or via: supabase db push

-- 1. User Profiles (linked to auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  phone text,
  name text not null default 'Eco Explorer',
  username text unique,
  country text,
  region text,
  city text,
  timezone text not null default 'UTC',
  interests text[] not null default '{}',
  eco_points integer not null default 0,
  public_profile boolean not null default true,
  public_activity boolean not null default true,
  notify_daily_action boolean not null default true,
  notify_weekly_report boolean not null default true,
  onboarding_done boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Automatically create profile on Supabase Auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 2. Sustainable Activities
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  category text not null,
  title text not null,
  description text not null default '',
  quantity numeric not null check (quantity > 0),
  unit text not null,
  co2e_kg_estimate numeric not null default 0,
  water_litres_saved numeric not null default 0,
  waste_kg_avoided numeric not null default 0,
  eco_points integer not null default 0,
  sdg_numbers integer[] not null default '{}',
  is_public boolean not null default true,
  performed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_activities_user_performed on public.activities(user_id, performed_at desc);

-- 3. Timestamp-based Streak Records
create table if not exists public.streak_records (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  growth_stage integer not null default 0 check (growth_stage between 0 and 7),
  status text not null default 'broken' check (status in ('active', 'grace_period', 'broken')),
  last_completed_at timestamptz,
  recovery_deadline_at timestamptz,
  updated_at timestamptz not null default now()
);

-- 4. Communities & Memberships
create table if not exists public.communities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  country text,
  region text,
  city text,
  latitude numeric,
  longitude numeric,
  is_public boolean not null default true,
  creator_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.community_memberships (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'member',
  joined_at timestamptz not null default now(),
  unique(community_id, user_id)
);

-- 5. Enable Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.activities enable row level security;
alter table public.streak_records enable row level security;
alter table public.communities enable row level security;
alter table public.community_memberships enable row level security;

-- Profiles policies
create policy "Users can view own profile" on public.profiles
  for select using (auth.uid() = id or public_profile = true);
create policy "Users can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Activities policies
create policy "Users can view own or public activities" on public.activities
  for select using (auth.uid() = user_id or is_public = true);
create policy "Users can insert own activities" on public.activities
  for insert with check (auth.uid() = user_id);
create policy "Users can update own activities" on public.activities
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can delete own activities" on public.activities
  for delete using (auth.uid() = user_id);

-- Streak records policies
create policy "Users can view own streak" on public.streak_records
  for select using (auth.uid() = user_id);
create policy "Users can upsert own streak" on public.streak_records
  for insert with check (auth.uid() = user_id);
create policy "Users can update own streak" on public.streak_records
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Communities policies
create policy "Public communities are viewable by everyone" on public.communities
  for select using (is_public = true or auth.uid() = creator_id);
create policy "Authenticated users can create communities" on public.communities
  for insert with check (auth.uid() = creator_id);

-- Memberships policies
create policy "Members can view memberships" on public.community_memberships
  for select using (true);
create policy "Users can join communities" on public.community_memberships
  for insert with check (auth.uid() = user_id);
create policy "Users can leave communities" on public.community_memberships
  for delete using (auth.uid() = user_id);
