import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import HelpContext from './HelpContext';
import { getPageKeyFromRoute } from '../../utils/help/pageKeyMapper';

/**
 * Provider para sistema de ajuda contextual
 * Detecta automaticamente a página atual e gerencia estado do drawer
 */
const HelpProvider = ({ children, config = {} }) => {
  const location = useLocation();
  const [currentPageKey, setCurrentPageKey] = useState(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const prevPathnameRef = useRef(location.pathname);

  // Configurações padrão
  const autoDetect = config.autoDetect !== false;
  const closeOnRouteChange = config.closeOnRouteChange !== false;

  // Detecta pageKey da rota atual
  useEffect(() => {
    if (autoDetect) {
      const pageKey = getPageKeyFromRoute(location.pathname);
      setCurrentPageKey(pageKey);
    }
  }, [location.pathname, autoDetect]);

  // Fecha drawer ao mudar de rota
  useEffect(() => {
    if (closeOnRouteChange && prevPathnameRef.current !== location.pathname) {
      prevPathnameRef.current = location.pathname;
      if (isDrawerOpen) {
        setIsDrawerOpen(false);
      }
    }
  }, [location.pathname, closeOnRouteChange, isDrawerOpen]);

  // Callbacks estáveis (sem dependências de estado)
  const openDrawer = useCallback(() => {
    setIsDrawerOpen(true);
  }, []);

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  const toggleDrawer = useCallback(() => {
    setIsDrawerOpen(prev => !prev);
  }, []);

  // Valor do contexto - apenas valores essenciais
  const contextValue = useMemo(
    () => ({
      currentPageKey,
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      toggleDrawer,
    }),
    [currentPageKey, isDrawerOpen, openDrawer, closeDrawer, toggleDrawer]
  );

  return (
    <HelpContext.Provider value={contextValue}>
      {children}
    </HelpContext.Provider>
  );
};

export default HelpProvider;
