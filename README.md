# StudentHub

A recreation of the StudentSphere PoC (originally built on Base44) as a plain Vite + React + Tailwind app, with a data layer that swaps between mock data and self-hosted Supabase.

## What's here

- `src/pages/` — the six screens: My Journey, Feed, Friends, Profile, Projects, Discover
- `src/components/` — Sidebar, Layout, PostCard, JourneyRoad (the winding-road visualization), StepDialog, Avatar, Button
- `src/api/` — thin data-access modules. Each function checks `useSupabase` and either queries Supabase or returns mock data.
- `src/lib/supabase.js` — Supabase client (disabled until `VITE_USE_SUPABASE=true`)
- `src/lib/mockData.js` — seed data that mirrors the SQL schema
- `supabase/schema.sql` — tables, RLS policies, triggers, and the `toggle_like` RPC

## Run it

```bash
npm install
npm run dev
```

Opens at http://localhost:5173. By default it runs against mock data — no Supabase needed.

## Wire up Supabase

1. Run `supabase/schema.sql` in your self-hosted Supabase SQL editor.
2. Copy `.env.example` to `.env` and fill in:
   ```
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_ANON_KEY=...
   VITE_USE_SUPABASE=true
   ```
3. Restart `npm run dev`. The api modules switch from mock to real queries automatically.

You'll likely want to add a real auth flow (currently the app uses a hard-coded `currentUser` from `mockData.js`); Supabase auth slot-fits where `currentUser` is read.

## Notes on the recreation

Four screens were inspected directly against the original (Journey, Feed, Friends, Profile). Projects and Discover were not directly observed because the browser inspection session ended; they're built as reasonable defaults (card grid + search-by-tag) and should be easy to adjust once you compare side-by-side.
