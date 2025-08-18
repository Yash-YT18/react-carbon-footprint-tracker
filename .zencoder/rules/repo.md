# Carbon Footprint Tracker — Repo Overview

## Tech Stack
- Frontend: HTML, CSS, JavaScript (no bundler)
- Charts/Export (via CDN):
  - Chart.js
  - jsPDF + autotable
  - SheetJS (xlsx)
- Auth/DB: Supabase (JS v2 from CDN)

## Key Files
- index.html — landing page, feature overview
- calculate.html — calculator with results, AI tips, habit coach
- profile.html — user dashboard, history table and trend chart
- reports.html — report-related UI (uses shared exporters)
- leaderboards.html — global leaderboard demo
- account.html — login/signup/account management

- style.css — UI theme and layout (light theme site-wide)
- script.js — main logic: auth, calculator, charts, reports, habits, certificate, and shared utilities

## Supabase
- Config: defined in `script.js` via `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
- Expected tables (minimum):
  - carbon_data(user_id, travel_co2, electricity_co2, food_co2, total_co2, created_at)
  - user_settings(user_id, threshold_limit)
  - challenges(id, creator_id, name, description, target, start_date, end_date, created_at)

- Triggers (recommended):
  - apply_challenge_savings AFTER INSERT on carbon_data — credits savings to joined, active challenges.
- RLS: enabled with policies to allow selecting public data, and insert/update/delete scoped to the current user.

## New: Community Challenges
- File: `challenges.html` (dark-scope styling)
- Features:
  - Create/Join/Leave/Edit/Delete (owner-only)
  - My Challenges / All Challenges / Leaderboard tabs
  - Progress bars, participants, end date badges
  - Discussion/comments under each challenge
  - Top-3 badges in leaderboard (Gold/Silver/Bronze)
  - Notifications for challenges ending soon
- Frontend fallback: calculator updates challenge savings via `updateChallengesWithActivity(totalCO2)` after saving `carbon_data`.
- Best practice: use DB trigger `apply_challenge_savings` to avoid missed updates.

## Navigation
- All primary pages include nav with links to Home, Calculate, Challenges, Dashboard, Reports, Leaderboards, Account.

## Accessibility/UX
- Uses focus-visible, skip link, responsive layout, reduced motion support.
- Progress bars and tables are accessible and responsive.

## How to Run
- Serve statically (any simple HTTP server), or open HTML files directly for local testing.
- Ensure internet access for CDN libraries and Supabase.

## Notes
- Keep Supabase anon key secure for public client usage only. Use RLS policies to protect data.
- For production, consider environment-specific Supabase projects and keys.