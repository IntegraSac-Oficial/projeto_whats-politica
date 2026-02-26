import PropTypes from 'prop-types';

// material-ui
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import IconButton from '@mui/material/IconButton';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';

// third party
import { Carousel } from 'react-responsive-carousel';

// assets
import { IconChevronRight, IconChevronLeft } from '@tabler/icons-react';

// ==============================|| CAROUSEL ARROWS ||============================== //

function SampleNextArrow({ onClickHandler }) {
  const theme = useTheme();
  return (
    <IconButton
      onClick={onClickHandler}
      sx={{
        position: 'absolute', zIndex: 2, top: 'calc(50% - 70px)', cursor: 'pointer',
        bgcolor: `${theme.vars.palette.background.paper} !important`,
        width: { xs: '40px !important', xl: '65px !important' },
        height: { xs: '40px !important', xl: '65px !important' },
        boxShadow: '0px 24px 38px rgba(9, 15, 37, 0.07)',
        '&:after': { content: '""', position: 'absolute', top: 0, left: 0, bottom: 0, right: 0, transform: 'scale(9)' },
        svg: { height: { md: 20, lg: 40, xl: '40px' }, width: { md: 20, lg: 40, xl: '40px' } },
        right: { xs: '50px', md: '80px', lg: '120px', xl: '220px' }
      }}
      aria-label="next"
    >
      <IconChevronRight fontSize={25} color={theme.vars.palette.grey[900]} />
    </IconButton>
  );
}

function SamplePrevArrow({ onClickHandler }) {
  const theme = useTheme();
  return (
    <IconButton
      onClick={onClickHandler}
      sx={{
        position: 'absolute', zIndex: 2, top: 'calc(50% - 70px)', cursor: 'pointer',
        bgcolor: `${theme.vars.palette.background.paper} !important`,
        width: { xs: '40px !important', xl: '65px !important' },
        height: { xs: '40px !important', xl: '65px !important' },
        boxShadow: '0px 24px 38px rgba(9, 15, 37, 0.07)',
        '&:after': { content: '""', position: 'absolute', top: 0, left: 0, bottom: 0, right: 0, transform: 'scale(9)' },
        svg: { height: { md: 20, lg: 40, xl: '40px' }, width: { md: 20, lg: 40, xl: '40px' } },
        left: { xs: '50px', md: '80px', lg: '120px', xl: '220px' }
      }}
      aria-label="previous"
    >
      <IconChevronLeft fontSize={25} color={theme.vars.palette.grey[900]} />
    </IconButton>
  );
}

// ==============================|| LANDING - PRE-BUILD DASHBOARD ||============================== //

export default function PreBuildDashBoard({ settings = {} }) {
  const theme = useTheme();
  const downMD = useMediaQuery(theme.breakpoints.down('md'));

  const { appsTitle, appsSubtitle, appsItems } = settings;

  const title = appsTitle || 'Módulos Integrados';
  const subtitle = appsSubtitle || 'O HelpChats possui módulos completos como Chat, CRM, Kanban, Campanhas, Agendamentos, Catálogo e muito mais.';
  const items = Array.isArray(appsItems) ? appsItems : [
    { title: 'Dashboard', image: '' },
    { title: 'Tickets de Atendimento', image: '' },
    { title: 'Chat em Tempo Real', image: '' },
    { title: 'Contatos e CRM', image: '' },
    { title: 'Pipeline Kanban', image: '' }
  ];

  return (
    <>
      <Grid container sx={{ justifyContent: 'center', px: 1.25, gap: 7.5 }}>
        <Grid sx={{ textAlign: 'center' }} size={{ xs: 12, md: 6 }}>
          <Grid container spacing={1.5}>
            <Grid size={12}>
              <Typography variant="h2" sx={{ fontSize: { xs: '1.5rem', sm: '2.125rem' } }}>
                {title}
              </Typography>
            </Grid>
            <Grid size={12}>
              <Typography variant="h4" sx={{ fontWeight: 400 }} align="center">
                {subtitle}
              </Typography>
            </Grid>
          </Grid>
        </Grid>
        <Grid size={12}>
          <Box
            className="preBuildDashBoard-slider"
            sx={{
              direction: 'initial',
              '.slider': { height: { xs: 'auto' }, '& .slide:not(.selected)': { transformOrigin: 'center !important' } }
            }}
          >
            <Carousel
              showArrows={true}
              showThumbs={false}
              showIndicators={false}
              centerMode={!downMD}
              centerSlidePercentage={50}
              infiniteLoop={true}
              autoFocus={true}
              emulateTouch={true}
              swipeable={true}
              autoPlay={true}
              interval={2000}
              renderArrowPrev={(onClickHandler, hasPrev, label) =>
                hasPrev && <SamplePrevArrow onClickHandler={onClickHandler} hasPrev={hasPrev} label={label} />
              }
              renderArrowNext={(onClickHandler, hasNext, label) =>
                hasNext && <SampleNextArrow onClickHandler={onClickHandler} hasNext={hasNext} label={label} />
              }
            >
              {items.map((item, index) => (
                <Box key={index} sx={{ px: 2 }}>
                  <Stack sx={{ pt: 1, gap: 1, alignItems: 'center' }}>
                    <Typography variant="h3" sx={{ fontWeight: 500 }}>
                      {item.title}
                    </Typography>
                    {item.image && (
                      <Box
                        component="img"
                        src={item.image}
                        alt={item.title}
                        sx={{ width: '100%', maxHeight: { xs: 200, md: 300, lg: 400 }, objectFit: 'contain', borderRadius: 2 }}
                      />
                    )}
                  </Stack>
                </Box>
              ))}
            </Carousel>
          </Box>
        </Grid>
      </Grid>
    </>
  );
}

PreBuildDashBoard.propTypes = { settings: PropTypes.object };
SampleNextArrow.propTypes = { onClickHandler: PropTypes.func };
SamplePrevArrow.propTypes = { onClickHandler: PropTypes.func };
