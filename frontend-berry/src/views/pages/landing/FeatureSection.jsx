import PropTypes from 'prop-types';
import { useState } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import CardMedia from '@mui/material/CardMedia';

// project imports
import FadeInWhenVisible from './Animation';
import SubCard from 'ui-component/cards/SubCard';
import Avatar from 'ui-component/extended/Avatar';
import { buildImageUrl } from 'hooks/useLandingSettings';

// assets - fallback images
import Offer1 from 'assets/images/landing/offer/offer-1.png';
import Offer2 from 'assets/images/landing/offer/offer-2.png';
import Offer3 from 'assets/images/landing/offer/offer-3.png';
import Offer4 from 'assets/images/landing/offer/offer-4.png';
import Offer5 from 'assets/images/landing/offer/offer-5.png';
import Offer6 from 'assets/images/landing/offer/offer-6.png';

const FEATURE_CARDS = [
  { titleKey: 'feature1Title', captionKey: 'feature1Caption', imageKey: 'featureImage1', defaultTitle: 'Atendimento Multicanal', defaultCaption: 'Gerencie conversas do WhatsApp, Telegram e outros canais em uma única interface unificada e intuitiva.', fallbackImage: Offer1 },
  { titleKey: 'feature2Title', captionKey: 'feature2Caption', imageKey: 'featureImage2', defaultTitle: 'Automação com Fluxos', defaultCaption: 'Crie fluxos de atendimento automatizados com nosso editor visual drag-and-drop, sem precisar programar.', fallbackImage: Offer2 },
  { titleKey: 'feature3Title', captionKey: 'feature3Caption', imageKey: 'featureImage3', defaultTitle: 'Gestão de Equipes', defaultCaption: 'Organize sua equipe em filas, setores e permissões para garantir que cada cliente seja atendido pelo especialista certo.', fallbackImage: Offer3 },

  { titleKey: 'feature4Title', captionKey: 'feature4Caption', imageKey: 'feature4Image', defaultTitle: 'Relatórios e Métricas', defaultCaption: 'Acompanhe o desempenho da sua equipe com dashboards em tempo real, relatórios detalhados e indicadores de performance.', fallbackImage: Offer4 },
  { titleKey: 'feature5Title', captionKey: 'feature5Caption', imageKey: 'feature5Image', defaultTitle: 'CRM e Pipeline', defaultCaption: 'Gerencie oportunidades de negócio com pipeline visual estilo Kanban, integrado diretamente às conversas de atendimento.', fallbackImage: Offer5 },
  { titleKey: 'feature6Title', captionKey: 'feature6Caption', imageKey: 'feature6Image', defaultTitle: 'Campanhas em Massa', defaultCaption: 'Envie mensagens em massa para listas de contatos segmentadas, com agendamento e acompanhamento de entregas.', fallbackImage: Offer6 }
];

function OfferCard({ title, caption, image, fallbackImage }) {
  const theme = useTheme();
  const [imgError, setImgError] = useState(false);
  const AvaterSx = { bgcolor: 'transparent', color: 'secondary.main', width: 56, height: 56 };
  const imgSrc = image && !imgError ? image : fallbackImage;

  return (
    <FadeInWhenVisible>
      <SubCard
        sx={{
          bgcolor: 'grey.100',
          ...theme.applyStyles('dark', { bgcolor: 'dark.800' }),
          borderColor: 'divider',
          '&:hover': { boxShadow: 'none' },
          height: 1
        }}
      >
        <Stack sx={{ gap: 4 }}>
          <Avatar variant="rounded" sx={AvaterSx}>
            <CardMedia component="img" src={imgSrc} alt={title} onError={() => setImgError(true)} />
          </Avatar>
          <Stack sx={{ gap: 2 }}>
            <Typography variant="h3" sx={{ fontWeight: 500 }}>
              {title}
            </Typography>
            <Typography variant="body2" sx={{ fontSize: '1rem' }}>
              {caption}
            </Typography>
          </Stack>
        </Stack>
      </SubCard>
    </FadeInWhenVisible>
  );
}

// =============================|| LANDING - FEATURE PAGE ||============================= //

export default function FeatureSection({ settings = {} }) {
  const { featuresTitle, featuresSubtitle } = settings;

  const title = featuresTitle || 'O que oferecemos?';
  const subtitle = featuresSubtitle || 'Uma plataforma completa para gerenciar o atendimento ao cliente da sua empresa, com recursos avançados e fáceis de usar.';

  return (
    <Container>
      <Grid container spacing={7.5} sx={{ justifyContent: 'center' }}>
        <Grid sx={{ textAlign: 'center' }} size={{ xs: 12, md: 6 }}>
          <Grid container spacing={1.5}>
            <Grid size={12}>
              <Typography variant="h2" sx={{ fontSize: { xs: '1.5rem', sm: '2.125rem' } }}>
                {title}
              </Typography>
            </Grid>
            <Grid size={12}>
              <Typography variant="body2" sx={{ fontSize: '1rem' }}>
                {subtitle}
              </Typography>
            </Grid>
          </Grid>
        </Grid>
        <Grid size={12}>
          <Grid container spacing={5} sx={{ justifyContent: 'center', '&> .MuiGrid-root > div': { height: '100%' } }}>
            {FEATURE_CARDS.map((card) => {
              const cardTitle = settings[card.titleKey] || card.defaultTitle;
              const cardCaption = settings[card.captionKey] || card.defaultCaption;
              const configuredImage = settings[card.imageKey];
              const imageUrl = buildImageUrl(configuredImage);
              return (
                <Grid size={{ md: 4, sm: 6 }} key={card.titleKey}>
                  <OfferCard
                    title={cardTitle}
                    caption={cardCaption}
                    image={imageUrl}
                    fallbackImage={card.fallbackImage}
                  />
                </Grid>
              );
            })}
          </Grid>
        </Grid>
      </Grid>
    </Container>
  );
}

FeatureSection.propTypes = { settings: PropTypes.object };
OfferCard.propTypes = { title: PropTypes.string, caption: PropTypes.string, image: PropTypes.string, fallbackImage: PropTypes.string };