"""
Shared in-process state between the APScheduler loop and FastAPI endpoints.
Both run in the same uvicorn process, so a threading.Lock is sufficient.
"""
from __future__ import annotations

import threading
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Optional

# ── Override model ────────────────────────────────────────────────────────────

@dataclass
class Override:
    type: str
    multiplier: float = 1.0
    expires_at: Optional[datetime] = None
    site_id: str = ""


# ── Internal stores ───────────────────────────────────────────────────────────

_lock      = threading.Lock()
_overrides: dict[str, Override] = {}
_logs:      list[dict]          = []   # capped at MAX_LOGS
MAX_LOGS = 300


# ── Override API ──────────────────────────────────────────────────────────────

def set_override(site_id: str, override: Override) -> None:
    with _lock:
        override.site_id = site_id
        _overrides[site_id] = override


def get_override(site_id: str) -> Optional[Override]:
    with _lock:
        ov = _overrides.get(site_id)
        if ov is None:
            return None
        if ov.expires_at and datetime.now(timezone.utc) > ov.expires_at:
            del _overrides[site_id]
            return None
        return ov


def clear_override(site_id: str) -> None:
    with _lock:
        _overrides.pop(site_id, None)


def clear_all_overrides() -> None:
    with _lock:
        _overrides.clear()


def list_overrides() -> dict:
    """Return a copy of active overrides (for /status endpoint)."""
    with _lock:
        return {
            mid: {"type": ov.type, "multiplier": ov.multiplier,
                  "expires_at": ov.expires_at.isoformat() if ov.expires_at else None}
            for mid, ov in _overrides.items()
        }


# ── Log API ───────────────────────────────────────────────────────────────────

def add_log(entry: dict) -> None:
    with _lock:
        _logs.insert(0, entry)
        if len(_logs) > MAX_LOGS:
            _logs.pop()


def get_logs(limit: int = 50) -> list[dict]:
    with _lock:
        return list(_logs[:limit])
