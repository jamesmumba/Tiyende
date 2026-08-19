# Tiyende

Tiyende is a Lusaka-first transit companion built with React Native, Expo, Supabase, and a FastAPI simulation service for live tracking before real GPS is available.

## What is included

- Expo + React Native + TypeScript mobile app
- Supabase Auth integration with email/password signup, login, reset, session persistence, and sign out
- Lusaka route search, saved routes, nearby stops, route detail, and simulated live tracking
- Intercity search, trip results, seat selection, passenger details, reservation summary, and ticket wallet with QR code
- Notifications inbox plus local notification permission setup
- Zustand state, React Query fetching, React Hook Form forms, React Navigation, and Expo-friendly maps
- Supabase schema, RLS policies, indexes, and seed data
- FastAPI simulator exposing REST and WebSocket tracking updates

## Setup

1. Install mobile dependencies:

```bash
npm install
```

2. Create `.env` from `.env.example`:

```bash
copy .env.example .env
```

Set:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://jtutrbppogkteyzskaot.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
EXPO_PUBLIC_SIMULATOR_URL=http://127.0.0.1:8000
```

Use your Supabase anon key in the Expo app. Do not put the service-role key in the app bundle.

3. Apply Supabase SQL:

Run [supabase/migrations/001_schema.sql](supabase/migrations/001_schema.sql), then [supabase/seed.sql](supabase/seed.sql) in the Supabase SQL editor or with the Supabase CLI.

4. Run the simulation service:

```bash
cd simulation-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Open the simulator dashboard at:

```text
http://127.0.0.1:8000/dashboard
```

5. Run the app:

```bash
npm start
```

On Windows, you can start both the simulator and Expo together:

```bash
npm run dev:windows
npm run check:stack
```

For a physical Android device, set `EXPO_PUBLIC_SIMULATOR_URL` to your computer LAN address, for example `http://192.168.1.25:8000`.

## Simulated vs real

Real now:

- Supabase Auth client integration
- RLS-ready schema for routes, tickets, saved routes, notifications, payments, and preferences
- Local persisted onboarding, recent searches, saved routes, selected seats, and reservation wallet
- FastAPI live-tracking contract with believable vehicle movement

Simulated or pilot-mode:

- Vehicle GPS comes from `simulation-service` instead of hardware
- Intercity payment is reservation-only; payments table is ready for mobile money provider callbacks
- Route data is Lusaka seed data and local sample fallback for offline development
- Notifications inbox uses sample data, while local notification permission is implemented

## Project structure

```text
src/
  components/       reusable UI and transit cards
  constants/        theme and Lusaka seed fallback data
  hooks/            auth and notification hooks
  navigation/       React Navigation stacks and tabs
  screens/          mobile app screens and flows
  services/         Supabase client and typed transit API
  store/            Zustand app state
  types/            domain model types
  utils/            format helpers
supabase/
  migrations/       schema, RLS, indexes
  seed.sql          Lusaka routes and sample intercity trips
simulation-service/
  app/main.py       FastAPI simulator
  config.yaml       speed, delay, and update interval tuning
  data/routes.json  simulator route geometry
```

## Notes for scaling

- Swap `getTracking` in [src/services/transitApi.ts](src/services/transitApi.ts) from simulator URL to a Supabase edge function or real GPS API without changing screen contracts.
- Add payment provider webhooks to write `payments` and update `tickets.status`.
- Move local fallback data into Supabase reads as the pilot data stabilizes.
- Add Expo push token registration to `user_preferences` or a dedicated `push_tokens` table before backend-triggered notifications.
