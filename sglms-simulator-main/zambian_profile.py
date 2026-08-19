"""Zambia smart tower profiles and sensor generation helpers."""
from __future__ import annotations

import random

DEFAULT_SITES = [
    {"name": "Kabulonga Tower A", "region": "Lusaka", "lat": -15.4208, "lng": 28.3350, "tenancy_capacity": 6, "tenancy_count": 5},
    {"name": "Chelston Site 3", "region": "Lusaka", "lat": -15.3776, "lng": 28.3974, "tenancy_capacity": 5, "tenancy_count": 3},
    {"name": "Matero Site 1", "region": "Lusaka", "lat": -15.3526, "lng": 28.2755, "tenancy_capacity": 5, "tenancy_count": 4},
    {"name": "Woodlands Tower B", "region": "Lusaka", "lat": -15.4435, "lng": 28.3235, "tenancy_capacity": 7, "tenancy_count": 6},
    {"name": "Roma Macro Site", "region": "Lusaka", "lat": -15.3653, "lng": 28.3117, "tenancy_capacity": 6, "tenancy_count": 2},
    {"name": "Chalala Rooftop Site", "region": "Lusaka", "lat": -15.4667, "lng": 28.3434, "tenancy_capacity": 4, "tenancy_count": 2},
    {"name": "Kafue Road Tower", "region": "Lusaka South", "lat": -15.5050, "lng": 28.2750, "tenancy_capacity": 5, "tenancy_count": 4},
    {"name": "Manda Hill Tower", "region": "Lusaka", "lat": -15.3978, "lng": 28.3071, "tenancy_capacity": 8, "tenancy_count": 7},
    {"name": "Levy Junction Site", "region": "Lusaka CBD", "lat": -15.4143, "lng": 28.2866, "tenancy_capacity": 6, "tenancy_count": 5},
    {"name": "Ibex Hill Tower C", "region": "Lusaka", "lat": -15.3972, "lng": 28.3794, "tenancy_capacity": 5, "tenancy_count": 3},
]


def clamp(value: float, low: float, high: float) -> float:
    return max(low, min(value, high))


def seeded_site_state(site: dict) -> dict:
    capacity = random.uniform(900, 1600)
    return {
        "source": random.choices(["grid", "solar", "generator"], weights=[0.72, 0.20, 0.08])[0],
        "fuel_capacity_liters": capacity,
        "liters_remaining": capacity * random.uniform(0.45, 0.95),
        "uptime_pct": random.uniform(98.8, 99.98),
        "dips": 0,
    }


def generate_environment(event_chance: float, forced_event: str | None = None) -> dict:
    temperature = random.gauss(31.0, 3.4)
    smoke = False
    door_open = random.random() < 0.03
    motion = door_open and random.random() < 0.35

    if random.random() < event_chance:
        event = random.choice(["temperature", "smoke", "door", "motion"])
        if event == "temperature":
            temperature = random.uniform(42, 51)
        elif event == "smoke":
            smoke = True
        elif event == "door":
            door_open = True
        elif event == "motion":
            door_open = True
            motion = True

    if forced_event == "high_temp":
        temperature = random.uniform(43, 52)
    if forced_event == "intrusion":
        door_open = True
        motion = True

    return {
        "temperature": round(clamp(temperature, 18, 55), 2),
        "smoke_detected": smoke,
        "door_open": door_open,
        "motion_detected": motion,
    }
