"""Streamlit dashboard for the Smart Tower Monitoring simulator."""
from __future__ import annotations

import os

import requests
import streamlit as st
from dotenv import load_dotenv
from streamlit_autorefresh import st_autorefresh

load_dotenv()

API_URL = os.environ.get("API_URL", "http://localhost:8000")
AUTH_EMAIL = os.environ.get("SUPABASE_AUTH_EMAIL", "")
AUTH_PASSWORD = os.environ.get("SUPABASE_AUTH_PASSWORD", "")
REFRESH_SECONDS = int(os.environ.get("DASHBOARD_REFRESH_SECONDS", "15"))

st.set_page_config(
    page_title="Smart Tower Monitor",
    page_icon="ST",
    layout="wide",
    initial_sidebar_state="collapsed",
)

st.markdown(
    """
    <style>
    .block-container { padding-top: 1rem; max-width: 1280px; }
    h1 { font-size: 1.65rem; font-weight: 650; margin-bottom: 0.2rem; }
    h2, h3 { letter-spacing: 0; }
    section[data-testid="stSidebar"] { display: none; }
    [data-testid="stSidebarCollapsedControl"] { display: none; }
    div[data-testid="stMetric"] { background: transparent; border: 0; padding: 0; }
    .stButton button { width: 100%; border-radius: 6px; }
    </style>
    """,
    unsafe_allow_html=True,
)


def api(method: str, path: str, **kwargs):
    try:
        response = requests.request(method, f"{API_URL}{path}", timeout=8, **kwargs)
        response.raise_for_status()
        return response.json()
    except Exception as exc:
        return {"error": str(exc)}


def ensure_backend_login() -> None:
    if st.session_state.get("backend_logged_in"):
        return
    if not AUTH_EMAIL or not AUTH_PASSWORD:
        return
    result = api("POST", "/login", json={"email": AUTH_EMAIL, "password": AUTH_PASSWORD})
    if not result.get("error"):
        st.session_state.backend_logged_in = True


def severity_order(status: str) -> int:
    return {"offline": 0, "degraded": 1, "online": 2}.get(status, 3)


if "auto_refresh" not in st.session_state:
    st.session_state.auto_refresh = True
if "backend_logged_in" not in st.session_state:
    st.session_state.backend_logged_in = False

ensure_backend_login()

if st.session_state.auto_refresh:
    st_autorefresh(interval=REFRESH_SECONDS * 1000, key="tower_dashboard_refresh")

status = api("GET", "/status")
logs = api("GET", "/logs?limit=40")
error = isinstance(status, dict) and "error" in status

sites = status.get("sites", []) if isinstance(status, dict) else []
latest = status.get("latest_readings", {}) if isinstance(status, dict) else {}
health = status.get("health", {}) if isinstance(status, dict) else {}
overrides = status.get("overrides", {}) if isinstance(status, dict) else {}
running = status.get("running", False) if isinstance(status, dict) else False
tick_count = status.get("tick_count", 0) if isinstance(status, dict) else 0
interval = status.get("interval_s", 15) if isinstance(status, dict) else 15

st.title("Smart Tower Monitoring Simulator")

readings = list(latest.values())
active_alerts = sum(int(row.get("alert_count", 0)) for row in readings)
avg_uptime = sum(float(row.get("uptime_pct", 0)) for row in readings) / len(readings) if readings else 0
generator_sites = sum(1 for row in readings if row.get("source") == "generator")
at_risk = sum(1 for row in readings if row.get("status") != "online" or float(row.get("diesel_level_pct", 100)) < 30)

c1, c2, c3, c4, c5, c6 = st.columns(6)
c1.metric("Engine", "On" if running and not error else "Off")
c2.metric("Sites", len(sites))
c3.metric("Avg uptime", f"{avg_uptime:.2f}%" if readings else "-")
c4.metric("Active alerts", active_alerts)
c5.metric("At risk", at_risk)
c6.metric("Generator", generator_sites)

if error:
    st.error(status["error"])
elif health.get("can_read_sites") is False or health.get("can_insert_readings") is False:
    st.warning(health.get("diagnosis", "Simulator is running without confirmed Supabase writes."))
else:
    st.caption(health.get("diagnosis", "Running."))

left, right = st.columns([2.4, 1])

with left:
    st.subheader("NOC Live View")
    if not sites:
        st.info("No sites loaded. Configure Supabase or use the seed action.")
    else:
        table_rows = []
        for site in sites:
            row = latest.get(site["id"], {})
            capacity = int(site.get("tenancy_capacity") or 0)
            tenancy = int(site.get("tenancy_count") or 0)
            uptime = float(row.get("uptime_pct", 0) or 0)
            table_rows.append({
                "Site": site.get("name"),
                "Region": site.get("region"),
                "Status": row.get("status", "warming"),
                "Uptime %": round(uptime, 3) if uptime else None,
                "Power": row.get("source", "-"),
                "Fuel %": row.get("diesel_level_pct", "-"),
                "Temp": row.get("temperature", "-"),
                "Door": "open" if row.get("door_open") else "closed",
                "Motion": "yes" if row.get("motion_detected") else "no",
                "Tenancy": f"{tenancy}/{capacity}",
                "Upsell": "yes" if capacity and tenancy / capacity < 0.65 and uptime >= 99.5 else "",
                "Scenario": overrides.get(site["id"], {}).get("type", ""),
            })
        table_rows.sort(key=lambda item: severity_order(str(item["Status"])))
        st.dataframe(table_rows, use_container_width=True, hide_index=True)

with right:
    st.subheader("Demo Controls")
    site_map = {site.get("name", site["id"]): site["id"] for site in sites}
    controls_disabled = bool(error or not site_map)
    if site_map:
        selected_name = st.selectbox("Site", list(site_map.keys()), label_visibility="collapsed")
        selected_id = site_map[selected_name]
        duration = st.number_input("Minutes", min_value=1, max_value=240, value=10, disabled=controls_disabled)
        b1, b2 = st.columns(2)
        if b1.button("Outage", disabled=controls_disabled):
            st.toast(api("POST", f"/outage/{selected_id}", json={"duration_minutes": duration}).get("message", "OK"))
        if b2.button("Intrusion", disabled=controls_disabled):
            st.toast(api("POST", f"/intrusion/{selected_id}", json={"duration_minutes": duration}).get("message", "OK"))
        b3, b4 = st.columns(2)
        if b3.button("High temp", disabled=controls_disabled):
            st.toast(api("POST", f"/high-temp/{selected_id}", json={"duration_minutes": duration}).get("message", "OK"))
        if b4.button("Fuel theft", disabled=controls_disabled):
            st.toast(api("POST", f"/fuel-theft/{selected_id}", json={"duration_minutes": duration}).get("message", "OK"))
        b5, b6 = st.columns(2)
        if b5.button("Refuel", disabled=controls_disabled):
            st.toast(api("POST", f"/refuel/{selected_id}").get("message", "OK"))
        if b6.button("Reset site", disabled=controls_disabled):
            st.toast(api("POST", f"/reset/{selected_id}").get("message", "OK"))
    if st.button("Reset all scenarios", disabled=controls_disabled):
        st.toast(api("POST", "/reset-all").get("message", "OK"))
    if st.button("Sync sites"):
        result = api("POST", "/refresh")
        st.toast(f"Synced {result.get('sites', 0)} sites" if not result.get("error") else result["error"])
        st.rerun()
    if st.button("Seed default sites"):
        result = api("POST", "/seed")
        st.toast(f"Inserted {result.get('inserted', 0)} sites" if not result.get("error") else result["error"])
        st.rerun()

st.subheader("Recent Activity")
if isinstance(logs, dict) and logs.get("error"):
    st.error(logs["error"])
elif not logs:
    st.caption("No events yet.")
else:
    activity = []
    for item in logs[:30]:
        activity.append({
            "Time": item.get("time", ""),
            "Type": item.get("event_type", ""),
            "Severity": item.get("severity", ""),
            "Message": item.get("message", ""),
        })
    st.dataframe(activity, use_container_width=True, hide_index=True)

with st.expander("Settings", expanded=False):
    st.session_state.auto_refresh = st.toggle(
        f"Auto-refresh every {REFRESH_SECONDS}s",
        value=st.session_state.auto_refresh,
    )
    cfg = status.get("config", {}) if isinstance(status, dict) else {}
    with st.form("config_form"):
        events = st.slider("Random event chance", 0.0, 0.9, float(cfg.get("event_chance", 0.08)), 0.01)
        sla = st.slider("SLA target", 90.0, 100.0, float(cfg.get("sla_target", 99.5)), 0.1)
        if st.form_submit_button("Apply"):
            result = api("POST", "/config", json={"event_chance": events, "sla_target": sla})
            if result.get("error"):
                st.error(result["error"])
            else:
                st.rerun()
