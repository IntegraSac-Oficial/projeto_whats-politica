import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import moment from 'moment';
import 'moment/locale/pt-br';
import { enqueueSnackbar } from 'notistack';

// FullCalendar
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import listPlugin from '@fullcalendar/list';
import interactionPlugin from '@fullcalendar/interaction';
import ptBrLocale from '@fullcalendar/core/locales/pt-br';

// material-ui
import { styled, alpha } from '@mui/material/styles';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import FormControl from '@mui/material/FormControl';
import Grid from '@mui/material/Grid';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import OutlinedInput from '@mui/material/OutlinedInput';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import MetricCard from 'views/helpchat/dashboard/components/MetricCard';
import api from 'services/api';

// assets
import {
  IconCalendarEvent,
  IconCalendarStats,
  IconCalendarDue,
  IconCircleCheck,
  IconFilterOff,
  IconPlus
} from '@tabler/icons-react';

// ==============================|| CONSTANTS ||============================== //

const EVENT_TYPE_COLORS = {
  'Reunião':           '#1976d2',
  'Visita':            '#388e3c',
  'Comício':           '#d32f2f',
  'Audiência Pública': '#f57c00',
  'Sessão':            '#7b1fa2',
  'Inauguração':       '#00796b',
  'Evento Social':     '#c2185b',
  'Outros':            '#616161',
};

const EVENT_TYPES = ['Reunião', 'Visita', 'Comício', 'Audiência Pública', 'Sessão', 'Inauguração', 'Evento Social', 'Outros'];
const EVENT_STATUSES = ['Planejado', 'Confirmado', 'Realizado', 'Cancelado'];

// ==============================|| CALENDAR STYLED ||============================== //

const CalendarStyled = styled('div')(({ theme }) => ({
  '& .fc-license-message': { display: 'none' },
  '& .fc': {
    '--fc-bg-event-opacity': 1,
    '--fc-border-color': theme.palette.divider,
    '--fc-daygrid-event-dot-width': '10px',
    '--fc-list-event-dot-width': '10px',
    '--fc-event-border-color': 'transparent',
    '--fc-now-indicator-color': theme.palette.error.main,
    '--fc-page-bg-color': 'transparent',
    '--fc-neutral-bg-color': 'transparent',
    color: theme.palette.text.primary,
    fontFamily: theme.typography.fontFamily,
    '--fc-today-bg-color': alpha(theme.palette.secondary.light, 0.3),
  },
  '& .fc .fc-daygrid-day-top': {
    display: 'grid',
    '& .fc-daygrid-day-number': {
      textAlign: 'center', marginTop: 12, marginBottom: 12,
      color: theme.palette.text.secondary, fontWeight: 500, fontSize: '0.85rem',
    },
  },
  '& .fc .fc-col-header-cell': { backgroundColor: alpha(theme.palette.secondary.light, 0.4) },
  '& .fc .fc-col-header-cell-cushion': {
    color: theme.palette.secondary.dark, padding: 16, fontWeight: 600,
    textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.5px',
  },
  '& .fc-theme-standard td, & .fc-theme-standard th': { borderColor: theme.palette.divider },
  '& .fc-theme-standard .fc-scrollgrid': { borderColor: theme.palette.divider, borderRadius: 8, overflow: 'hidden' },
  '& .fc-direction-ltr .fc-daygrid-event.fc-event-end, .fc-direction-rtl .fc-daygrid-event.fc-event-start': { marginLeft: 4, marginBottom: 6, borderRadius: '6px' },
  '& .fc-direction-ltr .fc-daygrid-event.fc-event-start, .fc-direction-rtl .fc-daygrid-event.fc-event-end': { marginLeft: 4, marginBottom: 6, borderRadius: '6px' },
  '& .fc-h-event .fc-event-main': { padding: 4, paddingLeft: 8 },
  '& .fc-h-event': { border: 'none' },
  '& .fc-daygrid-event': { border: 'none' },
  '& .fc-daygrid-dot-event': {
    backgroundColor: 'var(--fc-event-dot-color, inherit)',
    borderRadius: '6px', padding: '2px 6px',
    '& .fc-daygrid-event-dot': { display: 'none' },
    '& .fc-event-time': { fontWeight: 600 },
    '& .fc-event-title': { fontWeight: 500 },
    '&:hover': { opacity: 0.85 },
  },
  '& .fc-list-event-dot': { borderColor: 'var(--fc-event-dot-color, inherit)' },
  '& .fc .fc-more-popover': { border: 'none', borderRadius: '14px' },
  '& .fc .fc-more-popover .fc-popover-body': { backgroundColor: alpha(theme.palette.secondary.light, 0.2), borderBottomLeftRadius: '12px', borderBottomRightRadius: '12px' },
  '& .fc .fc-popover-header': { padding: 12, borderTopLeftRadius: '12px', borderTopRightRadius: '12px', backgroundColor: alpha(theme.palette.secondary.light, 0.3), color: theme.palette.text.primary },
  '& .fc-theme-standard .fc-list-day-cushion': { backgroundColor: alpha(theme.palette.secondary.light, 0.3) },
  '& .fc .fc-list-event:hover td': { backgroundColor: alpha(theme.palette.secondary.light, 0.15) },
}));

// ==============================|| EVENT MODAL ||============================== //

function EventModal({ open, onClose, onSaved, event, users }) {
  const isEdit = !!(event && event.id);

  const getInitialForm = useCallback(() => {
    if (event && event.id) {
      return {
        title: event.title || '',
        description: event.description || '',
        type: event.type || '',
        startDate: event.startDate ? moment(event.startDate).format('YYYY-MM-DDTHH:mm') : '',
        endDate: event.endDate ? moment(event.endDate).format('YYYY-MM-DDTHH:mm') : '',
        location: event.location || '',
        userId: event.userId || '',
        status: event.status || 'Planejado',
        contacts: event.contacts || [],
        notes: event.notes || '',
      };
    }
    // Pre-fill dates when clicking on a calendar date
    const start = event?.startDate ? moment(event.startDate).format('YYYY-MM-DDTHH:mm') : '';
    const end = event?.endDate ? moment(event.endDate).format('YYYY-MM-DDTHH:mm') : '';
    return {
      title: '', description: '', type: '', startDate: start, endDate: end,
      location: '', userId: '', status: 'Planejado', contacts: [], notes: '',
    };
  }, [event]);

  const [form, setForm] = useState(getInitialForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Contacts autocomplete state
  const [contactSearch, setContactSearch] = useState('');
  const [contactOptions, setContactOptions] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(false);

  // Reset form when dialog opens / event changes
  useEffect(() => {
    if (open) {
      setForm(getInitialForm());
      setErrors({});
      setConfirmDelete(false);
      setContactSearch('');
      setContactOptions([]);
    }
  }, [open, getInitialForm]);

  // Debounced contact search
  useEffect(() => {
    if (!contactSearch || contactSearch.length < 2) return;
    const timer = setTimeout(async () => {
      setLoadingContacts(true);
      try {
        const { data } = await api.get('/contacts', { params: { searchParam: contactSearch, pageNumber: 1 } });
        setContactOptions(data.contacts || []);
      } catch {
        setContactOptions([]);
      } finally {
        setLoadingContacts(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [contactSearch]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  const validate = () => {
    const errs = {};
    if (!form.title?.trim()) errs.title = 'Título é obrigatório';
    if (!form.type) errs.type = 'Tipo é obrigatório';
    if (!form.startDate) errs.startDate = 'Data/hora início é obrigatória';
    if (!form.endDate) errs.endDate = 'Data/hora fim é obrigatória';
    if (form.startDate && form.endDate && moment(form.endDate).isSameOrBefore(moment(form.startDate))) {
      errs.endDate = 'Data/hora fim deve ser posterior ao início';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        title: form.title,
        description: form.description || null,
        type: form.type,
        startDate: moment(form.startDate).toISOString(),
        endDate: moment(form.endDate).toISOString(),
        location: form.location || null,
        userId: form.userId || null,
        status: form.status,
        notes: form.notes || null,
        contactIds: form.contacts.map((c) => c.id),
      };
      if (isEdit) {
        await api.put(`/political-events/${event.id}`, payload);
        enqueueSnackbar('Evento atualizado com sucesso', { variant: 'success' });
      } else {
        await api.post('/political-events', payload);
        enqueueSnackbar('Evento criado com sucesso', { variant: 'success' });
      }
      onSaved();
    } catch (err) {
      console.error('Error saving event:', err);
      enqueueSnackbar(err?.response?.data?.error || 'Erro ao salvar evento', { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.delete(`/political-events/${event.id}`);
      enqueueSnackbar('Evento excluído com sucesso', { variant: 'success' });
      onSaved();
    } catch (err) {
      console.error('Error deleting event:', err);
      enqueueSnackbar(err?.response?.data?.error || 'Erro ao excluir evento', { variant: 'error' });
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
        <DialogTitle>{isEdit ? 'Editar Evento' : 'Novo Evento'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Título *"
              value={form.title}
              onChange={handleChange('title')}
              error={!!errors.title}
              helperText={errors.title}
              fullWidth
            />
            <TextField
              label="Descrição"
              value={form.description}
              onChange={handleChange('description')}
              fullWidth
              multiline
              rows={2}
            />
            <TextField
              label="Tipo *"
              select
              value={form.type}
              onChange={handleChange('type')}
              error={!!errors.type}
              helperText={errors.type}
              fullWidth
            >
              {EVENT_TYPES.map((t) => (
                <MenuItem key={t} value={t}>{t}</MenuItem>
              ))}
            </TextField>
            <Stack direction="row" spacing={2}>
              <TextField
                label="Data/Hora Início *"
                type="datetime-local"
                value={form.startDate}
                onChange={handleChange('startDate')}
                error={!!errors.startDate}
                helperText={errors.startDate}
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                label="Data/Hora Fim *"
                type="datetime-local"
                value={form.endDate}
                onChange={handleChange('endDate')}
                error={!!errors.endDate}
                helperText={errors.endDate}
                fullWidth
                InputLabelProps={{ shrink: true }}
              />
            </Stack>
            <TextField
              label="Localização"
              value={form.location}
              onChange={handleChange('location')}
              fullWidth
            />
            <TextField
              label="Responsável"
              select
              value={form.userId}
              onChange={handleChange('userId')}
              fullWidth
            >
              <MenuItem value="">Nenhum</MenuItem>
              {(users || []).map((u) => (
                <MenuItem key={u.id} value={u.id}>{u.name}</MenuItem>
              ))}
            </TextField>
            <TextField
              label="Status"
              select
              value={form.status}
              onChange={handleChange('status')}
              fullWidth
            >
              {EVENT_STATUSES.map((s) => (
                <MenuItem key={s} value={s}>{s}</MenuItem>
              ))}
            </TextField>
            <Autocomplete
              multiple
              options={contactOptions}
              getOptionLabel={(opt) => opt.name || ''}
              isOptionEqualToValue={(opt, val) => opt.id === val.id}
              loading={loadingContacts}
              value={form.contacts}
              onInputChange={(_, val) => setContactSearch(val)}
              onChange={(_, val) => setForm((prev) => ({ ...prev, contacts: val }))}
              renderInput={(params) => (
                <TextField {...params} label="Contatos" placeholder="Buscar contato..." />
              )}
            />
            <TextField
              label="Notas"
              value={form.notes}
              onChange={handleChange('notes')}
              fullWidth
              multiline
              rows={2}
            />
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          {isEdit && (
            <Button color="error" onClick={() => setConfirmDelete(true)} disabled={deleting} sx={{ mr: 'auto' }}>
              Excluir
            </Button>
          )}
          <Button onClick={onClose} variant="outlined">Cancelar</Button>
          <Button variant="contained" onClick={handleSave} disabled={saving}>
            {saving ? 'Salvando...' : 'Salvar'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete confirmation dialog */}
      <Dialog open={confirmDelete} onClose={() => setConfirmDelete(false)} maxWidth="xs">
        <DialogTitle>Confirmar Exclusão</DialogTitle>
        <DialogContent>
          <Typography>Tem certeza que deseja excluir este evento? Esta ação não pode ser desfeita.</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setConfirmDelete(false)}>Cancelar</Button>
          <Button color="error" variant="contained" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Excluindo...' : 'Excluir'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

// ==============================|| AGENDA PAGE ||============================== //

export { EVENT_TYPE_COLORS, EVENT_TYPES, EVENT_STATUSES };

export default function AgendaPage() {
  // Calendar ref
  const calendarRef = useRef(null);

  // Data state
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter state
  const [filters, setFilters] = useState({
    type: '',
    status: '',
    startDate: '',
    endDate: '',
    userId: ''
  });

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);

  // Users state (for Responsável filter)
  const [users, setUsers] = useState([]);

  // ===== FETCH EVENTS =====
  const fetchEvents = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.type) params.type = filters.type;
      if (filters.status) params.status = filters.status;
      if (filters.startDate) params.startDate = filters.startDate;
      if (filters.endDate) params.endDate = filters.endDate;
      if (filters.userId) params.userId = filters.userId;

      const { data } = await api.get('/political-events', { params });
      setEvents(data.records || []);
    } catch (err) {
      console.error('Error fetching political events:', err);
      enqueueSnackbar('Erro ao carregar eventos', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  // Fetch users for Responsável filter
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const { data } = await api.get('/users/');
        setUsers(data.users || []);
      } catch (err) {
        console.error('Error fetching users:', err);
      }
    };
    fetchUsers();
  }, []);

  // ===== HANDLERS =====
  const handleNewEvent = (date) => {
    if (date) {
      setSelectedEvent({ startDate: date, endDate: date });
    } else {
      setSelectedEvent(null);
    }
    setModalOpen(true);
  };

  const handleEventClick = (event) => {
    setSelectedEvent(event);
    setModalOpen(true);
  };

  // FullCalendar: click on empty date
  const handleDateClick = (info) => {
    handleNewEvent(info.dateStr);
  };

  // FullCalendar: click on existing event
  const handleCalendarEventClick = (info) => {
    const eventData = info.event.extendedProps?.originalEvent;
    if (eventData) {
      handleEventClick(eventData);
    }
  };

  // FullCalendar: drag & drop to update dates
  const handleEventDrop = async (info) => {
    const eventId = info.event.id;
    const newStart = info.event.start?.toISOString();
    const newEnd = info.event.end?.toISOString() || newStart;
    try {
      await api.put(`/political-events/${eventId}`, { startDate: newStart, endDate: newEnd });
      fetchEvents();
    } catch (err) {
      console.error('Error updating event dates:', err);
      enqueueSnackbar('Erro ao atualizar evento', { variant: 'error' });
      info.revert();
    }
  };

  const handleModalClose = () => {
    setModalOpen(false);
    setSelectedEvent(null);
  };

  const handleEventSaved = () => {
    handleModalClose();
    fetchEvents();
  };

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleClearFilters = () => {
    setFilters({ type: '', status: '', startDate: '', endDate: '', userId: '' });
  };

  // ===== CALENDAR EVENTS MAPPING =====
  const calendarEvents = useMemo(() => events.map((event) => ({
    id: String(event.id),
    title: event.title,
    start: event.startDate,
    end: event.endDate,
    backgroundColor: EVENT_TYPE_COLORS[event.type] || EVENT_TYPE_COLORS['Outros'],
    borderColor: EVENT_TYPE_COLORS[event.type] || EVENT_TYPE_COLORS['Outros'],
    extendedProps: { originalEvent: event },
  })), [events]);

  // ===== KPI CALCULATIONS =====
  const now = moment();
  const startOfMonth = now.clone().startOf('month');
  const endOfMonth = now.clone().endOf('month');
  const startOfWeek = now.clone().startOf('isoWeek');
  const endOfWeek = now.clone().endOf('isoWeek');
  const startOfDay = now.clone().startOf('day');
  const endOfDay = now.clone().endOf('day');

  const totalThisMonth = events.filter((e) => {
    const d = moment(e.startDate);
    return d.isBetween(startOfMonth, endOfMonth, undefined, '[]');
  }).length;

  const eventsToday = events.filter((e) => {
    const d = moment(e.startDate);
    return d.isBetween(startOfDay, endOfDay, undefined, '[]');
  }).length;

  const eventsThisWeek = events.filter((e) => {
    const d = moment(e.startDate);
    return d.isBetween(startOfWeek, endOfWeek, undefined, '[]');
  }).length;

  const completedThisMonth = events.filter((e) => {
    const d = moment(e.startDate);
    return e.status === 'Realizado' && d.isBetween(startOfMonth, endOfMonth, undefined, '[]');
  }).length;

  // ===== RENDER =====
  return (
    <>
      {/* HEADER */}
      <MainCard
        title="Agenda Política"
        secondary={
          <Button variant="contained" startIcon={<IconPlus size={16} />} onClick={handleNewEvent}>
            Novo Evento
          </Button>
        }
        sx={{ mb: 2 }}
      >
        <Typography variant="body2" color="text.secondary">
          Gerencie seus eventos e compromissos políticos
        </Typography>
      </MainCard>

      {/* KPI CARDS — placeholder, will be enhanced in task 8.2 */}
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Total do Mês" value={totalThisMonth} icon={IconCalendarEvent} gradient="#1976d2" loading={loading} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Eventos Hoje" value={eventsToday} icon={IconCalendarDue} gradient="#f57c00" loading={loading} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Eventos da Semana" value={eventsThisWeek} icon={IconCalendarStats} gradient="#7b1fa2" loading={loading} />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 3 }}>
          <MetricCard title="Realizados no Mês" value={completedThisMonth} icon={IconCircleCheck} gradient="#388e3c" loading={loading} />
        </Grid>
      </Grid>

      {/* FILTERS */}
      <SubCard title="Filtros" sx={{ mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          {/* Tipo — multiple select */}
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Tipo</InputLabel>
              <Select
                multiple
                value={filters.type ? filters.type.split(',') : []}
                onChange={(e) => handleFilterChange('type', e.target.value.join(','))}
                input={<OutlinedInput label="Tipo" />}
                renderValue={(selected) => (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {selected.map((v) => (
                      <Chip key={v} label={v} size="small" />
                    ))}
                  </Box>
                )}
              >
                {EVENT_TYPES.map((t) => (
                  <MenuItem key={t} value={t}>{t}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Status — multiple select */}
          <Grid size={{ xs: 12, sm: 6, md: 3 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Status</InputLabel>
              <Select
                multiple
                value={filters.status ? filters.status.split(',') : []}
                onChange={(e) => handleFilterChange('status', e.target.value.join(','))}
                input={<OutlinedInput label="Status" />}
                renderValue={(selected) => (
                  <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
                    {selected.map((v) => (
                      <Chip key={v} label={v} size="small" />
                    ))}
                  </Box>
                )}
              >
                {EVENT_STATUSES.map((s) => (
                  <MenuItem key={s} value={s}>{s}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Data Início */}
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField
              fullWidth
              size="small"
              label="Data Início"
              type="date"
              value={filters.startDate}
              onChange={(e) => handleFilterChange('startDate', e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          {/* Data Fim */}
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <TextField
              fullWidth
              size="small"
              label="Data Fim"
              type="date"
              value={filters.endDate}
              onChange={(e) => handleFilterChange('endDate', e.target.value)}
              InputLabelProps={{ shrink: true }}
            />
          </Grid>

          {/* Responsável */}
          <Grid size={{ xs: 12, sm: 6, md: 2 }}>
            <FormControl fullWidth size="small">
              <InputLabel>Responsável</InputLabel>
              <Select
                value={filters.userId}
                onChange={(e) => handleFilterChange('userId', e.target.value)}
                input={<OutlinedInput label="Responsável" />}
              >
                <MenuItem value="">Todos</MenuItem>
                {users.map((u) => (
                  <MenuItem key={u.id} value={u.id}>{u.name}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Grid>

          {/* Limpar Filtros */}
          <Grid size={{ xs: 12 }} display="flex" justifyContent="flex-end">
            <Button
              variant="outlined"
              color="secondary"
              startIcon={<IconFilterOff size={16} />}
              onClick={handleClearFilters}
              size="small"
            >
              Limpar Filtros
            </Button>
          </Grid>
        </Grid>
      </SubCard>

      {/* CALENDAR */}
      <MainCard>
        {loading ? (
          <Stack alignItems="center" justifyContent="center" sx={{ py: 8 }}>
            <CircularProgress />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
              Carregando eventos...
            </Typography>
          </Stack>
        ) : (
          <CalendarStyled>
            <FullCalendar
              ref={calendarRef}
              plugins={[dayGridPlugin, timeGridPlugin, listPlugin, interactionPlugin]}
              initialView="dayGridMonth"
              headerToolbar={{
                left: 'prev,next today',
                center: 'title',
                right: 'dayGridMonth,timeGridWeek,timeGridDay,listWeek'
              }}
              locale={ptBrLocale}
              editable
              selectable
              events={calendarEvents}
              height={720}
              dateClick={handleDateClick}
              eventClick={handleCalendarEventClick}
              eventDrop={handleEventDrop}
              noEventsContent="Nenhum evento neste período"
              eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
            />
          </CalendarStyled>
        )}
      </MainCard>

      {/* EVENT MODAL */}
      <EventModal
        open={modalOpen}
        onClose={handleModalClose}
        onSaved={handleEventSaved}
        event={selectedEvent}
        users={users}
      />
    </>
  );
}
