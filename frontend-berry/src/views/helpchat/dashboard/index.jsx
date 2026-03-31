import { useEffect, useState, useCallback, useMemo } from 'react';
import moment from 'moment';
import 'moment/locale/pt-br';
import { format as dateFnsFormat } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// material-ui
import { useTheme, alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

// third party
import Chart from 'react-apexcharts';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import { gridSpacing } from 'store/constant';
import useAuth from 'hooks/useAuth';
import api from 'services/api';

// dashboard metric cards
import BirthdayCard from './components/BirthdayCard';
import AttendanceCard from './components/AttendanceCard';
import PeopleCard from './components/PeopleCard';
import VisitsCard from './components/VisitsCard';

// new dashboard sections
import QuickActionBar from './components/QuickActionBar';
import AttendanceStatusSection from './components/AttendanceStatusSection';
import UpcomingAppointments from './components/UpcomingAppointments';

// assets
import {
  IconPoint, IconSun, IconMoon, IconMoonStars,
  IconLayoutKanban
} from '@tabler/icons-react';

// ==============================|| HELPERS ||============================== //

const getGreeting = () => {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return { text: 'Bom dia', Icon: IconSun };
  if (h >= 12 && h < 18) return { text: 'Boa tarde', Icon: IconSun };
  if (h >= 18 && h < 24) return { text: 'Boa noite', Icon: IconMoon };
  return { text: 'Boa madrugada', Icon: IconMoonStars };
};

/**
 * Converts a period selector value to date_from / date_to params.
 * Uses moment.js for start-of-period calculations.
 */
const getDateRange = (periodValue) => {
  const todayStr = moment().format('YYYY-MM-DD');
  switch (periodValue) {
    case 'month':
      return { date_from: moment().startOf('month').format('YYYY-MM-DD'), date_to: todayStr };
    case 'year':
      return { date_from: moment().startOf('year').format('YYYY-MM-DD'), date_to: todayStr };
    case 'today':
    default:
      return { date_from: todayStr, date_to: todayStr };
  }
};

// ==============================|| HELPCHAT DASHBOARD ||============================== //

const HelpChatDashboard = () => {
  const theme = useTheme();
  const { user, socket } = useAuth();

  const [loading, setLoading] = useState(true);
  const [counters, setCounters] = useState({});
  const [extendedMetrics, setExtendedMetrics] = useState(null);
  const [schedules, setSchedules] = useState([]);
  const [politicalEvents, setPoliticalEvents] = useState([]);
  const [pipelineStages, setPipelineStages] = useState([]);
  const [period, setPeriod] = useState('today');
  // Track API failures for secondary data so we render "Sem dados" instead of fallback/sample data
  const [schedulesError, setSchedulesError] = useState(false);
  const [politicalEventsError, setPoliticalEventsError] = useState(false);
  const [pipelineStagesError, setPipelineStagesError] = useState(false);

  const today = useMemo(() => moment().format('YYYY-MM-DD'), []);
  const greeting = useMemo(() => getGreeting(), []);
  const dateStr = useMemo(() => {
    const now = new Date();
    return dateFnsFormat(now, "EEEE, dd 'de' MMMM 'de' yyyy", { locale: ptBR })
      .replace(/^\w/, c => c.toUpperCase());
  }, []);

  // ===== FETCH =====
  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const { date_from, date_to } = getDateRange(period);
      const params = { date_from, date_to, includeExtendedMetrics: 'true' };
      const { data } = await api.get('/dashboard', { params });
      setCounters(data.counters || {});
      if (data.extendedMetrics) {
        setExtendedMetrics(data.extendedMetrics);
      }
    } catch (err) { console.error('Error fetching dashboard:', err); }
    finally { setLoading(false); }
  }, [period]);

  const fetchSecondaryData = useCallback(async () => {
    // Each API call is wrapped in its own try/catch so one failure doesn't affect the others
    const fetchSchedules = async () => {
      try {
        setSchedulesError(false);
        const { data } = await api.get('/schedules', { params: { date: today } });
        setSchedules(Array.isArray(data) ? data.slice(0, 5) : []);
      } catch (err) {
        console.error('Error fetching schedules:', err);
        setSchedules([]);
        setSchedulesError(true);
      }
    };

    const fetchPoliticalEvents = async () => {
      try {
        setPoliticalEventsError(false);
        const { data } = await api.get('/political-events/upcoming');
        setPoliticalEvents(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Error fetching political events:', err);
        setPoliticalEvents([]);
        setPoliticalEventsError(true);
      }
    };

    const fetchPipelineStages = async () => {
      try {
        setPipelineStagesError(false);
        const { data } = await api.get('/pipeline-stages/contacts-count');
        setPipelineStages(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Error fetching pipeline stages:', err);
        setPipelineStages([]);
        setPipelineStagesError(true);
      }
    };

    // Run all in parallel — each is independent
    await Promise.allSettled([fetchSchedules(), fetchPoliticalEvents(), fetchPipelineStages()]);
  }, [today]);

  useEffect(() => { if (user?.id) { fetchDashboardData(); fetchSecondaryData(); } }, [fetchDashboardData, fetchSecondaryData, user?.id]);

  useEffect(() => {
    if (!socket) return;
    const onRefresh = () => fetchDashboardData();
    socket.on('dashboard:viewsRefreshed', onRefresh);
    return () => socket.off('dashboard:viewsRefreshed', onRefresh);
  }, [socket, fetchDashboardData]);

  const connectionStatus = useMemo(() => socket?.connected ? 'connected' : 'disconnected', [socket]);


  // Pipeline chart (Berry style - stacked bar)
  const growthChartOptions = useMemo(() => ({
    chart: { type: 'bar', stacked: true, toolbar: { show: false }, fontFamily: theme.typography.fontFamily, background: 'transparent' },
    plotOptions: { bar: { borderRadius: 4, columnWidth: '50%' } },
    colors: [alpha(theme.palette.primary.main, 0.3), theme.palette.primary.dark, theme.palette.secondary.main, alpha(theme.palette.secondary.main, 0.3)],
    dataLabels: { enabled: false },
    xaxis: {
      categories: pipelineStages.length > 0 ? pipelineStages.map(s => s.name || 'N/A') : [],
      labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' } },
      axisBorder: { show: false }, axisTicks: { show: false }
    },
    yaxis: { labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' }, formatter: v => Math.round(v) } },
    grid: { borderColor: theme.palette.divider, strokeDashArray: 3 },
    tooltip: { theme: theme.palette.mode },
    legend: { position: 'bottom', labels: { colors: theme.palette.text.secondary }, fontSize: '12px' }
  }), [pipelineStages, theme]);

  const growthSeries = useMemo(() => {
    if (pipelineStages.length > 0) {
      return [{ name: 'Contatos', data: pipelineStages.map(s => s.contactsCount || s.count || 0) }];
    }
    // No data available (API failed or empty response) — return empty series
    return [];
  }, [pipelineStages]);

  // ===== RENDER =====
  return (
    <Grid container spacing={gridSpacing}>

      {/* ===== GREETING ===== */}
      <Grid size={12}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box>
            <Stack direction="row" alignItems="center" spacing={1}>
              <greeting.Icon size={24} stroke={1.5} color={theme.palette.warning.main} />
              <Typography variant="h2">{greeting.text}, {user?.name?.split(' ')[0] || 'Usuário'}</Typography>
            </Stack>
            <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>{dateStr}</Typography>
          </Box>
          <Chip size="small" icon={<IconPoint size={10} />}
            label={connectionStatus === 'connected' ? 'Tempo real ativo' : 'Desconectado'}
            sx={{ bgcolor: connectionStatus === 'connected' ? alpha(theme.palette.success.main, 0.1) : alpha(theme.palette.error.main, 0.1), color: connectionStatus === 'connected' ? 'success.dark' : 'error.dark', '& .MuiChip-icon': { color: connectionStatus === 'connected' ? 'success.main' : 'error.main' } }} />
        </Stack>
      </Grid>


      {/* ===== METRIC CARDS (novos) ===== */}
      <Grid size={12}>
        <Grid container spacing={gridSpacing}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}><BirthdayCard /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}><AttendanceCard counters={counters} loading={loading} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}><PeopleCard counters={counters} loading={loading} /></Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }}><VisitsCard /></Grid>
        </Grid>
      </Grid>

      {/* ===== QUICK ACTION BAR ===== */}
      <Grid size={12}>
        <QuickActionBar />
      </Grid>

      {/* ===== ATTENDANCE STATUS SECTION ===== */}
      <Grid size={12}>
        <AttendanceStatusSection counters={counters} loading={loading} />
      </Grid>

      {/* ===== GROWTH CHART + UPCOMING APPOINTMENTS ===== */}
      <Grid size={{ xs: 12, md: 8 }}>
        <MainCard>
          <Stack spacing={gridSpacing}>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Stack spacing={0.5}>
                <Typography variant="subtitle2" color="text.secondary">Pipeline de Conquista</Typography>
                <Typography variant="h3">{pipelineStages.reduce((s, p) => s + (p.contactsCount || p.count || 0), 0)} contatos</Typography>
              </Stack>
              <TextField select value={period} onChange={(e) => setPeriod(e.target.value)} size="small" sx={{ minWidth: 120 }}>
                <MenuItem value="today">Hoje</MenuItem>
                <MenuItem value="month">Este Mês</MenuItem>
                <MenuItem value="year">Este Ano</MenuItem>
              </TextField>
            </Stack>
            {pipelineStagesError ? (
              <Stack alignItems="center" justifyContent="center" sx={{ py: 8 }}>
                <IconLayoutKanban size={40} stroke={1} color={theme.palette.text.disabled} style={{ opacity: 0.4 }} />
                <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>Sem dados</Typography>
              </Stack>
            ) : (
              <Chart options={growthChartOptions} series={growthSeries} type="bar" height={360} />
            )}
          </Stack>
        </MainCard>
      </Grid>

      {/* ===== UPCOMING APPOINTMENTS ===== */}
      <Grid size={{ xs: 12, md: 4 }}>
        <UpcomingAppointments politicalEvents={politicalEvents} loading={loading} error={politicalEventsError} />
      </Grid>

    </Grid>
  );
};

export default HelpChatDashboard;
