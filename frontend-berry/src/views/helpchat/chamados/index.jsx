import { useEffect, useState, useReducer, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

// material-ui
import { useTheme, alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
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
import ChamadoModal from './ChamadoModal';

// assets — only safe @tabler/icons-react icons
import {
  IconPlus,
  IconSearch,
  IconRefresh,
  IconClipboardList,
  IconClock,
  IconAlertTriangle,
  IconCheck,
  IconFilter,
  IconCalendar,
  IconX,
  IconUser
} from '@tabler/icons-react';

// ==============================|| CONSTANTS ||============================== //

const PRIORITY_COLORS = { baixa: '#4caf50', média: '#ff9800', alta: '#f44336', urgente: '#9c27b0' };
const PRIORITY_LABELS = { baixa: 'Baixa', média: 'Média', alta: 'Alta', urgente: 'Urgente' };

const STATUS_COLORS = { aberto: 'info', em_andamento: 'warning', concluído: 'success', cancelado: 'error' };
const STATUS_LABELS = { aberto: 'Aberto', em_andamento: 'Em Andamento', concluído: 'Concluído', cancelado: 'Cancelado' };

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
    case 'LOAD_CHAMADOS': {
      const newItems = [];
      action.payload.forEach((chamado) => {
        const idx = state.findIndex((c) => c.id === chamado.id);
        if (idx !== -1) {
          state[idx] = chamado;
        } else {
          newItems.push(chamado);
        }
      });
      return [...state, ...newItems];
    }
    case 'UPDATE_CHAMADO': {
      const chamado = action.payload;
      const idx = state.findIndex((c) => c.id === chamado.id);
      if (idx !== -1) {
        state[idx] = chamado;
        return [...state];
      }
      return [chamado, ...state];
    }
    case 'DELETE_CHAMADO':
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
    day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
};

const SkeletonRows = ({ columns = 7, rows = 5 }) => (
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

function KPICard({ title, value, subtitle, valueColor, icon: Icon, iconBg }) {
  const theme = useTheme();
  return (
    <Card variant="outlined" sx={{ height: '100%', position: 'relative', overflow: 'visible' }}>
      <CardContent sx={{ p: 2.5, '&:last-child': { pb: 2.5 } }}>
        <Box sx={{ position: 'absolute', top: 12, right: 12, width: 40, height: 40, borderRadius: '10px', bgcolor: iconBg || alpha(theme.palette.primary.main, 0.08), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Icon size={20} stroke={1.5} color={valueColor || theme.palette.primary.main} />
        </Box>
        <Typography variant="caption" color="textSecondary" fontWeight={500} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
          {title}
        </Typography>
        <Typography variant="h2" fontWeight={700} sx={{ mt: 0.5, mb: 0.5, color: valueColor || theme.palette.text.primary }}>
          {value}
        </Typography>
        <Typography variant="caption" color="textSecondary">
          {subtitle}
        </Typography>
      </CardContent>
    </Card>
  );
}

// ==============================|| CHAMADOS PAGE ||============================== //

export default function ChamadosPage() {
  const theme = useTheme();
  const { user, socket } = useAuth();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [pageNumber, setPageNumber] = useState(1);
  const [searchParam, setSearchParam] = useState('');
  const [chamados, dispatch] = useReducer(reducer, []);
  const [totalCount, setTotalCount] = useState(0);

  // Filters
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [userFilter, setUserFilter] = useState('');
  const [users, setUsers] = useState([]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Modal states
  const [chamadoModalOpen, setChamadoModalOpen] = useState(false);
  const [selectedChamadoId, setSelectedChamadoId] = useState(null);
  const [deletingChamado, setDeletingChamado] = useState(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);

  // Fetch users for filter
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

  // Reset on filter change
  useEffect(() => {
    dispatch({ type: 'RESET' });
    setPageNumber(1);
  }, [searchParam, statusFilter, priorityFilter, categoryFilter, userFilter, dateFrom, dateTo]);

  // Fetch chamados with debounce
  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => {
      const fetchChamados = async () => {
        try {
          const { data } = await api.get('/chamados', {
            params: {
              searchParam,
              pageNumber,
              status: statusFilter || undefined,
              priority: priorityFilter || undefined,
              category: categoryFilter || undefined,
              userId: userFilter || undefined,
              dateFrom: dateFrom || undefined,
              dateTo: dateTo || undefined
            }
          });
          dispatch({ type: 'LOAD_CHAMADOS', payload: data.chamados });
          setTotalCount(data.count);
          setLoading(false);
        } catch (err) {
          console.error('Error fetching chamados:', err);
          setLoading(false);
        }
      };
      fetchChamados();
    }, 500);
    return () => clearTimeout(timer);
  }, [searchParam, pageNumber, statusFilter, priorityFilter, categoryFilter, userFilter, dateFrom, dateTo]);

  // Socket.IO real-time updates
  useEffect(() => {
    if (!socket || !user?.companyId) return;
    const handleChamadoEvent = (data) => {
      if (data.action === 'create' || data.action === 'update') {
        dispatch({ type: 'UPDATE_CHAMADO', payload: data.chamado });
      }
      if (data.action === 'delete') {
        dispatch({ type: 'DELETE_CHAMADO', payload: data.chamado?.id || data.chamadoId });
      }
    };
    socket.on(`company-${user.companyId}-chamado`, handleChamadoEvent);
    return () => { socket.off(`company-${user.companyId}-chamado`, handleChamadoEvent); };
  }, [socket, user?.companyId]);

  // KPI calculations
  const kpis = useMemo(() => {
    const total = totalCount;
    const pendentes = chamados.filter((c) => c.status === 'aberto' || c.status === 'em_andamento').length;
    const urgentes = chamados.filter((c) => c.priority === 'urgente').length;
    const concluidos = chamados.filter((c) => c.status === 'concluído').length;
    return { total, pendentes, urgentes, concluidos };
  }, [chamados, totalCount]);

  const handleSearch = (event) => setSearchParam(event.target.value.toLowerCase());
  const handleOpenModal = () => navigate('/helpchat/atendimentos/new');
  const handleEditChamado = (id) => { setSelectedChamadoId(id); setChamadoModalOpen(true); };
  const handleCloseModal = () => { setSelectedChamadoId(null); setChamadoModalOpen(false); };

  const handleDeleteChamado = async () => {
    if (!deletingChamado) return;
    try {
      await api.delete(`/chamados/${deletingChamado.id}`);
    } catch (err) {
      console.error('Error deleting chamado:', err);
    }
    setDeletingChamado(null);
    setConfirmModalOpen(false);
    dispatch({ type: 'RESET' });
    setPageNumber(1);
  };

  const handleChangePage = (_, newPage) => {
    dispatch({ type: 'RESET' });
    setPageNumber(newPage + 1);
  };

  const handleRefresh = () => {
    dispatch({ type: 'RESET' });
    setPageNumber(1);
  };

  if (!user) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>;

  return (
    <>
      <MainCard content={false}>
        {/* ==================== HEADER ==================== */}
        <Box sx={{ px: 3, pt: 3, pb: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 2 }}>
          <Box>
            <Typography variant="h3" fontWeight={700}>Atendimentos</Typography>
            <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
              Gerencie todos os atendimentos e demandas dos contatos
            </Typography>
          </Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <Button variant="outlined" startIcon={<IconRefresh size={18} />} onClick={handleRefresh}>
              Atualizar
            </Button>
            <Button variant="contained" startIcon={<IconPlus size={18} />} onClick={handleOpenModal}>
              Novo Atendimento
            </Button>
          </Box>
        </Box>

        {/* ==================== KPI CARDS ==================== */}
        <Box sx={{ px: 3, pb: 2 }}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <MetricCard title="Total" value={kpis.total} icon={IconClipboardList} gradient="#2196f3" loading={loading} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <MetricCard title="Pendentes" value={kpis.pendentes} icon={IconClock} gradient="#ff9800" loading={loading} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <MetricCard title="Urgentes" value={kpis.urgentes} icon={IconAlertTriangle} gradient="#f44336" loading={loading} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <MetricCard title="Concluídos" value={kpis.concluidos} icon={IconCheck} gradient="#4caf50" loading={loading} />
            </Grid>
          </Grid>
        </Box>

        {/* ==================== FILTERS ROW ==================== */}
        <CardContent sx={{ pt: 0, pb: 1 }}>
          <Grid container spacing={2} sx={{ alignItems: 'center' }}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                onChange={handleSearch}
                placeholder="Buscar por título, contato ou categoria..."
                value={searchParam}
                size="small"
                fullWidth
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start"><IconSearch size={18} stroke={1.5} /></InputAdornment>
                    ),
                    endAdornment: (
                      <InputAdornment position="end">
                        <IconButton size="small" sx={{ mr: -0.5 }}>
                          <IconFilter size={18} stroke={1.5} />
                        </IconButton>
                      </InputAdornment>
                    )
                  }
                }}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 2 }}>
              <TextField
                select
                label="Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                size="small"
                fullWidth
                displayEmpty
              >
                <MenuItem value="">Todos os status</MenuItem>
                <MenuItem value="aberto">Aberto</MenuItem>
                <MenuItem value="em_andamento">Em Andamento</MenuItem>
                <MenuItem value="concluído">Concluído</MenuItem>
                <MenuItem value="cancelado">Cancelado</MenuItem>
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, sm: 2 }}>
              <TextField
                select
                label="Prioridade"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                size="small"
                fullWidth
                displayEmpty
              >
                <MenuItem value="">Toda Prioridade</MenuItem>
                <MenuItem value="baixa">Baixa</MenuItem>
                <MenuItem value="média">Média</MenuItem>
                <MenuItem value="alta">Alta</MenuItem>
                <MenuItem value="urgente">Urgente</MenuItem>
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, sm: 2 }}>
              <TextField
                select
                label="Categoria"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                size="small"
                fullWidth
                displayEmpty
              >
                <MenuItem value="">Todos os Tipos</MenuItem>
                {CATEGORY_OPTIONS.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid size={{ xs: 6, sm: 2 }}>
              <TextField
                select
                label="Responsável"
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
                size="small"
                fullWidth
                displayEmpty
              >
                <MenuItem value="">Todos...</MenuItem>
                {users.map((u) => (
                  <MenuItem key={u.id} value={u.id}>{u.name}</MenuItem>
                ))}
              </TextField>
            </Grid>
          </Grid>
        </CardContent>

        {/* ==================== DATE RANGE ROW ==================== */}
        <CardContent sx={{ pt: 0, pb: 2 }}>
          <Grid container spacing={2} sx={{ alignItems: 'center' }}>
            <Grid size={{ xs: 6, sm: 2 }}>
              <TextField
                label="De"
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                size="small"
                fullWidth
                placeholder="dd/mm/aaaa"
                slotProps={{
                  inputLabel: { shrink: true },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start"><IconCalendar size={16} stroke={1.5} /></InputAdornment>
                    )
                  }
                }}
              />
            </Grid>
            <Grid size={{ xs: 6, sm: 2 }}>
              <TextField
                label="Até"
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                size="small"
                fullWidth
                placeholder="dd/mm/aaaa"
                slotProps={{
                  inputLabel: { shrink: true },
                  input: {
                    startAdornment: (
                      <InputAdornment position="start"><IconCalendar size={16} stroke={1.5} /></InputAdornment>
                    )
                  }
                }}
              />
            </Grid>
            {(dateFrom || dateTo) && (
              <Grid size="auto">
                <Tooltip title="Limpar datas">
                  <IconButton size="small" onClick={() => { setDateFrom(''); setDateTo(''); }}>
                    <IconX size={18} stroke={1.5} />
                  </IconButton>
                </Tooltip>
              </Grid>
            )}
          </Grid>
        </CardContent>

        {/* ==================== TABLE ==================== */}
        <TableContainer>
          <Table sx={{ minWidth: 900 }}>
            <TableHead>
              <TableRow>
                <TableCell align="center">ID</TableCell>
                <TableCell>Título</TableCell>
                <TableCell align="center">Categoria</TableCell>
                <TableCell align="center">Prioridade</TableCell>
                <TableCell align="center">Status</TableCell>
                <TableCell align="center">Contato</TableCell>
                <TableCell align="center">Responsável</TableCell>
                <TableCell align="center">Data</TableCell>
                <TableCell align="center" sx={{ pr: 3 }}>Ações</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {chamados.map((chamado) => (
                <TableRow hover key={chamado.id} sx={{ cursor: 'pointer' }} onClick={() => handleEditChamado(chamado.id)}>
                  <TableCell align="center">
                    <Typography variant="subtitle2" fontWeight={600}>#{chamado.id}</Typography>
                  </TableCell>
                  <TableCell>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      <Box sx={{ width: 36, height: 36, borderRadius: 1, bgcolor: alpha(theme.palette.primary.main, 0.08), display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        <IconClipboardList size={18} stroke={1.5} color={theme.palette.primary.main} />
                      </Box>
                      <Box>
                        <Typography variant="subtitle2" fontWeight={600}>{chamado.title}</Typography>
                        {chamado.description && (
                          <Typography variant="caption" color="textSecondary" sx={{ display: 'block', maxWidth: 280, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {chamado.description}
                          </Typography>
                        )}
                      </Box>
                    </Box>
                  </TableCell>
                  <TableCell align="center">
                    <Chip size="small" label={chamado.category || '-'} variant="outlined" sx={{ textTransform: 'capitalize' }} />
                  </TableCell>
                  <TableCell align="center">
                    {chamado.priority ? (
                      <Chip
                        size="small"
                        label={PRIORITY_LABELS[chamado.priority] || chamado.priority}
                        sx={{ bgcolor: PRIORITY_COLORS[chamado.priority] || 'grey.500', color: '#fff', fontWeight: 600, minWidth: 70 }}
                      />
                    ) : '-'}
                  </TableCell>
                  <TableCell align="center">
                    <Chip
                      size="small"
                      label={STATUS_LABELS[chamado.status] || chamado.status}
                      variant="outlined"
                      color={STATUS_COLORS[chamado.status] || 'default'}
                      sx={{ minWidth: 100 }}
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                      <IconUser size={14} stroke={1.5} />
                      <Typography variant="body2">{chamado.contact?.name || '-'}</Typography>
                    </Box>
                  </TableCell>
                  <TableCell align="center">
                    <Typography variant="body2">{chamado.user?.name || '-'}</Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 0.5 }}>
                      <IconCalendar size={14} stroke={1.5} />
                      <Typography variant="body2">{formatDate(chamado.updatedAt)}</Typography>
                    </Box>
                  </TableCell>
                  <TableCell align="center" sx={{ pr: 3 }}>
                    <Tooltip title="Editar">
                      <IconButton
                        color="primary"
                        size="small"
                        onClick={(e) => { e.stopPropagation(); handleEditChamado(chamado.id); }}
                      >
                        <IconClipboardList size={18} stroke={1.5} />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Excluir">
                      <IconButton
                        color="error"
                        size="small"
                        onClick={(e) => { e.stopPropagation(); setDeletingChamado(chamado); setConfirmModalOpen(true); }}
                      >
                        <IconX size={18} stroke={1.5} />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}

              {loading && <SkeletonRows />}

              {/* Empty state */}
              {!loading && chamados.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 8 }}>
                    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                      <IconClipboardList size={48} stroke={1} color={theme.palette.text.disabled} />
                      <Typography variant="h5" color="textSecondary">
                        Nenhum atendimento encontrado
                      </Typography>
                      <Typography variant="body2" color="textSecondary">
                        Tente ajustar os filtros ou crie um novo atendimento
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

      <ChamadoModal
        open={chamadoModalOpen}
        onClose={handleCloseModal}
        chamadoId={selectedChamadoId}
        onSave={() => { dispatch({ type: 'RESET' }); setPageNumber(1); }}
      />

      <ConfirmationModal
        open={confirmModalOpen}
        title="Excluir Chamado"
        message={`Tem certeza que deseja excluir o chamado "${deletingChamado?.title}"?`}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={handleDeleteChamado}
      />
    </>
  );
}
