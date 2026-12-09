-- ============================================================================
-- Migration 0003: Row Level Security (RLS) Policies
-- ============================================================================
-- What this migration does:
--   Enables RLS on every table (which blocks all access by default) and adds
--   explicit least-privilege policies:
--     - profiles: users read/update only their own row (never changing role);
--       admins can read all profiles and update other users' profiles.
--     - landmarks & fares: any signed-in user can read; only admins can write.
--     - drivers: drivers can read and update their own record (except status,
--       which is locked to admins by policy + trigger); admins have full access.
--     - driver_passes: drivers can read their own passes; only admins can write.
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.landmarks enable row level security;
alter table public.fares enable row level security;
alter table public.drivers enable row level security;
alter table public.driver_passes enable row level security;

-- ----------------------------------------------------------------------------
-- PROFILES
-- ----------------------------------------------------------------------------
create policy "Users can read own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

create policy "Admins can read all profiles"
  on public.profiles
  for select
  to authenticated
  using (public.is_admin());

create policy "Users can update own profile without changing role"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = public.current_user_role()
  );

create policy "Admins can update other profiles"
  on public.profiles
  for update
  to authenticated
  using (public.is_admin() and auth.uid() <> id)
  with check (public.is_admin() and auth.uid() <> id);

-- ----------------------------------------------------------------------------
-- LANDMARKS
-- ----------------------------------------------------------------------------
create policy "Authenticated users can read landmarks"
  on public.landmarks
  for select
  to authenticated
  using (true);

create policy "Admins can insert landmarks"
  on public.landmarks
  for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update landmarks"
  on public.landmarks
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete landmarks"
  on public.landmarks
  for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- FARES
-- ----------------------------------------------------------------------------
create policy "Authenticated users can read fares"
  on public.fares
  for select
  to authenticated
  using (true);

create policy "Admins can insert fares"
  on public.fares
  for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update fares"
  on public.fares
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete fares"
  on public.fares
  for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- DRIVERS
-- ----------------------------------------------------------------------------
create policy "Drivers can read own record"
  on public.drivers
  for select
  to authenticated
  using (auth.uid() = profile_id);

create policy "Admins can read all drivers"
  on public.drivers
  for select
  to authenticated
  using (public.is_admin());

create policy "Drivers can update own non-status fields"
  on public.drivers
  for update
  to authenticated
  using (auth.uid() = profile_id)
  with check (
    auth.uid() = profile_id
    and status = public.current_driver_status()
  );

create policy "Admins can insert drivers"
  on public.drivers
  for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update any driver"
  on public.drivers
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete drivers"
  on public.drivers
  for delete
  to authenticated
  using (public.is_admin());

-- ----------------------------------------------------------------------------
-- DRIVER PASSES
-- ----------------------------------------------------------------------------
create policy "Drivers can read own passes"
  on public.driver_passes
  for select
  to authenticated
  using (auth.uid() = driver_id);

create policy "Admins can read all driver passes"
  on public.driver_passes
  for select
  to authenticated
  using (public.is_admin());

create policy "Admins can insert driver passes"
  on public.driver_passes
  for insert
  to authenticated
  with check (public.is_admin());

create policy "Admins can update driver passes"
  on public.driver_passes
  for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

create policy "Admins can delete driver passes"
  on public.driver_passes
  for delete
  to authenticated
  using (public.is_admin());
