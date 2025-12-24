import { useContext } from 'react';
import HelpContext from '../../context/Help/HelpContext';

/**
 * Hook para acessar contexto de ajuda
 * @returns {object} - { currentPageKey, isDrawerOpen, openDrawer, closeDrawer, toggleDrawer }
 */
const useHelpDrawer = () => {
  const context = useContext(HelpContext);

  if (!context) {
    throw new Error('useHelpDrawer must be used within HelpProvider');
  }

  return context;
};

export default useHelpDrawer;
