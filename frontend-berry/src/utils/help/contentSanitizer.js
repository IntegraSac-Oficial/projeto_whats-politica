/**
 * Sanitização de URLs para prevenir XSS
 */
export const sanitizeURL = (url) => {
  if (!url || typeof url !== 'string') return '';
  const lower = url.toLowerCase().trim();
  // eslint-disable-next-line no-script-url
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:')) {
    return '';
  }
  return url;
};
