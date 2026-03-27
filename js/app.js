/**
 * js/app.js
 * Scraperrr Dashboard — Core Logic
 */

const FEED_PATH = './data/articles.json';
const REFRESH_HOURS = 24;

// ── State ──────────────────────────────────────────────────────────────────
let allArticles = [];
let activeFilter = 'all';
let activeTab = 'feed';   // 'feed' | 'saved'
let searchQuery = '';

// ── Boot ───────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', async () => {
  Storage.checkAndBustCache();
  initUI();
  await loadArticles();
});

function initUI() {
  // Source filter buttons
  document.querySelectorAll('[data-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-filter]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilter = btn.dataset.filter;
      renderGrid();
    });
  });

  // Tab buttons
  document.querySelectorAll('[data-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-tab]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeTab = btn.dataset.tab;
      renderGrid();
    });
  });

  // Search
  const searchInput = document.getElementById('search-input');
  if (searchInput) {
    searchInput.addEventListener('input', e => {
      searchQuery = e.target.value.toLowerCase().trim();
      renderGrid();
    });
  }

  // Refresh button
  const refreshBtn = document.getElementById('refresh-btn');
  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => forceRefresh());
  }
}

// ── Data Loading ───────────────────────────────────────────────────────────
async function loadArticles() {
  showSkeletons();

  try {
    const response = await fetch(FEED_PATH + '?t=' + Date.now(), { cache: 'no-store' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();

    // Merge with cached articles to preserve history
    const cached = Storage.getCachedArticles() || [];
    const cachedIds = new Set(cached.map(a => a.id));

    let merged = [...cached];
    let newCount = 0;
    for (const article of (data.articles || [])) {
      if (!cachedIds.has(article.id)) {
        merged.push(article);
        newCount++;
      }
    }

    // Sort: newest first
    merged.sort((a, b) => new Date(b.published_at) - new Date(a.published_at));

    allArticles = merged;
    Storage.setCachedArticles(merged);
    Storage.setLastFetched(new Date());

    updateMeta(data.fetched_at, newCount);
    renderGrid();
  } catch (err) {
    console.warn('Could not fetch fresh feed, falling back to cache:', err);
    const cached = Storage.getCachedArticles();
    if (cached && cached.length > 0) {
      allArticles = cached;
      updateMeta(null, 0);
      renderGrid();
    } else {
      showError('Could not load articles. Run the scraper first:\n python tools/build_feed.py');
    }
  }
}

async function forceRefresh() {
  const btn = document.getElementById('refresh-btn');
  if (btn) {
    btn.classList.add('spinning');
    btn.disabled = true;
  }
  await loadArticles();
  if (btn) {
    btn.classList.remove('spinning');
    btn.disabled = false;
  }
}

// ── Filtering ──────────────────────────────────────────────────────────────
function getFilteredArticles() {
  let articles = allArticles;

  // Tab: saved vs feed
  if (activeTab === 'saved') {
    const savedIds = new Set(Storage.getSavedArticles());
    articles = articles.filter(a => savedIds.has(a.id));
  }

  // Source filter
  if (activeFilter !== 'all') {
    articles = articles.filter(a => a.source === activeFilter);
  }

  // Search
  if (searchQuery) {
    articles = articles.filter(a =>
      a.title.toLowerCase().includes(searchQuery) ||
      (a.summary || '').toLowerCase().includes(searchQuery) ||
      a.source.toLowerCase().includes(searchQuery)
    );
  }

  return articles;
}

// ── Rendering ──────────────────────────────────────────────────────────────
function renderGrid() {
  const grid = document.getElementById('article-grid');
  const emptyState = document.getElementById('empty-state');
  if (!grid) return;

  const articles = getFilteredArticles();

  if (articles.length === 0) {
    grid.innerHTML = '';
    emptyState.style.display = 'flex';
    return;
  }

  emptyState.style.display = 'none';

  const savedIds = new Set(Storage.getSavedArticles());

  grid.innerHTML = articles.map((article, i) => `
    <article class="card" style="--delay:${i * 40}ms" data-id="${article.id}">
      ${article.image_url ? `
        <div class="card-image">
          <img src="${escapeHtml(article.image_url)}" 
               alt="${escapeHtml(article.title)}"
               onerror="this.parentElement.style.display='none'">
        </div>` : `<div class="card-image card-image--empty">
          <span class="source-icon-large">${escapeHtml(article.source_icon || '📰')}</span>
        </div>`
      }
      <div class="card-body">
        <div class="card-meta">
          <span class="source-badge source-badge--${slugify(article.source)}">
            <span class="source-dot"></span>
            ${escapeHtml(article.source)}
          </span>
          <time class="card-time" datetime="${escapeHtml(article.published_at)}">
            ${formatRelativeTime(article.published_at)}
          </time>
        </div>
        <h2 class="card-title">
          <a href="${escapeHtml(article.url)}" target="_blank" rel="noopener">
            ${escapeHtml(htmlDecode(article.title))}
          </a>
        </h2>
        ${article.summary ? `<p class="card-summary">${escapeHtml(htmlDecode(article.summary))}</p>` : ''}
        <div class="card-footer">
          <a href="${escapeHtml(article.url)}" target="_blank" rel="noopener" class="btn-read">
            Read article <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 10L10 2M10 2H4M10 2V8" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </a>
          <button class="btn-save ${savedIds.has(article.id) ? 'saved' : ''}" 
                  onclick="toggleSave('${article.id}', this)"
                  aria-label="${savedIds.has(article.id) ? 'Unsave' : 'Save'} article"
                  title="${savedIds.has(article.id) ? 'Saved' : 'Save for later'}">
            <svg class="icon-bookmark" width="18" height="18" viewBox="0 0 24 24" fill="${savedIds.has(article.id) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
              <path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2z"/>
            </svg>
          </button>
        </div>
      </div>
    </article>
  `).join('');

  // Animate in
  requestAnimationFrame(() => {
    grid.querySelectorAll('.card').forEach(card => card.classList.add('card--visible'));
  });
}

// ── Save/Unsave ────────────────────────────────────────────────────────────
function toggleSave(id, btn) {
  const isSaved = Storage.isSaved(id);
  if (isSaved) {
    Storage.unsaveArticle(id);
    btn.classList.remove('saved');
    btn.querySelector('.icon-bookmark').setAttribute('fill', 'none');
    btn.title = 'Save for later';
    btn.setAttribute('aria-label', 'Save article');
  } else {
    Storage.saveArticle(id);
    btn.classList.add('saved');
    btn.querySelector('.icon-bookmark').setAttribute('fill', 'currentColor');
    btn.title = 'Saved';
    btn.setAttribute('aria-label', 'Unsave article');
    // Pulse animation
    btn.classList.add('save-pulse');
    setTimeout(() => btn.classList.remove('save-pulse'), 400);
  }

  // Update saved count badge
  updateSavedBadge();

  // If we're on the saved tab, re-render
  if (activeTab === 'saved') renderGrid();
}

// ── UI Helpers ─────────────────────────────────────────────────────────────
function showSkeletons(count = 6) {
  const grid = document.getElementById('article-grid');
  const emptyState = document.getElementById('empty-state');
  if (!grid) return;
  emptyState.style.display = 'none';
  grid.innerHTML = Array.from({ length: count }).map(() => `
    <div class="card card--skeleton">
      <div class="skeleton skeleton-image"></div>
      <div class="card-body">
        <div class="skeleton skeleton-meta"></div>
        <div class="skeleton skeleton-title"></div>
        <div class="skeleton skeleton-title" style="width:70%"></div>
        <div class="skeleton skeleton-text"></div>
        <div class="skeleton skeleton-text" style="width:80%"></div>
      </div>
    </div>
  `).join('');
}

function showError(msg) {
  const grid = document.getElementById('article-grid');
  if (!grid) return;
  grid.innerHTML = `
    <div class="error-state">
      <div class="error-icon">⚠️</div>
      <pre class="error-msg">${escapeHtml(msg)}</pre>
    </div>
  `;
}

function updateMeta(fetchedAt, newCount) {
  const el = document.getElementById('last-updated');
  if (el) {
    if (fetchedAt) {
      const d = new Date(fetchedAt);
      el.textContent = formatRelativeTime(d.toISOString());
      el.title = d.toLocaleString();
    } else {
      el.textContent = 'from cache';
    }
  }

  const badge = document.getElementById('new-badge');
  if (badge) {
    if (newCount > 0) {
      badge.textContent = `+${newCount} new`;
      badge.style.display = 'inline-flex';
    } else {
      badge.style.display = 'none';
    }
  }

  updateSavedBadge();
  updateArticleCount();
}

function updateSavedBadge() {
  const badge = document.getElementById('saved-count');
  const count = Storage.getSavedArticles().length;
  if (badge) {
    badge.textContent = count;
    badge.style.display = count > 0 ? 'inline-flex' : 'none';
  }
}

function updateArticleCount() {
  const el = document.getElementById('article-count');
  if (el) el.textContent = allArticles.length;
}

// ── Utils ──────────────────────────────────────────────────────────────────
function htmlDecode(str) {
  if (!str) return '';
  const txt = document.createElement('textarea');
  txt.innerHTML = str;
  return txt.value;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function slugify(str) {
  return str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
}

function formatRelativeTime(isoString) {
  try {
    const date = new Date(isoString);
    const now = Date.now();
    const diff = now - date.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days === 1) return 'yesterday';
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}
