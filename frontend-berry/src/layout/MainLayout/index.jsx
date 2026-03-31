import { useEffect, useMemo } from 'react';
import { Outlet } from 'react-router-dom';

// material-ui
import useMediaQuery from '@mui/material/useMediaQuery';
import AppBar from '@mui/material/AppBar';
import Container from '@mui/material/Container';
import Toolbar from '@mui/material/Toolbar';
import Box from '@mui/material/Box';

// project imports
import Footer from './Footer';
import Header from './Header';
import Sidebar from './Sidebar';
import MainContentStyled from './MainContentStyled';
import Loader from 'ui-component/Loader';
import Breadcrumbs from 'ui-component/extended/Breadcrumbs';
import GracePeriodBanner from 'ui-component/GracePeriodBanner';
import ErrorBoundary from 'ui-component/ErrorBoundary';
import { HelpProvider } from 'contexts/HelpContext';
import HelpDrawer from 'ui-component/help/HelpDrawer';

import { MenuOrientation } from 'config';
import useConfig from 'hooks/useConfig';
import { handlerDrawerOpen, useGetMenuMaster } from 'api/menu';

// ==============================|| MAIN LAYOUT ||============================== //

export default function MainLayout() {
  const downMD = useMediaQuery((theme) => theme.breakpoints.down('md'));

  const {
    state: { borderRadius, container, miniDrawer, menuOrientation }
  } = useConfig();
  const { menuMaster, menuMasterLoading } = useGetMenuMaster();
  const drawerOpen = menuMaster?.isDashboardDrawerOpened;

  const isHorizontal = menuOrientation === MenuOrientation.HORIZONTAL && !downMD;

  useEffect(() => {
    handlerDrawerOpen(!miniDrawer);
  }, [miniDrawer]);

  useEffect(() => {
    downMD && handlerDrawerOpen(false);
  }, [downMD]);

  // Horizontal: no sidebar (menu in header). Vertical: sidebar drawer
  const menu = useMemo(() => (isHorizontal ? null : <Sidebar />), [isHorizontal]);

  if (menuMasterLoading) return <Loader />;

  return (
    <HelpProvider>
      <Box sx={{ display: 'flex' }}>
        {/* header */}
        <AppBar enableColorOnDark position="fixed" color="inherit" elevation={0} sx={{ bgcolor: 'background.default' }}>
          <Toolbar sx={{ p: 1, minHeight: '48px !important' }}>
            <Header />
          </Toolbar>
        </AppBar>

        {/* sidebar (vertical mode only) */}
        {menu}

        {/* main content */}
        <MainContentStyled {...{ borderRadius, menuOrientation, open: drawerOpen }}>
          <Container
            maxWidth={container ? 'lg' : false}
            sx={{ ...(!container && { px: { xs: 0 } }), minHeight: { xs: 0, md: 'calc(100vh - 128px)' }, display: 'flex', flexDirection: 'column' }}
          >
            <Breadcrumbs />
            <GracePeriodBanner />
            <ErrorBoundary>
              <Outlet />
            </ErrorBoundary>
            <Footer />
          </Container>
        </MainContentStyled>

        <HelpDrawer />
      </Box>
    </HelpProvider>
  );
}
