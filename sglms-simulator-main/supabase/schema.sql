-- Smart Tower Monitoring & Infrastructure Intelligence Platform
-- Supabase/Postgres full schema for simulator + dashboard.
-- Paste this whole file into the Supabase SQL editor and run it once.

create extension if not exists pgcrypto;

-- Core site registry.
create table if not exists sites (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  region text,
  district text,
  address text,
  lat double precision,
  lng double precision,
  tenancy_capacity int not null default 5 check (tenancy_capacity >= 0),
  tenancy_count int not null default 0 check (tenancy_count >= 0),
  site_type text not null default 'macro' check (site_type in ('macro', 'rooftop', 'small_cell', 'hub')),
  priority text not null default 'standard' check (priority in ('standard', 'high', 'critical')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (tenancy_count <= tenancy_capacity)
);

create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sector text,
  contact_email text,
  created_at timestamptz not null default now()
);

create table if not exists site_tenants (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  service_type text not null default 'mobile_network',
  monthly_revenue numeric(12,2) not null default 0,
  active boolean not null default true,
  started_at date not null default current_date,
  ended_at date,
  unique (site_id, client_id, service_type)
);

-- Simulator telemetry.
create table if not exists site_status (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites(id) on delete cascade,
  status text not null check (status in ('online', 'degraded', 'offline')),
  uptime_pct double precision not null check (uptime_pct between 0 and 100),
  last_seen timestamptz,
  recorded_at timestamptz not null default now()
);

create table if not exists power_readings (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites(id) on delete cascade,
  source text not null check (source in ('grid', 'solar', 'generator')),
  is_active boolean not null default false,
  voltage double precision not null default 0 check (voltage >= 0),
  recorded_at timestamptz not null default now()
);

create table if not exists power_source_events (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites(id) on delete cascade,
  from_source text check (from_source in ('grid', 'solar', 'generator')),
  to_source text not null check (to_source in ('grid', 'solar', 'generator')),
  reason text,
  recorded_at timestamptz not null default now()
);

create table if not exists fuel_readings (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites(id) on delete cascade,
  diesel_level_pct double precision not null check (diesel_level_pct between 0 and 100),
  liters_remaining double precision not null check (liters_remaining >= 0),
  consumption_rate double precision not null default 0 check (consumption_rate >= 0),
  recorded_at timestamptz not null default now()
);

create table if not exists environmental_readings (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites(id) on delete cascade,
  temperature double precision not null,
  smoke_detected boolean not null default false,
  door_open boolean not null default false,
  motion_detected boolean not null default false,
  recorded_at timestamptz not null default now()
);

create table if not exists security_events (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites(id) on delete cascade,
  event_type text not null check (event_type in ('intrusion', 'unauthorized_access', 'cctv_offline')),
  severity text not null check (severity in ('low', 'medium', 'high')),
  recorded_at timestamptz not null default now(),
  acknowledged boolean not null default false,
  resolved boolean not null default false,
  resolved_at timestamptz
);

create table if not exists alerts (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites(id) on delete cascade,
  category text not null check (category in ('power', 'fuel', 'security', 'environmental', 'sla', 'predictive', 'commercial')),
  message text not null,
  severity text not null check (severity in ('low', 'medium', 'high')),
  created_at timestamptz not null default now(),
  acknowledged boolean not null default false,
  acknowledged_at timestamptz,
  resolved boolean not null default false,
  resolved_at timestamptz
);

create table if not exists sla_records (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites(id) on delete cascade,
  period text not null check (period in ('daily', 'weekly', 'monthly', 'quarterly', 'yearly')),
  uptime_target double precision not null default 99.5 check (uptime_target between 0 and 100),
  uptime_actual double precision not null check (uptime_actual between 0 and 100),
  breached boolean not null,
  recorded_at timestamptz not null default now()
);

create table if not exists predictive_indicators (
  id uuid primary key default gen_random_uuid(),
  site_id uuid not null references sites(id) on delete cascade,
  indicator_type text not null check (indicator_type in ('repeated_uptime_dips', 'fuel_anomaly', 'thermal_risk', 'security_risk', 'equipment_health')),
  score double precision not null check (score between 0 and 100),
  message text not null,
  severity text not null check (severity in ('low', 'medium', 'high')),
  recorded_at timestamptz not null default now(),
  resolved boolean not null default false
);

create table if not exists generated_reports (
  id uuid primary key default gen_random_uuid(),
  report_type text not null check (report_type in ('sla', 'power_utilization', 'fuel', 'security', 'executive')),
  period text not null check (period in ('daily', 'weekly', 'monthly', 'quarterly', 'yearly')),
  title text not null,
  summary jsonb not null default '{}'::jsonb,
  generated_at timestamptz not null default now()
);

-- Timestamp helper.
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_sites_updated_at on sites;
create trigger trg_sites_updated_at
before update on sites
for each row execute function set_updated_at();

-- Acknowledge/resolve timestamp helper.
create or replace function set_resolution_timestamps()
returns trigger
language plpgsql
as $$
begin
  if tg_table_name = 'alerts' then
    if new.acknowledged = true and old.acknowledged = false then
      new.acknowledged_at = coalesce(new.acknowledged_at, now());
    end if;
  end if;

  if new.resolved = true and old.resolved = false then
    new.resolved_at = coalesce(new.resolved_at, now());
  end if;

  return new;
end;
$$;

drop trigger if exists trg_alert_resolution on alerts;
create trigger trg_alert_resolution
before update on alerts
for each row execute function set_resolution_timestamps();

drop trigger if exists trg_security_resolution on security_events;
create trigger trg_security_resolution
before update on security_events
for each row execute function set_resolution_timestamps();

-- Indexes for dashboard and reporting reads.
create index if not exists idx_sites_region on sites(region);
create index if not exists idx_site_tenants_site_active on site_tenants(site_id, active);
create index if not exists idx_site_status_site_recorded on site_status(site_id, recorded_at desc);
create index if not exists idx_site_status_recorded on site_status(recorded_at desc);
create index if not exists idx_power_readings_site_recorded on power_readings(site_id, recorded_at desc);
create index if not exists idx_power_readings_source_recorded on power_readings(source, recorded_at desc);
create index if not exists idx_power_source_events_site_recorded on power_source_events(site_id, recorded_at desc);
create index if not exists idx_fuel_readings_site_recorded on fuel_readings(site_id, recorded_at desc);
create index if not exists idx_environmental_site_recorded on environmental_readings(site_id, recorded_at desc);
create index if not exists idx_security_events_recorded on security_events(recorded_at desc);
create index if not exists idx_security_events_open on security_events(resolved, severity);
create index if not exists idx_alerts_created on alerts(created_at desc);
create index if not exists idx_alerts_open on alerts(resolved, acknowledged, severity);
create index if not exists idx_sla_records_site_period_recorded on sla_records(site_id, period, recorded_at desc);
create index if not exists idx_predictive_site_recorded on predictive_indicators(site_id, recorded_at desc);

-- Latest-reading views for the dashboard.
create or replace view latest_site_status as
select distinct on (ss.site_id)
  ss.*
from site_status ss
order by ss.site_id, ss.recorded_at desc;

create or replace view latest_active_power as
select distinct on (pr.site_id)
  pr.*
from power_readings pr
where pr.is_active = true
order by pr.site_id, pr.recorded_at desc;

create or replace view latest_fuel_readings as
select distinct on (fr.site_id)
  fr.*
from fuel_readings fr
order by fr.site_id, fr.recorded_at desc;

create or replace view latest_environmental_readings as
select distinct on (er.site_id)
  er.*
from environmental_readings er
order by er.site_id, er.recorded_at desc;

create or replace view site_live_overview as
select
  s.id,
  s.name,
  s.region,
  s.district,
  s.lat,
  s.lng,
  s.tenancy_capacity,
  s.tenancy_count,
  case
    when s.tenancy_capacity > 0 then round((s.tenancy_count::numeric / s.tenancy_capacity::numeric) * 100, 2)
    else 0
  end as tenancy_pct,
  coalesce(lss.status, 'offline') as status,
  coalesce(lss.uptime_pct, 0) as uptime_pct,
  lss.last_seen,
  coalesce(lap.source, 'grid') as active_power_source,
  coalesce(lap.voltage, 0) as voltage,
  coalesce(lfr.diesel_level_pct, 0) as diesel_level_pct,
  coalesce(lfr.liters_remaining, 0) as liters_remaining,
  coalesce(lfr.consumption_rate, 0) as consumption_rate,
  ler.temperature,
  coalesce(ler.smoke_detected, false) as smoke_detected,
  coalesce(ler.door_open, false) as door_open,
  coalesce(ler.motion_detected, false) as motion_detected,
  (
    select count(*)
    from alerts a
    where a.site_id = s.id and a.resolved = false
  ) as active_alert_count,
  (
    s.tenancy_capacity > 0
    and s.tenancy_count::numeric / s.tenancy_capacity::numeric < 0.65
    and coalesce(lss.uptime_pct, 0) >= 99.5
  ) as revenue_opportunity
from sites s
left join latest_site_status lss on lss.site_id = s.id
left join latest_active_power lap on lap.site_id = s.id
left join latest_fuel_readings lfr on lfr.site_id = s.id
left join latest_environmental_readings ler on ler.site_id = s.id;

create or replace view executive_summary as
select
  count(*)::int as total_sites,
  avg(uptime_pct) as average_uptime_pct,
  count(*) filter (where status = 'online')::int as online_sites,
  count(*) filter (where status = 'degraded')::int as degraded_sites,
  count(*) filter (where status = 'offline')::int as offline_sites,
  sum(active_alert_count)::int as active_alerts,
  count(*) filter (where active_power_source = 'generator')::int as generator_sites,
  count(*) filter (where diesel_level_pct < 30)::int as low_fuel_sites,
  count(*) filter (where revenue_opportunity)::int as revenue_opportunity_sites
from site_live_overview;

create or replace view daily_power_utilization as
select
  site_id,
  date_trunc('day', recorded_at)::date as day,
  source,
  count(*) filter (where is_active) as active_samples,
  count(*) as total_samples,
  round(
    (count(*) filter (where is_active))::numeric
    / nullif(sum(count(*) filter (where is_active)) over (partition by site_id, date_trunc('day', recorded_at)), 0)
    * 100,
    2
  ) as source_pct
from power_readings
group by site_id, date_trunc('day', recorded_at), source;

create or replace view fuel_consumption_daily as
select
  site_id,
  date_trunc('day', recorded_at)::date as day,
  max(liters_remaining) as max_liters,
  min(liters_remaining) as min_liters,
  greatest(max(liters_remaining) - min(liters_remaining), 0) as estimated_liters_used,
  avg(consumption_rate) as avg_consumption_rate
from fuel_readings
group by site_id, date_trunc('day', recorded_at);

create or replace view sla_compliance_summary as
select
  period,
  count(*) as records,
  avg(uptime_actual) as avg_uptime_actual,
  avg(uptime_target) as avg_uptime_target,
  count(*) filter (where breached) as breached_count,
  round((count(*) filter (where not breached))::numeric / nullif(count(*), 0) * 100, 2) as compliance_pct
from sla_records
group by period;

-- Dashboard helper RPCs.
create or replace function acknowledge_alert(alert_id uuid)
returns alerts
language plpgsql
security definer
set search_path = public
as $$
declare
  updated alerts;
begin
  update alerts
  set acknowledged = true
  where id = alert_id
  returning * into updated;

  return updated;
end;
$$;

create or replace function resolve_alert(alert_id uuid)
returns alerts
language plpgsql
security definer
set search_path = public
as $$
declare
  updated alerts;
begin
  update alerts
  set acknowledged = true,
      resolved = true
  where id = alert_id
  returning * into updated;

  return updated;
end;
$$;

-- Row level security.
alter table sites enable row level security;
alter table clients enable row level security;
alter table site_tenants enable row level security;
alter table site_status enable row level security;
alter table power_readings enable row level security;
alter table power_source_events enable row level security;
alter table fuel_readings enable row level security;
alter table environmental_readings enable row level security;
alter table security_events enable row level security;
alter table alerts enable row level security;
alter table sla_records enable row level security;
alter table predictive_indicators enable row level security;
alter table generated_reports enable row level security;

-- Public/anon dashboard reads. Service-role writes bypass RLS.
drop policy if exists "dashboard read sites" on sites;
create policy "dashboard read sites" on sites for select to anon, authenticated using (true);

drop policy if exists "dashboard read clients" on clients;
create policy "dashboard read clients" on clients for select to anon, authenticated using (true);

drop policy if exists "dashboard read site tenants" on site_tenants;
create policy "dashboard read site tenants" on site_tenants for select to anon, authenticated using (true);

drop policy if exists "dashboard read site status" on site_status;
create policy "dashboard read site status" on site_status for select to anon, authenticated using (true);

drop policy if exists "dashboard read power readings" on power_readings;
create policy "dashboard read power readings" on power_readings for select to anon, authenticated using (true);

drop policy if exists "dashboard read power source events" on power_source_events;
create policy "dashboard read power source events" on power_source_events for select to anon, authenticated using (true);

drop policy if exists "dashboard read fuel readings" on fuel_readings;
create policy "dashboard read fuel readings" on fuel_readings for select to anon, authenticated using (true);

drop policy if exists "dashboard read environmental readings" on environmental_readings;
create policy "dashboard read environmental readings" on environmental_readings for select to anon, authenticated using (true);

drop policy if exists "dashboard read security events" on security_events;
create policy "dashboard read security events" on security_events for select to anon, authenticated using (true);

drop policy if exists "dashboard update security events" on security_events;
create policy "dashboard update security events" on security_events
for update to anon, authenticated
using (true)
with check (true);

drop policy if exists "dashboard read alerts" on alerts;
create policy "dashboard read alerts" on alerts for select to anon, authenticated using (true);

drop policy if exists "dashboard update alerts" on alerts;
create policy "dashboard update alerts" on alerts
for update to anon, authenticated
using (true)
with check (true);

drop policy if exists "dashboard read sla records" on sla_records;
create policy "dashboard read sla records" on sla_records for select to anon, authenticated using (true);

drop policy if exists "dashboard read predictive indicators" on predictive_indicators;
create policy "dashboard read predictive indicators" on predictive_indicators for select to anon, authenticated using (true);

drop policy if exists "dashboard read generated reports" on generated_reports;
create policy "dashboard read generated reports" on generated_reports for select to anon, authenticated using (true);

grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant update (acknowledged, acknowledged_at, resolved, resolved_at) on alerts to anon, authenticated;
grant update (acknowledged, resolved, resolved_at) on security_events to anon, authenticated;
grant execute on function acknowledge_alert(uuid) to anon, authenticated;
grant execute on function resolve_alert(uuid) to anon, authenticated;

-- Seed clients.
insert into clients (name, sector, contact_email) values
  ('MTN Zambia', 'Mobile Network Operator', 'noc@mtn.zm'),
  ('Airtel Zambia', 'Mobile Network Operator', 'noc@airtel.co.zm'),
  ('Zamtel', 'Mobile Network Operator', 'noc@zamtel.zm'),
  ('Liquid Intelligent Technologies', 'Fiber/Enterprise', 'ops@liquid.tech'),
  ('iConnect Zambia', 'ISP', 'ops@iconnect.zm'),
  ('Paratus Zambia', 'ISP', 'ops@paratus.africa'),
  ('Banking DR Link', 'Enterprise', 'infra@example.com')
on conflict (name) do update set
  sector = excluded.sector,
  contact_email = excluded.contact_email;

-- Seed tower sites.
insert into sites (name, region, district, address, lat, lng, tenancy_capacity, tenancy_count, site_type, priority) values
  ('Kabulonga Tower A', 'Lusaka', 'Lusaka', 'Kabulonga residential zone', -15.4208, 28.3350, 6, 5, 'macro', 'high'),
  ('Chelston Site 3', 'Lusaka', 'Lusaka', 'Chelston east service corridor', -15.3776, 28.3974, 5, 3, 'macro', 'standard'),
  ('Matero Site 1', 'Lusaka', 'Lusaka', 'Matero north coverage site', -15.3526, 28.2755, 5, 4, 'macro', 'high'),
  ('Woodlands Tower B', 'Lusaka', 'Lusaka', 'Woodlands commercial cluster', -15.4435, 28.3235, 7, 6, 'macro', 'critical'),
  ('Roma Macro Site', 'Lusaka', 'Lusaka', 'Roma business district', -15.3653, 28.3117, 6, 2, 'macro', 'standard'),
  ('Chalala Rooftop Site', 'Lusaka', 'Lusaka', 'Chalala mixed-use rooftop', -15.4667, 28.3434, 4, 2, 'rooftop', 'standard'),
  ('Kafue Road Tower', 'Lusaka South', 'Lusaka', 'Kafue Road industrial belt', -15.5050, 28.2750, 5, 4, 'macro', 'high'),
  ('Manda Hill Tower', 'Lusaka', 'Lusaka', 'Manda Hill retail area', -15.3978, 28.3071, 8, 7, 'macro', 'critical'),
  ('Levy Junction Site', 'Lusaka CBD', 'Lusaka', 'Levy Junction CBD node', -15.4143, 28.2866, 6, 5, 'rooftop', 'critical'),
  ('Ibex Hill Tower C', 'Lusaka', 'Lusaka', 'Ibex Hill east coverage site', -15.3972, 28.3794, 5, 3, 'macro', 'standard')
on conflict (name) do update set
  region = excluded.region,
  district = excluded.district,
  address = excluded.address,
  lat = excluded.lat,
  lng = excluded.lng,
  tenancy_capacity = excluded.tenancy_capacity,
  tenancy_count = excluded.tenancy_count,
  site_type = excluded.site_type,
  priority = excluded.priority;

-- Seed tenancy links. This is optional demo data for commercial intelligence.
insert into site_tenants (site_id, client_id, service_type, monthly_revenue)
select s.id, c.id, 'mobile_network', v.monthly_revenue
from (values
  ('Kabulonga Tower A', 'MTN Zambia', 12000.00),
  ('Kabulonga Tower A', 'Airtel Zambia', 11800.00),
  ('Kabulonga Tower A', 'Zamtel', 9000.00),
  ('Kabulonga Tower A', 'Liquid Intelligent Technologies', 6500.00),
  ('Kabulonga Tower A', 'Paratus Zambia', 5200.00),
  ('Chelston Site 3', 'MTN Zambia', 9800.00),
  ('Chelston Site 3', 'Airtel Zambia', 9500.00),
  ('Chelston Site 3', 'Zamtel', 7600.00),
  ('Matero Site 1', 'MTN Zambia', 10200.00),
  ('Matero Site 1', 'Airtel Zambia', 9900.00),
  ('Matero Site 1', 'Zamtel', 8200.00),
  ('Matero Site 1', 'iConnect Zambia', 4500.00),
  ('Woodlands Tower B', 'MTN Zambia', 13500.00),
  ('Woodlands Tower B', 'Airtel Zambia', 13200.00),
  ('Woodlands Tower B', 'Zamtel', 9800.00),
  ('Woodlands Tower B', 'Liquid Intelligent Technologies', 7000.00),
  ('Woodlands Tower B', 'Paratus Zambia', 6200.00),
  ('Woodlands Tower B', 'Banking DR Link', 8800.00),
  ('Roma Macro Site', 'MTN Zambia', 10400.00),
  ('Roma Macro Site', 'Airtel Zambia', 10100.00),
  ('Chalala Rooftop Site', 'MTN Zambia', 8200.00),
  ('Chalala Rooftop Site', 'Airtel Zambia', 8000.00),
  ('Kafue Road Tower', 'MTN Zambia', 11200.00),
  ('Kafue Road Tower', 'Airtel Zambia', 10800.00),
  ('Kafue Road Tower', 'Zamtel', 8600.00),
  ('Kafue Road Tower', 'Liquid Intelligent Technologies', 6100.00),
  ('Manda Hill Tower', 'MTN Zambia', 15000.00),
  ('Manda Hill Tower', 'Airtel Zambia', 14800.00),
  ('Manda Hill Tower', 'Zamtel', 10500.00),
  ('Manda Hill Tower', 'Liquid Intelligent Technologies', 7600.00),
  ('Manda Hill Tower', 'iConnect Zambia', 5600.00),
  ('Manda Hill Tower', 'Paratus Zambia', 6500.00),
  ('Manda Hill Tower', 'Banking DR Link', 9200.00),
  ('Levy Junction Site', 'MTN Zambia', 14200.00),
  ('Levy Junction Site', 'Airtel Zambia', 13900.00),
  ('Levy Junction Site', 'Zamtel', 9900.00),
  ('Levy Junction Site', 'Liquid Intelligent Technologies', 7200.00),
  ('Levy Junction Site', 'Banking DR Link', 8900.00),
  ('Ibex Hill Tower C', 'MTN Zambia', 9600.00),
  ('Ibex Hill Tower C', 'Airtel Zambia', 9400.00),
  ('Ibex Hill Tower C', 'Paratus Zambia', 5200.00)
) as v(site_name, client_name, monthly_revenue)
join sites s on s.name = v.site_name
join clients c on c.name = v.client_name
on conflict (site_id, client_id, service_type) do update set
  monthly_revenue = excluded.monthly_revenue,
  active = true;
