import React, { useState, useEffect } from 'react';
import {
  Fab,
  makeStyles,
  Tooltip,
} from '@material-ui/core';
import { HelpOutline as HelpIcon } from '@material-ui/icons';
import { useHelpDrawer, useHelpContent } from '../../hooks/useHelp';
import api from '../../services/api';
import { getHelpCache } from '../../utils/help/helpCache';

const useStyles = makeStyles((theme) => ({
  fab: {
    position: 'fixed',
    bottom: theme.spacing(2),
    right: theme.spacing(2),
    zIndex: 1000,
    width: 40,
    height: 40,
    minHeight: 40,
    backgroundColor: theme.palette.primary.main,
    color: 'white',
    boxShadow: theme.shadows[4],
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      backgroundColor: theme.palette.primary.dark,
      transform: 'scale(1.08)',
      boxShadow: theme.shadows[8],
    },
    '&:active': {
      transform: 'scale(0.92)',
    },
    [theme.breakpoints.down('sm')]: {
      bottom: theme.spacing(1.5),
      right: theme.spacing(1.5),
      width: 36,
      height: 36,
      minHeight: 36,
    },
  },
  fabOpen: {
    backgroundColor: theme.palette.primary.dark,
  },
  icon: {
    fontSize: 20,
    transition: 'transform 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    [theme.breakpoints.down('sm')]: {
      fontSize: 18,
    },
  },
}));

/**
 * Verifica se há conteúdo disponível para uma pageKey
 */
const checkHasContent = async (pageKey) => {
  if (!pageKey) {
    return false;
  }

  const cache = getHelpCache();
  const cached = cache.get(pageKey);

  // Se tem cache com dados válidos (não null), verifica se tem conteúdo
  if (cached && cached !== null) {
    const hasContent = !!(
      (cached.contentBlocks && cached.contentBlocks.length > 0) ||
      cached.textContent ||
      cached.imageUrl ||
      cached.video ||
      (cached.textItems && cached.textItems.length > 0) ||
      (cached.imageItems && cached.imageItems.length > 0) ||
      (cached.videoItems && cached.videoItems.length > 0)
    );
    return hasContent;
  }

  // Se não tem cache válido (null ou undefined), faz requisição para verificar
  try {
    const { data } = await api.request({
      url: `/helps/contextual/${pageKey}`,
      method: 'GET',
    });

    const hasData = !!(
      data && (
        (data.contentBlocks && data.contentBlocks.length > 0) ||
        data.textContent ||
        data.imageUrl ||
        data.video ||
        (data.textItems && data.textItems.length > 0) ||
        (data.imageItems && data.imageItems.length > 0) ||
        (data.videoItems && data.videoItems.length > 0)
      )
    );

    // Armazena no cache apenas se tiver dados
    if (hasData) {
      cache.set(pageKey, data);
    }

    return hasData;
  } catch (err) {
    // 404 = sem conteúdo - não armazena null no cache para permitir verificação futura
    if (err.response?.status === 404) {
      return false;
    }
    // Outros erros: não mostra botão
    return false;
  }
};

/**
 * Botão flutuante (FAB) para abrir ajuda contextual
 * Só aparece se houver conteúdo disponível para a página atual
 */
const HelpButton = () => {
  const classes = useStyles();
  const { currentPageKey, isDrawerOpen, toggleDrawer, openDrawer } = useHelpDrawer();
  const { fetchContent } = useHelpContent(currentPageKey);
  const [shouldShow, setShouldShow] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  // Limpa cache quando ajuda é criada/atualizada
  useEffect(() => {
    const handleHelpChanged = (event) => {
      const { action, data } = event.detail || {};
      // Se foi criado/atualizado um help contextual, limpa o cache dessa pageKey
      if (action === 'save' || action === 'update') {
        if (data?.helpType === 'contextual' && data?.pageKey) {
          const cache = getHelpCache();
          cache.delete(data.pageKey);
          // Se é a página atual, verifica novamente
          if (currentPageKey === data.pageKey) {
            checkHasContent(data.pageKey)
              .then((hasContent) => {
                setShouldShow(hasContent);
              })
              .catch(() => {
                setShouldShow(false);
              });
          }
        }
      }
    };

    document.addEventListener('helps:changed', handleHelpChanged);
    return () => document.removeEventListener('helps:changed', handleHelpChanged);
  }, [currentPageKey]);

  // Verifica se deve mostrar o botão quando muda a página
  useEffect(() => {
    if (!currentPageKey) {
      setShouldShow(false);
      return;
    }

    setIsChecking(true);
    checkHasContent(currentPageKey)
      .then((hasContent) => {
        setShouldShow(hasContent);
      })
      .catch(() => {
        setShouldShow(false);
      })
      .finally(() => {
        setIsChecking(false);
      });
  }, [currentPageKey]);

  // Não renderiza se não deve mostrar ou está verificando
  if (!shouldShow || isChecking) {
    return null;
  }

  const handleClick = () => {
    if (!isDrawerOpen) {
      // Carrega conteúdo quando abre (se não estiver no cache)
      fetchContent();
      openDrawer();
    } else {
      toggleDrawer();
    }
  };

  return (
    <Tooltip title={isDrawerOpen ? 'Fechar ajuda' : 'Abrir ajuda da página'} arrow>
      <Fab
        className={`${classes.fab} ${isDrawerOpen ? classes.fabOpen : ''}`}
        onClick={handleClick}
        aria-label={isDrawerOpen ? 'Fechar ajuda' : 'Abrir ajuda'}
        disableRipple
      >
        <HelpIcon className={classes.icon} />
      </Fab>
    </Tooltip>
  );
};

export default HelpButton;
