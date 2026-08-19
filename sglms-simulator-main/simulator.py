"""
Smart tower simulator engine.

The scheduler writes realistic tower telemetry into the locked Supabase schema:
sites, site_status, power_readings, fuel_readings, environmental_readings,
security_events, alerts, and sla_records.
"""
from __future__ import annotations

import logging
import os
import random
from datetime import datetime, timedelta, timezone

from apscheduler.schedulers.background import BackgroundScheduler
from dotenv import load_dotenv
from supabase import Client, create_client

from state import Override, add_log, clear_override, get_override, list_overrides
from zambian_profile import DEFAULT_SITES, clamp, generate_environment, seeded_site_state

load_dotenv()

logger = logging.getLogger(__name__)

_supabase: Client | None = None
_auth_mode = "not_configured"
_auth_email = os.environ.get("SUPABASE_AUTH_EMAIL")
_auth_password = os.environ.get("SUPABASE_AUTH_PASSWORD")

_config = {
    "interval_s": int(os.environ.get("SIMULATION_INTERVAL", "15")),
    "site_refresh_seconds": int(os.environ.get("SITE_REFRESH_SECONDS", "60")),
    "event_chance": float(os.environ.get("SIMULATION_EVENT_CHANCE", "0.08")),
    "sla_target": float(os.environ.get("SLA_TARGET", "99.5")),
}

_state: dict = {
    "sites": [],
    "running": False,
    "tick_count": 0,
    "last_tick": None,
    "last_refresh_ok": None,
    "last_refresh_error": None,
    "last_refresh_at": None,
    "last_insert_ok": None,
    "last_insert_error": None,
    "latest_readings": {},
    "runtime": {},
    "write_backoff_until": None,
    "write_backoff_seconds": 0,
}

INTERVAL = _config["interval_s"]


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _iso(dt: datetime | None = None) -> str:
    return (dt or _now()).isoformat()


def set_auth_credentials(email: str, password: str) -> None:
    global _supabase, _auth_email, _auth_password
    _auth_email = email
    _auth_password = password
    _supabase = None


def set_config(config: dict) -> None:
    for key in ("event_chance", "sla_target"):
        if key in config and config[key] is not None:
            _config[key] = float(config[key])


def _event(event_type: str, message: str, severity: str = "info", **details) -> None:
    add_log({
        "time": _now().strftime("%H:%M:%S"),
        "event_type": event_type,
        "severity": severity,
        "message": message,
        "details": details,
        "ok": severity not in {"error", "warning"},
    })


def _get_client() -> Client:
    global _supabase, _auth_mode
    if _supabase is None:
        url = os.environ.get("SUPABASE_URL")
        service_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
        anon_key = os.environ.get("SUPABASE_ANON_KEY")
        if service_key and not service_key.startswith("your_"):
            key = service_key
            _auth_mode = "service_role"
        else:
            key = anon_key
            _auth_mode = "anon"
        if not url or not key or key.startswith("your_"):
            _auth_mode = "local_only"
            raise RuntimeError("Supabase credentials are not configured.")
        _supabase = create_client(url, key)
        if key == anon_key and _auth_email and _auth_password:
            _supabase.auth.sign_in_with_password({
                "email": _auth_email,
                "password": _auth_password,
            })
            _auth_mode = "authenticated"
    return _supabase


def seed_sites() -> dict:
    sb = _get_client()
    existing = sb.table("sites").select("name").execute().data or []
    existing_names = {row["name"] for row in existing}
    rows = [site for site in DEFAULT_SITES if site["name"] not in existing_names]
    if rows:
        sb.table("sites").insert(rows).execute()
    refresh_sites()
    _event("seed", f"Seeded {len(rows)} new sites.", "success")
    return {"inserted": len(rows), "total_known": len(existing_names) + len(rows)}


def load_sites() -> list[dict]:
    sb = _get_client()
    rows = (
        sb.table("sites")
        .select("id, name, region, lat, lng, tenancy_capacity, tenancy_count")
        .order("name")
        .execute()
        .data
    )
    return rows or []


def refresh_sites(announce: bool = True) -> None:
    try:
        sites = load_sites()
    except Exception as exc:
        if not _state["sites"]:
            sites = [dict(site, id=site["name"].lower().replace(" ", "-")) for site in DEFAULT_SITES]
            _state["sites"] = sites
            _event("health", "Using built-in sites until Supabase is configured.", "warning")
        _state["last_refresh_ok"] = False
        _state["last_refresh_error"] = str(exc)
        logger.warning("Site refresh skipped: %s", exc)
        return

    _state["sites"] = sites
    _state["last_refresh_ok"] = True
    _state["last_refresh_error"] = None
    _state["last_refresh_at"] = _now()
    for site in sites:
        _state["runtime"].setdefault(site["id"], seeded_site_state(site))
    if announce:
        _event("health", f"Loaded {len(sites)} tower sites.", "success")


def sync_sites_if_stale() -> None:
    last = _state.get("last_refresh_at")
    if not last:
        refresh_sites(announce=False)
        return
    if (_now() - last).total_seconds() >= _config["site_refresh_seconds"]:
        refresh_sites(announce=False)


def _writes_paused() -> bool:
    until = _state.get("write_backoff_until")
    return bool(until and _now() < until)


def _set_write_backoff(exc: Exception) -> None:
    previous = int(_state.get("write_backoff_seconds") or 0)
    seconds = 30 if previous == 0 else min(previous * 2, 300)
    _state["write_backoff_seconds"] = seconds
    _state["write_backoff_until"] = _now() + timedelta(seconds=seconds)
    _state["last_insert_ok"] = False
    _state["last_insert_error"] = str(exc)
    _event("write_error", f"Database writes paused for {seconds}s: {exc}", "error")


def _clear_write_backoff() -> None:
    _state["write_backoff_seconds"] = 0
    _state["write_backoff_until"] = None


def _active_power_source(site_id: str, runtime: dict, override: Override | None) -> tuple[str, str | None]:
    previous = runtime.get("source", "grid")
    if override and override.type == "outage":
        source = "generator"
    elif random.random() < 0.06:
        source = random.choices(["grid", "solar", "generator"], weights=[0.68, 0.22, 0.10])[0]
    else:
        source = previous
    runtime["source"] = source
    return source, previous if previous != source else None


def _site_status(runtime: dict, source: str, env: dict) -> tuple[str, float]:
    uptime = float(runtime.get("uptime_pct", 99.7))
    dip = random.random()
    if env["smoke_detected"] or env["temperature"] >= 42:
        status = "degraded"
        uptime -= random.uniform(0.04, 0.18)
    elif source == "generator" and dip < 0.18:
        status = "degraded"
        uptime -= random.uniform(0.03, 0.12)
    elif dip < 0.015:
        status = "offline"
        uptime -= random.uniform(0.2, 0.7)
    else:
        status = "online"
        uptime += random.uniform(0.0, 0.03)
    uptime = clamp(uptime, 94.0, 100.0)
    runtime["uptime_pct"] = uptime
    runtime["dips"] = int(runtime.get("dips", 0)) + (1 if status != "online" else 0)
    return status, round(uptime, 3)


def _fuel(runtime: dict, source: str, override: Override | None) -> dict:
    capacity_liters = float(runtime.get("fuel_capacity_liters", 1200.0))
    liters = float(runtime.get("liters_remaining", capacity_liters * 0.72))
    rate = random.uniform(8.0, 15.5) if source == "generator" else random.uniform(0.05, 0.45)

    if override and override.type == "refuel":
        liters = capacity_liters
        clear_override(override.site_id)
    elif override and override.type == "fuel_theft":
        liters -= random.uniform(90, 180)
    else:
        liters -= rate * (INTERVAL / 3600)

    liters = clamp(liters, 0, capacity_liters)
    runtime["liters_remaining"] = liters
    return {
        "diesel_level_pct": round(liters / capacity_liters * 100, 2),
        "liters_remaining": round(liters, 2),
        "consumption_rate": round(rate, 2),
    }


def _alerts(site: dict, status: str, source: str, fuel: dict, env: dict, override: Override | None) -> tuple[list[dict], list[dict]]:
    site_id = site["id"]
    alerts: list[dict] = []
    security_events: list[dict] = []

    def alert(category: str, message: str, severity: str) -> None:
        alerts.append({
            "site_id": site_id,
            "category": category,
            "message": message,
            "severity": severity,
        })

    if source == "generator":
        alert("power", f"{site['name']} is running on generator power.", "medium")
    if fuel["diesel_level_pct"] < 15:
        alert("fuel", f"{site['name']} diesel critically low at {fuel['diesel_level_pct']}%.", "high")
    elif fuel["diesel_level_pct"] < 30:
        alert("fuel", f"{site['name']} diesel below refill threshold.", "medium")
    if override and override.type == "fuel_theft":
        alert("fuel", f"Possible fuel theft at {site['name']}: abnormal diesel drop.", "high")
    if env["temperature"] >= 42:
        alert("environmental", f"{site['name']} equipment room temperature is high.", "high")
    if env["smoke_detected"]:
        alert("environmental", f"Smoke detected at {site['name']}.", "high")
    if env["door_open"] and env["motion_detected"]:
        alert("security", f"Unauthorized access suspected at {site['name']}.", "high")
        security_events.append({
            "site_id": site_id,
            "event_type": "unauthorized_access",
            "severity": "high",
        })
    elif override and override.type == "intrusion":
        alert("security", f"Intrusion detected at {site['name']}.", "high")
        security_events.append({
            "site_id": site_id,
            "event_type": "intrusion",
            "severity": "high",
        })
    if random.random() < 0.01:
        alert("security", f"CCTV offline at {site['name']}.", "medium")
        security_events.append({
            "site_id": site_id,
            "event_type": "cctv_offline",
            "severity": "medium",
        })
    if status == "offline":
        alert("sla", f"{site['name']} is offline and may breach SLA.", "high")
    return alerts, security_events


def _tick() -> None:
    sync_sites_if_stale()
    sites = _state["sites"]
    if not sites:
        _state["tick_count"] += 1
        _state["last_tick"] = _iso()
        return

    payload = {
        "site_status": [],
        "power_readings": [],
        "power_source_events": [],
        "fuel_readings": [],
        "environmental_readings": [],
        "security_events": [],
        "alerts": [],
        "sla_records": [],
        "predictive_indicators": [],
    }

    for site in sites:
        site_id = site["id"]
        runtime = _state["runtime"].setdefault(site_id, seeded_site_state(site))
        override = get_override(site_id)
        source, previous_source = _active_power_source(site_id, runtime, override)
        env = generate_environment(_config["event_chance"], override.type if override else None)
        status, uptime = _site_status(runtime, source, env)
        fuel = _fuel(runtime, source, override)
        alerts, security_events = _alerts(site, status, source, fuel, env, override)

        recorded_at = _iso()
        payload["site_status"].append({
            "site_id": site_id,
            "status": status,
            "uptime_pct": uptime,
            "last_seen": recorded_at,
            "recorded_at": recorded_at,
        })
        for candidate in ("grid", "solar", "generator"):
            payload["power_readings"].append({
                "site_id": site_id,
                "source": candidate,
                "is_active": candidate == source,
                "voltage": round(random.uniform(216, 244) if candidate == source else 0, 2),
                "recorded_at": recorded_at,
            })
        if previous_source:
            payload["power_source_events"].append({
                "site_id": site_id,
                "from_source": previous_source,
                "to_source": source,
                "reason": "simulated outage" if source == "generator" else "simulated source optimization",
                "recorded_at": recorded_at,
            })
        payload["fuel_readings"].append({"site_id": site_id, **fuel, "recorded_at": recorded_at})
        payload["environmental_readings"].append({"site_id": site_id, **env, "recorded_at": recorded_at})
        payload["security_events"].extend({**row, "recorded_at": recorded_at, "resolved": False} for row in security_events)
        payload["alerts"].extend({**row, "created_at": recorded_at, "acknowledged": False} for row in alerts)
        if int(runtime.get("dips", 0)) >= 4 and _state["tick_count"] % 8 == 0:
            payload["predictive_indicators"].append({
                "site_id": site_id,
                "indicator_type": "repeated_uptime_dips",
                "score": min(100, 45 + int(runtime.get("dips", 0)) * 8),
                "message": f"{site['name']} has repeated uptime dips in the current simulation window.",
                "severity": "medium" if int(runtime.get("dips", 0)) < 7 else "high",
                "recorded_at": recorded_at,
                "resolved": False,
            })
        if env["temperature"] >= 42:
            payload["predictive_indicators"].append({
                "site_id": site_id,
                "indicator_type": "thermal_risk",
                "score": min(100, 55 + (env["temperature"] - 42) * 5),
                "message": f"{site['name']} is trending toward thermal equipment risk.",
                "severity": "high",
                "recorded_at": recorded_at,
                "resolved": False,
            })
        if override and override.type == "fuel_theft":
            payload["predictive_indicators"].append({
                "site_id": site_id,
                "indicator_type": "fuel_anomaly",
                "score": 92,
                "message": f"{site['name']} fuel drain exceeds expected generator consumption.",
                "severity": "high",
                "recorded_at": recorded_at,
                "resolved": False,
            })
        if _state["tick_count"] % max(1, int(86400 / max(INTERVAL, 1))) == 0:
            payload["sla_records"].append({
                "site_id": site_id,
                "period": "daily",
                "uptime_target": _config["sla_target"],
                "uptime_actual": uptime,
                "breached": uptime < _config["sla_target"],
                "recorded_at": recorded_at,
            })

        if previous_source:
            _event("power_switch", f"{site['name']}: {previous_source} -> {source}", "warning", site=site["name"])
        for alert in alerts[:2]:
            _event("alert", alert["message"], alert["severity"], site=site["name"], category=alert["category"])

        _state["latest_readings"][site_id] = {
            "site": site["name"],
            "region": site.get("region"),
            "status": status,
            "uptime_pct": uptime,
            "source": source,
            "diesel_level_pct": fuel["diesel_level_pct"],
            "liters_remaining": fuel["liters_remaining"],
            "temperature": env["temperature"],
            "smoke_detected": env["smoke_detected"],
            "door_open": env["door_open"],
            "motion_detected": env["motion_detected"],
            "tenancy": f"{site.get('tenancy_count', 0)}/{site.get('tenancy_capacity', 0)}",
            "alert_count": len(alerts),
            "time": _now().strftime("%H:%M:%S"),
        }

    if not _writes_paused():
        try:
            sb = _get_client()
            for table, rows in payload.items():
                if rows:
                    sb.table(table).insert(rows).execute()
            _state["last_insert_ok"] = True
            _state["last_insert_error"] = None
            _clear_write_backoff()
        except Exception as exc:
            logger.error("Batch insert failed: %s", exc)
            _set_write_backoff(exc)

    _event("tick", f"Generated smart tower telemetry for {len(sites)} sites.", "success", sites=len(sites))
    _state["tick_count"] += 1
    _state["last_tick"] = _iso()


_scheduler: BackgroundScheduler | None = None


def start() -> None:
    global _scheduler
    refresh_sites(announce=False)
    _scheduler = BackgroundScheduler(daemon=True)
    _scheduler.add_job(_tick, "interval", seconds=INTERVAL, id="tick")
    _scheduler.add_job(refresh_sites, "interval", seconds=_config["site_refresh_seconds"], id="refresh", kwargs={"announce": False})
    _scheduler.start()
    _state["running"] = True
    logger.info("Smart tower simulator started: interval=%ds sites=%d", INTERVAL, len(_state["sites"]))


def stop() -> None:
    global _scheduler
    if _scheduler and _scheduler.running:
        _scheduler.shutdown(wait=False)
    _state["running"] = False
    logger.info("Smart tower simulator stopped")


def get_state() -> dict:
    sync_sites_if_stale()
    return {
        "running": _state["running"],
        "tick_count": _state["tick_count"],
        "last_tick": _state["last_tick"],
        "interval_s": INTERVAL,
        "sites": _state["sites"],
        "overrides": list_overrides(),
        "auth_mode": _auth_mode,
        "config": _config,
        "health": get_health(),
        "latest_readings": _state["latest_readings"],
        "last_site_sync": _state["last_refresh_at"].isoformat() if _state["last_refresh_at"] else None,
    }


def _diagnose() -> str:
    if _auth_mode == "local_only":
        return "Running locally with built-in seed sites; configure Supabase to write telemetry."
    if _state["last_refresh_ok"] is False:
        return f"Cannot read sites: {_state['last_refresh_error']}"
    if _state["last_insert_ok"] is False:
        return f"Cannot insert tower telemetry: {_state['last_insert_error']}"
    if _state["last_refresh_ok"] and _state["sites"]:
        return "Simulator can read sites and generate tower telemetry."
    return "Simulator is warming up."


def get_health() -> dict:
    return {
        "auth_mode": _auth_mode,
        "can_read_sites": _state["last_refresh_ok"],
        "can_insert_readings": _state["last_insert_ok"],
        "site_count": len(_state["sites"]),
        "last_refresh_error": _state["last_refresh_error"],
        "last_site_sync": _state["last_refresh_at"].isoformat() if _state["last_refresh_at"] else None,
        "last_insert_error": _state["last_insert_error"],
        "write_backoff_until": _state["write_backoff_until"].isoformat() if _state["write_backoff_until"] else None,
        "diagnosis": _diagnose(),
    }


def run_health_check() -> dict:
    refresh_sites()
    _tick()
    return get_health()
