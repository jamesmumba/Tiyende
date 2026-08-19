# Tiyende Tracking Simulator

FastAPI service that simulates live Lusaka route vehicle positions before real GPS hardware is integrated.

## Run

```bash
cd simulation-service
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Endpoints:

- `GET /dashboard` browser dashboard
- `GET /health`
- `GET /routes`
- `GET /routes/{route_id}/tracking`
- `GET /snapshot`
- `WS /ws/routes/{route_id}/tracking`

The JSON response intentionally matches the mobile app tracking contract: route id, vehicle id, coordinates, speed, ETA, delay, status, and last updated timestamp.

Open `http://127.0.0.1:8000/dashboard` on the development machine to watch routes, generated vehicles, status changes, ETA, speed, event feed, and raw payloads.
