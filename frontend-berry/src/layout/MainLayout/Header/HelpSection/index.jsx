import { useState, useEffect } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Tooltip from '@mui/material/Tooltip';

// project imports
import { useHelpDrawer, useHelpContent } from 'hooks/useHelp';
import api from 'services/api';
import { getHelpCache } from 'utils/help/helpCache';

// assets
import { IconHelp } from '@tabler/icons-react';

// ==============================|| HELP CHECK ||============================== //

const checkHasContent = async (pageKey) => {
  if (!pageKey) return false;

  const cache = getHelpCache();
  const cached = cache.get(pageKey);

  if (cached && cached !== null) {
    return !!(
      cached.contentBlocks?.length > 0 ||
      cached.textContent ||
      cached.imageUrl ||
      cached.video ||
      cached.textItems?.length > 0 ||
      cached.imageItems?.length > 0 ||
      cached.videoItems?.length > 0
    );
  }

  try {
    const { data } = await api.get(`/helps/contextual/${pageKey}`);
    const hasData = !!(
      data &&
      (data.contentBlocks?.length > 0 ||
        data.textContent ||
        data.imageUrl ||
        data.video ||
        data.textItems?.length > 0 ||
        data.imageItems?.length > 0 ||
        data.videoItems?.length > 0)
    );
    if (hasData) cache.set(pageKey, data);
    return hasData;
  } catch {
    return false;
  }
};

// ==============================|| HEADER - HELP SECTION ||============================== //

export default function HelpSection() {
  const theme = useTheme();
  const { currentPageKey, isDrawerOpen, openDrawer, toggleDrawer } = useHelpDrawer();
  const { fetchContent } = useHelpContent(currentPageKey);
  const [shouldShow, setShouldShow] = useState(false);

  // Listen for help content changes
  useEffect(() => {
    const handler = (event) => {
      const { action, data } = event.detail || {};
      if ((action === 'save' || action === 'update') && data?.helpType === 'contextual' && data?.pageKey) {
        getHelpCache().delete(data.pageKey);
        if (currentPageKey === data.pageKey) {
          checkHasContent(data.pageKey)
            .then(setShouldShow)
            .catch(() => setShouldShow(false));
        }
      }
    };
    document.addEventListener('helps:changed', handler);
    return () => document.removeEventListener('helps:changed', handler);
  }, [currentPageKey]);

  // Check if should show when page changes
  useEffect(() => {
    if (!currentPageKey) {
      setShouldShow(false);
      return;
    }
    checkHasContent(currentPageKey)
      .then(setShouldShow)
      .catch(() => setShouldShow(false));
  }, [currentPageKey]);

  if (!shouldShow) return null;

  const handleClick = () => {
    if (!isDrawerOpen) {
      fetchContent();
      openDrawer();
    } else {
      toggleDrawer();
    }
  };

  return (
    <Box sx={{ ml: 2 }}>
      <Tooltip title={isDrawerOpen ? 'Fechar ajuda' : 'Ajuda da página'} arrow>
        <Avatar
          variant="rounded"
          sx={{
            ...theme.typography.commonAvatar,
            ...theme.typography.mediumAvatar,
            transition: 'all .2s ease-in-out',
            color: isDrawerOpen ? theme.vars.palette.primary.light : theme.vars.palette.primary.dark,
            background: isDrawerOpen ? theme.vars.palette.primary.dark : theme.vars.palette.primary.light,
            '&:hover, &[aria-controls="menu-list-grow"]': {
              color: theme.vars.palette.primary.light,
              background: theme.vars.palette.primary.dark
            },
            ...theme.applyStyles('dark', {
              color: isDrawerOpen ? theme.vars.palette.grey[800] : theme.vars.palette.primary.dark,
              background: isDrawerOpen ? theme.vars.palette.primary.dark : theme.vars.palette.dark.main,
              '&:hover, &[aria-controls="menu-list-grow"]': {
                color: theme.vars.palette.grey[800],
                background: theme.vars.palette.primary.dark
              }
            })
          }}
          onClick={handleClick}
          aria-label={isDrawerOpen ? 'Fechar ajuda' : 'Abrir ajuda'}
        >
          <IconHelp stroke={1.5} size="20px" />
        </Avatar>
      </Tooltip>
    </Box>
  );
}
