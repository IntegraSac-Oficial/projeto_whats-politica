import { useEffect, useState, useCallback, useReducer, useMemo } from 'react';

// material-ui
import { useTheme, alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonGroup from '@mui/material/ButtonGroup';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import MenuItem from '@mui/material/MenuItem';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Skeleton from '@mui/material/Skeleton';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import MetricCard from 'views/helpchat/dashboard/components/MetricCard';
import api from 'services/api';
import useAuth from 'hooks/useAuth';
import ConfirmationModal from '../connections/ConfirmationModal';
import ProposicaoModal from './ProposicaoModal';

// assets
import {
  IconPlus,
  IconSearch,
  IconTable,
  IconLayoutKanban,
  IconChartBar,
  IconFileDescription,
  IconUser,
  IconFlag,
  IconCategory,
  IconCalendar,
  IconCheck,
  IconListDetails,
  IconProgress,
  IconCircleCheck,
  IconClock
} from '@tabler/icons-react';

// ==============================|| CONSTANTS ||============================== //

const PRIORITY_COLORS = { baixa: '#4caf50', média: '#ff9800', alta: '#f44336', urgente: '#9c27b0' };
const PRIORITY_LABELS = { baixa: 'Baixa', média: 'Média', alta: 'Alta', urgente: 'Urgente' };

const STATUS_COLORS = {
  nova: 'info',
  em_analise: 'warning',
  em_andamento: 'primary',
  'concluída': 'success',
  cancelada: 'error'
};
const STATUS_LABELS = {
  nova: 'Nova',
  em_analise: 'Em Análise',
  em_andamento: 'Em Andamento',
  'concluída': 'Concluída',
  cancelada: 'Cancelada'
};

const CATEGORY_OPTIONS = [
  { value: 'saúde', label: 'Saúde' },
  { value: 'educação', label: 'Educação' },
  { value: 'infraestrutura', label: 'Infraestrutura' },
  { value: 'segurança', label: 'Segurança' },
  { value: 'social', label: 'Social' },
  { value: 'outros', label: 'Outros' }
];

// ==============================|| REDUCER ||============================== //

const reducer = (state, action) => {
  switch (action.type) {
    case 'LOAD': {
      const newItems = [];
      action.payload.forEach((item) => {
        const idx = state.findIndex((c) => c.id === item.id);
        if (idx !== -1) {
          state[idx] = item;
        } else {
          newItems.push(item);
        }
      });
      return [...state, ...newItems];
    }
    case 'UPDATE': {
      const item = action.payload;
      const idx = state.findIndex((c) => c.id === item.id);
      if (idx !== -1) {
        state[idx] = item;
        return [...state];
      }
      return [item, ...state];
    }
    case 'DELETE':
      return state.filter((c) => c.id !== action.payload);
    case 'RESET':
      return [];
    default:
      return state;
  }
};

// ==============================|| HELPERS ||============================== //

const formatDate = (dateStr) => {
  if (!dateStr) return '-';
  return new Date(dateStr).toLocaleDateString('pt-BR', {
    day: '2-digit', month: '2-digit', year: 'numeric'
  });
};

const SkeletonRows = ({ columns = 6, rows = 5 }) => (
  <>
    {Array.from({ length: rows }).map((_, i) => (
      <TableRow key={i}>
        {Array.from({ length: columns }).map((__, j) => (
          <TableCell key={j}><Skeleton variant="text" /></TableCell>
        ))}
      </TableRow>
    ))}
  </>
);

// ==============================|| KPI CARD ||============================== //

function KPICard({ title, value, subtitle, valueColor }) {
  const theme = useTheme();
  return (
    <Card variant="outlined" sx={{ height: '100%' }}>
      <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
        <Typography variant="caption" color="textSecondary" fontWeight={500}>
          {title}
        </Typography>
        <Typography variant="h3" fontWeight={700} sx={{ mt: 0.5, color: valueColor || theme.palette.text.primary }}>
          {value}
        </Typography>
        <Typography variant="caption" color="textSecondary">
          {subtitle}
        </Typography>
      </CardContent>
    </Card>
  );
}

// ==============================|| PROPOSIÇÕES PAGE ||============================== //

export default function ProposicoesPage() {
  const theme = useTheme();
  const { user, socket } = useAuth();

  const [loading, setLoading] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [searchParam, setSearchParam] = useState('');
  const [proposicoes, dispatch] = useReducer(reducer, []);
  const [totalCount, setTotalCount] = useState(0);
  const [viewMode, setViewMode] = useState('table');

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Reset on filter change
  useEffect(() => {
    dispatch({ type: 'RESET' });
    setPageNumber(1);
  }, [searchParam, statusFilter, priorityFilter, categoryFilter]);

  // Fetch proposições with debounce
  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      const fetchData = async () => {
        try {
          const { data } = await api.get('/chamados', {
            params: {
              searchParam,
              pageNumber,
              status: statusFilter || undefined,
              priority: priorityFilter || undefined,
              category: categoryFilter || undefined,
              channel: 'proposicao'
            }
          });
          dispatch({ type: 'LOAD', payload: data.chamados || [] });
          setTotalCount(data.count || 0);
          setLoading(false);
        } catch (err) {
          console.error('Error fetching proposições:', err);
          setLoading(false);
        }
      };
      fetchData();
    }, 500);
    return () => clearTimeout(timer);
  }, [searchParam, pageNumber, statusFilter, priorityFilter, categoryFilter, refreshKey]);

  // Socket.IO real-time updates
  useEffect(() => {
    if (!socket || !user?.companyId) return;
    const handleEvent = (data) => {
      if (data.chamado?.channel !== 'proposicao') return;
      if (data.action === 'create' || data.action === 'update') {
        dispatch({ type: 'UPDATE', payload: data.chamado });
      }
      if (data.action === 'delete') {
        dispatch({ type: 'DELETE', payload: data.chamado?.id || data.chamadoId });
      }
    };
    socket.on(`company-${user.companyId}-chamado`, handleEvent);
    return () => { socket.off(`company-${user.companyId}-chamado`, handleEvent); };
  }, [socket, user?.companyId]);

  // KPI calculations
  const kpis = useMemo(() => {
    const total = totalCount;
    const emAndamento = proposicoes.filter((p) => p.status === 'em_andamento' || p.status === 'em_analise').length;
    const resolvidas = proposicoes.filter((p) => p.status === 'concluída').length;
    return { total, emAndamento, resolvidas };
  }, [proposicoes, totalCount]);

  const handleSearch = (event) => setSearchParam(event.target.value.toLowerCase());
  const handleOpenModal = () => { setSelectedId(null); setModalOpen(true); };
  const handleEdit = (id) => { setSelectedId(id); setModalOpen(true); };
  const handleCloseModal = () => { setSelectedId(null); setModalOpen(false); };

  const handleDelete = async () => {
    if (!deletingItem) return;
    try {
      await api.delete(`/chamados/${deletingItem.id}`);
    } catch (err) {
      console.error('Error deleting proposição:', err);
    }
    setDeletingItem(null);
    setConfirmModalOpen(false);
    dispatch({ type: 'RESET' });
    setPageNumber(1);
    setRefreshKey(k => k + 1);
  };

  const handleChangePage = (_, newPage) => {
    dispatch({ type: 'RESET' });
    setPageNumber(newPage + 1);
  };

  const handleRefresh = () => {
    dispatch({ type: 'RESET' });
    setPageNumber(1);
    setRefreshKey(k => k + 1);
  };

  if (!user) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>;

  return (
    <>
      <MainCard content={false}>
        {/* ==================== HEADER ==================== */}
        <Box sx={{ px: 3, pt: 3, pb: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h3" fontWeight={700}>Proposições</Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
              Gerencie solicitações e demandas dos contatos
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <ButtonGroup size="small" variant="outlined">
              <Button
                onClick={() => setViewMode('table')}
                variant={viewMode === 'table' ? 'contained' : 'outlined'}
                startIcon={<IconTable size={16} />}
              >
                Tabela
              </Button>
              <Button
                onClick={() => setViewMode('kanban')}
                variant={viewMode === 'kanban' ? 'contained' : 'outlined'}
                startIcon={<IconLayoutKanban size={16} />}
              >
                Kanban
              </Button>
              <Button
                onClick={() => setViewMode('analytics')}
                variant={viewMode === 'analytics' ? 'contained' : 'outlined'}
                startIcon={<IconChartBar size={16} />}
              >
                Analytics
              </Button>
            </ButtonGroup>
            <Button variant="contained" startIcon={<IconPlus size={18} />} onClick={handleOpenModal}>
              Nova Proposição
            </Button>
          </Box>
        </Box>

        {/* ==================== KPI CARDS ==================== */}
        <Box sx={{ px: 3, pb: 2 }}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <MetricCard title="Total" value={kpis.total} icon={IconListDetails} gradient="#2196f3" loading={loading} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <MetricCard title="Em Andamento" value={kpis.emAndamento} icon={IconProgress} gradient="#ff9800" loading={loading} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <MetricCard title="Resolvidas" value={kpis.resolvidas} icon={IconCircleCheck} gradient="#4caf50" loading={loading} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <MetricCard title="Tempo Médio" value="0.0d" icon={IconClock} gradient="#7b1fa2" loading={loading} />
            </Grid>
          </Grid>
        </Box>

        {/* ==================== FILTERS ==================== */}
        <CardContent sx={{ pt: 0 }}>
          <Grid container spacing={2} sx={{ alignItems: 'center' }}>
            <Grid size={{ xs: 12, sm: 3 }}>
              <TextField
                onChange={handleSearch}
                placeholder="Título, descrição ou contato..."
                value={searchParam}
                size="small"
                fullWidth
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start"><IconSearch size={18} stroke={1.5} /></InputAdornment>
                    )
                  }
                }}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <TextField
                select
                label="Categoria"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                size="small"
                fullWidth
              >
                <MenuItem value="">Todas as categorias</MenuItem>
                {CATEGORY_OPTIONS.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <TextField
                select
                label="Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                size="small"
                fullWidth
              >
                <MenuItem value="">Todos os status</MenuItem>
                <MenuItem value="nova">Nova</MenuItem>
                <MenuItem value="em_analise">Em Análise</MenuItem>
                <MenuItem value="em_andamento">Em Andamento</MenuItem>
                <MenuItem value="concluída">Concluída</MenuItem>
                <MenuItem value="cancelada">Cancelada</MenuItem>
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <TextField
                select
                label="Prioridade"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                size="small"
                fullWidth
              >
                <MenuItem value="">Todas as prioridades</MenuItem>
                <MenuItem value="baixa">Baixa</MenuItem>
                <MenuItem value="média">Média</MenuItem>
                <MenuItem value="alta">Alta</MenuItem>
                <MenuItem value="urgente">Urgente</MenuItem>
              </TextField>
            </Grid>
          </Grid>
        </CardContent>

        {/* ==================== TABLE ==================== */}
        <TableContainer>
          <Table sx={{ minWidth: 750 }}>
            <TableHead>
              <TableRow>
                <TableCell>Proposição</TableCell>
                <TableCell align="center">Categoria</TableCell>
                <TableCell align="center">Status</TableCell>
                <TableCell align="center">Prioridade</TableCell>
                <TableCell align="center">Contato</TableCell>
                <TableCell align="center">Cadastro</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {proposicoes.map((item) => (
                <TableRow hover key={item.id} sx={{ cursor: 'pointer' }} onClick={() => handleEdit(item.id)}>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Box
                        sx={{
                          width: 36, height: 36, borderRadius: 1,
                          bgcolor: alpha(theme.palette.primary.main, 0.08),
                          display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0
                        }}
                      >
                        <IconFileDescription size={18} stroke={1.5} color={theme.palette.primary.main} />
                      </Box>
                      <Box>
                        <Typography variant="subtitle2" fontWeight={600}>{item.title}</Typography>
                        {item.description && (
                          <Typography variant="caption" color="textSecondary" sx={{ display: 'block', maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {item.description}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell align="center">
                    <Chip size="small" label={item.category || '-'} variant="outlined" sx={{ textTransform: 'capitalize' }} />
                  </TableCell>
                  <TableCell align="center">
                    <Chip
                      size="small"
                      label={STATUS_LABELS[item.status] || item.status}
                      variant="outlined"
                      color={STATUS_COLORS[item.status] || 'default'}
                      sx={{ minWidth: 90 }}
                    />
                  </TableCell>
                  <TableCell align="center">
                    {item.priority ? (
                      <Chip
                        size="small"
                        label={PRIORITY_LABELS[item.priority] || item.priority}
                        sx={{ bgcolor: PRIORITY_COLORS[item.priority] || 'grey.500', color: '#fff', fontWeight: 600, minWidth: 70 }}
                      />
                    ) : '-'}
                  </TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                      <IconUser size={14} stroke={1.5} />
                      <Typography variant="body2">{item.contact?.name || '-'}</Typography>
                    </Box>
                  </TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                      <IconCalendar size={14} stroke={1.5} />
                      <Typography variant="body2">{formatDate(item.createdAt)}</Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}

              {loading && <SkeletonRows />}

              {/* Empty state */}
              {!loading && proposicoes.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 8 }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                      <IconFileDescription size={48} stroke={1} color={theme.palette.text.disabled} />
                      <Typography variant="h5" color="textSecondary">
                        Nenhuma proposição encontrada
                      </Typography>
                      <Typography
                        variant="body2"
                        color="primary"
                        sx={{ cursor: 'pointer', '&:hover': { textDecoration: 'underline' } }}
                        onClick={handleOpenModal}
                      >
                        Criar primeira proposição
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          rowsPerPageOptions={[20]}
          component="div"
          count={totalCount}
          rowsPerPage={20}
          page={pageNumber - 1}
          onPageChange={handleChangePage}
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
        />
      </MainCard>

      <ProposicaoModal
        open={modalOpen}
        onClose={handleCloseModal}
        proposicaoId={selectedId}
        onSave={handleRefresh}
      />

      <ConfirmationModal
        open={confirmModalOpen}
        title="Excluir Proposição"
        message={`Tem certeza que deseja excluir a proposição "${deletingItem?.title}"?`}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={handleDelete}
      />
    </>
  );
}
