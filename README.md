# CampusRide FUTA

A lightweight, mobile-first Progressive Web App (PWA) for on-demand rides inside the Federal University of Technology, Akure (FUTA), Nigeria. Built for low-end Android devices and weak campus networks using predefined campus landmarks (no maps/GPS), system fonts, and a minimal JS bundle.

## Stack

- **Frontend:** Vite + React + TypeScript
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`), system fonts
- **Icons & Motion:** `lucide-react`, `framer-motion` (`LazyMotion` + `domAnimation`)
- **Routing:** React Router (`react-router-dom`)
- **PWA:** `vite-plugin-pwa` (installable manifest + offline app-shell service worker)
- **Backend:** Supabase (Postgres, RLS, Phone OTP Auth)

## Project Structure

```text
public/                       Placeholder PWA icons (192x192, 512x512, apple-touch-icon)
supabase/
  migrations/
    0001_create_enums_and_tables.sql
    0002_profile_triggers.sql
    0003_rls_policies.sql
  seed.sql                    15 FUTA landmarks + 105 distinct-pair fares (600/600)
src/
  lib/                        supabase.ts, types.ts, authService.ts (swappable auth layer)
  hooks/                      useAuth.tsx
  components/                 ProtectedRoute.tsx, RoleShell.tsx, PageTransition.tsx
  pages/                      AuthPage.tsx, StudentHome.tsx, DriverHome.tsx, AdminHome.tsx
```

---

## Setup Steps

### 1. Install dependencies

```bash
npm install
```

### 2. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a new project.
2. Once provisioned, open **Project Settings -> API** and note your:
   - **Project URL** (`VITE_SUPABASE_URL`)
   - **anon / public key** (`VITE_SUPABASE_ANON_KEY`)

### 3. Enable Phone Auth with Test Phone Numbers (no SMS provider needed)

1. In the Supabase Dashboard, go to **Authentication -> Providers -> Phone**.
2. Toggle **Enable Phone provider** ON.
3. Scroll to **Test Phone Numbers and OTPs** and add development test accounts in `phone=otp` format (one per line), for example:
   ```text
   +2348000000001=123456
   +2348000000002=123456
   +2348000000003=123456
   ```
4. Click **Save**. You do **not** need to configure Twilio or any paid SMS provider for local development.

### 4. Run SQL migrations

Run the migration files **in order** using either the Supabase Dashboard or the Supabase CLI.

**Option A — Supabase Dashboard (easiest):**
1. Open **SQL Editor** in your Supabase Dashboard.
2. Copy, paste, and **Run** each file in order:
   1. `supabase/migrations/0001_create_enums_and_tables.sql`
   2. `supabase/migrations/0002_profile_triggers.sql`
   3. `supabase/migrations/0003_rls_policies.sql`

**Option B — Supabase CLI:**
```bash
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

### 5. Run the seed script

1. Open **SQL Editor** in your Supabase Dashboard.
2. Copy, paste, and **Run** `supabase/seed.sql`.
3. Verify the seeded rows:
   - `select count(*) from public.landmarks;` -> `15`
   - `select count(*) from public.fares;` -> `105`

### 6. Set environment variables

Copy `.env.example` to `.env` and fill in your Supabase credentials:

```bash
cp .env.example .env
```

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

### 7. Run the dev server

```bash
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

---

## Promoting Test Accounts to Driver or Admin

Every new signup is automatically assigned `role = 'student'` by the `on_auth_user_created` database trigger, and users can never change their own role through the app.

To test the `/driver` and `/admin` routes during development:

1. Sign up two test numbers (e.g., `+2348000000002` and `+2348000000003`) via the **Sign Up** tab in the app.
2. In the Supabase **SQL Editor**, promote them directly:
   ```sql
   update public.profiles set role = 'driver' where phone = '+2348000000002';
   update public.profiles set role = 'admin'  where phone = '+2348000000003';
   ```
3. Sign back in with each phone number — you will be redirected automatically to `/student`, `/driver`, or `/admin`.

## Production Build & PWA Preview

```bash
npm run build
npm run preview
```
