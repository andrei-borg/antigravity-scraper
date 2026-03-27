/**
 * js/storage.js
 * localStorage abstraction layer — Phase 2 ready (swap for Supabase calls)
 */

const DATA_VERSION = '2';  // bump this to force a cache reset

const STORAGE_KEYS = {
  SAVED_ARTICLES: 'scraperrr_saved',
  CACHED_ARTICLES: 'scraperrr_cache',
  LAST_FETCHED: 'scraperrr_last_fetched',
  DATA_VERSION: 'scraperrr_data_version',
};

const Storage = {
  // --- Saved Articles ---
  getSavedArticles() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.SAVED_ARTICLES)) || [];
    } catch {
      return [];
    }
  },

  saveArticle(id) {
    const saved = this.getSavedArticles();
    if (!saved.includes(id)) {
      saved.push(id);
      localStorage.setItem(STORAGE_KEYS.SAVED_ARTICLES, JSON.stringify(saved));
    }
  },

  unsaveArticle(id) {
    const saved = this.getSavedArticles().filter(s => s !== id);
    localStorage.setItem(STORAGE_KEYS.SAVED_ARTICLES, JSON.stringify(saved));
  },

  isSaved(id) {
    return this.getSavedArticles().includes(id);
  },

  // --- Article Cache ---
  getCachedArticles() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.CACHED_ARTICLES)) || null;
    } catch {
      return null;
    }
  },

  setCachedArticles(articles) {
    localStorage.setItem(STORAGE_KEYS.CACHED_ARTICLES, JSON.stringify(articles));
  },

  // --- Freshness ---
  getLastFetched() {
    const ts = localStorage.getItem(STORAGE_KEYS.LAST_FETCHED);
    return ts ? new Date(ts) : null;
  },

  setLastFetched(ts) {
    localStorage.setItem(STORAGE_KEYS.LAST_FETCHED, ts.toISOString());
  },

  isStale(hours = 24) {
    const last = this.getLastFetched();
    if (!last) return true;
    return (Date.now() - last.getTime()) > hours * 60 * 60 * 1000;
  },

  // --- Cache versioning (busts stale data on schema/scraper changes) ---
  checkAndBustCache() {
    const stored = localStorage.getItem(STORAGE_KEYS.DATA_VERSION);
    if (stored !== DATA_VERSION) {
      localStorage.removeItem(STORAGE_KEYS.CACHED_ARTICLES);
      localStorage.removeItem(STORAGE_KEYS.LAST_FETCHED);
      localStorage.setItem(STORAGE_KEYS.DATA_VERSION, DATA_VERSION);
      console.info(`[Scraperrr] Cache busted → version ${DATA_VERSION}`);
    }
  },
};
