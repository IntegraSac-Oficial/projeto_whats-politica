import { useEffect, useState, useCallback, useReducer } from 'react';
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
import Switch from '@mui/material/Switch';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import { visuallyHidden } from '@mui/utils';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import api from 'services/api';
import useAuth from 'hooks/useAuth';
import ConfirmationModal from '../connections/ConfirmationModal';

// assets
import AddIcon from '@mui/icons-material/AddTwoTone';
import EditTwoToneIcon from '@mui/icons-material/EditTwoTone';
import DeleteTwoToneIcon from '@mui/icons-material/DeleteTwoTone';
import SearchIcon from '@mui/icons-material/SearchTwoTone';
import CloseIcon from '@mui/icons-material/Close';

// ==============================|| QUEUES - HELPERS ||============================== //

const getRandomColor = () => {
  const letters = '0123456789ABCDEF';
  let color = '#';
  for (let i = 0; i < 6; i++) color += letters[Math.floor(Math.random() * 16)];
  return color;
};

const presetColors = [
  '#F44336', '#E91E63', '#9C27B0', '#673AB7',
  '#3F51B5', '#2196F3', '#03A9F4', '#00BCD4',
  '#009688', '#4CAF50', '#8BC34A', '#CDDC39',
  '#FFEB3B', '#FFC107', '#FF9800', '#FF5722',
];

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

// ==============================|| QUEUES - TABLE HEAD ||============================== //

const headCells = [
  { id: 'id', label: 'ID', align: 'center' },
  { id: 'name', label: 'Nome', align: 'left' },
  { id: 'color', label: 'Cor', align: 'center' },
  { id: 'orderQueue', label: 'Ordem', align: 'center' },
  { id: 'greetingMessage', label: 'Mensagem', align: 'left' },
];

const QueuesTableHead = ({ order, orderBy, onRequestSort }) => {
  const createSortHandler = (property) => (event) => onRequestSort(event, property);
  return (
    <TableHead>
      <TableRow>
        {headCells.map((headCell) => (
          <TableCell key={headCell.id} align={headCell.align} sortDirection={orderBy === headCell.id ? order : false}>
            <TableSortLabel active={orderBy === headCell.id} direction={orderBy === headCell.id ? order : 'asc'} onClick={createSortHandler(headCell.id)}>
              {headCell.label}
              {orderBy === headCell.id ? <Box component="span" sx={visuallyHidden}>{order === 'desc' ? 'sorted descending' : 'sorted ascending'}</Box> : null}
            </TableSortLabel>
          </TableCell>
        ))}
        <TableCell align="center" sx={{ pr: 3 }}>Ações</TableCell>
      </TableRow>
    </TableHead>
  );
};

QueuesTableHead.propTypes = {
  order: PropTypes.string.isRequired,
  orderBy: PropTypes.string.isRequired,
  onRequestSort: PropTypes.func.isRequired,
};


// ==============================|| QUEUES - MODAL ||============================== //

function TabPanel({ children, value, index }) {
  return (
    <div role="tabpanel" hidden={value !== index}>
      {value === index && <Box sx={{ pt: 2 }}>{children}</Box>}
    </div>
  );
}

TabPanel.propTypes = {
  children: PropTypes.node,
  index: PropTypes.number.isRequired,
  value: PropTypes.number.isRequired,
};

function QueueModal({ open, queue, onClose, onSave }) {
  const [tabValue, setTabValue] = useState(0);
  const [formData, setFormData] = useState({
    name: '', color: getRandomColor(), greetingMessage: '', outOfHoursMessage: '',
    orderQueue: '', ativarRoteador: false, tempoRoteador: 0, closeTicket: false,
  });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      if (queue) {
        setFormData({
          name: queue.name || '', color: queue.color || getRandomColor(),
          greetingMessage: queue.greetingMessage || '', outOfHoursMessage: queue.outOfHoursMessage || '',
          orderQueue: queue.orderQueue || '', ativarRoteador: queue.ativarRoteador || false,
          tempoRoteador: queue.tempoRoteador || 0, closeTicket: queue.closeTicket || false,
        });
      } else {
        setFormData({
          name: '', color: getRandomColor(), greetingMessage: '', outOfHoursMessage: '',
          orderQueue: '', ativarRoteador: false, tempoRoteador: 0, closeTicket: false,
        });
      }
      setErrors({});
      setTabValue(0);
    }
  }, [open, queue]);

  const handleChange = (e) => {
    const { name, value, checked, type } = e.target;
    setFormData((prev) => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const handleColorSelect = (color) => setFormData((prev) => ({ ...prev, color }));

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Nome obrigatório';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      await onSave({ ...formData, color: formData.color?.toLowerCase(), ...(queue?.id ? { id: queue.id } : {}) });
    } catch (err) {
      // Error is handled by parent, just keep modal open
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="h4">{queue ? 'Editar Departamento' : 'Novo Departamento'}</Typography>
          <IconButton onClick={onClose} size="small"><CloseIcon /></IconButton>
        </Box>
      </DialogTitle>
      <DialogContent dividers>
        <Tabs value={tabValue} onChange={(_, v) => setTabValue(v)} sx={{ mb: 2 }}>
          <Tab label="Dados" />
          <Tab label="Mensagens" />
        </Tabs>
        <TabPanel value={tabValue} index={0}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 8 }}>
              <TextField fullWidth label="Nome do Departamento" name="name" value={formData.name} onChange={handleChange} error={!!errors.name} helperText={errors.name} required />
            </Grid>
            <Grid size={{ xs: 12, md: 4 }}>
              <TextField fullWidth label="Ordem" name="orderQueue" type="number" value={formData.orderQueue} onChange={handleChange} />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Cor do Departamento</Typography>
              <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
                {presetColors.map((color) => (
                  <Box key={color} onClick={() => handleColorSelect(color)} sx={{ width: 32, height: 32, bgcolor: color, borderRadius: 1, cursor: 'pointer', border: formData.color === color ? '3px solid #000' : '1px solid #ccc' }} />
                ))}
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mt: 1 }}>
                <Box sx={{ width: 24, height: 24, bgcolor: formData.color, borderRadius: 1 }} />
                <TextField size="small" label="Cor" name="color" value={formData.color} onChange={handleChange} sx={{ width: 150 }} />
              </Box>
            </Grid>
          </Grid>
        </TabPanel>
        <TabPanel value={tabValue} index={1}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 12 }}>
              <TextField fullWidth multiline rows={3} label="Mensagem de Saudação" name="greetingMessage" value={formData.greetingMessage} onChange={handleChange} />
            </Grid>
            <Grid size={{ xs: 12 }}>
              <TextField fullWidth multiline rows={3} label="Mensagem Fora do Expediente" name="outOfHoursMessage" value={formData.outOfHoursMessage} onChange={handleChange} />
            </Grid>
          </Grid>
        </TabPanel>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">Cancelar</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={saving} startIcon={saving ? <CircularProgress size={16} /> : null}>
          {queue ? 'Salvar' : 'Criar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

QueueModal.propTypes = {
  open: PropTypes.bool.isRequired,
  queue: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
};


// ==============================|| QUEUES - REDUCER ||============================== //

const reducer = (state, action) => {
  switch (action.type) {
    case 'LOAD_QUEUES':
      return action.payload;
    case 'UPDATE_QUEUE': {
      const queue = action.payload;
      const index = state.findIndex((q) => q.id === queue.id);
      if (index !== -1) {
        const newState = [...state];
        newState[index] = queue;
        return newState;
      }
      return [queue, ...state];
    }
    case 'DELETE_QUEUE':
      return state.filter((q) => q.id !== action.payload);
    default:
      return state;
  }
};

// ==============================|| QUEUES - PAGE ||============================== //

export default function QueuesPage() {
  const { user, socket } = useAuth();
  const [queues, queueDispatch] = useReducer(reducer, []);
  const [filteredQueues, setFilteredQueues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [queueModalOpen, setQueueModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [selectedQueue, setSelectedQueue] = useState(null);
  const [search, setSearch] = useState('');
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('id');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  const fetchQueues = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/queue');
      const list = data || [];
      queueDispatch({ type: 'LOAD_QUEUES', payload: list });
      setFilteredQueues(list);
    } catch (err) {
      console.error('Error fetching queues:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchQueues(); }, [fetchQueues]);

  // Keep filteredQueues in sync when queues change via socket
  useEffect(() => {
    if (search) {
      const value = search.toLowerCase();
      setFilteredQueues(queues.filter((q) =>
        q.name?.toLowerCase().includes(value) ||
        String(q.id).includes(value) ||
        q.greetingMessage?.toLowerCase().includes(value)
      ));
    } else {
      setFilteredQueues(queues);
    }
  }, [queues, search]);

  useEffect(() => {
    if (!socket || !user?.companyId) return;
    const handleQueueEvent = (data) => {
      if (data.action === 'update' || data.action === 'create') {
        queueDispatch({ type: 'UPDATE_QUEUE', payload: data.queue });
      }
      if (data.action === 'delete') {
        queueDispatch({ type: 'DELETE_QUEUE', payload: data.queueId });
      }
    };
    socket.on(`company-${user.companyId}-queue`, handleQueueEvent);
    return () => { socket.off(`company-${user.companyId}-queue`, handleQueueEvent); };
  }, [socket, user?.companyId]);

  const handleSearch = (event) => {
    const value = event?.target.value || '';
    setSearch(value);
    setPage(0);
  };

  const handleRequestSort = (event, property) => {
    const isAsc = orderBy === property && order === 'asc';
    setOrder(isAsc ? 'desc' : 'asc');
    setOrderBy(property);
  };

  const handleChangePage = (event, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (event) => { setRowsPerPage(parseInt(event.target.value, 10)); setPage(0); };

  const handleOpenQueueModal = () => { setSelectedQueue(null); setQueueModalOpen(true); };
  const handleEditQueue = (queue) => { setSelectedQueue(queue); setQueueModalOpen(true); };
  const handleCloseQueueModal = () => { setQueueModalOpen(false); setSelectedQueue(null); };

  const handleSaveQueue = async (queueData) => {
    try {
      if (queueData.id) {
        await api.put(`/queue/${queueData.id}`, queueData);
      } else {
        // Enviar com schedules e chatbots vazios (compatibilidade com backend)
        await api.post('/queue', {
          ...queueData,
          schedules: [],
          chatbots: [],
          integrationId: '',
          fileListId: ''
        });
      }
      fetchQueues();
      handleCloseQueueModal();
      setSnackbar({ open: true, message: queueData.id ? 'Departamento atualizado com sucesso' : 'Departamento criado com sucesso', severity: 'success' });
    } catch (err) {
      console.error('Error saving queue:', err);
      const errorMsg = err?.response?.data?.error || err?.response?.data?.message || 'Erro ao salvar departamento';
      const errorMessages = {
        'ERR_QUEUE_NAME_ALREADY_EXISTS': 'Já existe um departamento com esse nome',
        'ERR_QUEUE_DUPLICATED': 'Departamento duplicado',
        'ERR_NO_PERMISSION': 'Sem permissão para esta ação'
      };
      setSnackbar({ open: true, message: errorMessages[errorMsg] || errorMsg, severity: 'error' });
      throw err;
    }
  };

  const handleDeleteClick = (queue) => { setSelectedQueue(queue); setConfirmModalOpen(true); };

  const handleConfirmDelete = async () => {
    if (selectedQueue) {
      try {
        await api.delete(`/queue/${selectedQueue.id}`);
        fetchQueues();
        setSnackbar({ open: true, message: 'Departamento excluído com sucesso', severity: 'success' });
      } catch (err) {
        console.error('Error deleting queue:', err);
        setSnackbar({ open: true, message: 'Erro ao excluir departamento', severity: 'error' });
      }
    }
    setConfirmModalOpen(false);
    setSelectedQueue(null);
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>;

  return (
    <>
      <MainCard
        content={false}
        title={`Gerenciamento de Departamentos (${filteredQueues.length})`}
        secondary={
          <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={handleOpenQueueModal}>
            Novo Departamento
          </Button>
        }
      >
        <CardContent>
          <Grid container spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                onChange={handleSearch}
                placeholder="Buscar departamento..."
                value={search}
                size="small"
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" />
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
            <QueuesTableHead order={order} orderBy={orderBy} onRequestSort={handleRequestSort} />
            <TableBody>
              {stableSort(filteredQueues, getComparator(order, orderBy))
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((queue) => (
                  <TableRow hover key={queue.id}>
                    <TableCell align="center">
                      <Typography variant="h5">#{queue.id}</Typography>
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: queue.color, flexShrink: 0 }} />
                        <Typography variant="h5">{queue.name}</Typography>
                      </Box>
                    </TableCell>
                    <TableCell align="center">
                      <Chip
                        size="small"
                        sx={{ bgcolor: queue.color, color: '#fff', fontWeight: 600, minWidth: 80 }}
                        label={queue.color}
                      />
                    </TableCell>
                    <TableCell align="center">{queue.orderQueue || '-'}</TableCell>
                    <TableCell>
                      <Tooltip title={queue.greetingMessage || 'Sem mensagem'}>
                        <Typography variant="body2" sx={{ maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {queue.greetingMessage || '-'}
                        </Typography>
                      </Tooltip>
                    </TableCell>
                    <TableCell align="center" sx={{ pr: 3 }}>
                      <Tooltip title="Editar">
                        <IconButton color="primary" size="large" onClick={() => handleEditQueue(queue)}>
                          <EditTwoToneIcon sx={{ fontSize: '1.3rem' }} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Excluir">
                        <IconButton color="error" size="large" onClick={() => handleDeleteClick(queue)}>
                          <DeleteTwoToneIcon sx={{ fontSize: '1.3rem' }} />
                        </IconButton>
                      </Tooltip>
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={filteredQueues.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          labelRowsPerPage="Linhas por página:"
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
        />
      </MainCard>

      <QueueModal open={queueModalOpen} queue={selectedQueue} onClose={handleCloseQueueModal} onSave={handleSaveQueue} />
      <ConfirmationModal
        open={confirmModalOpen}
        title="Excluir Departamento"
        message={`Tem certeza que deseja excluir o departamento "${selectedQueue?.name}"?`}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
          severity={snackbar.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </>
  );
}
