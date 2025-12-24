/**
 * Gerenciamento de cache para conteúdo de ajuda
 * Cache em memória com TTL configurável
 */

class HelpCache {
  constructor(ttl = 3600000) {
    // TTL padrão: 1 hora (3600000ms)
    this.cache = new Map();
    this.ttl = ttl;
  }

  /**
   * Obtém item do cache
   * @param {string} key - Chave do cache (pageKey)
   * @returns {any|null} - Item do cache ou null se não existe/expirado
   */
  get(key) {
    const item = this.cache.get(key);
    
    if (!item) {
      return null;
    }

    // Verifica se expirou
    if (Date.now() > item.expiresAt) {
      this.cache.delete(key);
      return null;
    }

    return item.data;
  }

  /**
   * Armazena item no cache
   * @param {string} key - Chave do cache
   * @param {any} data - Dados a serem armazenados
   * @param {number} customTTL - TTL customizado (opcional)
   */
  set(key, data, customTTL = null) {
    const ttl = customTTL || this.ttl;
    const expiresAt = Date.now() + ttl;

    this.cache.set(key, {
      data,
      expiresAt,
      createdAt: Date.now(),
    });
  }

  /**
   * Remove item do cache
   * @param {string} key - Chave do cache
   */
  delete(key) {
    this.cache.delete(key);
  }

  /**
   * Limpa todo o cache
   */
  clear() {
    this.cache.clear();
  }

  /**
   * Remove itens expirados
   */
  cleanExpired() {
    const now = Date.now();
    for (const [key, item] of this.cache.entries()) {
      if (now > item.expiresAt) {
        this.cache.delete(key);
      }
    }
  }

  /**
   * Obtém estatísticas do cache
   */
  getStats() {
    this.cleanExpired();
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys()),
    };
  }

  /**
   * Verifica se uma chave existe e não expirou
   */
  has(key) {
    return this.get(key) !== null;
  }
}

// Instância singleton
let cacheInstance = null;

/**
 * Obtém instância do cache
 */
export const getHelpCache = (ttl) => {
  if (!cacheInstance) {
    cacheInstance = new HelpCache(ttl);
  }
  return cacheInstance;
};

/**
 * Reseta o cache (útil para testes)
 */
export const resetHelpCache = () => {
  cacheInstance = null;
};


