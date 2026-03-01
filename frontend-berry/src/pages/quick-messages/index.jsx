import { useState, useEffect, useReducer, useCallback } from 'react';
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
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { visuallyHidden } from '@mui/utils';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import api from 'services/api';

// assets - tabler icons
import { IconPlus, IconEdit, IconTrash, IconSearch, IconX, IconPaperclip, IconCircleCheck } from '@tabler/icons-react';

// ==============================|| QUICK MESSAGES - HELPERS ||============================== //

function descendingComparator(a, b, orderBy) {
  if (b[orderBy] < a[orderBy]) return -1;
  if (b[orderBy] > a[orderBy]) return 1;
  return 0;
}

const getComparator = (order, orderBy) =>
  order === 'desc' ? (a, b) => descendingComparator(a, b, orderBy) : (a, b) => -descendingComparator(a, b, orderBy);

function stableSort(array, comparator) {
  const stabilized = array.map((el, index) => [el, index]);
  stabilized.sort((a, b) => {
    const order = comparator(a[0], b[0]);
    if (order !== 0) return order;
    return a[1] - b[1];
  });
  return stabilized.map((el) => el[0]);
}

// ==============================|| QUICK MESSAGES - TABLE HEAD ||============================== //

const headCells = [
  { id: 'shortcode', label: 'Atalho', align: 'left' },
  { id: 'message', label: 'Mensagem', align: 'left' },
  { id: 'mediaPath', label: 'Anexo', align: 'center', disableSorting: true },
  { id: 'geral', label: 'Geral', align: 'center' },
];

const QuickMessagesTableHead = ({ order, orderBy, onRequestSort }) => {
  const createSortHandler = (property) => (event) => onRequestSort(event, property);
  return (
    <TableHead>
      <TableRow>
        {headCells.map((headCell) => (
          <TableCell key={headCell.id} align={headCell.align} sortDirection={orderBy === headCell.id ? order : false}>
            {headCell.disableSorting ? (
              headCell.label
            ) : (
              <TableSortLabel active={orderBy === headCell.id} direction={orderBy === headCell.id ? order : 'asc'} onClick={createSortHandler(headCell.id)}>
                {headCell.label}
                {orderBy === headCell.id ? <Box component="span" sx={visuallyHidden}>{order === 'desc' ? 'sorted descending' : 'sorted ascending'}</Box> : null}
              </TableSortLabel>
            )}
          </TableCell>
        ))}
        <TableCell align="center" sx={{ pr: 3 }}>Ações</TableCell>
      </TableRow>
    </TableHead>
  );
};

QuickMessagesTableHead.propTypes = {
  order: PropTypes.string.isRequired,
  orderBy: PropTypes.string.isRequired,
  onRequestSort: PropTypes.func.isRequired,
};


// ==============================|| QUICK MESSAGES - MODAL ||============================== //

function QuickMessageModal({ open, onClose, message, onSave }) {
  const [formData, setFormData] = useState({ shortcode: '', message: '', geral: false });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      if (message) {
        setFormData({ shortcode: message.shortcode || '', message: message.message || '', geral: message.geral || false });
      } else {
        setFormData({ shortcode: '', message: '', geral: false });
      }
      setErrors({});
    }
  }, [message, open]);

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.shortcode.trim()) newErrors.shortcode = 'Atalho obrigatório';
    if (!formData.message.trim()) newErrors.message = 'Mensagem obrigatória';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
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
      console.error('Error saving quick message:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h4">{message ? 'Editar Resposta Rápida' : 'Nova Resposta Rápida'}</Typography>
          <IconButton onClick={onClose} size="small"><IconX size={18} /></IconButton>
        </Box>
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <TextField
            fullWidth label="Atalho" name="shortcode" value={formData.shortcode}
            onChange={handleChange} error={!!errors.shortcode} helperText={errors.shortcode || 'Use / seguido do atalho'}
            required autoFocus
          />
          <TextField
            fullWidth label="Mensagem" name="message" value={formData.message}
            onChange={handleChange} error={!!errors.message} helperText={errors.message}
            required multiline rows={4}
          />
          <FormControlLabel
            control={<Switch name="geral" checked={formData.geral} onChange={handleChange} />}
            label="Disponível para todos"
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">Cancelar</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={saving} startIcon={saving ? <CircularProgress size={16} /> : null}>
          {message ? 'Salvar' : 'Criar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

QuickMessageModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  message: PropTypes.object,
  onSave: PropTypes.func.isRequired,
};


// ==============================|| QUICK MESSAGES - REDUCER ||============================== //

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

// ==============================|| QUICK MESSAGES - PAGE ||============================== //

export default function QuickMessages() {
  const [messages, dispatch] = useReducer(reducer, []);
  const [filteredMessages, setFilteredMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [messageToDelete, setMessageToDelete] = useState(null);
  const [search, setSearch] = useState('');
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('shortcode');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const fetchMessages = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/quick-messages');
      const list = data.records || data || [];
      dispatch({ type: 'LOAD_MESSAGES', payload: list });
      setFilteredMessages(list);
    } catch (err) {
      console.error('Error fetching quick messages:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchMessages(); }, [fetchMessages]);

  // Keep filteredMessages in sync
  useEffect(() => {
    if (search) {
      const value = search.toLowerCase();
      setFilteredMessages(messages.filter((m) =>
        m.shortcode?.toLowerCase().includes(value) ||
        m.message?.toLowerCase().includes(value)
      ));
    } else {
      setFilteredMessages(messages);
    }
  }, [messages, search]);

  const handleSearch = (event) => {
    setSearch(event?.target.value || '');
    setPage(0);
  };

  const handleRequestSort = (_, property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleChangePage = (_, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (event) => { setRowsPerPage(parseInt(event.target.value, 10)); setPage(0); };

  const handleOpenModal = (msg = null) => { setSelectedMessage(msg); setModalOpen(true); };
  const handleCloseModal = () => { setSelectedMessage(null); setModalOpen(false); };

  const handleSaveMessage = (data, action) => {
    dispatch({ type: action === 'create' ? 'ADD_MESSAGE' : 'UPDATE_MESSAGE', payload: data });
  };

  const handleDeleteClick = (msg) => { setMessageToDelete(msg); setDeleteModalOpen(true); };

  const handleConfirmDelete = async () => {
    if (!messageToDelete) return;
    try {
      await api.delete(`/quick-messages/${messageToDelete.id}`);
      dispatch({ type: 'DELETE_MESSAGE', payload: messageToDelete.id });
    } catch (err) {
      console.error('Error deleting quick message:', err);
    } finally {
      setDeleteModalOpen(false);
      setMessageToDelete(null);
    }
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>;

  return (
    <>
      <MainCard
        content={false}
        title={`Respostas Rápidas (${filteredMessages.length})`}
        secondary={
          <Button variant="contained" size="small" startIcon={<IconPlus size={18} />} onClick={() => handleOpenModal()}>
            Nova Resposta
          </Button>
        }
      >
        <CardContent>
          <Grid container spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                onChange={handleSearch}
                placeholder="Buscar resposta..."
                value={search}
                size="small"
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <IconSearch size={18} />
                      </InputAdornment>
                    )
                  }
                }}
              />
            </Grid>
          </Grid>
        </CardContent>

        <TableContainer>
          <Table sx={{ minWidth: 750 }} aria-labelledby="tableTitle">
            <QuickMessagesTableHead order={order} orderBy={orderBy} onRequestSort={handleRequestSort} />
            <TableBody>
              {stableSort(filteredMessages, getComparator(order, orderBy))
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((msg) => (
                  <TableRow hover key={msg.id}>
                    <TableCell>
                      <Chip label={`/${msg.shortcode}`} size="small" variant="outlined" color="primary" />
                    </TableCell>
                    <TableCell>
                      <Tooltip title={msg.message || ''}>
                        <Typography variant="body2" sx={{ maxWidth: 400, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {msg.message || '-'}
                        </Typography>
                      </Tooltip>
                    </TableCell>
                    <TableCell align="center">
                      {msg.mediaPath ? (
                        <Chip icon={<IconPaperclip size={14} />} label="Anexo" size="small" color="info" variant="outlined" />
                      ) : (
                        <Typography variant="body2" color="text.secondary">-</Typography>
                      )}
                    </TableCell>
                    <TableCell align="center">
                      {msg.geral ? (
                        <IconCircleCheck size={20} color="green" />
                      ) : (
                        <Typography variant="body2" color="text.secondary">-</Typography>
                      )}
                    </TableCell>
                    <TableCell align="center" sx={{ pr: 3 }}>
                      <Stack direction="row" spacing={0.5} justifyContent="center" alignItems="center">
                        <Tooltip title="Editar">
                          <IconButton color="primary" size="large" onClick={() => handleOpenModal(msg)}>
                            <IconEdit size={18} />
                          </IconButton>
                        </Tooltip>
                        <Tooltip title="Excluir">
                          <IconButton color="error" size="large" onClick={() => handleDeleteClick(msg)}>
                            <IconTrash size={18} />
                          </IconButton>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={filteredMessages.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          labelRowsPerPage="Linhas por página:"
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
        />
      </MainCard>

      <QuickMessageModal open={modalOpen} onClose={handleCloseModal} message={selectedMessage} onSave={handleSaveMessage} />

      {/* Confirm Delete */}
      <Dialog open={deleteModalOpen} onClose={() => setDeleteModalOpen(false)}>
        <DialogTitle>Confirmar Exclusão</DialogTitle>
        <DialogContent>
          <Typography>Tem certeza que deseja excluir a resposta "/{messageToDelete?.shortcode}"?</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteModalOpen(false)}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={handleConfirmDelete}>Excluir</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
