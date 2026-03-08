import { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import moment from 'moment';
import 'moment/locale/pt-br';

// material-ui
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Chip from '@mui/material/Chip';
import Button from '@mui/material/Button';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Stack from '@mui/material/Stack';
import Skeleton from '@mui/material/Skeleton';
import TextField from '@mui/material/TextField';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import CircularProgress from '@mui/material/CircularProgress';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogActions from '@mui/material/DialogActions';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';

// icons
import VisibilityIcon from '@mui/icons-material/Visibility';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import SearchIcon from '@mui/icons-material/Search';
import FilterListIcon from '@mui/icons-material/FilterList';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import useAuth from 'hooks/useAuth';
import { getInvoices, markInvoiceAsPaid } from 'services/asaasApi';

// ==============================|| HELPERS ||============================== //

moment.locale('pt-br');

const formatCurrency = (value) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);

const statusMap = {
  paid: { label: 'Paga', color: 'success' },
  pending: { label: 'Pendente', color: 'warning' },
  overdue: { label: 'Vencida', color: 'error' }
};

const getStatusChip = (status) => {
  const info = statusMap[status] || { label: status, color: 'default' };
  return <Chip label={info.label} color={info.color} size="small" />;
};

const billingTypeLabels = {
  PIX: 'PIX',
  BOLETO: 'Boleto',
  CREDIT_CARD: 'Cartão de Crédito'
};

// ==============================|| INVOICES ADMIN PAGE ||============================== //

const HelpChatInvoicesAdmin = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSuper = user?.super === true;

  // Data state
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filter state
  const [statusFilter, setStatusFilter] = useState('');
  const [companyFilter, setCompanyFilter] = useState('');
  const [dateStart, setDateStart] = useState('');
  const [dateEnd, setDateEnd] = useState('');

  // Dialog state
  const [detailsDialog, setDetailsDialog] = useState({ open: false, invoice: null });
  const [confirmDialog, setConfirmDialog] = useState({ open: false, invoice: null });
  const [markingPaid, setMarkingPaid] = useState(false);

  // Snackbar
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // Financial summary
  const financialSummary = useMemo(() => {
    const summary = { paid: { count: 0, total: 0 }, pending: { count: 0, total: 0 }, overdue: { count: 0, total: 0 } };
    invoices.forEach((inv) => {
      const s = summary[inv.status];
      if (s) {
        s.count += 1;
        s.total += Number(inv.value) || 0;
      }
    });
    return summary;
  }, [invoices]);

  // Redirect non-superadmins
  useEffect(() => {
    if (user && !isSuper) {
      navigate('/helpchat/tickets');
    }
  }, [user, isSuper, navigate]);

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const filters = {};
      if (statusFilter) filters.status = statusFilter;
      if (companyFilter) filters.companyId = companyFilter;
      if (dateStart) filters.dateStart = dateStart;
      if (dateEnd) filters.dateEnd = dateEnd;

      const data = await getInvoices(filters);
      setInvoices(Array.isArray(data) ? data : data?.invoices || []);
    } catch (err) {
      console.error('Erro ao buscar faturas:', err);
      setSnackbar({ open: true, message: 'Erro ao carregar faturas.', severity: 'error' });
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, companyFilter, dateStart, dateEnd]);

  useEffect(() => {
    if (isSuper) fetchInvoices();
  }, [isSuper, fetchInvoices]);

  // Mark invoice as paid
  const handleMarkAsPaid = async () => {
    if (!confirmDialog.invoice) return;
    setMarkingPaid(true);
    try {
      await markInvoiceAsPaid(confirmDialog.invoice.id);
      setSnackbar({ open: true, message: 'Fatura marcada como paga com sucesso!', severity: 'success' });
      setConfirmDialog({ open: false, invoice: null });
      fetchInvoices();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Erro ao marcar fatura como paga.';
      setSnackbar({ open: true, message: msg, severity: 'error' });
    } finally {
      setMarkingPaid(false);
    }
  };

  const handleClearFilters = () => {
    setStatusFilter('');
    setCompanyFilter('');
    setDateStart('');
    setDateEnd('');
  };

  if (!isSuper) return null;

  return (
    <MainCard title="Gestão de Faturas">
      <Grid container spacing={3}>
        {/* Financial Summary */}
        <Grid item xs={12}>
          <Grid container spacing={2}>
            {[
              { key: 'paid', label: 'Total Pagas', color: '#4caf50', bg: '#e8f5e9' },
              { key: 'pending', label: 'Total Pendentes', color: '#ff9800', bg: '#fff3e0' },
              { key: 'overdue', label: 'Total Vencidas', color: '#f44336', bg: '#ffebee' }
            ].map(({ key, label, color, bg }) => (
              <Grid item xs={12} sm={4} key={key}>
                <Box sx={{ p: 2, borderRadius: 2, border: `1px solid ${color}`, backgroundColor: bg }}>
                  <Typography variant="subtitle2" sx={{ color, fontWeight: 600 }}>
                    {label}
                  </Typography>
                  <Typography variant="h4" sx={{ mt: 0.5 }}>
                    {formatCurrency(financialSummary[key].total)}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {financialSummary[key].count} {financialSummary[key].count === 1 ? 'fatura' : 'faturas'}
                  </Typography>
                </Box>
              </Grid>
            ))}
          </Grid>
        </Grid>

        {/* Filters */}
        <Grid item xs={12}>
          <SubCard title="Filtros">
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={6} md={3}>
                <FormControl fullWidth size="small">
                  <InputLabel>Status</InputLabel>
                  <Select
                    value={statusFilter}
                    label="Status"
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <MenuItem value="">Todos</MenuItem>
                    <MenuItem value="paid">Paga</MenuItem>
                    <MenuItem value="pending">Pendente</MenuItem>
                    <MenuItem value="overdue">Vencida</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <TextField
                  fullWidth
                  size="small"
                  label="Empresa (ID)"
                  value={companyFilter}
                  onChange={(e) => setCompanyFilter(e.target.value)}
                  placeholder="ID da empresa"
                />
              </Grid>
              <Grid item xs={12} sm={6} md={2}>
                <TextField
                  fullWidth
                  size="small"
                  label="Data Início"
                  type="date"
                  value={dateStart}
                  onChange={(e) => setDateStart(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={2}>
                <TextField
                  fullWidth
                  size="small"
                  label="Data Fim"
                  type="date"
                  value={dateEnd}
                  onChange={(e) => setDateEnd(e.target.value)}
                  slotProps={{ inputLabel: { shrink: true } }}
                />
              </Grid>
              <Grid item xs={12} sm={12} md={2}>
                <Stack direction="row" spacing={1}>
                  <Button
                    variant="contained"
                    size="small"
                    startIcon={<SearchIcon />}
                    onClick={fetchInvoices}
                  >
                    Buscar
                  </Button>
                  <Button
                    variant="outlined"
                    size="small"
                    startIcon={<FilterListIcon />}
                    onClick={handleClearFilters}
                  >
                    Limpar
                  </Button>
                </Stack>
              </Grid>
            </Grid>
          </SubCard>
        </Grid>

        {/* Invoices Table */}
        <Grid item xs={12}>
          <SubCard title="Faturas">
            {loading ? (
              <Stack spacing={1}>
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} variant="rectangular" height={40} />
                ))}
              </Stack>
            ) : invoices.length === 0 ? (
              <Typography variant="body2" color="textSecondary" align="center" sx={{ py: 3 }}>
                Nenhuma fatura encontrada.
              </Typography>
            ) : (
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Empresa</TableCell>
                      <TableCell>Valor</TableCell>
                      <TableCell>Data Vencimento</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell>Método</TableCell>
                      <TableCell>ID Asaas</TableCell>
                      <TableCell align="right">Ações</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {invoices.map((invoice) => (
                      <TableRow key={invoice.id} hover>
                        <TableCell>
                          {invoice.company?.name || invoice.companyId || '—'}
                        </TableCell>
                        <TableCell>{formatCurrency(invoice.value)}</TableCell>
                        <TableCell>
                          {invoice.dueDate ? moment(invoice.dueDate).format('DD/MM/YYYY') : '—'}
                        </TableCell>
                        <TableCell>{getStatusChip(invoice.status)}</TableCell>
                        <TableCell>
                          {billingTypeLabels[invoice.billingType] || invoice.billingType || '—'}
                        </TableCell>
                        <TableCell>
                          <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                            {invoice.asaasPaymentId || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          <Stack direction="row" spacing={0.5} justifyContent="flex-end">
                            <Tooltip title="Ver detalhes">
                              <IconButton
                                size="small"
                                color="primary"
                                onClick={() => setDetailsDialog({ open: true, invoice })}
                              >
                                <VisibilityIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                            {invoice.status !== 'paid' && (
                              <Tooltip title="Marcar como paga">
                                <IconButton
                                  size="small"
                                  color="success"
                                  onClick={() => setConfirmDialog({ open: true, invoice })}
                                >
                                  <CheckCircleIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            )}
                          </Stack>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            )}
          </SubCard>
        </Grid>
      </Grid>

      {/* Invoice Details Dialog */}
      <Dialog
        open={detailsDialog.open}
        onClose={() => setDetailsDialog({ open: false, invoice: null })}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle>Detalhes da Fatura</DialogTitle>
        <DialogContent>
          {detailsDialog.invoice && (
            <Stack spacing={2} sx={{ mt: 1 }}>
              <Box>
                <Typography variant="caption" color="textSecondary">Empresa</Typography>
                <Typography variant="body1">
                  {detailsDialog.invoice.company?.name || detailsDialog.invoice.companyId || '—'}
                </Typography>
              </Box>
              <Divider />
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="textSecondary">Valor</Typography>
                  <Typography variant="body1">{formatCurrency(detailsDialog.invoice.value)}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="textSecondary">Status</Typography>
                  <Box mt={0.5}>{getStatusChip(detailsDialog.invoice.status)}</Box>
                </Grid>
              </Grid>
              <Divider />
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="textSecondary">Data de Vencimento</Typography>
                  <Typography variant="body1">
                    {detailsDialog.invoice.dueDate
                      ? moment(detailsDialog.invoice.dueDate).format('DD/MM/YYYY')
                      : '—'}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="textSecondary">Método de Pagamento</Typography>
                  <Typography variant="body1">
                    {billingTypeLabels[detailsDialog.invoice.billingType] || detailsDialog.invoice.billingType || '—'}
                  </Typography>
                </Grid>
              </Grid>
              <Divider />
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="textSecondary">ID Asaas</Typography>
                  <Typography variant="body1" sx={{ fontFamily: 'monospace' }}>
                    {detailsDialog.invoice.asaasPaymentId || '—'}
                  </Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="textSecondary">Gateway</Typography>
                  <Typography variant="body1">
                    {detailsDialog.invoice.paymentGateway || '—'}
                  </Typography>
                </Grid>
              </Grid>
              <Divider />
              <Grid container spacing={2}>
                <Grid item xs={6}>
                  <Typography variant="caption" color="textSecondary">ID da Fatura</Typography>
                  <Typography variant="body1">{detailsDialog.invoice.id}</Typography>
                </Grid>
                <Grid item xs={6}>
                  <Typography variant="caption" color="textSecondary">Criada em</Typography>
                  <Typography variant="body1">
                    {detailsDialog.invoice.createdAt
                      ? moment(detailsDialog.invoice.createdAt).format('DD/MM/YYYY HH:mm')
                      : '—'}
                  </Typography>
                </Grid>
              </Grid>
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDetailsDialog({ open: false, invoice: null })}>Fechar</Button>
        </DialogActions>
      </Dialog>

      {/* Confirm Mark as Paid Dialog */}
      <Dialog
        open={confirmDialog.open}
        onClose={() => !markingPaid && setConfirmDialog({ open: false, invoice: null })}
      >
        <DialogTitle>Confirmar Pagamento Manual</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Tem certeza que deseja marcar esta fatura como paga?
            {confirmDialog.invoice && (
              <>
                <br /><br />
                <strong>Empresa:</strong> {confirmDialog.invoice.company?.name || confirmDialog.invoice.companyId}
                <br />
                <strong>Valor:</strong> {formatCurrency(confirmDialog.invoice.value)}
                <br />
                <strong>Vencimento:</strong>{' '}
                {confirmDialog.invoice.dueDate
                  ? moment(confirmDialog.invoice.dueDate).format('DD/MM/YYYY')
                  : '—'}
              </>
            )}
            <br /><br />
            Esta ação irá atualizar o status da fatura e estender a data de vencimento da empresa.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button
            onClick={() => setConfirmDialog({ open: false, invoice: null })}
            disabled={markingPaid}
          >
            Cancelar
          </Button>
          <Button
            variant="contained"
            color="success"
            onClick={handleMarkAsPaid}
            disabled={markingPaid}
            startIcon={markingPaid ? <CircularProgress size={16} color="inherit" /> : <CheckCircleIcon />}
          >
            {markingPaid ? 'Processando...' : 'Confirmar'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnackbar((prev) => ({ ...prev, open: false }))}
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </MainCard>
  );
};

export default HelpChatInvoicesAdmin;
