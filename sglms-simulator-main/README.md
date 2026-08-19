# Smart Tower Monitoring Simulator

FastAPI plus APScheduler simulator for the iHub Hackathon 2026 Smart Tower Monitoring and Infrastructure Intelligence project.

The simulator writes live fake telemetry into the locked Supabase schema from the project spec:

- `sites`
- `site_status`
- `power_readings`
- `fuel_readings`
- `environmental_readings`
- `security_events`
- `alerts`
- `sla_records`

It also includes a small Streamlit operator console for demoing outages, intrusion events, high-temperature events, fuel theft anomalies, refueling, and live NOC-style monitoring.

## Local Setup

```bash
pip install -r requirements.txt
cp .env.example .env
```

Fill in:

```bash
SUPABASE_URL=...
SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
```

Run `supabase/schema.sql` in the Supabase SQL editor, then seed sites:

```bash
python seed.py
```

Start the simulator API:

```bash
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

Start the dashboard:

```bash
streamlit run app.py --server.port 8501
```

Open `http://localhost:8501`.

## Railway

Deploy the API service with:

```bash
uvicorn main:app --host 0.0.0.0 --port $PORT
```

Required variables:

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SIMULATION_INTERVAL=15`

Deploy the dashboard as a separate Railway/Streamlit service with:

```bash
streamlit run app.py --server.port $PORT --server.address 0.0.0.0
```

Dashboard variables:

- `API_URL=https://your-api-service.railway.app`
- `DASHBOARD_REFRESH_SECONDS=15`

## API

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/status` | Simulator state, sites, latest readings |
| `GET` | `/logs?limit=50` | Recent simulator events |
| `GET` | `/health` | Supabase read/write diagnostics |
| `POST` | `/seed` | Insert the default Zambia tower sites |
| `POST` | `/refresh` | Reload sites from Supabase |
| `POST` | `/outage/{site_id}` | Force generator power |
| `POST` | `/intrusion/{site_id}` | Trigger intrusion/security event |
| `POST` | `/high-temp/{site_id}` | Trigger environmental anomaly |
| `POST` | `/fuel-theft/{site_id}` | Trigger abnormal diesel drop |
| `POST` | `/refuel/{site_id}` | Refill diesel tank on next tick |
| `POST` | `/reset/{site_id}` | Clear one scenario |
| `POST` | `/reset-all` | Clear all scenarios |

## Demo Notes

Use the dashboard controls during the pitch to force a generator outage, fuel theft anomaly, or intrusion. The next simulator tick writes the corresponding readings and alerts into Supabase for the reporting dashboard to consume.
