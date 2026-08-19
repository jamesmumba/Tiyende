"""FastAPI service for the Smart Tower Monitoring simulator."""
from __future__ import annotations

from contextlib import asynccontextmanager
from datetime import datetime, timedelta, timezone
from typing import Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv()

import simulator as sim
from state import Override, clear_all_overrides, clear_override, get_logs, set_override


@asynccontextmanager
async def lifespan(app: FastAPI):
    sim.start()
    yield
    sim.stop()


app = FastAPI(
    title="Smart Tower Monitoring Simulator",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


def _find_site(site_id: str) -> dict:
    state = sim.get_state()
    match = [site for site in state["sites"] if site["id"] == site_id]
    if not match:
        raise HTTPException(404, f"Site {site_id} not found")
    return match[0]


@app.get("/status", summary="Simulator status, site metadata, and latest readings")
def status():
    return sim.get_state()


@app.get("/logs", summary="Recent simulator log entries")
def logs(limit: int = 50):
    return get_logs(min(limit, 300))


@app.get("/health", summary="Supabase read/write diagnostics")
def health():
    return sim.get_health()


@app.post("/health/check", summary="Run a read/write health check")
def health_check():
    return sim.run_health_check()


@app.post("/seed", summary="Insert the default Zambia tower sites")
def seed():
    return {"ok": True, **sim.seed_sites()}


class LoginRequest(BaseModel):
    email: str
    password: str


@app.post("/login", summary="Authenticate with Supabase Auth")
def login(req: LoginRequest):
    sim.set_auth_credentials(req.email, req.password)
    sim.refresh_sites()
    return {"ok": True, "sites": len(sim.get_state()["sites"])}


@app.post("/refresh", summary="Sync sites from Supabase")
def refresh():
    sim.refresh_sites()
    state = sim.get_state()
    return {
        "ok": True,
        "sites": len(state["sites"]),
        "last_site_sync": state.get("last_site_sync"),
    }


class ConfigRequest(BaseModel):
    event_chance: Optional[float] = Field(None, ge=0.0, le=0.9)
    sla_target: Optional[float] = Field(None, ge=90.0, le=100.0)


@app.post("/config", summary="Update simulation tuning")
def update_config(req: ConfigRequest):
    sim.set_config(req.model_dump(exclude_none=True))
    return {"ok": True, "config": sim.get_state()["config"]}


class DurationRequest(BaseModel):
    duration_minutes: int = Field(10, ge=1, le=240)


@app.post("/outage/{site_id}", summary="Force a site to generator power")
def outage(site_id: str, req: DurationRequest):
    site = _find_site(site_id)
    set_override(
        site_id,
        Override(
            type="outage",
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=req.duration_minutes),
        ),
    )
    return {"ok": True, "message": f"{site['name']} forced to generator for {req.duration_minutes} min"}


@app.post("/intrusion/{site_id}", summary="Trigger an intrusion/security event")
def intrusion(site_id: str, req: DurationRequest):
    site = _find_site(site_id)
    set_override(
        site_id,
        Override(
            type="intrusion",
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=req.duration_minutes),
        ),
    )
    return {"ok": True, "message": f"Intrusion scenario active at {site['name']}"}


@app.post("/high-temp/{site_id}", summary="Trigger an environmental temperature anomaly")
def high_temp(site_id: str, req: DurationRequest):
    site = _find_site(site_id)
    set_override(
        site_id,
        Override(
            type="high_temp",
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=req.duration_minutes),
        ),
    )
    return {"ok": True, "message": f"High-temperature scenario active at {site['name']}"}


@app.post("/fuel-theft/{site_id}", summary="Trigger a large abnormal diesel drop")
def fuel_theft(site_id: str, req: DurationRequest):
    site = _find_site(site_id)
    set_override(
        site_id,
        Override(
            type="fuel_theft",
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=req.duration_minutes),
        ),
    )
    return {"ok": True, "message": f"Fuel theft anomaly active at {site['name']}"}


@app.post("/refuel/{site_id}", summary="Refill a site's diesel tank on next tick")
def refuel(site_id: str):
    site = _find_site(site_id)
    set_override(site_id, Override(type="refuel"))
    return {"ok": True, "message": f"{site['name']} will be refueled on the next tick"}


@app.post("/reset/{site_id}", summary="Clear override for one site")
def reset_one(site_id: str):
    clear_override(site_id)
    return {"ok": True, "message": f"Override cleared for {site_id}"}


@app.post("/reset-all", summary="Clear all active scenarios")
def reset_all():
    clear_all_overrides()
    return {"ok": True, "message": "All active scenarios cleared"}
