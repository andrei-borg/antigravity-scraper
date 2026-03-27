# Scraperrr — AI Intelligence Feed

> A dark-mode dashboard that scrapes the latest AI news from **Ben's Bites** and **The Rundown AI**, built with the [B.L.A.S.T. protocol](./gemini.md).

![Dashboard preview](./Design%20Guidelines/glaido.png)

---

## 🗂️ Project Structure

```
Scraperrr/
├── index.html          # Dashboard shell
├── css/style.css       # Brand design system (#BFF549 / dark mode)
├── js/
│   ├── app.js          # Core logic — fetch, render, filter, search, save
│   └── storage.js      # localStorage abstraction (Phase 2: Supabase)
├── tools/
│   ├── scrape_bensbites.py   # Ben's Bites RSS scraper
│   ├── scrape_rundown.py     # The Rundown AI HTML scraper
│   └── build_feed.py         # Orchestrator → data/articles.json
├── data/
│   └── articles.json   # Merged, deduplicated feed (source of truth)
├── architecture/       # B.L.A.S.T. SOPs
└── gemini.md           # Project constitution (schema, rules, invariants)
```

---

## 🚀 Quick Start

### 1. Install dependencies (conda env `scraper`)

```bash
conda create -n scraper python=3.11
conda activate scraper
pip install feedparser httpx beautifulsoup4 lxml
```

### 2. Run the scraper

```bash
conda run -n scraper python tools/build_feed.py
```

### 3. Serve the dashboard

```bash
conda run -n scraper python -m http.server 8080
# → Open http://localhost:8080
```

---

## ⏰ Automation (cron — daily at 7am)

```bash
# Add to crontab -e:
0 7 * * * conda run -n scraper python /path/to/Scraperrr/tools/build_feed.py
```

---

## 🔒 Security Notes

- No API keys required — all sources are public
- `.env` is gitignored (reserved for Phase 2 Supabase credentials)
- All user-facing output is HTML-escaped via `escapeHtml()` + `htmlDecode()`
- No HTTP server required; frontend reads static `data/articles.json`

---

## 🗺️ Roadmap

| Phase | Status |
|-------|--------|
| 1 — Blueprint | ✅ Done |
| 2 — Link (scrapers) | ✅ Done |
| 3 — Architect (dashboard) | ✅ Done |
| 4 — Stylize | ⏭️ Skipped |
| **5 — Trigger (deploy)** | 🟠 Active |
| 6 — Supabase integration | ⬜ Planned |

---

## 🏗️ Architecture

Built on the **A.N.T. 3-Layer** model:
- **Layer 1** (`architecture/`) — SOPs in Markdown
- **Layer 2** — Reasoning layer (B.L.A.S.T. protocol)
- **Layer 3** (`tools/`) — Deterministic Python scripts

Data flow: `scrapers → data/articles.json → browser fetch() → rendered cards`
