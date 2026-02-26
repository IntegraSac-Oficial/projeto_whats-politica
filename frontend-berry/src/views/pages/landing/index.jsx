// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import CircularProgress from '@mui/material/CircularProgress';

// project imports
import useLandingSettings from 'hooks/useLandingSettings';
import HeaderSection from './HeaderSection';
import CardSection from './CardSection';
import CustomizeSection from './CustomizeSection';
import FeatureSection from './FeatureSection';
import PreBuildDashBoard from './PreBuildDashBoard';
import PeopleSection from './PeopleSection';
import StartupProjectSection from './StartupProjectSection';
import FrameworkSection from './FrameworkSection';
import PlansSection from './PlansSection';
import FooterSection from './FooterSection';
import AppBar from 'ui-component/extended/AppBar';

// =============================|| LANDING MAIN ||============================= //

export default function Landing() {
  const theme = useTheme();
  const settings = useLandingSettings();
  const {
    loading, showCards, showCustomize, showFeatures, showApps,
    showTestimonials, showStartup, showFrameworks, showPlans,
    showFooter, loadPlans, ...rest
  } = settings;

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh' }}>
        <CircularProgress />
      </Box>
    );
  }

  return (
    <>
      {/* 1. Header and Hero */}
      <Box
        id="home"
        sx={{
          overflowX: 'hidden',
          overflowY: 'clip',
          background: `linear-gradient(360deg, ${theme.vars.palette.grey[100]} 1.09%, ${theme.vars.palette.background.paper} 100%)`,
          ...theme.applyStyles('dark', {
            background: theme.vars.palette.background.default
          })
        }}
      >
        <AppBar />
        <HeaderSection settings={rest} />
      </Box>

      {/* 2. Card Section */}
      {showCards && (
        <Box sx={{ py: 12.5, bgcolor: 'background.default', ...theme.applyStyles('dark', { bgcolor: 'dark.dark' }) }}>
          <CardSection settings={rest} />
        </Box>
      )}

      {/* 3. Customize Section */}
      {showCustomize && (
        <Box sx={{ py: 12.5, bgcolor: 'grey.100', ...theme.applyStyles('dark', { bgcolor: 'background.default' }) }}>
          <CustomizeSection settings={rest} />
        </Box>
      )}

      {/* 4. Feature Section */}
      {showFeatures && (
        <Box sx={{ py: 12.5, bgcolor: 'background.default', ...theme.applyStyles('dark', { bgcolor: 'dark.dark' }) }}>
          <FeatureSection settings={rest} />
        </Box>
      )}

      {/* 5. Apps / PreBuildDashBoard */}
      {showApps && (
        <Box sx={{ py: 12.5, bgcolor: 'grey.100', ...theme.applyStyles('dark', { bgcolor: 'background.default' }) }}>
          <PreBuildDashBoard settings={rest} />
        </Box>
      )}

      {/* 6. People / Testimonials */}
      {showTestimonials && (
        <Box sx={{ py: 12.5, bgcolor: 'background.default', ...theme.applyStyles('dark', { bgcolor: 'dark.dark' }) }}>
          <PeopleSection settings={rest} />
        </Box>
      )}

      {/* 7. Startup Project */}
      {showStartup && (
        <Box sx={{ py: 0 }}>
          <StartupProjectSection settings={rest} />
        </Box>
      )}

      {/* 8. Framework Section */}
      {showFrameworks && (
        <Box sx={{ py: 12.5, bgcolor: 'background.default', ...theme.applyStyles('dark', { bgcolor: 'dark.dark' }) }}>
          <FrameworkSection settings={rest} />
        </Box>
      )}

      {/* 9. Plans Section (custom) */}
      {showPlans && (
        <Box sx={{ py: 12.5, bgcolor: 'grey.100', ...theme.applyStyles('dark', { bgcolor: 'background.default' }) }}>
          <PlansSection settings={rest} loadPlans={loadPlans} />
        </Box>
      )}

      {/* 10. Footer Section */}
      {showFooter && (
        <Box sx={{ py: 12.5, bgcolor: 'dark.900', ...theme.applyStyles('dark', { bgcolor: 'background.default' }), pb: 0 }}>
          <FooterSection settings={rest} />
        </Box>
      )}
    </>
  );
}
