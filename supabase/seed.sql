-- ============================================================================
-- Seed Data: FUTA Landmarks & Placeholder Fares
-- ============================================================================
-- Safe to run more than once (uses ON CONFLICT DO NOTHING).
--
-- Inserts:
--   - 15 predefined FUTA landmarks across campus, gate, academic, and hostel
--     categories. Hostel Alpha..Echo are placeholders ready to rename later.
--   - 105 fare rows (one per distinct unordered pair of the 15 landmarks) with
--     placeholder min_fare = 600 and max_fare = 600 (in NGN) for admins to tune.
-- ============================================================================

insert into public.landmarks (name, category, is_active, sort_order)
values
  -- Campus
  ('Obanla', 'campus', true, 10),
  ('Obakekere', 'campus', true, 20),

  -- Gates
  ('North Gate', 'gate', true, 30),
  ('South Gate', 'gate', true, 40),
  ('West Gate', 'gate', true, 50),

  -- Academic
  ('ETF', 'academic', true, 60),
  ('SEET', 'academic', true, 70),
  ('School of Sciences (SOS)', 'academic', true, 80),
  ('Old Computer Center', 'academic', true, 90),
  ('Central Library', 'academic', true, 100),

  -- Hostels (placeholder names — easy to rename via UPDATE later)
  ('Hostel Alpha', 'hostel', true, 110),
  ('Hostel Bravo', 'hostel', true, 120),
  ('Hostel Charlie', 'hostel', true, 130),
  ('Hostel Delta', 'hostel', true, 140),
  ('Hostel Echo', 'hostel', true, 150)
on conflict (name) do nothing;

-- Generate one fare row per distinct unordered landmark pair (a.id < b.id)
insert into public.fares (from_landmark_id, to_landmark_id, min_fare, max_fare)
select
  a.id as from_landmark_id,
  b.id as to_landmark_id,
  600 as min_fare,
  600 as max_fare
from public.landmarks a
join public.landmarks b
  on a.id < b.id
on conflict do nothing;
