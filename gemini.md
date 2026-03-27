# 📜 gemini.md — Project Constitution
> **Status:** 🟡 BLUEPRINT DRAFTED — AWAITING USER APPROVAL
> **Last Updated:** 2026-03-25T23:46:25+01:00
> **Protocol:** B.L.A.S.T. | Architecture: A.N.T. 3-Layer

---

## 🏛️ Section 1: Behavioral Rules (Law)

| Rule | Description |
|------|-------------|
| DATA-FIRST | No Tool is coded until the Data Schema below is confirmed |
| SELF-ANNEAL | On error: Read → Patch → Test → Update Architecture SOP |
| SOP-FIRST | If logic changes, update `architecture/` SOP BEFORE touching `tools/` |
| NO-GUESS | Never guess at business logic. Ask the user. |
| EPHEMERAL | All intermediate files go to `.tmp/` — never to cloud destinations |
| PAYLOAD-IS-LAW | A project is only "Complete" when the payload reaches its cloud destination |

---

## 🧬 Section 2: Data Schema

> ✅ **CONFIRMED** — Locked after Discovery Q&A on 2026-03-26.

### 2.1 Raw Input Shape

| Source | Method | URL |
|--------|--------|-----|
| Ben's Bites | RSS/XML feed | `https://bensbites.substack.com/feed/` |
| The Rundown AI | HTML scrape | `https://therundown.ai` |

### 2.2 Processed Output Shape (The Payload)
```json
// data/articles.json
{
  "fetched_at": "2026-03-26T00:00:00+01:00",
  "articles": [
    {
      "id": "sha256-url-hash",
      "source": "Ben's Bites",
      "source_icon": "🤖",
      "title": "GPT-5 drops today",
      "summary": "OpenAI released...",
      "url": "https://...",
      "image_url": "https://...",
      "published_at": "2026-03-26T08:00:00+01:00",
      "tags": []
    }
  ]
}
```

---

## 🔗 Section 3: Integrations & Credentials

| Service | Status | Env Variable | Notes |
|---------|--------|-------------|-------|
| Ben's Bites (Substack RSS) | ✅ No key needed | — | Public RSS feed |
| The Rundown AI (HTML scrape) | ✅ No key needed | — | Public website |
| Supabase | ⏳ Phase 2 | `SUPABASE_URL`, `SUPABASE_ANON_KEY` | Backend persistence |

---

## 🏗️ Section 4: Architectural Invariants

> ✅ **LOCKED** after Blueprint approval.

- Layer 1 (`architecture/`): SOPs in Markdown — the "how-to"
- Layer 2 (Navigation): Reasoning + routing between SOPs and Tools
- Layer 3 (`tools/`): Deterministic Python scripts — atomic and testable
- **No server required in Phase 1** — static HTML/JS frontend reads `data/articles.json`
- **Persistence:** `localStorage` in Phase 1; Supabase in Phase 2
- **Dedup rule:** Articles are uniquely identified by SHA-256 hash of their URL
- **24h rule:** Only articles published within the last 24h are included in the feed

---

## 📋 Section 5: Maintenance Log

| Date | Change | Author |
|------|--------|--------|
| 2026-03-25 | Project constitution initialized | System Pilot |
| 2026-03-26 | Discovery Q&A completed; data schema locked | System Pilot |
| 2026-03-26 | Blueprint drafted; integrations confirmed (no API keys needed) | System Pilot |
