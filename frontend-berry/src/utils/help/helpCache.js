/**
 * Cache em memória para conteúdo de ajuda com TTL
 */

class HelpCache {
  constructor(ttl = 3600000) {
    this.cache = new Map();
    this.ttl = ttl;
  }

  get(key) {
    const item = this.cache.get(key);
    if (!item) return null;
    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return null;
    }
    return item.data;
  }

  set(key, data, customTTL = null) {
    this.cache.set(key, {
      data,
      expiresAt: Date.now() + (customTTL || this.ttl),
    });
  }

  delete(key) {
    this.cache.delete(key);
  }

  clear() {
    this.cache.clear();
  }

  has(key) {
    return this.get(key) !== null;
  }
}

let cacheInstance = null;

export const getHelpCache = (ttl) => {
  if (!cacheInstance) {
    cacheInstance = new HelpCache(ttl);
  }
  return cacheInstance;
};

export const resetHelpCache = () => {
  cacheInstance = null;
};
