import { useState, useEffect, useReducer, useContext } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import Chip from '@mui/material/Chip';
import Skeleton from '@mui/material/Skeleton';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Divider from '@mui/material/Divider';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormGroup from '@mui/material/FormGroup';
import Checkbox from '@mui/material/Checkbox';
import CircularProgress from '@mui/material/CircularProgress';
import Tooltip from '@mui/material/Tooltip';

// icons
import {
  IconSearch,
  IconPlus,
  IconEdit,
  IconTrash,
  IconApi,
  IconWebhook,
  IconBrandOpenai,
  IconRobot,
  IconCode,
  IconX
} from '@tabler/icons-react';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import HelpChatAuthContext from 'contexts/HelpChatAuthContext';
import api from 'services/api';
import { useSnackbar } from 'notistack';

// ==============================|| REDUCER ||============================== //

const reducer = (state, action) => {
  switch (action.type) {
    case 'LOAD_INTEGRATIONS': {
      const integrations = action.payload;
      const newIntegrations = [];
      integrations.forEach((integration) => {
        const index = state.findIndex((i) => i.id === integration.id);
        if (index !== -1) {
          state[index] = integration;
        } else {
          newIntegrations.push(integration);
        }
      });
      return [...state, ...newIntegrations];
    }
    case 'UPDATE_INTEGRATION': {
      const integration = action.payload;
      const index = state.findIndex((i) => i.id === integration.id);
      if (index !== -1) {
        state[index] = integration;
        return [...state];
      }
      return [integration, ...state];
    }
    case 'DELETE_INTEGRATION': {
      const integrationId = action.payload;
      return state.filter((i) => i.id !== integrationId);
    }
    case 'RESET':
      return [];
    default:
      return state;
  }
};

// ==============================|| INTEGRATION TYPE CONFIG ||============================== //

const integrationTypes = {
  dialogflow: {
    label: 'DialogFlow',
    color: 'warning',
    icon: IconBrandOpenai
  },
  n8n: {
    label: 'N8N',
    color: 'info',
    icon: IconCode
  },
  webhook: {
    label: 'WebHook',
    color: 'secondary',
    icon: IconWebhook
  },
  typebot: {
    label: 'Typebot',
    color: 'primary',
    icon: IconRobot
  },
  flowbuilder: {
    label: 'FlowBuilder',
    color: 'success',
    icon: IconApi
  }
};

// ==============================|| HELPCHAT INTEGRATIONS ||============================== //

const WEBHOOK_EVENTS = [
  { value: 'messages.upsert', label: 'Mensagens Recebidas/Enviadas' },
  { value: 'messages.update', label: 'Atualização de Status (ACK)' },
  { value: 'contacts.update', label: 'Atualização de Contatos' },
  { value: 'groups.update', label: 'Atualização de Grupos' },
  { value: 'connection.update', label: 'Conexão (online/offline)' },
  { value: 'call', label: 'Chamadas Perdidas' }
];

const HelpChatIntegrations = () => {
  const theme = useTheme();
  const { enqueueSnackbar } = useSnackbar();
  const { user, socket } = useContext(HelpChatAuthContext);

  const [integrations, dispatch] = useReducer(reducer, []);
  const [loading, setLoading] = useState(false);
  const [searchParam, setSearchParam] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedIntegration, setSelectedIntegration] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingIntegration, setDeletingIntegration] = useState(null);
  const [saving, setSaving] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    type: 'typebot',
    name: '',
    projectName: '',
    jsonContent: '',
    language: 'pt-BR',
    urlN8N: '',
    typebotDelayMessage: 1000,
    typebotExpires: 1,
    typebotKeywordFinish: '',
    typebotKeywordRestart: '',
    typebotRestartMessage: '',
    typebotSlug: '',
    typebotUnknownMessage: '',
    webhookUrl: '',
    webhookSecret: '',
    webhookActive: false,
    webhookEvents: [],
    webhookMediaMethod: 'none',
    webhookMediaMaxSize: 10
  });

  // Webhook test state
  const [testingWebhook, setTestingWebhook] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const companyId = user?.companyId;

  // Fetch integrations
  useEffect(() => {
    dispatch({ type: 'RESET' });
    setPageNumber(1);
  }, [searchParam]);

  useEffect(() => {
    const fetchIntegrations = async () => {
      setLoading(true);
      try {
        const { data } = await api.get('/queueIntegration/', {
          params: { searchParam, pageNumber }
        });
        dispatch({ type: 'LOAD_INTEGRATIONS', payload: data.queueIntegrations });
        setHasMore(data.hasMore);
      } catch (err) {
        console.error('Error fetching integrations:', err);
        enqueueSnackbar('Erro ao carregar integrações', { variant: 'error' });
      } finally {
        setLoading(false);
      }
    };

    const timer = setTimeout(fetchIntegrations, 500);
    return () => clearTimeout(timer);
  }, [searchParam, pageNumber, enqueueSnackbar]);

  // Socket events
  useEffect(() => {
    if (!socket || !companyId) return;

    const handleIntegrationEvent = (data) => {
      if (data.action === 'update' || data.action === 'create') {
        dispatch({ type: 'UPDATE_INTEGRATION', payload: data.queueIntegration });
      }
      if (data.action === 'delete') {
        dispatch({ type: 'DELETE_INTEGRATION', payload: +data.integrationId });
      }
    };

    socket.on(`company-${companyId}-queueIntegration`, handleIntegrationEvent);
    return () => {
      socket.off(`company-${companyId}-queueIntegration`, handleIntegrationEvent);
    };
  }, [socket, companyId]);

  const handleSearch = (e) => {
    setSearchParam(e.target.value.toLowerCase());
  };

  const handleOpenModal = (integration = null) => {
    setTestResult(null);
    if (integration) {
      setSelectedIntegration(integration);
      setFormData({
        type: integration.type || 'typebot',
        name: integration.name || '',
        projectName: integration.projectName || '',
        jsonContent: integration.jsonContent || '',
        language: integration.language || 'pt-BR',
        urlN8N: integration.urlN8N || '',
        typebotDelayMessage: integration.typebotDelayMessage || 1000,
        typebotExpires: integration.typebotExpires || 1,
        typebotKeywordFinish: integration.typebotKeywordFinish || '',
        typebotKeywordRestart: integration.typebotKeywordRestart || '',
        typebotRestartMessage: integration.typebotRestartMessage || '',
        typebotSlug: integration.typebotSlug || '',
        typebotUnknownMessage: integration.typebotUnknownMessage || '',
        webhookUrl: integration.webhookUrl || '',
        webhookSecret: '',
        webhookActive: integration.webhookActive || false,
        webhookEvents: integration.webhookEvents || [],
        webhookMediaMethod: integration.webhookMediaMethod || 'none',
        webhookMediaMaxSize: integration.webhookMediaMaxSize ? Math.round(integration.webhookMediaMaxSize / 1048576) : 10
      });
    } else {
      setSelectedIntegration(null);
      setFormData({
        type: 'typebot',
        name: '',
        projectName: '',
        jsonContent: '',
        language: 'pt-BR',
        urlN8N: '',
        typebotDelayMessage: 1000,
        typebotExpires: 1,
        typebotKeywordFinish: '',
        typebotKeywordRestart: '',
        typebotRestartMessage: '',
        typebotSlug: '',
        typebotUnknownMessage: '',
        webhookUrl: '',
        webhookSecret: '',
        webhookActive: false,
        webhookEvents: [],
        webhookMediaMethod: 'none',
        webhookMediaMaxSize: 10
      });
    }
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedIntegration(null);
  };

  const handleFormChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    if (!formData.name.trim()) {
      enqueueSnackbar('Nome é obrigatório', { variant: 'warning' });
      return;
    }

    if (formData.type === 'webhook' && !formData.webhookUrl.trim()) {
      enqueueSnackbar('URL do webhook é obrigatória', { variant: 'warning' });
      return;
    }

    setSaving(true);
    try {
      const payload = { ...formData };
      
      // For n8n, webhook, typebot, flowbuilder - set projectName = name
      if (['n8n', 'webhook', 'typebot', 'flowbuilder'].includes(payload.type)) {
        payload.projectName = payload.name;
      }

      // Convert MB to bytes for webhook
      if (payload.type === 'webhook') {
        payload.webhookMediaMaxSize = (payload.webhookMediaMaxSize || 10) * 1048576;
      }

      // Don't send empty secret (keep existing)
      if (payload.type === 'webhook' && selectedIntegration && !payload.webhookSecret) {
        delete payload.webhookSecret;
      }

      if (selectedIntegration) {
        await api.put(`/queueIntegration/${selectedIntegration.id}`, payload);
        enqueueSnackbar('Integração atualizada com sucesso', { variant: 'success' });
      } else {
        await api.post('/queueIntegration', payload);
        enqueueSnackbar('Integração criada com sucesso', { variant: 'success' });
      }
      handleCloseModal();
    } catch (err) {
      console.error('Error saving integration:', err);
      enqueueSnackbar('Erro ao salvar integração', { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleTestWebhook = async () => {
    if (!selectedIntegration) return;
    setTestingWebhook(true);
    setTestResult(null);
    try {
      const { data } = await api.post(`/queueIntegration/${selectedIntegration.id}/test-webhook`);
      setTestResult(data);
    } catch (err) {
      setTestResult({ success: false, error: err.message });
    } finally {
      setTestingWebhook(false);
    }
  };

  const handleWebhookEventToggle = (event) => {
    setFormData((prev) => {
      const events = prev.webhookEvents || [];
      if (events.includes(event)) {
        return { ...prev, webhookEvents: events.filter((e) => e !== event) };
      }
      return { ...prev, webhookEvents: [...events, event] };
    });
  };

  const handleDelete = async () => {
    if (!deletingIntegration) return;

    try {
      await api.delete(`/queueIntegration/${deletingIntegration.id}`);
      enqueueSnackbar('Integração excluída com sucesso', { variant: 'success' });
    } catch (err) {
      console.error('Error deleting integration:', err);
      enqueueSnackbar('Erro ao excluir integração', { variant: 'error' });
    } finally {
      setDeleteModalOpen(false);
      setDeletingIntegration(null);
    }
  };

  const handleScroll = (e) => {
    if (!hasMore || loading) return;
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - (scrollTop + 100) < clientHeight) {
      setPageNumber((prev) => prev + 1);
    }
  };

  const getTypeConfig = (type) => {
    return integrationTypes[type] || integrationTypes.webhook;
  };

  // Render form fields based on type
  const renderFormFields = () => {
    const { type } = formData;

    return (
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, md: 6 }}>
          <FormControl fullWidth size="small">
            <InputLabel>Tipo</InputLabel>
            <Select
              value={formData.type}
              label="Tipo"
              onChange={(e) => handleFormChange('type', e.target.value)}
            >
              <MenuItem value="dialogflow">DialogFlow</MenuItem>
              <MenuItem value="n8n">N8N</MenuItem>
              <MenuItem value="webhook">WebHook</MenuItem>
              <MenuItem value="typebot">Typebot</MenuItem>
              <MenuItem value="flowbuilder">FlowBuilder</MenuItem>
            </Select>
          </FormControl>
        </Grid>

        <Grid size={{ xs: 12, md: 6 }}>
          <TextField
            fullWidth
            size="small"
            label="Nome"
            value={formData.name}
            onChange={(e) => handleFormChange('name', e.target.value)}
            required
          />
        </Grid>

        {type === 'dialogflow' && (
          <>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Idioma</InputLabel>
                <Select
                  value={formData.language}
                  label="Idioma"
                  onChange={(e) => handleFormChange('language', e.target.value)}
                >
                  <MenuItem value="pt-BR">Português</MenuItem>
                  <MenuItem value="en">Inglês</MenuItem>
                  <MenuItem value="es">Espanhol</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Nome do Projeto"
                value={formData.projectName}
                onChange={(e) => handleFormChange('projectName', e.target.value)}
              />
            </Grid>
            <Grid size={12}>
              <TextField
                fullWidth
                size="small"
                label="JSON Content"
                value={formData.jsonContent}
                onChange={(e) => handleFormChange('jsonContent', e.target.value)}
                multiline
                rows={4}
              />
            </Grid>
          </>
        )}

        {type === 'n8n' && (
          <Grid size={12}>
            <TextField
              fullWidth
              size="small"
              label="URL"
              value={formData.urlN8N}
              onChange={(e) => handleFormChange('urlN8N', e.target.value)}
              required
            />
          </Grid>
        )}

        {type === 'webhook' && (
          <>
            <Grid size={12}>
              <Divider sx={{ my: 1 }}>
                <Chip label="Configurações do Webhook" size="small" />
              </Divider>
            </Grid>

            <Grid size={{ xs: 12, md: 8 }}>
              <TextField
                fullWidth
                size="small"
                label="URL de Destino"
                placeholder="https://..."
                value={formData.webhookUrl}
                onChange={(e) => handleFormChange('webhookUrl', e.target.value)}
                required
              />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.webhookActive}
                    onChange={(e) => handleFormChange('webhookActive', e.target.checked)}
                    color="success"
                  />
                }
                label="Webhook Ativo"
              />
            </Grid>

            <Grid size={12}>
              <TextField
                fullWidth
                size="small"
                label="Token Secreto (HMAC-SHA256)"
                type="password"
                placeholder={selectedIntegration ? '(manter atual ou digitar novo)' : 'Opcional'}
                value={formData.webhookSecret}
                onChange={(e) => handleFormChange('webhookSecret', e.target.value)}
                helperText="Usado para assinar o payload. O destino pode validar via header X-Webhook-Signature."
              />
            </Grid>

            <Grid size={12}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Eventos</Typography>
              <FormGroup row>
                {WEBHOOK_EVENTS.map((evt) => (
                  <FormControlLabel
                    key={evt.value}
                    control={
                      <Checkbox
                        size="small"
                        checked={(formData.webhookEvents || []).includes(evt.value)}
                        onChange={() => handleWebhookEventToggle(evt.value)}
                      />
                    }
                    label={evt.label}
                  />
                ))}
              </FormGroup>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth size="small">
                <InputLabel>Mídia</InputLabel>
                <Select
                  value={formData.webhookMediaMethod}
                  label="Mídia"
                  onChange={(e) => handleFormChange('webhookMediaMethod', e.target.value)}
                >
                  <MenuItem value="none">Nenhum</MenuItem>
                  <MenuItem value="base64">Base64 (inline)</MenuItem>
                  <MenuItem value="url">URL Temporária (24h)</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Tamanho Máx. Mídia (MB)"
                type="number"
                value={formData.webhookMediaMaxSize}
                onChange={(e) => handleFormChange('webhookMediaMaxSize', Number(e.target.value))}
                inputProps={{ min: 1, max: 50 }}
              />
            </Grid>

            {selectedIntegration && (
              <>
                <Grid size={12}>
                  <Divider sx={{ my: 1 }}>
                    <Chip label="Teste e Histórico" size="small" />
                  </Divider>
                </Grid>
                <Grid size={12}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Button
                      variant="outlined"
                      size="small"
                      onClick={handleTestWebhook}
                      disabled={testingWebhook}
                      startIcon={testingWebhook ? <CircularProgress size={16} /> : <IconWebhook size={16} />}
                    >
                      Testar Webhook
                    </Button>
                    {testResult && (
                      <Chip
                        label={testResult.success
                          ? `OK (${testResult.statusCode}) - ${testResult.responseTime}ms`
                          : `Falha: ${testResult.error || `HTTP ${testResult.statusCode}`}`
                        }
                        color={testResult.success ? 'success' : 'error'}
                        size="small"
                      />
                    )}
                  </Box>
                </Grid>

                {selectedIntegration.webhookDispatchLog?.length > 0 && (
                  <Grid size={12}>
                    <Typography variant="subtitle2" sx={{ mb: 1 }}>Últimos Dispatches</Typography>
                    <TableContainer sx={{ maxHeight: 200 }}>
                      <Table size="small">
                        <TableHead>
                          <TableRow>
                            <TableCell>Data/Hora</TableCell>
                            <TableCell>Evento</TableCell>
                            <TableCell>Status</TableCell>
                            <TableCell>Tempo</TableCell>
                          </TableRow>
                        </TableHead>
                        <TableBody>
                          {(selectedIntegration.webhookDispatchLog || []).slice(0, 20).map((log, idx) => (
                            <TableRow key={idx}>
                              <TableCell sx={{ fontSize: '0.75rem' }}>
                                {new Date(log.timestamp).toLocaleString('pt-BR')}
                              </TableCell>
                              <TableCell sx={{ fontSize: '0.75rem' }}>{log.event}</TableCell>
                              <TableCell>
                                <Chip
                                  label={log.statusCode || 'Erro'}
                                  color={log.statusCode >= 200 && log.statusCode < 400 ? 'success' : 'error'}
                                  size="small"
                                  variant="outlined"
                                />
                              </TableCell>
                              <TableCell sx={{ fontSize: '0.75rem' }}>{log.responseTime}ms</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </TableContainer>
                  </Grid>
                )}
              </>
            )}
          </>
        )}

        {type === 'typebot' && (
          <>
            <Grid size={12}>
              <TextField
                fullWidth
                size="small"
                label="URL do Typebot"
                value={formData.urlN8N}
                onChange={(e) => handleFormChange('urlN8N', e.target.value)}
                required
              />
            </Grid>
            
            <Grid size={12}>
              <Divider sx={{ my: 1 }}>
                <Chip label="Configurações do Typebot" size="small" />
              </Divider>
            </Grid>

            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Slug do Typebot"
                value={formData.typebotSlug}
                onChange={(e) => handleFormChange('typebotSlug', e.target.value)}
                required
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Expiração (minutos)"
                type="number"
                value={formData.typebotExpires}
                onChange={(e) => handleFormChange('typebotExpires', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Delay da Mensagem (ms)"
                type="number"
                value={formData.typebotDelayMessage}
                onChange={(e) => handleFormChange('typebotDelayMessage', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Palavra-chave Finalizar"
                value={formData.typebotKeywordFinish}
                onChange={(e) => handleFormChange('typebotKeywordFinish', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Palavra-chave Reiniciar"
                value={formData.typebotKeywordRestart}
                onChange={(e) => handleFormChange('typebotKeywordRestart', e.target.value)}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField
                fullWidth
                size="small"
                label="Mensagem Desconhecida"
                value={formData.typebotUnknownMessage}
                onChange={(e) => handleFormChange('typebotUnknownMessage', e.target.value)}
              />
            </Grid>
            <Grid size={12}>
              <TextField
                fullWidth
                size="small"
                label="Mensagem de Reinício"
                value={formData.typebotRestartMessage}
                onChange={(e) => handleFormChange('typebotRestartMessage', e.target.value)}
              />
            </Grid>
          </>
        )}
      </Grid>
    );
  };

  return (
    <MainCard
      title={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <IconApi size={24} />
          <Typography variant="h4">Integrações ({integrations.length})</Typography>
        </Box>
      }
      secondary={
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <TextField
            size="small"
            placeholder="Buscar..."
            value={searchParam}
            onChange={handleSearch}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <IconSearch size={18} />
                </InputAdornment>
              )
            }}
            sx={{ width: 250 }}
          />
          <Button
            variant="contained"
            startIcon={<IconPlus size={18} />}
            onClick={() => handleOpenModal()}
          >
            Nova Integração
          </Button>
        </Box>
      }
    >
      <TableContainer sx={{ maxHeight: 'calc(100vh - 300px)' }} onScroll={handleScroll}>
        <Table stickyHeader size="small">
          <TableHead>
            <TableRow>
              <TableCell>Tipo</TableCell>
              <TableCell>ID</TableCell>
              <TableCell>Nome</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="center">Ações</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {integrations.map((integration) => {
              const typeConfig = getTypeConfig(integration.type);
              const TypeIcon = typeConfig.icon;

              let statusChip = null;
              if (integration.type === 'webhook') {
                if (!integration.webhookActive) {
                  statusChip = <Chip label="Inativo" size="small" color="default" variant="outlined" />;
                } else if (integration.webhookLastStatus === null || integration.webhookLastStatus === undefined) {
                  statusChip = <Chip label="Nunca disparado" size="small" color="default" variant="outlined" />;
                } else if (integration.webhookLastStatus >= 200 && integration.webhookLastStatus < 400) {
                  statusChip = <Chip label={`OK (${integration.webhookLastStatus})`} size="small" color="success" variant="outlined" />;
                } else {
                  statusChip = <Chip label={`Falha (${integration.webhookLastStatus || 'Erro'})`} size="small" color="error" variant="outlined" />;
                }
              }

              return (
                <TableRow key={integration.id} hover>
                  <TableCell>
                    <Chip
                      icon={<TypeIcon size={16} />}
                      label={typeConfig.label}
                      color={typeConfig.color}
                      size="small"
                      variant="outlined"
                    />
                  </TableCell>
                  <TableCell>{integration.id}</TableCell>
                  <TableCell>{integration.name}</TableCell>
                  <TableCell>{statusChip || '—'}</TableCell>
                  <TableCell align="center">
                    <IconButton
                      size="small"
                      color="primary"
                      onClick={() => handleOpenModal(integration)}
                    >
                      <IconEdit size={18} />
                    </IconButton>
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => {
                        setDeletingIntegration(integration);
                        setDeleteModalOpen(true);
                      }}
                    >
                      <IconTrash size={18} />
                    </IconButton>
                  </TableCell>
                </TableRow>
              );
            })}
            {loading && (
              <>
                {[1, 2, 3].map((i) => (
                  <TableRow key={`skeleton-${i}`}>
                    <TableCell><Skeleton width={100} /></TableCell>
                    <TableCell><Skeleton width={40} /></TableCell>
                    <TableCell><Skeleton width={150} /></TableCell>
                    <TableCell><Skeleton width={80} /></TableCell>
                    <TableCell align="center"><Skeleton width={80} /></TableCell>
                  </TableRow>
                ))}
              </>
            )}
            {!loading && integrations.length === 0 && (
              <TableRow>
                <TableCell colSpan={5} align="center">
                  <Typography variant="body2" color="textSecondary" sx={{ py: 4 }}>
                    Nenhuma integração encontrada
                  </Typography>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {/* Integration Modal */}
      <Dialog open={modalOpen} onClose={handleCloseModal} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconApi size={24} />
            {selectedIntegration ? 'Editar Integração' : 'Nova Integração'}
          </Box>
          <IconButton onClick={handleCloseModal} size="small">
            <IconX size={20} />
          </IconButton>
        </DialogTitle>
        <DialogContent dividers>
          {renderFormFields()}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseModal} color="inherit">
            Cancelar
          </Button>
          <Button onClick={handleSave} variant="contained" disabled={saving}>
            {saving ? 'Salvando...' : selectedIntegration ? 'Salvar' : 'Criar'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={deleteModalOpen} onClose={() => setDeleteModalOpen(false)}>
        <DialogTitle>Confirmar Exclusão</DialogTitle>
        <DialogContent>
          <Typography>
            Tem certeza que deseja excluir a integração "{deletingIntegration?.name}"?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteModalOpen(false)} color="inherit">
            Cancelar
          </Button>
          <Button onClick={handleDelete} variant="contained" color="error">
            Excluir
          </Button>
        </DialogActions>
      </Dialog>
    </MainCard>
  );
};

export default HelpChatIntegrations;
