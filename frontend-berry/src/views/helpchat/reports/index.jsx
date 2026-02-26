import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

// material-ui
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Avatar from '@mui/material/Avatar';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import Button from '@mui/material/Button';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import TablePagination from '@mui/material/TablePagination';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import OutlinedInput from '@mui/material/OutlinedInput';
import Checkbox from '@mui/material/Checkbox';
import ListItemText from '@mui/material/ListItemText';
import Skeleton from '@mui/material/Skeleton';
import Rating from '@mui/material/Rating';
import Divider from '@mui/material/Divider';
import LinearProgress from '@mui/material/LinearProgress';
import Collapse from '@mui/material/Collapse';
import { useTheme, alpha } from '@mui/material/styles';

// third party
import Chart from 'react-apexcharts';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import useAuth from 'hooks/useAuth';
import api from 'services/api';
import { gridSpacing } from 'store/constant';

// assets
import {
  IconSearch, IconFilter, IconDownload, IconFileSpreadsheet,
  IconReportAnalytics, IconTicket, IconClock, IconStar,
  IconUsers, IconArrowRight, IconHistory, IconChevronDown,
  IconChevronUp, IconCalendar, IconFilterOff, IconStarFilled,
  IconMessageCircle, IconBrandWhatsapp
} from '@tabler/icons-react';

// ==============================|| HELPERS ||============================== //

const getFirstDayOfMonth = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
};

const getToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const statusMap = {
  ABERTO: { label: 'Aberto', color: 'info' },
  FECHADO: { label: 'Fechado', color: 'default' },
  PENDENTE: { label: 'Pendente', color: 'warning' },
  GRUPO: { label: 'Grupo', color: 'secondary' },
  NPS: { label: 'NPS', color: 'primary' },
  LGPD: { label: 'LGPD', color: 'error' }
};

// ==============================|| STAT CARD ||============================== //

function StatCard({ icon: Icon, label, value, color, subtitle }) {
  const theme = useTheme();
  const colorMain = theme.palette[color]?.main || theme.palette.primary.main;
  return (
    <Box
      sx={{
        p: 2.5, borderRadius: 3, height: '100%', minHeight: 100,
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: 'divider',
        position: 'relative', overflow: 'hidden',
        display: 'flex', alignItems: 'center'
      }}
    >
      <Box sx={{
        position: 'absolute', top: -15, right: -15,
        width: 70, height: 70, borderRadius: '50%',
        bgcolor: alpha(colorMain, 0.08)
      }} />
      <Stack direction="row" alignItems="center" spacing={1.5}>
        <Avatar
          sx={{
            width: 44, height: 44,
            bgcolor: alpha(colorMain, 0.15),
            color: colorMain
          }}
        >
          <Icon size={22} stroke={1.5} />
        </Avatar>
        <Box>
          <Typography sx={{ fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.2 }}>
            {value}
          </Typography>
          <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', fontWeight: 500 }}>
            {label}
          </Typography>
          {subtitle && (
            <Typography sx={{ fontSize: '0.68rem', color: 'text.disabled' }}>
              {subtitle}
            </Typography>
          )}
        </Box>
      </Stack>
    </Box>
  );
}

// ==============================|| REPORTS PAGE ||============================== //

export default function ReportsPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user } = useAuth();

  // Filters
  const [dateFrom, setDateFrom] = useState(getFirstDayOfMonth());
  const [dateTo, setDateTo] = useState(getToday());
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [selectedQueues, setSelectedQueues] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState([]);
  const [selectedWhatsapps, setSelectedWhatsapps] = useState([]);
  const [contactSearch, setContactSearch] = useState('');
  const [selectedContactId, setSelectedContactId] = useState(null);
  const [contactOptions, setContactOptions] = useState([]);
  const [onlyRated, setOnlyRated] = useState(false);
  const [showFilters, setShowFilters] = useState(true);

  // Data
  const [tickets, setTickets] = useState([]);
  const [totalTickets, setTotalTickets] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(15);
  const [orderBy, setOrderBy] = useState('createdAt');
  const [order, setOrder] = useState('desc');

  // Lookup data
  const [users, setUsers] = useState([]);
  const [queues, setQueues] = useState([]);
  const [whatsapps, setWhatsapps] = useState([]);

  // Load lookup data
  useEffect(() => {
    const loadLookups = async () => {
      try {
        const [usersRes, queuesRes, whatsappsRes] = await Promise.all([
          api.get('/users/list').catch(() => ({ data: [] })),
          api.get('/queue').catch(() => ({ data: [] })),
          api.get('/whatsapp').catch(() => ({ data: [] }))
        ]);
        setUsers(Array.isArray(usersRes.data) ? usersRes.data : usersRes.data?.users || []);
        setQueues(Array.isArray(queuesRes.data) ? queuesRes.data : []);
        setWhatsapps(Array.isArray(whatsappsRes.data) ? whatsappsRes.data : []);
      } catch (err) {
        console.error('Error loading lookups:', err);
      }
    };
    loadLookups();
  }, []);

  // Contact search
  useEffect(() => {
    if (contactSearch.length < 2) { setContactOptions([]); return; }
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get('contacts', { params: { searchParam: contactSearch } });
        setContactOptions(data.contacts || []);
      } catch (err) { /* ignore */ }
    }, 400);
    return () => clearTimeout(timer);
  }, [contactSearch]);

  // Fetch report
  const fetchReport = useCallback(async (pageNum = 0) => {
    setLoading(true);
    try {
      const { data } = await api.get('/ticketreport/reports', {
        params: {
          dateFrom,
          dateTo,
          users: JSON.stringify(selectedUsers),
          queueIds: JSON.stringify(selectedQueues),
          status: JSON.stringify(selectedStatus),
          whatsappId: JSON.stringify(selectedWhatsapps),
          contactId: selectedContactId || '',
          page: pageNum + 1,
          pageSize: rowsPerPage,
          onlyRated: onlyRated ? 'true' : 'false'
        }
      });
      setTickets(data.tickets || []);
      setTotalTickets(data.totalTickets?.total || 0);
      setPage(pageNum);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [dateFrom, dateTo, selectedUsers, selectedQueues, selectedStatus, selectedWhatsapps, selectedContactId, rowsPerPage, onlyRated]);

  const handleFilter = () => { fetchReport(0); };

  const handleClearFilters = () => {
    setDateFrom(getFirstDayOfMonth());
    setDateTo(getToday());
    setSelectedUsers([]);
    setSelectedQueues([]);
    setSelectedStatus([]);
    setSelectedWhatsapps([]);
    setContactSearch('');
    setSelectedContactId(null);
    setOnlyRated(false);
  };

  const handleSort = (property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  // Client-side sort (since backend doesn't support sort param)
  const sortedTickets = useMemo(() => {
    if (!tickets.length) return [];
    return [...tickets].sort((a, b) => {
      let aVal = a[orderBy] || '';
      let bVal = b[orderBy] || '';
      if (orderBy === 'id' || orderBy === 'NPS') {
        aVal = Number(aVal) || 0;
        bVal = Number(bVal) || 0;
      }
      if (typeof aVal === 'string') aVal = aVal.toLowerCase();
      if (typeof bVal === 'string') bVal = bVal.toLowerCase();
      if (aVal < bVal) return order === 'asc' ? -1 : 1;
      if (aVal > bVal) return order === 'asc' ? 1 : -1;
      return 0;
    });
  }, [tickets, orderBy, order]);

  // Stats from current page data
  const stats = useMemo(() => {
    const rated = tickets.filter(t => Number(t.NPS) > 0);
    const avgNps = rated.length > 0 ? (rated.reduce((s, t) => s + Number(t.NPS), 0) / rated.length).toFixed(1) : '—';
    const statusCount = {};
    tickets.forEach(t => { statusCount[t.status] = (statusCount[t.status] || 0) + 1; });
    return { avgNps, ratedCount: rated.length, statusCount };
  }, [tickets]);

  // Status distribution chart
  const statusChartOptions = useMemo(() => {
    const labels = Object.keys(stats.statusCount);
    const series = Object.values(stats.statusCount);
    const colors = labels.map(s => {
      const map = { ABERTO: theme.palette.info.main, FECHADO: theme.palette.grey[500], PENDENTE: theme.palette.warning.main, GRUPO: theme.palette.secondary.main, NPS: theme.palette.primary.main, LGPD: theme.palette.error.main };
      return map[s] || theme.palette.grey[400];
    });
    return {
      options: {
        chart: { type: 'donut', background: 'transparent' },
        labels: labels.map(s => statusMap[s]?.label || s),
        colors,
        legend: { position: 'bottom', fontSize: '12px' },
        dataLabels: { enabled: true, style: { fontSize: '11px' } },
        plotOptions: { pie: { donut: { size: '55%' } } },
        stroke: { width: 0 },
        theme: { mode: theme.palette.mode }
      },
      series
    };
  }, [stats.statusCount, theme]);

  // Export CSV
  const handleExportCSV = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/ticketreport/reports', {
        params: {
          dateFrom, dateTo,
          users: JSON.stringify(selectedUsers),
          queueIds: JSON.stringify(selectedQueues),
          status: JSON.stringify(selectedStatus),
          whatsappId: JSON.stringify(selectedWhatsapps),
          contactId: selectedContactId || '',
          page: 1, pageSize: 999999,
          onlyRated: onlyRated ? 'true' : 'false'
        }
      });
      const rows = data.tickets || [];
      if (!rows.length) return;
      const headers = ['ID', 'Conexão', 'Contato', 'Atendente', 'Fila', 'Status', 'Última Mensagem', 'Abertura', 'Fechamento', 'Tempo', 'NPS'];
      const csvRows = [headers.join(';')];
      rows.forEach(t => {
        csvRows.push([
          t.id, t.whatsappName || '', t.contactName || '', t.userName || '',
          t.queueName || '', t.status || '', `"${(t.lastMessage || '').replace(/"/g, '""')}"`,
          t.createdAt || '', t.closedAt || '', t.supportTime || '', t.NPS || 0
        ].join(';'));
      });
      const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `relatorio-atendimentos-${dateFrom}-${dateTo}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { id: 'id', label: 'ID', width: 60, align: 'center' },
    { id: 'whatsappName', label: 'Conexão', width: 110 },
    { id: 'contactName', label: 'Contato', width: 150 },
    { id: 'userName', label: 'Atendente', width: 120 },
    { id: 'queueName', label: 'Fila', width: 100 },
    { id: 'status', label: 'Status', width: 90, align: 'center' },
    { id: 'lastMessage', label: 'Última Mensagem', width: 200 },
    { id: 'createdAt', label: 'Abertura', width: 120, align: 'center' },
    { id: 'closedAt', label: 'Fechamento', width: 120, align: 'center' },
    { id: 'supportTime', label: 'Tempo', width: 120, align: 'center' },
    { id: 'NPS', label: 'NPS', width: 80, align: 'center' }
  ];


  return (
    <MainCard
      title={
        <Stack direction="row" alignItems="center" spacing={1}>
          <IconReportAnalytics size={22} stroke={1.5} />
          <Typography variant="h4">Relatórios de Atendimentos</Typography>
        </Stack>
      }
      secondary={
        <Stack direction="row" spacing={1}>
          <Tooltip title="Exportar CSV" arrow>
            <Button
              variant="outlined" size="small" startIcon={<IconFileSpreadsheet size={16} stroke={1.5} />}
              onClick={handleExportCSV} disabled={loading || !tickets.length}
              sx={{ borderRadius: 2 }}
            >
              Exportar
            </Button>
          </Tooltip>
          <Button
            variant={showFilters ? 'contained' : 'outlined'}
            size="small"
            startIcon={<IconFilter size={16} stroke={1.5} />}
            onClick={() => setShowFilters(!showFilters)}
            sx={{ borderRadius: 2 }}
          >
            Filtros
          </Button>
        </Stack>
      }
    >
      {/* Filters */}
      <Collapse in={showFilters}>
        <SubCard sx={{ mb: 2.5 }}>
          <Grid container spacing={2}>
            {/* Date range */}
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField
                label="Data Inicial" type="date" value={dateFrom} fullWidth size="small"
                onChange={(e) => setDateFrom(e.target.value)}
                slotProps={{ inputLabel: { shrink: true }, input: { startAdornment: <InputAdornment position="start"><IconCalendar size={16} stroke={1.5} /></InputAdornment> } }}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField
                label="Data Final" type="date" value={dateTo} fullWidth size="small"
                onChange={(e) => setDateTo(e.target.value)}
                slotProps={{ inputLabel: { shrink: true }, input: { startAdornment: <InputAdornment position="start"><IconCalendar size={16} stroke={1.5} /></InputAdornment> } }}
              />
            </Grid>

            {/* Users */}
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Atendentes</InputLabel>
                <Select
                  multiple value={selectedUsers}
                  onChange={(e) => setSelectedUsers(e.target.value)}
                  input={<OutlinedInput label="Atendentes" />}
                  renderValue={(sel) => sel.length === 0 ? '' : `${sel.length} selecionado(s)`}
                >
                  {users.map((u) => (
                    <MenuItem key={u.id} value={u.id}>
                      <Checkbox checked={selectedUsers.includes(u.id)} size="small" />
                      <ListItemText primary={u.name} primaryTypographyProps={{ fontSize: '0.85rem' }} />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {/* Queues */}
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Filas</InputLabel>
                <Select
                  multiple value={selectedQueues}
                  onChange={(e) => setSelectedQueues(e.target.value)}
                  input={<OutlinedInput label="Filas" />}
                  renderValue={(sel) => sel.length === 0 ? '' : `${sel.length} selecionada(s)`}
                >
                  {queues.map((q) => (
                    <MenuItem key={q.id} value={q.id}>
                      <Checkbox checked={selectedQueues.includes(q.id)} size="small" />
                      <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: q.color || '#9e9e9e', mr: 1 }} />
                      <ListItemText primary={q.name} primaryTypographyProps={{ fontSize: '0.85rem' }} />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {/* Status */}
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Status</InputLabel>
                <Select
                  multiple value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  input={<OutlinedInput label="Status" />}
                  renderValue={(sel) => sel.length === 0 ? '' : sel.join(', ')}
                >
                  {['open', 'closed', 'pending', 'group', 'nps', 'lgpd'].map((s) => (
                    <MenuItem key={s} value={s}>
                      <Checkbox checked={selectedStatus.includes(s)} size="small" />
                      <ListItemText primary={s === 'open' ? 'Aberto' : s === 'closed' ? 'Fechado' : s === 'pending' ? 'Pendente' : s === 'group' ? 'Grupo' : s.toUpperCase()} primaryTypographyProps={{ fontSize: '0.85rem' }} />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {/* Whatsapps */}
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Conexões</InputLabel>
                <Select
                  multiple value={selectedWhatsapps}
                  onChange={(e) => setSelectedWhatsapps(e.target.value)}
                  input={<OutlinedInput label="Conexões" />}
                  renderValue={(sel) => sel.length === 0 ? '' : `${sel.length} conexão(ões)`}
                >
                  {whatsapps.map((w) => (
                    <MenuItem key={w.id} value={w.id}>
                      <Checkbox checked={selectedWhatsapps.includes(w.id)} size="small" />
                      <ListItemText primary={w.name} primaryTypographyProps={{ fontSize: '0.85rem' }} />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            {/* Contact search */}
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <TextField
                label="Buscar Contato" size="small" fullWidth
                value={contactSearch}
                onChange={(e) => { setContactSearch(e.target.value); setSelectedContactId(null); }}
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><IconSearch size={16} stroke={1.5} /></InputAdornment> } }}
              />
              {contactOptions.length > 0 && contactSearch.length >= 2 && !selectedContactId && (
                <Box sx={{
                  position: 'absolute', zIndex: 10, bgcolor: 'background.paper',
                  border: '1px solid', borderColor: 'divider', borderRadius: 1,
                  maxHeight: 200, overflowY: 'auto', mt: 0.5, width: '100%',
                  boxShadow: theme.shadows[4]
                }}>
                  {contactOptions.slice(0, 8).map((c) => (
                    <Box
                      key={c.id}
                      onClick={() => { setSelectedContactId(c.id); setContactSearch(c.name); setContactOptions([]); }}
                      sx={{ px: 1.5, py: 0.75, cursor: 'pointer', '&:hover': { bgcolor: 'action.hover' }, fontSize: '0.85rem' }}
                    >
                      {c.name} {c.number ? `- ${c.number}` : ''}
                    </Box>
                  ))}
                </Box>
              )}
            </Grid>

            {/* Only rated + Actions */}
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ height: '100%' }}>
                <Tooltip title="Apenas avaliados" arrow>
                  <IconButton
                    onClick={() => setOnlyRated(!onlyRated)}
                    sx={{
                      color: onlyRated ? 'warning.main' : 'text.secondary',
                      bgcolor: onlyRated ? alpha(theme.palette.warning.main, 0.1) : 'transparent',
                      borderRadius: 2, p: 1
                    }}
                  >
                    {onlyRated ? <IconStarFilled size={20} /> : <IconStar size={20} stroke={1.5} />}
                  </IconButton>
                </Tooltip>
                <Button
                  variant="contained" onClick={handleFilter}
                  startIcon={<IconSearch size={16} stroke={1.5} />}
                  sx={{ borderRadius: 2, flex: 1 }}
                >
                  Filtrar
                </Button>
                <Tooltip title="Limpar filtros" arrow>
                  <IconButton onClick={handleClearFilters} size="small" sx={{ borderRadius: 2 }}>
                    <IconFilterOff size={18} stroke={1.5} />
                  </IconButton>
                </Tooltip>
              </Stack>
            </Grid>
          </Grid>
        </SubCard>
      </Collapse>

      {/* Loading bar */}
      {loading && <LinearProgress sx={{ mb: 2, borderRadius: 1 }} />}

      {/* Stats + Chart row */}
      {tickets.length > 0 && (
        <Grid container spacing={gridSpacing} sx={{ mb: 2.5, alignItems: 'stretch' }}>
          <Grid size={{ xs: 12, sm: 6, md: 3 }} sx={{ display: 'flex' }}>
            <Box sx={{ width: '100%' }}>
              <StatCard icon={IconTicket} label="Total de Tickets" value={totalTickets} color="primary" subtitle={`${tickets.length} nesta página`} />
            </Box>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }} sx={{ display: 'flex' }}>
            <Box sx={{ width: '100%' }}>
              <StatCard icon={IconStar} label="NPS Médio" value={stats.avgNps} color="warning" subtitle={`${stats.ratedCount} avaliações`} />
            </Box>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }} sx={{ display: 'flex' }}>
            <Box sx={{ width: '100%' }}>
              <StatCard icon={IconClock} label="Período" value={`${dateFrom.split('-').reverse().slice(0, 2).join('/')} - ${dateTo.split('-').reverse().slice(0, 2).join('/')}`} color="info" />
            </Box>
          </Grid>
          <Grid size={{ xs: 12, sm: 6, md: 3 }} sx={{ display: 'flex' }}>
            <Box
              sx={{
                width: '100%', p: 2.5, borderRadius: 3, minHeight: 100,
                bgcolor: 'background.paper',
                border: '1px solid',
                borderColor: 'divider',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                position: 'relative', overflow: 'hidden'
              }}
            >
              {statusChartOptions.series.length > 0 ? (
                <Chart
                  options={statusChartOptions.options}
                  series={statusChartOptions.series}
                  type="donut"
                  height={140}
                  width={200}
                />
              ) : (
                <Typography variant="body2" color="text.secondary">Sem dados</Typography>
              )}
            </Box>
          </Grid>
        </Grid>
      )}

      {/* Table */}
      <TableContainer sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              {columns.map((col) => (
                <TableCell
                  key={col.id}
                  align={col.align || 'left'}
                  sx={{ fontWeight: 600, fontSize: '0.78rem', width: col.width, bgcolor: alpha(theme.palette.primary.main, 0.04) }}
                >
                  <TableSortLabel
                    active={orderBy === col.id}
                    direction={orderBy === col.id ? order : 'asc'}
                    onClick={() => handleSort(col.id)}
                  >
                    {col.label}
                  </TableSortLabel>
                </TableCell>
              ))}
              <TableCell align="center" sx={{ fontWeight: 600, fontSize: '0.78rem', width: 80, bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                Ações
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && !tickets.length ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  {columns.map((col) => (
                    <TableCell key={col.id}><Skeleton variant="text" /></TableCell>
                  ))}
                  <TableCell><Skeleton variant="text" /></TableCell>
                </TableRow>
              ))
            ) : sortedTickets.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length + 1} align="center" sx={{ py: 6 }}>
                  <Stack alignItems="center" spacing={1}>
                    <Avatar sx={{ width: 56, height: 56, bgcolor: alpha(theme.palette.primary.main, 0.08) }}>
                      <IconReportAnalytics size={28} stroke={1} color={theme.palette.primary.main} />
                    </Avatar>
                    <Typography variant="body1" color="textSecondary">
                      {totalTickets === 0 && !loading ? 'Aplique os filtros para gerar o relatório' : 'Nenhum resultado encontrado'}
                    </Typography>
                  </Stack>
                </TableCell>
              </TableRow>
            ) : (
              sortedTickets.map((ticket) => (
                <TableRow
                  key={ticket.id}
                  hover
                  sx={{ '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.02) } }}
                >
                  <TableCell align="center" sx={{ fontSize: '0.78rem', fontWeight: 600 }}>
                    #{ticket.id}
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.78rem' }}>
                    <Stack direction="row" alignItems="center" spacing={0.5}>
                      <IconBrandWhatsapp size={14} stroke={1.5} color="#25d366" />
                      <Typography noWrap sx={{ fontSize: '0.78rem', maxWidth: 90 }}>
                        {ticket.whatsappName || '—'}
                      </Typography>
                    </Stack>
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.78rem' }}>
                    <Tooltip title={ticket.contactName || ''} arrow>
                      <Typography noWrap sx={{ fontSize: '0.78rem', maxWidth: 130, fontWeight: 500 }}>
                        {ticket.contactName || '—'}
                      </Typography>
                    </Tooltip>
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.78rem' }}>
                    {ticket.userName || '—'}
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.78rem' }}>
                    {ticket.queueName || '—'}
                  </TableCell>
                  <TableCell align="center">
                    <Chip
                      size="small"
                      label={statusMap[ticket.status]?.label || ticket.status}
                      color={statusMap[ticket.status]?.color || 'default'}
                      variant="outlined"
                      sx={{ height: 22, fontSize: '0.7rem', fontWeight: 500, borderRadius: 1 }}
                    />
                  </TableCell>
                  <TableCell sx={{ fontSize: '0.75rem' }}>
                    <Tooltip title={ticket.lastMessage || ''} arrow>
                      <Typography noWrap sx={{ fontSize: '0.75rem', maxWidth: 180, color: 'text.secondary' }}>
                        {ticket.lastMessage || '—'}
                      </Typography>
                    </Tooltip>
                  </TableCell>
                  <TableCell align="center" sx={{ fontSize: '0.75rem' }}>
                    {ticket.createdAt || '—'}
                  </TableCell>
                  <TableCell align="center" sx={{ fontSize: '0.75rem' }}>
                    {ticket.closedAt || '—'}
                  </TableCell>
                  <TableCell align="center" sx={{ fontSize: '0.75rem' }}>
                    {ticket.supportTime || '—'}
                  </TableCell>
                  <TableCell align="center">
                    {Number(ticket.NPS) > 0 ? (
                      <Rating value={Number(ticket.NPS)} readOnly size="small" max={5} />
                    ) : (
                      <Typography sx={{ fontSize: '0.7rem', color: 'text.disabled' }}>—</Typography>
                    )}
                  </TableCell>
                  <TableCell align="center">
                    <Stack direction="row" spacing={0.25} justifyContent="center">
                      <Tooltip title="Acessar ticket" arrow>
                        <IconButton
                          size="small"
                          onClick={() => navigate(`/helpchat/tickets/${ticket.uuid}`)}
                          sx={{ color: 'primary.main' }}
                        >
                          <IconArrowRight size={16} stroke={1.5} />
                        </IconButton>
                      </Tooltip>
                    </Stack>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Pagination */}
      {totalTickets > 0 && (
        <TablePagination
          component="div"
          count={Number(totalTickets)}
          page={page}
          onPageChange={(_, newPage) => fetchReport(newPage)}
          rowsPerPage={rowsPerPage}
          onRowsPerPageChange={(e) => { setRowsPerPage(parseInt(e.target.value, 10)); fetchReport(0); }}
          rowsPerPageOptions={[10, 15, 25, 50]}
          labelRowsPerPage="Por página:"
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
          sx={{ borderTop: '1px solid', borderColor: 'divider' }}
        />
      )}
    </MainCard>
  );
}
