-- Add elemental avatar and opt-in contributor map location columns to profiles
alter table public.profiles
  add column if not exists avatar_url text,
  add column if not exists latitude double precision,
  add column if not exists longitude double precision,
  add column if not exists location_updated_at timestamptz;
