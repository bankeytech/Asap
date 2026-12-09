-- ============================================================================
-- Migration 0001: Create Enums and Core Tables
-- ============================================================================
-- What this migration does:
--   1. Defines PostgreSQL enum types for user roles, landmark categories,
--      driver vehicle types, driver approval statuses, and access pass types.
--   2. Creates the five core CampusRide FUTA tables:
--        - profiles: one row per authenticated user, linked to auth.users.
--        - landmarks: predefined FUTA pickup/dropoff points (no GPS/maps).
--        - fares: fixed min/max fare range for each distinct pair of landmarks.
--        - drivers: extra vehicle & availability details for driver profiles.
--        - driver_passes: daily or weekly flat-fee access passes for drivers.
--   3. Enforces pair uniqueness on fares so A <-> B has at most one fare row.
-- ============================================================================

-- Enum types
create type public.user_role as enum ('student', 'driver', 'admin');
create type public.landmark_category as enum ('campus', 'gate', 'academic', 'hostel');
create type public.vehicle_type as enum ('keke', 'shuttle', 'bike', 'taxi');
create type public.driver_status as enum ('pending', 'approved', 'suspended');
create type public.pass_type as enum ('daily', 'weekly');

-- 1. Profiles (1-to-1 with auth.users)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text unique,
  role public.user_role not null default 'student',
  student_id text,
  created_at timestamptz not null default now()
);

-- 2. Landmarks (predefined campus locations)
create table public.landmarks (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  category public.landmark_category not null,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

create index idx_landmarks_category_sort
  on public.landmarks (category, sort_order);

-- 3. Fares (min/max fare per distinct landmark pair)
create table public.fares (
  id uuid primary key default gen_random_uuid(),
  from_landmark_id uuid not null references public.landmarks(id) on delete cascade,
  to_landmark_id uuid not null references public.landmarks(id) on delete cascade,
  min_fare integer not null check (min_fare >= 0),
  max_fare integer not null check (max_fare >= min_fare),
  constraint fares_distinct_landmarks check (from_landmark_id <> to_landmark_id),
  constraint fares_unique_pair unique (from_landmark_id, to_landmark_id)
);

-- Prevents duplicate reverse pairs (e.g., both A -> B and B -> A)
create unique index idx_fares_unordered_pair
  on public.fares (
    least(from_landmark_id, to_landmark_id),
    greatest(from_landmark_id, to_landmark_id)
  );

-- 4. Drivers (extension table for users who drive on campus)
create table public.drivers (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  vehicle_type public.vehicle_type not null,
  plate_number text not null unique,
  photo_url text,
  status public.driver_status not null default 'pending',
  is_online boolean not null default false
);

-- 5. Driver Passes (flat daily/weekly access passes activated by admins)
create table public.driver_passes (
  id uuid primary key default gen_random_uuid(),
  driver_id uuid not null references public.drivers(profile_id) on delete cascade,
  pass_type public.pass_type not null,
  starts_at timestamptz not null default now(),
  expires_at timestamptz not null,
  activated_by uuid not null references public.profiles(id),
  constraint driver_passes_valid_window check (expires_at > starts_at)
);

create index idx_driver_passes_driver_expires
  on public.driver_passes (driver_id, expires_at desc);
