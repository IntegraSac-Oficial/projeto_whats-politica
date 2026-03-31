import { useEffect, useState, useCallback, useReducer } from 'react';
import { useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';

// material-ui
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Tab from '@mui/material/Tab';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import { visuallyHidden } from '@mui/utils';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import api from 'services/api';
import useHelpChatAuth from 'hooks/useHelpChatAuth';
import ConfirmationModal from '../connections/ConfirmationModal';

// icons
import { IconX, IconSend } from '@tabler/icons-react';
import AddIcon from '@mui/icons-material/AddTwoTone';
import SearchIcon from '@mui/icons-material/SearchTwoTone';
import EditTwoToneIcon from '@mui/icons-material/EditTwoTone';
import DeleteTwoToneIcon from '@mui/icons-material/DeleteTwoTone';
import PlayArrowTwoToneIcon from '@mui/icons-material/PlayArrowTwoTone';
import PauseTwoToneIcon from '@mui/icons-material/PauseTwoTone';
import StopTwoToneIcon from '@mui/icons-material/StopTwoTone';
import DescriptionTwoToneIcon from '@mui/icons-material/DescriptionTwoTone';
import DownloadTwoToneIcon from '@mui/icons-material/DownloadTwoTone';
import SettingsTwoToneIcon from '@mui/icons-material/SettingsTwoTone';

// ==============================|| HELPERS ||============================== //

const formatStatus = (status) => {
  const map = { INATIVA: { label: 'Inativa', color: 'default' }, PROGRAMADA: { label: 'Programada', color: 'info' }, EM_ANDAMENTO: { label: 'Em Andamento', color: 'warning' }, CANCELADA: { label: 'Cancelada', color: 'error' }, FINALIZADA: { label: 'Finalizada', color: 'success' } };
  return map[status] || { label: status, color: 'default' };
};

const formatDateTime = (dateString) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

function descendingComparator(a, b, orderBy) {
  if (b[orderBy] < a[orderBy]) return -1;
  if (b[orderBy] > a[orderBy]) return 1;
  return 0;
}
const getComparator = (order, orderBy) =>
  order === 'desc' ? (a, b) => descendingComparator(a, b, orderBy) : (a, b) => -descendingComparator(a, b, orderBy);
function stableSort(array, comparator) {
  const stabilized = array.map((el, i) => [el, i]);
  stabilized.sort((a, b) => { const o = comparator(a[0], b[0]); return o !== 0 ? o : a[1] - b[1]; });
  return stabilized.map((el) => el[0]);
}

// ==============================|| TABLE HEAD ||============================== //

const headCells = [
  { id: 'name', label: 'Nome', align: 'left' },
  { id: 'status', label: 'Status', align: 'center' },
  { id: 'contactListId', label: 'Lista de Contatos', align: 'left', disableSorting: true },
  { id: 'whatsappId', label: 'WhatsApp', align: 'left', disableSorting: true },
  { id: 'scheduledAt', label: 'Agendamento', align: 'center' },
  { id: 'confirmation', label: 'Confirmação', align: 'center', disableSorting: true },
];

const CampaignsTableHead = ({ order, orderBy, onRequestSort }) => {
  const createSortHandler = (property) => (event) => onRequestSort(event, property);
  return (
    <TableHead>
      <TableRow>
        {headCells.map((h) => (
          <TableCell key={h.id} align={h.align} sortDirection={orderBy === h.id ? order : false}>
            {h.disableSorting ? h.label : (
              <TableSortLabel active={orderBy === h.id} direction={orderBy === h.id ? order : 'asc'} onClick={createSortHandler(h.id)}>
                {h.label}
                {orderBy === h.id ? <Box component="span" sx={visuallyHidden}>{order === 'desc' ? 'sorted descending' : 'sorted ascending'}</Box> : null}
              </TableSortLabel>
            )}
          </TableCell>
        ))}
        <TableCell align="center" sx={{ pr: 3, width: 250 }}>Ações</TableCell>
      </TableRow>
    </TableHead>
  );
};
CampaignsTableHead.propTypes = { order: PropTypes.string.isRequired, orderBy: PropTypes.string.isRequired, onRequestSort: PropTypes.func.isRequired };

// ==============================|| CAMPAIGN MODAL ||============================== //

function CampaignModal({ open, campaign, onClose, onSave, whatsapps, contactLists, tags }) {
  const [tab, setTab] = useState(0);
  const [formData, setFormData] = useState({
    name: '', status: 'INATIVA', channel: 'whatsapp', emailSubject: '',
    whatsappId: '', contactListId: '', tagListId: '', scheduledAt: '',
    message1: '', message2: '', message3: '', message4: '', message5: '',
    confirmation: false, confirmationMessage1: '', confirmationMessage2: '', confirmationMessage3: '',
    confirmationTimeoutHours: '', statusTicket: 'closed', openTicket: 'disabled'
  });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [smtpEnabled, setSmtpEnabled] = useState(false);
  const { user } = useHelpChatAuth();

  useEffect(() => {
    if (open) {
      // Fetch company SMTP settings
      if (user?.companyId) {
        api.get(`/companySettings/${user.companyId}`).then(({ data }) => {
          const settings = Array.isArray(data) ? data : [];
          const smtpEnabledSetting = settings.find((s) => s.key === 'smtpEnabled');
          setSmtpEnabled(smtpEnabledSetting?.value === 'true');
        }).catch(() => setSmtpEnabled(false));
      }

      if (campaign) {
        setFormData({
          name: campaign.name || '', status: campaign.status || 'INATIVA',
          channel: campaign.channel || 'whatsapp', emailSubject: campaign.emailSubject || '',
          whatsappId: campaign.whatsappId || '', contactListId: campaign.contactListId || '',
          tagListId: campaign.tagListId || '',
          scheduledAt: campaign.scheduledAt ? new Date(campaign.scheduledAt).toISOString().slice(0, 16) : '',
          message1: campaign.message1 || '', message2: campaign.message2 || '', message3: campaign.message3 || '',
          message4: campaign.message4 || '', message5: campaign.message5 || '',
          confirmation: campaign.confirmation || false,
          confirmationMessage1: campaign.confirmationMessage1 || '', confirmationMessage2: campaign.confirmationMessage2 || '',
          confirmationMessage3: campaign.confirmationMessage3 || '',
          confirmationTimeoutHours: campaign.confirmationTimeoutHours || '',
          statusTicket: campaign.statusTicket || 'closed', openTicket: campaign.openTicket || 'disabled'
        });
      } else {
        setFormData({
          name: '', status: 'INATIVA', channel: 'whatsapp', emailSubject: '',
          whatsappId: '', contactListId: '', tagListId: '', scheduledAt: '',
          message1: '', message2: '', message3: '', message4: '', message5: '',
          confirmation: false, confirmationMessage1: '', confirmationMessage2: '', confirmationMessage3: '',
          confirmationTimeoutHours: '', statusTicket: 'closed', openTicket: 'disabled'
        });
      }
      setErrors({});
      setTab(0);
    }
  }, [open, campaign]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Nome obrigatório';
    if (formData.channel === 'whatsapp' && !formData.whatsappId) newErrors.whatsappId = 'Conexão obrigatória';
    if (formData.channel === 'email' && !formData.emailSubject.trim()) newErrors.emailSubject = 'Assunto obrigatório para campanha de email';
    if (formData.channel === 'email' && !smtpEnabled) newErrors.channel = 'SMTP não está configurado. Ative o SMTP nas configurações da empresa.';
    if (!formData.message1.trim()) newErrors.message1 = 'Mensagem obrigatória';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const d = { ...formData };
      d.scheduledAt = d.scheduledAt ? new Date(d.scheduledAt).toISOString() : null;
      if (!d.contactListId) d.contactListId = null;
      if (!d.tagListId) d.tagListId = null;
      if (!d.confirmationTimeoutHours) d.confirmationTimeoutHours = null;
      await onSave({ ...d, id: campaign?.id });
    } catch (err) { console.error('Error saving campaign:', err); } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h4">{campaign ? 'Editar Campanha' : 'Nova Campanha'}</Typography>
          <IconButton onClick={onClose} size="small"><IconX size={18} /></IconButton>
        </Box>
      </DialogTitle>
      <DialogContent dividers>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
          <Tab label="Configurações" />
          <Tab label="Mensagens" />
          {formData.confirmation && <Tab label="Confirmação" />}
        </Tabs>

        {tab === 0 && (
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField fullWidth label="Nome da Campanha" name="name" value={formData.name} onChange={handleChange} error={!!errors.name} helperText={errors.name} required />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Canal de Envio</InputLabel>
                <Select name="channel" value={formData.channel} label="Canal de Envio" onChange={handleChange}>
                  <MenuItem value="whatsapp">WhatsApp</MenuItem>
                  <MenuItem value="email">Email</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            {formData.channel === 'email' && !smtpEnabled && (
              <Grid size={12}>
                <Alert severity="warning">SMTP não está configurado para esta empresa. Ative o SMTP nas configurações antes de criar uma campanha de email.</Alert>
              </Grid>
            )}
            {formData.channel === 'email' && (
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField fullWidth label="Assunto do Email" name="emailSubject" value={formData.emailSubject} onChange={handleChange} error={!!errors.emailSubject} helperText={errors.emailSubject} required />
              </Grid>
            )}
            {formData.channel === 'whatsapp' && (
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth required error={!!errors.whatsappId}>
                  <InputLabel>Conexão WhatsApp</InputLabel>
                  <Select name="whatsappId" value={formData.whatsappId} label="Conexão WhatsApp" onChange={handleChange}>
                    {whatsapps.map((w) => <MenuItem key={w.id} value={w.id}>{w.name}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
            )}
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Lista de Contatos</InputLabel>
                <Select name="contactListId" value={formData.contactListId} label="Lista de Contatos" onChange={handleChange}>
                  <MenuItem value="">Nenhuma</MenuItem>
                  {contactLists.map((cl) => <MenuItem key={cl.id} value={cl.id}>{cl.name}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Tag (Contatos)</InputLabel>
                <Select name="tagListId" value={formData.tagListId} label="Tag (Contatos)" onChange={handleChange}>
                  <MenuItem value="">Nenhuma</MenuItem>
                  {tags.map((t) => <MenuItem key={t.id} value={t.id}>{t.name}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <TextField fullWidth label="Agendamento" name="scheduledAt" type="datetime-local" value={formData.scheduledAt} onChange={handleChange} slotProps={{ inputLabel: { shrink: true } }} />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <FormControl fullWidth>
                <InputLabel>Status do Ticket</InputLabel>
                <Select name="statusTicket" value={formData.statusTicket} label="Status do Ticket" onChange={handleChange}>
                  <MenuItem value="closed">Fechado</MenuItem>
                  <MenuItem value="open">Aberto</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid size={12}>
              <FormControlLabel control={<Switch checked={formData.confirmation} onChange={handleChange} name="confirmation" />} label="Habilitar confirmação de recebimento" />
            </Grid>
            {formData.confirmation && (
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField fullWidth label="Timeout de Confirmação (horas)" name="confirmationTimeoutHours" type="number" value={formData.confirmationTimeoutHours} onChange={handleChange} />
              </Grid>
            )}
          </Grid>
        )}

        {tab === 1 && (
          <Grid container spacing={2}>
            <Grid size={12}>
              <Typography variant="caption" color="textSecondary">Variáveis: {'{nome}'}, {'{numero}'}, {'{email}'}</Typography>
              <Divider sx={{ mt: 1, mb: 2 }} />
            </Grid>
            <Grid size={12}><TextField fullWidth label="Mensagem 1 (Principal)" name="message1" value={formData.message1} onChange={handleChange} multiline rows={4} error={!!errors.message1} helperText={errors.message1} required /></Grid>
            <Grid size={12}><TextField fullWidth label="Mensagem 2 (Alternativa)" name="message2" value={formData.message2} onChange={handleChange} multiline rows={3} /></Grid>
            <Grid size={12}><TextField fullWidth label="Mensagem 3 (Alternativa)" name="message3" value={formData.message3} onChange={handleChange} multiline rows={3} /></Grid>
          </Grid>
        )}

        {tab === 2 && formData.confirmation && (
          <Grid container spacing={2}>
            <Grid size={12}><TextField fullWidth label="Mensagem de Confirmação 1" name="confirmationMessage1" value={formData.confirmationMessage1} onChange={handleChange} multiline rows={3} /></Grid>
            <Grid size={12}><TextField fullWidth label="Mensagem de Confirmação 2" name="confirmationMessage2" value={formData.confirmationMessage2} onChange={handleChange} multiline rows={3} /></Grid>
            <Grid size={12}><TextField fullWidth label="Mensagem de Confirmação 3" name="confirmationMessage3" value={formData.confirmationMessage3} onChange={handleChange} multiline rows={3} /></Grid>
          </Grid>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">Cancelar</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={saving} startIcon={saving ? <CircularProgress size={16} /> : <IconSend size={18} />}>
          {campaign ? 'Salvar' : 'Criar Campanha'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
CampaignModal.propTypes = { open: PropTypes.bool.isRequired, campaign: PropTypes.object, onClose: PropTypes.func.isRequired, onSave: PropTypes.func.isRequired, whatsapps: PropTypes.array.isRequired, contactLists: PropTypes.array.isRequired, tags: PropTypes.array.isRequired };

// ==============================|| REDUCER ||============================== //

const reducer = (state, action) => {
  switch (action.type) {
    case 'LOAD': return action.payload;
    case 'ADD': { const n = action.payload.filter((c) => !state.find((s) => s.id === c.id)); return [...state, ...n]; }
    case 'UPDATE': { const i = state.findIndex((c) => c.id === action.payload.id); if (i !== -1) { const s = [...state]; s[i] = { ...s[i], ...action.payload }; return s; } return [action.payload, ...state]; }
    case 'DELETE': return state.filter((c) => c.id !== action.payload);
    case 'RESET': return [];
    default: return state;
  }
};

// ==============================|| HELPCHAT CAMPAIGNS ||============================== //

export default function HelpChatCampaigns() {
  const navigate = useNavigate();
  const { user, socket } = useHelpChatAuth();

  const [campaigns, dispatch] = useReducer(reducer, []);
  const [filteredCampaigns, setFilteredCampaigns] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('name');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Modal states
  const [campaignModalOpen, setCampaignModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState(null);

  // Form data
  const [whatsapps, setWhatsapps] = useState([]);
  const [contactLists, setContactLists] = useState([]);
  const [tags, setTags] = useState([]);

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/campaigns/', { params: { searchParam: '', pageNumber: 1 } });
      dispatch({ type: 'LOAD', payload: data.records || [] });
    } catch (err) { console.error('Error fetching campaigns:', err); } finally { setLoading(false); }
  }, []);

  const fetchFormData = useCallback(async () => {
    try {
      const [wRes, clRes, tRes] = await Promise.all([
        api.get('/whatsapp'), api.get('/contact-lists/list'), api.get('/tags/list', { params: { kanban: 0 } })
      ]);
      setWhatsapps(wRes.data || []);
      setContactLists(clRes.data || []);
      setTags((tRes.data || []).filter((t) => t.contacts?.length > 0).map((t) => ({ id: t.id, name: `${t.name} (${t.contacts.length})` })));
    } catch (err) { console.error('Error fetching form data:', err); }
  }, []);

  useEffect(() => { fetchCampaigns(); fetchFormData(); }, [fetchCampaigns, fetchFormData]);

  // Filter
  useEffect(() => {
    if (search) {
      const v = search.toLowerCase();
      setFilteredCampaigns(campaigns.filter((c) => c.name?.toLowerCase().includes(v)));
    } else {
      setFilteredCampaigns(campaigns);
    }
  }, [campaigns, search]);

  // Socket
  useEffect(() => {
    if (!socket || !user?.companyId) return;
    const handler = (data) => {
      if (data.action === 'update' || data.action === 'create') dispatch({ type: 'UPDATE', payload: data.record });
      if (data.action === 'delete') dispatch({ type: 'DELETE', payload: +data.id });
    };
    socket.on(`company-${user.companyId}-campaign`, handler);
    return () => { socket.off(`company-${user.companyId}-campaign`, handler); };
  }, [socket, user?.companyId]);

  const handleSearch = (e) => { setSearch(e?.target.value || ''); setPage(0); };
  const handleRequestSort = (_, property) => { const isAsc = orderBy === property && order === 'asc'; setOrder(isAsc ? 'desc' : 'asc'); setOrderBy(property); };
  const handleChangePage = (_, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); };

  const handleOpenModal = () => { setSelectedCampaign(null); setCampaignModalOpen(true); };
  const handleEditCampaign = async (campaign) => {
    try { const { data } = await api.get(`/campaigns/${campaign.id}/detailed`); setSelectedCampaign(data); } catch { setSelectedCampaign(campaign); }
    setCampaignModalOpen(true);
  };
  const handleCloseModal = () => { setCampaignModalOpen(false); setSelectedCampaign(null); };

  const handleSaveCampaign = async (data) => {
    try {
      if (data.id) { await api.put(`/campaigns/${data.id}`, data); } else { await api.post('/campaigns', data); }
      fetchCampaigns();
      handleCloseModal();
    } catch (err) { console.error('Error saving campaign:', err); throw err; }
  };

  const handleDeleteClick = (c) => { setSelectedCampaign(c); setConfirmModalOpen(true); };
  const handleConfirmDelete = async () => {
    if (selectedCampaign) { try { await api.delete(`/campaigns/${selectedCampaign.id}`); fetchCampaigns(); } catch (err) { console.error(err); } }
    setConfirmModalOpen(false); setSelectedCampaign(null);
  };

  const handleCancelCampaign = async (c) => { try { await api.post(`/campaigns/${c.id}/cancel`); fetchCampaigns(); } catch (err) { console.error(err); } };
  const handleRestartCampaign = async (c) => { try { await api.post(`/campaigns/${c.id}/restart`); fetchCampaigns(); } catch (err) { console.error(err); } };
  const handleStopCampaign = async (c) => { try { await api.post(`/campaigns/${c.id}/stop`); fetchCampaigns(); } catch (err) { console.error(err); } };
  const handleViewReport = (c) => { navigate(`/helpchat/campaign/${c.id}/report`); };
  const handleExportReport = async (c) => {
    try {
      const response = await api.get(`/campaigns/${c.id}/export`, { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a'); link.href = url; link.setAttribute('download', `campanha_${c.name}_${c.id}.csv`);
      document.body.appendChild(link); link.click(); link.remove();
    } catch (err) { console.error(err); }
  };

  if (user?.profile !== 'admin') {
    return <MainCard title="Acesso Negado"><Typography>Você não tem permissão para acessar esta página.</Typography></MainCard>;
  }

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>;

  return (
    <>
      <MainCard
        content={false}
        title={`Campanhas (${filteredCampaigns.length})`}
        secondary={
          <Stack direction="row" spacing={1}>
            <Button variant="outlined" size="small" startIcon={<SettingsTwoToneIcon />} onClick={() => navigate('/helpchat/campaigns-config')}>
              Configurações
            </Button>
            <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={handleOpenModal}>
              Nova Campanha
            </Button>
          </Stack>
        }
      >
        <CardContent>
          <Grid container spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                onChange={handleSearch} placeholder="Buscar campanha..." value={search} size="small"
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } }}
              />
            </Grid>
          </Grid>
        </CardContent>

        <TableContainer>
          <Table sx={{ minWidth: 750 }}>
            <CampaignsTableHead order={order} orderBy={orderBy} onRequestSort={handleRequestSort} />
            <TableBody>
              {stableSort(filteredCampaigns, getComparator(order, orderBy))
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((c) => {
                  const status = formatStatus(c.status);
                  return (
                    <TableRow hover key={c.id}>
                      <TableCell><Typography variant="subtitle2">{c.name}</Typography></TableCell>
                      <TableCell align="center"><Chip label={status.label} color={status.color} size="small" /></TableCell>
                      <TableCell>{c.contactList?.name || '-'}</TableCell>
                      <TableCell>{c.whatsapp?.name || '-'}</TableCell>
                      <TableCell align="center"><Typography variant="caption">{formatDateTime(c.scheduledAt)}</Typography></TableCell>
                      <TableCell align="center">
                        <Chip label={c.confirmation ? 'Sim' : 'Não'} color={c.confirmation ? 'success' : 'default'} size="small" variant="outlined" />
                      </TableCell>
                      <TableCell align="center" sx={{ pr: 3, whiteSpace: 'nowrap' }}>
                        {c.status === 'EM_ANDAMENTO' && (
                          <>
                            <Tooltip title="Pausar"><IconButton color="warning" size="large" onClick={() => handleCancelCampaign(c)}><PauseTwoToneIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>
                            <Tooltip title="Parar"><IconButton color="error" size="large" onClick={() => handleStopCampaign(c)}><StopTwoToneIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>
                          </>
                        )}
                        {c.status === 'CANCELADA' && (
                          <Tooltip title="Reiniciar"><IconButton color="success" size="large" onClick={() => handleRestartCampaign(c)}><PlayArrowTwoToneIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>
                        )}
                        <Tooltip title="Relatório"><IconButton color="info" size="large" onClick={() => handleViewReport(c)}><DescriptionTwoToneIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>
                        <Tooltip title="Exportar"><IconButton size="large" onClick={() => handleExportReport(c)}><DownloadTwoToneIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>
                        <Tooltip title="Editar"><IconButton color="primary" size="large" onClick={() => handleEditCampaign(c)}><EditTwoToneIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>
                        <Tooltip title="Excluir"><IconButton color="error" size="large" onClick={() => handleDeleteClick(c)}><DeleteTwoToneIcon sx={{ fontSize: '1.3rem' }} /></IconButton></Tooltip>
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={filteredCampaigns.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          labelRowsPerPage="Linhas por página:"
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
        />
      </MainCard>

      <CampaignModal open={campaignModalOpen} campaign={selectedCampaign} onClose={handleCloseModal} onSave={handleSaveCampaign} whatsapps={whatsapps} contactLists={contactLists} tags={tags} />
      <ConfirmationModal open={confirmModalOpen} title="Excluir Campanha" message={`Tem certeza que deseja excluir a campanha "${selectedCampaign?.name}"?`} onClose={() => setConfirmModalOpen(false)} onConfirm={handleConfirmDelete} />
    </>
  );
}
