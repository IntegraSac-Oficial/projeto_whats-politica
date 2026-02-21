import { createContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { getPageKeyFromRoute } from 'utils/help/pageKeyMapper';

const HelpContext = createContext(null);

// ==============================|| HELP PROVIDER ||============================== //

export const HelpProvider = ({ children }) => {
  const location = useLocation();
  const [currentPageKey, setCurrentPageKey] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const prevPathnameRef = useRef(location.pathname);

  // Detecta pageKey da rota atual
  useEffect(() => {
    const pageKey = getPageKeyFromRoute(location.pathname);
    setCurrentPageKey(pageKey);
  }, [location.pathname]);

  // Fecha drawer ao mudar de rota
  useEffect(() => {
    if (prevPathnameRef.current !== location.pathname) {
      prevPathnameRef.current = location.pathname;
      if (isDrawerOpen) setIsDrawerOpen(false);
    }
  }, [location.pathname, isDrawerOpen]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => setIsDrawerOpen((prev) => !prev), []);

  const value = useMemo(
    () => ({ currentPageKey, isDrawerOpen, openDrawer, closeDrawer, toggleDrawer }),
    [currentPageKey, isDrawerOpen, openDrawer, closeDrawer, toggleDrawer]
  );

  return <HelpContext.Provider value={value}>{children}</HelpContext.Provider>;
};

export default HelpContext;
