import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';

// material-ui
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import Skeleton from '@mui/material/Skeleton';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

// third party
import moment from 'moment';

// project imports
import MainCard from 'ui-component/cards/MainCard';

// assets
import { IconCalendarEvent } from '@tabler/icons-react';

// ==============================|| EVENT TYPE COLORS ||============================== //

const EVENT_TYPE_COLORS = {
  'Reunião': '#1976d2',
  'Visita': '#388e3c',
  'Comício': '#d32f2f',
  'Audiência Pública': '#f57c00',
  'Sessão': '#7b1fa2',
  'Inauguração': '#00796b',
  'Evento Social': '#c2185b',
  'Outros': '#616161'
};

// ==============================|| UPCOMING APPOINTMENTS ||============================== //

export default function UpcomingAppointments({ politicalEvents, loading, error }) {
  const navigate = useNavigate();

  if (loading) {
    return (
      <MainCard title="Próximos Compromissos">
        <Stack spacing={1.5}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} variant="rectangular" height={40} sx={{ borderRadius: 1 }} />
          ))}
        </Stack>
      </MainCard>
    );
  }

  if (error) {
    return (
      <MainCard title="Próximos Compromissos">
        <Box sx={{ py: 4, textAlign: 'center' }}>
          <Typography variant="h6" color="text.secondary">
            Sem dados
          </Typography>
        </Box>
      </MainCard>
    );
  }

  if (!politicalEvents || politicalEvents.length === 0) {
    return (
      <MainCard title="Próximos Compromissos">
        <Stack alignItems="center" spacing={1.5} sx={{ py: 4 }}>
          <IconCalendarEvent size={36} stroke={1.5} color="#90caf9" />
          <Typography variant="h6" color="text.secondary">
            Tudo em dia!
          </Typography>
          <Button variant="text" size="small" onClick={() => navigate('/helpchat/agenda')}>
            Ver agenda política
          </Button>
        </Stack>
      </MainCard>
    );
  }

  const items = politicalEvents.slice(0, 5);

  return (
    <MainCard title="Próximos Compromissos">
      <List dense disablePadding>
        {items.map((event, index) => (
          <ListItem key={event.id || index} disableGutters divider={index < items.length - 1} sx={{ py: 0.75 }}>
            <ListItemText
              primary={
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography variant="body2" noWrap sx={{ flex: 1 }}>
                    {event.title}
                  </Typography>
                  <Chip
                    label={event.type}
                    size="small"
                    sx={{
                      height: 20,
                      fontSize: '0.65rem',
                      bgcolor: EVENT_TYPE_COLORS[event.type] || EVENT_TYPE_COLORS['Outros'],
                      color: '#fff'
                    }}
                  />
                </Stack>
              }
              secondary={event.startDate ? moment(event.startDate).format('DD/MM HH:mm') : ''}
              secondaryTypographyProps={{ variant: 'caption' }}
            />
          </ListItem>
        ))}
      </List>
    </MainCard>
  );
}

UpcomingAppointments.propTypes = {
  politicalEvents: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.number,
      title: PropTypes.string,
      type: PropTypes.string,
      startDate: PropTypes.string
    })
  ),
  loading: PropTypes.bool,
  error: PropTypes.bool
};

UpcomingAppointments.defaultProps = {
  politicalEvents: [],
  loading: false,
  error: false
};
