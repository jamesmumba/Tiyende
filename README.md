# Tiyende

Tiyende is a Lusaka-first transit companion—an Expo + React Native mobile app with Supabase-backed auth and a FastAPI-based simulator for live tracking during development and pilot phases.

## Quick summary

- Mobile: Expo + React Native + TypeScript
- Backend: Supabase (Auth, Postgres) and seed data for routes/tickets
- Simulator: FastAPI service that emits REST and WebSocket vehicle tracking updates
- Purpose: enable development and pilot testing of route search, seat reservations, live tracking, and basic ticketing without production GPS or payment integrations

## Features

- Email/password authentication, session persistence, and password reset
- Route search, saved routes, nearby stops, route details, and simulated live tracking
- Intercity search and ticket reservation flow (seat selection, passenger details, ticket wallet with QR)
- Notifications inbox and local notification setup
- Local fallback data and Supabase-ready schema + RLS for pilot deployment

## Repository layout

Top-level folders you will use:

- `src/` — mobile app source (screens, navigation, services, components)
- `simulation-service/` — FastAPI-based simulator and dashboard
- `supabase/` — SQL migrations and seed data for Postgres
- `sglms-simulator-main/` — additional simulator scripts and tools

## Prerequisites

- Node.js (16+ recommended) and npm
- Python 3.9+ for the simulator
- Git (already initialized in this repo)
- (Optional) Supabase account to host Postgres and Auth

## Quickstart (local development)

1) Install the app dependencies

```bash
npm install
```

2) Configure environment variables

Copy `.env.example` to `.env` and set your Supabase values and simulator URL:

```bash
copy .env.example .env
# then edit .env to set:
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
EXPO_PUBLIC_SIMULATOR_URL=http://127.0.0.1:8000
```

Do not embed a Supabase service role key in the mobile app.

3) Run the simulator

```bash
cd simulation-service
python -m venv .venv
.venv\Scripts\activate      # Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Open the simulator dashboard at `http://127.0.0.1:8000/dashboard`.

4) Apply Supabase schema & seed (if using Supabase)

Run the SQL in `supabase/migrations/001_schema.sql` and `supabase/seed.sql` in your Supabase project (or use the Supabase CLI).

5) Run the mobile app

```bash
npm start
```

On Windows you may have convenience scripts; see `package.json` scripts like `dev:windows` or `check-stack`.

For a physical device, set `EXPO_PUBLIC_SIMULATOR_URL` to your computer's LAN IP (e.g. `http://192.168.1.25:8000`).

## Development notes

- The simulator powers `getTracking` during development; swapping that URL to a real tracking endpoint or Supabase edge function is intentionally straightforward (`src/services/transitApi.ts`).
- Payment flows are scaffolded around a `payments` table and can be connected to mobile-money webhooks.
- Local fallback data ensures usable behavior offline and during early testing.

## Contributing

1. Fork and branch from `main`.
2. Open a PR with a clear title and description.
3. Add tests or run the app locally to verify behavior.

## License

This repository currently has no license file. Add a `LICENSE` (MIT/Apache/Proprietary) to clarify reuse.

----

If you'd like, I can also:

- add badges (build / license),
- create a short Getting Started section per platform (Android/iOS), or
- add a `CONTRIBUTING.md` and `LICENSE` file.
