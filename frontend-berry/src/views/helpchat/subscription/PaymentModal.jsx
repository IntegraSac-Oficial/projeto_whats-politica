import PropTypes from 'prop-types';
import { useState, useEffect, useCallback } from 'react';

// material-ui
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Grid from '@mui/material/Grid';
import Alert from '@mui/material/Alert';
import Snackbar from '@mui/material/Snackbar';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';
import Divider from '@mui/material/Divider';

// icons
import { IconCopy, IconExternalLink, IconCheck } from '@tabler/icons-react';

// project imports
import { createPayment, getGatewaySettings } from 'services/asaasApi';

// ==============================|| HELPERS ||============================== //

const formatCurrency = (value) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value || 0);

const TAB_MAP = {
  PIX: 0,
  BOLETO: 1,
  CREDIT_CARD: 2
};

const TAB_LABELS = {
  PIX: 'PIX',
  BOLETO: 'Boleto',
  CREDIT_CARD: 'Cartão de Crédito'
};

const INITIAL_CARD_FORM = {
  holderName: '',
  number: '',
  expiryMonth: '',
  expiryYear: '',
  ccv: '',
  holderInfoName: '',
  holderInfoEmail: '',
  holderInfoCpfCnpj: '',
  holderInfoPostalCode: '',
  holderInfoPhone: ''
};

// ==============================|| PIX RESULT ||============================== //

function PixResult({ paymentData }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (paymentData?.pixCopyPaste) {
      navigator.clipboard.writeText(paymentData.pixCopyPaste);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  if (!paymentData) return null;

  return (
    <Stack spacing={2} alignItems="center" sx={{ py: 2 }}>
      <Typography variant="h5">Pagamento PIX gerado</Typography>

      {paymentData.pixQrCodeImage && (
        <Box
          component="img"
          src={`data:image/png;base64,${paymentData.pixQrCodeImage}`}
          alt="QR Code PIX"
          sx={{ width: 220, height: 220, border: '1px solid', borderColor: 'divider', borderRadius: 1, p: 1 }}
        />
      )}

      {paymentData.pixCopyPaste && (
        <Box sx={{ width: '100%' }}>
          <Typography variant="caption" color="textSecondary" sx={{ mb: 0.5, display: 'block' }}>
            Código copia-e-cola
          </Typography>
          <Stack direction="row" spacing={1} alignItems="center">
            <TextField
              fullWidth
              size="small"
              value={paymentData.pixCopyPaste}
              slotProps={{ input: { readOnly: true } }}
              sx={{ '& .MuiInputBase-input': { fontSize: '0.75rem', fontFamily: 'monospace' } }}
            />
            <Tooltip title={copied ? 'Copiado!' : 'Copiar'}>
              <IconButton onClick={handleCopy} color={copied ? 'success' : 'default'} size="small">
                {copied ? <IconCheck size={18} /> : <IconCopy size={18} />}
              </IconButton>
            </Tooltip>
          </Stack>
        </Box>
      )}

      <Alert severity="info" sx={{ width: '100%' }}>
        Escaneie o QR Code ou copie o código acima para realizar o pagamento.
      </Alert>
    </Stack>
  );
}

PixResult.propTypes = { paymentData: PropTypes.object };

// ==============================|| BOLETO RESULT ||============================== //

function BoletoResult({ paymentData }) {
  if (!paymentData) return null;

  return (
    <Stack spacing={2} alignItems="center" sx={{ py: 2 }}>
      <Typography variant="h5">Boleto gerado</Typography>

      {paymentData.invoiceUrl && (
        <Typography variant="body2" color="textSecondary" sx={{ wordBreak: 'break-all', textAlign: 'center' }}>
          {paymentData.invoiceUrl}
        </Typography>
      )}

      {paymentData.bankSlipUrl && (
        <Button
          variant="contained"
          startIcon={<IconExternalLink size={18} />}
          href={paymentData.bankSlipUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Abrir Boleto
        </Button>
      )}

      {!paymentData.bankSlipUrl && paymentData.invoiceUrl && (
        <Button
          variant="contained"
          startIcon={<IconExternalLink size={18} />}
          href={paymentData.invoiceUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Abrir Boleto
        </Button>
      )}

      <Alert severity="info" sx={{ width: '100%' }}>
        Clique no botão acima para visualizar e pagar o boleto.
      </Alert>
    </Stack>
  );
}

BoletoResult.propTypes = { paymentData: PropTypes.object };

// ==============================|| CREDIT CARD FORM ||============================== //

function CreditCardForm({ form, onChange }) {
  const handleChange = (field) => (e) => onChange(field, e.target.value);

  return (
    <Grid container spacing={2} sx={{ pt: 1 }}>
      <Grid item xs={12}>
        <Typography variant="subtitle2" color="textSecondary" gutterBottom>
          Dados do Cartão
        </Typography>
      </Grid>
      <Grid item xs={12}>
        <TextField fullWidth size="small" label="Nome no cartão" value={form.holderName} onChange={handleChange('holderName')} required />
      </Grid>
      <Grid item xs={12}>
        <TextField fullWidth size="small" label="Número do cartão" value={form.number} onChange={handleChange('number')} required inputProps={{ maxLength: 19 }} />
      </Grid>
      <Grid item xs={4}>
        <TextField fullWidth size="small" label="Mês" placeholder="MM" value={form.expiryMonth} onChange={handleChange('expiryMonth')} required inputProps={{ maxLength: 2 }} />
      </Grid>
      <Grid item xs={4}>
        <TextField fullWidth size="small" label="Ano" placeholder="AAAA" value={form.expiryYear} onChange={handleChange('expiryYear')} required inputProps={{ maxLength: 4 }} />
      </Grid>
      <Grid item xs={4}>
        <TextField fullWidth size="small" label="CVV" value={form.ccv} onChange={handleChange('ccv')} required inputProps={{ maxLength: 4 }} />
      </Grid>

      <Grid item xs={12}>
        <Divider sx={{ my: 1 }} />
        <Typography variant="subtitle2" color="textSecondary" gutterBottom>
          Dados do Titular
        </Typography>
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField fullWidth size="small" label="Nome completo" value={form.holderInfoName} onChange={handleChange('holderInfoName')} required />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField fullWidth size="small" label="Email" type="email" value={form.holderInfoEmail} onChange={handleChange('holderInfoEmail')} required />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField fullWidth size="small" label="CPF/CNPJ" value={form.holderInfoCpfCnpj} onChange={handleChange('holderInfoCpfCnpj')} required />
      </Grid>
      <Grid item xs={12} sm={6}>
        <TextField fullWidth size="small" label="CEP" value={form.holderInfoPostalCode} onChange={handleChange('holderInfoPostalCode')} required inputProps={{ maxLength: 9 }} />
      </Grid>
      <Grid item xs={12}>
        <TextField fullWidth size="small" label="Telefone" value={form.holderInfoPhone} onChange={handleChange('holderInfoPhone')} required />
      </Grid>
    </Grid>
  );
}

CreditCardForm.propTypes = { form: PropTypes.object.isRequired, onChange: PropTypes.func.isRequired };


// ==============================|| PAYMENT MODAL ||============================== //

export default function PaymentModal({ open, onClose, invoice, onPaymentSuccess }) {
  const [enabledMethods, setEnabledMethods] = useState([]);
  const [activeTab, setActiveTab] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [paymentResult, setPaymentResult] = useState(null);
  const [cardForm, setCardForm] = useState({ ...INITIAL_CARD_FORM });
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // Fetch enabled payment methods on open
  const fetchSettings = useCallback(async () => {
    setLoadingSettings(true);
    try {
      const settings = await getGatewaySettings();
      const methods = settings?.enabledPaymentMethods || [];
      // enabledPaymentMethods can be an array or CSV string
      const parsed = Array.isArray(methods) ? methods : methods.split(',').map((m) => m.trim()).filter(Boolean);
      setEnabledMethods(parsed);
    } catch {
      setEnabledMethods(['PIX', 'BOLETO', 'CREDIT_CARD']);
    } finally {
      setLoadingSettings(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      fetchSettings();
      setPaymentResult(null);
      setCardForm({ ...INITIAL_CARD_FORM });
      setActiveTab(0);
    }
  }, [open, fetchSettings]);

  const currentBillingType = enabledMethods[activeTab] || 'PIX';

  const handleCardFormChange = (field, value) => {
    setCardForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmitPayment = async () => {
    if (!invoice?.id) return;
    setLoading(true);
    try {
      let creditCardData;
      if (currentBillingType === 'CREDIT_CARD') {
        creditCardData = {
          creditCard: {
            holderName: cardForm.holderName,
            number: cardForm.number,
            expiryMonth: cardForm.expiryMonth,
            expiryYear: cardForm.expiryYear,
            ccv: cardForm.ccv
          },
          creditCardHolderInfo: {
            name: cardForm.holderInfoName,
            email: cardForm.holderInfoEmail,
            cpfCnpj: cardForm.holderInfoCpfCnpj,
            postalCode: cardForm.holderInfoPostalCode,
            phone: cardForm.holderInfoPhone
          }
        };
      }

      const result = await createPayment(invoice.id, currentBillingType, creditCardData);
      setPaymentResult(result);

      if (currentBillingType === 'CREDIT_CARD') {
        setSnackbar({ open: true, message: 'Pagamento com cartão processado com sucesso!', severity: 'success' });
        if (onPaymentSuccess) onPaymentSuccess();
      }
    } catch (err) {
      const msg = err?.response?.data?.message || err?.response?.data?.error || 'Erro ao processar pagamento. Tente novamente.';
      setSnackbar({ open: true, message: msg, severity: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (paymentResult && onPaymentSuccess) onPaymentSuccess();
    onClose();
  };

  const showResult = !!paymentResult;

  return (
    <>
      <Dialog open={open} onClose={handleClose} maxWidth="sm" fullWidth>
        <DialogTitle>
          Pagamento da Fatura
          {invoice && (
            <Typography variant="body2" color="textSecondary">
              Fatura #{invoice.id} — {formatCurrency(invoice.value)}
            </Typography>
          )}
        </DialogTitle>

        <DialogContent dividers>
          {loadingSettings ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : enabledMethods.length === 0 ? (
            <Alert severity="warning">Nenhum método de pagamento habilitado. Contate o administrador.</Alert>
          ) : showResult ? (
            // Show payment result
            <>
              {currentBillingType === 'PIX' && <PixResult paymentData={paymentResult} />}
              {currentBillingType === 'BOLETO' && <BoletoResult paymentData={paymentResult} />}
              {currentBillingType === 'CREDIT_CARD' && (
                <Stack spacing={2} alignItems="center" sx={{ py: 2 }}>
                  <IconCheck size={48} color="green" />
                  <Typography variant="h5">Pagamento realizado!</Typography>
                  <Typography variant="body2" color="textSecondary">
                    Seu pagamento com cartão de crédito foi processado com sucesso.
                  </Typography>
                </Stack>
              )}
            </>
          ) : (
            // Show payment method selection + form
            <>
              <Tabs
                value={activeTab}
                onChange={(_, v) => setActiveTab(v)}
                variant="fullWidth"
                sx={{ mb: 2 }}
              >
                {enabledMethods.map((method) => (
                  <Tab key={method} label={TAB_LABELS[method] || method} />
                ))}
              </Tabs>

              {currentBillingType === 'PIX' && (
                <Stack spacing={1} sx={{ py: 1 }}>
                  <Typography variant="body2" color="textSecondary">
                    Ao confirmar, será gerado um QR Code PIX para pagamento imediato.
                  </Typography>
                </Stack>
              )}

              {currentBillingType === 'BOLETO' && (
                <Stack spacing={1} sx={{ py: 1 }}>
                  <Typography variant="body2" color="textSecondary">
                    Ao confirmar, será gerado um boleto bancário. O prazo de compensação é de até 3 dias úteis.
                  </Typography>
                </Stack>
              )}

              {currentBillingType === 'CREDIT_CARD' && (
                <CreditCardForm form={cardForm} onChange={handleCardFormChange} />
              )}
            </>
          )}
        </DialogContent>

        <DialogActions>
          <Button onClick={handleClose}>{showResult ? 'Fechar' : 'Cancelar'}</Button>
          {!showResult && enabledMethods.length > 0 && (
            <Button variant="contained" onClick={handleSubmitPayment} disabled={loading}>
              {loading ? <CircularProgress size={20} /> : 'Confirmar Pagamento'}
            </Button>
          )}
        </DialogActions>
      </Dialog>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={5000}
        onClose={() => setSnackbar((s) => ({ ...s, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar((s) => ({ ...s, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}

PaymentModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  invoice: PropTypes.object,
  onPaymentSuccess: PropTypes.func
};
