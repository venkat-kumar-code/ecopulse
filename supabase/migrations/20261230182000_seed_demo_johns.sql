-- Demo seed: 4 showcase members (John 1..4) across different countries, communities, avatars, and usage histories.
-- Safe to re-run (idempotent via fixed UUIDs + ON CONFLICT DO NOTHING / DO UPDATE).

do $$
declare
  u1 uuid := '11111111-1111-4111-8111-111111111101';
  u2 uuid := '11111111-1111-4111-8111-111111111102';
  u3 uuid := '11111111-1111-4111-8111-111111111103';
  u4 uuid := '11111111-1111-4111-8111-111111111104';

  c1 uuid := '22222222-2222-4222-8222-222222222201';
  c2 uuid := '22222222-2222-4222-8222-222222222202';
  c3 uuid := '22222222-2222-4222-8222-222222222203';
  c4 uuid := '22222222-2222-4222-8222-222222222204';
begin
  -- 1. Create auth.users entries so profiles FK is satisfied
  insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
  values
    (u1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'john1@demo.ecopulse.local', '$2a$10$demohashplaceholderdemohashplaceholderdemohashplac', now() - interval '7 days', '{"provider":"email","providers":["email"]}', '{"name":"John 1"}', now() - interval '7 days', now()),
    (u2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'john2@demo.ecopulse.local', '$2a$10$demohashplaceholderdemohashplaceholderdemohashplac', now() - interval '60 days', '{"provider":"email","providers":["email"]}', '{"name":"John 2"}', now() - interval '60 days', now()),
    (u3, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'john3@demo.ecopulse.local', '$2a$10$demohashplaceholderdemohashplaceholderdemohashplac', now() - interval '21 days', '{"provider":"email","providers":["email"]}', '{"name":"John 3"}', now() - interval '21 days', now()),
    (u4, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'john4@demo.ecopulse.local', '$2a$10$demohashplaceholderdemohashplaceholderdemohashplac', now() - interval '14 days', '{"provider":"email","providers":["email"]}', '{"name":"John 4"}', now() - interval '14 days', now())
  on conflict (id) do nothing;

  -- 2. Upsert profiles with different countries, coordinates, avatars & EcoPoints
  insert into public.profiles (id, email, name, username, country, region, city, latitude, longitude, location_updated_at, avatar_url, eco_points, onboarding_done)
  values
    (u1, 'john1@demo.ecopulse.local', 'John 1', 'john1_demo', 'United States', 'Texas', 'Austin', 30.2672, -97.7431, now(), 'element:water', 180, true),
    (u2, 'john2@demo.ecopulse.local', 'John 2', 'john2_demo', 'Netherlands', 'North Holland', 'Amsterdam', 52.3676, 4.9041, now(), 'element:fire', 640, true),
    (u3, 'john3@demo.ecopulse.local', 'John 3', 'john3_demo', 'Japan', 'Tokyo', 'Tokyo', 35.6762, 139.6503, now(), 'element:air', 370, true),
    (u4, 'john4@demo.ecopulse.local', 'John 4', 'john4_demo', 'Brazil', 'São Paulo', 'São Paulo', -23.5505, -46.6333, now(), 'element:earth', 265, true)
  on conflict (id) do update set
    name = excluded.name,
    country = excluded.country,
    region = excluded.region,
    city = excluded.city,
    latitude = excluded.latitude,
    longitude = excluded.longitude,
    location_updated_at = excluded.location_updated_at,
    avatar_url = excluded.avatar_url,
    eco_points = excluded.eco_points,
    onboarding_done = true;

  -- 3. Create 4 distinct public communities around the world
  insert into public.communities (id, name, slug, description, country, region, city, latitude, longitude, is_public, creator_id)
  values
    (c1, 'Austin Green Riders', 'austin-green-riders-demo', 'Demo commuters choosing bikes, walking, and transit around Austin.', 'United States', 'Texas', 'Austin', 30.2672, -97.7431, true, u1),
    (c2, 'Amsterdam Circular Hub', 'amsterdam-circular-hub-demo', 'Demo zero-waste households sharing repair skills and circular habits.', 'Netherlands', 'North Holland', 'Amsterdam', 52.3676, 4.9041, true, u2),
    (c3, 'Tokyo Zero-Waste Circle', 'tokyo-zero-waste-circle-demo', 'Demo community reducing single-use plastic and conserving home energy.', 'Japan', 'Tokyo', 'Tokyo', 35.6762, 139.6503, true, u3),
    (c4, 'São Paulo Urban Canopy', 'sao-paulo-urban-canopy-demo', 'Demo urban growers restoring shade trees and conserving rainwater.', 'Brazil', 'São Paulo', 'São Paulo', -23.5505, -46.6333, true, u4)
  on conflict (id) do update set
    latitude = excluded.latitude,
    longitude = excluded.longitude,
    city = excluded.city,
    country = excluded.country;

  -- 4. Link each demo member as owner/admin of their community
  insert into public.community_memberships (community_id, user_id, role)
  values
    (c1, u1, 'admin'),
    (c2, u2, 'admin'),
    (c3, u3, 'admin'),
    (c4, u4, 'admin')
  on conflict (community_id, user_id) do nothing;

  -- 5. Seed streak records
  insert into public.streak_records (user_id, current_streak, longest_streak, growth_stage, status, last_completed_at, updated_at)
  values
    (u1, 5, 5, 5, 'active', now() - interval '6 hours', now()),
    (u2, 19, 24, 7, 'active', now() - interval '3 hours', now()),
    (u3, 10, 12, 6, 'active', now() - interval '8 hours', now()),
    (u4, 7, 9, 7, 'active', now() - interval '12 hours', now())
  on conflict (user_id) do update set
    current_streak = excluded.current_streak,
    longest_streak = excluded.longest_streak,
    growth_stage = excluded.growth_stage,
    status = excluded.status,
    last_completed_at = excluded.last_completed_at;

  -- 6. Replace previous demo activities so re-running never duplicates
  delete from public.activities where user_id in (u1, u2, u3, u4);

  -- John 1 (1 week usage: 5 actions)
  insert into public.activities (user_id, category, title, quantity, unit, co2e_kg_estimate, water_litres_saved, waste_kg_avoided, eco_points, sdg_numbers, is_public, performed_at)
  values
    (u1, 'transport', 'Cycled to work', 8, 'km', 1.44, 0, 0, 40, array[11,13], true, now() - interval '1 day'),
    (u1, 'waste', 'Used reusable water bottle', 3, 'items', 0.24, 9, 0.09, 25, array[12], true, now() - interval '2 days'),
    (u1, 'food', 'Chose plant-based lunch', 1, 'meals', 2.5, 450, 0, 35, array[2,13], true, now() - interval '3 days'),
    (u1, 'water', 'Shorter 5-min shower', 1, 'times', 0.35, 45, 0, 30, array[6], true, now() - interval '5 days'),
    (u1, 'transport', 'Took city bus instead of car', 12, 'km', 1.9, 0, 0, 50, array[11,13], true, now() - interval '6 days');

  -- John 2 (2 months usage: 14 actions across 60 days)
  insert into public.activities (user_id, category, title, quantity, unit, co2e_kg_estimate, water_litres_saved, waste_kg_avoided, eco_points, sdg_numbers, is_public, performed_at)
  values
    (u2, 'transport', 'Biked along canal route', 14, 'km', 2.52, 0, 0, 55, array[11,13], true, now() - interval '1 day'),
    (u2, 'waste', 'Composted kitchen scraps', 3, 'kg', 1.8, 0, 3.0, 45, array[12,13], true, now() - interval '3 days'),
    (u2, 'energy', 'Switched off standby appliances', 6, 'hours', 1.2, 0, 0, 35, array[7,13], true, now() - interval '5 days'),
    (u2, 'food', 'Cooked local vegetarian dinner', 2, 'meals', 5.0, 900, 0, 50, array[2,12,13], true, now() - interval '9 days'),
    (u2, 'waste', 'Repaired jacket instead of buying new', 1, 'items', 6.5, 1200, 0.8, 70, array[12], true, now() - interval '14 days'),
    (u2, 'transport', 'Commuted by electric train', 30, 'km', 4.8, 0, 0, 55, array[11,13], true, now() - interval '18 days'),
    (u2, 'water', 'Fixed dripping bathroom faucet', 1, 'times', 0.8, 320, 0, 50, array[6], true, now() - interval '23 days'),
    (u2, 'energy', 'Air-dried laundry outdoors', 2, 'loads', 2.6, 0, 0, 40, array[7,13], true, now() - interval '28 days'),
    (u2, 'waste', 'Zero-waste grocery run', 4, 'items', 0.6, 12, 0.35, 35, array[12], true, now() - interval '34 days'),
    (u2, 'transport', 'Cycled to weekend market', 10, 'km', 1.8, 0, 0, 40, array[11,13], true, now() - interval '40 days'),
    (u2, 'food', 'Meatless Monday meal prep', 3, 'meals', 7.5, 1350, 0, 55, array[2,13], true, now() - interval '45 days'),
    (u2, 'nature', 'Volunteered at neighborhood garden', 1, 'times', 2.2, 80, 0, 45, array[15], true, now() - interval '50 days'),
    (u2, 'energy', 'Lowered thermostat by 2°C', 10, 'hours', 2.1, 0, 0, 35, array[7,13], true, now() - interval '55 days'),
    (u2, 'transport', 'Replaced short car trip with walk', 5, 'km', 0.9, 0, 0, 30, array[11,13], true, now() - interval '59 days');

  -- John 3 (3 weeks usage: 9 actions)
  insert into public.activities (user_id, category, title, quantity, unit, co2e_kg_estimate, water_litres_saved, waste_kg_avoided, eco_points, sdg_numbers, is_public, performed_at)
  values
    (u3, 'transport', 'Took metro instead of taxi', 15, 'km', 2.4, 0, 0, 45, array[11,13], true, now() - interval '1 day'),
    (u3, 'waste', 'Separated plastics & cans cleanly', 5, 'items', 0.75, 15, 0.4, 30, array[12], true, now() - interval '2 days'),
    (u3, 'energy', 'Unplugged chargers overnight', 8, 'hours', 0.9, 0, 0, 25, array[7,13], true, now() - interval '4 days'),
    (u3, 'food', 'Zero-food-waste bento lunch', 2, 'meals', 3.4, 300, 0.5, 45, array[2,12], true, now() - interval '6 days'),
    (u3, 'water', 'Collected rinse water for plants', 12, 'litres', 0.2, 12, 0, 30, array[6], true, now() - interval '9 days'),
    (u3, 'transport', 'Walked to train station', 4, 'km', 0.72, 0, 0, 30, array[11,13], true, now() - interval '12 days'),
    (u3, 'waste', 'Carried cloth tote bags', 3, 'items', 0.45, 6, 0.2, 35, array[12], true, now() - interval '15 days'),
    (u3, 'energy', 'Used LED desk lamp all week', 10, 'hours', 1.5, 0, 0, 60, array[7,13], true, now() - interval '18 days'),
    (u3, 'nature', 'Picked up litter at local park', 1, 'times', 1.1, 0, 1.4, 70, array[15], true, now() - interval '20 days');

  -- John 4 (2 weeks usage: 7 actions)
  insert into public.activities (user_id, category, title, quantity, unit, co2e_kg_estimate, water_litres_saved, waste_kg_avoided, eco_points, sdg_numbers, is_public, performed_at)
  values
    (u4, 'nature', 'Watered community street trees', 1, 'times', 1.5, 40, 0, 40, array[15], true, now() - interval '1 day'),
    (u4, 'water', 'Harvested rainwater for garden', 40, 'litres', 0.4, 40, 0, 40, array[6], true, now() - interval '3 days'),
    (u4, 'transport', 'Carpooled with coworkers', 18, 'km', 2.9, 0, 0, 45, array[11,13], true, now() - interval '5 days'),
    (u4, 'waste', 'Composted fruit peels', 2, 'kg', 1.2, 0, 2.0, 35, array[12], true, now() - interval '7 days'),
    (u4, 'food', 'Bought produce at farmers market', 2, 'meals', 3.1, 200, 0.3, 35, array[2,12], true, now() - interval '9 days'),
    (u4, 'nature', 'Planted native sapling', 1, 'trees', 4.5, 0, 0, 45, array[13,15], true, now() - interval '11 days'),
    (u4, 'transport', 'Walked for neighborhood errands', 3, 'km', 0.54, 0, 0, 25, array[11,13], true, now() - interval '13 days');
end $$;
