import { useEffect, useState, useCallback, useReducer, useRef } from 'react';
import PropTypes from 'prop-types';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// FullCalendar
import FullCalendar from '@fullcalendar/react';
import listPlugin from '@fullcalendar/list';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';

// MUI imports
import { styled } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonGroup from '@mui/material/ButtonGroup';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Tooltip from '@mui/material/Tooltip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import Autocomplete from '@mui/material/Autocomplete';
import Stack from '@mui/material/Stack';
import useMediaQuery from '@mui/material/useMediaQuery';

// Project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import api from 'services/api';
import useAuth from 'hooks/useAuth';
import ConfirmationModal from '../connections/ConfirmationModal';

// Icons
import AddCircleOutlineOutlinedIcon from '@mui/icons-material/AddCircleOutlineOutlined';
import CloseIcon from '@mui/icons-material/Close';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ScheduleSendIcon from '@mui/icons-material/ScheduleSend';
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
    color: theme.palette.text.primary,
    fontFamily: theme.typography.fontFamily,
    '--fc-today-bg-color': theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.primary.lighter,
  },
  '& .fc .fc-daygrid-day-top': {
    display: 'grid',
    '& .fc-daygrid-day-number': { textAlign: 'center', marginTop: 12, marginBottom: 12 }
  },
  '& .fc .fc-col-header-cell': {
    backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[50],
  },
  '& .fc .fc-col-header-cell-cushion': {
    color: theme.palette.text.primary,
    padding: 16
  },
  '& .fc-theme-standard .fc-list': { overflowX: 'auto' },
  '& .fc-direction-ltr .fc-daygrid-event.fc-event-end, .fc-direction-rtl .fc-daygrid-event.fc-event-start': {
    marginLeft: 4, marginBottom: 6, borderRadius: '6px'
  },
  '& .fc-direction-ltr .fc-daygrid-event.fc-event-start, .fc-direction-rtl .fc-daygrid-event.fc-event-end': {
    marginLeft: 4, marginBottom: 6, borderRadius: '6px'
  },
  '& .fc-h-event .fc-event-main': { padding: 4, paddingLeft: 8 },
  '& .fc .fc-more-popover': { border: 'none', borderRadius: '14px' },
  '& .fc .fc-more-popover .fc-popover-body': {
    backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[200],
    borderBottomLeftRadius: '12px', borderBottomRightRadius: '12px'
  },
  '& .fc .fc-popover-header': {
    padding: 12, borderTopLeftRadius: '12px', borderTopRightRadius: '12px',
    backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[200],
    color: theme.palette.text.primary,
  },
  '& .fc-theme-standard .fc-list-day-cushion': {
    backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[800] : theme.palette.grey[100],
  },
  '& .fc .fc-list-event:hover td': {
    backgroundColor: theme.palette.mode === 'dark' ? theme.palette.grey[700] : theme.palette.grey[100],
  },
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

// ScheduleModal inline
function ScheduleModal({ open, schedule, contacts, whatsapps, queues, onClose, onSave }) {
  const [formData, setFormData] = useState({
    body: '', contactId: '', sendAt: '', whatsappId: '', queueId: '',
    openTicket: 'disabled', statusTicket: 'closed', assinar: false
  });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      const now = new Date();
      now.setHours(now.getHours() + 1);
      const defaultSendAt = now.toISOString().slice(0, 16);
      
      if (schedule) {
        const sendAtDate = schedule.sendAt ? new Date(schedule.sendAt).toISOString().slice(0, 16) : defaultSendAt;
        setFormData({
          body: schedule.body || '',
          contactId: schedule.contactId || '',
          sendAt: sendAtDate,
          whatsappId: schedule.whatsappId || '',
          queueId: schedule.queueId || '',
          openTicket: schedule.openTicket || 'disabled',
          statusTicket: schedule.statusTicket || 'closed',
          assinar: schedule.assinar || false
        });
      } else {
        setFormData({
          body: '', contactId: '', sendAt: defaultSendAt,
          whatsappId: whatsapps.length === 1 ? whatsapps[0].id : '',
          queueId: '', openTicket: 'disabled', statusTicket: 'closed', assinar: false
        });
      }
      setErrors({});
    }
  }, [open, schedule, whatsapps]);

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.body.trim()) newErrors.body = 'Mensagem obrigatória';
    if (!formData.contactId) newErrors.contactId = 'Contato obrigatório';
    if (!formData.sendAt) newErrors.sendAt = 'Data/hora obrigatória';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await onSave({ ...formData, id: schedule?.id });
    } catch (err) {
      console.error('Error saving schedule:', err);
    } finally {
      setSaving(false);
    }
  };

  const selectedContact = contacts.find(c => c.id === formData.contactId) || null;

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <CalendarMonthIcon color="primary" />
            <Typography variant="h4">{schedule ? 'Editar Agendamento' : 'Novo Agendamento'}</Typography>
          </Box>
          <IconButton onClick={onClose} size="small"><CloseIcon /></IconButton>
        </Box>
      </DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 6 }}>
            <Autocomplete
              fullWidth size="small" options={contacts}
              getOptionLabel={(option) => option.name || ''}
              value={selectedContact}
              onChange={(e, newValue) => {
                setFormData(prev => ({ ...prev, contactId: newValue?.id || '' }));
                if (errors.contactId) setErrors(prev => ({ ...prev, contactId: null }));
              }}
              renderInput={(params) => (
                <TextField {...params} label="Contato" error={!!errors.contactId} helperText={errors.contactId} required />
              )}
              renderOption={(props, option) => (
                <li {...props} key={option.id}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    <WhatsAppIcon sx={{ color: '#25d366', fontSize: 18 }} />
                    {option.name}
                  </Box>
                </li>
              )}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth size="small" label="Data e Hora do Envio" name="sendAt" type="datetime-local"
              value={formData.sendAt} onChange={handleChange}
              error={!!errors.sendAt} helperText={errors.sendAt} required
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Conexão WhatsApp</InputLabel>
              <Select name="whatsappId" value={formData.whatsappId} onChange={handleChange} label="Conexão WhatsApp">
                <MenuItem value="">Selecione...</MenuItem>
                {whatsapps.map((w) => (<MenuItem key={w.id} value={w.id}>{w.name}</MenuItem>))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Fila</InputLabel>
              <Select name="queueId" value={formData.queueId} onChange={handleChange} label="Fila">
                <MenuItem value="">Nenhuma</MenuItem>
                {queues.map((q) => (<MenuItem key={q.id} value={q.id}>{q.name}</MenuItem>))}
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Abrir Ticket</InputLabel>
              <Select name="openTicket" value={formData.openTicket} onChange={handleChange} label="Abrir Ticket">
                <MenuItem value="disabled">Desabilitado</MenuItem>
                <MenuItem value="enabled">Habilitado</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12, md: 6 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Status do Ticket</InputLabel>
              <Select name="statusTicket" value={formData.statusTicket} onChange={handleChange} label="Status do Ticket">
                <MenuItem value="closed">Fechado</MenuItem>
                <MenuItem value="open">Aberto</MenuItem>
                <MenuItem value="pending">Pendente</MenuItem>
              </Select>
            </FormControl>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <FormControlLabel
              control={<Switch name="assinar" checked={formData.assinar} onChange={handleChange} />}
              label="Assinar mensagem com nome do usuário"
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth label="Mensagem" name="body" value={formData.body} onChange={handleChange}
              error={!!errors.body} helperText={errors.body || 'Use variáveis: {{name}}, {{firstName}}, {{phoneNumber}}'}
              required multiline rows={5} placeholder="Digite a mensagem que será enviada..."
            />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">Cancelar</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={saving} 
          startIcon={saving ? <CircularProgress size={16} /> : <ScheduleSendIcon />}>
          {schedule ? 'Salvar' : 'Agendar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

ScheduleModal.propTypes = {
  open: PropTypes.bool.isRequired,
  schedule: PropTypes.object,
  contacts: PropTypes.array.isRequired,
  whatsapps: PropTypes.array.isRequired,
  queues: PropTypes.array.isRequired,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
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
  
  const [schedules, dispatch] = useReducer(reducer, []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [contacts, setContacts] = useState([]);
  const [whatsapps, setWhatsapps] = useState([]);
  const [queues, setQueues] = useState([]);
  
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

  const fetchContacts = useCallback(async () => {
    try {
      const { data } = await api.get('/contacts/list');
      setContacts(data || []);
    } catch (err) { console.error('Error fetching contacts:', err); }
  }, []);

  const fetchWhatsapps = useCallback(async () => {
    try {
      const { data } = await api.get('/whatsapp/filter', { params: { session: 0, channel: 'whatsapp' } });
      setWhatsapps(data || []);
    } catch (err) { console.error('Error fetching whatsapps:', err); }
  }, []);

  const fetchQueues = useCallback(async () => {
    try {
      const { data } = await api.get('/queue');
      setQueues(data || []);
    } catch (err) { console.error('Error fetching queues:', err); }
  }, []);

  useEffect(() => {
    fetchSchedules();
    fetchContacts();
    fetchWhatsapps();
    fetchQueues();
  }, [fetchSchedules, fetchContacts, fetchWhatsapps, fetchQueues]);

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
        openTicket: data.openTicket, statusTicket: data.statusTicket, assinar: data.assinar
      };
      if (data.id) {
        await api.put(`/schedules/${data.id}`, payload);
      } else {
        await api.post('/schedules', payload);
      }
      fetchSchedules();
      handleCloseModal();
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

      <ScheduleModal 
        open={modalOpen} 
        schedule={selectedSchedule} 
        contacts={contacts}
        whatsapps={whatsapps}
        queues={queues}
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
