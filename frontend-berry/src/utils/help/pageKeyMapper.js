/**
 * Mapeamento de rotas Berry para pageKeys do sistema de ajuda
 * As rotas Berry usam prefixo /helpchat/ - mapeamos para as mesmas pageKeys do backend
 */

const EXACT_ROUTE_MAP = {
  '/helpchat/dashboard': 'dashboard',
  '/helpchat/tickets': 'tickets',
  '/helpchat/connections': 'connections',
  '/helpchat/contacts': 'contacts',
  '/helpchat/queues': 'queues',
  '/helpchat/users': 'users',
  '/helpchat/settings': 'settings',
  '/helpchat/quick-replies': 'quick-messages',
  '/helpchat/tags': 'tags',
  '/helpchat/helps': 'helps',
  '/helpchat/files': 'files',
  '/helpchat/kanban': 'kanban',
  '/helpchat/prompts': 'prompts',
  '/helpchat/flowbuilder': 'flowbuilder',
  '/helpchat/schedules': 'schedules',
  '/helpchat/announcements': 'announcements',
  '/helpchat/contact-lists': 'contact-lists',
  '/helpchat/campaigns': 'campaigns',
  '/helpchat/campaigns-config': 'campaigns',
  '/helpchat/catalog': 'catalog',
  '/helpchat/orders': 'orders',
  '/helpchat/pipeline': 'pipeline',
  '/helpchat/integrations': 'integrations',
  '/helpchat/whitelabel': 'whitelabel',
  '/helpchat/subscription': 'subscription',
};

const DYNAMIC_ROUTE_PATTERNS = [
  { pattern: /^\/helpchat\/tickets\/.+$/, pageKey: 'tickets' },
  { pattern: /^\/helpchat\/flowbuilder\/.+$/, pageKey: 'flowbuilder' },
  { pattern: /^\/helpchat\/contact-lists\/.+$/, pageKey: 'contact-lists' },
  { pattern: /^\/helpchat\/campaign\/.+$/, pageKey: 'campaigns' },
];

/**
 * Converte pathname Berry em pageKey
 */
export const getPageKeyFromRoute = (pathname) => {
  const cleanPath = pathname.split('?')[0].split('#')[0];

  if (EXACT_ROUTE_MAP[cleanPath]) {
    return EXACT_ROUTE_MAP[cleanPath];
  }

  for (const { pattern, pageKey } of DYNAMIC_ROUTE_PATTERNS) {
    if (pattern.test(cleanPath)) {
      return pageKey;
    }
  }

  return null;
};

export const getAllPageKeys = () => {
  const exactKeys = Object.values(EXACT_ROUTE_MAP);
  const dynamicKeys = DYNAMIC_ROUTE_PATTERNS.map((p) => p.pageKey);
  return [...new Set([...exactKeys, ...dynamicKeys])];
};
