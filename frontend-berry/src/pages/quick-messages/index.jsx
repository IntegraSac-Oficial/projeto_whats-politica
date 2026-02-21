import { useState, useEffect, useReducer, useCallback } from 'react';

// MUI
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Paper from '@mui/material/Paper';
import IconButton from '@mui/material/IconButton';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import InputAdornment from '@mui/material/InputAdornment';
import Typography from '@mui/material/Typography';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import Chip from '@mui/material/Chip';
import Skeleton from '@mui/material/Skeleton';

// Icons
import { IconSearch, IconEdit, IconTrash, IconPlus, IconPaperclip, IconCheck } from '@tabler/icons-react';

// Project imports
import MainCard from 'components/cards/MainCard';
import api from 'services/api';

// Reducer
const reducer = (state, action) => {
  switch (action.type) {
    case 'LOAD_MESSAGES':
      return action.payload;
    case 'ADD_MESSAGE':
      return [action.payload, ...state];
    case 'UPDATE_MESSAGE': {
      const index = state.findIndex((m) => m.id === action.payload.id);
      if (index !== -1) {
        const newState = [...state];
        newState[index] = action.payload;
        return newState;
      }
      return [action.payload, ...state];
    }
    case 'DELETE_MESSAGE':
      return state.filter((m) => m.id !== action.payload);
    default:
      return state;
  }
};

// Quick Message Modal
function QuickMessageModal({ open, onClose, message, onSave }) {
  const [formData, setFormData] = useState({ shortcode: '', message: '', geral: false });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (message) {
      setFormData({ shortcode: message.shortcode || '', message: message.message || '', geral: message.geral || false });
    } else {
      setFormData({ shortcode: '', message: '', geral: false });
    }
  }, [message, open]);

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    setFormData({ ...formData, [name]: type === 'checkbox' ? checked : value });
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      if (message) {
        const { data } = await api.put(`/quick-messages/${message.id}`, formData);
        onSave(data, 'update');
      } else {
        const { data } = await api.post('/quick-messages', formData);
        onSave(data, 'create');
      }
      onClose();
    } catch (err) {
      console.error('Erro:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{message ? 'Editar Resposta Rápida' : 'Nova Resposta Rápida'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField label="Atalho" name="shortcode" value={formData.shortcode} onChange={handleChange} fullWidth required helperText="Use / seguido do atalho" />
          <TextField label="Mensagem" name="message" value={formData.message} onChange={handleChange} fullWidth required multiline rows={4} />
          <FormControlLabel control={<Switch name="geral" checked={formData.geral} onChange={handleChange} />} label="Disponível para todos" />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={loading}>{loading ? <CircularProgress size={20} /> : 'Salvar'}</Button>
      </DialogActions>
    </Dialog>
  );
}

// Confirm Delete Modal
function ConfirmDeleteModal({ open, onClose, onConfirm, shortcode }) {
  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>Confirmar Exclusão</DialogTitle>
      <DialogContent><Typography>Excluir /{shortcode}?</Typography></DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button onClick={onConfirm} color="error" variant="contained">Excluir</Button>
      </DialogActions>
    </Dialog>
  );
}

// Main Page
export default function QuickMessages() {
  const [messages, dispatch] = useReducer(reducer, []);
  const [loading, setLoading] = useState(true);
  const [searchParam, setSearchParam] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState(null);

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/quick-messages', { params: { searchParam } });
      dispatch({ type: 'LOAD_MESSAGES', payload: data.records || data });
    } catch (err) {
      console.error('Erro:', err);
    } finally {
      setLoading(false);
    }
  }, [searchParam]);

  useEffect(() => { fetchMessages(); }, [fetchMessages]);

  const handleOpenModal = (msg = null) => { setSelectedMessage(msg); setModalOpen(true); };
  const handleCloseModal = () => { setSelectedMessage(null); setModalOpen(false); };
  const handleSaveMessage = (data, action) => { dispatch({ type: action === 'create' ? 'ADD_MESSAGE' : 'UPDATE_MESSAGE', payload: data }); };
  const handleDeleteClick = (msg) => { setMessageToDelete(msg); setDeleteModalOpen(true); };
  
  const handleConfirmDelete = async () => {
    if (!messageToDelete) return;
    try {
      await api.delete(`/quick-messages/${messageToDelete.id}`);
      dispatch({ type: 'DELETE_MESSAGE', payload: messageToDelete.id });
    } catch (err) {
      console.error('Erro:', err);
    } finally {
      setDeleteModalOpen(false);
      setMessageToDelete(null);
    }
  };

  return (
    <Box>
      <MainCard title={`Respostas Rápidas (${messages.length})`} secondary={<Button variant="contained" startIcon={<IconPlus size={18} />} onClick={() => handleOpenModal()}>Nova Resposta</Button>}>
        <Stack spacing={2}>
          <TextField placeholder="Buscar..." size="small" value={searchParam} onChange={(e) => setSearchParam(e.target.value.toLowerCase())} sx={{ maxWidth: 300 }} slotProps={{ input: { startAdornment: <InputAdornment position="start"><IconSearch size={18} /></InputAdornment> } }} />
          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Atalho</TableCell>
                  <TableCell>Mensagem</TableCell>
                  <TableCell>Anexo</TableCell>
                  <TableCell>Geral</TableCell>
                  <TableCell align="center">Ações</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading ? [...Array(5)].map((_, i) => <TableRow key={i}>{[...Array(5)].map((_, j) => <TableCell key={j}><Skeleton /></TableCell>)}</TableRow>) : messages.length === 0 ? <TableRow><TableCell colSpan={5} align="center"><Typography color="text.secondary">Nenhuma resposta encontrada</Typography></TableCell></TableRow> : messages.map((msg) => (
                  <TableRow key={msg.id} hover>
                    <TableCell><Chip label={`/${msg.shortcode}`} size="small" variant="outlined" /></TableCell>
                    <TableCell><Typography noWrap sx={{ maxWidth: 300 }}>{msg.message}</Typography></TableCell>
                    <TableCell>{msg.mediaPath ? <Chip icon={<IconPaperclip size={14} />} label="Anexo" size="small" color="info" variant="outlined" /> : '-'}</TableCell>
                    <TableCell>{msg.geral ? <IconCheck size={18} color="green" /> : '-'}</TableCell>
                    <TableCell align="center">
                      <IconButton size="small" onClick={() => handleOpenModal(msg)}><IconEdit size={18} /></IconButton>
                      <IconButton size="small" color="error" onClick={() => handleDeleteClick(msg)}><IconTrash size={18} /></IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Stack>
      </MainCard>
      <QuickMessageModal open={modalOpen} onClose={handleCloseModal} message={selectedMessage} onSave={handleSaveMessage} />
      <ConfirmDeleteModal open={deleteModalOpen} onClose={() => setDeleteModalOpen(false)} onConfirm={handleConfirmDelete} shortcode={messageToDelete?.shortcode} />
    </Box>
  );
}
