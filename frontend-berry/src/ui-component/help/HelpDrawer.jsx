import { useEffect, useRef } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Drawer from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Skeleton from '@mui/material/Skeleton';
import Divider from '@mui/material/Divider';

// assets
import CloseIcon from '@mui/icons-material/CloseTwoTone';
import HelpTwoToneIcon from '@mui/icons-material/HelpTwoTone';

// project imports
import HelpContent from './HelpContent';
import { useHelpDrawer, useHelpContent } from 'hooks/useHelp';

const DRAWER_WIDTH = 380;

// ==============================|| HELP - DRAWER ||============================== //

const HelpDrawer = () => {
  const theme = useTheme();
  const { currentPageKey, isDrawerOpen, closeDrawer } = useHelpDrawer();
  const { content, loading, error, fetchContent } = useHelpContent(currentPageKey);
  const fetchedRef = useRef(null);

  // Busca conteúdo quando drawer abre
  useEffect(() => {
    if (isDrawerOpen && currentPageKey && !loading && fetchedRef.current !== currentPageKey) {
      fetchedRef.current = currentPageKey;
      fetchContent();
    }
    if (!isDrawerOpen) fetchedRef.current = null;
  }, [isDrawerOpen, currentPageKey, loading, fetchContent]);

  if (!isDrawerOpen) return null;

  return (
    <Drawer
      anchor="right"
      open={isDrawerOpen}
      onClose={closeDrawer}
      variant="temporary"
      ModalProps={{ keepMounted: false }}
      sx={{
        '& .MuiDrawer-paper': {
          width: DRAWER_WIDTH,
          maxWidth: '90vw',
          bgcolor: 'background.paper',
          borderLeft: `1px solid ${theme.palette.divider}`,
          [theme.breakpoints.down('sm')]: { width: '100vw', maxWidth: '100vw' },
        },
      }}
    >
      <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <Box sx={{ p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <HelpTwoToneIcon sx={{ color: 'primary.main', fontSize: '1.5rem' }} />
            <Typography variant="h4" color="primary">Ajuda da Página</Typography>
          </Box>
          <IconButton size="large" onClick={closeDrawer} aria-label="Fechar ajuda" sx={{ color: 'text.secondary' }}>
            <CloseIcon sx={{ fontSize: '1.3rem' }} />
          </IconButton>
        </Box>
        <Divider />

        {/* Body */}
        <Box sx={{ flex: 1, overflow: 'auto' }}>
          {loading ? (
            <Box sx={{ p: 2.5 }}>
              <Skeleton variant="text" width="60%" height={32} sx={{ mb: 2 }} />
              <Skeleton variant="rectangular" height={80} sx={{ borderRadius: 1, mb: 2 }} />
              <Skeleton variant="text" width="80%" />
              <Skeleton variant="text" width="70%" />
              <Skeleton variant="text" width="90%" sx={{ mb: 2 }} />
              <Skeleton variant="rectangular" height={60} sx={{ borderRadius: 1 }} />
            </Box>
          ) : error ? (
            <Box sx={{ p: 3, textAlign: 'center' }}>
              <Typography variant="h5" gutterBottom color="error">Erro ao carregar ajuda</Typography>
              <Typography variant="body2" color="text.secondary">
                {error.message || 'Ocorreu um erro ao carregar o conteúdo.'}
              </Typography>
            </Box>
          ) : (
            <HelpContent content={content} />
          )}
        </Box>
      </Box>
    </Drawer>
  );
};

export default HelpDrawer;
