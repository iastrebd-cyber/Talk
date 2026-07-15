# Talk App Design Specification (MVP)

## Project Overview
Mobile app for a language school network in the USA.
- **Platform:** React Native (Expo) + TypeScript
- **Backend:** Supabase (Auth + Postgres + RLS + Storage) — no custom backend
- **Email:** Resend (custom SMTP for Supabase Auth)

## Architecture
- **Auth:** passwordless 6-digit email OTP (`signInWithOtp` → `verifyOtp`, `type: 'email'`).
  Magic links are deliberately not used: they need deep-link/PKCE handling and break in
  in-app email browsers.
- **Access control:** an admin creates an `invites` row for a student's email. A trigger on
  `auth.users` builds the profile from the invite on first sign-in; a trigger on `invites`
  back-fills profiles for students who signed in before being invited. A student with no
  linked group sees the "Pending access" screen.
- **Data Access:** RLS policies based on `user_id` and `role` (student/admin). Admin checks go
  through the `is_admin()` SECURITY DEFINER function to avoid policy recursion (42P17).
- **Attendance:** entered manually by an admin in the app (or via Supabase Studio).
  There is no geolocation check-in.

## Database Schema (Supabase)
- `groups`: (id, name, level) — continuous groups, no fixed start/end dates
- `profiles`: (id → auth.users, email, full_name, role, level, group_id)
- `invites`: (id, email, full_name, level, group_id, created_by, claimed_at, claimed_by)
- `attendance`: (id, student_id, class_date, status, marked_by, unique(student_id, class_date))
- `promos`: (id, title, description, discount_code, partner_name, active)

Migration: `supabase/migrations/0001_init.sql`.

## Features
- **Dashboard:** group/level card, real attendance rate, absences this month, recent classes.
- **Promo:** partner discounts read from `promos` (read-only; filled in via Supabase Studio).
- **Profile:** student details, full attendance history, sign out.
- **Year Calendar (2026–2027):** opened from the ☰ hamburger; 12 months with weekends and
  US federal holidays highlighted.
- **Admin (role=admin only):** student list, invite by email, mark attendance per group/date,
  per-student attendance summary. The admin role is assigned manually in Supabase Studio.

## Navigation
Bottom tabs (3): Dashboard · Promo · Profile. Admins get a 4th tab: Admin.
Hamburger ☰ (top-right of every tab) → Year Calendar (modal).

## UI
- Palette: Indigo `#4F46E5` (primary), Amber `#F59E0B` (accent), `#16A34A` / `#DC2626` for
  attendance states. Fonts: Inter (UI) + Poppins (headings) via `@expo-google-fonts`.
- Interface language: English only. All strings live in `src/constants/strings.ts` so i18n can
  be added later without touching screens.

## Infrastructure
- **Free Tier Strategy:** Supabase Free, GitHub Actions (ping for inactivity), Resend (free SMTP).
- **External Costs:** Apple Developer Program ($99/year), Google Play Developer Account ($25 one-time).
- Not in MVP: push notifications, promo CRUD in-app, multi-language UI.

## Roadmap
1. Expo Scaffold + Navigation ✅
2. Supabase Schema + Auth ✅ (migration written; apply + dashboard settings pending)
3. Screens ✅
4. Admin logic ✅
5. Store release: SDK upgrade, icon/splash, EAS Build, privacy policy, TestFlight → submit
