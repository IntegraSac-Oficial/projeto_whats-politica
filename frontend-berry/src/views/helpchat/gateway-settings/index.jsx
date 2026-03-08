import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

// material-ui
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import FormControlLabel from '@mui/material/FormControlLabel';
import Checkbox from '@mui/material/Checkbox';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import CircularProgress from '@mui/material/CircularProgress';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import InputAdornment from '@mui/material/InputAdornment';
import IconButton from '@mui/material/IconButton';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import useAuth from 'hooks/useAuth';
import { getGatewaySettings, updateGatewaySettings, validateGatewayConnection } from 'services/asaasApi';

// assets
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';

// ==============================|| GATEWAY SETTINGS PAGE ||============================== //

const PAYMENT_METHODS = [
  { value: 'PIX', label: 'PIX' },
  { value: 'BOLETO', label: 'Boleto' },
  { value: 'CREDIT_CARD', label: 'Cartão de Crédito' }
];

function maskApiKey(key) {
  if (!key || key.length <= 4) return key || '';
  return '****...' + key.slice(-4);
}

const GatewaySettings = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isSuper = user?.super === true;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [validating, setValidating] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [isEditingApiKey, setIsEditingApiKey] = useState(false);

  const [settings, setSettings] = useState({
    asaasApiKey: '',
    asaasEnvironment: 'sandbox',
    activePaymentGateway: 'gerencianet',
    enabledPaymentMethods: [],
    asaasWebhookToken: ''
  });
  const [maskedApiKey, setMaskedApiKey] = useState('');

  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const [validationResult, setValidationResult] = useState(null);

  // Redirect non-superadmins
  useEffect(() => {
    if (user && !isSuper) {
      navigate('/helpchat/tickets');
    }
  }, [user, isSuper, navigate]);

  const fetchSettings = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getGatewaySettings();
      const methods = data.enabledPaymentMethods
        ? (typeof data.enabledPaymentMethods === 'string'
          ? data.enabledPaymentMethods.split(',').filter(Boolean)
          : data.enabledPaymentMethods)
        : [];
      setSettings({
        asaasApiKey: '',
        asaasEnvironment: data.asaasEnvironment || 'sandbox',
        activePaymentGateway: data.activePaymentGateway || 'gerencianet',
        enabledPaymentMethods: methods,
        asaasWebhookToken: data.asaasWebhookToken || ''
      });
      setMaskedApiKey(data.asaasApiKey || '');
      setIsEditingApiKey(false);
    } catch (err) {
      setSnackbar({ open: true, message: 'Erro ao carregar configurações do gateway.', severity: 'error' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isSuper) fetchSettings();
  }, [isSuper, fetchSettings]);

  const handleChange = (field, value) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
  };

  const handlePaymentMethodToggle = (method) => {
    setSettings((prev) => {
      const methods = prev.enabledPaymentMethods.includes(method)
        ? prev.enabledPaymentMethods.filter((m) => m !== method)
        : [...prev.enabledPaymentMethods, method];
      return { ...prev, enabledPaymentMethods: methods };
    });
  };

  const handleApiKeyEdit = () => {
    setIsEditingApiKey(true);
    setSettings((prev) => ({ ...prev, asaasApiKey: '' }));
  };

  const handleValidate = async () => {
    try {
      setValidating(true);
      setValidationResult(null);
      const result = await validateGatewayConnection();
      setValidationResult(result);
      setSnackbar({
        open: true,
        message: result.valid ? 'Conexão validada com sucesso!' : (result.message || 'Falha na validação da conexão.'),
        severity: result.valid ? 'success' : 'error'
      });
    } catch (err) {
      setValidationResult({ valid: false, message: 'Erro ao validar conexão.' });
      setSnackbar({ open: true, message: 'Erro ao validar conexão com o gateway.', severity: 'error' });
    } finally {
      setValidating(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = {
        asaasEnvironment: settings.asaasEnvironment,
        activePaymentGateway: settings.activePaymentGateway,
        enabledPaymentMethods: settings.enabledPaymentMethods.join(','),
        asaasWebhookToken: settings.asaasWebhookToken
      };
      // Only send API key if user edited it
      if (isEditingApiKey && settings.asaasApiKey) {
        payload.asaasApiKey = settings.asaasApiKey;
      }
      await updateGatewaySettings(payload);
      setSnackbar({ open: true, message: 'Configurações salvas com sucesso!', severity: 'success' });
      await fetchSettings();
    } catch (err) {
      const msg = err?.response?.data?.message || 'Erro ao salvar configurações.';
      setSnackbar({ open: true, message: msg, severity: 'error' });
    } finally {
      setSaving(false);
    }
  };

  if (!isSuper) return null;

  if (loading) {
    return (
      <MainCard title="Configurações do Gateway de Pagamento">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      </MainCard>
    );
  }

  return (
    <MainCard title="Configurações do Gateway de Pagamento">
      <Grid container spacing={3}>
        {/* Credenciais */}
        <Grid item xs={12}>
          <SubCard title="Credenciais do Asaas">
            <Stack spacing={2.5}>
              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  API Key do Asaas
                </Typography>
                {!isEditingApiKey ? (
                  <Stack direction="row" spacing={1} alignItems="center">
                    <TextField
                      fullWidth
                      size="small"
                      value={maskedApiKey ? maskApiKey(maskedApiKey) : 'Não configurada'}
                      disabled
                      InputProps={{
                        readOnly: true
                      }}
                    />
                    <Button variant="outlined" size="small" onClick={handleApiKeyEdit}>
                      Alterar
                    </Button>
                  </Stack>
                ) : (
                  <TextField
                    fullWidth
                    size="small"
                    type={showApiKey ? 'text' : 'password'}
                    value={settings.asaasApiKey}
                    onChange={(e) => handleChange('asaasApiKey', e.target.value)}
                    placeholder="Insira a nova API Key"
                    InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton size="small" onClick={() => setShowApiKey(!showApiKey)} edge="end">
                            {showApiKey ? <VisibilityOff fontSize="small" /> : <Visibility fontSize="small" />}
                          </IconButton>
                        </InputAdornment>
                      )
                    }}
                  />
                )}
              </Box>

              <FormControl fullWidth size="small">
                <InputLabel>Ambiente</InputLabel>
                <Select
                  value={settings.asaasEnvironment}
                  label="Ambiente"
                  onChange={(e) => handleChange('asaasEnvironment', e.target.value)}
                >
                  <MenuItem value="sandbox">Sandbox (Testes)</MenuItem>
                  <MenuItem value="production">Produção</MenuItem>
                </Select>
              </FormControl>

              <TextField
                fullWidth
                size="small"
                label="Token de Webhook"
                value={settings.asaasWebhookToken}
                onChange={(e) => handleChange('asaasWebhookToken', e.target.value)}
                helperText="Token utilizado para validar a autenticidade dos webhooks recebidos do Asaas"
              />
            </Stack>
          </SubCard>
        </Grid>

        {/* Gateway e Métodos */}
        <Grid item xs={12}>
          <SubCard title="Gateway e Métodos de Pagamento">
            <Stack spacing={2.5}>
              <FormControl fullWidth size="small">
                <InputLabel>Gateway Ativo</InputLabel>
                <Select
                  value={settings.activePaymentGateway}
                  label="Gateway Ativo"
                  onChange={(e) => handleChange('activePaymentGateway', e.target.value)}
                >
                  <MenuItem value="asaas">Asaas</MenuItem>
                  <MenuItem value="gerencianet">Gerencianet</MenuItem>
                </Select>
              </FormControl>

              <Box>
                <Typography variant="subtitle2" gutterBottom>
                  Métodos de Pagamento Habilitados
                </Typography>
                <Stack direction="row" spacing={2}>
                  {PAYMENT_METHODS.map((method) => (
                    <FormControlLabel
                      key={method.value}
                      control={
                        <Checkbox
                          checked={settings.enabledPaymentMethods.includes(method.value)}
                          onChange={() => handlePaymentMethodToggle(method.value)}
                        />
                      }
                      label={method.label}
                    />
                  ))}
                </Stack>
              </Box>
            </Stack>
          </SubCard>
        </Grid>

        {/* Validação e Ações */}
        <Grid item xs={12}>
          <SubCard title="Validação e Ações">
            <Stack spacing={2}>
              {validationResult && (
                <Alert
                  severity={validationResult.valid ? 'success' : 'error'}
                  icon={validationResult.valid ? <CheckCircleOutlineIcon /> : <ErrorOutlineIcon />}
                >
                  {validationResult.valid
                    ? 'Conexão com o Asaas validada com sucesso!'
                    : (validationResult.message || 'Falha na validação da conexão com o Asaas.')}
                </Alert>
              )}

              <Divider />

              <Stack direction="row" spacing={2} justifyContent="flex-end">
                <Button
                  variant="outlined"
                  onClick={handleValidate}
                  disabled={validating || saving}
                  startIcon={validating ? <CircularProgress size={16} /> : null}
                >
                  {validating ? 'Validando...' : 'Validar Conexão'}
                </Button>
                <Button
                  variant="contained"
                  onClick={handleSave}
                  disabled={saving || validating}
                  startIcon={saving ? <CircularProgress size={16} color="inherit" /> : null}
                >
                  {saving ? 'Salvando...' : 'Salvar'}
                </Button>
              </Stack>
            </Stack>
          </SubCard>
        </Grid>
      </Grid>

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

export default GatewaySettings;
