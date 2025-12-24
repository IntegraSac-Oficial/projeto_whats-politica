import React, { useState, useEffect, useRef, useCallback } from 'react';
import { HelpCircle } from 'lucide-react';
import IconButtonWithTooltip from '../ui/IconButtonWithTooltip';
import { useHelpDrawer } from '../../hooks/useHelp';
import api from '../../services/api';
import { getHelpCache } from '../../utils/help/helpCache';

/**
 * Botão de ajuda na navbar
 * Só aparece se houver conteúdo disponível para a página atual
 */
const HelpNavButton = () => {
  const { currentPageKey, isDrawerOpen, toggleDrawer } = useHelpDrawer();
  const [shouldShow, setShouldShow] = useState(false);
  const abortControllerRef = useRef(null);
  const lastCheckedKeyRef = useRef(null);

  // Verifica se há conteúdo quando a página muda
  useEffect(() => {
    if (!currentPageKey) {
      setShouldShow(false);
      return;
    }

    // Evita verificar a mesma página múltiplas vezes
    if (lastCheckedKeyRef.current === currentPageKey) {
      return;
    }
    lastCheckedKeyRef.current = currentPageKey;

    // Cancela requisição anterior
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    // Verifica cache primeiro
    const cache = getHelpCache();
    const cached = cache.get(currentPageKey);

    if (cached !== null && cached !== undefined) {
      const hasContent = !!(
        (cached.contentBlocks && cached.contentBlocks.length > 0) ||
        cached.textContent ||
        cached.imageUrl ||
        cached.video
      );
      setShouldShow(hasContent);
      return;
    }

    // Busca da API
    api.request({
      url: `/helps/contextual/${currentPageKey}`,
      method: 'GET',
      signal: abortControllerRef.current.signal,
    })
      .then(({ data }) => {
        const hasContent = !!(
          data && (
            (data.contentBlocks && data.contentBlocks.length > 0) ||
            data.textContent ||
            data.imageUrl ||
            data.video
          )
        );

        // Armazena no cache
        if (hasContent) {
          cache.set(currentPageKey, data);
        }

        setShouldShow(hasContent);
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          setShouldShow(false);
        }
      });

    // Cleanup
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [currentPageKey]);

  // Handler estável
  const handleClick = useCallback(() => {
    toggleDrawer();
  }, [toggleDrawer]);

  // Não renderiza se não deve mostrar
  if (!shouldShow) {
    return null;
  }

  return (
    <IconButtonWithTooltip
      icon={HelpCircle}
      tooltip={isDrawerOpen ? 'Fechar ajuda' : 'Ajuda da página'}
      onClick={handleClick}
      aria-label={isDrawerOpen ? 'Fechar ajuda' : 'Abrir ajuda'}
      isSelected={isDrawerOpen}
    />
  );
};

export default HelpNavButton;
