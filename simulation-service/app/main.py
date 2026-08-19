from __future__ import annotations

import asyncio
import json
import random
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import yaml
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import HTMLResponse
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

BASE_DIR = Path(__file__).resolve().parent.parent


class Stop(BaseModel):
    id: str
    name: str
    latitude: float
    longitude: float


class Route(BaseModel):
    id: str
    name: str
    shortName: str
    stops: list[Stop]


class TrackingUpdate(BaseModel):
    routeId: str
    vehicleId: str
    latitude: float
    longitude: float
    speed: float
    etaMinutes: int
    delayMinutes: int
    status: str
    lastUpdated: str
    nextStop: str | None = None


def load_config() -> dict[str, Any]:
    with open(BASE_DIR / "config.yaml", "r", encoding="utf-8") as file:
        return yaml.safe_load(file)


def load_routes(config: dict[str, Any]) -> list[Route]:
    with open(BASE_DIR / config["routes_file"], "r", encoding="utf-8") as file:
        return [Route(**item) for item in json.load(file)]


config = load_config()
routes = {route.id: route for route in load_routes(config)}
app = FastAPI(title="Tiyende Tracking Simulator", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


DASHBOARD_HTML = """
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Tiyende Simulation Dashboard</title>
  <style>
    :root {
      color-scheme: light;
      --primary: #0f6b3a;
      --primary-deep: #06351f;
      --mint: #dff5e7;
      --accent: #f7c948;
      --ink: #10231a;
      --muted: #66736d;
      --line: #dce8e1;
      --bg: #f6faf7;
      --surface: #ffffff;
      --danger: #b42318;
      --warning: #b7791f;
      --success: #15803d;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: var(--bg);
      color: var(--ink);
    }
    header {
      background: var(--primary-deep);
      color: white;
      padding: 24px clamp(18px, 4vw, 40px);
    }
    .topbar { display: flex; justify-content: space-between; align-items: center; gap: 20px; flex-wrap: wrap; }
    h1 { margin: 0; font-size: clamp(28px, 4vw, 44px); letter-spacing: 0; }
    .subtitle { margin: 8px 0 0; color: #cdebd8; max-width: 720px; line-height: 1.5; }
    .status-pill {
      display: inline-flex; align-items: center; gap: 8px; border: 1px solid rgba(255,255,255,.25);
      background: rgba(255,255,255,.12); border-radius: 999px; padding: 9px 13px; font-weight: 800;
    }
    .dot { width: 10px; height: 10px; border-radius: 50%; background: var(--success); box-shadow: 0 0 0 5px rgba(21,128,61,.18); }
    main { padding: 22px clamp(18px, 4vw, 40px) 40px; }
    .toolbar { display: grid; grid-template-columns: minmax(240px, 1fr) auto auto; gap: 12px; align-items: center; margin-bottom: 18px; }
    select, button {
      border: 1px solid var(--line); border-radius: 12px; background: var(--surface); color: var(--ink);
      padding: 12px 14px; font-weight: 800; min-height: 46px;
    }
    button { cursor: pointer; background: var(--primary); color: white; border-color: var(--primary); }
    .grid { display: grid; grid-template-columns: minmax(320px, 1.35fr) minmax(300px, .65fr); gap: 18px; }
    .card {
      background: var(--surface); border: 1px solid var(--line); border-radius: 16px; padding: 18px;
      box-shadow: 0 14px 32px rgba(6, 37, 22, .06);
    }
    .card h2 { margin: 0 0 14px; font-size: 18px; }
    .stats { display: grid; grid-template-columns: repeat(4, minmax(120px, 1fr)); gap: 12px; margin-bottom: 18px; }
    .stat { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 15px; }
    .stat strong { display: block; font-size: 25px; }
    .stat span { display: block; color: var(--muted); margin-top: 4px; font-size: 13px; font-weight: 800; }
    #map { width: 100%; min-height: 460px; border-radius: 14px; background: linear-gradient(180deg, #eef7f1, #f9fbfa); border: 1px solid var(--line); }
    .vehicle-list { display: grid; gap: 12px; }
    .vehicle {
      border: 1px solid var(--line); border-radius: 14px; padding: 14px; display: grid; gap: 10px;
      background: #fbfdfc;
    }
    .vehicle-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; }
    .vehicle-id { font-weight: 950; font-size: 17px; }
    .badge { border-radius: 999px; padding: 6px 9px; font-size: 12px; font-weight: 900; text-transform: capitalize; background: #eef2f0; }
    .badge.on_time { background: #dcfce7; color: var(--success); }
    .badge.delayed { background: #fef3c7; color: var(--warning); }
    .badge.offline { background: #fee2e2; color: var(--danger); }
    .meta { color: var(--muted); font-size: 13px; line-height: 1.45; }
    .meters { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
    .meter { background: #f1f6f3; border-radius: 10px; padding: 9px; }
    .meter strong { display: block; }
    .meter span { color: var(--muted); font-size: 12px; font-weight: 800; }
    pre {
      margin: 0; background: #071d12; color: #dff5e7; border-radius: 14px; padding: 14px;
      overflow: auto; max-height: 310px; font-size: 12px; line-height: 1.45;
    }
    .feed { display: grid; gap: 10px; max-height: 320px; overflow: auto; padding-right: 4px; }
    .event { border-left: 4px solid var(--primary); background: #f8fbf9; padding: 10px 12px; border-radius: 8px; }
    .event small { color: var(--muted); font-weight: 800; }
    .route-stops { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .stop-chip { background: var(--mint); color: var(--primary-deep); border-radius: 999px; padding: 7px 10px; font-weight: 850; font-size: 12px; }
    @media (max-width: 900px) {
      .grid, .toolbar { grid-template-columns: 1fr; }
      .stats { grid-template-columns: repeat(2, 1fr); }
    }
  </style>
</head>
<body>
  <header>
    <div class="topbar">
      <div>
        <h1>Tiyende Simulation Dashboard</h1>
        <p class="subtitle">Watch the Lusaka pilot simulator as the mobile app sees it: route geometry, generated vehicles, ETA, speed, delay, status, and raw payloads.</p>
      </div>
      <div class="status-pill"><span class="dot"></span><span id="connection">Connecting</span></div>
    </div>
  </header>
  <main>
    <div class="toolbar">
      <select id="routeSelect"></select>
      <button id="pauseBtn">Pause</button>
      <button id="copyBtn">Copy JSON</button>
    </div>
    <section class="stats">
      <div class="stat"><strong id="vehicleCount">0</strong><span>Vehicles</span></div>
      <div class="stat"><strong id="avgSpeed">0</strong><span>Avg speed km/h</span></div>
      <div class="stat"><strong id="avgEta">0</strong><span>Avg ETA min</span></div>
      <div class="stat"><strong id="delayCount">0</strong><span>Delayed/offline</span></div>
    </section>
    <section class="grid">
      <div class="card">
        <h2>Live Route Map</h2>
        <svg id="map" viewBox="0 0 900 520" role="img" aria-label="Live route map"></svg>
        <div id="stops" class="route-stops"></div>
      </div>
      <div class="card">
        <h2>Vehicles</h2>
        <div id="vehicles" class="vehicle-list"></div>
      </div>
      <div class="card">
        <h2>Event Feed</h2>
        <div id="feed" class="feed"></div>
      </div>
      <div class="card">
        <h2>Raw Payload</h2>
        <pre id="raw">{}</pre>
      </div>
    </section>
  </main>
  <script>
    const routeSelect = document.getElementById("routeSelect");
    const map = document.getElementById("map");
    const vehiclesEl = document.getElementById("vehicles");
    const rawEl = document.getElementById("raw");
    const feedEl = document.getElementById("feed");
    const stopsEl = document.getElementById("stops");
    const connectionEl = document.getElementById("connection");
    const pauseBtn = document.getElementById("pauseBtn");
    const copyBtn = document.getElementById("copyBtn");
    let routes = [];
    let activeRoute = null;
    let paused = false;
    let lastPayload = {};
    let lastPositions = new Map();

    function statusClass(status) { return String(status || "").replaceAll("_", "-"); }
    function niceStatus(status) { return String(status || "unknown").replaceAll("_", " "); }
    function addEvent(text) {
      const item = document.createElement("div");
      item.className = "event";
      item.innerHTML = `<small>${new Date().toLocaleTimeString()}</small><br>${text}`;
      feedEl.prepend(item);
      while (feedEl.children.length > 18) feedEl.removeChild(feedEl.lastChild);
    }
    function bounds(points) {
      const lats = points.map(p => p.latitude);
      const lngs = points.map(p => p.longitude);
      return { minLat: Math.min(...lats), maxLat: Math.max(...lats), minLng: Math.min(...lngs), maxLng: Math.max(...lngs) };
    }
    function project(point, box) {
      const pad = 70;
      const w = 900 - pad * 2;
      const h = 520 - pad * 2;
      const lngRange = Math.max(box.maxLng - box.minLng, 0.0001);
      const latRange = Math.max(box.maxLat - box.minLat, 0.0001);
      return {
        x: pad + ((point.longitude - box.minLng) / lngRange) * w,
        y: pad + (1 - ((point.latitude - box.minLat) / latRange)) * h
      };
    }
    function drawMap(route, vehicles) {
      const allPoints = [...route.stops, ...vehicles];
      const box = bounds(allPoints);
      const stopPoints = route.stops.map(stop => ({ ...stop, ...project(stop, box) }));
      const vehiclePoints = vehicles.map(vehicle => ({ ...vehicle, ...project(vehicle, box) }));
      const line = stopPoints.map(p => `${p.x},${p.y}`).join(" ");
      map.innerHTML = `
        <defs>
          <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="7" stdDeviation="6" flood-color="#062516" flood-opacity=".18"/>
          </filter>
        </defs>
        <polyline points="${line}" fill="none" stroke="#dff5e7" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>
        <polyline points="${line}" fill="none" stroke="#0f6b3a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>
        ${stopPoints.map((p, i) => `
          <g>
            <circle cx="${p.x}" cy="${p.y}" r="16" fill="#f7c948" stroke="#fff" stroke-width="5" filter="url(#shadow)"></circle>
            <text x="${p.x}" y="${p.y + 5}" text-anchor="middle" font-size="13" font-weight="900" fill="#10231a">${i + 1}</text>
          </g>
        `).join("")}
        ${vehiclePoints.map(p => `
          <g class="vehicle-dot">
            <circle cx="${p.x}" cy="${p.y}" r="20" fill="${p.status === "offline" ? "#b42318" : p.status === "delayed" ? "#b7791f" : "#0f6b3a"}" stroke="#fff" stroke-width="5" filter="url(#shadow)"></circle>
            <text x="${p.x}" y="${p.y + 5}" text-anchor="middle" font-size="16" font-weight="900" fill="#fff">B</text>
            <text x="${p.x}" y="${p.y + 38}" text-anchor="middle" font-size="12" font-weight="900" fill="#10231a">${p.vehicleId}</text>
          </g>
        `).join("")}
      `;
      stopsEl.innerHTML = route.stops.map((stop, index) => `<span class="stop-chip">${index + 1}. ${stop.name}</span>`).join("");
    }
    function renderVehicles(vehicles) {
      vehiclesEl.innerHTML = vehicles.map(v => `
        <article class="vehicle">
          <div class="vehicle-head">
            <span class="vehicle-id">${v.vehicleId}</span>
            <span class="badge ${v.status}">${niceStatus(v.status)}</span>
          </div>
          <div class="meters">
            <div class="meter"><strong>${Math.round(v.speed)}</strong><span>km/h</span></div>
            <div class="meter"><strong>${v.etaMinutes}</strong><span>ETA min</span></div>
            <div class="meter"><strong>${v.delayMinutes}</strong><span>delay</span></div>
          </div>
          <div class="meta">Next stop: <strong>${v.nextStop || "Unknown"}</strong><br>Lat ${Number(v.latitude).toFixed(6)}, Lng ${Number(v.longitude).toFixed(6)}</div>
        </article>
      `).join("");
    }
    function renderStats(vehicles) {
      document.getElementById("vehicleCount").textContent = vehicles.length;
      document.getElementById("avgSpeed").textContent = vehicles.length ? Math.round(vehicles.reduce((sum, v) => sum + v.speed, 0) / vehicles.length) : 0;
      document.getElementById("avgEta").textContent = vehicles.length ? Math.round(vehicles.reduce((sum, v) => sum + v.etaMinutes, 0) / vehicles.length) : 0;
      document.getElementById("delayCount").textContent = vehicles.filter(v => v.status !== "on_time").length;
    }
    function detectMovement(vehicles) {
      vehicles.forEach(v => {
        const previous = lastPositions.get(v.vehicleId);
        if (previous && (previous.latitude !== v.latitude || previous.longitude !== v.longitude)) {
          const moved = Math.hypot(v.latitude - previous.latitude, v.longitude - previous.longitude).toFixed(6);
          addEvent(`${v.vehicleId} moved ${moved} degrees toward ${v.nextStop}`);
        }
        if (v.status !== "on_time") addEvent(`${v.vehicleId} is ${niceStatus(v.status)} with ${v.delayMinutes} min delay`);
        lastPositions.set(v.vehicleId, { latitude: v.latitude, longitude: v.longitude });
      });
    }
    async function loadRoutes() {
      const response = await fetch("/routes");
      const data = await response.json();
      routes = data.routes;
      routeSelect.innerHTML = routes.map(route => `<option value="${route.id}">${route.shortName} - ${route.name}</option>`).join("");
      activeRoute = routes[0];
      addEvent(`Loaded ${routes.length} simulated routes`);
    }
    async function tick() {
      if (paused || !activeRoute) return;
      try {
        const response = await fetch(`/routes/${activeRoute.id}/tracking`);
        const payload = await response.json();
        const vehicles = payload.vehicles || [];
        lastPayload = payload;
        connectionEl.textContent = "Live";
        rawEl.textContent = JSON.stringify(payload, null, 2);
        drawMap(activeRoute, vehicles);
        renderVehicles(vehicles);
        renderStats(vehicles);
        detectMovement(vehicles);
      } catch (error) {
        connectionEl.textContent = "Disconnected";
        addEvent(`Dashboard fetch failed: ${error.message}`);
      }
    }
    routeSelect.addEventListener("change", () => {
      activeRoute = routes.find(route => route.id === routeSelect.value);
      lastPositions = new Map();
      addEvent(`Switched to ${activeRoute.name}`);
      tick();
    });
    pauseBtn.addEventListener("click", () => {
      paused = !paused;
      pauseBtn.textContent = paused ? "Resume" : "Pause";
      addEvent(paused ? "Paused dashboard refresh" : "Resumed dashboard refresh");
    });
    copyBtn.addEventListener("click", async () => {
      await navigator.clipboard.writeText(JSON.stringify(lastPayload, null, 2));
      addEvent("Copied current JSON payload");
    });
    loadRoutes().then(() => {
      tick();
      setInterval(tick, 1000);
    });
  </script>
</body>
</html>
"""


def interpolate(start: Stop, end: Stop, fraction: float) -> tuple[float, float]:
    return (
        start.latitude + (end.latitude - start.latitude) * fraction,
        start.longitude + (end.longitude - start.longitude) * fraction,
    )


def status_and_delay() -> tuple[str, int]:
    roll = random.random()
    if roll < config["offline_probability"]:
        return "offline", 0
    if roll < config["offline_probability"] + config["delayed_probability"]:
        delay_min, delay_max = config["delay_range_minutes"]
        return "delayed", random.randint(delay_min or 1, delay_max)
    return "on_time", 0


def tracking_for_route(route: Route, vehicle_number: int = 1) -> TrackingUpdate:
    now = datetime.now(timezone.utc)
    segment_count = max(len(route.stops) - 1, 1)
    route_cycle_seconds = 140
    progress = ((now.timestamp() + vehicle_number * 37) % route_cycle_seconds) / route_cycle_seconds
    segment_progress = progress * segment_count
    segment_index = min(int(segment_progress), segment_count - 1)
    fraction = segment_progress - segment_index
    start = route.stops[segment_index]
    end = route.stops[min(segment_index + 1, len(route.stops) - 1)]
    lat, lng = interpolate(start, end, fraction)
    status, delay = status_and_delay()
    speed = 0 if status == "offline" else round(random.uniform(18, config["default_speed_kmh"] + 12), 1)
    eta = max(1, int((1 - fraction) * 9) + delay)
    return TrackingUpdate(
        routeId=route.id,
        vehicleId=f"{route.shortName}-{vehicle_number:02d}",
        latitude=round(lat, 6),
        longitude=round(lng, 6),
        speed=speed,
        etaMinutes=eta,
        delayMinutes=delay,
        status=status,
        lastUpdated=now.isoformat(),
        nextStop=end.name,
    )


@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/", response_class=HTMLResponse)
def root() -> str:
    return DASHBOARD_HTML


@app.get("/dashboard", response_class=HTMLResponse)
def dashboard() -> str:
    return DASHBOARD_HTML


@app.get("/routes")
def get_routes() -> dict[str, list[Route]]:
    return {"routes": list(routes.values())}


@app.get("/routes/{route_id}/tracking")
def get_tracking(route_id: str) -> dict[str, list[TrackingUpdate]]:
    route = routes[route_id]
    return {"vehicles": [tracking_for_route(route, 1), tracking_for_route(route, 2)]}


@app.get("/snapshot")
def get_snapshot() -> dict[str, Any]:
    return {
        "config": config,
        "routes": [
            {
                "route": route,
                "vehicles": [tracking_for_route(route, 1), tracking_for_route(route, 2)],
            }
            for route in routes.values()
        ],
        "generatedAt": datetime.now(timezone.utc).isoformat(),
    }


@app.websocket("/ws/routes/{route_id}/tracking")
async def websocket_tracking(websocket: WebSocket, route_id: str) -> None:
    await websocket.accept()
    try:
        while True:
            route = routes[route_id]
            await websocket.send_json({"vehicles": [tracking_for_route(route, 1), tracking_for_route(route, 2)]})
            await asyncio.sleep(config["update_interval_seconds"])
    except WebSocketDisconnect:
        return
