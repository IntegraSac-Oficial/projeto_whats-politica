import PropTypes from 'prop-types';

// material-ui
import CardMedia from '@mui/material/CardMedia';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

// project imports
import { buildImageUrl } from 'hooks/useLandingSettings';

// assets
import { IconCircleCheck } from '@tabler/icons-react';
import LayerLeft from 'assets/images/landing/customization-left.png';
import LayerRight from 'assets/images/landing/customization-right.png';

// ==============================|| LANDING - CUSTOMIZE ||============================== //

export default function CustomizeSection({ settings = {} }) {
  const {
    customizeTitle1, customizeDescription1, customizeItems1,
    customizeTitle2, customizeDescription2, customizeItems2,
    customizeImage1, customizeImage2
  } = settings;

  const title1 = customizeTitle1 || 'Fácil de Configurar e Usar';
  const desc1 = customizeDescription1 || 'O HelpChats foi projetado para que qualquer equipe consiga configurar e começar a atender em minutos, sem complicação.';
  const items1 = Array.isArray(customizeItems1) ? customizeItems1 : [
    'Painel administrativo intuitivo e organizado.',
    'Configuração de filas e setores em poucos cliques.',
    'Personalização completa de cores e identidade visual.',
    'Múltiplos canais de atendimento integrados.',
    'Automações configuráveis sem necessidade de código.'
  ];

  const title2 = customizeTitle2 || 'Inteligência Artificial Integrada';
  const desc2 = customizeDescription2 || 'Automatize respostas, classifique conversas e agilize o atendimento com IA de ponta integrada nativamente.';
  const items2 = Array.isArray(customizeItems2) ? customizeItems2 : [
    'Agentes de IA para respostas automáticas.',
    'Classificação inteligente de mensagens.',
    'Fluxos de atendimento com IA.',
    'Análise de sentimento em tempo real.',
    'Sugestões de respostas para atendentes.'
  ];

  const img1 = buildImageUrl(customizeImage1) || LayerLeft;
  const img2 = buildImageUrl(customizeImage2) || LayerRight;

  const listSX = {
    display: 'flex',
    gap: '0.7rem',
    padding: '10px 0',
    fontSize: '1rem',
    color: 'grey.900',
    svg: { color: 'secondary.main', minWidth: 20 }
  };

  return (
    <Container sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      <Grid container spacing={{ xs: 1.5, sm: 2.5, md: 3, lg: 5 }} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <Grid sx={{ img: { width: '100%' } }} size={{ xs: 12, md: 6 }}>
          <Stack sx={{ width: '75%', mb: 5, mx: 'auto' }}>
            <CardMedia component="img" image={img1} alt="Customize" />
          </Stack>
        </Grid>
        <Grid size={{ xs: 12, md: 6 }}>
          <Grid container spacing={2.5}>
            <Grid size={12}>
              <Typography variant="h5" sx={{ fontSize: { xs: '1.5rem', sm: '2.125rem' }, mb: 2 }}>
                {title1}
              </Typography>
              <Typography
                variant="subtitle2"
                sx={{
                  color: 'text.primary',
                  fontSize: '1rem',
                  zIndex: '99',
                  width: { xs: '100%', sm: '100%', md: 'calc(100% - 20%)' }
                }}
              >
                {desc1}
              </Typography>
            </Grid>
            <Grid size={12}>
              {items1.map((item, idx) => (
                <Typography key={idx} sx={listSX}>
                  <IconCircleCheck size={20} />{item}
                </Typography>
              ))}
            </Grid>
          </Grid>
        </Grid>
        <Grid size={12}>
          <Grid container spacing={2.5} direction={{ xs: 'column-reverse', md: 'row' }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Grid container spacing={2.5}>
                <Grid size={12}>
                  <Typography variant="h5" sx={{ fontSize: { xs: '1.5rem', sm: '2.125rem' }, mb: 2 }}>
                    {title2}
                  </Typography>
                  <Typography
                    variant="subtitle2"
                    sx={{ color: 'text.primary', fontSize: '1rem', zIndex: '99', width: { xs: '100%', md: 'calc(100% - 20%)' } }}
                  >
                    {desc2}
                  </Typography>
                </Grid>
                <Grid size={12}>
                  {items2.map((item, idx) => (
                    <Typography key={idx} sx={listSX}>
                      <IconCircleCheck size={20} />{item}
                    </Typography>
                  ))}
                </Grid>
              </Grid>
            </Grid>
            <Grid sx={{ img: { width: '100%' } }} size={{ xs: 12, md: 6 }}>
              <Stack sx={{ width: '70%', mx: 'auto' }}>
                <CardMedia component="img" image={img2} alt="Customize" />
              </Stack>
            </Grid>
          </Grid>
        </Grid>
      </Grid>
    </Container>
  );
}

CustomizeSection.propTypes = { settings: PropTypes.object };
