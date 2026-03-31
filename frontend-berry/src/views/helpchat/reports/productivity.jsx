import { useState, useEffect, useCallback, useMemo } from 'react';

// material-ui
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Button from '@mui/material/Button';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import Skeleton from '@mui/material/Skeleton';
import LinearProgress from '@mui/material/LinearProgress';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import TextField from '@mui/material/TextField';
import { useTheme, alpha } from '@mui/material/styles';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import api from 'services/api';

// assets
import {
  IconFileSpreadsheet,
  IconChevronDown,
  IconChevronUp,
  IconReportAnalytics,
  IconClock,
  IconUsers,
  IconCheck,
  IconLoader
} from '@tabler/icons-react';

// ==============================|| HELPERS ||============================== //

const PERIOD_OPTIONS = [
  { value: 'day', label: 'Hoje' },
  { value: 'week', label: 'Esta Semana' },
  { value: 'month', label: 'Este Mês' },
  { value: 'custom', label: 'Personalizado' }
];

const formatMinutes = (minutes) => {
  if (!minutes && minutes !== 0) return '—';
  const m = Math.round(minutes);
  if (m < 60) return `${m}min`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem > 0 ? `${h}h ${rem}min` : `${h}h`;
};

const generateCSV = (rows) => {
  const headers = ['Atendente', 'Resolvidas', 'Em Andamento', 'Tempo Médio (min)'];
  const csvRows = [headers.join(';')];
  rows.forEach((r) => {
    csvRows.push([
      `"${(r.userName || '').replace(/"/g, '""')}"`,
      r.resolvedCount || 0,
      r.inProgressCount || 0,
      r.avgResolutionTimeMinutes != null ? Math.round(r.avgResolutionTimeMinutes) : 0
    ].join(';'));
  });
  return '\uFEFF' + csvRows.join('\n');
};

// ==============================|| DRILL-DOWN ROW ||============================== //

function DrillDownRow({ userId, period, dateFrom, dateTo, colSpan }) {
  const [propositions, setPropositions] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const params = { period };
        if (period === 'custom' && dateFrom && dateTo) {
          params.dateFrom = dateFrom;
          params.dateTo = dateTo;
        }
        const { data } = await api.get(`/reports/productivity/${userId}`, { params });
        if (!cancelled) setPropositions(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Error loading drill-down:', err);
        if (!cancelled) setPropositions([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [userId, period, dateFrom, dateTo]);

  if (loading) {
    return (
      <TableRow>
        <TableCell colSpan={colSpan} sx={{ py: 2 }}>
          <LinearProgress sx={{ borderRadius: 1 }} />
        </TableCell>
      </TableRow>
    );
  }

  if (!propositions.length) {
    return (
      <TableRow>
        <TableCell colSpan={colSpan} sx={{ py: 2 }}>
          <Typography variant="body2" color="text.secondary" align="center">
            Nenhuma proposição resolvida neste período
          </Typography>
        </TableCell>
      </TableRow>
    );
  }

  return (
    <TableRow>
      <TableCell colSpan={colSpan} sx={{ py: 0, px: 2 }}>
        <Box sx={{ py: 1.5 }}>
          <Typography variant="subtitle2" sx={{ mb: 1, fontWeight: 600 }}>
            Proposições Resolvidas
          </Typography>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem' }}>ID</TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem' }}>Contato</TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem' }}>Assunto</TableCell>
                <TableCell sx={{ fontWeight: 600, fontSize: '0.75rem' }}>Resolvido em</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {propositions.map((p) => (
                <TableRow key={p.id} sx={{ '&:last-child td': { borderBottom: 0 } }}>
                  <TableCell sx={{ fontSize: '0.75rem' }}>#{p.id}</TableCell>
                  <TableCell sx={{ fontSize: '0.75rem' }}>{p.contactName || '—'}</TableCell>
                  <TableCell sx={{ fontSize: '0.75rem' }}>{p.subject || p.lastMessage || '—'}</TableCell>
                  <TableCell sx={{ fontSize: '0.75rem' }}>
                    {p.closedAt ? new Date(p.closedAt).toLocaleDateString('pt-BR') : '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      </TableCell>
    </TableRow>
  );
}

// ==============================|| PRODUCTIVITY REPORT PAGE ||============================== //

export default function ProductivityReport() {
  const theme = useTheme();

  // State
  const [period, setPeriod] = useState('month');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [orderBy, setOrderBy] = useState('resolvedCount');
  const [order, setOrder] = useState('desc');
  const [expandedRow, setExpandedRow] = useState(null);

  // Fetch productivity data
  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = { period };
      if (period === 'custom' && dateFrom && dateTo) {
        params.dateFrom = dateFrom;
        params.dateTo = dateTo;
      }
      const { data: result } = await api.get('/reports/productivity', { params });
      setData(Array.isArray(result) ? result : []);
    } catch (err) {
      console.error('Error fetching productivity report:', err);
      setData([]);
    } finally {
      setLoading(false);
    }
  }, [period, dateFrom, dateTo]);

  // Load on mount and when period changes
  useEffect(() => {
    if (period !== 'custom') {
      fetchData();
    }
  }, [period]); // eslint-disable-line react-hooks/exhaustive-deps

  // For custom period, fetch when both dates are set
  useEffect(() => {
    if (period === 'custom' && dateFrom && dateTo) {
      fetchData();
    }
  }, [dateFrom, dateTo]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sort
  const handleSort = (property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const sortedData = useMemo(() => {
    if (!data.length) return [];
    return [...data].sort((a, b) => {
      const aVal = a[orderBy] ?? 0;
      const bVal = b[orderBy] ?? 0;
      if (aVal < bVal) return order === 'asc' ? -1 : 1;
      if (aVal > bVal) return order === 'asc' ? 1 : -1;
      return 0;
    });
  }, [data, orderBy, order]);

  // Toggle drill-down
  const handleRowClick = (userId) => {
    setExpandedRow(expandedRow === userId ? null : userId);
  };

  // Export CSV
  const handleExportCSV = () => {
    if (!data.length) return;
    const csv = generateCSV(data);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `relatorio-produtividade-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns = [
    { id: 'userName', label: 'Atendente', numeric: false },
    { id: 'resolvedCount', label: 'Resolvidas', numeric: true },
    { id: 'inProgressCount', label: 'Em Andamento', numeric: true },
    { id: 'avgResolutionTimeMinutes', label: 'Tempo Médio', numeric: true }
  ];

  const colSpan = columns.length + 1; // +1 for expand column

  return (
    <MainCard
      title={
        <Stack direction="row" alignItems="center" spacing={1}>
          <IconReportAnalytics size={22} stroke={1.5} />
          <Typography variant="h4">Relatório de Produtividade</Typography>
        </Stack>
      }
      secondary={
        <Tooltip title="Exportar CSV" arrow>
          <Button
            variant="outlined"
            size="small"
            startIcon={<IconFileSpreadsheet size={16} stroke={1.5} />}
            onClick={handleExportCSV}
            disabled={loading || !data.length}
            sx={{ borderRadius: 2 }}
          >
            Exportar
          </Button>
        </Tooltip>
      }
    >
      {/* Period Filter */}
      <SubCard sx={{ mb: 2.5 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={6} md={4}>
            <Stack direction="row" spacing={1} flexWrap="wrap">
              {PERIOD_OPTIONS.map((opt) => (
                <Chip
                  key={opt.value}
                  label={opt.label}
                  onClick={() => {
                    setPeriod(opt.value);
                    setExpandedRow(null);
                    if (opt.value !== 'custom') {
                      setDateFrom('');
                      setDateTo('');
                    }
                  }}
                  color={period === opt.value ? 'primary' : 'default'}
                  variant={period === opt.value ? 'filled' : 'outlined'}
                  sx={{ cursor: 'pointer' }}
                />
              ))}
            </Stack>
          </Grid>
          {period === 'custom' && (
            <>
              <Grid item xs={12} sm={3} md={2}>
                <TextField
                  label="Data Inicial"
                  type="date"
                  value={dateFrom}
                  fullWidth
                  size="small"
                  onChange={(e) => setDateFrom(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
              <Grid item xs={12} sm={3} md={2}>
                <TextField
                  label="Data Final"
                  type="date"
                  value={dateTo}
                  fullWidth
                  size="small"
                  onChange={(e) => setDateTo(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
            </>
          )}
        </Grid>
      </SubCard>

      {/* Loading */}
      {loading && <LinearProgress sx={{ mb: 2, borderRadius: 1 }} />}

      {/* Table */}
      <TableContainer sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider' }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              <TableCell
                sx={{ width: 48, bgcolor: alpha(theme.palette.primary.main, 0.04) }}
              />
              {columns.map((col) => (
                <TableCell
                  key={col.id}
                  align={col.numeric ? 'center' : 'left'}
                  sx={{
                    fontWeight: 600,
                    fontSize: '0.8rem',
                    bgcolor: alpha(theme.palette.primary.main, 0.04)
                  }}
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
            </TableRow>
          </TableHead>
          <TableBody>
            {loading && !data.length ? (
              Array.from({ length: 4 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell />
                  {columns.map((col) => (
                    <TableCell key={col.id}><Skeleton variant="text" /></TableCell>
                  ))}
                </TableRow>
              ))
            ) : sortedData.length === 0 ? (
              <TableRow>
                <TableCell colSpan={colSpan} align="center" sx={{ py: 6 }}>
                  <Stack alignItems="center" spacing={1}>
                    <IconUsers size={40} stroke={1} color={theme.palette.text.disabled} />
                    <Typography variant="body1" color="text.secondary">
                      Nenhum dado de produtividade encontrado para o período selecionado
                    </Typography>
                  </Stack>
                </TableCell>
              </TableRow>
            ) : (
              sortedData.map((row) => {
                const isExpanded = expandedRow === row.userId;
                return (
                  <Box component="tbody" key={row.userId}>
                    <TableRow
                      hover
                      onClick={() => handleRowClick(row.userId)}
                      sx={{ cursor: 'pointer', '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.02) } }}
                    >
                      <TableCell sx={{ width: 48 }}>
                        <IconButton size="small" aria-label={isExpanded ? 'Recolher' : 'Expandir'}>
                          {isExpanded
                            ? <IconChevronUp size={16} stroke={1.5} />
                            : <IconChevronDown size={16} stroke={1.5} />
                          }
                        </IconButton>
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <IconUsers size={16} stroke={1.5} color={theme.palette.primary.main} />
                          <Typography sx={{ fontSize: '0.85rem', fontWeight: 500 }}>
                            {row.userName || '—'}
                          </Typography>
                        </Stack>
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          icon={<IconCheck size={14} stroke={2} />}
                          label={row.resolvedCount ?? 0}
                          size="small"
                          color="success"
                          variant="outlined"
                          sx={{ fontWeight: 600 }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          icon={<IconLoader size={14} stroke={2} />}
                          label={row.inProgressCount ?? 0}
                          size="small"
                          color="warning"
                          variant="outlined"
                          sx={{ fontWeight: 600 }}
                        />
                      </TableCell>
                      <TableCell align="center">
                        <Stack direction="row" alignItems="center" justifyContent="center" spacing={0.5}>
                          <IconClock size={14} stroke={1.5} color={theme.palette.text.secondary} />
                          <Typography sx={{ fontSize: '0.85rem' }}>
                            {formatMinutes(row.avgResolutionTimeMinutes)}
                          </Typography>
                        </Stack>
                      </TableCell>
                    </TableRow>
                    {isExpanded && (
                      <DrillDownRow
                        userId={row.userId}
                        period={period}
                        dateFrom={dateFrom}
                        dateTo={dateTo}
                        colSpan={colSpan}
                      />
                    )}
                  </Box>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </MainCard>
  );
}
