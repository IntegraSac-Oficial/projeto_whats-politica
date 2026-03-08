import { useState, useEffect, useContext, useCallback } from 'react';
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
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import { useTheme } from '@mui/material/styles';

// icons
import {
  IconCreditCard,
  IconCalendarEvent,
  IconReceipt,
  IconCash
} from '@tabler/icons-react';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import HelpChatAuthContext from 'contexts/HelpChatAuthContext';
import { getInvoices } from 'services/asaasApi';
import { getSubscriptionState } from 'utils/subscriptionUtils';
import PaymentModal from './PaymentModal';
import PreExpirationBanner from 'ui-component/PreExpirationBanner';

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

const getSubscriptionStatus = (dueDate) => {
  if (!dueDate) return { label: 'Sem data', color: 'default' };
  const isValid = moment().isBefore(moment(dueDate));
  return isValid
    ? { label: 'Ativa', color: 'success' }
    : { label: 'Vencida', color: 'error' };
};

// ==============================|| HELPCHAT SUBSCRIPTION ||============================== //

const HelpChatSubscription = () => {
  const theme = useTheme();
  const { user, socket } = useContext(HelpChatAuthContext);

  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  const company = user?.company || {};
  const dueDate = company.dueDate;
  const planName = company.plan?.name || company.planId || '—';
  const subscriptionStatus = getSubscriptionStatus(dueDate);
  const subscriptionState = getSubscriptionState(user);
  const isExpired = subscriptionState.status === 'grace' || subscriptionState.status === 'blocked';

  // Find the most recent pending/overdue invoice for the "Pagar agora" button
  const pendingOrOverdueInvoices = invoices.filter(
    (inv) => inv.status === 'pending' || inv.status === 'overdue'
  );
  const mostRecentPayableInvoice = pendingOrOverdueInvoices.length > 0
    ? pendingOrOverdueInvoices.reduce((latest, inv) =>
        moment(inv.dueDate).isAfter(moment(latest.dueDate)) ? inv : latest
      )
    : null;

  const fetchInvoices = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getInvoices();
      setInvoices(Array.isArray(data) ? data : data?.invoices || []);
    } catch (err) {
      console.error('Erro ao buscar faturas:', err);
      setInvoices([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchInvoices();
  }, [fetchInvoices]);

  // WebSocket: listen for payment events
  useEffect(() => {
    const companyId = user?.companyId;
    if (!socket?.on || !companyId) return;

    const eventName = `company-${companyId}-payment`;

    const handlePaymentEvent = (data) => {
      fetchInvoices();

      switch (data?.action) {
        case 'paid':
          setSnackbar({ open: true, message: 'Pagamento confirmado!', severity: 'success' });
          break;
        case 'overdue':
          setSnackbar({ open: true, message: 'Fatura vencida. Regularize seu pagamento.', severity: 'warning' });
          break;
        case 'created':
          setSnackbar({ open: true, message: 'Nova fatura criada', severity: 'info' });
          break;
        default:
          break;
      }
    };

    socket.on(eventName, handlePaymentEvent);

    return () => {
      socket.off(eventName, handlePaymentEvent);
    };
  }, [socket, user?.companyId, fetchInvoices]);

  const handleCloseSnackbar = (_, reason) => {
    if (reason === 'clickaway') return;
    setSnackbar((prev) => ({ ...prev, open: false }));
  };

  const handlePayClick = (invoice) => {
    setSelectedInvoice(invoice);
    setPaymentModalOpen(true);
  };

  const handleClosePaymentModal = () => {
    setPaymentModalOpen(false);
    setSelectedInvoice(null);
  };

  return (
    <MainCard title="Assinatura">
      <PreExpirationBanner />
      {subscriptionState.status !== 'active' && subscriptionState.status !== 'pre_expiration' && (
        <Alert
          severity="error"
          sx={{ mb: 3 }}
          action={
            isExpired && !loading && mostRecentPayableInvoice ? (
              <Button
                color="inherit"
                size="small"
                variant="outlined"
                onClick={() => handlePayClick(mostRecentPayableInvoice)}
              >
                Pagar agora
              </Button>
            ) : undefined
          }
        >
          {`Sua empresa está com a assinatura vencida desde ${subscriptionState.dueDate}. Regularize para continuar usando o sistema.`}
          {subscriptionState.status === 'grace' && (
            <Box component="span" sx={{ display: 'block', mt: 0.5 }}>
              {`Você ainda tem ${subscriptionState.daysRemaining} dia(s) antes do bloqueio total do sistema.`}
            </Box>
          )}
          {subscriptionState.status === 'blocked' && (
            <Box component="span" sx={{ display: 'block', mt: 0.5 }}>
              O acesso ao sistema está bloqueado até a regularização da assinatura.
            </Box>
          )}
          {isExpired && !loading && !mostRecentPayableInvoice && (
            <Typography variant="body2" sx={{ mt: 1 }}>
              Não há faturas pendentes disponíveis. Entre em contato com o suporte para gerar uma nova fatura.
            </Typography>
          )}
        </Alert>
      )}
      <Grid container spacing={3}>
        {/* Plan Info Card */}
        <Grid item xs={12}>
          <SubCard title="Plano Atual">
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <IconCreditCard size={20} color={theme.palette.primary.main} />
                  <Box>
                    <Typography variant="caption" color="textSecondary">
                      Plano
                    </Typography>
                    <Typography variant="h6">{planName}</Typography>
                  </Box>
                </Stack>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <IconReceipt size={20} color={theme.palette.primary.main} />
                  <Box>
                    <Typography variant="caption" color="textSecondary">
                      Status
                    </Typography>
                    <Box mt={0.5}>
                      <Chip
                        label={subscriptionStatus.label}
                        color={subscriptionStatus.color}
                        size="small"
                      />
                    </Box>
                  </Box>
                </Stack>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <IconCalendarEvent size={20} color={theme.palette.primary.main} />
                  <Box>
                    <Typography variant="caption" color="textSecondary">
                      Próximo Vencimento
                    </Typography>
                    <Typography variant="h6">
                      {dueDate ? moment(dueDate).format('DD/MM/YYYY') : '—'}
                    </Typography>
                  </Box>
                </Stack>
              </Grid>
            </Grid>
          </SubCard>
        </Grid>

        {/* Invoices Table */}
        <Grid item xs={12}>
          <SubCard title="Histórico de Faturas">
            {loading ? (
              <Stack spacing={1}>
                {[...Array(3)].map((_, i) => (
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
                      <TableCell>Data</TableCell>
                      <TableCell>Valor</TableCell>
                      <TableCell>Status</TableCell>
                      <TableCell align="right">Ação</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {invoices.map((invoice) => (
                      <TableRow key={invoice.id} hover>
                        <TableCell>
                          {invoice.dueDate
                            ? moment(invoice.dueDate).format('DD/MM/YYYY')
                            : '—'}
                        </TableCell>
                        <TableCell>{formatCurrency(invoice.value)}</TableCell>
                        <TableCell>{getStatusChip(invoice.status)}</TableCell>
                        <TableCell align="right">
                          {invoice.status === 'pending' && (
                            <Button
                              variant="contained"
                              size="small"
                              startIcon={<IconCash size={16} />}
                              onClick={() => handlePayClick(invoice)}
                            >
                              Pagar
                            </Button>
                          )}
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

      {/* Payment Modal */}
      <PaymentModal
        open={paymentModalOpen}
        onClose={handleClosePaymentModal}
        invoice={selectedInvoice}
        onPaymentSuccess={fetchInvoices}
      />

      {/* Toast Notification */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={handleCloseSnackbar}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Alert onClose={handleCloseSnackbar} severity={snackbar.severity} variant="filled" sx={{ width: '100%' }}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </MainCard>
  );
};

export default HelpChatSubscription;
