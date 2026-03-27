"""
tools/scrape_bensbites.py
Layer 3 — Deterministic scraper for Ben's Bites (Substack RSS)
SOP: architecture/scraper_sop.md
"""

import feedparser
import hashlib
import datetime
import html as html_lib
from datetime import timezone, timedelta

FEED_URL = "https://bensbites.substack.com/feed/"
SOURCE_NAME = "Ben's Bites"
SOURCE_ICON = "🤖"
WINDOW_HOURS = 48  # fetch window — dashboard filters to 24h display


def _sha256_id(url: str) -> str:
    return hashlib.sha256(url.encode()).hexdigest()


def _parse_date(entry) -> datetime.datetime | None:
    """Parse published date from feed entry, return UTC-aware datetime."""
    for attr in ("published_parsed", "updated_parsed"):
        t = getattr(entry, attr, None)
        if t:
            return datetime.datetime(*t[:6], tzinfo=timezone.utc)
    return None


def _extract_image(entry) -> str | None:
    """Try to extract a thumbnail/image from the entry."""
    # Check media_thumbnail (common in Substack)
    media = getattr(entry, "media_thumbnail", None)
    if media and isinstance(media, list):
        return media[0].get("url")
    # Check enclosures
    enclosures = getattr(entry, "enclosures", [])
    for enc in enclosures:
        if enc.get("type", "").startswith("image"):
            return enc.get("href")
    # Try to find first <img> in summary
    summary = getattr(entry, "summary", "") or ""
    if "<img" in summary:
        import re
        match = re.search(r'<img[^>]+src=["\']([^"\']+)["\']', summary)
        if match:
            return match.group(1)
    return None


def _clean_summary(entry) -> str:
    """Extract plain-text summary (strip HTML tags)."""
    import re
    raw = getattr(entry, "summary", "") or ""
    text = re.sub(r"<[^>]+>", "", raw)
    text = text.strip()[:400]
    return text + ("…" if len(raw) > 400 else "")


def scrape(window_hours: int = WINDOW_HOURS) -> list[dict]:
    """Fetch and return normalized articles from Ben's Bites RSS."""
    feed = feedparser.parse(FEED_URL)
    cutoff = datetime.datetime.now(timezone.utc) - timedelta(hours=window_hours)
    articles = []

    for entry in feed.entries:
        pub_dt = _parse_date(entry)
        if pub_dt is None or pub_dt < cutoff:
            continue

        url = entry.get("link", "")
        if not url:
            continue

        articles.append({
            "id": _sha256_id(url),
            "source": SOURCE_NAME,
            "source_icon": SOURCE_ICON,
            "title": entry.get("title", "Untitled").strip(),
            "summary": _clean_summary(entry),
            "url": url,
            "image_url": _extract_image(entry),
            "published_at": pub_dt.isoformat(),
            "tags": [t.get("term", "") for t in getattr(entry, "tags", [])],
        })

    return articles


if __name__ == "__main__":
    import json
    results = scrape()
    print(f"[Ben's Bites] Fetched {len(results)} articles")
    print(json.dumps(results, indent=2, ensure_ascii=False))
