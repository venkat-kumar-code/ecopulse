-- Production scaling indexes & server-side aggregation RPCs for 500-1,000+ users
-- Eliminates Supabase PostgREST's 1,000-row response truncation on Leaderboards & Communities.

create index if not exists idx_activities_performed_at
  on public.activities (performed_at desc);

create index if not exists idx_activities_user_performed_at
  on public.activities (user_id, performed_at desc);

create index if not exists idx_community_memberships_community
  on public.community_memberships (community_id);

create index if not exists idx_community_memberships_user
  on public.community_memberships (user_id);

create index if not exists idx_profiles_location
  on public.profiles (latitude, longitude)
  where latitude is not null and longitude is not null;

-- 1. Server-side aggregated user stats for a time window (days = 7 or 30)
create or replace function public.get_period_user_stats(p_days integer default 7)
returns table (
  user_id uuid,
  points bigint,
  actions bigint,
  co2e_kg double precision
)
language sql
stable
security definer
set search_path = public
as $$
  select
    a.user_id,
    coalesce(sum(a.eco_points), 0)::bigint as points,
    count(*)::bigint as actions,
    coalesce(sum(a.co2e_kg_estimate), 0)::double precision as co2e_kg
  from public.activities a
  where a.performed_at >= now() - make_interval(days => greatest(1, least(coalesce(p_days, 7), 365)))
  group by a.user_id
  order by points desc, co2e_kg desc
  limit 200;
$$;

-- 2. Server-side aggregated collective impact per public community
create or replace function public.get_community_impact_stats()
returns table (
  community_id uuid,
  action_count bigint,
  co2e_kg double precision,
  water_litres double precision,
  waste_kg double precision
)
language sql
stable
security definer
set search_path = public
as $$
  select
    cm.community_id,
    count(a.id)::bigint as action_count,
    coalesce(sum(a.co2e_kg_estimate), 0)::double precision as co2e_kg,
    coalesce(sum(a.water_litres_saved), 0)::double precision as water_litres,
    coalesce(sum(a.waste_kg_avoided), 0)::double precision as waste_kg
  from public.community_memberships cm
  join public.communities c on c.id = cm.community_id and c.is_public = true
  left join public.activities a on a.user_id = cm.user_id
  group by cm.community_id;
$$;

grant execute on function public.get_period_user_stats(integer) to authenticated, anon;
grant execute on function public.get_community_impact_stats() to authenticated, anon;
