import { useState, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import CircularProgress from '@mui/material/CircularProgress';
import Grid from '@mui/material/Grid';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import FormControlLabel from '@mui/material/FormControlLabel';
import FormHelperText from '@mui/material/FormHelperText';
import Switch from '@mui/material/Switch';
import Autocomplete from '@mui/material/Autocomplete';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Divider from '@mui/material/Divider';
import Paper from '@mui/material/Paper';
import CloseIcon from '@mui/icons-material/Close';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ScheduleSendIcon from '@mui/icons-material/ScheduleSend';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import { IconUpload, IconTrash, IconFile } from '@tabler/icons-react';
import useAuth from 'hooks/useAuth';
import api from 'services/api';
import { getBackendUrl } from 'config';

function TabPanel({ children, value, index }) {
  return value === index ? <Box sx={{ pt: 2 }}>{children}</Box> : null;
}

export default function ScheduleMessageModal({ open, onClose, ticket, schedule, onSave }) {
  const { user } = useAuth();
  const [tab, setTab] = useState(0);
  const [contacts, setContacts] = useState([]);
  const [whatsapps, setWhatsapps] = useState([]);
  const [queues, setQueues] = useState([]);
  const [allQueues, setAllQueues] = useState([]);
  const [userOptions, setUserOptions] = useState([]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [selectedUser, setSelectedUser] = useState(null);
  const messageInputRef = useRef();
  const fileInputRef = useRef();
  const [attachment, setAttachment] = useState(null);
  const [existingMedia, setExistingMedia] = useState(null); // { mediaPath, mediaName }
  const [isDragging, setIsDragging] = useState(false);

  const [formData, setFormData] = useState({
    body: '', contactId: '', sendAt: '', whatsappId: '', queueId: '',
    openTicket: 'disabled', statusTicket: 'closed', assinar: false,
    intervalo: 1, valorIntervalo: 0, enviarQuantasVezes: 1, tipoDias: 4
  });

  useEffect(() => {
    if (!open) return;
    const now = new Date();
    now.setHours(now.getHours() + 1);
    const defaultSendAt = now.toISOString().slice(0, 16);
    if (schedule) {
      const sendAtDate = schedule.sendAt ? new Date(schedule.sendAt).toISOString().slice(0, 16) : defaultSendAt;
      setFormData({
        body: schedule.body || '', contactId: schedule.contactId || '', sendAt: sendAtDate,
        whatsappId: schedule.whatsappId || '', queueId: schedule.queueId || ticket?.queueId || '',
        openTicket: schedule.openTicket || 'disabled', statusTicket: schedule.statusTicket || 'closed',
        assinar: schedule.assinar || false,
        intervalo: schedule.intervalo || 1, valorIntervalo: schedule.valorIntervalo || 0,
        enviarQuantasVezes: schedule.enviarQuantasVezes || 1, tipoDias: schedule.tipoDias || 4
      });
    } else {
      setFormData({
        body: '', contactId: ticket?.contact?.id || '', sendAt: defaultSendAt,
        whatsappId: '', queueId: ticket?.queueId || '', openTicket: 'disabled',
        statusTicket: 'closed', assinar: false,
        intervalo: 1, valorIntervalo: 0, enviarQuantasVezes: 1, tipoDias: 4
      });
    }
    setErrors({}); setTab(0); setSelectedUser(null); setAttachment(null);
    setExistingMedia(schedule?.mediaPath ? { mediaPath: schedule.mediaPath, mediaName: schedule.mediaName } : null);
    (async () => {
      try {
        const [cRes, wRes, qRes] = await Promise.all([
          api.get('/contacts/list', { params: { companyId: user?.companyId } }),
          api.get('/whatsapp/filter', { params: { session: 0, channel: 'whatsapp' } }),
          api.get('/queue')
        ]);
        const cList = Array.isArray(cRes.data) ? cRes.data.map(c => ({ id: c.id, name: c.name })) : [];
        setContacts(cList);
        const wList = Array.isArray(wRes.data) ? wRes.data : [];
        setWhatsapps(wList);
        if (wList.length === 1) setFormData(prev => ({ ...prev, whatsappId: wList[0].id }));
        const qList = Array.isArray(qRes.data) ? qRes.data : [];
        setQueues(qList); setAllQueues(qList);
      } catch (err) { console.error('Error fetching schedule data:', err); }
    })();
  }, [open, ticket, schedule, user?.companyId]);

  useEffect(() => {
    if (!open) return;
    (async () => {
      try { const { data } = await api.get('/users/'); setUserOptions(data.users || []); }
      catch (err) { console.error('Error fetching users:', err); }
    })();
  }, [open]);

  const set = (name, value) => {
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: null }));
  };
  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    set(name, type === 'checkbox' ? checked : value);
  };

  const validate = () => {
    const e = {};
    if (!formData.body.trim()) e.body = 'Mensagem obrigatória';
    if (!formData.contactId) e.contactId = 'Contato obrigatório';
    if (!formData.sendAt) e.sendAt = 'Data/hora obrigatória';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        body: formData.body, contactId: formData.contactId, sendAt: formData.sendAt,
        whatsappId: formData.whatsappId || null, queueId: formData.queueId || null,
        openTicket: formData.openTicket, statusTicket: formData.statusTicket,
        assinar: formData.assinar, ticketUserId: selectedUser?.id || null,
        intervalo: formData.intervalo, valorIntervalo: formData.valorIntervalo,
        enviarQuantasVezes: formData.enviarQuantasVezes, tipoDias: formData.tipoDias,
        userId: user.id
      };
      let scheduleId = schedule?.id;
      if (onSave) {
        const result = await onSave({ ...payload, id: scheduleId });
        if (result?.id) scheduleId = result.id;
      } else if (scheduleId) {
        await api.put(`/schedules/${scheduleId}`, payload);
      } else {
        const { data } = await api.post('/schedules', payload);
        scheduleId = data?.id;
      }
      if (attachment && scheduleId) {
        const fd = new FormData();
        fd.append('file', attachment);
        await api.post(`/schedules/${scheduleId}/media-upload`, fd);
      }
      onClose();
    } catch (err) { console.error('Error saving schedule:', err); }
    finally { setSaving(false); }
  };

  const selectedContact = contacts.find(c => c.id === formData.contactId) || null;
  const ticketEnabled = formData.openTicket === 'enabled';

  const insertVariable = (variable) => {
    const input = messageInputRef.current;
    if (!input) { set('body', formData.body + variable); return; }
    const start = input.selectionStart || formData.body.length;
    const end = input.selectionEnd || formData.body.length;
    const newBody = formData.body.slice(0, start) + variable + formData.body.slice(end);
    set('body', newBody);
    setTimeout(() => { input.focus(); input.setSelectionRange(start + variable.length, start + variable.length); }, 50);
  };

  const handleFileSelect = () => fileInputRef.current?.click();
  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) { setAttachment(file); setExistingMedia(null); }
    e.target.value = '';
  };
  const handleDragOver = (e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(true); };
  const handleDragLeave = (e) => { e.preventDefault(); e.stopPropagation(); setIsDragging(false); };
  const handleDrop = (e) => {
    e.preventDefault(); e.stopPropagation(); setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    if (file) { setAttachment(file); setExistingMedia(null); }
  };
  const handleRemoveAttachment = async () => {
    if (existingMedia && schedule?.id) {
      try {
        await api.delete(`/schedules/${schedule.id}/media-upload`, {
          data: { companyId: user.companyId, mediaPath: existingMedia.mediaPath }
        });
      } catch (err) { console.error('Error removing media:', err); }
    }
    setAttachment(null); setExistingMedia(null);
  };

  const isImage = (name) => /\.(jpg|jpeg|png|gif|svg|webp)$/i.test(name || '');
  const formatSize = (bytes) => {
    if (!bytes) return '';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  };

  const variables = [
    { label: 'Saudação', value: '{{ms}}' },
    { label: 'Nome', value: '{{name}}' },
    { label: 'Primeiro Nome', value: '{{firstName}}' },
    { label: 'Telefone', value: '{{phoneNumber}}' },
    { label: 'Email', value: '{{email}}' },
    { label: 'Protocolo', value: '{{protocol}}' },
  ];

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle sx={{ pb: 1 }}>
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <CalendarMonthIcon color="primary" />
            <Typography variant="h4">{schedule ? 'Editar Agendamento' : 'Novo Agendamento'}</Typography>
          </Stack>
          <IconButton onClick={onClose} size="small"><CloseIcon /></IconButton>
        </Stack>
      </DialogTitle>

      <Tabs value={tab} onChange={(_, v) => setTab(v)} variant="fullWidth" sx={{ borderBottom: 1, borderColor: 'divider', minHeight: 40, '& .MuiTab-root': { minHeight: 40, py: 1, textTransform: 'none', fontWeight: 500 } }}>
        <Tab label="Mensagem" />
        <Tab label="Configurações" />
        <Tab label="Recorrência" />
      </Tabs>

      <DialogContent sx={{ pt: 2.5, pb: 2 }}>
        {/* ── Aba Mensagem ── */}
        <TabPanel value={tab} index={0}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Autocomplete fullWidth size="small" options={contacts} getOptionLabel={(o) => o.name || ''}
                value={selectedContact}
                onChange={(_, nv) => set('contactId', nv?.id || '')}
                renderInput={(params) => <TextField {...params} label="Contato" error={!!errors.contactId} helperText={errors.contactId} required />}
                renderOption={(props, option) => (<li {...props} key={option.id}><Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}><WhatsAppIcon sx={{ color: '#25d366', fontSize: 18 }} /><span>{option.name}</span></Stack></li>)}
              />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField fullWidth size="small" label="Data e Hora do Envio" name="sendAt" type="datetime-local"
                value={formData.sendAt} onChange={handleChange} error={!!errors.sendAt} helperText={errors.sendAt}
                required slotProps={{ inputLabel: { shrink: true } }} />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField fullWidth label="Mensagem" name="body" value={formData.body} onChange={handleChange}
                inputRef={messageInputRef} error={!!errors.body}
                helperText={errors.body}
                required multiline rows={6} placeholder="Digite a mensagem que será enviada..." />
              <Stack direction="row" spacing={0.75} sx={{ mt: 1, flexWrap: 'wrap', gap: 0.75 }}>
                <Typography variant="caption" color="textSecondary" sx={{ lineHeight: '24px' }}>Variáveis:</Typography>
                {variables.map(v => (
                  <Button key={v.value} size="small" variant="outlined" onClick={() => insertVariable(v.value)}
                    sx={{ minWidth: 0, px: 1, py: 0.25, fontSize: '0.7rem', textTransform: 'none', borderRadius: 1.5, lineHeight: 1.5 }}>
                    {v.label}
                  </Button>
                ))}
              </Stack>
            </Grid>
            {/* Anexo */}
            <Grid size={{ xs: 12 }}>
              {attachment || existingMedia ? (
                <Paper variant="outlined" sx={{ p: 1.5, borderRadius: 2 }}>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                    {(() => {
                      const name = attachment?.name || existingMedia?.mediaName || '';
                      const previewUrl = attachment ? URL.createObjectURL(attachment) : existingMedia?.mediaPath ? `${getBackendUrl()}/public/${existingMedia.mediaPath}` : null;
                      return isImage(name) && previewUrl ? (
                        <Box component="img" src={previewUrl} alt={name} sx={{ width: 48, height: 48, borderRadius: 1, objectFit: 'cover' }} />
                      ) : (
                        <Box sx={{ width: 48, height: 48, borderRadius: 1, bgcolor: 'grey.100', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <IconFile size={24} stroke={1.5} />
                        </Box>
                      );
                    })()}
                    <Stack sx={{ flex: 1, minWidth: 0 }}>
                      <Typography variant="body2" noWrap>{attachment?.name || existingMedia?.mediaName}</Typography>
                      {attachment && <Typography variant="caption" color="textSecondary">{formatSize(attachment.size)}</Typography>}
                    </Stack>
                    <IconButton size="small" color="error" onClick={handleRemoveAttachment}><IconTrash size={18} stroke={1.5} /></IconButton>
                  </Stack>
                </Paper>
              ) : (
                <Paper variant="outlined" onClick={handleFileSelect}
                  onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop}
                  sx={{ p: 2, borderRadius: 2, border: '2px dashed', borderColor: isDragging ? 'primary.main' : 'divider',
                    bgcolor: isDragging ? 'action.hover' : 'transparent', cursor: 'pointer', textAlign: 'center',
                    '&:hover': { borderColor: 'primary.main', bgcolor: 'action.hover' }, transition: 'all 0.2s' }}>
                  <IconUpload size={28} stroke={1.5} style={{ opacity: 0.5 }} />
                  <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
                    {isDragging ? 'Solte o arquivo aqui' : 'Arraste ou clique para anexar um arquivo (imagem, documento, vídeo, áudio)'}
                  </Typography>
                </Paper>
              )}
              <input ref={fileInputRef} type="file" hidden onChange={handleFileChange}
                accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.csv,video/*,audio/*" />
            </Grid>
          </Grid>
        </TabPanel>

        {/* ── Aba Configurações ── */}
        <TabPanel value={tab} index={1}>
          <Stack spacing={2.5}>
            {/* Conexão */}
            <FormControl fullWidth size="small">
              <InputLabel>Conexão WhatsApp</InputLabel>
              <Select name="whatsappId" value={formData.whatsappId} onChange={handleChange} label="Conexão WhatsApp">
                <MenuItem value="">Selecione...</MenuItem>
                {whatsapps.map(w => <MenuItem key={w.id} value={w.id}>{w.name}</MenuItem>)}
              </Select>
            </FormControl>

            <Divider />

            {/* Switches lado a lado */}
            <Stack direction="row" spacing={4}>
              <FormControlLabel
                control={<Switch checked={ticketEnabled} onChange={(e) => set('openTicket', e.target.checked ? 'enabled' : 'disabled')} color="primary" />}
                label={<Typography variant="body2">Abrir Ticket</Typography>}
              />
              <FormControlLabel
                control={<Switch name="assinar" checked={formData.assinar} onChange={handleChange} disabled={!ticketEnabled} color="primary" />}
                label={<Typography variant="body2" color={!ticketEnabled ? 'text.disabled' : 'text.primary'}>Enviar Assinatura</Typography>}
              />
            </Stack>

            {/* Campos do ticket — só habilitados quando Abrir Ticket está ligado */}
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth size="small" disabled={!ticketEnabled}>
                  <InputLabel>Status do Ticket</InputLabel>
                  <Select name="statusTicket" value={formData.statusTicket} onChange={handleChange} label="Status do Ticket">
                    <MenuItem value="closed">Fechado</MenuItem>
                    <MenuItem value="open">Aberto</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Autocomplete fullWidth size="small" options={userOptions}
                  getOptionLabel={(o) => o.name || ''} value={selectedUser}
                  onChange={(_, nv) => {
                    setSelectedUser(nv);
                    if (nv?.queues?.length) { setQueues(nv.queues); if (nv.queues.length === 1) set('queueId', nv.queues[0].id); }
                    else { setQueues(allQueues); set('queueId', ''); }
                  }}
                  disabled={!ticketEnabled}
                  noOptionsText="Nenhum usuário encontrado"
                  renderInput={(params) => <TextField {...params} label="Usuário" />}
                />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth size="small" disabled={!ticketEnabled}>
                  <InputLabel>Fila</InputLabel>
                  <Select name="queueId" value={formData.queueId} onChange={handleChange} label="Fila">
                    <MenuItem value="">Nenhuma</MenuItem>
                    {queues.map(q => <MenuItem key={q.id} value={q.id}>{q.name}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          </Stack>
        </TabPanel>

        {/* ── Aba Recorrência ── */}
        <TabPanel value={tab} index={2}>
          <Stack spacing={2}>
            <Box>
              <Typography variant="body2" color="textSecondary">
                Configure o intervalo de repetição. Deixe o valor em 0 para enviar apenas uma vez.
              </Typography>
            </Box>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 4 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Intervalo</InputLabel>
                  <Select name="intervalo" value={formData.intervalo} onChange={handleChange} label="Intervalo">
                    <MenuItem value={1}>Dias</MenuItem>
                    <MenuItem value={2}>Semanas</MenuItem>
                    <MenuItem value={3}>Meses</MenuItem>
                    <MenuItem value={4}>Minutos</MenuItem>
                  </Select>
                  <FormHelperText>Tipo de intervalo</FormHelperText>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField fullWidth size="small" label="Valor do Intervalo" name="valorIntervalo"
                  value={formData.valorIntervalo} onChange={handleChange}
                  helperText="Ex: 2 = a cada 2 dias" />
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <TextField fullWidth size="small" label="Enviar Quantas Vezes" name="enviarQuantasVezes"
                  value={formData.enviarQuantasVezes} onChange={handleChange}
                  helperText="Quantidade de envios" />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <FormControl fullWidth size="small">
                  <InputLabel>Tipo de Envio</InputLabel>
                  <Select name="tipoDias" value={formData.tipoDias} onChange={handleChange} label="Tipo de Envio">
                    <MenuItem value={4}>Enviar normalmente</MenuItem>
                    <MenuItem value={5}>Enviar antes do dia útil</MenuItem>
                    <MenuItem value={6}>Enviar depois do dia útil</MenuItem>
                  </Select>
                  <FormHelperText>Define como tratar dias não úteis</FormHelperText>
                </FormControl>
              </Grid>
            </Grid>
          </Stack>
        </TabPanel>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 1.5 }}>
        <Button onClick={onClose} color="inherit">Cancelar</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={saving}
          startIcon={saving ? <CircularProgress size={16} /> : <ScheduleSendIcon />}>
          {schedule ? 'Salvar' : 'Agendar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

ScheduleMessageModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticket: PropTypes.object,
  schedule: PropTypes.object,
  onSave: PropTypes.func
};
