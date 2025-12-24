/**
 * Mapeamento centralizado de rotas para pageKeys
 * Facilita manutenção e garante consistência
 */

// Mapeamento de rotas exatas
const EXACT_ROUTE_MAP = {
  '/': 'dashboard',
  '/tickets': 'tickets',
  '/connections': 'connections',
  '/contacts': 'contacts',
  '/queues': 'queues',
  '/users': 'users',
  '/settings': 'settings',
  '/reports': 'reports',
  '/quick-messages': 'quick-messages',
  '/tags': 'tags',
  '/messages-api': 'messages-api',
  '/helps': 'helps',
  '/files': 'files',
  '/moments': 'moments',
  '/kanban': 'kanban',
  '/prompts': 'prompts',
  '/allConnections': 'all-connections',
  '/flowbuilder': 'flowbuilder',
  '/schedules': 'schedules',
  '/queue-integration': 'queue-integration',
  '/announcements': 'announcements',
  '/contact-lists': 'contact-lists',
  '/campaigns': 'campaigns',
  '/todolist': 'todolist',
};

// Padrões de rotas dinâmicas (regex)
const DYNAMIC_ROUTE_PATTERNS = [
  { pattern: /^\/tickets\/.+$/, pageKey: 'tickets' },
  { pattern: /^\/flowbuilder\/.+$/, pageKey: 'flowbuilder' },
  { pattern: /^\/contact-lists\/.+$/, pageKey: 'contact-lists' },
  { pattern: /^\/campaign\/.+$/, pageKey: 'campaigns' },
  { pattern: /^\/contacts\/import$/, pageKey: 'contacts' },
];

/**
 * Converte uma rota (pathname) em pageKey
 * @param {string} pathname - Caminho da rota atual
 * @returns {string|null} - PageKey correspondente ou null se não encontrado
 */
export const getPageKeyFromRoute = (pathname) => {
  // Remove query strings e hash
  const cleanPath = pathname.split('?')[0].split('#')[0];

  // Verifica primeiro rotas exatas
  if (EXACT_ROUTE_MAP[cleanPath]) {
    return EXACT_ROUTE_MAP[cleanPath];
  }

  // Verifica padrões dinâmicos
  for (const { pattern, pageKey } of DYNAMIC_ROUTE_PATTERNS) {
    if (pattern.test(cleanPath)) {
      return pageKey;
    }
  }

  // Se não encontrou, retorna null (sem ajuda para essa página)
  return null;
};

/**
 * Lista todas as pageKeys disponíveis
 * Útil para validação e testes
 */
export const getAllPageKeys = () => {
  const exactKeys = Object.values(EXACT_ROUTE_MAP);
  const dynamicKeys = DYNAMIC_ROUTE_PATTERNS.map((p) => p.pageKey);
  return [...new Set([...exactKeys, ...dynamicKeys])];
};

/**
 * Verifica se uma pageKey é válida
 */
export const isValidPageKey = (pageKey) => {
  return getAllPageKeys().includes(pageKey);
};


