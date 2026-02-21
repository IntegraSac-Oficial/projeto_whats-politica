import PropTypes from 'prop-types';
import { useEffect, useState, useRef, useCallback } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CardContent from '@mui/material/CardContent';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import InputLabel from '@mui/material/InputLabel';
import ListItemText from '@mui/material/ListItemText';
import MenuItem from '@mui/material/MenuItem';
import Modal from '@mui/material/Modal';
import OutlinedInput from '@mui/material/OutlinedInput';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import { gridSpacing } from 'store/constant';
import api from 'services/api';

// assets
import { IconX, IconRefresh, IconCopy, IconUpload, IconColorSwatch, IconPlugConnected } from '@tabler/icons-react';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import FacebookIcon from '@mui/icons-material/Facebook';
import InstagramIcon from '@mui/icons-material/Instagram';
import LanguageIcon from '@mui/icons-material/Language';

// ==============================|| CONNECTION MODAL ||============================== //

const channelIcons = {
  whatsapp: <WhatsAppIcon sx={{ fontSize: 20 }} />,
  facebook: <FacebookIcon sx={{ fontSize: 20 }} />,
  instagram: <InstagramIcon sx={{ fontSize: 20 }} />,
  website: <LanguageIcon sx={{ fontSize: 20 }} />
};

const channelColors = {
  whatsapp: '#25D366',
  facebook: '#1877F2',
  instagram: '#E4405F',
  website: '#1976d2'
};

const generateToken = (len = 30) => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
};

const initialState = {
  name: '', channel: 'whatsapp', provider: 'baileys', isDefault: false, allowGroup: false,
  groupAsTicket: 'disabled', tagColor: '',
  greetingMessage: '', complationMessage: '', outOfHoursMessage: '', ratingMessage: '',
  collectiveVacationMessage: '', collectiveVacationStart: '', collectiveVacationEnd: '',
  maxUseBotQueues: 3, expiresTicket: 0, whenExpiresTicket: '0',
  expiresInactiveMessage: '', timeInactiveMessage: '', inactiveMessage: '',
  timeCreateNewTicket: 0, timeUseBotQueues: '0',
  sendIdQueue: 0, timeSendQueue: '0',
  maxUseBotQueuesNPS: 3, expiresTicketNPS: '0',
  importOldMessagesGroups: false, closedTicketsPostImported: false, queueIdImportMessages: null,
  flowIdWelcome: null, flowIdReturning: null,
  integrationId: '', promptId: null,
  websiteUrl: '', websiteTitle: '', websiteGreeting: '', websitePrimaryColor: '#1976d2',
  metaAppId: '', metaAppSecret: ''
};

function TabPanel({ children, value, index }) {
  return value === index ? <Box sx={{ pt: 2 }}>{children}</Box> : null;
}
TabPanel.propTypes = { children: PropTypes.node, value: PropTypes.number, index: PropTypes.number };

export default function ConnectionModal({ open, connection, onClose, onSave }) {
  const theme = useTheme();
  const [formData, setFormData] = useState(initialState);
  const [tab, setTab] = useState(0);
  const [queues, setQueues] = useState([]);
  const [selectedQueues, setSelectedQueues] = useState([]);
  const [flows, setFlows] = useState([]);
  const [prompts, setPrompts] = useState([]);
  const [integrations, setIntegrations] = useState([]);
  const [token, setToken] = useState('');
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [enableImport, setEnableImport] = useState(false);
  const [importDates, setImportDates] = useState({ old: '', recent: '' });
  const [attachment, setAttachment] = useState(null);
  const [attachmentName, setAttachmentName] = useState('');
  const fileRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setTab(0);
    setCopied(false);
    setErrors({});
    api.get('/queue').then(({ data }) => setQueues(data || [])).catch(() => {});
    api.get('/flowbuilder').then(({ data }) => setFlows(data?.flows || [])).catch(() => {});
    api.get('/prompt').then(({ data }) => setPrompts(data?.prompts || [])).catch(() => {});
    api.get('/queueIntegration').then(({ data }) => setIntegrations(data?.queueIntegrations || [])).catch(() => {});
  }, [open]);

  useEffect(() => {
    if (connection?.id) {
      setFormData({ ...initialState, ...connection });
      setSelectedQueues(connection.queues?.map(q => q.id) || []);
      setToken(connection.token || generateToken());
      setAttachmentName(connection.greetingMediaAttachment || '');
      setEnableImport(!!connection.importOldMessages);
      setImportDates({ old: connection.importOldMessages || '', recent: connection.importRecentMessages || '' });
    } else if (connection?.channel) {
      setFormData({ ...initialState, channel: connection.channel });
      setSelectedQueues([]);
      setToken(generateToken());
      setAttachmentName('');
      setEnableImport(false);
      setImportDates({ old: '', recent: '' });
    } else {
      setFormData(initialState);
      setSelectedQueues([]);
      setToken(generateToken());
      setAttachmentName('');
      setEnableImport(false);
    }
    setAttachment(null);
  }, [connection]);

  const handleChange = useCallback((field) => (e) => {
    const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    setFormData(prev => ({ ...prev, [field]: val }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: null }));
  }, [errors]);

  const handleCopyToken = () => { navigator.clipboard.writeText(token); setCopied(true); setTimeout(() => setCopied(false), 2000); };

  const handleFileUpload = () => {
    const file = fileRef.current?.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) return;
    if (file.size > 5 * 1024 * 1024) return;
    setAttachment(file);
    setAttachmentName(file.name);
    fileRef.current.value = null;
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Nome da conexão é obrigatório';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const payload = {
        ...formData,
        queueIds: selectedQueues,
        token: token || null,
        importOldMessages: enableImport ? importDates.old : null,
        importRecentMessages: enableImport ? importDates.recent : null,
        importOldMessagesGroups: formData.importOldMessagesGroups || null,
        closedTicketsPostImported: formData.closedTicketsPostImported || null,
        flowIdWelcome: formData.flowIdWelcome ? Number(formData.flowIdWelcome) : null,
        flowIdReturning: formData.flowIdReturning ? Number(formData.flowIdReturning) : null,
        promptId: formData.promptId || null,
        tagColor: formData.tagColor || null
      };
      delete payload.queues;
      delete payload.session;

      let savedId = formData.id;
      if (formData.id) {
        await api.put(`/whatsapp/${formData.id}`, payload);
      } else {
        const { data } = await api.post('/whatsapp', payload);
        savedId = data.id;
      }
      if (attachment && savedId) {
        const fd = new FormData();
        fd.append('file', attachment);
        await api.post(`/whatsapp/${savedId}/media-upload`, fd);
      }
      if (!attachmentName && connection?.greetingMediaAttachment && savedId) {
        await api.delete(`/whatsapp/${savedId}/media-upload`);
      }
      await onSave(payload);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const isEditing = Boolean(connection?.id);
  const isWhatsApp = formData.channel === 'whatsapp';
  const isWebsite = formData.channel === 'website';
  const isMeta = formData.provider === 'meta';
  const chColor = channelColors[formData.channel] || theme.palette.primary.main;

  const tabList = ['Geral'];
  if (!isWebsite) {
    tabList.push('Integrações', 'Mensagens', 'Chatbot');
    if (isWhatsApp) tabList.push('FlowBuilder');
    tabList.push('Avaliações');
  }

  return (
    <Modal open={open} onClose={onClose} aria-labelledby="connection-modal-title">
      <MainCard
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: { xs: '95%', sm: 720 },
          maxHeight: '90vh',
          overflow: 'auto'
        }}
        title={
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: 1.5,
                bgcolor: 'primary.light',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: chColor
              }}
            >
              {channelIcons[formData.channel] || <IconPlugConnected size={20} />}
            </Box>
            <Stack>
              <Typography variant="h4">{isEditing ? 'Editar Conexão' : 'Nova Conexão'}</Typography>
              {isEditing && (
                <Typography variant="caption" color="textSecondary">
                  {formData.channel?.charAt(0).toUpperCase() + formData.channel?.slice(1)} — {formData.name || 'Sem nome'}
                </Typography>
              )}
            </Stack>
          </Stack>
        }
        secondary={
          <IconButton onClick={onClose} size="large">
            <IconX stroke={1.5} size={20} />
          </IconButton>
        }
        content={false}
      >
        <Box sx={{ px: 2.5, borderBottom: 1, borderColor: 'divider' }}>
          <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="scrollable" scrollButtons="auto"
            sx={{ '& .MuiTab-root': { minHeight: 48 } }}
          >
            {tabList.map((t, i) => <Tab key={i} label={t} />)}
          </Tabs>
        </Box>

        <CardContent>

          {/* ===== TAB GERAL ===== */}
          <TabPanel value={tab} index={0}>
            {!isWebsite && (
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
                <input type="file" accept="video/*,image/*" ref={fileRef} style={{ display: 'none' }} onChange={handleFileUpload} />
                <Button size="small" variant="outlined" startIcon={<IconUpload size={16} stroke={1.5} />} onClick={() => fileRef.current?.click()}>
                  Mídia de Saudação
                </Button>
                {attachmentName && <Chip label={attachmentName} size="small" onDelete={() => { setAttachment(null); setAttachmentName(''); }} />}
              </Stack>
            )}

            <Grid container spacing={gridSpacing}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField
                  fullWidth
                  label="Nome da Conexão *"
                  placeholder="Ex: WhatsApp Principal"
                  value={formData.name}
                  onChange={handleChange('name')}
                  error={!!errors.name}
                  helperText={errors.name}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <FormControl fullWidth variant="outlined" disabled={isEditing || !isWhatsApp}>
                  <InputLabel>{isWhatsApp ? 'Provider' : 'Canal'}</InputLabel>
                  <Select
                    value={isWhatsApp ? formData.provider : formData.channel}
                    onChange={isWhatsApp ? handleChange('provider') : undefined}
                    input={<OutlinedInput label={isWhatsApp ? 'Provider' : 'Canal'} />}
                  >
                    {isWhatsApp ? [
                      <MenuItem key="baileys" value="baileys">Baileys (Node.js)</MenuItem>,
                      <MenuItem key="whatsmeow" value="whatsmeow">WhatsMeow (Go)</MenuItem>,
                      <MenuItem key="meta" value="meta">Meta API (Oficial)</MenuItem>
                    ] : [
                      <MenuItem key={formData.channel} value={formData.channel}>{formData.channel === 'website' ? 'Website' : formData.channel}</MenuItem>
                    ]}
                  </Select>
                </FormControl>
              </Grid>

              <Grid size={12}>
                <Stack direction="row" spacing={3}>
                  <FormControlLabel control={<Switch checked={formData.isDefault} onChange={handleChange('isDefault')} color="primary" />} label="Conexão Padrão" />
                  {!isWebsite && <FormControlLabel control={<Switch checked={formData.allowGroup} onChange={handleChange('allowGroup')} color="primary" />} label="Permitir Grupos" />}
                </Stack>
              </Grid>

              {!isWebsite && (
                <>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControl fullWidth variant="outlined">
                      <InputLabel>Grupo como Ticket</InputLabel>
                      <Select value={formData.groupAsTicket || 'disabled'} onChange={handleChange('groupAsTicket')} input={<OutlinedInput label="Grupo como Ticket" />}>
                        <MenuItem value="disabled">Desabilitado</MenuItem>
                        <MenuItem value="enabled">Habilitado</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth label="Cor da Tag" placeholder="#7D7D7D" value={formData.tagColor || ''} onChange={handleChange('tagColor')}
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position="start">
                              <Box sx={{ width: 20, height: 20, borderRadius: 0.5, bgcolor: formData.tagColor || '#7D7D7D', border: '1px solid', borderColor: 'divider' }} />
                            </InputAdornment>
                          ),
                          endAdornment: (
                            <InputAdornment position="end">
                              <IconButton size="small" onClick={() => {
                                const el = document.createElement('input');
                                el.type = 'color';
                                el.value = formData.tagColor || '#7D7D7D';
                                el.onchange = (e) => setFormData(prev => ({ ...prev, tagColor: e.target.value }));
                                el.click();
                              }}>
                                <IconColorSwatch size={16} stroke={1.5} />
                              </IconButton>
                            </InputAdornment>
                          )
                        }
                      }}
                    />
                  </Grid>
                </>
              )}

              {!isWebsite && (
                <Grid size={12}>
                  <TextField
                    fullWidth label="Token API" value={token} disabled
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            <Tooltip title="Gerar novo token">
                              <IconButton size="small" onClick={() => setToken(generateToken())}><IconRefresh size={16} stroke={1.5} /></IconButton>
                            </Tooltip>
                            <Tooltip title={copied ? 'Copiado!' : 'Copiar'}>
                              <IconButton size="small" onClick={handleCopyToken}><IconCopy size={16} stroke={1.5} /></IconButton>
                            </Tooltip>
                          </InputAdornment>
                        )
                      }
                    }}
                  />
                </Grid>
              )}
            </Grid>

            {/* Filas de Atendimento */}
            <SubCard title="Filas de Atendimento" sx={{ mt: 3 }}>
              <FormControl fullWidth>
                <InputLabel>Filas</InputLabel>
                <Select
                  multiple value={selectedQueues} onChange={(e) => setSelectedQueues(e.target.value)}
                  input={<OutlinedInput label="Filas" />}
                  renderValue={(sel) => queues.filter(q => sel.includes(q.id)).map(q => q.name).join(', ')}
                >
                  {queues.map((q) => (
                    <MenuItem key={q.id} value={q.id}>
                      <Checkbox checked={selectedQueues.includes(q.id)} size="small" />
                      <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: q.color, mr: 1, ml: 0.5, display: 'inline-block' }} />
                      <ListItemText primary={q.name} />
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </SubCard>

            {!isWebsite && (
              <SubCard title="Redirecionamento de Fila" sx={{ mt: 2 }}>
                <Grid container spacing={gridSpacing}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControl fullWidth variant="outlined">
                      <InputLabel>Fila de Redirecionamento</InputLabel>
                      <Select value={formData.sendIdQueue || 0} onChange={handleChange('sendIdQueue')} input={<OutlinedInput label="Fila de Redirecionamento" />}>
                        <MenuItem value={0}>Nenhuma</MenuItem>
                        {queues.map(q => <MenuItem key={q.id} value={q.id}>{q.name}</MenuItem>)}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField fullWidth label="Tempo p/ Redirecionar (seg)" type="number" value={formData.timeSendQueue} onChange={handleChange('timeSendQueue')} />
                  </Grid>
                </Grid>
              </SubCard>
            )}

            {isWhatsApp && !isMeta && (
              <SubCard title="Importação de Mensagens" sx={{ mt: 2 }}>
                <Stack direction="row" spacing={2} flexWrap="wrap" alignItems="center" sx={{ mb: enableImport ? 2 : 0 }}>
                  <FormControlLabel control={<Switch checked={enableImport} onChange={(e) => setEnableImport(e.target.checked)} color="primary" />} label="Importar mensagens" />
                  {enableImport && (
                    <>
                      <FormControlLabel control={<Checkbox checked={formData.importOldMessagesGroups} onChange={handleChange('importOldMessagesGroups')} size="small" />} label="Incluir grupos" />
                      <FormControlLabel control={<Checkbox checked={formData.closedTicketsPostImported} onChange={handleChange('closedTicketsPostImported')} size="small" />} label="Fechar tickets após importar" />
                    </>
                  )}
                </Stack>
                {enableImport && (
                  <Grid container spacing={gridSpacing}>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <TextField fullWidth label="Data Início" type="datetime-local" value={importDates.old} onChange={(e) => setImportDates(p => ({ ...p, old: e.target.value }))} slotProps={{ inputLabel: { shrink: true } }} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <TextField fullWidth label="Data Fim" type="datetime-local" value={importDates.recent} onChange={(e) => setImportDates(p => ({ ...p, recent: e.target.value }))} slotProps={{ inputLabel: { shrink: true } }} />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <FormControl fullWidth variant="outlined">
                        <InputLabel>Fila p/ Importação</InputLabel>
                        <Select value={formData.queueIdImportMessages || ''} onChange={handleChange('queueIdImportMessages')} input={<OutlinedInput label="Fila p/ Importação" />}>
                          <MenuItem value="">Nenhuma</MenuItem>
                          {queues.map(q => <MenuItem key={q.id} value={q.id}>{q.name}</MenuItem>)}
                        </Select>
                      </FormControl>
                    </Grid>
                  </Grid>
                )}
              </SubCard>
            )}

            {isWebsite && (
              <SubCard title="Configurações do Widget" sx={{ mt: 2 }}>
                <Grid container spacing={gridSpacing}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField fullWidth label="URL do Site" placeholder="https://seusite.com.br" value={formData.websiteUrl} onChange={handleChange('websiteUrl')} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField fullWidth label="Título do Chat" placeholder="Fale Conosco" value={formData.websiteTitle} onChange={handleChange('websiteTitle')} />
                  </Grid>
                  <Grid size={12}>
                    <TextField fullWidth label="Mensagem de Boas-vindas" multiline rows={2} value={formData.websiteGreeting} onChange={handleChange('websiteGreeting')} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField fullWidth label="Cor Principal" type="color" value={formData.websitePrimaryColor} onChange={handleChange('websitePrimaryColor')} slotProps={{ inputLabel: { shrink: true } }} />
                  </Grid>
                </Grid>
              </SubCard>
            )}

            {isWhatsApp && isMeta && (
              <SubCard title="Configuração Meta API" sx={{ mt: 2 }}>
                <Grid container spacing={gridSpacing}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField fullWidth label="Meta App ID" placeholder="developers.facebook.com/apps/" value={formData.metaAppId} onChange={handleChange('metaAppId')} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField fullWidth label="Meta App Secret" type="password" value={formData.metaAppSecret} onChange={handleChange('metaAppSecret')} />
                  </Grid>
                </Grid>
              </SubCard>
            )}
          </TabPanel>

          {/* ===== TAB INTEGRAÇÕES ===== */}
          {!isWebsite && (
            <TabPanel value={tab} index={1}>
              <Stack spacing={gridSpacing}>
                <FormControl fullWidth variant="outlined">
                  <InputLabel>Filas de Atendimento</InputLabel>
                  <Select
                    multiple value={selectedQueues}
                    onChange={(e) => { setSelectedQueues(e.target.value); setFormData(p => ({ ...p, promptId: null })); }}
                    input={<OutlinedInput label="Filas de Atendimento" />}
                    renderValue={(sel) => queues.filter(q => sel.includes(q.id)).map(q => q.name).join(', ')}
                  >
                    {queues.map((q) => (
                      <MenuItem key={q.id} value={q.id}>
                        <Checkbox checked={selectedQueues.includes(q.id)} size="small" />
                        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: q.color, mr: 1, ml: 0.5, display: 'inline-block' }} />
                        <ListItemText primary={q.name} />
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
                <FormControl fullWidth variant="outlined">
                  <InputLabel>Integração</InputLabel>
                  <Select value={formData.integrationId || ''} onChange={handleChange('integrationId')} input={<OutlinedInput label="Integração" />}>
                    <MenuItem value="">Desabilitado</MenuItem>
                    {integrations.map(i => <MenuItem key={i.id} value={i.id}>{i.name}</MenuItem>)}
                  </Select>
                </FormControl>
                <FormControl fullWidth variant="outlined">
                  <InputLabel>Prompt IA</InputLabel>
                  <Select value={formData.promptId || ''} onChange={(e) => { setFormData(p => ({ ...p, promptId: e.target.value })); setSelectedQueues([]); }} input={<OutlinedInput label="Prompt IA" />}>
                    <MenuItem value="">Nenhum</MenuItem>
                    {prompts.map(p => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}
                  </Select>
                </FormControl>
              </Stack>
            </TabPanel>
          )}

          {/* ===== TAB MENSAGENS ===== */}
          {!isWebsite && (
            <TabPanel value={tab} index={2}>
              <Stack spacing={gridSpacing}>
                <TextField fullWidth label="Mensagem de Saudação" multiline rows={3} placeholder="Olá! Seja bem-vindo..." value={formData.greetingMessage} onChange={handleChange('greetingMessage')} />
                <TextField fullWidth label="Mensagem de Despedida" multiline rows={3} placeholder="Obrigado pelo contato..." value={formData.complationMessage} onChange={handleChange('complationMessage')} />
                <TextField fullWidth label="Mensagem Fora do Horário" multiline rows={3} placeholder="No momento estamos fora do horário..." value={formData.outOfHoursMessage} onChange={handleChange('outOfHoursMessage')} />
              </Stack>

              <SubCard title="Férias Coletivas" sx={{ mt: 3 }}>
                <Stack spacing={gridSpacing}>
                  <TextField fullWidth label="Mensagem de Férias Coletivas" multiline rows={3} placeholder="Estamos em recesso..." value={formData.collectiveVacationMessage} onChange={handleChange('collectiveVacationMessage')} />
                  {formData.collectiveVacationMessage && (
                    <Grid container spacing={gridSpacing}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField fullWidth label="Início das Férias" type="date" value={formData.collectiveVacationStart} onChange={handleChange('collectiveVacationStart')} slotProps={{ inputLabel: { shrink: true } }} />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField fullWidth label="Fim das Férias" type="date" value={formData.collectiveVacationEnd} onChange={handleChange('collectiveVacationEnd')} slotProps={{ inputLabel: { shrink: true } }} />
                      </Grid>
                    </Grid>
                  )}
                </Stack>
              </SubCard>
            </TabPanel>
          )}

          {/* ===== TAB CHATBOT ===== */}
          {!isWebsite && (
            <TabPanel value={tab} index={3}>
              <Grid container spacing={gridSpacing}>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField fullWidth label="Tempo Criar Novo Ticket (min)" type="number" value={formData.timeCreateNewTicket} onChange={handleChange('timeCreateNewTicket')} />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField fullWidth label="Máx. Tentativas do Bot" type="number" value={formData.maxUseBotQueues} onChange={handleChange('maxUseBotQueues')} />
                </Grid>
                <Grid size={{ xs: 12, sm: 4 }}>
                  <TextField fullWidth label="Tempo Uso Bot (seg)" value={formData.timeUseBotQueues} onChange={handleChange('timeUseBotQueues')} />
                </Grid>
              </Grid>

              <SubCard title="Expiração de Ticket" sx={{ mt: 3 }}>
                <Grid container spacing={gridSpacing}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField fullWidth label="Expirar Ticket (min)" type="number" placeholder="0 = nunca expira" value={formData.expiresTicket} onChange={handleChange('expiresTicket')} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControl fullWidth variant="outlined">
                      <InputLabel>Quando Expirar</InputLabel>
                      <Select value={formData.whenExpiresTicket || '0'} onChange={handleChange('whenExpiresTicket')} input={<OutlinedInput label="Quando Expirar" />}>
                        <MenuItem value="0">Após última msg do contato</MenuItem>
                        <MenuItem value="1">Após última msg (qualquer)</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={12}>
                    <TextField fullWidth label="Mensagem ao Expirar" multiline rows={2} value={formData.expiresInactiveMessage} onChange={handleChange('expiresInactiveMessage')} />
                  </Grid>
                </Grid>
              </SubCard>

              <SubCard title="Inatividade" sx={{ mt: 2 }}>
                <Grid container spacing={gridSpacing}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField fullWidth label="Tempo de Inatividade (min)" value={formData.timeInactiveMessage} onChange={handleChange('timeInactiveMessage')} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }} />
                  <Grid size={12}>
                    <TextField fullWidth label="Mensagem de Inatividade" multiline rows={2} value={formData.inactiveMessage} onChange={handleChange('inactiveMessage')} />
                  </Grid>
                </Grid>
              </SubCard>
            </TabPanel>
          )}

          {/* ===== TAB FLOWBUILDER ===== */}
          {isWhatsApp && !isWebsite && (
            <TabPanel value={tab} index={4}>
              <SubCard title="Fluxo de Boas-Vindas">
                <Typography variant="caption" color="textSecondary" sx={{ mb: 1.5, display: 'block' }}>Executado quando o cliente envia a primeira mensagem</Typography>
                <FormControl fullWidth variant="outlined">
                  <InputLabel>Fluxo de Boas-Vindas</InputLabel>
                  <Select
                    value={formData.flowIdWelcome ? String(formData.flowIdWelcome) : ''}
                    onChange={(e) => setFormData(p => ({ ...p, flowIdWelcome: e.target.value ? Number(e.target.value) : null }))}
                    input={<OutlinedInput label="Fluxo de Boas-Vindas" />}
                  >
                    <MenuItem value="">Desabilitado</MenuItem>
                    {flows.map(f => <MenuItem key={f.id} value={String(f.id)}>{f.name} {f.active ? '(Ativo)' : '(Desativado)'}</MenuItem>)}
                  </Select>
                </FormControl>
              </SubCard>

              <SubCard title="Fluxo de Segunda Interação" sx={{ mt: 2 }}>
                <Typography variant="caption" color="textSecondary" sx={{ mb: 1.5, display: 'block' }}>Executado quando o cliente já enviou mensagem antes</Typography>
                <FormControl fullWidth variant="outlined">
                  <InputLabel>Fluxo de Segunda Interação</InputLabel>
                  <Select
                    value={formData.flowIdReturning ? String(formData.flowIdReturning) : ''}
                    onChange={(e) => setFormData(p => ({ ...p, flowIdReturning: e.target.value ? Number(e.target.value) : null }))}
                    input={<OutlinedInput label="Fluxo de Segunda Interação" />}
                  >
                    <MenuItem value="">Desabilitado</MenuItem>
                    {flows.map(f => <MenuItem key={f.id} value={String(f.id)}>{f.name} {f.active ? '(Ativo)' : '(Desativado)'}</MenuItem>)}
                  </Select>
                </FormControl>
              </SubCard>
            </TabPanel>
          )}

          {/* ===== TAB AVALIAÇÕES (NPS) ===== */}
          {!isWebsite && (
            <TabPanel value={tab} index={isWhatsApp ? 5 : 4}>
              <Stack spacing={gridSpacing}>
                <TextField fullWidth label="Mensagem de Avaliação" multiline rows={3} placeholder="Como você avalia nosso atendimento?" value={formData.ratingMessage} onChange={handleChange('ratingMessage')} />
                <Grid container spacing={gridSpacing}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField fullWidth label="Máx. Tentativas Bot NPS" type="number" value={formData.maxUseBotQueuesNPS} onChange={handleChange('maxUseBotQueuesNPS')} />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField fullWidth label="Expirar Ticket NPS (min)" value={formData.expiresTicketNPS} onChange={handleChange('expiresTicketNPS')} />
                  </Grid>
                </Grid>
              </Stack>
            </TabPanel>
          )}
        </CardContent>

        <Divider />
        <Stack direction="row" spacing={1.5} justifyContent="flex-end" sx={{ px: 2.5, py: 2 }}>
          <Button onClick={onClose} color="secondary" disabled={loading}>
            Cancelar
          </Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={!formData.name || loading}
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {isEditing ? 'Salvar' : 'Criar'}
          </Button>
        </Stack>
      </MainCard>
    </Modal>
  );
}

ConnectionModal.propTypes = {
  open: PropTypes.bool,
  connection: PropTypes.object,
  onClose: PropTypes.func,
  onSave: PropTypes.func
};
