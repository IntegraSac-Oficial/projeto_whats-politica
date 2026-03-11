import { useState, useEffect, useReducer, useCallback, useMemo } from 'react';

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
import Skeleton from '@mui/material/Skeleton';
import LinearProgress from '@mui/material/LinearProgress';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import { useTheme, alpha } from '@mui/material/styles';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import useAuth from 'hooks/useAuth';
import api from 'services/api';
import { gridSpacing } from 'store/constant';

// assets
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import InputLabel from '@mui/material/InputLabel';
import FormControl from '@mui/material/FormControl';
import {
  IconBuildingSkyscraper, IconSearch, IconPlus, IconEdit, IconTrash,
  IconUsers, IconCreditCard, IconCalendarEvent, IconClock,
  IconCheck, IconX, IconEye, IconEyeOff, IconRefresh,
  IconDatabase, IconAlertTriangle,
  IconCloudUpload, IconCash, IconRepeat, IconBell
} from '@tabler/icons-react';
import { syncCompanyAsaas, notifyCompanyExpiring, notifyAllExpiring } from 'services/asaasApi';
import ChargeDialog from './ChargeDialog';
import SubscriptionDialog from './SubscriptionDialog';

// ==============================|| REDUCER ||============================== //

const reducer = (state, action) => {
  switch (action.type) {
    case 'LOAD':
      return [...state, ...action.payload.filter(c => !state.find(s => s.id === c.id))];
    case 'UPDATE': {
      const idx = state.findIndex(s => s.id === action.payload.id);
      if (idx !== -1) { state[idx] = action.payload; return [...state]; }
      return [action.payload, ...state];
    }
    case 'DELETE':
      return state.filter(s => s.id !== action.payload);
    case 'RESET':
      return [];
    default:
      return state;
  }
};

// ==============================|| STAT CARD ||============================== //

function StatCard({ icon: Icon, label, value, color }) {
  const theme = useTheme();
  const c = theme.palette[color]?.main || theme.palette.primary.main;
  return (
    <Box sx={{
      p: 2.5, borderRadius: 3,
      bgcolor: alpha(c, 0.06),
      border: '1px solid', borderColor: alpha(c, 0.12),
      position: 'relative', overflow: 'hidden'
    }}>
      <Box sx={{
        position: 'absolute', top: -15, right: -15,
        width: 70, height: 70, borderRadius: '50%', bgcolor: alpha(c, 0.06)
      }} />
      <Stack direction="row" alignItems="center" spacing={1.5}>
        <Avatar sx={{ width: 44, height: 44, bgcolor: alpha(c, 0.12), color: c }}>
          <Icon size={22} stroke={1.5} />
        </Avatar>
        <Box>
          <Typography sx={{ fontSize: '1.5rem', fontWeight: 700, lineHeight: 1.2 }}>{value}</Typography>
          <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary', fontWeight: 500 }}>{label}</Typography>
        </Box>
      </Stack>
    </Box>
  );
}

// ==============================|| DISK USAGE BAR ||============================== //

function DiskUsageBar({ usage }) {
  const theme = useTheme();
  if (!usage) return <Skeleton variant="text" width={120} />;
  if (usage.formattedDiskUsage === 'Erro') return <Typography color="error" sx={{ fontSize: '0.72rem' }}>Erro</Typography>;

  const quota = usage.diskQuota || 0;
  const used = usage.diskUsage || 0;
  const pct = quota > 0 ? Math.round((used / quota) * 100) : 0;
  const barColor = pct > 85 ? theme.palette.error.main : pct > 65 ? theme.palette.warning.main : theme.palette.success.main;

  return (
    <Stack spacing={0.25} sx={{ minWidth: 140 }}>
      <Typography sx={{ fontSize: '0.68rem', color: 'text.secondary' }}>
        {usage.formattedDiskUsage} / {quota > 0 ? usage.formattedDiskQuota : 'Ilimitado'}
      </Typography>
      <Box sx={{ position: 'relative', height: 8, borderRadius: 4, bgcolor: alpha(theme.palette.grey[500], 0.15) }}>
        <Box sx={{
          position: 'absolute', top: 0, left: 0, height: '100%',
          width: `${Math.min(pct, 100)}%`, borderRadius: 4, bgcolor: barColor,
          transition: 'width 0.5s ease'
        }} />
      </Box>
      <Typography sx={{ fontSize: '0.62rem', color: 'text.disabled', textAlign: 'right' }}>{pct}%</Typography>
    </Stack>
  );
}

// ==============================|| COMPANY MODAL ||============================== //

function CompanyModal({ open, onClose, companyId, onSaved }) {
  const [form, setForm] = useState({ name: '', email: '', passwordDefault: '', status: true, phone: '', planId: '', dueDate: '', recurrence: '', document: '' });
  const [showPwd, setShowPwd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [plans, setPlans] = useState([]);

  useEffect(() => {
    api.get('/plans/list').then(({ data }) => setPlans(data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!open) return;
    if (companyId) {
      setLoadingData(true);
      api.get(`/companies/listPlan/${companyId}`)
        .then(({ data }) => setForm({
          name: data.name || '',
          email: data.email || '',
          passwordDefault: '',
          status: data.status ?? true,
          phone: data.phone || '',
          planId: data.planId || data.plan?.id || '',
          dueDate: data.dueDate ? data.dueDate.substring(0, 10) : '',
          recurrence: data.recurrence || '',
          document: data.document || ''
        }))
        .catch(() => {})
        .finally(() => setLoadingData(false));
    } else {
      setForm({ name: '', email: '', passwordDefault: '', status: true, phone: '', planId: '', dueDate: '', recurrence: '', document: '' });
    }
  }, [open, companyId]);

  const handleSave = async () => {
    if (!form.name.trim() || !form.email.trim()) return;
    setSaving(true);
    try {
      const payload = { ...form };
      if (payload.dueDate === '') payload.dueDate = null;
      if (companyId) {
        await api.put(`/companies/${companyId}`, payload);
      } else {
        await api.post('/companies', { ...payload, password: payload.passwordDefault });
      }
      onSaved?.();
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth scroll="paper">
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" alignItems="center" spacing={1}>
          <IconBuildingSkyscraper size={20} stroke={1.5} />
          <Typography variant="h4">{companyId ? 'Editar Empresa' : 'Nova Empresa'}</Typography>
        </Stack>
      </DialogTitle>
      <DialogContent dividers>
        {loadingData ? (
          <Stack spacing={2} sx={{ py: 2 }}>
            {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} variant="rounded" height={40} />)}
          </Stack>
        ) : (
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField label="Nome" size="small" fullWidth required value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} />
            <TextField label="E-mail" size="small" fullWidth required type="email" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} />
            <TextField label="Telefone" size="small" fullWidth value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} />
            <TextField label="CNPJ/CPF" size="small" fullWidth value={form.document} onChange={e => setForm(p => ({ ...p, document: e.target.value }))} />
            <TextField
              label="Senha Padrão" size="small" fullWidth
              type={showPwd ? 'text' : 'password'}
              value={form.passwordDefault}
              onChange={e => setForm(p => ({ ...p, passwordDefault: e.target.value }))}
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton size="small" onClick={() => setShowPwd(!showPwd)}>
                        {showPwd ? <IconEyeOff size={18} stroke={1.5} /> : <IconEye size={18} stroke={1.5} />}
                      </IconButton>
                    </InputAdornment>
                  )
                }
              }}
            />
            <FormControl size="small" fullWidth>
              <InputLabel>Plano</InputLabel>
              <Select label="Plano" value={form.planId} onChange={e => setForm(p => ({ ...p, planId: e.target.value }))}>
                {plans.map(plan => (
                  <MenuItem key={plan.id} value={plan.id}>{plan.name}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              label="Data de Vencimento" size="small" fullWidth type="date"
              value={form.dueDate}
              onChange={e => setForm(p => ({ ...p, dueDate: e.target.value }))}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <FormControl size="small" fullWidth>
              <InputLabel>Recorrência</InputLabel>
              <Select label="Recorrência" value={form.recurrence} onChange={e => setForm(p => ({ ...p, recurrence: e.target.value }))}>
                <MenuItem value="MENSAL">Mensal</MenuItem>
                <MenuItem value="BIMESTRAL">Bimestral</MenuItem>
                <MenuItem value="TRIMESTRAL">Trimestral</MenuItem>
                <MenuItem value="SEMESTRAL">Semestral</MenuItem>
                <MenuItem value="ANUAL">Anual</MenuItem>
              </Select>
            </FormControl>
            <FormControlLabel
              control={<Switch checked={form.status} onChange={e => setForm(p => ({ ...p, status: e.target.checked }))} color="primary" />}
              label="Ativo"
            />
          </Stack>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={onClose} variant="outlined" color="secondary" sx={{ borderRadius: 2 }}>Cancelar</Button>
        <Button onClick={handleSave} variant="contained" disabled={saving || !form.name.trim() || !form.email.trim()} sx={{ borderRadius: 2, position: 'relative' }}>
          {companyId ? 'Salvar' : 'Criar'}
          {saving && <CircularProgress size={20} sx={{ position: 'absolute' }} />}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

// ==============================|| CONFIRM DIALOG ||============================== //

function ConfirmDialog({ open, title, message, onClose, onConfirm }) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="xs" fullWidth>
      <DialogTitle>
        <Stack direction="row" alignItems="center" spacing={1}>
          <IconAlertTriangle size={20} stroke={1.5} color="#f44336" />
          <Typography variant="h4">{title}</Typography>
        </Stack>
      </DialogTitle>
      <DialogContent><Typography>{message}</Typography></DialogContent>
      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={onClose} variant="outlined" sx={{ borderRadius: 2 }}>Cancelar</Button>
        <Button onClick={onConfirm} variant="contained" color="error" sx={{ borderRadius: 2 }}>Excluir</Button>
      </DialogActions>
    </Dialog>
  );
}

// ==============================|| COMPANIES PAGE ||============================== //

export default function CompaniesPage() {
  const theme = useTheme();
  const { user } = useAuth();

  const [companies, dispatch] = useReducer(reducer, []);
  const [loading, setLoading] = useState(false);
  const [searchParam, setSearchParam] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [diskUsage, setDiskUsage] = useState({});
  const [orderBy, setOrderBy] = useState('id');
  const [order, setOrder] = useState('asc');

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deletingCompany, setDeletingCompany] = useState(null);

  // Asaas dialog states
  const [chargeDialogOpen, setChargeDialogOpen] = useState(false);
  const [subscriptionDialogOpen, setSubscriptionDialogOpen] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState(null);
  const [syncingId, setSyncingId] = useState(null);
  const [notifyingId, setNotifyingId] = useState(null);
  const [notifyingAll, setNotifyingAll] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // Fetch companies
  const fetchCompanies = useCallback(async (page = 1, search = searchParam) => {
    setLoading(true);
    try {
      const { data } = await api.get('/companies/', { params: { searchParam: search, pageNumber: page } });
      if (page === 1) dispatch({ type: 'RESET' });
      dispatch({ type: 'LOAD', payload: data.companies || [] });
      setHasMore(data.hasMore || false);

      // Fetch disk usage in background
      (data.companies || []).forEach(c => {
        api.get(`/companies/${c.id}/disk-usage`)
          .then(({ data: d }) => setDiskUsage(prev => ({ ...prev, [c.id]: d })))
          .catch(() => setDiskUsage(prev => ({ ...prev, [c.id]: { formattedDiskUsage: 'Erro' } })));
      });
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [searchParam]);

  useEffect(() => {
    dispatch({ type: 'RESET' });
    setPageNumber(1);
    const timer = setTimeout(() => fetchCompanies(1, searchParam), 400);
    return () => clearTimeout(timer);
  }, [searchParam]);

  const handleLoadMore = () => {
    const next = pageNumber + 1;
    setPageNumber(next);
    fetchCompanies(next);
  };

  const handleRefresh = () => {
    dispatch({ type: 'RESET' });
    setDiskUsage({});
    setPageNumber(1);
    fetchCompanies(1, searchParam);
  };

  const handleSort = (col) => {
    const isAsc = orderBy === col && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(col);
  };

  const handleDelete = async () => {
    if (!deletingCompany) return;
    try {
      await api.delete(`/companies/${deletingCompany.id}`);
      dispatch({ type: 'DELETE', payload: deletingCompany.id });
    } catch (err) {
      console.error(err);
    }
    setDeletingCompany(null);
    setConfirmOpen(false);
  };

  const handleEdit = (id) => { setSelectedId(id); setModalOpen(true); };
  const handleNew = () => { setSelectedId(null); setModalOpen(true); };

  const handleSyncAsaas = async (company) => {
    setSyncingId(company.id);
    try {
      const updated = await syncCompanyAsaas(company.id);
      dispatch({ type: 'UPDATE', payload: { ...company, asaasCustomerId: updated.asaasCustomerId } });
      setSnackbar({ open: true, message: `Empresa "${company.name}" sincronizada com o Asaas!`, severity: 'success' });
    } catch (err) {
      const msg = err?.response?.data?.error || err?.response?.data?.message || 'Erro ao sincronizar com o Asaas.';
      setSnackbar({ open: true, message: msg, severity: 'error' });
    } finally {
      setSyncingId(null);
    }
  };

  const handleNotifyOne = async (company) => {
    setNotifyingId(company.id);
    try {
      const result = await notifyCompanyExpiring(company.id);
      setSnackbar({ open: true, message: result.message, severity: 'success' });
    } catch (err) {
      const msg = err?.response?.data?.error || 'Erro ao enviar notificação.';
      setSnackbar({ open: true, message: msg, severity: 'error' });
    } finally {
      setNotifyingId(null);
    }
  };

  const handleNotifyAll = async () => {
    setNotifyingAll(true);
    try {
      const result = await notifyAllExpiring();
      setSnackbar({ open: true, message: result.message, severity: 'success' });
    } catch (err) {
      const msg = err?.response?.data?.error || 'Erro ao enviar notificações.';
      setSnackbar({ open: true, message: msg, severity: 'error' });
    } finally {
      setNotifyingAll(false);
    }
  };

  // Sort
  const sorted = useMemo(() => {
    if (!companies.length) return [];
    return [...companies].sort((a, b) => {
      let aVal, bVal;
      if (orderBy === 'planName') { aVal = a.plan?.name || ''; bVal = b.plan?.name || ''; }
      else if (orderBy === 'planValue') { aVal = a.plan?.amount || 0; bVal = b.plan?.amount || 0; }
      else { aVal = a[orderBy] ?? ''; bVal = b[orderBy] ?? ''; }
      if (typeof aVal === 'string') { aVal = aVal.toLowerCase(); bVal = (bVal + '').toLowerCase(); }
      if (aVal < bVal) return order === 'asc' ? -1 : 1;
      if (aVal > bVal) return order === 'asc' ? 1 : -1;
      return 0;
    });
  }, [companies, orderBy, order]);

  // Stats
  const stats = useMemo(() => {
    const active = companies.filter(c => c.status).length;
    const expired = companies.filter(c => {
      if (!c.dueDate) return false;
      return new Date(c.dueDate) < new Date();
    }).length;
    const totalPlans = [...new Set(companies.filter(c => c.plan?.name).map(c => c.plan.name))].length;
    return { total: companies.length, active, expired, totalPlans };
  }, [companies]);

  // Row style based on due date
  const getRowStyle = (company) => {
    if (!company.dueDate) return {};
    const now = new Date();
    const due = new Date(company.dueDate);
    const diff = Math.ceil((due - now) / (1000 * 60 * 60 * 24));
    if (diff <= 0) return { bgcolor: alpha(theme.palette.error.main, 0.06) };
    if (diff <= 5) return { bgcolor: alpha(theme.palette.warning.main, 0.06) };
    return {};
  };

  const formatDate = (d) => {
    if (!d) return '—';
    try { return new Date(d).toLocaleDateString('pt-BR'); } catch { return d; }
  };

  const formatDateTime = (d) => {
    if (!d) return '—';
    try { return new Date(d).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch { return d; }
  };

  const columns = [
    { id: 'id', label: 'ID', width: 60, align: 'center' },
    { id: 'status', label: 'Status', width: 80, align: 'center' },
    { id: 'name', label: 'Nome', width: 160 },
    { id: 'email', label: 'E-mail', width: 180 },
    { id: 'planName', label: 'Plano', width: 110 },
    { id: 'planValue', label: 'Valor', width: 90, align: 'right' },
    { id: 'createdAt', label: 'Criação', width: 100, align: 'center' },
    { id: 'dueDate', label: 'Vencimento', width: 110, align: 'center' },
    { id: 'lastLogin', label: 'Último Login', width: 130, align: 'center' },
    { id: 'disk', label: 'Disco', width: 160 },
    { id: 'asaas', label: 'Asaas', width: 120, align: 'center' }
  ];

  return (
    <>
      <CompanyModal open={modalOpen} onClose={() => setModalOpen(false)} companyId={selectedId} onSaved={handleRefresh} />
      <ConfirmDialog
        open={confirmOpen}
        title={`Excluir ${deletingCompany?.name || ''}?`}
        message="Tem certeza que deseja excluir esta empresa? Esta ação não pode ser desfeita."
        onClose={() => { setConfirmOpen(false); setDeletingCompany(null); }}
        onConfirm={handleDelete}
      />
      <ChargeDialog
        open={chargeDialogOpen}
        onClose={() => { setChargeDialogOpen(false); setSelectedCompany(null); }}
        company={selectedCompany}
        onSuccess={(msg) => setSnackbar({ open: true, message: msg, severity: 'success' })}
      />
      <SubscriptionDialog
        open={subscriptionDialogOpen}
        onClose={() => { setSubscriptionDialogOpen(false); setSelectedCompany(null); }}
        company={selectedCompany}
        onSuccess={(msg) => setSnackbar({ open: true, message: msg, severity: 'success' })}
      />
      <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={() => setSnackbar(p => ({ ...p, open: false }))} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
        <Alert onClose={() => setSnackbar(p => ({ ...p, open: false }))} severity={snackbar.severity} variant="filled" sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>

      <MainCard
        title={
          <Stack direction="row" alignItems="center" spacing={1}>
            <IconBuildingSkyscraper size={22} stroke={1.5} />
            <Typography variant="h4">Empresas</Typography>
            <Chip label={companies.length} size="small" color="primary" variant="outlined" sx={{ height: 22, fontSize: '0.72rem', ml: 1 }} />
          </Stack>
        }
        secondary={
          <Stack direction="row" spacing={1}>
            <Tooltip title="Notificar empresas vencendo/vencidas" arrow>
              <Button
                variant="outlined" size="small" color="warning"
                startIcon={notifyingAll ? <CircularProgress size={14} /> : <IconBell size={16} stroke={1.5} />}
                onClick={handleNotifyAll}
                disabled={notifyingAll}
                sx={{ borderRadius: 2 }}
              >
                Notificar Vencendo
              </Button>
            </Tooltip>
            <Tooltip title="Atualizar" arrow>
              <IconButton size="small" onClick={handleRefresh} sx={{ borderRadius: 2 }}>
                <IconRefresh size={18} stroke={1.5} />
              </IconButton>
            </Tooltip>
            <Button
              variant="contained" size="small"
              startIcon={<IconPlus size={16} stroke={1.5} />}
              onClick={handleNew}
              sx={{ borderRadius: 2 }}
            >
              Nova Empresa
            </Button>
          </Stack>
        }
      >
        {/* Search */}
        <Box sx={{ mb: 2.5 }}>
          <TextField
            placeholder="Buscar empresa por nome..." size="small" fullWidth
            value={searchParam} onChange={e => setSearchParam(e.target.value)}
            slotProps={{
              input: {
                startAdornment: <InputAdornment position="start"><IconSearch size={18} stroke={1.5} /></InputAdornment>
              }
            }}
            sx={{ maxWidth: 400 }}
          />
        </Box>

        {/* Loading */}
        {loading && <LinearProgress sx={{ mb: 2, borderRadius: 1 }} />}

        {/* Stats */}
        {companies.length > 0 && (
          <Grid container spacing={gridSpacing} sx={{ mb: 2.5 }}>
            <Grid size={{ xs: 6, sm: 3 }}>
              <StatCard icon={IconBuildingSkyscraper} label="Total de Empresas" value={stats.total} color="info" />
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <StatCard icon={IconCheck} label="Ativas" value={stats.active} color="success" />
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <StatCard icon={IconCalendarEvent} label="Vencidas" value={stats.expired} color="error" />
            </Grid>
            <Grid size={{ xs: 6, sm: 3 }}>
              <StatCard icon={IconCreditCard} label="Planos Distintos" value={stats.totalPlans} color="warning" />
            </Grid>
          </Grid>
        )}

        {/* Table */}
        <TableContainer sx={{ borderRadius: 2, border: '1px solid', borderColor: 'divider', maxHeight: 'calc(100vh - 340px)', overflow: 'auto' }}>
          <Table size="small" stickyHeader>
            <TableHead>
              <TableRow>
                {columns.map(col => (
                  <TableCell
                    key={col.id} align={col.align || 'left'}
                    sx={{ fontWeight: 600, fontSize: '0.78rem', width: col.width, bgcolor: alpha(theme.palette.primary.main, 0.04) }}
                  >
                    {col.id !== 'disk' ? (
                      <TableSortLabel active={orderBy === col.id} direction={orderBy === col.id ? order : 'asc'} onClick={() => handleSort(col.id)}>
                        {col.label}
                      </TableSortLabel>
                    ) : col.label}
                  </TableCell>
                ))}
                <TableCell align="center" sx={{ fontWeight: 600, fontSize: '0.78rem', width: 180, bgcolor: alpha(theme.palette.primary.main, 0.04) }}>
                  Ações
                </TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading && !companies.length ? (
                Array.from({ length: 6 }).map((_, i) => (
                  <TableRow key={i}>
                    {columns.map(col => <TableCell key={col.id}><Skeleton variant="text" /></TableCell>)}
                    <TableCell><Skeleton variant="text" /></TableCell>
                  </TableRow>
                ))
              ) : sorted.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={columns.length + 1} align="center" sx={{ py: 6 }}>
                    <Stack alignItems="center" spacing={1}>
                      <Avatar sx={{ width: 56, height: 56, bgcolor: alpha(theme.palette.primary.main, 0.08) }}>
                        <IconBuildingSkyscraper size={28} stroke={1} color={theme.palette.primary.main} />
                      </Avatar>
                      <Typography color="textSecondary">Nenhuma empresa encontrada</Typography>
                    </Stack>
                  </TableCell>
                </TableRow>
              ) : (
                sorted.map(company => (
                  <TableRow key={company.id} hover sx={{ ...getRowStyle(company), '&:hover': { bgcolor: alpha(theme.palette.primary.main, 0.02) } }}>
                    <TableCell align="center" sx={{ fontSize: '0.78rem', fontWeight: 600 }}>#{company.id}</TableCell>
                    <TableCell align="center">
                      <Chip
                        size="small"
                        icon={company.status ? <IconCheck size={12} stroke={2} /> : <IconX size={12} stroke={2} />}
                        label={company.status ? 'Ativo' : 'Inativo'}
                        color={company.status ? 'success' : 'default'}
                        variant="outlined"
                        sx={{ height: 22, fontSize: '0.7rem', fontWeight: 500, borderRadius: 1 }}
                      />
                    </TableCell>
                    <TableCell sx={{ fontSize: '0.78rem', fontWeight: 500 }}>{company.name}</TableCell>
                    <TableCell sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                      <Tooltip title={company.email || ''} arrow>
                        <Typography noWrap sx={{ fontSize: '0.75rem', maxWidth: 160 }}>{company.email || '—'}</Typography>
                      </Tooltip>
                    </TableCell>
                    <TableCell sx={{ fontSize: '0.78rem' }}>{company.plan?.name || '—'}</TableCell>
                    <TableCell align="right" sx={{ fontSize: '0.78rem', fontWeight: 500 }}>
                      {company.plan?.amount ? `R$ ${company.plan.amount.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : '—'}
                    </TableCell>
                    <TableCell align="center" sx={{ fontSize: '0.75rem' }}>{formatDate(company.createdAt)}</TableCell>
                    <TableCell align="center" sx={{ fontSize: '0.75rem' }}>
                      <Stack alignItems="center">
                        <span>{formatDate(company.dueDate)}</span>
                        {company.recurrence && (
                          <Typography sx={{ fontSize: '0.62rem', color: 'text.disabled' }}>{company.recurrence}</Typography>
                        )}
                      </Stack>
                    </TableCell>
                    <TableCell align="center" sx={{ fontSize: '0.72rem', color: 'text.secondary' }}>{formatDateTime(company.lastLogin)}</TableCell>
                    <TableCell><DiskUsageBar usage={diskUsage[company.id]} /></TableCell>
                    <TableCell align="center">
                      <Chip
                        size="small"
                        label={company.asaasCustomerId ? 'Sincronizado' : 'Não sincronizado'}
                        color={company.asaasCustomerId ? 'success' : 'default'}
                        variant="outlined"
                        sx={{ height: 22, fontSize: '0.7rem', fontWeight: 500, borderRadius: 1 }}
                      />
                    </TableCell>
                    <TableCell align="center">
                      <Stack direction="row" spacing={0.25} justifyContent="center">
                        {company.asaasCustomerId ? (
                          <Tooltip title="Sincronizado ✓" arrow>
                            <span>
                              <IconButton size="small" disabled sx={{ color: 'success.main' }}>
                                <IconCheck size={16} stroke={1.5} />
                              </IconButton>
                            </span>
                          </Tooltip>
                        ) : (
                          <Tooltip title="Criar no Asaas" arrow>
                            <span>
                              <IconButton size="small" onClick={() => handleSyncAsaas(company)} disabled={syncingId === company.id} sx={{ color: 'info.main' }}>
                                {syncingId === company.id ? <CircularProgress size={14} /> : <IconCloudUpload size={16} stroke={1.5} />}
                              </IconButton>
                            </span>
                          </Tooltip>
                        )}
                        <Tooltip title={company.asaasCustomerId ? 'Gerar Cobrança' : 'Sincronize com o Asaas primeiro'} arrow>
                          <span>
                            <IconButton size="small" disabled={!company.asaasCustomerId} onClick={() => { setSelectedCompany(company); setChargeDialogOpen(true); }} sx={{ color: 'warning.main' }}>
                              <IconCash size={16} stroke={1.5} />
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title={company.asaasCustomerId ? 'Criar Assinatura' : 'Sincronize com o Asaas primeiro'} arrow>
                          <span>
                            <IconButton size="small" disabled={!company.asaasCustomerId} onClick={() => { setSelectedCompany(company); setSubscriptionDialogOpen(true); }} sx={{ color: 'secondary.main' }}>
                              <IconRepeat size={16} stroke={1.5} />
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="Notificar via WhatsApp" arrow>
                          <span>
                            <IconButton size="small" onClick={() => handleNotifyOne(company)} disabled={notifyingId === company.id} sx={{ color: 'warning.main' }}>
                              {notifyingId === company.id ? <CircularProgress size={14} /> : <IconBell size={16} stroke={1.5} />}
                            </IconButton>
                          </span>
                        </Tooltip>
                        <Tooltip title="Editar" arrow>
                          <IconButton size="small" onClick={() => handleEdit(company.id)} sx={{ color: 'primary.main' }}>
                            <IconEdit size={16} stroke={1.5} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Excluir" arrow>
                          <IconButton size="small" onClick={() => { setDeletingCompany(company); setConfirmOpen(true); }} sx={{ color: 'error.main' }}>
                            <IconTrash size={16} stroke={1.5} />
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

        {/* Load more */}
        {hasMore && !loading && (
          <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
            <Button variant="outlined" size="small" onClick={handleLoadMore} sx={{ borderRadius: 2 }}>
              Carregar mais
            </Button>
          </Box>
        )}
      </MainCard>
    </>
  );
}
