import React from 'react';
import { makeStyles } from '@material-ui/core/styles';
import { AppBar, Toolbar, Button, Box, Container, Typography } from '@material-ui/core';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import ColorModeContext from '../../layout/themeContext';
import useLandingSettings from '../../hooks/useLandingSettings';
import HeroSection from './HeroSection';
import FeaturesSection from './FeaturesSection';
import PlansSection from './PlansSection';
import Footer from './Footer';
import { getBackendUrl } from '../../config';

const useStyles = makeStyles((theme) => ({
  root: {
    minHeight: '100vh',
  },
  navbar: {
    backdropFilter: 'blur(10px)',
    boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
  },
  toolbar: {
    display: 'flex',
    justifyContent: 'space-between',
  },
  logo: {
    height: '40px',
    width: 'auto',
  },
  navButtons: {
    display: 'flex',
    gap: theme.spacing(1),
  },
  navButton: {
    textTransform: 'none',
    fontWeight: 500,
    color: '#ffffff',
    '&:hover': {
      backgroundColor: 'rgba(255, 255, 255, 0.1)',
    },
  },
  navButtonPrimary: {
    backgroundColor: '#10b981', // emerald-500
    color: '#0f172a', // slate-950
    '&:hover': {
      backgroundColor: '#34d399', // emerald-400
    },
  },
}));

const Landing = () => {
  const classes = useStyles();
  const colorMode = React.useContext(ColorModeContext);
  const {
    heroTitle,
    heroSubtitle,
    heroDescription,
    ctaText,
    featuresTitle,
    plansTitle,
    plansSubtitle,
    heroImage,
    featureImage1,
    featureImage2,
    featureImage3,
    showPlans,
    showFeatures,
    showFooter,
    colorBackground,
    colorPrimary,
    colorTextPrimary,
    colorTextSecondary,
    colorBorder,
    loading
  } = useLandingSettings();

  const colors = {
    colorBackground,
    colorPrimary,
    colorTextPrimary,
    colorTextSecondary,
    colorBorder,
  };

  const backendUrl = getBackendUrl();
  const logoUrl = colorMode.appLogoLight
    ? colorMode.appLogoLight.includes('http')
      ? colorMode.appLogoLight
      : `${backendUrl}/public/${colorMode.appLogoLight}`
    : null;

  const appName = colorMode.appName || 'HelpchatsV2';

  if (loading) {
    return (
      <Box className={classes.root}>
        <Container>
          <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
            <Typography>Carregando...</Typography>
          </Box>
        </Container>
      </Box>
    );
  }

  return (
    <>
      <Helmet>
        <title>{appName} - Landing Page</title>
        <meta name="description" content={heroDescription || 'Sua solução completa para atendimento ao cliente'} />
        {colorMode.appLogoFavicon && (
          <link rel="icon" href={
            colorMode.appLogoFavicon.includes('http')
              ? colorMode.appLogoFavicon
              : `${backendUrl}/public/${colorMode.appLogoFavicon}`
          } />
        )}
      </Helmet>
      <Box className={classes.root} style={{ backgroundColor: colorBackground || '#0f172a' }}>
        <AppBar 
          position="sticky" 
          className={classes.navbar} 
          elevation={0}
          style={{
            backgroundColor: colorBackground ? `rgba(${parseInt(colorBackground.slice(1, 3), 16)}, ${parseInt(colorBackground.slice(3, 5), 16)}, ${parseInt(colorBackground.slice(5, 7), 16)}, 0.9)` : 'rgba(15, 23, 42, 0.9)',
            borderBottom: `1px solid ${colorBorder ? `rgba(${parseInt(colorBorder.slice(1, 3), 16)}, ${parseInt(colorBorder.slice(3, 5), 16)}, ${parseInt(colorBorder.slice(5, 7), 16)}, 0.5)` : 'rgba(30, 41, 59, 0.5)'}`,
          }}
        >
          <Toolbar className={classes.toolbar}>
            {logoUrl ? (
              <img src={logoUrl} alt={appName} className={classes.logo} />
            ) : (
              <Button component={Link} to="/" color="inherit" className={classes.navButton}>
                {appName}
              </Button>
            )}
            <Box className={classes.navButtons}>
              <Button component={Link} to="/login" className={classes.navButton}>
                Entrar
              </Button>
              <Button
                component={Link}
                to="/login"
                variant="contained"
                className={`${classes.navButton} ${classes.navButtonPrimary}`}
              >
                Começar
              </Button>
            </Box>
          </Toolbar>
        </AppBar>

        <HeroSection
          title={heroTitle}
          subtitle={heroSubtitle}
          description={heroDescription}
          ctaText={ctaText}
          heroImage={heroImage}
          colors={colors}
        />

        {showFeatures && (
          <FeaturesSection
            title={featuresTitle}
            featureImage1={featureImage1}
            featureImage2={featureImage2}
            featureImage3={featureImage3}
            colors={colors}
          />
        )}

        {showPlans && (
          <PlansSection
            title={plansTitle}
            subtitle={plansSubtitle}
            colors={colors}
          />
        )}

        {showFooter && <Footer colors={colors} />}
      </Box>
    </>
  );
};

export default Landing;

