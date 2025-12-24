import { createContext } from 'react';

/**
 * Contexto para gerenciar estado global do sistema de ajuda
 */
const HelpContext = createContext({
  currentPageKey: null,
  isDrawerOpen: false,
  openDrawer: () => {},
  closeDrawer: () => {},
  toggleDrawer: () => {},
});

export default HelpContext;
