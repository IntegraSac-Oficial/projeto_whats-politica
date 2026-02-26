import PropTypes from 'prop-types';

// material-ui
import { useTheme } from '@mui/material/styles';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';

// project imports
import FadeInWhenVisible from './Animation';
import SubCard from 'ui-component/cards/SubCard';
import Avatar from 'ui-component/extended/Avatar';

// assets
import GridViewIcon from '@mui/icons-material/GridView';
import WidgetsOutlinedIcon from '@mui/icons-material/WidgetsOutlined';
import WebOutlinedIcon from '@mui/icons-material/WebOutlined';

const DEFAULT_CARDS = [
  { titleKey: 'card1Title', countKey: 'card1Count', defaultTitle: 'Atendimentos', defaultCount: '10.000+', icon: <GridViewIcon sx={{ fontSize: '2.25rem', transform: 'rotate(45deg)' }} />, bgcolor: 'warning.main', color: 'warning.dark' },
  { titleKey: 'card2Title', countKey: 'card2Count', defaultTitle: 'Integrações', defaultCount: '15+', icon: <WidgetsOutlinedIcon sx={{ fontSize: '2.25rem' }} />, bgcolor: 'primary.200', color: 'primary.main' },
  { titleKey: 'card3Title', countKey: 'card3Count', defaultTitle: 'Empresas', defaultCount: '500+', icon: <WebOutlinedIcon sx={{ fontSize: '2.25rem' }} />, bgcolor: 'secondary.200', color: 'secondary.main' }
];

// =============================|| LANDING - CARD SECTION ||============================= //

export default function CardSection({ settings = {} }) {
  const theme = useTheme();

  return (
    <Container>
      <Grid container spacing={{ xs: 3, sm: 5 }} sx={{ justifyContent: 'center', textAlign: 'center' }}>
        {DEFAULT_CARDS.map((card, index) => {
          const title = settings[card.titleKey] || card.defaultTitle;
          const count = settings[card.countKey] || card.defaultCount;
          return (
            <Grid key={index} size={{ md: 4, sm: 6, xs: 12 }}>
              <FadeInWhenVisible>
                <SubCard
                  sx={(theme) => ({
                    bgcolor: card.bgcolor,
                    overflow: 'hidden',
                    position: 'relative',
                    border: 'none',
                    height: 1,
                    '&:after': {
                      content: '""',
                      position: 'absolute',
                      width: 150,
                      height: 150,
                      border: '35px solid',
                      borderColor: 'background.paper',
                      opacity: 0.4,
                      ...theme.applyStyles('dark', { opacity: 0.1 }),
                      borderRadius: '50%',
                      top: -72,
                      right: -63
                    },
                    '&:before': {
                      content: '""',
                      position: 'absolute',
                      width: 150,
                      height: 150,
                      border: '2px solid',
                      borderColor: 'background.paper',
                      opacity: 0.21,
                      ...theme.applyStyles('dark', { opacity: 0.05 }),
                      borderRadius: '50%',
                      top: -97,
                      right: -3
                    },
                    '& .MuiCardContent-root': {
                      padding: '20px 38px 20px 30px'
                    }
                  })}
                >
                  <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                    <Avatar
                      variant="rounded"
                      sx={{
                        bgcolor: 'background.paper',
                        opacity: 0.5,
                        ...theme.applyStyles('dark', { opacity: 1 }),
                        color: card.color,
                        height: 60,
                        width: 60,
                        borderRadius: '12px'
                      }}
                    >
                      {card.icon}
                    </Avatar>
                    <Stack sx={{ alignItems: 'flex-end' }}>
                      <Typography
                        variant="h1"
                        sx={{
                          fontWeight: 800,
                          fontSize: '2.5rem',
                          zIndex: '99',
                          color: 'grey.900',
                          ...theme.applyStyles('dark', { color: 'dark.900' })
                        }}
                      >
                        {count}
                      </Typography>
                      <Typography
                        variant="h5"
                        sx={{
                          fontWeight: 500,
                          fontSize: '1.120rem',
                          textAlign: 'end',
                          color: 'grey.900',
                          ...theme.applyStyles('dark', { color: 'dark.900' })
                        }}
                      >
                        {title}
                      </Typography>
                    </Stack>
                  </Stack>
                </SubCard>
              </FadeInWhenVisible>
            </Grid>
          );
        })}
      </Grid>
    </Container>
  );
}

CardSection.propTypes = { settings: PropTypes.object };