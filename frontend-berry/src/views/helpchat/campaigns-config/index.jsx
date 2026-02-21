import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

// material-ui
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import Grid from '@mui/material/Grid';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import api from 'services/api';
import useHelpChatAuth from 'hooks/useHelpChatAuth';

// icons
import { IconSettings, IconArrowLeft, IconDeviceFloppy, IconRefresh } from '@tabler/icons-react';

// ==============================|| HELPCHAT CAMPAIGNS CONFIG ||============================== //

const initialSettings = {
  messageInterval: 20,
  longerIntervalAfter: 20,
  greaterInterval: 60,
  sabado: 'false',
  domingo: 'false',
  startHour: '09:00',
  endHour: '18:00'
};

const HelpChatCampaignsConfig = () => {
  const navigate = useNavigate();
  const { user } = useHelpChatAuth();

  const [settings, setSettings] = useState(initialSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/campaign-settings');
      if (Array.isArray(data) && data.length > 0) {
        const settingsObj = {};
        data.forEach((item) => {
          settingsObj[item.key] = item.value;
        });
        setSettings((prev) => ({ ...prev, ...settingsObj }));
      }
    } catch (err) {
      console.error('Error fetching settings:', err);
      setError(err.response?.data?.error || 'Erro ao carregar configurações');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setSettings((prev) => ({ ...prev, [name]: value }));
    setSuccess(false);
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      await api.post('/campaign-settings', { settings });
      setSuccess(true);
    } catch (err) {
      console.error('Error saving settings:', err);
      setError(err.response?.data?.error || 'Erro ao salvar configurações');
    } finally {
      setSaving(false);
    }
  };

  // Check admin access
  if (user?.profile !== 'admin') {
    return (
      <MainCard title="Acesso Negado">
        <Typography>Você não tem permissão para acessar esta página.</Typography>
      </MainCard>
    );
  }

  return (
    <MainCard
      title={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconSettings size={24} />
          <Typography variant="h3">Configurações de Campanhas</Typography>
        </Box>
      }
      secondary={
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button
            variant="outlined"
            startIcon={<IconArrowLeft size={18} />}
            onClick={() => navigate('/helpchat/campaigns')}
            size="small"
          >
            Voltar
          </Button>
          <Button
            variant="outlined"
            startIcon={<IconRefresh size={18} />}
            onClick={fetchSettings}
            size="small"
            disabled={loading}
          >
            Atualizar
          </Button>
        </Box>
      }
    >
      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        <Grid container spacing={3}>
          {error && (
            <Grid size={12}>
              <Alert severity="error">{error}</Alert>
            </Grid>
          )}
          {success && (
            <Grid size={12}>
              <Alert severity="success">Configurações salvas com sucesso!</Alert>
            </Grid>
          )}

          {/* Intervalos */}
          <Grid size={12}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h4" sx={{ mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                  Intervalos de Envio
                </Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
                  Configure os intervalos entre o envio de mensagens para evitar bloqueios.
                </Typography>
                <Divider sx={{ mb: 3 }} />

                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <FormControl fullWidth>
                      <InputLabel>Intervalo entre mensagens</InputLabel>
                      <Select
                        name="messageInterval"
                        value={settings.messageInterval}
                        label="Intervalo entre mensagens"
                        onChange={handleChange}
                      >
                        <MenuItem value={0}>Sem intervalo</MenuItem>
                        <MenuItem value={5}>5 segundos</MenuItem>
                        <MenuItem value={10}>10 segundos</MenuItem>
                        <MenuItem value={15}>15 segundos</MenuItem>
                        <MenuItem value={20}>20 segundos</MenuItem>
                        <MenuItem value={30}>30 segundos</MenuItem>
                        <MenuItem value={40}>40 segundos</MenuItem>
                        <MenuItem value={60}>60 segundos</MenuItem>
                        <MenuItem value={80}>80 segundos</MenuItem>
                        <MenuItem value={100}>100 segundos</MenuItem>
                        <MenuItem value={120}>120 segundos</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <FormControl fullWidth>
                      <InputLabel>Intervalo maior após</InputLabel>
                      <Select
                        name="longerIntervalAfter"
                        value={settings.longerIntervalAfter}
                        label="Intervalo maior após"
                        onChange={handleChange}
                      >
                        <MenuItem value={0}>Não definido</MenuItem>
                        <MenuItem value={5}>5 mensagens</MenuItem>
                        <MenuItem value={10}>10 mensagens</MenuItem>
                        <MenuItem value={15}>15 mensagens</MenuItem>
                        <MenuItem value={20}>20 mensagens</MenuItem>
                        <MenuItem value={30}>30 mensagens</MenuItem>
                        <MenuItem value={40}>40 mensagens</MenuItem>
                        <MenuItem value={50}>50 mensagens</MenuItem>
                        <MenuItem value={60}>60 mensagens</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid size={{ xs: 12, md: 4 }}>
                    <FormControl fullWidth>
                      <InputLabel>Intervalo maior (segundos)</InputLabel>
                      <Select
                        name="greaterInterval"
                        value={settings.greaterInterval}
                        label="Intervalo maior (segundos)"
                        onChange={handleChange}
                      >
                        <MenuItem value={0}>Sem intervalo</MenuItem>
                        <MenuItem value={40}>40 segundos</MenuItem>
                        <MenuItem value={60}>60 segundos</MenuItem>
                        <MenuItem value={80}>80 segundos</MenuItem>
                        <MenuItem value={100}>100 segundos</MenuItem>
                        <MenuItem value={120}>120 segundos</MenuItem>
                        <MenuItem value={140}>140 segundos</MenuItem>
                        <MenuItem value={160}>160 segundos</MenuItem>
                        <MenuItem value={180}>180 segundos</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Dias de funcionamento */}
          <Grid size={12}>
            <Card variant="outlined">
              <CardContent>
                <Typography variant="h4" sx={{ mb: 2 }}>
                  Dias de Funcionamento
                </Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mb: 3 }}>
                  Configure se as campanhas podem ser enviadas nos finais de semana.
                </Typography>
                <Divider sx={{ mb: 3 }} />

                <Grid container spacing={3}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <FormControl fullWidth>
                      <InputLabel>Enviar aos Sábados</InputLabel>
                      <Select
                        name="sabado"
                        value={settings.sabado}
                        label="Enviar aos Sábados"
                        onChange={handleChange}
                      >
                        <MenuItem value="true">Sim</MenuItem>
                        <MenuItem value="false">Não</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>

                  <Grid size={{ xs: 12, md: 6 }}>
                    <FormControl fullWidth>
                      <InputLabel>Enviar aos Domingos</InputLabel>
                      <Select
                        name="domingo"
                        value={settings.domingo}
                        label="Enviar aos Domingos"
                        onChange={handleChange}
                      >
                        <MenuItem value="true">Sim</MenuItem>
                        <MenuItem value="false">Não</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                </Grid>
              </CardContent>
            </Card>
          </Grid>

          {/* Botão Salvar */}
          <Grid size={12}>
            <Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Button
                variant="contained"
                startIcon={saving ? <CircularProgress size={18} color="inherit" /> : <IconDeviceFloppy size={18} />}
                onClick={handleSave}
                disabled={saving}
                size="large"
              >
                {saving ? 'Salvando...' : 'Salvar Configurações'}
              </Button>
            </Box>
          </Grid>
        </Grid>
      )}
    </MainCard>
  );
};

export default HelpChatCampaignsConfig;
