import PropTypes from 'prop-types';
import { useState } from 'react';

// material-ui
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';

// project imports
import SubCard from 'ui-component/cards/SubCard';
import AnimateButton from 'ui-component/extended/AnimateButton';
import api from 'services/api';

// ==============================|| SMTP SETTINGS TAB ||============================== //

const SmtpSettingsTab = ({ settings, onChange }) => {
  const [testing, setTesting] = useState(false);
  const [hostError, setHostError] = useState('');
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  const handleFieldChange = (column, value) => {
    if (column === 'smtpHost') {
      setHostError('');
    }
    onChange(column, value);
  };

  const handleSaveField = async (column, value) => {
    // Validate smtpHost is not empty when saving
    if (column === 'smtpHost' && (!value || !value.trim())) {
      setHostError('Host SMTP é obrigatório');
      return;
    }
    try {
      await api.put('/companySettings/', { column, data: String(value ?? '') });
    } catch (err) {
      console.error('Error saving SMTP setting:', err);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    try {
      const response = await api.post('/smtp/test');
      if (response.data.success) {
        setSnackbar({ open: true, message: response.data.message || 'Conexão SMTP testada com sucesso!', severity: 'success' });
      } else {
        setSnackbar({ open: true, message: response.data.error || 'Falha ao testar conexão SMTP', severity: 'error' });
      }
    } catch (err) {
      const errorMsg = err.response?.data?.error || err.message || 'Erro ao testar conexão SMTP';
      setSnackbar({ open: true, message: errorMsg, severity: 'error' });
    } finally {
      setTesting(false);
    }
  };

  return (
    <>
      <SubCard title="Configurações de Email / SMTP">
        <Stack sx={{ gap: 3 }}>
          {/* Toggles principais */}
          <Typography variant="h5" component="span" sx={{ fontWeight: 600, textTransform: 'uppercase' }}>
            ⚡ Ativação
          </Typography>
          <Stack>
            <FormControlLabel
              control={
                <Switch
                  checked={settings.smtpEnabled === 'true'}
                  onChange={(e) => {
                    const val = e.target.checked ? 'true' : 'false';
                    handleFieldChange('smtpEnabled', val);
                    handleSaveField('smtpEnabled', val);
                  }}
                  color="primary"
                />
              }
              label="Ativar SMTP — Habilita o envio de emails via servidor SMTP configurado"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={settings.smtpNotificationsEnabled === 'true'}
                  onChange={(e) => {
                    const val = e.target.checked ? 'true' : 'false';
                    handleFieldChange('smtpNotificationsEnabled', val);
                    handleSaveField('smtpNotificationsEnabled', val);
                  }}
                  color="primary"
                />
              }
              label="Ativar notificações por email — Envia emails de aniversário e lembretes"
            />
          </Stack>

          <Divider />

          {/* Configurações do servidor */}
          <Typography variant="h5" component="span" sx={{ fontWeight: 600, textTransform: 'uppercase' }}>
            🔧 Servidor SMTP
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={8}>
              <TextField
                fullWidth
                label="Host SMTP"
                value={settings.smtpHost || ''}
                onChange={(e) => handleFieldChange('smtpHost', e.target.value)}
                onBlur={(e) => handleSaveField('smtpHost', e.target.value)}
                size="small"
                placeholder="smtp.exemplo.com"
                error={!!hostError}
                helperText={hostError || ''}
                required
              />
            </Grid>
            <Grid item xs={12} sm={4}>
              <TextField
                fullWidth
                label="Porta"
                value={settings.smtpPort || '587'}
                onChange={(e) => handleFieldChange('smtpPort', e.target.value)}
                onBlur={(e) => handleSaveField('smtpPort', e.target.value)}
                size="small"
                placeholder="587"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Usuário"
                value={settings.smtpUser || ''}
                onChange={(e) => handleFieldChange('smtpUser', e.target.value)}
                onBlur={(e) => handleSaveField('smtpUser', e.target.value)}
                size="small"
                placeholder="usuario@exemplo.com"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Senha"
                type="password"
                value={settings.smtpPass || ''}
                onChange={(e) => handleFieldChange('smtpPass', e.target.value)}
                onBlur={(e) => handleSaveField('smtpPass', e.target.value)}
                size="small"
              />
            </Grid>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={settings.smtpSecure === 'true'}
                    onChange={(e) => {
                      const val = e.target.checked ? 'true' : 'false';
                      handleFieldChange('smtpSecure', val);
                      handleSaveField('smtpSecure', val);
                    }}
                    color="primary"
                  />
                }
                label="TLS/SSL — Usar conexão segura"
              />
            </Grid>
          </Grid>

          <Divider />

          {/* Remetente */}
          <Typography variant="h5" component="span" sx={{ fontWeight: 600, textTransform: 'uppercase' }}>
            ✉️ Remetente
          </Typography>
          <Grid container spacing={2}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Nome do Remetente"
                value={settings.smtpFromName || ''}
                onChange={(e) => handleFieldChange('smtpFromName', e.target.value)}
                onBlur={(e) => handleSaveField('smtpFromName', e.target.value)}
                size="small"
                placeholder="Minha Empresa"
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Email do Remetente"
                value={settings.smtpFromEmail || ''}
                onChange={(e) => handleFieldChange('smtpFromEmail', e.target.value)}
                onBlur={(e) => handleSaveField('smtpFromEmail', e.target.value)}
                size="small"
                placeholder="contato@exemplo.com"
              />
            </Grid>
          </Grid>

          <Divider />

          {/* Rate Limit */}
          <Typography variant="h5" component="span" sx={{ fontWeight: 600, textTransform: 'uppercase' }}>
            ⏱️ Rate Limiting
          </Typography>
          <TextField
            fullWidth
            label="Intervalo entre envios (ms)"
            value={settings.smtpRateLimitDelay || '1000'}
            onChange={(e) => handleFieldChange('smtpRateLimitDelay', e.target.value)}
            onBlur={(e) => handleSaveField('smtpRateLimitDelay', e.target.value)}
            size="small"
            helperText="Intervalo mínimo em milissegundos entre envios consecutivos de email. Padrão: 1000ms"
            type="number"
          />

          <Divider />

          {/* Template de aniversário */}
          <Typography variant="h5" component="span" sx={{ fontWeight: 600, textTransform: 'uppercase' }}>
            🎂 Template de Email de Aniversário
          </Typography>
          <TextField
            fullWidth
            label="Template HTML de Aniversário"
            value={settings.smtpBirthdayTemplate || ''}
            onChange={(e) => handleFieldChange('smtpBirthdayTemplate', e.target.value)}
            onBlur={(e) => handleSaveField('smtpBirthdayTemplate', e.target.value)}
            multiline
            rows={8}
            size="small"
            placeholder={'<h1>Feliz Aniversário, {{name}}!</h1>\n<p>Um abraço de {{politicianName}}.</p>'}
            helperText="Use {{name}} para o nome do contato e {{politicianName}} para o nome do político"
          />

          <Divider />

          {/* Botão de teste */}
          <Box>
            <AnimateButton>
              <Button
                variant="outlined"
                color="primary"
                onClick={handleTestConnection}
                disabled={testing}
                startIcon={testing ? <CircularProgress size={18} color="inherit" /> : null}
              >
                {testing ? 'Testando...' : 'Testar Conexão'}
              </Button>
            </AnimateButton>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
              Envia um email de teste para o endereço do remetente configurado
            </Typography>
          </Box>
        </Stack>
      </SubCard>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
};

SmtpSettingsTab.propTypes = {
  settings: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired
};

export default SmtpSettingsTab;
