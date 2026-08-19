create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  home_city text default 'Lusaka',
  created_at timestamptz default now()
);

create table if not exists public.cities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country text not null default 'Zambia',
  latitude numeric(9,6),
  longitude numeric(9,6)
);

create table if not exists public.routes (
  id text primary key,
  city_id uuid references public.cities(id),
  name text not null,
  short_name text not null,
  origin text not null,
  destination text not null,
  transport_type text not null check (transport_type in ('intercity','city_bus','minibus','taxi')),
  fare_note text,
  active boolean default true
);

create table if not exists public.stops (
  id text primary key,
  city_id uuid references public.cities(id),
  name text not null,
  latitude numeric(9,6) not null,
  longitude numeric(9,6) not null,
  zone text
);

create table if not exists public.route_stops (
  route_id text references public.routes(id) on delete cascade,
  stop_id text references public.stops(id) on delete cascade,
  stop_order integer not null,
  primary key (route_id, stop_id)
);

create table if not exists public.operators (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_phone text,
  verified boolean default false
);

create table if not exists public.vehicles (
  id text primary key,
  operator_id uuid references public.operators(id),
  route_id text references public.routes(id),
  plate_number text,
  capacity integer,
  active boolean default true
);

create table if not exists public.tracking_updates (
  id uuid primary key default gen_random_uuid(),
  route_id text references public.routes(id),
  vehicle_id text references public.vehicles(id),
  latitude numeric(9,6) not null,
  longitude numeric(9,6) not null,
  speed numeric(5,2),
  eta_minutes integer,
  delay_minutes integer default 0,
  status text not null check (status in ('on_time','delayed','offline','scheduled_only')),
  last_updated timestamptz not null default now()
);

create table if not exists public.trips (
  id text primary key,
  operator_id uuid references public.operators(id),
  origin text not null,
  destination text not null,
  departure_time timestamptz not null,
  arrival_time timestamptz not null,
  duration_minutes integer not null,
  fare numeric(10,2) not null,
  currency text default 'ZMW',
  amenities text[] default '{}',
  seats_available integer not null,
  seat_class text not null check (seat_class in ('standard','executive')),
  active boolean default true
);

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  trip_id text references public.trips(id),
  booking_reference text unique not null,
  passenger_name text not null,
  seat_numbers text[] not null default '{}',
  status text not null check (status in ('reserved','paid','cancelled','used')) default 'reserved',
  valid_from timestamptz,
  cancellation_rules text,
  created_at timestamptz default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid references public.tickets(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null default auth.uid(),
  amount numeric(10,2) not null,
  currency text default 'ZMW',
  provider text,
  status text not null check (status in ('pending','confirmed','failed','refunded')),
  created_at timestamptz default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  body text not null,
  category text not null check (category in ('trip','delay','arrival','booking','payment')),
  read boolean default false,
  created_at timestamptz default now()
);

create table if not exists public.saved_routes (
  user_id uuid references auth.users(id) on delete cascade default auth.uid(),
  route_id text references public.routes(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (user_id, route_id)
);

create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  default_city text default 'Lusaka',
  delay_alerts boolean default true,
  arrival_alerts boolean default true,
  language text default 'en'
);

create index if not exists routes_search_idx on public.routes using gin (to_tsvector('english', name || ' ' || origin || ' ' || destination || ' ' || short_name));
create index if not exists stops_search_idx on public.stops using gin (to_tsvector('english', name || ' ' || coalesce(zone, '')));
create index if not exists tracking_route_updated_idx on public.tracking_updates(route_id, last_updated desc);
create index if not exists trips_search_idx on public.trips(origin, destination, departure_time);
create index if not exists tickets_user_idx on public.tickets(user_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.cities enable row level security;
alter table public.routes enable row level security;
alter table public.stops enable row level security;
alter table public.route_stops enable row level security;
alter table public.operators enable row level security;
alter table public.vehicles enable row level security;
alter table public.tracking_updates enable row level security;
alter table public.trips enable row level security;
alter table public.tickets enable row level security;
alter table public.payments enable row level security;
alter table public.notifications enable row level security;
alter table public.saved_routes enable row level security;
alter table public.user_preferences enable row level security;

create policy "public read cities" on public.cities for select using (true);
create policy "public read routes" on public.routes for select using (active = true);
create policy "public read stops" on public.stops for select using (true);
create policy "public read route stops" on public.route_stops for select using (true);
create policy "public read operators" on public.operators for select using (true);
create policy "public read vehicles" on public.vehicles for select using (active = true);
create policy "public read tracking" on public.tracking_updates for select using (true);
create policy "public read trips" on public.trips for select using (active = true);

create policy "own profile read" on public.profiles for select using (auth.uid() = id);
create policy "own profile write" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "own tickets" on public.tickets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own payments" on public.payments for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own notifications" on public.notifications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own saved routes" on public.saved_routes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own preferences" on public.user_preferences for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
