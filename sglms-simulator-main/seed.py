"""Seed the default Zambia tower sites into Supabase."""
from __future__ import annotations

import os

from dotenv import load_dotenv
from supabase import create_client

from zambian_profile import DEFAULT_SITES

load_dotenv()


def main() -> None:
    url = os.environ.get("SUPABASE_URL")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY") or os.environ.get("SUPABASE_ANON_KEY")
    if not url or not key or key.startswith("your_"):
        raise SystemExit("Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY before seeding.")

    sb = create_client(url, key)
    existing = sb.table("sites").select("name").execute().data or []
    existing_names = {row["name"] for row in existing}
    rows = [site for site in DEFAULT_SITES if site["name"] not in existing_names]
    if rows:
        sb.table("sites").insert(rows).execute()
    print(f"Inserted {len(rows)} new sites. Existing sites skipped: {len(existing_names)}.")


if __name__ == "__main__":
    main()
