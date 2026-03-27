"""
tools/build_feed.py
Layer 3 — Orchestrator: merge all scrapers → data/articles.json
SOP: architecture/scraper_sop.md

Usage:
    python tools/build_feed.py
"""

import json
import sys
import os
import datetime
from datetime import timezone

# Allow running from project root
sys.path.insert(0, os.path.dirname(__file__))
from scrape_bensbites import scrape as scrape_bensbites
from scrape_rundown import scrape as scrape_rundown

OUTPUT_PATH = os.path.join(os.path.dirname(__file__), "..", "data", "articles.json")
WINDOW_HOURS = 48  # Fetch window; dashboard filters to 24h for display


def load_existing(path: str) -> dict:
    """Load existing articles.json to allow incremental merge."""
    if os.path.exists(path):
        with open(path, "r", encoding="utf-8") as f:
            try:
                return json.load(f)
            except json.JSONDecodeError:
                pass
    return {"fetched_at": None, "articles": []}


def build_feed():
    print("=" * 60)
    print("🔄  Building Scraperrr feed...")
    print("=" * 60)

    # --- Run scrapers ---
    print("\n[1/3] Scraping Ben's Bites...")
    bensbites_articles = scrape_bensbites(window_hours=WINDOW_HOURS)
    print(f"      ✅  {len(bensbites_articles)} articles fetched")

    print("\n[2/3] Scraping The Rundown AI...")
    rundown_articles = scrape_rundown(window_hours=WINDOW_HOURS)
    print(f"      ✅  {len(rundown_articles)} articles fetched")

    # --- Merge ---
    print("\n[3/3] Merging and deduplicating...")
    new_articles = bensbites_articles + rundown_articles

    existing = load_existing(OUTPUT_PATH)
    existing_ids = {a["id"] for a in existing.get("articles", [])}

    merged = list(existing.get("articles", []))
    added = 0
    for article in new_articles:
        if article["id"] not in existing_ids:
            merged.append(article)
            existing_ids.add(article["id"])
            added += 1

    # Sort: newest first
    def safe_date(a):
        try:
            return datetime.datetime.fromisoformat(a["published_at"])
        except Exception:
            return datetime.datetime.min.replace(tzinfo=timezone.utc)

    merged.sort(key=safe_date, reverse=True)

    # --- Write output ---
    os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
    payload = {
        "fetched_at": datetime.datetime.now(timezone.utc).isoformat(),
        "articles": merged,
    }
    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)

    print(f"\n✅  Done! {added} new articles added ({len(merged)} total)")
    print(f"📄  Output: {os.path.abspath(OUTPUT_PATH)}")
    print("=" * 60)


if __name__ == "__main__":
    build_feed()
