import { useEffect, useState, useCallback, useReducer } from 'react';
import PropTypes from 'prop-types';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Paper from '@mui/material/Paper';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Tooltip from '@mui/material/Tooltip';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Grid from '@mui/material/Grid';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import MainCard from 'ui-component/cards/MainCard';
import api from 'services/api';
import useAuth from 'hooks/useAuth';
import ConfirmationModal from '../connections/ConfirmationModal';
import AddCircleOutlineOutlinedIcon from '@mui/icons-material/AddCircleOutlineOutlined';
import EditIcon from '@mui/icons-material/Edit';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import RefreshIcon from '@mui/icons-material/Refresh';
import CloseIcon from '@mui/icons-material/Close';
import QuickreplyIcon from '@mui/icons-material/Quickreply';
import SearchIcon from '@mui/icons-material/Search';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';

const SYSTEM_VARIABLES = [
  { label: 'Nome', value: '{{name}}', description: 'Nome completo do contato' },
  { label: 'Primeiro Nome', value: '{{firstName}}', description: 'Primeiro nome do contato' },
  { label: 'Saudação', value: '{{ms}}', description: 'Bom dia / Boa tarde / Boa noite' },
  { label: 'Atendente', value: '{{userName}}', description: 'Nome do atendente' },
  { label: 'Departamento', value: '{{queue}}', description: 'Nome do departamento' },
  { label: 'Conexão', value: '{{connection}}', description: 'Nome da conexão WhatsApp' },
  { label: 'Protocolo', value: '{{protocol}}', description: 'Número do protocolo' },
  { label: 'Nº Ticket', value: '{{ticket_id}}', description: 'ID do ticket' },
  { label: 'Data', value: '{{date}}', description: 'Data atual (DD-MM-AAAA)' },
  { label: 'Hora', value: '{{hour}}', description: 'Hora atual (HH:MM:SS)' },
  { label: 'Data e Hora', value: '{{data_hora}}', description: 'Data e hora atual' },
  { label: 'Empresa', value: '{{name_company}}', description: 'Nome da empresa' },
];

// QuickReplyModal inline to avoid Vite cache/export issues
function QuickReplyModal({ open, quickReply, onClose, onSave }) {
  const [formData, setFormData] = useState({ shortcut: '', message: '' });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const handleInsertVariable = (variable) => {
    const textarea = document.querySelector('textarea[name="message"]');
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = formData.message;
      const newText = text.substring(0, start) + variable + text.substring(end);
      setFormData((prev) => ({ ...prev, message: newText }));
      // Restore cursor position after the inserted variable
      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(start + variable.length, start + variable.length);
      }, 0);
    } else {
      setFormData((prev) => ({ ...prev, message: prev.message + variable }));
    }
  };

  useEffect(() => {
    if (open) {
      if (quickReply) {
        setFormData({ shortcut: quickReply.shortcode || '', message: quickReply.message || '' });
      } else {
        setFormData({ shortcut: '', message: '' });
      }
      setErrors({});
    }
  }, [open, quickReply]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: null }));
    }
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.shortcut.trim()) {
      newErrors.shortcut = 'Atalho obrigatório';
    }
    if (!formData.message.trim()) {
      newErrors.message = 'Mensagem obrigatória';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await onSave({ ...formData, id: quickReply?.id });
    } catch (err) {
      console.error('Error saving quick reply:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <QuickreplyIcon color="primary" />
            <Typography variant="h4">{quickReply ? 'Editar Resposta Rápida' : 'Nova Resposta Rápida'}</Typography>
          </Box>
          <IconButton onClick={onClose} size="small"><CloseIcon /></IconButton>
        </Box>
      </DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              label="Atalho"
              name="shortcut"
              value={formData.shortcut}
              onChange={handleChange}
              error={!!errors.shortcut}
              helperText={errors.shortcut || 'Digite "/" seguido do atalho para usar no chat'}
              required
              autoFocus
              placeholder="ex: saudacao, preco, horario"
              slotProps={{
                input: {
                  startAdornment: <InputAdornment position="start">/</InputAdornment>,
                }
              }}
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <TextField
              fullWidth
              label="Mensagem"
              name="message"
              value={formData.message}
              onChange={handleChange}
              error={!!errors.message}
              helperText={errors.message}
              required
              multiline
              rows={6}
              placeholder="Digite a mensagem que será enviada..."
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <Typography variant="subtitle2" sx={{ mb: 1, color: 'text.secondary' }}>
              Variáveis disponíveis
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.75 }}>
              {SYSTEM_VARIABLES.map((v) => (
                <Tooltip key={v.value} title={v.description} arrow placement="top">
                  <Chip
                    label={v.label}
                    size="small"
                    variant="outlined"
                    onClick={() => handleInsertVariable(v.value)}
                    sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'primary.main', color: 'primary.contrastText', borderColor: 'primary.main' } }}
                  />
                </Tooltip>
              ))}
            </Box>
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">Cancelar</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={saving} startIcon={saving ? <CircularProgress size={16} /> : null}>
          {quickReply ? 'Salvar' : 'Criar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

QuickReplyModal.propTypes = {
  open: PropTypes.bool.isRequired,
  quickReply: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
};

// Reducer for quick replies state management
const reducer = (state, action) => {
  switch (action.type) {
    case 'LOAD_QUICK_REPLIES':
      return action.payload;
    case 'UPDATE_QUICK_REPLY': {
      const quickReply = action.payload;
      const index = state.findIndex((qr) => qr.id === quickReply.id);
      if (index !== -1) {
        const newState = [...state];
        newState[index] = quickReply;
        return newState;
      }
      return [quickReply, ...state];
    }
    case 'DELETE_QUICK_REPLY':
      return state.filter((qr) => qr.id !== action.payload);
    default:
      return state;
  }
};

export default function QuickRepliesPage() {
  const { user, socket } = useAuth();
  const [quickReplies, dispatch] = useReducer(reducer, []);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [selectedQuickReply, setSelectedQuickReply] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [copySuccess, setCopySuccess] = useState(null);

  const fetchQuickReplies = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/quick-messages');
      dispatch({ type: 'LOAD_QUICK_REPLIES', payload: data?.quickMessages || data?.records || data || [] });
    } catch (err) {
      console.error('Error fetching quick replies:', err);
      setError(err.response?.data?.error || 'Erro ao carregar respostas rápidas');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQuickReplies();
  }, [fetchQuickReplies]);

  useEffect(() => {
    if (!socket || !user?.companyId) return;
    const handleQuickReplyEvent = (data) => {
      if (data.action === 'update' || data.action === 'create') {
        dispatch({ type: 'UPDATE_QUICK_REPLY', payload: data.quickMessage || data.record });
      }
      if (data.action === 'delete') {
        dispatch({ type: 'DELETE_QUICK_REPLY', payload: data.quickMessageId || data.id });
      }
    };
    socket.on(`company-${user.companyId}-quickmessage`, handleQuickReplyEvent);
    return () => {
      socket.off(`company-${user.companyId}-quickmessage`, handleQuickReplyEvent);
    };
  }, [socket, user?.companyId]);

  const handleOpenModal = () => { setSelectedQuickReply(null); setModalOpen(true); };
  const handleEditQuickReply = (qr) => { setSelectedQuickReply(qr); setModalOpen(true); };
  const handleCloseModal = () => { setModalOpen(false); setSelectedQuickReply(null); };

  const handleSaveQuickReply = async (data) => {
    try {
      const payload = { shortcode: data.shortcut, message: data.message };
      if (data.id) {
        await api.put(`/quick-messages/${data.id}`, payload);
      } else {
        await api.post('/quick-messages', payload);
      }
      fetchQuickReplies();
      handleCloseModal();
    } catch (err) {
      console.error('Error saving quick reply:', err);
      throw err;
    }
  };

  const handleDeleteClick = (qr) => { setSelectedQuickReply(qr); setConfirmModalOpen(true); };

  const handleConfirmDelete = async () => {
    if (selectedQuickReply) {
      try {
        await api.delete(`/quick-messages/${selectedQuickReply.id}`);
        fetchQuickReplies();
      } catch (err) {
        console.error('Error deleting quick reply:', err);
      }
    }
    setConfirmModalOpen(false);
    setSelectedQuickReply(null);
  };

  const handleCopyMessage = (message) => {
    navigator.clipboard.writeText(message);
    setCopySuccess(message);
    setTimeout(() => setCopySuccess(null), 2000);
  };

  const truncateMessage = (message, maxLength = 80) => {
    if (message.length <= maxLength) return message;
    return message.substring(0, maxLength) + '...';
  };

  const filteredQuickReplies = quickReplies.filter((qr) =>
    qr.shortcode?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    qr.message?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <MainCard
      title={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <QuickreplyIcon />
          <Typography variant="h3">Respostas Rápidas</Typography>
          <Chip label={quickReplies.length} size="small" color="primary" />
        </Box>
      }
      secondary={
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={fetchQuickReplies} size="small">Atualizar</Button>
          <Button variant="contained" startIcon={<AddCircleOutlineOutlinedIcon />} onClick={handleOpenModal}>Nova Resposta</Button>
        </Box>
      }
    >
      {/* Search Bar */}
      <Box sx={{ mb: 2 }}>
        <TextField
          fullWidth
          size="small"
          placeholder="Buscar por atalho ou mensagem..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          slotProps={{
            input: {
              startAdornment: <InputAdornment position="start"><SearchIcon color="action" /></InputAdornment>,
            }
          }}
        />
      </Box>

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>
      ) : error ? (
        <Box sx={{ py: 2 }}>
          <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
          <Box sx={{ textAlign: 'center' }}>
            <Button variant="outlined" startIcon={<RefreshIcon />} onClick={fetchQuickReplies}>Tentar Novamente</Button>
          </Box>
        </Box>
      ) : filteredQuickReplies.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <QuickreplyIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
          <Typography color="textSecondary">
            {searchTerm ? 'Nenhuma resposta rápida encontrada' : 'Nenhuma resposta rápida configurada'}
          </Typography>
          {!searchTerm && (
            <Button variant="contained" startIcon={<AddCircleOutlineOutlinedIcon />} onClick={handleOpenModal} sx={{ mt: 2 }}>
              Adicionar Resposta Rápida
            </Button>
          )}
        </Box>
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell align="center" sx={{ width: 60 }}>ID</TableCell>
                <TableCell sx={{ width: 150 }}>Atalho</TableCell>
                <TableCell>Mensagem</TableCell>
                <TableCell align="center" sx={{ width: 120 }}>Ações</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {filteredQuickReplies.map((qr) => (
                <TableRow key={qr.id} hover>
                  <TableCell align="center">{qr.id}</TableCell>
                  <TableCell>
                    <Chip
                      label={`/${qr.shortcode}`}
                      size="small"
                      color="primary"
                      variant="outlined"
                      sx={{ fontFamily: 'monospace', fontWeight: 600 }}
                    />
                  </TableCell>
                  <TableCell>
                    <Tooltip title={qr.message} placement="top-start">
                      <Typography variant="body2" sx={{ cursor: 'default' }}>
                        {truncateMessage(qr.message)}
                      </Typography>
                    </Tooltip>
                  </TableCell>
                  <TableCell align="center">
                    <Tooltip title={copySuccess === qr.message ? 'Copiado!' : 'Copiar mensagem'}>
                      <IconButton size="small" onClick={() => handleCopyMessage(qr.message)} color={copySuccess === qr.message ? 'success' : 'default'}>
                        <ContentCopyIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Editar">
                      <IconButton size="small" onClick={() => handleEditQuickReply(qr)} color="primary">
                        <EditIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    <Tooltip title="Excluir">
                      <IconButton size="small" onClick={() => handleDeleteClick(qr)} color="error">
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </Tooltip>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      <QuickReplyModal open={modalOpen} quickReply={selectedQuickReply} onClose={handleCloseModal} onSave={handleSaveQuickReply} />
      <ConfirmationModal
        open={confirmModalOpen}
        title="Excluir Resposta Rápida"
        message={`Tem certeza que deseja excluir a resposta rápida "/${selectedQuickReply?.shortcode}"?`}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </MainCard>
  );
}
