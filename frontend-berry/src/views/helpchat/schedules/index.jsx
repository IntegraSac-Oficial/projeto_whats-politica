import { useEffect, useState, useCallback, useReducer, useRef } from 'react';
import PropTypes from 'prop-types';
import { useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// FullCalendar
import FullCalendar from '@fullcalendar/react';
import listPlugin from '@fullcalendar/list';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';

// MUI imports
import { styled, alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonGroup from '@mui/material/ButtonGroup';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Tooltip from '@mui/material/Tooltip';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import useMediaQuery from '@mui/material/useMediaQuery';

// Project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import api from 'services/api';
import useAuth from 'hooks/useAuth';
import ConfirmationModal from '../connections/ConfirmationModal';
import ScheduleMessageModal from '../tickets/ScheduleMessageModal';

// Icons
import AddCircleOutlineOutlinedIcon from '@mui/icons-material/AddCircleOutlineOutlined';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import RefreshIcon from '@mui/icons-material/Refresh';
import { IconChevronLeft, IconChevronRight, IconLayoutGrid, IconTemplate, IconLayoutList, IconListNumbers } from '@tabler/icons-react';

// Calendar Styled Component
const CalendarStyled = styled('div')(({ theme }) => ({
  '& .fc-license-message': { display: 'none' },
  '& .fc': {
    '--fc-bg-event-opacity': 1,
    '--fc-border-color': theme.palette.divider,
    '--fc-daygrid-event-dot-width': '10px',
    '--fc-list-event-dot-width': '10px',
    '--fc-event-border-color': theme.palette.primary.dark,
    '--fc-now-indicator-color': theme.palette.error.main,
    '--fc-page-bg-color': 'transparent',
    '--fc-neutral-bg-color': 'transparent',
    color: theme.palette.text.primary,
    fontFamily: theme.typography.fontFamily,
    '--fc-today-bg-color': alpha(theme.palette.secondary.light, 0.3),
    ...theme.applyStyles('dark', {
      '--fc-today-bg-color': alpha(theme.palette.secondary.main, 0.08),
    }),
  },
  // Day numbers
  '& .fc .fc-daygrid-day-top': {
    display: 'grid',
    '& .fc-daygrid-day-number': {
      textAlign: 'center',
      marginTop: 12,
      marginBottom: 12,
      color: theme.palette.text.secondary,
      fontWeight: 500,
      fontSize: '0.85rem',
    }
  },
  // Column header (dom, seg, ter...)
  '& .fc .fc-col-header-cell': {
    backgroundColor: alpha(theme.palette.secondary.light, 0.4),
    ...theme.applyStyles('dark', {
      backgroundColor: alpha(theme.palette.secondary.dark, 0.12),
    }),
  },
  '& .fc .fc-col-header-cell-cushion': {
    color: theme.palette.secondary.dark,
    padding: 16,
    fontWeight: 600,
    textTransform: 'uppercase',
    fontSize: '0.75rem',
    letterSpacing: '0.5px',
    ...theme.applyStyles('dark', {
      color: theme.palette.secondary.light,
    }),
  },
  // Borders
  '& .fc-theme-standard td, & .fc-theme-standard th': {
    borderColor: theme.palette.divider,
  },
  '& .fc-theme-standard .fc-scrollgrid': {
    borderColor: theme.palette.divider,
    borderRadius: 8,
    overflow: 'hidden',
  },
  '& .fc-theme-standard .fc-list': { overflowX: 'auto' },
  // Events
  '& .fc-direction-ltr .fc-daygrid-event.fc-event-end, .fc-direction-rtl .fc-daygrid-event.fc-event-start': {
    marginLeft: 4, marginBottom: 6, borderRadius: '6px'
  },
  '& .fc-direction-ltr .fc-daygrid-event.fc-event-start, .fc-direction-rtl .fc-daygrid-event.fc-event-end': {
    marginLeft: 4, marginBottom: 6, borderRadius: '6px'
  },
  '& .fc-h-event .fc-event-main': { padding: 4, paddingLeft: 8 },
  // Popover
  '& .fc .fc-more-popover': { border: 'none', borderRadius: '14px' },
  '& .fc .fc-more-popover .fc-popover-body': {
    backgroundColor: alpha(theme.palette.secondary.light, 0.2),
    borderBottomLeftRadius: '12px',
    borderBottomRightRadius: '12px',
    ...theme.applyStyles('dark', {
      backgroundColor: theme.palette.dark.main,
    }),
  },
  '& .fc .fc-popover-header': {
    padding: 12,
    borderTopLeftRadius: '12px',
    borderTopRightRadius: '12px',
    backgroundColor: alpha(theme.palette.secondary.light, 0.3),
    color: theme.palette.text.primary,
    ...theme.applyStyles('dark', {
      backgroundColor: theme.palette.dark.main,
    }),
  },
  // List view
  '& .fc-theme-standard .fc-list-day-cushion': {
    backgroundColor: alpha(theme.palette.secondary.light, 0.3),
    ...theme.applyStyles('dark', {
      backgroundColor: theme.palette.dark.main,
    }),
  },
  '& .fc .fc-list-event:hover td': {
    backgroundColor: alpha(theme.palette.secondary.light, 0.15),
    ...theme.applyStyles('dark', {
      backgroundColor: alpha(theme.palette.secondary.main, 0.06),
    }),
  },
  // Time grid
  '& .fc-timegrid-event-harness-inset .fc-timegrid-event, .fc-timegrid-event.fc-event-mirror, .fc-timegrid-more-link': {
    padding: 8, margin: 2
  }
}));

// View options for toolbar
const viewOptions = [
  { label: 'Mês', value: 'dayGridMonth', icon: IconLayoutGrid },
  { label: 'Semana', value: 'timeGridWeek', icon: IconTemplate },
  { label: 'Dia', value: 'timeGridDay', icon: IconLayoutList },
  { label: 'Agenda', value: 'listWeek', icon: IconListNumbers }
];

// Toolbar Component
function CalendarToolbar({ date, view, onClickNext, onClickPrev, onClickToday, onChangeView }) {
  const matchSm = useMediaQuery((theme) => theme.breakpoints.down('md'));
  const filteredOptions = matchSm 
    ? viewOptions.filter(o => o.value !== 'dayGridMonth' && o.value !== 'timeGridWeek')
    : viewOptions;

  return (
    <Grid container spacing={3} sx={{ alignItems: 'center', justifyContent: 'space-between', pb: 3 }}>
      <Grid>
        <Button variant="outlined" onClick={onClickToday}>Hoje</Button>
      </Grid>
      <Grid size={{ xs: 12, sm: 6, lg: 4 }}>
        <Stack direction="row" sx={{ alignItems: 'center', gap: { xs: 0.5, md: 3 }, justifyContent: { xs: 'space-between', sm: 'center' } }}>
          <IconButton onClick={onClickPrev} size="small"><IconChevronLeft /></IconButton>
          <Typography variant="h3" sx={{ color: 'text.primary', textTransform: 'capitalize' }}>
            {format(date, 'MMMM yyyy', { locale: ptBR })}
          </Typography>
          <IconButton onClick={onClickNext} size="small"><IconChevronRight /></IconButton>
        </Stack>
      </Grid>
      <Grid>
        <ButtonGroup variant="outlined">
          {filteredOptions.map((opt) => {
            const Icon = opt.icon;
            return (
              <Tooltip title={opt.label} key={opt.value}>
                <Button
                  disableElevation
                  variant={opt.value === view ? 'contained' : 'outlined'}
                  onClick={() => onChangeView(opt.value)}
                >
                  <Icon stroke="2" size="20px" />
                </Button>
              </Tooltip>
            );
          })}
        </ButtonGroup>
      </Grid>
    </Grid>
  );
}

CalendarToolbar.propTypes = {
  date: PropTypes.any,
  view: PropTypes.string,
  onClickNext: PropTypes.func,
  onClickPrev: PropTypes.func,
  onClickToday: PropTypes.func,
  onChangeView: PropTypes.func,
};

// Reducer
const reducer = (state, action) => {
  switch (action.type) {
    case 'LOAD_SCHEDULES': return action.payload;
    case 'UPDATE_SCHEDULE': {
      const schedule = action.payload;
      const index = state.findIndex((s) => s.id === schedule.id);
      if (index !== -1) { const newState = [...state]; newState[index] = schedule; return newState; }
      return [schedule, ...state];
    }
    case 'DELETE_SCHEDULE': return state.filter((s) => s.id !== action.payload);
    default: return state;
  }
};


// Main Component
export default function SchedulesPage() {
  const calendarRef = useRef(null);
  const matchSm = useMediaQuery((theme) => theme.breakpoints.down('md'));
  const { user, socket } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [schedules, dispatch] = useReducer(reducer, []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  
  const [date, setDate] = useState(new Date());
  const [view, setView] = useState(matchSm ? 'listWeek' : 'dayGridMonth');

  // Fetch functions
  const fetchSchedules = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/schedules');
      dispatch({ type: 'LOAD_SCHEDULES', payload: data?.schedules || data?.records || data || [] });
    } catch (err) {
      console.error('Error fetching schedules:', err);
      setError(err.response?.data?.error || 'Erro ao carregar agendamentos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSchedules();
  }, [fetchSchedules]);

  // Auto-open modal when coming from ticket chat with contactId
  useEffect(() => {
    if (searchParams.get('openModal') === 'true') {
      const contactId = searchParams.get('contactId');
      if (contactId) {
        setSelectedSchedule({ contactId: Number(contactId) });
      } else {
        setSelectedSchedule(null);
      }
      setModalOpen(true);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  // Socket events
  useEffect(() => {
    if (!socket || !user?.companyId) return;
    const handleScheduleEvent = (data) => {
      if (data.action === 'update' || data.action === 'create') {
        dispatch({ type: 'UPDATE_SCHEDULE', payload: data.schedule || data.record });
      }
      if (data.action === 'delete') {
        dispatch({ type: 'DELETE_SCHEDULE', payload: data.scheduleId || data.id });
      }
    };
    socket.on(`company${user.companyId}-schedule`, handleScheduleEvent);
    return () => { socket.off(`company${user.companyId}-schedule`, handleScheduleEvent); };
  }, [socket, user?.companyId]);

  // Calendar toolbar handlers
  const handleDateToday = () => {
    const calendarEl = calendarRef.current?.getApi();
    calendarEl?.today();
    setDate(calendarEl?.getDate() ?? new Date());
  };

  const handleViewChange = (newView) => {
    const calendarEl = calendarRef.current?.getApi();
    calendarEl?.changeView(newView);
    setView(newView);
  };

  useEffect(() => {
    handleViewChange(matchSm ? 'listWeek' : 'dayGridMonth');
  }, [matchSm]);

  const handleDatePrev = () => {
    const calendarEl = calendarRef.current?.getApi();
    calendarEl?.prev();
    setDate(calendarEl?.getDate() ?? new Date());
  };

  const handleDateNext = () => {
    const calendarEl = calendarRef.current?.getApi();
    calendarEl?.next();
    setDate(calendarEl?.getDate() ?? new Date());
  };

  // Event handlers
  const handleEventClick = (arg) => {
    const found = schedules.find((s) => String(s.id) === arg.event.id);
    if (found) {
      setSelectedSchedule(found);
      setModalOpen(true);
    }
  };

  const handleDateSelect = (arg) => {
    calendarRef.current?.getApi().unselect();
    setSelectedSchedule(null);
    setModalOpen(true);
  };

  const handleOpenModal = () => { setSelectedSchedule(null); setModalOpen(true); };
  const handleCloseModal = () => { setModalOpen(false); setSelectedSchedule(null); };

  const handleSaveSchedule = async (data) => {
    try {
      const payload = {
        body: data.body, contactId: data.contactId, sendAt: data.sendAt,
        whatsappId: data.whatsappId || null, queueId: data.queueId || null,
        openTicket: data.openTicket, statusTicket: data.statusTicket, assinar: data.assinar,
        ticketUserId: data.ticketUserId || null, userId: data.userId,
        intervalo: data.intervalo, valorIntervalo: data.valorIntervalo,
        enviarQuantasVezes: data.enviarQuantasVezes, tipoDias: data.tipoDias
      };
      let result;
      if (data.id) {
        result = await api.put(`/schedules/${data.id}`, payload);
      } else {
        result = await api.post('/schedules', payload);
      }
      fetchSchedules();
      return result?.data || { id: data.id };
    } catch (err) {
      console.error('Error saving schedule:', err);
      throw err;
    }
  };

  const handleDeleteClick = (s) => { setSelectedSchedule(s); setConfirmModalOpen(true); };

  const handleConfirmDelete = async () => {
    if (selectedSchedule) {
      try {
        await api.delete(`/schedules/${selectedSchedule.id}`);
        fetchSchedules();
      } catch (err) { console.error('Error deleting schedule:', err); }
    }
    setConfirmModalOpen(false);
    setSelectedSchedule(null);
  };

  // Transform schedules to calendar events
  const calendarEvents = schedules.map((s) => {
    const isSent = s.sentAt || ['ENVIADA', 'ENVIADO', 'SENT'].includes((s.status || '').toUpperCase());
    return {
      id: String(s.id),
      title: s.contact?.name || 'Sem contato',
      start: s.sendAt,
      end: s.sendAt,
      allDay: false,
      backgroundColor: isSent ? '#4caf50' : '#2196f3',
      borderColor: isSent ? '#388e3c' : '#1976d2',
      extendedProps: { schedule: s }
    };
  });

  if (loading) {
    return (
      <MainCard title="Agendamentos">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>
      </MainCard>
    );
  }

  if (error) {
    return (
      <MainCard title="Agendamentos">
        <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        <Box sx={{ textAlign: 'center' }}>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={fetchSchedules}>Tentar Novamente</Button>
        </Box>
      </MainCard>
    );
  }

  return (
    <MainCard
      title={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <CalendarMonthIcon />
          <Typography variant="h3">Agendamentos</Typography>
          <Chip label={schedules.length} size="small" color="primary" />
        </Box>
      }
      secondary={
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={fetchSchedules} size="small">
            Atualizar
          </Button>
          <Button variant="contained" startIcon={<AddCircleOutlineOutlinedIcon />} onClick={handleOpenModal}>
            Novo Agendamento
          </Button>
        </Box>
      }
    >
      <CalendarStyled>
        <CalendarToolbar
          date={date}
          view={view}
          onClickNext={handleDateNext}
          onClickPrev={handleDatePrev}
          onClickToday={handleDateToday}
          onChangeView={handleViewChange}
        />
        <SubCard>
          <FullCalendar
            ref={calendarRef}
            plugins={[listPlugin, dayGridPlugin, timeGridPlugin, interactionPlugin]}
            initialView={view}
            initialDate={date}
            events={calendarEvents}
            selectable
            editable={false}
            weekends
            height={matchSm ? 'auto' : 720}
            headerToolbar={false}
            locale="pt-br"
            buttonText={{
              today: 'Hoje',
              month: 'Mês',
              week: 'Semana',
              day: 'Dia',
              list: 'Agenda'
            }}
            eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
            select={handleDateSelect}
            eventClick={handleEventClick}
            noEventsContent="Nenhum agendamento neste período"
            eventContent={(eventInfo) => (
              <Box sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 0.5, 
                overflow: 'hidden',
                cursor: 'pointer'
              }}>
                <WhatsAppIcon sx={{ fontSize: 14, color: 'inherit' }} />
                <Typography variant="caption" sx={{ 
                  overflow: 'hidden', 
                  textOverflow: 'ellipsis', 
                  whiteSpace: 'nowrap',
                  color: 'inherit'
                }}>
                  {eventInfo.event.title}
                </Typography>
              </Box>
            )}
          />
        </SubCard>
      </CalendarStyled>

      <ScheduleMessageModal 
        open={modalOpen} 
        schedule={selectedSchedule} 
        onClose={handleCloseModal} 
        onSave={handleSaveSchedule} 
      />
      
      <ConfirmationModal
        open={confirmModalOpen}
        title="Excluir Agendamento"
        message={`Tem certeza que deseja excluir o agendamento para "${selectedSchedule?.contact?.name}"?`}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </MainCard>
  );
}
