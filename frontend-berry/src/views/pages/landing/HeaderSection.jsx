import PropTypes from 'prop-types';
import { Link as RouterLink } from 'react-router-dom';
import { useState } from 'react';

// material-ui
import { styled } from '@mui/material/styles';
import Button from '@mui/material/Button';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';

// third party
import { motion } from 'framer-motion';

// project imports
import AnimateButton from 'ui-component/extended/AnimateButton';
import { buildImageUrl } from 'hooks/useLandingSettings';

// assets - fallback image
import dashboard from 'assets/images/landing/hero-dashboard.png';

// styles
const HeaderImage = styled('img')(({ theme }) => ({
  maxWidth: '100%',
  borderRadius: 20,
  transform: 'scale(1.55)',
  transformOrigin: '0 50%',
  [theme.breakpoints.down('xl')]: { transform: 'scale(1.5)' },
  [theme.breakpoints.down('lg')]: { transform: 'scale(1.2)' }
}));

// ==============================|| LANDING - HEADER / HERO ||============================== //

export default function HeaderSection({ settings = {} }) {
  const { heroTitle, heroSubtitle, heroDescription, ctaText, heroImage } = settings;
  const [imgError, setImgError] = useState(false);

  const heroImgUrl = buildImageUrl(heroImage);
  const displayImage = heroImgUrl && !imgError ? heroImgUrl : dashboard;

  const headerSX = { fontSize: { xs: '2rem', sm: '3rem', md: '3.5rem', lg: '3.5rem' } };

  return (
    <Container sx={{ height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <Grid
        container
        sx={{ justifyContent: 'space-between', alignItems: 'center', mt: { xs: 10, sm: 6, md: 18.75 }, mb: { xs: 2.5, md: 10 } }}
      >
        <Grid size={{ xs: 12, md: 5 }}>
          <Grid container spacing={6}>
            <Grid size={12}>
              <motion.div
                initial={{ opacity: 0, translateY: 550 }}
                animate={{ opacity: 1, translateY: 0 }}
                transition={{ type: 'spring', stiffness: 150, damping: 30 }}
              >
                <Stack sx={{ gap: 1 }}>
                  <Typography variant="h1" sx={{ textAlign: { xs: 'center', md: 'left' }, ...headerSX }}>
                    {heroTitle}
                  </Typography>
                  <Typography variant="h1" sx={{ color: 'primary.main', textAlign: { xs: 'center', md: 'left' }, ...headerSX }}>
                    {heroSubtitle}
                  </Typography>
                </Stack>
              </motion.div>
            </Grid>
            <Grid sx={{ mt: -2.5, textAlign: { xs: 'center', md: 'left' } }} size={12}>
              <motion.div
                initial={{ opacity: 0, translateY: 550 }}
                animate={{ opacity: 1, translateY: 0 }}
                transition={{ type: 'spring', stiffness: 150, damping: 30, delay: 0.2 }}
              >
                <Typography
                  variant="body1"
                  sx={{ textAlign: { xs: 'center', md: 'left' }, color: 'text.primary', fontSize: { xs: '1rem', md: '1.125rem' } }}
                >
                  {heroDescription}
                </Typography>
              </motion.div>
            </Grid>
            <Grid size={12}>
              <motion.div
                initial={{ opacity: 0, translateY: 550 }}
                animate={{ opacity: 1, translateY: 0 }}
                transition={{ type: 'spring', stiffness: 150, damping: 30, delay: 0.4 }}
              >
                <Box sx={{ display: 'flex', justifyContent: { xs: 'center', md: 'flex-start' } }}>
                  <AnimateButton>
                    <Button component={RouterLink} to="/register" size="large" variant="contained" color="secondary">
                      {ctaText}
                    </Button>
                  </AnimateButton>
                </Box>
              </motion.div>
            </Grid>
          </Grid>
        </Grid>
        <Grid sx={{ display: { xs: 'none', md: 'flex' } }} size={{ xs: 12, md: 7 }}>
          <Box sx={{ position: 'relative', mt: 8.75, zIndex: 9 }}>
            <HeaderImage
              src={displayImage}
              alt="Hero"
              onError={() => setImgError(true)}
            />
          </Box>
        </Grid>
      </Grid>
    </Container>
  );
}

HeaderSection.propTypes = {
  settings: PropTypes.object
};
