import React, { useEffect, useRef } from 'react';
import {
  Drawer,
  Box,
  Typography,
  IconButton,
  makeStyles,
} from '@material-ui/core';
import { Close as CloseIcon } from '@material-ui/icons';
import HelpContent from './HelpContent';
import HelpContentSkeleton from './HelpContentSkeleton';
import { useHelpDrawer } from '../../hooks/useHelp';
import useHelpContent from '../../hooks/useHelp/useHelpContent';

const DRAWER_WIDTH = 380;

const useStyles = makeStyles((theme) => ({
  drawer: {
    '& .MuiDrawer-paper': {
      width: `${DRAWER_WIDTH}px`,
      maxWidth: '90vw',
      backgroundColor: theme.palette.background.paper,
      color: theme.palette.text.primary,
      borderLeft: `1px solid ${theme.palette.divider}`,
      boxSizing: 'border-box',
      [theme.breakpoints.down('sm')]: {
        width: '100vw',
        maxWidth: '100vw',
      },
    },
  },
  drawerContent: {
    height: '100%',
    display: 'flex',
    flexDirection: 'column',
  },
  drawerHeader: {
    padding: theme.spacing(2, 3),
    borderBottom: `1px solid ${theme.palette.divider}`,
    backgroundColor: theme.palette.background.paper,
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexShrink: 0,
  },
  drawerBody: {
    flex: 1,
    overflow: 'auto',
    ...theme.scrollbarStyles,
  },
  closeButton: {
    color: theme.palette.text.secondary,
    '&:hover': {
      backgroundColor: theme.palette.action.hover,
    },
  },
  errorContainer: {
    padding: theme.spacing(3),
    textAlign: 'center',
  },
}));

/**
 * Drawer lateral para exibir conteúdo de ajuda
 * Versão simplificada e otimizada
 */
const HelpDrawer = () => {
  const classes = useStyles();
  const { currentPageKey, isDrawerOpen, closeDrawer } = useHelpDrawer();
  const { content, loading, error, fetchContent } = useHelpContent(currentPageKey);

  // Ref para rastrear qual pageKey já foi buscada
  const fetchedForKeyRef = useRef(null);

  // Busca conteúdo quando drawer abre ou pageKey muda
  useEffect(() => {
    // Só busca se:
    // 1. Drawer está aberto
    // 2. Tem pageKey
    // 3. Não está carregando
    // 4. Ainda não buscou para esta pageKey específica
    if (isDrawerOpen && currentPageKey && !loading && fetchedForKeyRef.current !== currentPageKey) {
      fetchedForKeyRef.current = currentPageKey;
      fetchContent();
    }
    
    // Reseta quando drawer fecha
    if (!isDrawerOpen) {
      fetchedForKeyRef.current = null;
    }
  }, [isDrawerOpen, currentPageKey, loading, fetchContent]);

  // Fecha com ESC
  useEffect(() => {
    if (!isDrawerOpen) return;

    const handleEscape = (e) => {
      if (e.key === 'Escape') {
        closeDrawer();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isDrawerOpen, closeDrawer]);

  // Não renderiza se fechado
  if (!isDrawerOpen) {
    return null;
  }

  return (
    <Drawer
      anchor="right"
      open={isDrawerOpen}
      onClose={closeDrawer}
      className={classes.drawer}
      variant="temporary"
      ModalProps={{
        keepMounted: false,
      }}
    >
      <div className={classes.drawerContent}>
        {/* Header */}
        <div className={classes.drawerHeader}>
          <Typography variant="h6" color="primary" style={{ fontWeight: 600 }}>
            💡 Ajuda da Página
          </Typography>
          <IconButton
            className={classes.closeButton}
            onClick={closeDrawer}
            size="small"
            edge="end"
            aria-label="Fechar ajuda"
          >
            <CloseIcon />
          </IconButton>
        </div>

        {/* Conteúdo */}
        <div className={classes.drawerBody}>
          {loading ? (
            <HelpContentSkeleton />
          ) : error ? (
            <Box className={classes.errorContainer}>
              <Typography variant="h6" gutterBottom color="error">
                Erro ao carregar ajuda
              </Typography>
              <Typography variant="body2" color="textSecondary">
                {error.message || 'Ocorreu um erro ao carregar o conteúdo.'}
              </Typography>
            </Box>
          ) : (
            <HelpContent content={content} />
          )}
        </div>
      </div>
    </Drawer>
  );
};

export default HelpDrawer;
