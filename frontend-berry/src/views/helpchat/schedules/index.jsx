import { useEffect, useState, useCallback, useReducer, useRef, useMemo } from 'react';
import PropTypes from 'prop-types';
import { useSearchParams } from 'react-router-dom';
import { format, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// FullCalendar
import FullCalendar from '@fullcalendar/react';
import listPlugin from '@fullcalendar/list';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';

// MUI imports
import { styled, alpha, useTheme } from '@mui/material/styles';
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
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TablePagination from '@mui/material/TablePagination';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import Avatar from '@mui/material/Avatar';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Paper from '@mui/material/Paper';
import LinearProgress from '@mui/material/LinearProgress';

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
import SearchIcon from '@mui/icons-material/Search';
import {
  IconChevronLeft, IconChevronRight, IconLayoutGrid, IconTemplate,
  IconLayoutList, IconListNumbers, IconEdit, IconTrash, IconClock,
  IconCheck, IconAlertTriangle, IconSend, IconCalendarTime,
  IconRepeat, IconList, IconEye, IconCopy
} from '@tabler/icons-react';

// ── Status helpers ──
const STATUS_CONFIG = {
  PENDENTE: { label: 'Pendente', color: 'info', icon: IconClock, chipColor: '#2196f3' },
  AGENDADA: { label: 'Processando', color: 'warning', icon: IconCalendarTime, chipColor: '#ff9800' },
  ENVIADA: { label: 'Enviada', color: 'success', icon: IconCheck, chipColor: '#4caf50' },
  ERRO: { label: 'Erro', color: 'error', icon: IconAlertTriangle, chipColor: '#f44336' }
};

const getStatusConfig = (status) => {
  const key = (status || 'PENDENTE').toUpperCase();
  return STATUS_CONFIG[key] || STATUS_CONFIG.PENDENTE;
};

const getCalendarEventColor = (status) => {
  const key = (status || 'PENDENTE').toUpperCase();
  const map = { PENDENTE: '#2196f3', AGENDADA: '#ff9800', ENVIADA: '#4caf50', ERRO: '#f44336' };
  return map[key] || '#2196f3';
};

// ── Calendar Styled Component ──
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
    ...theme.applyStyles('dark', { '--fc-today-bg-color': alpha(theme.palette.secondary.main, 0.08) }),
  },
  '& .fc .fc-daygrid-day-top': { display: 'grid', '& .fc-daygrid-day-number': { textAlign: 'center', marginTop: 12, marginBottom: 12, color: theme.palette.text.secondary, fontWeight: 500, fontSize: '0.85rem' } },
  '& .fc .fc-col-header-cell': { backgroundColor: alpha(theme.palette.secondary.light, 0.4), ...theme.applyStyles('dark', { backgroundColor: alpha(theme.palette.secondary.dark, 0.12) }) },
  '& .fc .fc-col-header-cell-cushion': { color: theme.palette.secondary.dark, padding: 16, fontWeight: 600, textTransform: 'uppercase', fontSize: '0.75rem', letterSpacing: '0.5px', ...theme.applyStyles('dark', { color: theme.palette.secondary.light }) },
  '& .fc-theme-standard td, & .fc-theme-standard th': { borderColor: theme.palette.divider },
  '& .fc-theme-standard .fc-scrollgrid': { borderColor: theme.palette.divider, borderRadius: 8, overflow: 'hidden' },
  '& .fc-theme-standard .fc-list': { overflowX: 'auto' },
  '& .fc-direction-ltr .fc-daygrid-event.fc-event-end, .fc-direction-rtl .fc-daygrid-event.fc-event-start': { marginLeft: 4, marginBottom: 6, borderRadius: '6px' },
  '& .fc-direction-ltr .fc-daygrid-event.fc-event-start, .fc-direction-rtl .fc-daygrid-event.fc-event-end': { marginLeft: 4, marginBottom: 6, borderRadius: '6px' },
  '& .fc-h-event .fc-event-main': { padding: 4, paddingLeft: 8 },
  '& .fc-h-event': { border: 'none' },
  '& .fc-daygrid-event': { border: 'none' },
  // Dot events no dayGridMonth: transformar em chip colorido
  '& .fc-daygrid-dot-event': {
    backgroundColor: 'var(--fc-event-dot-color, inherit)',
    borderRadius: '6px',
    padding: '2px 6px',
    '& .fc-daygrid-event-dot': { display: 'none' },
    '& .fc-event-time': { fontWeight: 600 },
    '& .fc-event-title': { fontWeight: 500 },
    '&:hover': { opacity: 0.85 },
  },
  // List view: dot colorido por status
  '& .fc-list-event-dot': {
    borderColor: 'var(--fc-event-dot-color, inherit)',
  },
  '& .fc .fc-more-popover': { border: 'none', borderRadius: '14px' },
  '& .fc .fc-more-popover .fc-popover-body': { backgroundColor: alpha(theme.palette.secondary.light, 0.2), borderBottomLeftRadius: '12px', borderBottomRightRadius: '12px', ...theme.applyStyles('dark', { backgroundColor: theme.palette.dark.main }) },
  '& .fc .fc-popover-header': { padding: 12, borderTopLeftRadius: '12px', borderTopRightRadius: '12px', backgroundColor: alpha(theme.palette.secondary.light, 0.3), color: theme.palette.text.primary, ...theme.applyStyles('dark', { backgroundColor: theme.palette.dark.main }) },
  '& .fc-theme-standard .fc-list-day-cushion': { backgroundColor: alpha(theme.palette.secondary.light, 0.3), ...theme.applyStyles('dark', { backgroundColor: theme.palette.dark.main }) },
  '& .fc .fc-list-event:hover td': { backgroundColor: alpha(theme.palette.secondary.light, 0.15), ...theme.applyStyles('dark', { backgroundColor: alpha(theme.palette.secondary.main, 0.06) }) },
}));

// ── View options ──
const viewOptions = [
  { label: 'Mês', value: 'dayGridMonth', icon: IconLayoutGrid },
  { label: 'Semana', value: 'listWeek', icon: IconTemplate },
  { label: 'Dia', value: 'listDay', icon: IconLayoutList },
  { label: 'Agenda', value: 'listMonth', icon: IconListNumbers }
];

// ── Calendar Toolbar ──
function CalendarToolbar({ date, view, onClickNext, onClickPrev, onClickToday, onChangeView }) {
  const matchSm = useMediaQuery((theme) => theme.breakpoints.down('md'));
  const filteredOptions = matchSm
    ? viewOptions.filter(o => o.value !== 'dayGridMonth' && o.value !== 'listWeek')
    : viewOptions;

  return (
    <Grid container spacing={3} sx={{ alignItems: 'center', justifyContent: 'space-between', pb: 3 }}>
      <Grid><Button variant="outlined" onClick={onClickToday}>Hoje</Button></Grid>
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
                <Button disableElevation variant={opt.value === view ? 'contained' : 'outlined'} onClick={() => onChangeView(opt.value)}>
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

CalendarToolbar.propTypes = { date: PropTypes.any, view: PropTypes.string, onClickNext: PropTypes.func, onClickPrev: PropTypes.func, onClickToday: PropTypes.func, onChangeView: PropTypes.func };

// ── Stat Card ──
function StatCard({ title, value, icon: Icon, color, onClick, active }) {
  const theme = useTheme();
  return (
    <Paper
      variant="outlined"
      onClick={onClick}
      sx={{
        p: 2, borderRadius: 2, cursor: onClick ? 'pointer' : 'default',
        border: active ? `2px solid ${color}` : undefined,
        bgcolor: active ? alpha(color, 0.06) : 'background.paper',
        transition: 'all 0.2s',
        '&:hover': onClick ? { borderColor: color, bgcolor: alpha(color, 0.04) } : {},
        ...theme.applyStyles('dark', { bgcolor: active ? alpha(color, 0.1) : 'dark.800' })
      }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <Box sx={{ width: 44, height: 44, borderRadius: 2, bgcolor: alpha(color, 0.12), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={22} stroke={1.5} color={color} />
        </Box>
        <Stack>
          <Typography variant="h3" sx={{ color }}>{value}</Typography>
          <Typography variant="caption" color="textSecondary">{title}</Typography>
        </Stack>
      </Stack>
    </Paper>
  );
}

StatCard.propTypes = { title: PropTypes.string, value: PropTypes.number, icon: PropTypes.any, color: PropTypes.string, onClick: PropTypes.func, active: PropTypes.bool };

// ── Reducer ──
const reducer = (state, action) => {
  switch (action.type) {
    case 'LOAD_SCHEDULES': return action.payload;
    case 'UPDATE_SCHEDULE': {
      const schedule = action.payload;
      const index = state.findIndex((s) => s.id === schedule.id);
      if (index !== -1) { const ns = [...state]; ns[index] = schedule; return ns; }
      return [schedule, ...state];
    }
    case 'DELETE_SCHEDULE': return state.filter((s) => s.id !== action.payload);
    default: return state;
  }
};

// ── Main Component ──
export default function SchedulesPage() {
  const calendarRef = useRef(null);
  const theme = useTheme();
  const matchSm = useMediaQuery((theme) => theme.breakpoints.down('md'));
  const { user, socket } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [schedules, dispatch] = useReducer(reducer, []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [selectedSchedule, setSelectedSchedule] = useState(null);

  // Stats
  const [stats, setStats] = useState({ total: 0, pendente: 0, agendada: 0, enviada: 0, erro: 0 });

  // View mode: 'calendar' or 'list'
  const [mainTab, setMainTab] = useState(0);

  // Calendar state
  const [date, setDate] = useState(new Date());
  const [view, setView] = useState(matchSm ? 'listWeek' : 'dayGridMonth');

  // List state
  const [listPage, setListPage] = useState(0);
  const [listRowsPerPage, setListRowsPerPage] = useState(20);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // ── Fetch stats ──
  const fetchStats = useCallback(async () => {
    try {
      const { data } = await api.get('/schedules/stats');
      setStats(data);
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  }, []);

  // ── Fetch schedules ──
  const fetchSchedules = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/schedules', { params: { all: 'true' } });
      dispatch({ type: 'LOAD_SCHEDULES', payload: data?.schedules || data?.records || data || [] });
    } catch (err) {
      console.error('Error fetching schedules:', err);
      setError(err.response?.data?.error || 'Erro ao carregar agendamentos');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSchedules(); fetchStats(); }, [fetchSchedules, fetchStats]);

  // Auto-open modal from ticket chat
  useEffect(() => {
    if (searchParams.get('openModal') === 'true') {
      const contactId = searchParams.get('contactId');
      if (contactId) setSelectedSchedule({ contactId: Number(contactId) });
      else setSelectedSchedule(null);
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
        fetchStats();
      }
      if (data.action === 'delete') {
        dispatch({ type: 'DELETE_SCHEDULE', payload: data.scheduleId || data.id });
        fetchStats();
      }
    };
    socket.on(`company${user.companyId}-schedule`, handleScheduleEvent);
    return () => { socket.off(`company${user.companyId}-schedule`, handleScheduleEvent); };
  }, [socket, user?.companyId, fetchStats]);

  // ── Calendar handlers ──
  const handleDateToday = () => { const cal = calendarRef.current?.getApi(); cal?.today(); setDate(cal?.getDate() ?? new Date()); };
  const handleViewChange = (nv) => { const cal = calendarRef.current?.getApi(); cal?.changeView(nv); setView(nv); };
  useEffect(() => { handleViewChange(matchSm ? 'listWeek' : 'dayGridMonth'); }, [matchSm]);
  const handleDatePrev = () => { const cal = calendarRef.current?.getApi(); cal?.prev(); setDate(cal?.getDate() ?? new Date()); };
  const handleDateNext = () => { const cal = calendarRef.current?.getApi(); cal?.next(); setDate(cal?.getDate() ?? new Date()); };

  const handleEventClick = (arg) => {
    const found = schedules.find((s) => String(s.id) === arg.event.id);
    if (found) {
      const isSent = (found.status || '').toUpperCase() === 'ENVIADA';
      setSelectedSchedule(isSent ? { ...found, _readOnly: true } : found);
      setModalOpen(true);
    }
  };

  const handleDateSelect = () => { calendarRef.current?.getApi().unselect(); setSelectedSchedule(null); setModalOpen(true); };

  // Drag & drop reschedule
  const handleEventDrop = async (info) => {
    const scheduleId = info.event.id;
    const newDate = info.event.start;
    try {
      await api.put(`/schedules/${scheduleId}`, { sendAt: newDate.toISOString() });
      fetchSchedules();
      fetchStats();
    } catch (err) {
      console.error('Error rescheduling:', err);
      info.revert();
    }
  };

  // ── Modal handlers ──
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
      if (data.id) result = await api.put(`/schedules/${data.id}`, payload);
      else result = await api.post('/schedules', payload);
      fetchSchedules();
      fetchStats();
      return result?.data || { id: data.id };
    } catch (err) {
      console.error('Error saving schedule:', err);
      throw err;
    }
  };

  const handleDeleteSchedule = async (schedule) => {
    setSelectedSchedule(schedule);
    setConfirmModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (selectedSchedule) {
      try {
        await api.delete(`/schedules/${selectedSchedule.id}`);
        fetchSchedules();
        fetchStats();
      } catch (err) { console.error('Error deleting schedule:', err); }
    }
    setConfirmModalOpen(false);
    setSelectedSchedule(null);
  };

  // ── Filtered list for table ──
  const filteredSchedules = useMemo(() => {
    let list = [...schedules];
    if (statusFilter) list = list.filter(s => (s.status || '').toUpperCase() === statusFilter.toUpperCase());
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      list = list.filter(s =>
        (s.contact?.name || '').toLowerCase().includes(term) ||
        (s.body || '').toLowerCase().includes(term)
      );
    }
    return list;
  }, [schedules, statusFilter, searchTerm]);

  const paginatedSchedules = useMemo(() => {
    const start = listPage * listRowsPerPage;
    return filteredSchedules.slice(start, start + listRowsPerPage);
  }, [filteredSchedules, listPage, listRowsPerPage]);

  // Calendar events
  const calendarEvents = useMemo(() => schedules.map((s) => {
    const color = getCalendarEventColor(s.status);
    return {
      id: String(s.id),
      title: s.contact?.name || 'Sem contato',
      start: s.sendAt,
      end: s.sendAt,
      allDay: false,
      backgroundColor: color,
      borderColor: color,
      textColor: '#fff',
      extendedProps: { schedule: s }
    };
  }), [schedules]);

  // Stats filter click
  const handleStatClick = (status) => {
    setMainTab(1); // switch to list
    setStatusFilter(prev => prev === status ? '' : status);
    setListPage(0);
  };

  // Success rate
  const successRate = stats.total > 0 ? Math.round((stats.enviada / stats.total) * 100) : 0;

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
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <CalendarMonthIcon />
          <Typography variant="h3">Agendamentos</Typography>
          <Chip label={stats.total} size="small" color="primary" />
        </Stack>
      }
      secondary={
        <Stack direction="row" spacing={1}>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={() => { fetchSchedules(); fetchStats(); }} size="small">Atualizar</Button>
          <Button variant="contained" startIcon={<AddCircleOutlineOutlinedIcon />} onClick={handleOpenModal}>Novo Agendamento</Button>
        </Stack>
      }
    >
      {/* ── Stats Cards ── */}
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 6, sm: 3 }}>
          <StatCard title="Total" value={stats.total} icon={IconCalendarTime} color={theme.palette.primary.main} />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <StatCard title="Pendentes" value={stats.pendente + stats.agendada} icon={IconClock}
            color="#2196f3" onClick={() => handleStatClick('PENDENTE')} active={statusFilter === 'PENDENTE'} />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <StatCard title="Enviadas" value={stats.enviada} icon={IconCheck}
            color="#4caf50" onClick={() => handleStatClick('ENVIADA')} active={statusFilter === 'ENVIADA'} />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <StatCard title="Com Erro" value={stats.erro} icon={IconAlertTriangle}
            color="#f44336" onClick={() => handleStatClick('ERRO')} active={statusFilter === 'ERRO'} />
        </Grid>
      </Grid>

      {/* ── Success Rate Bar ── */}
      {stats.total > 0 && (
        <Stack direction="row" spacing={2} sx={{ alignItems: 'center', mb: 3, px: 0.5 }}>
          <Typography variant="body2" color="textSecondary" sx={{ minWidth: 100 }}>Taxa de envio</Typography>
          <LinearProgress variant="determinate" value={successRate}
            sx={{ flex: 1, height: 8, borderRadius: 4, bgcolor: alpha('#4caf50', 0.12), '& .MuiLinearProgress-bar': { bgcolor: '#4caf50', borderRadius: 4 } }} />
          <Typography variant="body2" fontWeight={600} sx={{ minWidth: 40, textAlign: 'right' }}>{successRate}%</Typography>
        </Stack>
      )}

      {/* ── Tabs: Calendário / Lista ── */}
      <Tabs value={mainTab} onChange={(_, v) => setMainTab(v)} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider', minHeight: 40, '& .MuiTab-root': { minHeight: 40, py: 1, textTransform: 'none', fontWeight: 500 } }}>
        <Tab icon={<CalendarMonthIcon sx={{ fontSize: 18 }} />} iconPosition="start" label="Calendário" />
        <Tab icon={<IconList size={18} />} iconPosition="start" label="Lista" />
      </Tabs>

      {/* ── Calendar Tab ── */}
      {mainTab === 0 && (
        <CalendarStyled>
          <CalendarToolbar date={date} view={view} onClickNext={handleDateNext} onClickPrev={handleDatePrev} onClickToday={handleDateToday} onChangeView={handleViewChange} />
          <SubCard>
            <FullCalendar
              ref={calendarRef}
              plugins={[listPlugin, dayGridPlugin, timeGridPlugin, interactionPlugin]}
              initialView={view}
              initialDate={date}
              events={calendarEvents}
              selectable
              editable
              eventDurationEditable={false}
              weekends
              height={matchSm ? 'auto' : 720}
              headerToolbar={false}
              locale="pt-br"
              buttonText={{ today: 'Hoje', month: 'Mês', week: 'Semana', day: 'Dia', list: 'Agenda' }}
              eventTimeFormat={{ hour: '2-digit', minute: '2-digit', hour12: false }}
              select={handleDateSelect}
              eventClick={handleEventClick}
              eventDrop={handleEventDrop}
              noEventsContent="Nenhum agendamento neste período"
              eventContent={(eventInfo) => {
                const sched = eventInfo.event.extendedProps?.schedule;
                const cfg = getStatusConfig(sched?.status);
                const StatusIcon = cfg.icon;
                const timeStr = sched?.sendAt ? format(new Date(sched.sendAt), 'HH:mm') : '';
                return (
                  <Box sx={{
                    display: 'flex', alignItems: 'center', gap: '4px',
                    cursor: 'pointer', whiteSpace: 'nowrap',
                    '&:hover .cal-actions': { display: 'flex' }
                  }}>
                    <StatusIcon size={11} stroke={2} style={{ flexShrink: 0 }} />
                    {timeStr && <Typography component="span" sx={{ fontSize: '0.65rem', fontWeight: 600, color: 'inherit', lineHeight: 1 }}>{timeStr}</Typography>}
                    <Typography component="span" sx={{ color: 'inherit', fontSize: '0.7rem', lineHeight: 1 }}>
                      {eventInfo.event.title}
                    </Typography>
                    <Box className="cal-actions" sx={{
                      display: 'none', alignItems: 'center', gap: '2px', ml: '2px',
                    }}>
                      <Box component="span" title="Duplicar" sx={{ cursor: 'pointer', display: 'flex', alignItems: 'center', p: '1px', borderRadius: '4px', '&:hover': { bgcolor: 'rgba(255,255,255,0.25)' } }}
                        onClick={(e) => {
                          e.stopPropagation();
                          const now = new Date();
                          now.setHours(now.getHours() + 1);
                          const pad = (n) => String(n).padStart(2, '0');
                          const newSendAt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
                          setSelectedSchedule({ ...sched, id: undefined, sendAt: newSendAt, status: 'PENDENTE', sentAt: null, contadorEnvio: 0 });
                          setModalOpen(true);
                        }}>
                        <IconCopy size={12} stroke={1.5} />
                      </Box>
                      <Box component="span" title="Excluir" sx={{ cursor: 'pointer', display: 'flex', alignItems: 'center', p: '1px', borderRadius: '4px', '&:hover': { bgcolor: 'rgba(255,255,255,0.25)' } }}
                        onClick={(e) => { e.stopPropagation(); handleDeleteSchedule(sched); }}>
                        <IconTrash size={12} stroke={1.5} />
                      </Box>
                    </Box>
                  </Box>
                );
              }}
            />
          </SubCard>
        </CalendarStyled>
      )}

      {/* ── List Tab ── */}
      {mainTab === 1 && (
        <Box>
          {/* Filters */}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ mb: 2 }}>
            <TextField
              size="small" placeholder="Buscar por contato ou mensagem..."
              value={searchTerm} onChange={(e) => { setSearchTerm(e.target.value); setListPage(0); }}
              slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon sx={{ fontSize: 18, color: 'text.secondary' }} /></InputAdornment> } }}
              sx={{ flex: 1, minWidth: 200 }}
            />
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel>Status</InputLabel>
              <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setListPage(0); }} label="Status">
                <MenuItem value="">Todos</MenuItem>
                <MenuItem value="PENDENTE">Pendente</MenuItem>
                <MenuItem value="ENVIADA">Enviada</MenuItem>
                <MenuItem value="ERRO">Erro</MenuItem>
              </Select>
            </FormControl>
          </Stack>

          {/* Table */}
          <TableContainer component={Paper} variant="outlined" sx={{ borderRadius: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: 'action.hover' }}>
                  <TableCell sx={{ fontWeight: 600 }}>Contato</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Mensagem</TableCell>
                  <TableCell sx={{ fontWeight: 600, minWidth: 130 }}>Agendado para</TableCell>
                  <TableCell sx={{ fontWeight: 600, minWidth: 130 }}>Enviado em</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Status</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Recorrência</TableCell>
                  <TableCell sx={{ fontWeight: 600 }}>Conexão</TableCell>
                  <TableCell align="right" sx={{ fontWeight: 600 }}>Ações</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {paginatedSchedules.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                      Nenhum agendamento encontrado
                    </TableCell>
                  </TableRow>
                ) : paginatedSchedules.map((s) => {
                  const cfg = getStatusConfig(s.status);
                  const hasRecurrence = Number(s.valorIntervalo) > 0;
                  const intervalLabels = { 1: 'dia(s)', 2: 'semana(s)', 3: 'mês(es)', 4: 'min' };
                  const recurrenceText = hasRecurrence
                    ? `A cada ${s.valorIntervalo} ${intervalLabels[s.intervalo] || '?'} (${s.contadorEnvio || 0}/${s.enviarQuantasVezes || 0})`
                    : '—';
                  const isSent = (s.status || '').toUpperCase() === 'ENVIADA';
                  const isError = (s.status || '').toUpperCase() === 'ERRO';

                  return (
                    <TableRow key={s.id} hover sx={{ '&:last-child td': { borderBottom: 0 } }}>
                      <TableCell>
                        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                          <Avatar src={s.contact?.urlPicture} sx={{ width: 30, height: 30, fontSize: '0.75rem' }}>
                            {(s.contact?.name || '?')[0]}
                          </Avatar>
                          <Typography variant="body2" noWrap sx={{ maxWidth: 140 }}>{s.contact?.name || '—'}</Typography>
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <Tooltip title={s.body || ''} placement="top">
                          <Typography variant="body2" noWrap sx={{ maxWidth: 200, color: 'text.secondary' }}>
                            {s.body || '—'}
                          </Typography>
                        </Tooltip>
                      </TableCell>
                      <TableCell>
                        <Stack>
                          <Typography variant="body2" sx={{ fontSize: '0.8rem' }}>
                            {s.sendAt ? format(new Date(s.sendAt), 'dd/MM/yyyy HH:mm') : '—'}
                          </Typography>
                          {s.sendAt && !isSent && (
                            <Typography variant="caption" color="textSecondary">
                              {formatDistanceToNow(new Date(s.sendAt), { addSuffix: true, locale: ptBR })}
                            </Typography>
                          )}
                        </Stack>
                      </TableCell>
                      <TableCell>
                        {s.sentAt ? (
                          <Typography variant="body2" sx={{ fontSize: '0.8rem', color: 'success.main' }}>
                            {format(new Date(s.sentAt), 'dd/MM/yyyy HH:mm')}
                          </Typography>
                        ) : (
                          <Typography variant="body2" color="textSecondary">—</Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Chip label={cfg.label} size="small"
                          sx={{ bgcolor: alpha(cfg.chipColor, 0.12), color: cfg.chipColor, fontWeight: 600, fontSize: '0.7rem' }} />
                      </TableCell>
                      <TableCell>
                        {hasRecurrence ? (
                          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                            <IconRepeat size={14} stroke={1.5} color={theme.palette.text.secondary} />
                            <Typography variant="caption" color="textSecondary">{recurrenceText}</Typography>
                          </Stack>
                        ) : (
                          <Typography variant="caption" color="textSecondary">Único</Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Typography variant="caption" color="textSecondary">{s.whatsapp?.name || '—'}</Typography>
                      </TableCell>
                      <TableCell align="right">
                        <Stack direction="row" spacing={0.25} sx={{ justifyContent: 'flex-end' }}>
                          {isSent ? (
                            <Tooltip title="Visualizar">
                              <IconButton size="small" onClick={() => { setSelectedSchedule({ ...s, _readOnly: true }); setModalOpen(true); }}>
                                <IconEye size={16} stroke={1.5} />
                              </IconButton>
                            </Tooltip>
                          ) : (
                            <Tooltip title="Editar">
                              <IconButton size="small" onClick={() => { setSelectedSchedule(s); setModalOpen(true); }}>
                                <IconEdit size={16} stroke={1.5} />
                              </IconButton>
                            </Tooltip>
                          )}
                          <Tooltip title="Duplicar">
                            <IconButton size="small" onClick={() => {
                              const now = new Date();
                              now.setHours(now.getHours() + 1);
                              const pad = (n) => String(n).padStart(2, '0');
                              const newSendAt = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:${pad(now.getMinutes())}`;
                              setSelectedSchedule({ ...s, id: undefined, sendAt: newSendAt, status: 'PENDENTE', sentAt: null, contadorEnvio: 0 });
                              setModalOpen(true);
                            }}>
                              <IconCopy size={16} stroke={1.5} />
                            </IconButton>
                          </Tooltip>
                          <Tooltip title="Excluir">
                            <IconButton size="small" color="error" onClick={() => handleDeleteSchedule(s)}>
                              <IconTrash size={16} stroke={1.5} />
                            </IconButton>
                          </Tooltip>
                        </Stack>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
            <TablePagination
              component="div"
              count={filteredSchedules.length}
              page={listPage}
              onPageChange={(_, p) => setListPage(p)}
              rowsPerPage={listRowsPerPage}
              onRowsPerPageChange={(e) => { setListRowsPerPage(parseInt(e.target.value, 10)); setListPage(0); }}
              rowsPerPageOptions={[10, 20, 50]}
              labelRowsPerPage="Por página:"
              labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
            />
          </TableContainer>
        </Box>
      )}

      <ScheduleMessageModal open={modalOpen} schedule={selectedSchedule} onClose={handleCloseModal} onSave={handleSaveSchedule} />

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
