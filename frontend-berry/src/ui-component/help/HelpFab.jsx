import { useState, useEffect } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Fab from '@mui/material/Fab';
import Tooltip from '@mui/material/Tooltip';

// assets
import HelpTwoToneIcon from '@mui/icons-material/HelpTwoTone';

// project imports
import { useHelpDrawer, useHelpContent } from 'hooks/useHelp';
import api from 'services/api';
import { getHelpCache } from 'utils/help/helpCache';

// ==============================|| HELP - FAB BUTTON ||============================== //

const checkHasContent = async (pageKey) => {
  if (!pageKey) return false;

  const cache = getHelpCache();
  const cached = cache.get(pageKey);

  if (cached && cached !== null) {
    return !!(cached.contentBlocks?.length > 0 || cached.textContent || cached.imageUrl || cached.video ||
      cached.textItems?.length > 0 || cached.imageItems?.length > 0 || cached.videoItems?.length > 0);
  }

  try {
    const { data } = await api.get(`/helps/contextual/${pageKey}`);
    const hasData = !!(data && (data.contentBlocks?.length > 0 || data.textContent || data.imageUrl || data.video ||
      data.textItems?.length > 0 || data.imageItems?.length > 0 || data.videoItems?.length > 0));
    if (hasData) cache.set(pageKey, data);
    return hasData;
  } catch {
    return false;
  }
};

const HelpFab = () => {
  const theme = useTheme();
  const { currentPageKey, isDrawerOpen, openDrawer, toggleDrawer } = useHelpDrawer();
  const { fetchContent } = useHelpContent(currentPageKey);
  const [shouldShow, setShouldShow] = useState(false);

  // Escuta evento de ajuda criada/atualizada
  useEffect(() => {
    const handler = (event) => {
      const { action, data } = event.detail || {};
      if ((action === 'save' || action === 'update') && data?.helpType === 'contextual' && data?.pageKey) {
        getHelpCache().delete(data.pageKey);
        if (currentPageKey === data.pageKey) {
          checkHasContent(data.pageKey).then(setShouldShow).catch(() => setShouldShow(false));
        }
      }
    };
    document.addEventListener('helps:changed', handler);
    return () => document.removeEventListener('helps:changed', handler);
  }, [currentPageKey]);

  // Verifica se deve mostrar quando muda de página
  useEffect(() => {
    if (!currentPageKey) { setShouldShow(false); return; }
    checkHasContent(currentPageKey).then(setShouldShow).catch(() => setShouldShow(false));
  }, [currentPageKey]);

  if (!shouldShow) return null;

  const handleClick = () => {
    if (!isDrawerOpen) { fetchContent(); openDrawer(); } else { toggleDrawer(); }
  };

  return (
    <Tooltip title={isDrawerOpen ? 'Fechar ajuda' : 'Abrir ajuda da página'} arrow>
      <Fab
        size="small"
        onClick={handleClick}
        aria-label={isDrawerOpen ? 'Fechar ajuda' : 'Abrir ajuda'}
        sx={{
          position: 'fixed',
          bottom: 16,
          right: 16,
          zIndex: 1000,
          width: 40,
          height: 40,
          minHeight: 40,
          bgcolor: isDrawerOpen ? 'primary.dark' : 'primary.main',
          color: '#fff',
          boxShadow: theme.shadows[4],
          transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
          '&:hover': {
            bgcolor: 'primary.dark',
            transform: 'scale(1.08)',
            boxShadow: theme.shadows[8],
          },
          '&:active': { transform: 'scale(0.92)' },
          [theme.breakpoints.down('sm')]: { bottom: 12, right: 12, width: 36, height: 36, minHeight: 36 },
        }}
      >
        <HelpTwoToneIcon sx={{ fontSize: 20 }} />
      </Fab>
    </Tooltip>
  );
};

export default HelpFab;
