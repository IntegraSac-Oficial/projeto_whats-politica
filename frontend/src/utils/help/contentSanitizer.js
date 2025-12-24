/**
 * Sanitização de conteúdo HTML para prevenir XSS
 * Usa DOMPurify se disponível, caso contrário usa sanitização básica
 */

/**
 * Sanitiza HTML removendo tags e atributos perigosos
 * @param {string} html - HTML a ser sanitizado
 * @returns {string} - HTML sanitizado
 */
export const sanitizeHTML = (html) => {
  if (!html || typeof html !== 'string') {
    return '';
  }

  // Se DOMPurify estiver disponível, usa ele
  if (typeof window !== 'undefined' && window.DOMPurify) {
    return window.DOMPurify.sanitize(html, {
      ALLOWED_TAGS: ['p', 'br', 'strong', 'em', 'b', 'i', 'u', 'ul', 'ol', 'li', 'a', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'],
      ALLOWED_ATTR: ['href', 'target', 'rel'],
      ALLOW_DATA_ATTR: false,
    });
  }

  // Fallback: sanitização básica removendo scripts e eventos
  const div = document.createElement('div');
  div.textContent = html;
  return div.innerHTML;
};

/**
 * Sanitiza texto simples (remove HTML)
 */
export const sanitizeText = (text) => {
  if (!text || typeof text !== 'string') {
    return '';
  }

  const div = document.createElement('div');
  div.textContent = text;
  return div.textContent || div.innerText || '';
};

/**
 * Valida URL para prevenir javascript: e data: URLs
 */
export const sanitizeURL = (url) => {
  if (!url || typeof url !== 'string') {
    return '';
  }

  const lowerUrl = url.toLowerCase().trim();
  
  // Bloqueia URLs perigosas
  // eslint-disable-next-line no-script-url
  if (
    lowerUrl.startsWith('javascript:') ||
    lowerUrl.startsWith('data:') ||
    lowerUrl.startsWith('vbscript:') ||
    lowerUrl.startsWith('onload=') ||
    lowerUrl.startsWith('onerror=')
  ) {
    return '';
  }

  return url;
};

