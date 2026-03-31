import { useEffect, useState, useCallback, useRef, useMemo } from 'react';
import moment from 'moment';
import 'moment/locale/pt-br';
import { enqueueSnackbar } from 'notistack';

// material-ui
import { useTheme, alpha } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import LinearProgress from '@mui/material/LinearProgress';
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

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import { gridSpacing } from 'store/constant';
import api from 'services/api';

// charts
import Chart from 'react-apexcharts';

// icons
import {
  IconFileTypePdf, IconFilter, IconReportAnalytics, IconUsers, IconClipboardList,
  IconChartBar, IconMapPin, IconTrophy, IconTarget, IconCash, IconChecklist,
  IconCalendarEvent, IconRefresh, IconChartDonut, IconFlame, IconArrowUp,
  IconArrowDown, IconMinus, IconStar, IconBuildingCommunity,
  IconThumbUp, IconThumbDown, IconQuestionMark, IconX
} from '@tabler/icons-react';

// ==============================|| HELPERS ||============================== //

const formatCurrency = (value) => (value ?? 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const getGoalColor = (pct) => {
  if (pct >= 100) return '#4caf50';
  if (pct >= 50) return '#ff9800';
  return '#f44336';
};

const NoData = () => (
  <Box sx={{ py: 6, textAlign: 'center' }}>
    <IconChartBar size={40} stroke={1} style={{ opacity: 0.2, marginBottom: 8 }} />
    <Typography variant="body2" color="textSecondary">Sem dados para o período selecionado</Typography>
  </Box>
);

// ==============================|| SUMMARY CARD ||============================== //

function SummaryCard({ icon: Icon, title, value, subtitle, color, trend, onClick, active }) {
  const theme = useTheme();
  const bg = alpha(color || theme.palette.primary.main, 0.08);
  const iconColor = color || theme.palette.primary.main;
  return (
    <Card
      variant="outlined"
      onClick={onClick}
      sx={{
        borderRadius: 3,
        height: '100%',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'all 0.2s',
        borderColor: active ? iconColor : undefined,
        borderWidth: active ? 2 : 1,
        '&:hover': onClick ? { borderColor: iconColor, transform: 'translateY(-2px)', boxShadow: `0 4px 12px ${alpha(iconColor, 0.15)}` } : {}
      }}
    >
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Stack direction="row" alignItems="center" spacing={2}>
          <Avatar variant="rounded" sx={{ width: 48, height: 48, bgcolor: bg, borderRadius: 2 }}>
            <Icon size={24} stroke={1.5} color={iconColor} />
          </Avatar>
          <Box sx={{ flex: 1, minWidth: 0 }}>
            <Typography variant="caption" color="textSecondary" fontWeight={500} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
              {title}
            </Typography>
            <Stack direction="row" alignItems="baseline" spacing={1}>
              <Typography variant="h3" fontWeight={700}>{value}</Typography>
              {trend !== undefined && (
                <Chip
                  size="small"
                  icon={trend > 0 ? <IconArrowUp size={12} /> : trend < 0 ? <IconArrowDown size={12} /> : <IconMinus size={12} />}
                  label={`${Math.abs(trend)}%`}
                  color={trend > 0 ? 'success' : trend < 0 ? 'error' : 'default'}
                  variant="outlined"
                  sx={{ height: 20, fontSize: '0.65rem' }}
                />
              )}
            </Stack>
            {subtitle && <Typography variant="caption" color="textSecondary">{subtitle}</Typography>}
          </Box>
        </Stack>
      </CardContent>
    </Card>
  );
}

// ==============================|| SECTION HEADER ||============================== //

function SectionHeader({ icon: Icon, title, badge, children }) {
  const theme = useTheme();
  return (
    <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ width: '100%' }}>
      <Stack direction="row" alignItems="center" spacing={1}>
        <Icon size={18} stroke={1.5} color={theme.palette.primary.main} />
        <Typography variant="h5" fontWeight={600}>{title}</Typography>
        {badge && <Chip label={badge} size="small" color="primary" variant="outlined" sx={{ height: 22, fontSize: '0.7rem' }} />}
      </Stack>
      {children}
    </Stack>
  );
}

// ==============================|| CONTACTS CHART ||============================== //

const ContactsChart = ({ data, theme }) => {
  if (!data || !data.labels || data.labels.length === 0) return <NoData />;
  const options = {
    chart: { type: 'area', toolbar: { show: false }, fontFamily: theme.typography.fontFamily, sparkline: { enabled: false } },
    xaxis: { categories: data.labels, labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' } } },
    yaxis: { labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' } } },
    colors: [theme.palette.primary.main],
    fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0.05, stops: [0, 90, 100] } },
    stroke: { curve: 'smooth', width: 3 },
    dataLabels: { enabled: true, style: { fontSize: '11px', fontWeight: 600 }, background: { enabled: true, borderRadius: 4, padding: 4 } },
    grid: { borderColor: theme.palette.divider, strokeDashArray: 3 },
    tooltip: { theme: theme.palette.mode, y: { formatter: (val) => `${val} contatos` } }
  };
  const total = data.data.reduce((a, b) => a + b, 0);
  return (
    <Box>
      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <Chip label={`${total} total`} size="small" color="primary" />
        <Chip label={`Agrupado por ${data.groupBy === 'week' ? 'semana' : 'mês'}`} size="small" variant="outlined" />
      </Stack>
      <Chart options={options} series={[{ name: 'Contatos', data: data.data }]} type="area" height={320} />
    </Box>
  );
};

// ==============================|| DEMANDS CHART ||============================== //

const DemandsChart = ({ data, theme }) => {
  if (!data || !data.neighborhoods || data.neighborhoods.length === 0) return <NoData />;
  const colors = ['#1e88e5', '#43a047', '#fb8c00', '#e53935', '#8e24aa', '#00acc1', '#d81b60', '#5e35b1'];
  const options = {
    chart: { type: 'bar', stacked: true, toolbar: { show: false }, fontFamily: theme.typography.fontFamily },
    xaxis: { categories: data.neighborhoods, labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' }, rotate: -45, rotateAlways: data.neighborhoods.length > 6 } },
    yaxis: { labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' } } },
    colors: colors.slice(0, data.categories?.length || 1),
    plotOptions: { bar: { borderRadius: 4, columnWidth: '55%' } },
    dataLabels: { enabled: false },
    legend: { position: 'top', fontSize: '12px', labels: { colors: theme.palette.text.secondary } },
    grid: { borderColor: theme.palette.divider, strokeDashArray: 3 },
    tooltip: { theme: theme.palette.mode }
  };
  const totalDemands = (data.series || []).reduce((sum, s) => sum + s.data.reduce((a, b) => a + b, 0), 0);
  return (
    <Box>
      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <Chip label={`${totalDemands} demandas`} size="small" color="info" />
        <Chip label={`${data.neighborhoods.length} bairros`} size="small" variant="outlined" />
      </Stack>
      <Chart options={options} series={data.series || []} type="bar" height={350} />
    </Box>
  );
};

// ==============================|| PIPELINE CHART ||============================== //

const PipelineChart = ({ data, theme }) => {
  if (!data || !data.stages || data.stages.length === 0) return <NoData />;
  const colors = data.stages.map((s) => s.color || theme.palette.primary.main);
  const values = data.stages.map((s) => (s.data && s.data.length > 0 ? s.data[s.data.length - 1] : 0));
  const total = values.reduce((a, b) => a + b, 0);
  const options = {
    chart: { type: 'bar', toolbar: { show: false }, fontFamily: theme.typography.fontFamily },
    xaxis: { categories: data.stages.map((s) => s.name), labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' } } },
    yaxis: { labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' } } },
    colors,
    plotOptions: { bar: { borderRadius: 6, columnWidth: '50%', distributed: true } },
    dataLabels: { enabled: true, style: { fontSize: '12px', fontWeight: 700 } },
    grid: { borderColor: theme.palette.divider, strokeDashArray: 3 },
    tooltip: { theme: theme.palette.mode, y: { formatter: (val) => `${val} oportunidades` } },
    legend: { show: false }
  };
  return (
    <Box>
      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <Chip label={`${total} oportunidades`} size="small" color="secondary" />
        <Chip label={`${data.stages.length} estágios`} size="small" variant="outlined" />
      </Stack>
      <Chart options={options} series={[{ name: 'Oportunidades', data: values }]} type="bar" height={320} />
    </Box>
  );
};

// ==============================|| ACTIVITY HEATMAP ||============================== //

const ActivityHeatmap = ({ data, theme }) => {
  if (!data || !data.neighborhoods || data.neighborhoods.length === 0) return <NoData />;
  const allValues = [...(data.visits || []), ...(data.events || []), ...(data.tasks || []), ...(data.demands || [])];
  const maxValue = Math.max(...allValues, 1);
  const getHeatBg = (val) => {
    if (!val) return 'transparent';
    const ratio = Math.min(val / maxValue, 1);
    return alpha(theme.palette.primary.main, ratio * 0.6 + 0.05);
  };
  const totalAll = allValues.reduce((a, b) => a + b, 0);
  return (
    <Box>
      <Stack direction="row" spacing={2} sx={{ mb: 2 }}>
        <Chip label={`${totalAll} atividades`} size="small" color="primary" />
        <Chip label={`${data.neighborhoods.length} bairros`} size="small" variant="outlined" />
      </Stack>
      <TableContainer sx={{ borderRadius: 2, border: `1px solid ${theme.palette.divider}` }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
              <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Bairro</TableCell>
              <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Visitas</TableCell>
              <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Eventos</TableCell>
              <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Tarefas</TableCell>
              <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Atendimentos</TableCell>
              <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Total</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.neighborhoods.map((n, i) => {
              const rowTotal = (data.visits?.[i] || 0) + (data.events?.[i] || 0) + (data.tasks?.[i] || 0) + (data.demands?.[i] || 0);
              return (
                <TableRow key={n} hover>
                  <TableCell sx={{ fontWeight: 500 }}>{n}</TableCell>
                  <TableCell align="center" sx={{ bgcolor: getHeatBg(data.visits?.[i]), borderRadius: 1, fontWeight: 600 }}>{data.visits?.[i] || 0}</TableCell>
                  <TableCell align="center" sx={{ bgcolor: getHeatBg(data.events?.[i]), borderRadius: 1, fontWeight: 600 }}>{data.events?.[i] || 0}</TableCell>
                  <TableCell align="center" sx={{ bgcolor: getHeatBg(data.tasks?.[i]), borderRadius: 1, fontWeight: 600 }}>{data.tasks?.[i] || 0}</TableCell>
                  <TableCell align="center" sx={{ bgcolor: getHeatBg(data.demands?.[i]), borderRadius: 1, fontWeight: 600 }}>{data.demands?.[i] || 0}</TableCell>
                  <TableCell align="center" sx={{ fontWeight: 700, color: theme.palette.primary.main }}>{rowTotal}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

// ==============================|| LEADERSHIP RANKING ||============================== //

const LeadershipRanking = ({ data, theme }) => {
  if (!data || data.length === 0) return <NoData />;
  const medals = ['🥇', '🥈', '🥉'];
  return (
    <TableContainer sx={{ borderRadius: 2, border: `1px solid ${theme.palette.divider}` }}>
      <Table size="small">
        <TableHead>
          <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem', width: 40 }}>#</TableCell>
            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Nome</TableCell>
            <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Estágio</TableCell>
            <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Visitas</TableCell>
            <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Tarefas</TableCell>
            <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Eventos</TableCell>
            <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Pontuação</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {data.map((row, i) => (
            <TableRow key={row.contactId} hover sx={i < 3 ? { bgcolor: alpha(theme.palette.warning.main, 0.03) } : {}}>
              <TableCell>
                <Typography variant="body2" fontWeight={700}>{i < 3 ? medals[i] : i + 1}</Typography>
              </TableCell>
              <TableCell>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Avatar sx={{ width: 28, height: 28, fontSize: '0.7rem', bgcolor: alpha(theme.palette.primary.main, 0.1), color: theme.palette.primary.main }}>
                    {(row.contactName || '?')[0].toUpperCase()}
                  </Avatar>
                  <Typography variant="body2" fontWeight={500}>{row.contactName}</Typography>
                </Stack>
              </TableCell>
              <TableCell><Chip label={row.stageName} size="small" variant="outlined" sx={{ fontSize: '0.7rem' }} /></TableCell>
              <TableCell align="center">{row.visits}</TableCell>
              <TableCell align="center">{row.tasks}</TableCell>
              <TableCell align="center">{row.events}</TableCell>
              <TableCell align="center">
                <Chip label={row.totalScore} size="small" color={i === 0 ? 'warning' : 'default'} sx={{ fontWeight: 700, minWidth: 40 }} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
};

// ==============================|| ZONE GOALS PROGRESS ||============================== //

const ZoneGoalsProgress = ({ data, theme }) => {
  if (!data || data.length === 0) return <NoData />;
  return (
    <Stack spacing={2.5}>
      {data.map((zone) => {
        const color = getGoalColor(zone.percentage);
        const pv = Math.min(zone.percentage, 100);
        return (
          <Box key={zone.zoneName}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <IconTarget size={16} color={color} />
                <Typography variant="body2" fontWeight={600}>{zone.zoneName}</Typography>
              </Stack>
              <Stack direction="row" spacing={1} alignItems="center">
                <Typography variant="body2" fontWeight={700} sx={{ color }}>{zone.currentContacts}</Typography>
                <Typography variant="caption" color="textSecondary">/ {zone.targetContacts}</Typography>
                <Chip label={`${zone.percentage.toFixed(0)}%`} size="small" sx={{ bgcolor: alpha(color, 0.1), color, fontWeight: 700, height: 20, fontSize: '0.65rem' }} />
              </Stack>
            </Stack>
            <LinearProgress
              variant="determinate"
              value={pv}
              sx={{
                height: 10, borderRadius: 5, bgcolor: alpha(color, 0.1),
                '& .MuiLinearProgress-bar': { bgcolor: color, borderRadius: 5 }
              }}
            />
          </Box>
        );
      })}
    </Stack>
  );
};

// ==============================|| FINANCIAL SUMMARY ||============================== //

const FinancialSummary = ({ data, theme }) => {
  if (!data) return <NoData />;
  const balanceColor = data.balance >= 0 ? '#4caf50' : '#f44336';
  const options = {
    chart: { type: 'bar', toolbar: { show: false }, fontFamily: theme.typography.fontFamily },
    xaxis: { categories: data.monthlyData?.labels || [], labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' } } },
    yaxis: { labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' }, formatter: (v) => formatCurrency(v) } },
    colors: ['#4caf50', '#f44336'],
    plotOptions: { bar: { borderRadius: 4, columnWidth: '50%' } },
    dataLabels: { enabled: false },
    legend: { position: 'top', fontSize: '12px', labels: { colors: theme.palette.text.secondary } },
    grid: { borderColor: theme.palette.divider, strokeDashArray: 3 },
    tooltip: { theme: theme.palette.mode, y: { formatter: (val) => formatCurrency(val) } }
  };
  const series = [
    { name: 'Doações', data: data.monthlyData?.donations || [] },
    { name: 'Despesas', data: data.monthlyData?.expenses || [] }
  ];
  return (
    <Box>
      <Grid container spacing={2} sx={{ mb: 3 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card variant="outlined" sx={{ borderRadius: 2, borderColor: alpha('#4caf50', 0.3) }}>
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 }, textAlign: 'center' }}>
              <Stack direction="row" spacing={1} alignItems="center" justifyContent="center" sx={{ mb: 0.5 }}>
                <IconArrowUp size={16} color="#4caf50" />
                <Typography variant="caption" color="textSecondary" fontWeight={500}>Total Doações</Typography>
              </Stack>
              <Typography variant="h3" fontWeight={700} sx={{ color: '#4caf50' }}>{formatCurrency(data.totalDonations)}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card variant="outlined" sx={{ borderRadius: 2, borderColor: alpha('#f44336', 0.3) }}>
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 }, textAlign: 'center' }}>
              <Stack direction="row" spacing={1} alignItems="center" justifyContent="center" sx={{ mb: 0.5 }}>
                <IconArrowDown size={16} color="#f44336" />
                <Typography variant="caption" color="textSecondary" fontWeight={500}>Total Despesas</Typography>
              </Stack>
              <Typography variant="h3" fontWeight={700} sx={{ color: '#f44336' }}>{formatCurrency(data.totalExpenses)}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid size={{ xs: 12, sm: 4 }}>
          <Card variant="outlined" sx={{ borderRadius: 2, borderColor: alpha(balanceColor, 0.3) }}>
            <CardContent sx={{ p: 2, '&:last-child': { pb: 2 }, textAlign: 'center' }}>
              <Stack direction="row" spacing={1} alignItems="center" justifyContent="center" sx={{ mb: 0.5 }}>
                <IconCash size={16} color={balanceColor} />
                <Typography variant="caption" color="textSecondary" fontWeight={500}>Saldo</Typography>
              </Stack>
              <Typography variant="h3" fontWeight={700} sx={{ color: balanceColor }}>{formatCurrency(data.balance)}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
      {data.monthlyData?.labels?.length > 0 ? (
        <Chart options={options} series={series} type="bar" height={300} />
      ) : <NoData />}
    </Box>
  );
};

// ==============================|| TEAM TASKS SUMMARY ||============================== //

const TeamTasksSummary = ({ data, theme }) => {
  if (!data || data.length === 0) return <NoData />;
  const totals = data.reduce((acc, r) => ({ completed: acc.completed + r.completed, inProgress: acc.inProgress + r.inProgress, pending: acc.pending + r.pending, overdue: acc.overdue + r.overdue, total: acc.total + r.total }), { completed: 0, inProgress: 0, pending: 0, overdue: 0, total: 0 });
  return (
    <Box>
      <Stack direction="row" spacing={1.5} sx={{ mb: 2, flexWrap: 'wrap' }}>
        <Chip icon={<IconStar size={14} />} label={`${totals.completed} concluídas`} size="small" color="success" variant="outlined" />
        <Chip label={`${totals.inProgress} em andamento`} size="small" color="info" variant="outlined" />
        <Chip label={`${totals.pending} pendentes`} size="small" color="warning" variant="outlined" />
        {totals.overdue > 0 && <Chip icon={<IconFlame size={14} />} label={`${totals.overdue} atrasadas`} size="small" color="error" />}
      </Stack>
      <TableContainer sx={{ borderRadius: 2, border: `1px solid ${theme.palette.divider}` }}>
        <Table size="small">
          <TableHead>
            <TableRow sx={{ bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
              <TableCell sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Usuário</TableCell>
              <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Concluídas</TableCell>
              <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Em Andamento</TableCell>
              <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Pendentes</TableCell>
              <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Atrasadas</TableCell>
              <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Total</TableCell>
              <TableCell align="center" sx={{ fontWeight: 700, fontSize: '0.75rem' }}>Progresso</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.map((row) => {
              const pct = row.total > 0 ? Math.round((row.completed / row.total) * 100) : 0;
              return (
                <TableRow key={row.userId} hover>
                  <TableCell>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Avatar sx={{ width: 26, height: 26, fontSize: '0.7rem', bgcolor: alpha(theme.palette.primary.main, 0.1), color: theme.palette.primary.main }}>
                        {(row.userName || '?')[0].toUpperCase()}
                      </Avatar>
                      <Typography variant="body2" fontWeight={500}>{row.userName}</Typography>
                    </Stack>
                  </TableCell>
                  <TableCell align="center"><Chip label={row.completed} size="small" color="success" variant="outlined" sx={{ minWidth: 32 }} /></TableCell>
                  <TableCell align="center"><Chip label={row.inProgress} size="small" color="info" variant="outlined" sx={{ minWidth: 32 }} /></TableCell>
                  <TableCell align="center"><Chip label={row.pending} size="small" color="warning" variant="outlined" sx={{ minWidth: 32 }} /></TableCell>
                  <TableCell align="center">
                    <Chip label={row.overdue} size="small" color={row.overdue > 0 ? 'error' : 'default'} variant={row.overdue > 0 ? 'filled' : 'outlined'} sx={{ minWidth: 32 }} />
                  </TableCell>
                  <TableCell align="center"><Typography variant="body2" fontWeight={700}>{row.total}</Typography></TableCell>
                  <TableCell align="center" sx={{ minWidth: 100 }}>
                    <Stack direction="row" spacing={1} alignItems="center">
                      <LinearProgress variant="determinate" value={pct} sx={{ flex: 1, height: 6, borderRadius: 3, bgcolor: alpha(theme.palette.primary.main, 0.08), '& .MuiLinearProgress-bar': { borderRadius: 3 } }} />
                      <Typography variant="caption" fontWeight={600} sx={{ minWidth: 30 }}>{pct}%</Typography>
                    </Stack>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </TableContainer>
    </Box>
  );
};

// ==============================|| EVENTS SUMMARY ||============================== //

const statusLabels = { planned: 'Planejado', confirmed: 'Confirmado', done: 'Realizado', cancelled: 'Cancelado' };
const statusColors = { planned: '#2196f3', confirmed: '#ff9800', done: '#4caf50', cancelled: '#f44336' };

const EventsSummary = ({ data, theme }) => {
  if (!data) return <NoData />;
  const { byStatus, byType } = data;
  const totalEvents = Object.values(byStatus || {}).reduce((a, b) => a + b, 0);
  const chartOptions = {
    chart: { type: 'bar', toolbar: { show: false }, fontFamily: theme.typography.fontFamily },
    xaxis: { categories: byType?.types || [], labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' } } },
    yaxis: { labels: { style: { colors: theme.palette.text.secondary, fontSize: '11px' } } },
    colors: Object.values(statusColors),
    plotOptions: { bar: { borderRadius: 4, columnWidth: '50%' } },
    dataLabels: { enabled: false },
    legend: { position: 'top', fontSize: '12px', labels: { colors: theme.palette.text.secondary } },
    grid: { borderColor: theme.palette.divider, strokeDashArray: 3 },
    tooltip: { theme: theme.palette.mode }
  };
  return (
    <Box>
      <Stack direction="row" spacing={1.5} sx={{ mb: 2, flexWrap: 'wrap' }}>
        <Chip label={`${totalEvents} eventos`} size="small" color="primary" />
        {Object.entries(statusLabels).map(([key, label]) => (
          <Chip
            key={key}
            label={`${label}: ${byStatus?.[key] ?? 0}`}
            size="small"
            sx={{ bgcolor: alpha(statusColors[key], 0.1), color: statusColors[key], fontWeight: 600, fontSize: '0.7rem' }}
          />
        ))}
      </Stack>
      {byType?.types?.length > 0 ? (
        <Chart options={chartOptions} series={byType.series || []} type="bar" height={320} />
      ) : <NoData />}
    </Box>
  );
};

// ==============================|| POLITICAL REPORTS PAGE ||============================== //

const PoliticalReportsPage = () => {
  const theme = useTheme();
  const contentRef = useRef(null);
  const [startDate, setStartDate] = useState(moment().subtract(30, 'days').format('YYYY-MM-DD'));
  const [endDate, setEndDate] = useState(moment().format('YYYY-MM-DD'));
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [data, setData] = useState(null);
  const [dateError, setDateError] = useState('');
  const [activeSection, setActiveSection] = useState(null);
  const [voteFilter, setVoteFilter] = useState('');
  const [showFilterPanel, setShowFilterPanel] = useState(false);

  const VOTE_OPTIONS = [
    { value: '', label: 'Todos', color: '#9E9E9E', icon: IconUsers },
    { value: 'apoiador', label: 'Apoiador', color: '#4CAF50', icon: IconThumbUp },
    { value: 'simpatizante', label: 'Simpatizante', color: '#8BC34A', icon: IconThumbUp },
    { value: 'indeciso', label: 'Indeciso', color: '#FF9800', icon: IconQuestionMark },
    { value: 'neutro', label: 'Neutro', color: '#9E9E9E', icon: IconMinus },
    { value: 'oposicao', label: 'Oposição', color: '#F44336', icon: IconThumbDown }
  ];

  const fetchData = useCallback(async () => {
    if (startDate > endDate) {
      setDateError('A data inicial não pode ser posterior à data final');
      return;
    }
    setDateError('');
    setLoading(true);
    try {
      const params = { startDate, endDate };
      if (voteFilter) params.voteFilter = voteFilter;
      const res = await api.get('/political-reports/dashboard', { params });
      setData(res.data);
    } catch (err) {
      enqueueSnackbar('Erro ao carregar relatórios. Tente novamente.', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, voteFilter]);

  useEffect(() => { fetchData(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Re-fetch when vote filter is cleared (removed)
  useEffect(() => {
    if (voteFilter === '' && data) fetchData();
  }, [voteFilter]); // eslint-disable-line react-hooks/exhaustive-deps

  // Computed summaries
  const summaryCards = useMemo(() => {
    if (!data) return [];
    const totalContacts = data.contactsByPeriod?.data?.reduce((a, b) => a + b, 0) || 0;
    const totalDemands = (data.demandsByNeighborhood?.series || []).reduce((sum, s) => sum + s.data.reduce((a, b) => a + b, 0), 0);
    const totalPipeline = (data.pipelineEvolution?.stages || []).reduce((sum, s) => sum + (s.data?.length > 0 ? s.data[s.data.length - 1] : 0), 0);
    const totalLeaders = data.leadershipRanking?.length || 0;
    const totalTasks = (data.teamTasks || []).reduce((sum, r) => sum + r.total, 0);
    const totalEvents = data.eventsSummary?.byStatus ? Object.values(data.eventsSummary.byStatus).reduce((a, b) => a + b, 0) : 0;
    return [
      { icon: IconUsers, title: 'Contatos Conquistados', value: totalContacts, color: theme.palette.primary.main, section: 'contatos' },
      { icon: IconClipboardList, title: 'Demandas Atendidas', value: totalDemands, color: '#1e88e5', section: 'demandas' },
      { icon: IconChartBar, title: 'Oportunidades Pipeline', value: totalPipeline, color: '#7c4dff', section: 'pipeline' },
      { icon: IconTrophy, title: 'Lideranças Ativas', value: totalLeaders, color: '#ff9800', section: 'liderancas' },
      { icon: IconChecklist, title: 'Tarefas da Equipe', value: totalTasks, color: '#4caf50', section: 'tarefas' },
      { icon: IconCalendarEvent, title: 'Eventos', value: totalEvents, color: '#e91e63', section: 'eventos' }
    ];
  }, [data, theme]);

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      const html2canvas = (await import('html2canvas')).default;
      const { jsPDF } = await import('jspdf');
      const element = contentRef.current;
      if (!element) return;
      const canvas = await html2canvas(element, { scale: 2, useCORS: true, logging: false });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const margin = 10;
      const contentWidth = pageWidth - margin * 2;
      const imgHeight = (canvas.height * contentWidth) / canvas.width;
      pdf.setFontSize(12);
      pdf.text(`Relatórios — ${moment(startDate).format('DD/MM/YYYY')} a ${moment(endDate).format('DD/MM/YYYY')}`, margin, 15);
      pdf.addImage(imgData, 'PNG', margin, 20, contentWidth, imgHeight, undefined, 'FAST');
      pdf.setFontSize(8);
      pdf.text(`Gerado em: ${moment().format('DD/MM/YYYY HH:mm:ss')}`, margin, pdf.internal.pageSize.getHeight() - 5);
      pdf.save(`relatorios-${moment().format('YYYY-MM-DD')}.pdf`);
    } catch (err) {
      enqueueSnackbar('Falha ao exportar PDF.', { variant: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const periodLabel = `${moment(startDate).format('DD/MM/YYYY')} — ${moment(endDate).format('DD/MM/YYYY')}`;

  // Section filter definitions
  const SECTION_FILTERS = [
    { key: null, label: 'Todos', icon: IconReportAnalytics },
    { key: 'contatos', label: 'Contatos', icon: IconUsers },
    { key: 'demandas', label: 'Demandas', icon: IconClipboardList },
    { key: 'pipeline', label: 'Pipeline', icon: IconChartBar },
    { key: 'liderancas', label: 'Lideranças', icon: IconTrophy },
    { key: 'metas', label: 'Metas', icon: IconTarget },
    { key: 'financeiro', label: 'Financeiro', icon: IconCash },
    { key: 'tarefas', label: 'Tarefas', icon: IconChecklist },
    { key: 'eventos', label: 'Eventos', icon: IconCalendarEvent }
  ];

  const show = (section) => !activeSection || activeSection === section;

  return (
    <Grid container spacing={gridSpacing}>
      {/* ===== HEADER ===== */}
      <Grid size={12}>
        <MainCard>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2} alignItems="center" justifyContent="space-between">
            <Stack direction="row" spacing={1.5} alignItems="center">
              <Avatar variant="rounded" sx={{ width: 44, height: 44, bgcolor: alpha(theme.palette.primary.main, 0.08), borderRadius: 2 }}>
                <IconReportAnalytics size={24} color={theme.palette.primary.main} />
              </Avatar>
              <Box>
                <Typography variant="h3" fontWeight={700}>Relatórios Políticos</Typography>
                <Typography variant="caption" color="textSecondary">Análise completa do período selecionado</Typography>
              </Box>
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems="center">
              <TextField
                type="date"
                label="Início"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                size="small"
                error={!!dateError}
                sx={{ minWidth: 150 }}
              />
              <TextField
                type="date"
                label="Fim"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                InputLabelProps={{ shrink: true }}
                size="small"
                error={!!dateError}
                sx={{ minWidth: 150 }}
              />
              <Button variant="contained" startIcon={<IconFilter size={18} />} onClick={() => setShowFilterPanel(!showFilterPanel)} sx={{ height: 40, position: 'relative' }}>
                Filtrar
                {voteFilter && (
                  <Box sx={{ position: 'absolute', top: -4, right: -4, width: 10, height: 10, borderRadius: '50%', bgcolor: 'error.main' }} />
                )}
              </Button>
              <Tooltip title="Atualizar dados">
                <IconButton onClick={fetchData} disabled={loading} size="small"><IconRefresh size={18} /></IconButton>
              </Tooltip>
              <Button
                variant="outlined"
                color="error"
                startIcon={exporting ? <CircularProgress size={16} /> : <IconFileTypePdf size={18} />}
                onClick={handleExportPdf}
                disabled={exporting || loading}
                sx={{ height: 40 }}
              >
                PDF
              </Button>
            </Stack>
          </Stack>
          {dateError && <Typography variant="caption" color="error" sx={{ mt: 1, display: 'block' }}>{dateError}</Typography>}
          {loading && <LinearProgress sx={{ mt: 2, borderRadius: 2 }} />}

          {/* Vote Filter Panel */}
          {showFilterPanel && (
            <Box sx={{ mt: 2, p: 2, borderRadius: 2, bgcolor: alpha(theme.palette.primary.main, 0.02), border: `1px solid ${theme.palette.divider}` }}>
              <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
                <Typography variant="subtitle2" fontWeight={600}>Filtrar por Posicionamento do Contato</Typography>
                <IconButton size="small" onClick={() => setShowFilterPanel(false)}><IconX size={16} /></IconButton>
              </Stack>
              <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.5, mb: 2 }}>
                {VOTE_OPTIONS.map((opt) => {
                  const VoteIcon = opt.icon;
                  const isActive = voteFilter === opt.value;
                  return (
                    <Chip
                      key={opt.value}
                      icon={<VoteIcon size={14} />}
                      label={opt.label}
                      size="small"
                      onClick={() => setVoteFilter(opt.value)}
                      variant={isActive ? 'filled' : 'outlined'}
                      sx={{
                        fontWeight: isActive ? 700 : 400,
                        bgcolor: isActive ? opt.color : 'transparent',
                        color: isActive ? '#fff' : 'text.primary',
                        borderColor: opt.color,
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        '& .MuiChip-icon': { color: isActive ? '#fff' : opt.color },
                        '&:hover': { bgcolor: isActive ? opt.color : alpha(opt.color, 0.1) }
                      }}
                    />
                  );
                })}
              </Stack>
              <Button variant="contained" size="small" onClick={() => { fetchData(); setShowFilterPanel(false); }} disabled={loading} startIcon={<IconFilter size={16} />}>
                Aplicar Filtro
              </Button>
              {voteFilter && (
                <Button variant="text" size="small" onClick={() => { setVoteFilter(''); }} sx={{ ml: 1 }} color="error">
                  Limpar
                </Button>
              )}
            </Box>
          )}
        </MainCard>
      </Grid>

      {/* ===== ACTIVE VOTE FILTER INDICATOR ===== */}
      {voteFilter && (
        <Grid size={12}>
          <Card variant="outlined" sx={{ borderRadius: 2, borderColor: VOTE_OPTIONS.find(v => v.value === voteFilter)?.color, borderWidth: 2 }}>
            <CardContent sx={{ py: 1, px: 2, '&:last-child': { pb: 1 } }}>
              <Stack direction="row" alignItems="center" justifyContent="space-between">
                <Stack direction="row" alignItems="center" spacing={1}>
                  <IconFilter size={16} color={VOTE_OPTIONS.find(v => v.value === voteFilter)?.color} />
                  <Typography variant="body2" fontWeight={600}>
                    Filtrando por: <span style={{ color: VOTE_OPTIONS.find(v => v.value === voteFilter)?.color }}>{VOTE_OPTIONS.find(v => v.value === voteFilter)?.label}</span>
                  </Typography>
                </Stack>
                <Chip
                  label="Remover filtro"
                  size="small"
                  variant="outlined"
                  color="error"
                  onClick={() => setVoteFilter('')}
                  onDelete={() => setVoteFilter('')}
                  sx={{ cursor: 'pointer' }}
                />
              </Stack>
            </CardContent>
          </Card>
        </Grid>
      )}

      {/* ===== SECTION FILTERS ===== */}
      <Grid size={12}>
        <Card variant="outlined" sx={{ borderRadius: 3 }}>
          <CardContent sx={{ py: 1.5, px: 2, '&:last-child': { pb: 1.5 } }}>
            <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
              {SECTION_FILTERS.map((f) => {
                const isActive = activeSection === f.key;
                const FilterIcon = f.icon;
                return (
                  <Chip
                    key={f.label}
                    icon={<FilterIcon size={14} />}
                    label={f.label}
                    size="small"
                    variant={isActive ? 'filled' : 'outlined'}
                    color={isActive ? 'primary' : 'default'}
                    onClick={() => setActiveSection(f.key)}
                    sx={{
                      fontWeight: isActive ? 700 : 400,
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      '&:hover': { bgcolor: isActive ? undefined : alpha(theme.palette.primary.main, 0.08) }
                    }}
                  />
                );
              })}
            </Stack>
          </CardContent>
        </Card>
      </Grid>

      {/* ===== SUMMARY CARDS ===== */}
      {summaryCards.map((card) => (
        <Grid key={card.title} size={{ xs: 6, sm: 4, md: 2 }}>
          <SummaryCard
            icon={card.icon}
            title={card.title}
            value={loading ? '...' : card.value}
            color={card.color}
            onClick={() => setActiveSection(activeSection === card.section ? null : card.section)}
            active={activeSection === card.section}
          />
        </Grid>
      ))}

      {/* ===== REPORT CONTENT ===== */}
      <Grid size={12}>
        <Box ref={contentRef}>
          <Grid container spacing={gridSpacing}>
            {/* Contatos Conquistados */}
            {show('contatos') && (
              <Grid size={12}>
                <SubCard title={<SectionHeader icon={IconUsers} title="Contatos Conquistados por Período" badge={periodLabel} />}>
                  <ContactsChart data={data?.contactsByPeriod} theme={theme} />
                </SubCard>
              </Grid>
            )}

            {/* Demandas */}
            {show('demandas') && (
              <Grid size={activeSection ? 12 : { xs: 12, lg: 6 }}>
                <SubCard title={<SectionHeader icon={IconBuildingCommunity} title="Demandas por Bairro" />}>
                  <DemandsChart data={data?.demandsByNeighborhood} theme={theme} />
                </SubCard>
              </Grid>
            )}

            {/* Pipeline */}
            {show('pipeline') && (
              <Grid size={activeSection ? 12 : { xs: 12, lg: 6 }}>
                <SubCard title={<SectionHeader icon={IconChartBar} title="Evolução do Pipeline" />}>
                  <PipelineChart data={data?.pipelineEvolution} theme={theme} />
                </SubCard>
              </Grid>
            )}

            {/* Heatmap (shows with demandas or contatos) */}
            {(show('contatos') || show('demandas')) && (
              <Grid size={activeSection ? 12 : { xs: 12, lg: 6 }}>
                <SubCard title={<SectionHeader icon={IconMapPin} title="Mapa de Calor de Atividade" />}>
                  <ActivityHeatmap data={data?.activityHeatmap} theme={theme} />
                </SubCard>
              </Grid>
            )}

            {/* Lideranças */}
            {show('liderancas') && (
              <Grid size={activeSection ? 12 : { xs: 12, lg: 6 }}>
                <SubCard title={<SectionHeader icon={IconTrophy} title="Ranking de Lideranças" />}>
                  <LeadershipRanking data={data?.leadershipRanking} theme={theme} />
                </SubCard>
              </Grid>
            )}

            {/* Metas */}
            {show('metas') && (
              <Grid size={12}>
                <SubCard title={<SectionHeader icon={IconTarget} title="Metas por Zona Eleitoral" />}>
                  <ZoneGoalsProgress data={data?.zoneGoals} theme={theme} />
                </SubCard>
              </Grid>
            )}

            {/* Financeiro */}
            {show('financeiro') && (
              <Grid size={12}>
                <SubCard title={<SectionHeader icon={IconCash} title="Resumo Financeiro" />}>
                  <FinancialSummary data={data?.financialSummary} theme={theme} />
                </SubCard>
              </Grid>
            )}

            {/* Tarefas */}
            {show('tarefas') && (
              <Grid size={activeSection ? 12 : { xs: 12, lg: 6 }}>
                <SubCard title={<SectionHeader icon={IconChecklist} title="Tarefas da Equipe" />}>
                  <TeamTasksSummary data={data?.teamTasks} theme={theme} />
                </SubCard>
              </Grid>
            )}

            {/* Eventos */}
            {show('eventos') && (
              <Grid size={activeSection ? 12 : { xs: 12, lg: 6 }}>
                <SubCard title={<SectionHeader icon={IconCalendarEvent} title="Eventos Realizados" />}>
                  <EventsSummary data={data?.eventsSummary} theme={theme} />
                </SubCard>
              </Grid>
            )}
          </Grid>
        </Box>
      </Grid>
    </Grid>
  );
};

export default PoliticalReportsPage;
