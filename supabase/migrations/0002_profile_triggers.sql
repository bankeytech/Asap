-- ============================================================================
-- Migration 0002: Helper Functions & Security Triggers
-- ============================================================================
-- What this migration does:
--   1. Adds SECURITY DEFINER helper functions (is_admin, current_user_role)
--      so Row Level Security policies can check roles without infinite recursion.
--   2. Automatically creates a row in public.profiles whenever a new user signs
--      up in auth.users, ALWAYS setting role = 'student' (ignoring any role
--      value a client might try to pass in user metadata).
--   3. Blocks users from changing their own role on public.profiles, and blocks
--      non-admins from changing drivers.status on public.drivers.
-- ============================================================================

-- Helper: returns true if the currently authenticated user is an admin.
-- SECURITY DEFINER lets this query public.profiles safely inside RLS policies.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- Helper: returns the current user's role safely for RLS WITH CHECK expressions.
create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role
  from public.profiles
  where id = auth.uid();
$$;

-- Helper: returns the current driver's status safely for RLS WITH CHECK expressions.
create or replace function public.current_driver_status()
returns public.driver_status
language sql
stable
security definer
set search_path = public
as $$
  select status
  from public.drivers
  where profile_id = auth.uid();
$$;

-- Trigger function: create a student profile automatically on every new signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, role, student_id)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''), ''),
    new.phone,
    'student',
    nullif(trim(new.raw_user_meta_data ->> 'student_id'), '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Trigger function: users can NEVER change their own role.
-- Admins may change *other* users' roles; SQL Editor / service_role (auth.uid() IS NULL)
-- is allowed so you can bootstrap the initial admin account.
create or replace function public.prevent_role_self_escalation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.role is distinct from old.role then
    if auth.uid() is not null and (not public.is_admin() or auth.uid() = old.id) then
      raise exception 'You are not allowed to change your own role.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_prevent_role_self_escalation on public.profiles;
create trigger trg_prevent_role_self_escalation
  before update on public.profiles
  for each row
  execute function public.prevent_role_self_escalation();

-- Trigger function: only admins (or service_role/SQL Editor) can set or change drivers.status.
create or replace function public.protect_driver_status()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null and not public.is_admin() then
      new.status := 'pending';
      new.is_online := false;
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    if auth.uid() is not null and not public.is_admin() then
      raise exception 'Only admins can change driver status.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_protect_driver_status on public.drivers;
create trigger trg_protect_driver_status
  before insert or update on public.drivers
  for each row
  execute function public.protect_driver_status();
