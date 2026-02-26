import PropTypes from 'prop-types';

// material-ui
import { Masonry } from '@mui/lab';
import Container from '@mui/material/Container';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

// project imports
import { cards as defaultCards } from './CardData';
import PeopleCard from './PeopleCard';

// =============================|| LANDING - PEOPLE / TESTIMONIALS ||============================= //

export default function PeopleSection({ settings = {} }) {
  const { testimonialsTitle, testimonialsSubtitle, testimonialsItems } = settings;

  const title = testimonialsTitle || 'Depoimentos';
  const subtitle = testimonialsSubtitle || 'Veja o que nossos clientes dizem sobre a experiência com o HelpChats.';
  
  // Use settings items if available, otherwise fall back to Berry default CardData
  const items = Array.isArray(testimonialsItems) && testimonialsItems.length > 0
    ? testimonialsItems
    : defaultCards;

  return (
    <Container>
      <Grid container spacing={7.5} sx={{ justifyContent: 'center' }}>
        <Grid sx={{ textAlign: 'center' }} size={12}>
          <Stack sx={{ alignItems: 'center', gap: 1.25 }}>
            <Typography variant="h2" sx={{ fontSize: { xs: '1.5rem', sm: '2.125rem' } }}>
              {title}
            </Typography>
            <Typography variant="h4" sx={{ fontWeight: 400 }} align="center">
              {subtitle}
            </Typography>
          </Stack>
        </Grid>
        <Grid size={12}>
          <Stack sx={{ alignItems: 'center', gap: 2 }}>
            <Masonry columns={{ xs: 1, sm: 2, md: 3, xl: 4 }} spacing={2}>
              {items.map((card, index) => (
                <Grid key={card.id || index}>
                  <PeopleCard
                    id={card.id || index}
                    image={card.image || ''}
                    name={card.name}
                    tag={card.tag}
                    content={card.content}
                    view={card.view || 1}
                  />
                </Grid>
              ))}
            </Masonry>
          </Stack>
        </Grid>
      </Grid>
    </Container>
  );
}

PeopleSection.propTypes = { settings: PropTypes.object };
