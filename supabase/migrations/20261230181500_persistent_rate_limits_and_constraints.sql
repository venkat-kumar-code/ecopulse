-- Critical production hardening:
-- 1. Persistent DB-backed rate limiting for Gemini free-tier protection across Edge Function isolates
-- 2. Data integrity CHECK constraints to prevent bad/abusive rows

create table if not exists public.ai_rate_limits (
  caller_key text primary key,
  window_start timestamptz not null default now(),
  minute_count integer not null default 0,
  day_key date not null default current_date,
  day_count integer not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.ai_rate_limits enable row level security;
-- No public policies: only service-role / SECURITY DEFINER RPC can read/write.

create or replace function public.check_ai_rate_limit(
  p_caller_key text,
  p_per_minute integer default 4,
  p_per_day integer default 25
)
returns table (
  allowed boolean,
  reason text,
  retry_after integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_today date := current_date;
  v_rec public.ai_rate_limits%rowtype;
  v_retry integer;
begin
  -- Upsert initial row atomically
  insert into public.ai_rate_limits (caller_key, window_start, minute_count, day_key, day_count, updated_at)
  values (p_caller_key, v_now, 0, v_today, 0, v_now)
  on conflict (caller_key) do nothing;

  select * into v_rec
  from public.ai_rate_limits
  where caller_key = p_caller_key
  for update;

  if v_now - v_rec.window_start >= interval '60 seconds' then
    v_rec.window_start := v_now;
    v_rec.minute_count := 0;
  end if;

  if v_rec.day_key <> v_today then
    v_rec.day_key := v_today;
    v_rec.day_count := 0;
  end if;

  if v_rec.minute_count >= p_per_minute then
    v_retry := greatest(1, ceil(extract(epoch from ((v_rec.window_start + interval '60 seconds') - v_now)))::integer);
    update public.ai_rate_limits
    set window_start = v_rec.window_start,
        minute_count = v_rec.minute_count,
        day_key = v_rec.day_key,
        day_count = v_rec.day_count,
        updated_at = v_now
    where caller_key = p_caller_key;
    return query select false, format('Please wait %ss before sending another AI request (limit: %s/min).', v_retry, p_per_minute), v_retry;
    return;
  end if;

  if v_rec.day_count >= p_per_day then
    return query select false, format('Daily AI limit reached (%s/day). Try again tomorrow or use Quick Manual Log.', p_per_day), 3600;
    return;
  end if;

  update public.ai_rate_limits
  set window_start = v_rec.window_start,
      minute_count = v_rec.minute_count + 1,
      day_key = v_rec.day_key,
      day_count = v_rec.day_count + 1,
      updated_at = v_now
  where caller_key = p_caller_key;

  return query select true, ''::text, 0;
end;
$$;

revoke all on function public.check_ai_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.check_ai_rate_limit(text, integer, integer) to service_role;

-- 2. Integrity CHECK constraints (NOT VALID avoids failing on any historical row, enforces all new inserts/updates)
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'activities_eco_points_range') then
    alter table public.activities
      add constraint activities_eco_points_range check (eco_points >= 0 and eco_points <= 200) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'activities_quantity_range') then
    alter table public.activities
      add constraint activities_quantity_range check (quantity > 0 and quantity <= 100000) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'communities_lat_lng_range') then
    alter table public.communities
      add constraint communities_lat_lng_range check (
        (latitude is null or (latitude >= -90 and latitude <= 90)) and
        (longitude is null or (longitude >= -180 and longitude <= 180))
      ) not valid;
  end if;
  if not exists (select 1 from pg_constraint where conname = 'profiles_lat_lng_range') then
    alter table public.profiles
      add constraint profiles_lat_lng_range check (
        (latitude is null or (latitude >= -90 and latitude <= 90)) and
        (longitude is null or (longitude >= -180 and longitude <= 180))
      ) not valid;
  end if;
end $$;
