import { useEffect, useState, useCallback, useMemo } from 'react';
import { format as dateFnsFormat } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// material-ui
import { useTheme, alpha } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Skeleton from '@mui/material/Skeleton';
import Select from '@mui/material/Select';
import FormControl from '@mui/material/FormControl';

// third party
import Chart from 'react-apexcharts';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import { gridSpacing } from 'store/constant';
import useAuth from 'hooks/useAuth';
import api from 'services/api';

// assets
import {
  IconTicket,
  IconClock,
  IconHourglass,
  IconMessage,
  IconUsers,
  IconUserCheck,
  IconPercentage,
  IconRefresh,
  IconFilter,
  IconMaximize,
  IconDots,
  IconCalendar,
  IconChartBar,
  IconStar,
  IconTrendingUp,
  IconPhone,
  IconPoint,
  IconArrowUp,
  IconArrowDown,
  IconClipboardList,
  IconChartDonut,
  IconClockHour4
} from '@tabler/icons-react';

// ==============================|| HELPERS ||============================== //

const formatMinutes = (minutes) => {
  if (!minutes || minutes === 0) return '0min';
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}min`;
  return `${h}h ${m}min`;
};

const getDateRange = (period) => {
  const today = new Date();
  const fmt = (d) => dateFnsFormat(d, 'yyyy-MM-dd');
  switch (period) {
    case 'today': return { date_from: fmt(today), date_to: fmt(today) };
    case 'yesterday': {
      const y = new Date(today); y.setDate(y.getDate() - 1);
      return { date_from: fmt(y), date_to: fmt(y) };
    }
    case '7days': {
      const d = new Date(today); d.setDate(d.getDate() - 6);
      return { date_from: fmt(d), date_to: fmt(today) };
    }
    case '30days': {
      const d = new Date(today); d.setDate(d.getDate() - 29);
      return { date_from: fmt(d), date_to: fmt(today) };
    }
    case 'month': {
      const first = new Date(today.getFullYear(), today.getMonth(), 1);
      return { date_from: fmt(first), date_to: fmt(today) };
    }
    default: return { date_from: fmt(today), date_to: fmt(today) };
  }
};

const PERIOD_OPTIONS = [
  { value: 'today', label: 'Hoje' },
  { value: 'yesterday', label: 'Ontem' },
  { value: '7days', label: 'Últimos 7 dias' },
  { value: '30days', label: 'Últimos 30 dias' },
  { value: 'month', label: 'Este mês' }
];

// ==============================|| METRIC CARD ||============================== //

function MetricCard({ icon: Icon, title, value, subtitle, color, sparkline }) {
  const theme = useTheme();
  const iconColor = color || theme.palette.primary.main;
  const bgColor = alpha(iconColor, 0.08);

  return (
    <Card variant="outlined" sx={{ height: '100%', borderRadius: 3 }}>
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box sx={{ width: 44, height: 44, borderRadius: 2, bgcolor: bgColor, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon size={22} stroke={1.5} color={iconColor} />
            </Box>
            <Box>
              <Typography variant="h2" fontWeight={700}>{value}</Typography>
              <Typography variant="caption" color="textSecondary">{title}</Typography>
            </Box>
          </Stack>
          {sparkline && (
            <Box sx={{ width: 60, height: 30, opacity: 0.6 }}>
              <svg viewBox="0 0 60 30" fill="none" xmlns="http://www.w3.org/2000/svg">
                <polyline points="0,25 10,20 20,15 30,18 40,10 50,12 60,5" stroke={iconColor} strokeWidth="2" fill="none" />
              </svg>
            </Box>
          )}
        </Stack>
        {subtitle && <Typography variant="caption" color="textSecondary" sx={{ mt: 0.5, display: 'block' }}>{subtitle}</Typography>}
      </CardContent>
    </Card>
  );
}

function SmallMetricCard({ icon: Icon, value, label, color }) {
  const theme = useTheme();
  const iconColor = color || theme.palette.text.secondary;
  return (
    <Card variant="outlined" sx={{ borderRadius: 2, height: '100%' }}>
      <CardContent sx={{ p: 1.5, '&:last-child': { pb: 1.5 }, textAlign: 'center' }}>
        <Icon size={18} stroke={1.5} color={iconColor} style={{ marginBottom: 4 }} />
        <Typography variant="h3" fontWeight={700}>{value}</Typography>
        <Typography variant="caption" color="textSecondary" sx={{ fontSize: '0.65rem' }}>{label}</Typography>
      </CardContent>
    </Card>
  );
}

// ==============================|| WHATSAPP DASHBOARD ||============================== //

export default function WhatsAppDashboard() {
  const theme = useTheme();
  const { user, socket } = useAuth();

  const [period, setPeriod] = useState('today');
  const [loading, setLoading] = useState(true);
  const [counters, setCounters] = useState({});
  const [attendants, setAttendants] = useState([]);
  const [topContacts, setTopContacts] = useState([]);
  const [extendedMetrics, setExtendedMetrics] = useState(null);

  const dateLabel = useMemo(() => {
    const now = new Date();
    return `Hoje (${dateFnsFormat(now, 'dd/MM/yyyy')})`;
  }, []);

  // ===== FETCH DATA =====
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const { date_from, date_to } = getDateRange(period);
      const params = { date_from, date_to, includeExtendedMetrics: 'true' };

      const [dashRes, topRes] = await Promise.all([
        api.get('/dashboard', { params }),
        api.get('/dashboard/top-contacts', { params: { date_from, date_to } }).catch(() => ({ data: [] }))
      ]);

      const data = dashRes.data;
      setCounters(data.counters || {});
      setAttendants(data.attendants || []);
      if (data.extendedMetrics) setExtendedMetrics(data.extendedMetrics);
      setTopContacts(Array.isArray(topRes.data) ? topRes.data : []);
    } catch (err) {
      console.error('Error fetching WhatsApp dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (!socket) return;
    const onRefresh = () => fetchData();
    socket.on('dashboard:viewsRefreshed', onRefresh);
    return () => socket.off('dashboard:viewsRefreshed', onRefresh);
  }, [socket, fetchData]);

  // ===== COMPUTED VALUES =====
  const totalTickets = (counters.supportHappening || 0) + (counters.supportPending || 0) + (counters.supportFinished || 0);
  const avgSupportTime = formatMinutes(counters.avgSupportTime || 0);
  const avgWaitTime = formatMinutes(counters.avgWaitTime || 0);
  const firstResponseTime = formatMinutes(counters.firstResponseTime || 0);
  const activeTickets = counters.activeTickets || 0;
  const passiveTickets = counters.passiveTickets || 0;
  const newContacts = counters.contacts || 0;
  const attendantsCount = attendants.length;
  const onlineAttendants = attendants.filter(a => a.online).length;
  const resolutionRate = counters.resolutionRate || counters.percRating || 0;
  const avgTicketsPerDay = counters.avgTicketsPerDay || 0;

  // Ticket status breakdown
  const inProgress = counters.supportHappening || 0;
  const waiting = counters.supportPending || 0;
  const finished = counters.supportFinished || 0;

  // Messages data
  const messagesReceived = extendedMetrics?.messagesReceived || 0;
  const messagesSent = extendedMetrics?.messagesSent || 0;
  const messagesProportion = messagesReceived > 0 ? Math.round((messagesSent / messagesReceived) * 100) : 0;

  // NPS
  const npsPromoters = counters.npsPromotersPerc || 0;
  const npsPassive = counters.npsPassivePerc || 0;
  const npsDetractors = counters.npsDetractorsPerc || 0;
  const npsScore = counters.npsScore || 0;
  const withRating = counters.withRating || 0;
  const withoutRating = counters.withoutRating || 0;
  const waitRating = counters.waitRating || 0;
  const totalForRating = withRating + withoutRating + waitRating;
  const ratedPerc = totalForRating > 0 ? Math.round((withRating / totalForRating) * 100) : 0;

  // Channel distribution
  const ticketsByChannel = counters.ticketsByChannel || [];
  // Queue distribution
  const ticketsByQueue = counters.ticketsByQueue || [];
  // Hourly activity
  const ticketsByHour = counters.ticketsByHour || [];
  // Daily tickets
  const ticketsByDay = counters.ticketsByDay || [];

  // ===== CHART OPTIONS =====

  // Ticket overview donut
  const ticketOverviewOptions = useMemo(() => ({
    chart: { type: 'donut', fontFamily: theme.typography.fontFamily },
    labels: ['Em Atendimento', 'Aguardando', 'Finalizados'],
    colors: [theme.palette.info.main, theme.palette.primary.main, theme.palette.error.main],
    plotOptions: { pie: { donut: { size: '70%', labels: { show: true, total: { show: true, label: 'Tickets Criados', fontSize: '12px', color: theme.palette.text.secondary, formatter: () => totalTickets } } } } },
    dataLabels: { enabled: false },
    legend: { position: 'bottom', fontSize: '12px', labels: { colors: theme.palette.text.secondary } },
    stroke: { width: 2 },
    tooltip: { theme: theme.palette.mode }
  }), [theme, totalTickets]);

  const ticketOverviewSeries = [inProgress, waiting, finished];

  // Time metrics bar
  const timeMetricsOptions = useMemo(() => ({
    chart: { type: 'bar', toolbar: { show: false }, fontFamily: theme.typography.fontFamily },
    plotOptions: { bar: { horizontal: true, borderRadius: 4, barHeight: '40%' } },
    colors: [theme.palette.primary.main, theme.palette.info.main, theme.palette.primary.dark],
    dataLabels: { enabled: true, formatter: (val) => formatMinutes(val), style: { fontSize: '11px' } },
    xaxis: { categories: ['Atendimento', 'Espera', 'Primeira Resposta'], labels: { show: false } },
    yaxis: { labels: { style: { colors: theme.palette.text.secondary, fontSize: '12px' } } },
    grid: { show: false },
    tooltip: { theme: theme.palette.mode, y: { formatter: (val) => formatMinutes(val) } },
    legend: { show: true, position: 'bottom', fontSize: '12px', labels: { colors: theme.palette.text.secondary } }
  }), [theme]);

  const timeMetricsSeries = [
    { name: 'Atendimento', data: [counters.avgSupportTime || 0, 0, 0] },
    { name: 'Espera', data: [0, counters.avgWaitTime || 0, 0] },
    { name: 'Primeira Resposta', data: [0, 0, counters.firstResponseTime || 0] }
  ];

  // NPS gauge (semi-donut)
  const npsOptions = useMemo(() => ({
    chart: { type: 'donut', fontFamily: theme.typography.fontFamily },
    labels: [`Promotores ${npsPromoters}%`, `Neutros ${npsPassive}%`, `Detratores ${npsDetractors}%`],
    colors: ['#4caf50', '#ff9800', '#f44336'],
    plotOptions: { pie: { donut: { size: '75%' } } },
    dataLabels: { enabled: false },
    legend: { position: 'bottom', fontSize: '11px', labels: { colors: theme.palette.text.secondary } },
    stroke: { width: 2 },
    tooltip: { theme: theme.palette.mode }
  }), [theme, npsPromoters, npsPassive, npsDetractors]);

  const npsSeries = [npsPromoters || 0, npsPassive || 0, npsDetractors || 0];

  // Messages bar chart
  const messagesChartOptions = useMemo(() => ({
    chart: { type: 'bar', toolbar: { show: false }, fontFamily: theme.typography.fontFamily },
    plotOptions: { bar: { borderRadius: 6, columnWidth: '50%' } },
    colors: [theme.palette.info.main, '#4caf50'],
    dataLabels: { enabled: false },
    xaxis: {
      categories: ticketsByDay.length > 0 ? ticketsByDay.map(d => { try { return dateFnsFormat(new Date(d.date + 'T12:00:00'), 'dd/MM'); } catch { return d.date; } }) : [''],
      labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' } }
    },
    yaxis: { labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' } } },
    grid: { borderColor: theme.palette.divider, strokeDashArray: 3 },
    tooltip: { theme: theme.palette.mode },
    legend: { position: 'top', horizontalAlign: 'right', fontSize: '12px', labels: { colors: theme.palette.text.secondary } }
  }), [theme, ticketsByDay]);

  const messagesChartSeries = [
    { name: 'Recebidas', data: ticketsByDay.length > 0 ? ticketsByDay.map(() => Math.round(messagesReceived / (ticketsByDay.length || 1))) : [messagesReceived] },
    { name: 'Enviadas', data: ticketsByDay.length > 0 ? ticketsByDay.map(() => Math.round(messagesSent / (ticketsByDay.length || 1))) : [messagesSent] }
  ];

  // Daily activity chart
  const dailyActivityOptions = useMemo(() => ({
    chart: { type: 'bar', toolbar: { show: false }, fontFamily: theme.typography.fontFamily },
    plotOptions: { bar: { borderRadius: 4, columnWidth: '60%' } },
    colors: [alpha(theme.palette.primary.main, 0.3)],
    dataLabels: { enabled: false },
    xaxis: {
      categories: ticketsByDay.map((_, i) => i),
      labels: { style: { colors: theme.palette.text.secondary, fontSize: '10px' } }
    },
    yaxis: { labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' } } },
    grid: { borderColor: theme.palette.divider, strokeDashArray: 3 },
    tooltip: { theme: theme.palette.mode }
  }), [theme, ticketsByDay]);

  const dailyActivitySeries = [{ name: 'Tickets', data: ticketsByDay.map(d => d.count || 0) }];

  // Attendant performance bar
  const [perfMetric, setPerfMetric] = useState('tickets');
  const sortedAttendants = useMemo(() => {
    const sorted = [...attendants].sort((a, b) => (b.tickets || 0) - (a.tickets || 0));
    return sorted.slice(0, 8);
  }, [attendants]);

  const perfChartOptions = useMemo(() => ({
    chart: { type: 'bar', toolbar: { show: false }, fontFamily: theme.typography.fontFamily },
    plotOptions: { bar: { horizontal: true, borderRadius: 4, barHeight: '60%' } },
    colors: [theme.palette.primary.main, alpha(theme.palette.primary.main, 0.4)],
    dataLabels: { enabled: true, style: { fontSize: '11px' } },
    xaxis: { labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' } } },
    yaxis: {
      categories: sortedAttendants.map(a => a.name?.split(' ')[0] || 'N/A'),
      labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' }, maxWidth: 100 }
    },
    grid: { borderColor: theme.palette.divider, strokeDashArray: 3 },
    tooltip: { theme: theme.palette.mode }
  }), [theme, sortedAttendants]);

  const perfChartSeries = [{ name: 'Total Atendimentos', data: sortedAttendants.map(a => a.tickets || 0) }];

  // Channel donut
  const channelOptions = useMemo(() => ({
    chart: { type: 'donut', fontFamily: theme.typography.fontFamily },
    labels: ticketsByChannel.length > 0 ? ticketsByChannel.map(c => c.channel || 'N/A') : ['Sem dados'],
    colors: ['#4caf50', theme.palette.info.main, '#ff9800', '#f44336', theme.palette.primary.main],
    plotOptions: { pie: { donut: { size: '65%', labels: { show: true, total: { show: true, label: 'Total', fontSize: '12px', color: theme.palette.text.secondary } } } } },
    dataLabels: { enabled: true, formatter: (val) => `${Math.round(val)}%`, style: { fontSize: '11px' } },
    legend: { position: 'bottom', fontSize: '12px', labels: { colors: theme.palette.text.secondary } },
    stroke: { width: 2 },
    tooltip: { theme: theme.palette.mode }
  }), [theme, ticketsByChannel]);

  const channelSeries = ticketsByChannel.length > 0 ? ticketsByChannel.map(c => c.count || 0) : [0];

  // Queue donut
  const queueColors = ['#1e88e5', '#43a047', '#fb8c00', '#e53935', '#8e24aa', '#00acc1', '#3949ab', '#d81b60'];
  const queueOptions = useMemo(() => ({
    chart: { type: 'donut', fontFamily: theme.typography.fontFamily },
    labels: ticketsByQueue.length > 0 ? ticketsByQueue.map(q => q.queue || 'Sem fila') : ['Sem dados'],
    colors: queueColors.slice(0, ticketsByQueue.length || 1),
    plotOptions: { pie: { donut: { size: '65%', labels: { show: true, total: { show: true, label: 'Total', fontSize: '12px', color: theme.palette.text.secondary } } } } },
    dataLabels: { enabled: true, formatter: (val) => `${Math.round(val)}%`, style: { fontSize: '11px' } },
    legend: { position: 'bottom', fontSize: '11px', labels: { colors: theme.palette.text.secondary }, itemMargin: { horizontal: 5 } },
    stroke: { width: 2 },
    tooltip: { theme: theme.palette.mode }
  }), [theme, ticketsByQueue]);

  const queueSeries = ticketsByQueue.length > 0 ? ticketsByQueue.map(q => q.count || 0) : [0];

  // Hourly activity
  const hourlyOptions = useMemo(() => ({
    chart: { type: 'bar', toolbar: { show: false }, fontFamily: theme.typography.fontFamily },
    plotOptions: { bar: { borderRadius: 4, columnWidth: '65%' } },
    colors: [theme.palette.secondary.main],
    dataLabels: { enabled: false },
    xaxis: {
      categories: ticketsByHour.map(h => `${h.hour}h`),
      labels: { style: { colors: theme.palette.text.secondary, fontSize: '10px' } }
    },
    yaxis: { labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' } } },
    grid: { borderColor: theme.palette.divider, strokeDashArray: 3 },
    tooltip: { theme: theme.palette.mode }
  }), [theme, ticketsByHour]);

  const hourlySeries = [{ name: 'Tickets', data: ticketsByHour.map(h => h.count || 0) }];

  // ===== RENDER =====
  return (
    <Grid container spacing={gridSpacing}>
      {/* ===== HEADER BAR ===== */}
      <Grid size={12}>
        <MainCard>
          <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" gap={1}>
            <Stack direction="row" alignItems="center" spacing={1.5}>
              <IconCalendar size={20} stroke={1.5} color={theme.palette.text.secondary} />
              <Typography variant="subtitle1">{dateLabel}</Typography>
              <Chip label={PERIOD_OPTIONS.find(p => p.value === period)?.label} color="primary" size="small" />
            </Stack>
            <Stack direction="row" spacing={1} alignItems="center">
              <FormControl size="small" sx={{ minWidth: 150 }}>
                <Select value={period} onChange={(e) => setPeriod(e.target.value)}>
                  {PERIOD_OPTIONS.map(opt => (
                    <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                  ))}
                </Select>
              </FormControl>
              <Tooltip title="Filtros">
                <IconButton size="small"><IconFilter size={18} /></IconButton>
              </Tooltip>
              <Tooltip title="Atualizar">
                <IconButton size="small" onClick={fetchData}><IconRefresh size={18} /></IconButton>
              </Tooltip>
              <Tooltip title="Tela cheia">
                <IconButton size="small"><IconMaximize size={18} /></IconButton>
              </Tooltip>
              <IconButton size="small"><IconDots size={18} /></IconButton>
            </Stack>
          </Stack>
        </MainCard>
      </Grid>

      {/* ===== TOP 3 BIG METRICS ===== */}
      <Grid size={{ xs: 12, md: 4 }}>
        <MetricCard icon={IconTicket} title="Total Tickets" value={loading ? '...' : totalTickets} color={theme.palette.primary.main} sparkline />
      </Grid>
      <Grid size={{ xs: 12, md: 4 }}>
        <MetricCard icon={IconClock} title="TM Atendimento" value={loading ? '...' : avgSupportTime} color={theme.palette.info.main} sparkline />
      </Grid>
      <Grid size={{ xs: 12, md: 4 }}>
        <MetricCard icon={IconHourglass} title="TM Espera" value={loading ? '...' : avgWaitTime} color={theme.palette.warning.main} sparkline />
      </Grid>

      {/* ===== 6 SMALL METRICS ===== */}
      <Grid size={{ xs: 6, sm: 4, md: 2 }}>
        <SmallMetricCard icon={IconClockHour4} value={loading ? '...' : firstResponseTime} label="1ª Resposta" color={theme.palette.warning.main} />
      </Grid>
      <Grid size={{ xs: 6, sm: 4, md: 2 }}>
        <SmallMetricCard icon={IconTrendingUp} value={loading ? '...' : activeTickets} label="Ativos" color="#4caf50" />
      </Grid>
      <Grid size={{ xs: 6, sm: 4, md: 2 }}>
        <SmallMetricCard icon={IconArrowDown} value={loading ? '...' : passiveTickets} label="Passivos" color={theme.palette.info.main} />
      </Grid>
      <Grid size={{ xs: 6, sm: 4, md: 2 }}>
        <SmallMetricCard icon={IconUsers} value={loading ? '...' : newContacts} label="Novos Contatos" color={theme.palette.secondary.main} />
      </Grid>
      <Grid size={{ xs: 6, sm: 4, md: 2 }}>
        <SmallMetricCard icon={IconUserCheck} value={loading ? '...' : `${onlineAttendants}/${attendantsCount}`} label="Atendentes" color={theme.palette.primary.main} />
      </Grid>
      <Grid size={{ xs: 6, sm: 4, md: 2 }}>
        <SmallMetricCard icon={IconPercentage} value={loading ? '...' : `${resolutionRate}%`} label="Resolução" color="#4caf50" />
      </Grid>

      {/* ===== ROW: TICKET OVERVIEW + TIME METRICS + NPS ===== */}
      <Grid size={{ xs: 12, md: 4 }}>
        <SubCard title={<Stack direction="row" alignItems="center" spacing={1}><IconChartDonut size={18} /><Typography variant="h5">Visão Geral de Tickets</Typography><Chip label={`${resolutionRate}% resolvidos`} size="small" color="primary" variant="outlined" /></Stack>}>
          {loading ? <Skeleton variant="rectangular" height={250} /> : (
            <Chart options={ticketOverviewOptions} series={ticketOverviewSeries} type="donut" height={280} />
          )}
        </SubCard>
      </Grid>
      <Grid size={{ xs: 12, md: 4 }}>
        <SubCard title={<Stack direction="row" alignItems="center" spacing={1}><IconClock size={18} /><Typography variant="h5">Métricas de Tempo</Typography><Chip label={`Total: ${avgSupportTime}`} size="small" color="primary" variant="outlined" /></Stack>}>
          {loading ? <Skeleton variant="rectangular" height={250} /> : (
            <Chart options={timeMetricsOptions} series={timeMetricsSeries} type="bar" height={280} />
          )}
        </SubCard>
      </Grid>
      <Grid size={{ xs: 12, md: 4 }}>
        <SubCard title={<Stack direction="row" alignItems="center" spacing={1}><IconStar size={18} /><Typography variant="h5">Índice de Avaliação</Typography><Chip label={`${ratedPerc}% avaliados`} size="small" color="primary" variant="outlined" /></Stack>}>
          <Box sx={{ textAlign: 'center', mb: 1 }}>
            <Typography variant="h1" color={npsScore >= 50 ? 'success.main' : npsScore >= 0 ? 'warning.main' : 'error.main'} fontWeight={700}>
              {loading ? '...' : npsScore}
            </Typography>
          </Box>
          {loading ? <Skeleton variant="rectangular" height={180} /> : (
            <Chart options={npsOptions} series={npsSeries} type="donut" height={200} />
          )}
          <Stack direction="row" justifyContent="space-around" sx={{ mt: 1 }}>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="caption" color="textSecondary">Aguardando</Typography>
              <Typography variant="subtitle2">{waitRating}</Typography>
            </Box>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="caption" color="textSecondary">Sem avaliação</Typography>
              <Typography variant="subtitle2">{withoutRating}</Typography>
            </Box>
            <Box sx={{ textAlign: 'center' }}>
              <Typography variant="caption" color="textSecondary">Avaliados</Typography>
              <Typography variant="subtitle2" color="primary">{withRating}</Typography>
            </Box>
          </Stack>
        </SubCard>
      </Grid>

      {/* ===== MESSAGES CHART ===== */}
      <Grid size={12}>
        <SubCard title={
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ width: '100%' }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <IconMessage size={18} />
              <Typography variant="h5">Mensagens no Período</Typography>
            </Stack>
            <Stack direction="row" spacing={1}>
              <Chip label={`${messagesReceived} recebidas`} size="small" color="info" variant="outlined" />
              <Chip label={`${messagesSent} enviadas`} size="small" color="success" variant="outlined" />
              <Chip label={`${messagesProportion}% proporção`} size="small" variant="outlined" />
            </Stack>
          </Stack>
        }>
          {loading ? <Skeleton variant="rectangular" height={300} /> : (
            <Chart options={messagesChartOptions} series={messagesChartSeries} type="bar" height={300} />
          )}
        </SubCard>
      </Grid>

      {/* ===== ROW: DAILY ACTIVITY + ATTENDANT PERFORMANCE ===== */}
      <Grid size={{ xs: 12, md: 5 }}>
        <SubCard title={<Stack direction="row" alignItems="center" spacing={1}><IconClipboardList size={18} /><Typography variant="h5">Atividade Diária</Typography></Stack>}>
          <Typography variant="h3" fontWeight={700} sx={{ mb: 2 }}>{avgTicketsPerDay.toFixed(1)} tickets/dia</Typography>
          {loading ? <Skeleton variant="rectangular" height={200} /> : (
            <Chart options={dailyActivityOptions} series={dailyActivitySeries} type="bar" height={200} />
          )}
        </SubCard>
      </Grid>
      <Grid size={{ xs: 12, md: 7 }}>
        <SubCard title={
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ width: '100%' }}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <IconUsers size={18} />
              <Typography variant="h5">Desempenho dos Atendentes</Typography>
            </Stack>
            <Chip label={`${attendantsCount} atendentes`} size="small" color="primary" variant="outlined" />
          </Stack>
        }>
          <Stack direction="row" spacing={1} sx={{ mb: 2 }}>
            <FormControl size="small" sx={{ minWidth: 160 }}>
              <Select value={perfMetric} onChange={(e) => setPerfMetric(e.target.value)}>
                <MenuItem value="tickets">Total Atendimentos</MenuItem>
              </Select>
            </FormControl>
          </Stack>
          {loading ? <Skeleton variant="rectangular" height={200} /> : (
            sortedAttendants.length > 0 ? (
              <Chart options={perfChartOptions} series={perfChartSeries} type="bar" height={200} />
            ) : (
              <Typography variant="body2" color="textSecondary" sx={{ textAlign: 'center', py: 4 }}>Nenhum dado disponível</Typography>
            )
          )}

          {/* Attendants table */}
          <TableContainer sx={{ mt: 2 }}>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Atendente</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="center">Tickets</TableCell>
                  <TableCell align="center">TM Atend.</TableCell>
                  <TableCell align="center">TM Espera</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {attendants.map((att) => (
                  <TableRow key={att.id} hover>
                    <TableCell>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Avatar sx={{ width: 28, height: 28, bgcolor: att.online ? 'success.main' : 'grey.400', fontSize: '0.75rem' }}>
                          {att.name?.[0]?.toUpperCase() || '?'}
                        </Avatar>
                        <Typography variant="body2" noWrap sx={{ maxWidth: 120 }}>{att.name || 'N/A'}</Typography>
                      </Stack>
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={att.online ? 'Online' : 'Offline'}
                        size="small"
                        color={att.online ? 'success' : 'default'}
                        variant={att.online ? 'filled' : 'outlined'}
                        sx={{ fontSize: '0.65rem', height: 20 }}
                      />
                    </TableCell>
                    <TableCell align="center">{att.tickets || 0}</TableCell>
                    <TableCell align="center">{formatMinutes(att.avgSupportTime || 0)}</TableCell>
                    <TableCell align="center">{formatMinutes(att.avgWaitTime || 0)}</TableCell>
                  </TableRow>
                ))}
                {attendants.length === 0 && (
                  <TableRow><TableCell colSpan={5} align="center"><Typography variant="body2" color="textSecondary">Nenhum atendente</Typography></TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </SubCard>
      </Grid>

      {/* ===== TOP CONTACTS ===== */}
      <Grid size={{ xs: 12, md: 5 }}>
        <SubCard title={<Stack direction="row" alignItems="center" spacing={1}><IconPhone size={18} /><Typography variant="h5">Top Contatos</Typography></Stack>}>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Contato</TableCell>
                  <TableCell align="center">Tickets</TableCell>
                  <TableCell>Fila Principal</TableCell>
                  <TableCell>TM Total</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {topContacts.slice(0, 5).map((contact, idx) => (
                  <TableRow key={contact.id || idx} hover>
                    <TableCell>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Avatar sx={{ width: 28, height: 28, fontSize: '0.7rem' }} src={contact.profilePicUrl || ''}>
                          {contact.name?.[0]?.toUpperCase() || '?'}
                        </Avatar>
                        <Typography variant="body2" noWrap sx={{ maxWidth: 100 }}>{contact.name || 'N/A'}</Typography>
                      </Stack>
                    </TableCell>
                    <TableCell align="center">{contact.ticketsCount || 0}</TableCell>
                    <TableCell>
                      <Typography variant="caption" noWrap sx={{ maxWidth: 100, display: 'block' }}>{contact.mostCommonQueue || 'Sem fila'}</Typography>
                    </TableCell>
                    <TableCell>{formatMinutes(contact.totalAttendanceTime || 0)}</TableCell>
                  </TableRow>
                ))}
                {topContacts.length === 0 && (
                  <TableRow><TableCell colSpan={4} align="center"><Typography variant="body2" color="textSecondary">Nenhum contato</Typography></TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>
        </SubCard>
      </Grid>

      {/* ===== EMPTY SPACE FOR ALIGNMENT ===== */}
      <Grid size={{ xs: 12, md: 7 }} />

      {/* ===== ROW: CHANNEL + QUEUE DISTRIBUTION ===== */}
      <Grid size={{ xs: 12, md: 6 }}>
        <SubCard title={<Stack direction="row" alignItems="center" spacing={1}><IconChartDonut size={18} /><Typography variant="h5">Distribuição por Canal</Typography></Stack>}>
          {loading ? <Skeleton variant="rectangular" height={300} /> : (
            <Chart options={channelOptions} series={channelSeries} type="donut" height={320} />
          )}
        </SubCard>
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <SubCard title={<Stack direction="row" alignItems="center" spacing={1}><IconChartDonut size={18} /><Typography variant="h5">Distribuição por Setor</Typography></Stack>}>
          {loading ? <Skeleton variant="rectangular" height={300} /> : (
            <Chart options={queueOptions} series={queueSeries} type="donut" height={320} />
          )}
        </SubCard>
      </Grid>

      {/* ===== HOURLY ACTIVITY ===== */}
      <Grid size={12}>
        <SubCard title={<Stack direction="row" alignItems="center" spacing={1}><IconClockHour4 size={18} /><Typography variant="h5">Atividade por Hora</Typography></Stack>}>
          {loading ? <Skeleton variant="rectangular" height={250} /> : (
            <Chart options={hourlyOptions} series={hourlySeries} type="bar" height={280} />
          )}
        </SubCard>
      </Grid>
    </Grid>
  );
}
