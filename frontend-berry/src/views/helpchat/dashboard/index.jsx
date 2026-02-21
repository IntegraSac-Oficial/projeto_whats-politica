import { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import moment from 'moment';
import 'moment/locale/pt-br';

// material-ui
import { useTheme } from '@mui/material/styles';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Avatar from '@mui/material/Avatar';
import Divider from '@mui/material/Divider';
import CardContent from '@mui/material/CardContent';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Card from '@mui/material/Card';
import Collapse from '@mui/material/Collapse';
import CircularProgress from '@mui/material/CircularProgress';

// third party
import Chart from 'react-apexcharts';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SkeletonEarningCard from 'ui-component/cards/Skeleton/EarningCard';
import SkeletonTotalGrowthBarChart from 'ui-component/cards/Skeleton/TotalGrowthBarChart';
import SkeletonPopularCard from 'ui-component/cards/Skeleton/PopularCard';
import { gridSpacing } from 'store/constant';
import useAuth from 'hooks/useAuth';
import api from 'services/api';
import { getBackendUrl } from 'config';

// assets - Tabler icons
import {
  IconRefresh, IconHeadset,
  IconClock, IconTrendingUp, IconStar, IconPoint, IconHourglass,
  IconMessageReply, IconUserPlus, IconArrowBackUp, IconUsers, IconFilter,
  IconCalendar, IconMaximize, IconMinimize,
  IconMessage, IconAddressBook,
  IconEye, IconEyeOff,
  IconSortDescending, IconSortAscending,
  IconChartBar, IconChartDonut, IconChartPie, IconBrandWhatsapp, IconLayoutGrid
} from '@tabler/icons-react';

// ==============================|| PERIOD OPTIONS ||============================== //

const PERIOD_OPTIONS = [
  { value: 'today', label: 'Hoje' },
  { value: 'yesterday', label: 'Ontem' },
  { value: 'last7', label: 'Últimos 7 dias' },
  { value: 'week', label: 'Esta Semana' },
  { value: 'month', label: 'Este Mês' },
  { value: 'lastMonth', label: 'Mês Passado' },
  { value: 'custom', label: 'Personalizado' }
];

const REFRESH_OPTIONS = [
  { value: 'manual', label: 'Manual' },
  { value: '1', label: '1 min' },
  { value: '5', label: '5 min' },
  { value: '15', label: '15 min' },
  { value: '30', label: '30 min' }
];

const DEFAULT_SECTIONS = {
  metrics: true,
  overview: true,
  messages: true,
  attendants: true,
  distribution: true,
  hourly: true,
  nps: true
};

// ==============================|| HELPERS ||============================== //

const formatTime = (minutes) => {
  if (!minutes || minutes === 0) return '0min';
  const hours = Math.floor(minutes / 60);
  const mins = Math.round(minutes % 60);
  if (hours > 0) return `${hours}h ${mins}min`;
  return `${mins}min`;
};

// ==============================|| HELPCHAT DASHBOARD ||============================== //

const HelpChatDashboard = () => {
  const theme = useTheme();
  const { user, socket } = useAuth();

  // States
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [counters, setCounters] = useState({});
  const [extendedMetrics, setExtendedMetrics] = useState(null);
  const [attendants, setAttendants] = useState([]);
  const [messagesData, setMessagesData] = useState([]);
  const [topContacts, setTopContacts] = useState([]);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Filters
  const today = useMemo(() => moment().format('YYYY-MM-DD'), []);
  const [dateStart, setDateStart] = useState(today);
  const [dateEnd, setDateEnd] = useState(today);
  const [queueId, setQueueId] = useState('');
  const [queues, setQueues] = useState([]);
  const [period, setPeriod] = useState('today');
  const [showFilters, setShowFilters] = useState(false);

  // Preferences (persisted)
  const [visibleSections, setVisibleSections] = useState(() => {
    try {
      const saved = localStorage.getItem('dashboardVisibleSections');
      return saved ? JSON.parse(saved) : DEFAULT_SECTIONS;
    } catch { return DEFAULT_SECTIONS; }
  });

  const [refreshInterval, setRefreshInterval] = useState(() => {
    try { return localStorage.getItem('dashboardRefreshInterval') || 'manual'; }
    catch { return 'manual'; }
  });

  // Attendant ranking
  const [attSortField, setAttSortField] = useState('tickets');
  const [attSortDir, setAttSortDir] = useState('desc');

  const ATT_SORT_OPTIONS = [
    { value: 'tickets', label: 'Total Atendimentos' },
    { value: 'rating', label: 'Pontuação' },
    { value: 'avgSupportTime', label: 'TM Atendimento' },
    { value: 'avgWaitTime', label: 'TM Espera' },
    { value: 'countRating', label: 'Avaliados' }
  ];

  const refreshTimerRef = useRef(null);

  // Persist preferences
  useEffect(() => {
    localStorage.setItem('dashboardVisibleSections', JSON.stringify(visibleSections));
  }, [visibleSections]);

  useEffect(() => {
    localStorage.setItem('dashboardRefreshInterval', refreshInterval);
  }, [refreshInterval]);

  // Handle period change
  const handlePeriodChange = useCallback((value) => {
    setPeriod(value);
    const now = moment();
    switch (value) {
      case 'today':
        setDateStart(now.format('YYYY-MM-DD'));
        setDateEnd(now.format('YYYY-MM-DD'));
        break;
      case 'yesterday': {
        const y = moment().subtract(1, 'days').format('YYYY-MM-DD');
        setDateStart(y); setDateEnd(y);
        break;
      }
      case 'last7':
        setDateStart(moment().subtract(6, 'days').format('YYYY-MM-DD'));
        setDateEnd(now.format('YYYY-MM-DD'));
        break;
      case 'week':
        setDateStart(moment().startOf('week').format('YYYY-MM-DD'));
        setDateEnd(now.format('YYYY-MM-DD'));
        break;
      case 'month':
        setDateStart(moment().startOf('month').format('YYYY-MM-DD'));
        setDateEnd(now.format('YYYY-MM-DD'));
        break;
      case 'lastMonth':
        setDateStart(moment().subtract(1, 'month').startOf('month').format('YYYY-MM-DD'));
        setDateEnd(moment().subtract(1, 'month').endOf('month').format('YYYY-MM-DD'));
        break;
      default: break;
    }
  }, []);

  // Fetch queues
  const fetchQueues = useCallback(async () => {
    try {
      const { data } = await api.get('/queue');
      setQueues(data || []);
    } catch (err) { console.error('Error fetching queues:', err); }
  }, []);

  // Fetch dashboard data
  const fetchDashboardData = useCallback(async (force = false) => {
    if (force) setRefreshing(true); else setLoading(true);
    try {
      const params = {
        date_from: dateStart, date_to: dateEnd, includeExtendedMetrics: 'true',
        ...(queueId && { queueIds: JSON.stringify([queueId]) })
      };
      const { data } = await api.get('/dashboard', { params });
      setCounters(data.counters || {});
      setAttendants(data.attendants || []);
      if (data.extendedMetrics) setExtendedMetrics(data.extendedMetrics);
    } catch (err) { console.error('Error fetching dashboard:', err); }
    finally { setLoading(false); setRefreshing(false); }
  }, [dateStart, dateEnd, queueId]);

  // Fetch messages chart data (uses /messages-allMe endpoint)
  const fetchMessagesData = useCallback(async () => {
    try {
      const params = { dateStart, dateEnd, ...(queueId && { queueId }) };
      const [receivedRes, sentRes] = await Promise.all([
        api.get('/messages-allMe', { params: { ...params, fromMe: false } }),
        api.get('/messages-allMe', { params: { ...params, fromMe: true } })
      ]);
      const receivedCount = Number(receivedRes.data.count || 0);
      const sentCount = Number(sentRes.data.count || 0);

      // Build daily distribution across the date range
      const start = moment(dateStart);
      const end = moment(dateEnd);
      const days = [];
      const cur = start.clone();
      while (cur.isSameOrBefore(end, 'day')) {
        days.push(cur.format('YYYY-MM-DD'));
        cur.add(1, 'day');
      }
      const numDays = days.length || 1;
      const result = days.map(day => ({
        date: day,
        received: Math.round(receivedCount / numDays),
        sent: Math.round(sentCount / numDays)
      }));
      setMessagesData(result);
    } catch (err) { console.error('Error fetching messages:', err); setMessagesData([]); }
  }, [dateStart, dateEnd, queueId]);

  // Fetch top contacts
  const fetchTopContacts = useCallback(async () => {
    try {
      const { data } = await api.get('/dashboard/top-contacts', { params: { date_from: dateStart, date_to: dateEnd } });
      setTopContacts(Array.isArray(data) ? data : []);
    } catch (err) { console.error('Error fetching top contacts:', err); setTopContacts([]); }
  }, [dateStart, dateEnd]);

  // Initial load
  useEffect(() => { fetchQueues(); }, [fetchQueues]);

  useEffect(() => {
    if (user?.id) {
      fetchDashboardData();
      fetchMessagesData();
      fetchTopContacts();
    }
  }, [fetchDashboardData, fetchMessagesData, fetchTopContacts, user?.id]);

  // Auto-refresh
  useEffect(() => {
    if (refreshTimerRef.current) { clearInterval(refreshTimerRef.current); refreshTimerRef.current = null; }
    if (refreshInterval && refreshInterval !== 'manual') {
      const mins = parseInt(refreshInterval, 10);
      if (!isNaN(mins) && mins > 0) {
        refreshTimerRef.current = setInterval(() => { fetchDashboardData(true); }, mins * 60 * 1000);
      }
    }
    return () => { if (refreshTimerRef.current) clearInterval(refreshTimerRef.current); };
  }, [refreshInterval, fetchDashboardData]);

  // Socket real-time
  useEffect(() => {
    if (!socket) return;
    const onRefresh = () => fetchDashboardData(true);
    socket.on('dashboard:viewsRefreshed', onRefresh);
    return () => { socket.off('dashboard:viewsRefreshed', onRefresh); };
  }, [socket, fetchDashboardData]);

  // Fullscreen
  const toggleFullscreen = useCallback(() => {
    setIsFullscreen(prev => !prev);
  }, []);

  useEffect(() => {
    if (!isFullscreen) return;
    const handleEsc = (e) => { if (e.key === 'Escape') setIsFullscreen(false); };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isFullscreen]);

  // Computed
  const onlineUsers = useMemo(() => attendants.filter(a => a.online).length, [attendants]);
  const totalTickets = (counters?.supportFinished || 0) + (counters?.supportHappening || 0) + (counters?.supportPending || 0);
  const resolutionRate = extendedMetrics?.resolutionRate || 0;

  const sortedAttendants = useMemo(() => {
    if (!attendants?.length) return [];
    return [...attendants].sort((a, b) => {
      const aVal = a[attSortField] || 0;
      const bVal = b[attSortField] || 0;
      return attSortDir === 'desc' ? bVal - aVal : aVal - bVal;
    });
  }, [attendants, attSortField, attSortDir]);

  const rankingChartOptions = useMemo(() => {
    const top5 = sortedAttendants.slice(0, 5);
    return {
      chart: { type: 'bar', toolbar: { show: false }, fontFamily: theme.typography.fontFamily },
      plotOptions: { bar: { horizontal: true, borderRadius: 4, barHeight: '60%', distributed: true } },
      colors: [theme.palette.primary.main, theme.palette.secondary.main, theme.palette.info.main, theme.palette.warning.main, theme.palette.error.main],
      dataLabels: {
        enabled: true,
        formatter: (val) => (attSortField === 'avgSupportTime' || attSortField === 'avgWaitTime') ? formatTime(val) : attSortField === 'rating' ? Number(val).toFixed(1) : val,
        style: { fontSize: '11px', colors: [theme.palette.text.secondary] }
      },
      xaxis: { categories: top5.map(a => a.name || '?'), labels: { style: { colors: theme.palette.text.secondary } } },
      yaxis: { labels: { style: { colors: theme.palette.text.secondary } } },
      grid: { borderColor: theme.palette.divider, xaxis: { lines: { show: false } }, yaxis: { lines: { show: false } } },
      tooltip: {
        theme: theme.palette.mode,
        y: { formatter: (val) => (attSortField === 'avgSupportTime' || attSortField === 'avgWaitTime') ? formatTime(val) : attSortField === 'rating' ? Number(val).toFixed(1) + ' ★' : val }
      },
      legend: { show: false }
    };
  }, [sortedAttendants, attSortField, theme]);

  const rankingChartSeries = useMemo(() => {
    const top5 = sortedAttendants.slice(0, 5);
    const label = ATT_SORT_OPTIONS.find(o => o.value === attSortField)?.label || '';
    return [{ name: label, data: top5.map(a => a[attSortField] || 0) }];
  }, [sortedAttendants, attSortField]);

  const handleRefresh = useCallback(() => {
    fetchDashboardData(true);
    fetchMessagesData();
    fetchTopContacts();
  }, [fetchDashboardData, fetchMessagesData, fetchTopContacts]);

  const toggleSection = useCallback((key) => {
    setVisibleSections(prev => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const getDateRangeText = useCallback(() => {
    const s = moment(dateStart); const e = moment(dateEnd);
    if (s.isSame(e, 'day')) {
      if (s.isSame(moment(), 'day')) return `Hoje (${s.format('DD/MM/YYYY')})`;
      return s.format('DD/MM/YYYY');
    }
    return `${s.format('DD/MM')} até ${e.format('DD/MM/YYYY')}`;
  }, [dateStart, dateEnd]);

  // ==============================|| CHART CONFIGS ||============================== //

  const statusLabelMap = { closed: 'Finalizados', open: 'Em Atendimento', pending: 'Aguardando', nps: 'Avaliação', group: 'Grupos' };
  const statusColorMap = { closed: theme.palette.success.main, open: theme.palette.primary.main, pending: theme.palette.warning.main, nps: theme.palette.secondary.main, group: theme.palette.info.main };

  const ticketsChartOptions = useMemo(() => {
    const labels = ['Em Atendimento', 'Aguardando', 'Finalizados'];
    const total = (counters?.supportHappening || 0) + (counters?.supportPending || 0) + (counters?.supportFinished || 0);
    return {
      chart: {
        type: 'donut', fontFamily: theme.typography.fontFamily, background: 'transparent',
        foreColor: theme.palette.text.secondary, toolbar: { show: false }, parentHeightOffset: 0,
        animations: { enabled: true, easing: 'easeinout', speed: 800, dynamicAnimation: { enabled: true, speed: 350 } },
        dropShadow: { enabled: true, top: 2, left: 0, blur: 4, opacity: 0.1 }
      },
      colors: [theme.palette.primary.main, theme.palette.info.main, theme.palette.error.main],
      plotOptions: {
        pie: {
          donut: {
            size: '65%',
            labels: {
              show: true,
              name: { show: true, fontSize: '13px', fontFamily: theme.typography.fontFamily, fontWeight: 500, color: theme.palette.text.primary, offsetY: 0 },
              value: { show: true, fontSize: '18px', fontFamily: theme.typography.fontFamily, fontWeight: 600, color: theme.palette.text.primary, offsetY: 8, formatter: (val) => val },
              total: { show: true, label: 'Tickets Criados', fontSize: '14px', fontWeight: 600, fontFamily: theme.typography.fontFamily, color: theme.palette.text.primary, formatter: () => `${total}` }
            }
          },
          customScale: 0.92, offsetX: 0, offsetY: 0, dataLabels: { offset: 0 }, borderRadius: 8, startAngle: -10, endAngle: 350
        }
      },
      stroke: { width: 4, curve: 'smooth', colors: [theme.palette.background.paper], lineCap: 'round' },
      labels,
      legend: {
        position: 'bottom', fontSize: '12px', fontFamily: theme.typography.fontFamily, fontWeight: 500,
        labels: { colors: theme.palette.text.primary },
        markers: { width: 12, height: 12, radius: 6, offsetX: -2 },
        itemMargin: { horizontal: 10, vertical: 5 },
        onItemClick: { toggleDataSeries: false }, onItemHover: { highlightDataSeries: true }
      },
      dataLabels: { enabled: false },
      tooltip: {
        theme: theme.palette.mode, style: { fontSize: '12px', fontFamily: theme.typography.fontFamily },
        marker: { show: false }, x: { show: false }, fillSeriesColor: false, shared: false, followCursor: true,
        y: { title: { formatter: (seriesName) => seriesName + ': ' } }
      },
      states: { hover: { filter: { type: 'darken', value: 0.9 } }, active: { filter: { type: 'darken', value: 0.85 } } },
      responsive: [{ breakpoint: 600, options: { chart: { height: 240 }, legend: { position: 'bottom', fontSize: '10px', horizontalAlign: 'center', itemMargin: { horizontal: 8, vertical: 2 } }, plotOptions: { pie: { customScale: 0.85, donut: { size: '70%', labels: { value: { fontSize: '16px' }, total: { fontSize: '12px' } } } } } } }]
    };
  }, [theme, counters]);

  const ticketsChartSeries = useMemo(() => [
    counters?.supportHappening || 0, counters?.supportPending || 0, counters?.supportFinished || 0
  ], [counters]);

  const validTicketsByDay = useMemo(() => {
    return (extendedMetrics?.ticketsByDay || []).filter(d => moment(d.date || d.day).isValid());
  }, [extendedMetrics]);

  const dailyChartData = useMemo(() => {
    if (!validTicketsByDay.length) return { categories: [], series: [{ name: 'Tickets', data: [] }], total: 0 };
    const start = moment(dateStart);
    const end = moment(dateEnd);
    const daysDiff = end.diff(start, 'days');
    const total = validTicketsByDay.reduce((acc, d) => acc + (Number(d.count) || 0), 0);

    if (daysDiff > 31) {
      const monthly = {};
      validTicketsByDay.forEach(d => {
        const m = moment(d.date || d.day);
        const key = m.format('YYYY-MM');
        if (!monthly[key]) monthly[key] = { label: m.format('MMM/YYYY'), count: 0 };
        monthly[key].count += Number(d.count) || 0;
      });
      const sorted = Object.keys(monthly).sort();
      return {
        categories: sorted.map(k => monthly[k].label),
        series: [{ name: 'Tickets', data: sorted.map(k => Math.round(monthly[k].count)) }],
        total: Math.round(total),
        grouped: true
      };
    }
    return {
      categories: validTicketsByDay.map(d => moment(d.date || d.day).format('DD/MM')),
      series: [{ name: 'Tickets', data: validTicketsByDay.map(d => Number(d.count) || 0) }],
      total: Math.round(total),
      grouped: false
    };
  }, [validTicketsByDay, dateStart, dateEnd]);

  const dailyChartOptions = useMemo(() => ({
    chart: {
      type: 'bar', toolbar: { show: false }, fontFamily: theme.typography.fontFamily,
      background: 'transparent', foreColor: theme.palette.text.secondary, parentHeightOffset: 0,
      animations: { enabled: true, easing: 'easeinout', speed: 800, dynamicAnimation: { enabled: true, speed: 350 } }
    },
    plotOptions: {
      bar: {
        distributed: false, borderRadius: 6,
        columnWidth: dailyChartData.grouped ? '50%' : '70%',
        dataLabels: { position: 'top' }
      }
    },
    dataLabels: {
      enabled: true, offsetY: -20,
      style: { fontSize: '11px', fontFamily: theme.typography.fontFamily, fontWeight: 500, colors: [theme.palette.text.secondary] },
      formatter: (val) => Math.round(val),
      background: { enabled: true, foreColor: theme.palette.background.paper, borderRadius: 4, padding: 4, opacity: 0.9, borderWidth: 1, borderColor: theme.palette.divider }
    },
    colors: [theme.palette.primary.main],
    xaxis: {
      categories: dailyChartData.categories,
      labels: {
        style: { fontSize: '10px', fontFamily: theme.typography.fontFamily, fontWeight: 500, colors: theme.palette.text.secondary },
        rotate: dailyChartData.grouped ? 0 : -45,
        rotateAlways: !dailyChartData.grouped && dailyChartData.categories.length > 7
      },
      axisBorder: { show: false }, axisTicks: { show: false },
      title: { text: dailyChartData.grouped ? 'Meses' : 'Dias', style: { fontSize: '10px', fontFamily: theme.typography.fontFamily, fontWeight: 500, color: theme.palette.text.secondary } }
    },
    yaxis: {
      min: 0,
      labels: { style: { fontSize: '10px', fontFamily: theme.typography.fontFamily, fontWeight: 500, colors: theme.palette.text.secondary }, formatter: (val) => Math.round(val) },
      title: { text: 'Tickets', style: { fontSize: '10px', fontFamily: theme.typography.fontFamily, fontWeight: 500, color: theme.palette.text.secondary } }
    },
    grid: { borderColor: theme.palette.divider, strokeDashArray: 4, xaxis: { lines: { show: false } }, padding: { top: 20, right: 10, bottom: 0, left: 10 } },
    tooltip: { theme: theme.palette.mode, y: { formatter: (val) => `${Math.round(val)} tickets` }, style: { fontSize: '12px', fontFamily: theme.typography.fontFamily }, marker: { show: true } },
    legend: { show: false },
    states: { hover: { filter: { type: 'darken', value: 0.9 } }, active: { filter: { type: 'darken', value: 0.85 } } },
    responsive: [{ breakpoint: 480, options: { plotOptions: { bar: { borderRadius: 4 } }, dataLabels: { style: { fontSize: '9px' } } } }]
  }), [theme, dailyChartData]);

  const hourlyChartOptions = useMemo(() => ({
    chart: { type: 'bar', toolbar: { show: false }, fontFamily: theme.typography.fontFamily },
    plotOptions: { bar: { borderRadius: 4, columnWidth: '60%' } },
    dataLabels: { enabled: false },
    colors: [theme.palette.secondary.main],
    xaxis: {
      categories: extendedMetrics?.ticketsByHour?.map(h => `${h.hour}h`) || [],
      labels: { style: { colors: theme.palette.text.secondary } }
    },
    yaxis: { min: 0, labels: { style: { colors: theme.palette.text.secondary } } },
    grid: { borderColor: theme.palette.divider },
    tooltip: { theme: theme.palette.mode }
  }), [theme, extendedMetrics]);

  const hourlyChartSeries = useMemo(() => [
    { name: 'Tickets', data: extendedMetrics?.ticketsByHour?.map(h => h.count) || [] }
  ], [extendedMetrics]);

  // Messages chart - validMessagesData still used for summary
  const validMessagesData = useMemo(() => {
    return (messagesData || []).filter(d => moment(d.date || d.day).isValid());
  }, [messagesData]);

  // Time Metrics - horizontal bar chart (old frontend style)
  const timeMetricsData = useMemo(() => {
    const data = [
      counters?.avgSupportTime || 0,
      counters?.avgWaitTime || 0,
      extendedMetrics?.firstResponseTime || 0
    ];
    const labels = ['Atendimento', 'Espera', 'Primeira Resposta'];
    const total = (counters?.avgSupportTime || 0) + (counters?.avgWaitTime || 0);
    return { data, labels, total };
  }, [counters, extendedMetrics]);

  const timeMetricsChartOptions = useMemo(() => {
    const maxVal = Math.max(...timeMetricsData.data, 1) * 1.2;
    return {
      chart: { type: 'bar', toolbar: { show: false }, fontFamily: theme.typography.fontFamily, foreColor: theme.palette.text.secondary },
      plotOptions: { bar: { horizontal: true, barHeight: '60%', distributed: true, borderRadius: 6, dataLabels: { position: 'right' } } },
      colors: [theme.palette.info.main, theme.palette.secondary.main, theme.palette.primary.main],
      dataLabels: {
        enabled: true,
        formatter: (val) => formatTime(val),
        textAnchor: 'start',
        style: { fontSize: '11px', fontWeight: 500, colors: [theme.palette.text.secondary] },
        offsetX: 5,
        background: { enabled: true, foreColor: theme.palette.background.paper, borderRadius: 4, padding: 4, opacity: 0.9, borderWidth: 1, borderColor: theme.palette.divider }
      },
      grid: { borderColor: theme.palette.divider, strokeDashArray: 3, xaxis: { lines: { show: false } }, yaxis: { lines: { show: false } }, padding: { top: 0, right: 30, bottom: 0, left: 10 } },
      xaxis: { categories: timeMetricsData.labels, labels: { show: false }, axisBorder: { show: false }, axisTicks: { show: false }, max: maxVal },
      yaxis: { labels: { style: { colors: theme.palette.text.secondary, fontSize: '12px', fontWeight: 500 } } },
      tooltip: { theme: 'dark', x: { show: false }, y: { title: { formatter: () => '' }, formatter: (val) => formatTime(val) } },
      legend: {
        show: true, position: 'bottom', horizontalAlign: 'center', fontSize: '12px', fontWeight: 500,
        labels: { colors: theme.palette.text.primary },
        markers: { width: 12, height: 12, radius: 2, offsetX: -2 },
        itemMargin: { horizontal: 12, vertical: 5 },
        customLegendItems: ['Atendimento', 'Espera', 'Primeira Resposta'],
        onItemClick: { toggleDataSeries: false }
      },
      states: { hover: { filter: { type: 'darken', value: 0.9 } } }
    };
  }, [timeMetricsData, theme]);

  // Messages bar chart (old frontend style - grouped bars)
  const messagesChartData = useMemo(() => {
    const start = moment(dateStart);
    const end = moment(dateEnd);
    const daysDiff = end.diff(start, 'days');
    const shouldGroupByMonth = daysDiff > 31;

    const totalReceived = validMessagesData.reduce((acc, d) => acc + (d.received || 0), 0);
    const totalSent = validMessagesData.reduce((acc, d) => acc + (d.sent || 0), 0);
    const ratio = totalReceived > 0 ? totalSent / totalReceived : 0;

    let labels, receivedSeries, sentSeries;

    if (shouldGroupByMonth) {
      const grouped = {};
      validMessagesData.forEach(d => {
        const key = moment(d.date || d.day).format('MMM/YYYY');
        if (!grouped[key]) grouped[key] = { received: 0, sent: 0 };
        grouped[key].received += d.received || 0;
        grouped[key].sent += d.sent || 0;
      });
      labels = Object.keys(grouped);
      receivedSeries = labels.map(k => grouped[k].received);
      sentSeries = labels.map(k => grouped[k].sent);
    } else {
      labels = validMessagesData.map(d => moment(d.date || d.day).format('DD/MM'));
      receivedSeries = validMessagesData.map(d => d.received || 0);
      sentSeries = validMessagesData.map(d => d.sent || 0);
    }

    return { labels, receivedSeries, sentSeries, totalReceived, totalSent, ratio, shouldGroupByMonth };
  }, [validMessagesData, dateStart, dateEnd]);

  const messagesChartOptions = useMemo(() => ({
    chart: { type: 'bar', stacked: false, toolbar: { show: false }, fontFamily: theme.typography.fontFamily, foreColor: theme.palette.text.secondary },
    plotOptions: { bar: { horizontal: false, columnWidth: '65%', borderRadius: 6 } },
    stroke: { show: true, width: 2, colors: ['transparent'] },
    dataLabels: { enabled: false },
    colors: [theme.palette.primary.main, theme.palette.success.main],
    fill: { opacity: 0.85 },
    xaxis: {
      categories: messagesChartData.labels,
      labels: { style: { colors: theme.palette.text.secondary, fontSize: '12px', fontWeight: 500 }, rotate: messagesChartData.labels.length > 7 ? -45 : 0, rotateAlways: messagesChartData.labels.length > 7 },
      axisBorder: { show: false }, axisTicks: { show: false },
      title: { text: messagesChartData.shouldGroupByMonth ? 'Meses' : 'Dias', style: { fontSize: '12px', color: theme.palette.text.secondary, fontWeight: 500 } }
    },
    yaxis: {
      title: { text: 'Mensagens', style: { color: theme.palette.text.secondary, fontSize: '12px', fontWeight: 500 } },
      labels: { style: { colors: theme.palette.text.secondary, fontSize: '12px', fontWeight: 500 }, formatter: (val) => Math.floor(val) },
      min: 0, forceNiceScale: true
    },
    grid: { borderColor: theme.palette.divider, strokeDashArray: 3, padding: { top: 0, right: 0, bottom: 0, left: 10 } },
    tooltip: { theme: 'dark', y: { formatter: (val) => Math.floor(val) } },
    legend: { position: 'top', horizontalAlign: 'right', fontSize: '12px', fontWeight: 500, labels: { colors: theme.palette.text.primary }, markers: { width: 12, height: 12, radius: 6, offsetX: -2 }, itemMargin: { horizontal: 10, vertical: 3 } },
    states: { hover: { filter: { type: 'darken', value: 0.9 } } }
  }), [messagesChartData, theme]);

  // NPS radialBar (3 bars like old NPSChart)
  const npsRadialOptions = useMemo(() => ({
    chart: {
      type: 'radialBar', fontFamily: theme.typography.fontFamily,
      dropShadow: { enabled: true, top: 2, left: 0, blur: 4, opacity: 0.15, color: '#000' }
    },
    colors: ['#4caf50', '#ff9800', '#f44336'],
    plotOptions: {
      radialBar: {
        startAngle: -135, endAngle: 135, offsetY: 5,
        hollow: {
          size: '35%',
          background: theme.palette.mode === 'dark' ? 'rgba(40,40,40,0.3)' : '#fafafa',
          margin: 5, position: 'front',
          dropShadow: { enabled: true, top: 0, left: 0, blur: 3, opacity: 0.1 }
        },
        track: {
          background: theme.palette.mode === 'dark' ? 'rgba(255,255,255,0.05)' : '#f2f2f2',
          strokeWidth: '97%', margin: 2,
          dropShadow: { enabled: true, top: 0, left: 0, blur: 3, opacity: 0.1 }
        },
        dataLabels: {
          name: { fontSize: '13px', fontWeight: 600, color: theme.palette.text.primary, offsetY: -10 },
          value: { offsetY: 2, fontSize: '17px', fontWeight: 700, color: theme.palette.text.primary, formatter: (val) => val + '%' },
          total: { show: false }
        }
      }
    },
    stroke: { lineCap: 'round' },
    labels: ['Promotores', 'Neutros', 'Detratores'],
    legend: { show: false },
    tooltip: { theme: theme.palette.mode }
  }), [theme]);

  const getNpsScoreColor = (score) => {
    if (score >= 50) return '#4caf50';
    if (score >= 0) return '#ff9800';
    return '#f44336';
  };

  // ==============================|| RENDER ||============================== //

  const containerSx = isFullscreen ? {
    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, zIndex: 9999,
    bgcolor: 'background.default', overflow: 'auto', p: 2
  } : {};

  return (
    <Box sx={containerSx}>
      {/* Refreshing overlay */}
      {refreshing && (
        <Box sx={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, bgcolor: 'rgba(0,0,0,0.2)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', backdropFilter: 'blur(2px)' }}>
          <MainCard sx={{ p: 3, textAlign: 'center', maxWidth: 280 }}>
            <CircularProgress size={40} />
            <Typography variant="h6" sx={{ mt: 2 }}>Atualizando dados...</Typography>
            <Typography variant="body2" color="textSecondary">Por favor, aguarde</Typography>
          </MainCard>
        </Box>
      )}

      <Grid container spacing={gridSpacing}>
        {/* ===== HEADER ===== */}
        <Grid size={12}>
          <MainCard sx={{ mb: 0 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={2}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <IconCalendar size={18} stroke={1.5} color={theme.palette.text.secondary} />
                <Typography variant="body2" color="textSecondary">{getDateRangeText()}</Typography>
                {period !== 'custom' && (
                  <Chip label={PERIOD_OPTIONS.find(p => p.value === period)?.label} size="small" color="primary" />
                )}
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <Tooltip title="Filtros">
                  <IconButton size="small" onClick={() => setShowFilters(p => !p)} color={showFilters ? 'primary' : 'default'}>
                    <IconFilter size={20} stroke={1.5} />
                  </IconButton>
                </Tooltip>
                <Divider orientation="vertical" flexItem />
                <Tooltip title="Atualizar">
                  <span>
                    <IconButton size="small" onClick={handleRefresh} disabled={loading || refreshing}>
                      <IconRefresh size={20} stroke={1.5} style={{ animation: (loading || refreshing) ? 'spin 1s linear infinite' : 'none' }} />
                    </IconButton>
                  </span>
                </Tooltip>
                <Tooltip title={isFullscreen ? 'Sair da tela cheia (ESC)' : 'Tela cheia'}>
                  <IconButton size="small" onClick={toggleFullscreen}>
                    {isFullscreen ? <IconMinimize size={20} stroke={1.5} /> : <IconMaximize size={20} stroke={1.5} />}
                  </IconButton>
                </Tooltip>
              </Stack>
            </Stack>

            {/* Collapsible Filters */}
            <Collapse in={showFilters}>
              <Divider sx={{ my: 2 }} />
              <Stack spacing={2}>
                {/* Quick period buttons */}
                <Stack direction="row" spacing={1} flexWrap="wrap" gap={0.5}>
                  {PERIOD_OPTIONS.filter(p => p.value !== 'custom').map((opt) => (
                    <Chip
                      key={opt.value}
                      label={opt.label}
                      size="small"
                      variant={period === opt.value ? 'filled' : 'outlined'}
                      color={period === opt.value ? 'primary' : 'default'}
                      onClick={() => handlePeriodChange(opt.value)}
                      sx={{ cursor: 'pointer' }}
                    />
                  ))}
                </Stack>

                <Stack direction="row" spacing={2} flexWrap="wrap" alignItems="center">
                  <TextField
                    type="date" size="small" label="Data Início" value={dateStart}
                    onChange={(e) => { setDateStart(e.target.value); setPeriod('custom'); }}
                    InputLabelProps={{ shrink: true }} sx={{ minWidth: 150 }}
                  />
                  <TextField
                    type="date" size="small" label="Data Fim" value={dateEnd}
                    onChange={(e) => { setDateEnd(e.target.value); setPeriod('custom'); }}
                    InputLabelProps={{ shrink: true }} sx={{ minWidth: 150 }}
                  />
                  <TextField select size="small" label="Fila" value={queueId} onChange={(e) => setQueueId(e.target.value)} sx={{ minWidth: 150 }}>
                    <MenuItem value="">Todas</MenuItem>
                    {queues.map((q) => <MenuItem key={q.id} value={q.id}>{q.name}</MenuItem>)}
                  </TextField>
                  <TextField select size="small" label="Auto-refresh" value={refreshInterval} onChange={(e) => setRefreshInterval(e.target.value)} sx={{ minWidth: 120 }}>
                    {REFRESH_OPTIONS.map((opt) => <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>)}
                  </TextField>
                </Stack>

                {/* Section visibility toggles */}
                <Stack direction="row" spacing={1} flexWrap="wrap" gap={0.5} alignItems="center">
                  <Typography variant="caption" color="textSecondary" sx={{ mr: 1 }}>Seções:</Typography>
                  {Object.entries({ metrics: 'Métricas', overview: 'Visão Geral', messages: 'Mensagens', attendants: 'Atendentes', distribution: 'Distribuição', hourly: 'Por Hora', nps: 'NPS' }).map(([key, label]) => (
                    <Chip
                      key={key}
                      label={label}
                      size="small"
                      icon={visibleSections[key] ? <IconEye size={14} /> : <IconEyeOff size={14} />}
                      variant={visibleSections[key] ? 'filled' : 'outlined'}
                      color={visibleSections[key] ? 'secondary' : 'default'}
                      onClick={() => toggleSection(key)}
                      sx={{ cursor: 'pointer' }}
                    />
                  ))}
                </Stack>
              </Stack>
            </Collapse>
          </MainCard>
        </Grid>

        {/* ===== METRIC CARDS (3 main) ===== */}
        {visibleSections.metrics && (
          <>
            <Grid size={{ lg: 4, md: 6, sm: 6, xs: 12 }}>
              {loading ? <SkeletonEarningCard /> : (
                <MainCard border={false} content={false} sx={{
                  bgcolor: 'primary.dark', color: '#fff', overflow: 'hidden', position: 'relative',
                  '&>div': { position: 'relative', zIndex: 5 },
                  '&:after': { content: '""', position: 'absolute', width: 210, height: 210, background: theme.palette.primary[800], borderRadius: '50%', top: -85, right: -95 },
                  '&:before': { content: '""', position: 'absolute', width: 210, height: 210, background: theme.palette.primary[800], borderRadius: '50%', top: -125, right: -15, opacity: 0.5 }
                }}>
                  <Box sx={{ p: 2.25 }}>
                    <Avatar variant="rounded" sx={{ ...theme.typography.largeAvatar, borderRadius: 2, bgcolor: 'primary.800', color: 'common.white', mt: 1 }}>
                      <IconHeadset size={24} stroke={1.5} />
                    </Avatar>
                    <Grid sx={{ mb: 0.75 }}>
                      <Grid container sx={{ alignItems: 'center' }}>
                        <Grid size={6}>
                          <Typography sx={{ fontSize: '2.125rem', fontWeight: 500, mr: 1, mt: 1.75, mb: 0.75 }}>{totalTickets}</Typography>
                          <Typography sx={{ fontSize: '1rem', fontWeight: 500, color: 'primary.200' }}>Total Tickets</Typography>
                        </Grid>
                        <Grid size={6}>
                          <Chart options={{ chart: { sparkline: { enabled: true } }, dataLabels: { enabled: false }, colors: ['#fff'], stroke: { curve: 'smooth', width: 3 }, yaxis: { min: 0, labels: { show: false } }, tooltip: { fixed: { enabled: false }, x: { show: false }, y: { title: { formatter: () => 'Tickets' } }, marker: { show: false } } }}
                            series={[{ data: extendedMetrics?.ticketsByDay?.slice(-8).map(d => d.count) || [0] }]} type="line" height={90} />
                        </Grid>
                      </Grid>
                    </Grid>
                  </Box>
                </MainCard>
              )}
            </Grid>

            <Grid size={{ lg: 4, md: 6, sm: 6, xs: 12 }}>
              {loading ? <SkeletonEarningCard /> : (
                <MainCard border={false} content={false} sx={{
                  bgcolor: 'primary.dark', color: '#fff', overflow: 'hidden', position: 'relative',
                  '&>div': { position: 'relative', zIndex: 5 },
                  '&:after': { content: '""', position: 'absolute', width: 210, height: 210, background: theme.palette.primary[800], borderRadius: '50%', top: -85, right: -95 },
                  '&:before': { content: '""', position: 'absolute', width: 210, height: 210, background: theme.palette.primary[800], borderRadius: '50%', top: -125, right: -15, opacity: 0.5 }
                }}>
                  <Box sx={{ p: 2.25 }}>
                    <Avatar variant="rounded" sx={{ ...theme.typography.largeAvatar, borderRadius: 2, bgcolor: 'primary.800', color: 'common.white', mt: 1 }}>
                      <IconClock size={24} stroke={1.5} />
                    </Avatar>
                    <Grid sx={{ mb: 0.75 }}>
                      <Grid container sx={{ alignItems: 'center' }}>
                        <Grid size={6}>
                          <Typography sx={{ fontSize: '2.125rem', fontWeight: 500, mr: 1, mt: 1.75, mb: 0.75 }}>{formatTime(counters?.avgSupportTime)}</Typography>
                          <Typography sx={{ fontSize: '1rem', fontWeight: 500, color: 'primary.200' }}>TM Atendimento</Typography>
                        </Grid>
                        <Grid size={6}>
                          <Chart options={{ chart: { sparkline: { enabled: true } }, dataLabels: { enabled: false }, colors: ['#fff'], stroke: { curve: 'smooth', width: 3 }, yaxis: { min: 0, labels: { show: false } }, tooltip: { fixed: { enabled: false } } }}
                            series={[{ data: [35, 44, 9, 54, 45, 66, 41, 69] }]} type="line" height={90} />
                        </Grid>
                      </Grid>
                    </Grid>
                  </Box>
                </MainCard>
              )}
            </Grid>

            <Grid size={{ lg: 4, md: 6, sm: 6, xs: 12 }}>
              {loading ? <SkeletonEarningCard /> : (
                <MainCard border={false} content={false} sx={{
                  bgcolor: 'primary.dark', color: '#fff', overflow: 'hidden', position: 'relative',
                  '&>div': { position: 'relative', zIndex: 5 },
                  '&:after': { content: '""', position: 'absolute', width: 210, height: 210, background: theme.palette.primary[800], borderRadius: '50%', top: -85, right: -95 },
                  '&:before': { content: '""', position: 'absolute', width: 210, height: 210, background: theme.palette.primary[800], borderRadius: '50%', top: -125, right: -15, opacity: 0.5 }
                }}>
                  <Box sx={{ p: 2.25 }}>
                    <Avatar variant="rounded" sx={{ ...theme.typography.largeAvatar, borderRadius: 2, bgcolor: 'primary.800', color: 'common.white', mt: 1 }}>
                      <IconHourglass size={24} stroke={1.5} />
                    </Avatar>
                    <Grid sx={{ mb: 0.75 }}>
                      <Grid container sx={{ alignItems: 'center' }}>
                        <Grid size={6}>
                          <Typography sx={{ fontSize: '2.125rem', fontWeight: 500, mr: 1, mt: 1.75, mb: 0.75 }}>{formatTime(counters?.avgWaitTime)}</Typography>
                          <Typography sx={{ fontSize: '1rem', fontWeight: 500, color: 'primary.200' }}>TM Espera</Typography>
                        </Grid>
                        <Grid size={6}>
                          <Chart options={{ chart: { sparkline: { enabled: true } }, dataLabels: { enabled: false }, colors: ['#fff'], stroke: { curve: 'smooth', width: 3 }, yaxis: { min: 0, labels: { show: false } }, tooltip: { fixed: { enabled: false } } }}
                            series={[{ data: [45, 66, 41, 89, 25, 44, 9, 54] }]} type="line" height={90} />
                        </Grid>
                      </Grid>
                    </Grid>
                  </Box>
                </MainCard>
              )}
            </Grid>

            {/* Secondary metric cards */}
            {[
              { icon: <IconMessageReply size={20} stroke={1.5} />, value: formatTime(extendedMetrics?.firstResponseTime), label: '1ª Resposta' },
              { icon: <IconTrendingUp size={20} stroke={1.5} />, value: `${counters?.activeTickets || 0}`, label: 'Ativos' },
              { icon: <IconArrowBackUp size={20} stroke={1.5} />, value: `${counters?.passiveTickets || 0}`, label: 'Passivos' },
              { icon: <IconUserPlus size={20} stroke={1.5} />, value: `${counters?.leads || 0}`, label: 'Novos Contatos' },
              { icon: <IconUsers size={20} stroke={1.5} />, value: `${onlineUsers}/${attendants.length}`, label: 'Atendentes' },
              { icon: <IconStar size={20} stroke={1.5} />, value: `${Number(resolutionRate || 0).toFixed(0)}%`, label: 'Resolução' }
            ].map((card, i) => (
              <Grid key={i} size={{ lg: 2, md: 4, sm: 6, xs: 6 }}>
                {loading ? <SkeletonEarningCard /> : (
                  <Card sx={{ bgcolor: 'secondary.dark', position: 'relative', color: '#fff', overflow: 'hidden' }}>
                    <CardContent>
                      <Box sx={{ position: 'absolute', left: -17, bottom: -27, color: '#fff', transform: 'rotate(25deg)', '& > svg': { width: 100, height: 100, opacity: 0.35 } }}>
                        {card.icon}
                      </Box>
                      <Stack sx={{ gap: 1 }}>
                        <Typography variant="h3" align="center" sx={{ color: 'inherit' }}>{card.value}</Typography>
                        <Typography variant="body1" align="center" sx={{ color: 'inherit' }}>{card.label}</Typography>
                      </Stack>
                    </CardContent>
                  </Card>
                )}
              </Grid>
            ))}
          </>
        )}

        {/* ===== SEÇÃO 2: Visão Geral e Avaliações (3 colunas: Tickets | Tempo | NPS) ===== */}
        {visibleSections.overview && (
          <>
            {/* Status dos Tickets - donut */}
            <Grid size={{ xs: 12, md: 4 }}>
              {loading ? <SkeletonPopularCard /> : (
                <MainCard content={false} sx={{ height: '100%' }}>
                  <CardContent sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Avatar sx={{ width: 32, height: 32, bgcolor: theme.palette.mode === 'dark' ? 'rgba(94,53,177,0.1)' : 'rgba(94,53,177,0.08)', color: 'primary.main' }}>
                          <IconChartDonut size={18} stroke={1.5} />
                        </Avatar>
                        <Typography variant="h4">Visão Geral de Tickets</Typography>
                      </Stack>
                      <Chip size="small" label={`${Number(resolutionRate || 0).toFixed(0)}% resolvidos`} color="primary" variant="outlined" />
                    </Stack>
                    <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
                      {ticketsChartSeries.every(v => v === 0) ? (
                        <Stack alignItems="center" justifyContent="center">
                          <IconChartDonut size={40} stroke={1} color={theme.palette.text.disabled} style={{ opacity: 0.6 }} />
                          <Typography color="textSecondary" sx={{ mt: 1 }}>Sem dados disponíveis</Typography>
                        </Stack>
                      ) : (
                        <Chart options={ticketsChartOptions} series={ticketsChartSeries} type="donut" height="100%" width="100%" />
                      )}
                    </Box>
                  </CardContent>
                </MainCard>
              )}
            </Grid>

            {/* Métricas de Tempo - horizontal bar */}
            <Grid size={{ xs: 12, md: 4 }}>
              {loading ? <SkeletonPopularCard /> : (
                <MainCard content={false} sx={{ height: '100%' }}>
                  <CardContent sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 2 }}>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Avatar sx={{ width: 32, height: 32, bgcolor: theme.palette.mode === 'dark' ? 'rgba(144,202,249,0.1)' : 'rgba(33,150,243,0.08)', color: 'info.main' }}>
                          <IconClock size={18} stroke={1.5} />
                        </Avatar>
                        <Typography variant="h4">Métricas de Tempo</Typography>
                      </Stack>
                      {(timeMetricsData.total > 0) && (
                        <Chip size="small" label={`Total: ${formatTime(timeMetricsData.total)}`} sx={{ color: theme.palette.info.main, borderColor: theme.palette.info.main }} variant="outlined" />
                      )}
                    </Stack>
                    <Box sx={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
                      {timeMetricsData.data.some(v => v > 0) ? (
                        <Chart
                          options={timeMetricsChartOptions}
                          series={[{ name: 'Tempo Médio', data: timeMetricsData.data }]}
                          type="bar"
                          height="100%"
                          width="100%"
                        />
                      ) : (
                        <Stack alignItems="center" justifyContent="center">
                          <IconClock size={40} stroke={1} color={theme.palette.text.disabled} style={{ opacity: 0.6 }} />
                          <Typography color="textSecondary" sx={{ mt: 1 }}>Sem dados disponíveis</Typography>
                        </Stack>
                      )}
                    </Box>
                  </CardContent>
                </MainCard>
              )}
            </Grid>

            {/* NPS - radialBar */}
            <Grid size={{ xs: 12, md: 4 }}>
              {loading ? <SkeletonPopularCard /> : (
                <MainCard content={false} sx={{ height: '100%' }}>
                  <CardContent sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Avatar sx={{ width: 32, height: 32, bgcolor: theme.palette.mode === 'dark' ? 'rgba(156,39,176,0.1)' : 'rgba(156,39,176,0.08)', color: 'secondary.main' }}>
                          <IconStar size={18} stroke={1.5} />
                        </Avatar>
                        <Typography variant="h4">Índice de Avaliação</Typography>
                      </Stack>
                      <Chip size="small" label={`${Math.round(counters?.percRating || counters?.withRating || 0)}% avaliados`} color="secondary" variant="outlined" />
                    </Stack>
                    <Typography variant="h1" align="center" sx={{ fontSize: '2rem', fontWeight: 700, mt: 1, mb: 0, color: getNpsScoreColor(Math.round(Number(counters?.npsScore) || 0)), textShadow: '0 2px 4px rgba(0,0,0,0.1)' }}>
                      {Math.round(Number(counters?.npsScore) || 0)}
                    </Typography>
                    <Box sx={{ flex: 1, display: 'flex', justifyContent: 'center', minHeight: 200 }}>
                      <Chart options={npsRadialOptions} series={[Number(counters?.npsPromotersPerc || 0), Number(counters?.npsPassivePerc || 0), Number(counters?.npsDetractorsPerc || 0)]} type="radialBar" height="100%" width="100%" />
                    </Box>
                    <Divider sx={{ my: 0.5, opacity: 0.8 }} />
                    <Stack direction="row" justifyContent="space-between" sx={{ px: 1, py: 0.5 }}>
                      {[
                        { color: '#4caf50', label: 'Promotores', value: Math.round(Number(counters?.npsPromotersPerc || 0)) },
                        { color: '#ff9800', label: 'Neutros', value: Math.round(Number(counters?.npsPassivePerc || 0)) },
                        { color: '#f44336', label: 'Detratores', value: Math.round(Number(counters?.npsDetractorsPerc || 0)) }
                      ].map((item) => (
                        <Stack key={item.label} direction="row" spacing={0.5} alignItems="center">
                          <Box sx={{ width: 12, height: 12, borderRadius: '3px', bgcolor: item.color, boxShadow: '0 1px 3px rgba(0,0,0,0.12)' }} />
                          <Typography variant="caption">{item.label}</Typography>
                          <Typography variant="caption" fontWeight={600}>{item.value}%</Typography>
                        </Stack>
                      ))}
                    </Stack>
                    {(counters?.waitRating > 0 || counters?.withoutRating > 0) && (
                      <>
                        <Divider sx={{ my: 0.5, opacity: 0.6 }} />
                        <Stack direction="row" justifyContent="space-around" sx={{ px: 1 }}>
                          <Stack alignItems="center">
                            <Typography variant="caption" color="textSecondary">Aguardando</Typography>
                            <Typography variant="subtitle2" fontWeight={600}>{counters?.waitRating || 0}</Typography>
                          </Stack>
                          <Stack alignItems="center">
                            <Typography variant="caption" color="textSecondary">Sem avaliação</Typography>
                            <Typography variant="subtitle2" fontWeight={600}>{counters?.withoutRating || 0}</Typography>
                          </Stack>
                          <Stack alignItems="center">
                            <Typography variant="caption" color="textSecondary">Avaliados</Typography>
                            <Typography variant="subtitle2" fontWeight={600} color="success.main">{counters?.withRating || 0}</Typography>
                          </Stack>
                        </Stack>
                      </>
                    )}
                  </CardContent>
                </MainCard>
              )}
            </Grid>
          </>
        )}

        {/* ===== SEÇÃO 3: Mensagens por Período (full width) ===== */}
        {visibleSections.messages && (
          <Grid size={12}>
            {loading ? <SkeletonTotalGrowthBarChart /> : (
              <MainCard>
                <Stack sx={{ gap: 2 }}>
                  <Stack direction="row" alignItems="center" justifyContent="space-between" flexWrap="wrap" sx={{ gap: 1 }}>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <IconMessage size={20} stroke={1.5} color={theme.palette.success.main} />
                      <Typography variant="h4">Mensagens no Período</Typography>
                    </Stack>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Chip size="small" label={`${messagesChartData.totalReceived.toLocaleString('pt-BR')} recebidas`} color="primary" variant="outlined" />
                      <Chip size="small" label={`${messagesChartData.totalSent.toLocaleString('pt-BR')} enviadas`} color="success" variant="outlined" />
                      <Chip size="small" label={messagesChartData.ratio > 0 ? `${Math.round(messagesChartData.ratio * 100)}% proporção` : '0% proporção'} color="info" variant="outlined" />
                    </Stack>
                  </Stack>
                  {(messagesChartData.totalReceived > 0 || messagesChartData.totalSent > 0) ? (
                    <Chart
                      options={messagesChartOptions}
                      series={[
                        { name: 'Recebidas', data: messagesChartData.receivedSeries },
                        { name: 'Enviadas', data: messagesChartData.sentSeries }
                      ]}
                      type="bar"
                      height={300}
                    />
                  ) : (
                    <Stack alignItems="center" justifyContent="center" sx={{ py: 6 }}>
                      <IconMessage size={40} stroke={1} color={theme.palette.text.disabled} style={{ opacity: 0.5 }} />
                      <Typography color="textSecondary" sx={{ mt: 1 }}>Sem dados de mensagens para o período selecionado</Typography>
                    </Stack>
                  )}
                </Stack>
              </MainCard>
            )}
          </Grid>
        )}

        {/* ===== SEÇÃO 4: Atividade por Período e Desempenho (esquerda: Daily+TopContacts | direita: Atendentes) ===== */}
        {visibleSections.attendants && (
          <>
            {/* Esquerda: Atividade Diária + Top Contatos empilhados */}
            <Grid size={{ xs: 12, md: 6 }}>
              <Stack spacing={gridSpacing}>
                {/* Atividade Diária */}
                {loading ? <SkeletonTotalGrowthBarChart /> : (
                  <MainCard>
                    <Stack sx={{ gap: gridSpacing }}>
                      <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                        <Stack sx={{ gap: 1 }}>
                          <Stack direction="row" alignItems="center" spacing={1}>
                            <IconChartBar size={20} stroke={1.5} color={theme.palette.primary.main} />
                            <Typography variant="subtitle2">Atividade Diária</Typography>
                          </Stack>
                          <Typography variant="h3">{Number(extendedMetrics?.avgTicketsPerDay || 0).toFixed(1)} tickets/dia</Typography>
                        </Stack>
                        {dailyChartData.total > 0 && (
                          <Chip size="small" label={`Total: ${dailyChartData.total.toLocaleString('pt-BR')} tickets`} variant="outlined" color="primary" sx={{ fontWeight: 500 }} />
                        )}
                      </Stack>
                      <Chart options={dailyChartOptions} series={dailyChartData.series} type="bar" height={280} />
                    </Stack>
                  </MainCard>
                )}

                {/* Top Contatos */}
                {loading ? <SkeletonPopularCard /> : (
                  <MainCard content={false}>
                    <CardContent>
                      <Stack sx={{ gap: 2 }}>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <IconAddressBook size={20} stroke={1.5} color={theme.palette.primary.main} />
                          <Typography variant="h4">Top Contatos</Typography>
                        </Stack>
                        <TableContainer sx={{ maxHeight: 300, overflow: 'auto' }}>
                          <Table size="small" stickyHeader>
                            <TableHead>
                              <TableRow>
                                <TableCell>Contato</TableCell>
                                <TableCell align="center">Tickets</TableCell>
                                <TableCell align="center">Fila Principal</TableCell>
                                <TableCell align="center">TM Total</TableCell>
                              </TableRow>
                            </TableHead>
                            <TableBody>
                              {topContacts.slice(0, 10).map((contact, idx) => (
                                <TableRow key={idx} hover>
                                  <TableCell>
                                    <Stack direction="row" spacing={1} alignItems="center">
                                      <Avatar src={contact.profilePicUrl || undefined} sx={{ width: 28, height: 28, bgcolor: 'primary.light', color: 'primary.dark', fontSize: '0.75rem' }}>
                                        {(contact.name || contact.number || '?').charAt(0).toUpperCase()}
                                      </Avatar>
                                      <Typography variant="body2" noWrap sx={{ maxWidth: 150 }}>{contact.name || contact.number}</Typography>
                                    </Stack>
                                  </TableCell>
                                  <TableCell align="center">
                                    <Typography variant="body2" fontWeight={500}>{contact.ticketsCount || contact.tickets || contact.ticketCount || 0}</Typography>
                                  </TableCell>
                                  <TableCell align="center">
                                    <Typography variant="body2" noWrap sx={{ maxWidth: 100 }}>{contact.mostCommonQueue || '-'}</Typography>
                                  </TableCell>
                                  <TableCell align="center">
                                    <Typography variant="body2">{formatTime(contact.totalAttendanceTime)}</Typography>
                                  </TableCell>
                                </TableRow>
                              ))}
                              {topContacts.length === 0 && (
                                <TableRow><TableCell colSpan={4} align="center"><Typography color="textSecondary">Sem dados de contatos</Typography></TableCell></TableRow>
                              )}
                            </TableBody>
                          </Table>
                        </TableContainer>
                      </Stack>
                    </CardContent>
                  </MainCard>
                )}
              </Stack>
            </Grid>

            {/* Direita: Desempenho dos Atendentes */}
            <Grid size={{ xs: 12, md: 6 }}>
              {loading ? <SkeletonPopularCard /> : (
                <MainCard content={false} sx={{ height: '100%' }}>
                  <CardContent>
                    <Stack sx={{ gap: 2 }}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <IconUsers size={20} stroke={1.5} color={theme.palette.primary.main} />
                          <Typography variant="h4">Desempenho dos Atendentes</Typography>
                        </Stack>
                        <Chip size="small" label={`${attendants.length} atendentes`} color="primary" variant="outlined" />
                      </Stack>

                      <Stack direction="row" spacing={1} alignItems="center">
                        <TextField select size="small" value={attSortField} onChange={(e) => setAttSortField(e.target.value)} sx={{ minWidth: 160 }}>
                          {ATT_SORT_OPTIONS.map(o => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
                        </TextField>
                        <Tooltip title={attSortDir === 'desc' ? 'Decrescente' : 'Crescente'}>
                          <IconButton size="small" onClick={() => setAttSortDir(p => p === 'desc' ? 'asc' : 'desc')}>
                            {attSortDir === 'desc' ? <IconSortDescending size={18} stroke={1.5} /> : <IconSortAscending size={18} stroke={1.5} />}
                          </IconButton>
                        </Tooltip>
                      </Stack>

                      {sortedAttendants.length > 0 && (
                        <Chart options={rankingChartOptions} series={rankingChartSeries} type="bar" height={180} />
                      )}

                      <Divider />

                      <TableContainer sx={{ maxHeight: 400, overflow: 'auto' }}>
                        <Table size="small" stickyHeader>
                          <TableHead>
                            <TableRow>
                              <TableCell>Atendente</TableCell>
                              <TableCell align="center">Status</TableCell>
                              <TableCell align="center">Tickets</TableCell>
                              <TableCell align="center">TM Atend.</TableCell>
                              <TableCell align="center">TM Espera</TableCell>
                              <TableCell align="center">Avaliação</TableCell>
                              <TableCell align="center">Avaliados</TableCell>
                            </TableRow>
                          </TableHead>
                          <TableBody>
                            {sortedAttendants.map((att) => (
                              <TableRow key={att.id} hover>
                                <TableCell>
                                  <Stack direction="row" spacing={1} alignItems="center">
                                    <Avatar
                                      src={att.profileImage ? `${getBackendUrl()}/public/company${user?.companyId || ''}/user/${att.profileImage}` : undefined}
                                      sx={{ width: 28, height: 28, bgcolor: att.online ? 'success.main' : 'grey.400', fontSize: '0.75rem' }}
                                    >
                                      {att.name?.charAt(0)?.toUpperCase()}
                                    </Avatar>
                                    <Typography variant="body2" noWrap sx={{ maxWidth: 100 }}>{att.name}</Typography>
                                  </Stack>
                                </TableCell>
                                <TableCell align="center">
                                  <Chip icon={<IconPoint size={10} />} label={att.online ? 'Online' : 'Offline'} size="small" color={att.online ? 'success' : 'default'} variant="outlined" />
                                </TableCell>
                                <TableCell align="center">
                                  <Typography variant="body2" fontWeight={500}>{att.tickets || 0}</Typography>
                                </TableCell>
                                <TableCell align="center">
                                  <Typography variant="body2">{formatTime(att.avgSupportTime)}</Typography>
                                </TableCell>
                                <TableCell align="center">
                                  <Typography variant="body2">{formatTime(att.avgWaitTime)}</Typography>
                                </TableCell>
                                <TableCell align="center">
                                  <Stack direction="row" spacing={0.5} alignItems="center" justifyContent="center">
                                    <IconStar size={14} stroke={1.5} color={theme.palette.warning.main} />
                                    <Typography variant="body2">{att.rating ? Number(att.rating).toFixed(1) : '-'}</Typography>
                                  </Stack>
                                </TableCell>
                                <TableCell align="center">
                                  <Typography variant="body2">{att.countRating || 0}</Typography>
                                </TableCell>
                              </TableRow>
                            ))}
                            {attendants.length === 0 && (
                              <TableRow><TableCell colSpan={7} align="center"><Typography color="textSecondary">Nenhum atendente</Typography></TableCell></TableRow>
                            )}
                          </TableBody>
                        </Table>
                      </TableContainer>
                    </Stack>
                  </CardContent>
                </MainCard>
              )}
            </Grid>
          </>
        )}

        {/* ===== SEÇÃO 5: Distribuição por Canal e Setor (2 colunas) ===== */}
        {visibleSections.distribution && (
          <>
            <Grid size={{ xs: 12, md: 6 }}>
              {loading ? <SkeletonPopularCard /> : (
                <MainCard sx={{ height: '100%' }}>
                  <Stack sx={{ gap: 2 }}>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <IconBrandWhatsapp size={20} stroke={1.5} color={theme.palette.success.main} />
                      <Typography variant="h4">Distribuição por Canal</Typography>
                    </Stack>
                    {extendedMetrics?.ticketsByChannel?.length > 0 ? (
                      <Chart
                        options={{
                          chart: { type: 'donut', fontFamily: theme.typography.fontFamily },
                          labels: extendedMetrics.ticketsByChannel.map(c => c.channel || 'Outros'),
                          colors: [theme.palette.success.main, theme.palette.primary.main, theme.palette.info.main, theme.palette.warning.main, theme.palette.error.main, theme.palette.secondary.main],
                          legend: { show: true, position: 'bottom', fontSize: '12px' },
                          dataLabels: { enabled: true, formatter: (val) => `${Number(val).toFixed(0)}%` },
                          plotOptions: { pie: { donut: { size: '55%', labels: { show: true, total: { show: true, label: 'Total', fontSize: '13px', fontWeight: 600, color: theme.palette.text.secondary } } } } },
                          tooltip: { theme: 'dark', style: { fontSize: '12px' }, y: { formatter: (val) => `${val} tickets` } }
                        }}
                        series={extendedMetrics.ticketsByChannel.map(c => Number(c.count || 0))}
                        type="donut"
                        height={320}
                      />
                    ) : (
                      <Typography color="textSecondary" align="center">Sem dados de canais</Typography>
                    )}
                  </Stack>
                </MainCard>
              )}
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              {loading ? <SkeletonPopularCard /> : (
                <MainCard sx={{ height: '100%' }}>
                  <Stack sx={{ gap: 2 }}>
                    <Stack direction="row" alignItems="center" spacing={1}>
                      <IconLayoutGrid size={20} stroke={1.5} color={theme.palette.primary.main} />
                      <Typography variant="h4">Distribuição por Setor</Typography>
                    </Stack>
                    {extendedMetrics?.ticketsByQueue?.length > 0 ? (
                      <Chart
                        options={{
                          chart: { type: 'donut', fontFamily: theme.typography.fontFamily },
                          labels: extendedMetrics.ticketsByQueue.slice(0, 8).map(q => q.queue || q.queueName || 'Sem Setor'),
                          colors: [theme.palette.primary.main, theme.palette.secondary.main, theme.palette.success.main, theme.palette.warning.main, theme.palette.error.main, theme.palette.info.main, theme.palette.grey[600], '#9c27b0'],
                          legend: { show: true, position: 'bottom', fontSize: '12px' },
                          dataLabels: { enabled: true, formatter: (val) => `${Number(val).toFixed(0)}%` },
                          plotOptions: { pie: { donut: { size: '55%', labels: { show: true, total: { show: true, label: 'Total', fontSize: '13px', fontWeight: 600, color: theme.palette.text.secondary } } } } },
                          tooltip: { theme: 'dark', style: { fontSize: '12px' }, y: { formatter: (val) => `${val} tickets` } }
                        }}
                        series={extendedMetrics.ticketsByQueue.slice(0, 8).map(q => Number(q.count || 0))}
                        type="donut"
                        height={320}
                      />
                    ) : (
                      <Typography color="textSecondary" align="center">Sem dados de setores</Typography>
                    )}
                  </Stack>
                </MainCard>
              )}
            </Grid>
          </>
        )}

        {/* ===== SEÇÃO 6: Atividade por Hora (full width) ===== */}
        {visibleSections.hourly && (
          <Grid size={12}>
            {loading ? <SkeletonTotalGrowthBarChart /> : (
              <MainCard>
                <Stack sx={{ gap: 2 }}>
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <IconClock size={20} stroke={1.5} color={theme.palette.secondary.main} />
                    <Typography variant="h4">Atividade por Hora</Typography>
                  </Stack>
                  <Chart options={hourlyChartOptions} series={hourlyChartSeries} type="bar" height={300} />
                </Stack>
              </MainCard>
            )}
          </Grid>
        )}
      </Grid>

      {/* CSS for spin animation */}
      <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
    </Box>
  );
};

export default HelpChatDashboard;
