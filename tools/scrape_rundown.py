"""
tools/scrape_rundown.py
Layer 3 — Deterministic scraper for The Rundown AI (HTML)
SOP: architecture/scraper_sop.md
"""

import hashlib
import datetime
import re
from datetime import timezone, timedelta
from urllib.request import urlopen, Request
from urllib.error import URLError
from html.parser import HTMLParser

BASE_URL = "https://therundown.ai"
SOURCE_NAME = "The Rundown AI"
SOURCE_ICON = "⚡"
WINDOW_HOURS = 48


def _sha256_id(url: str) -> str:
    return hashlib.sha256(url.encode()).hexdigest()


def _fetch_html(url: str) -> str:
    """Fetch HTML with a browser-like user-agent."""
    req = Request(url, headers={
        "User-Agent": (
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/122.0.0.0 Safari/537.36"
        ),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
    })
    try:
        with urlopen(req, timeout=15) as resp:
            return resp.read().decode("utf-8", errors="replace")
    except URLError as e:
        print(f"[Rundown] Fetch error: {e}")
        return ""


def _strip_tags(html: str) -> str:
    return re.sub(r"<[^>]+>", " ", html).strip()


def _clean_text(text: str, max_len: int = 400) -> str:
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) > max_len:
        return text[:max_len] + "…"
    return text


def _parse_articles(html: str, window_hours: int) -> list[dict]:
    """
    Parse article cards from therundown.ai homepage using BeautifulSoup.
    Targets <a href="/p/slug"> anchors that represent full article cards.
    """
    from bs4 import BeautifulSoup
    import html as html_lib

    soup = BeautifulSoup(html, "lxml")
    articles = []
    seen_slugs = set()

    # All anchor tags that link to article pages (/p/<slug>)
    for a_tag in soup.find_all("a", href=re.compile(r"^/p/")):
        slug = a_tag["href"]
        if slug in seen_slugs:
            continue
        seen_slugs.add(slug)

        # ── Title: first heading inside the card ──────────────────────────
        heading = a_tag.find(re.compile(r"^h[1-6]$"))
        if heading:
            title = html_lib.unescape(heading.get_text(" ", strip=True))
        else:
            # Fall back to all text, trimmed to first sentence
            all_text = a_tag.get_text(" ", strip=True)
            title = html_lib.unescape(all_text[:120])

        title = _clean_text(title, 120)
        if not title or len(title) < 10:
            continue

        # ── Summary: <p> tags inside the card ────────────────────────────
        paras = a_tag.find_all("p")
        if paras:
            summary = " ".join(
                html_lib.unescape(p.get_text(" ", strip=True)) for p in paras
            )
        else:
            # Fall back: all text minus the title
            all_text = a_tag.get_text(" ", strip=True)
            summary = html_lib.unescape(
                all_text.replace(title, "", 1).strip()
            )
        summary = _clean_text(summary, 400)
        # Skip if summary is still clearly HTML
        if "<div" in summary or "<span" in summary:
            summary = ""

        # ── Image ─────────────────────────────────────────────────────────
        img_tag = a_tag.find("img")
        image_url = None
        if img_tag:
            src = img_tag.get("src") or img_tag.get("data-src", "")
            if src and not src.endswith(".svg") and "icon" not in src.lower():
                image_url = src

        article_url = BASE_URL + slug
        pub_dt = datetime.datetime.now(timezone.utc)

        articles.append({
            "id": _sha256_id(article_url),
            "source": SOURCE_NAME,
            "source_icon": SOURCE_ICON,
            "title": title,
            "summary": summary,
            "url": article_url,
            "image_url": image_url,
            "published_at": pub_dt.isoformat(),
            "tags": [],
        })

        if len(articles) >= 5:
            break

    return articles


def scrape(window_hours: int = WINDOW_HOURS) -> list[dict]:
    """Fetch and return normalized articles from The Rundown AI."""
    html = _fetch_html(BASE_URL)
    if not html:
        return []
    articles = _parse_articles(html, window_hours)
    return articles


if __name__ == "__main__":
    import json
    results = scrape()
    print(f"[The Rundown AI] Fetched {len(results)} articles")
    print(json.dumps(results, indent=2, ensure_ascii=False))
