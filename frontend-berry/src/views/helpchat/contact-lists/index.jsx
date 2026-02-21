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
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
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
import useHelpChatAuth from 'hooks/useHelpChatAuth';
import ConfirmationModal from '../connections/ConfirmationModal';

// icons
import { IconX, IconList } from '@tabler/icons-react';
import AddIcon from '@mui/icons-material/AddTwoTone';
import SearchIcon from '@mui/icons-material/SearchTwoTone';
import EditTwoToneIcon from '@mui/icons-material/EditTwoTone';
import DeleteTwoToneIcon from '@mui/icons-material/DeleteTwoTone';
import PeopleAltTwoToneIcon from '@mui/icons-material/PeopleAltTwoTone';
import DownloadTwoToneIcon from '@mui/icons-material/DownloadTwoTone';

// ==============================|| HELPERS ||============================== //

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
  { id: 'contactsCount', label: 'Contatos', align: 'center', sx: { width: 120 } },
];

const ContactListsTableHead = ({ order, orderBy, onRequestSort }) => {
  const createSortHandler = (property) => (event) => onRequestSort(event, property);
  return (
    <TableHead>
      <TableRow>
        {headCells.map((h) => (
          <TableCell key={h.id} align={h.align} sx={h.sx} sortDirection={orderBy === h.id ? order : false}>
            <TableSortLabel active={orderBy === h.id} direction={orderBy === h.id ? order : 'asc'} onClick={createSortHandler(h.id)}>
              {h.label}
              {orderBy === h.id ? <Box component="span" sx={visuallyHidden}>{order === 'desc' ? 'sorted descending' : 'sorted ascending'}</Box> : null}
            </TableSortLabel>
          </TableCell>
        ))}
        <TableCell align="center" sx={{ pr: 3, width: 200 }}>Ações</TableCell>
      </TableRow>
    </TableHead>
  );
};
ContactListsTableHead.propTypes = { order: PropTypes.string.isRequired, orderBy: PropTypes.string.isRequired, onRequestSort: PropTypes.func.isRequired };

// ==============================|| CONTACT LIST MODAL ||============================== //

function ContactListModal({ open, contactList, onClose, onSave }) {
  const [formData, setFormData] = useState({ name: '' });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      setFormData({ name: contactList?.name || '' });
      setErrors({});
    }
  }, [open, contactList]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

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
      await onSave({ ...formData, id: contactList?.id });
    } catch (err) {
      console.error('Error saving contact list:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <IconList size={24} />
            <Typography variant="h4">{contactList ? 'Editar Lista' : 'Nova Lista de Contatos'}</Typography>
          </Box>
          <IconButton onClick={onClose} size="small"><IconX size={18} /></IconButton>
        </Box>
      </DialogTitle>
      <DialogContent dividers>
        <TextField
          fullWidth label="Nome da Lista" name="name" value={formData.name}
          onChange={handleChange} error={!!errors.name} helperText={errors.name} required autoFocus
        />
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">Cancelar</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={saving} startIcon={saving ? <CircularProgress size={16} /> : null}>
          {contactList ? 'Salvar' : 'Criar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
ContactListModal.propTypes = { open: PropTypes.bool.isRequired, contactList: PropTypes.object, onClose: PropTypes.func.isRequired, onSave: PropTypes.func.isRequired };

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

// ==============================|| HELPCHAT CONTACT LISTS ||============================== //

export default function HelpChatContactLists() {
  const navigate = useNavigate();
  const { user, socket } = useHelpChatAuth();

  const [contactLists, dispatch] = useReducer(reducer, []);
  const [filteredLists, setFilteredLists] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('name');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Modal states
  const [contactListModalOpen, setContactListModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [selectedContactList, setSelectedContactList] = useState(null);

  const fetchContactLists = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/contact-lists/', { params: { searchParam: '', pageNumber: 1 } });
      const list = data.records || data || [];
      dispatch({ type: 'LOAD', payload: list });
    } catch (err) {
      console.error('Error fetching contact lists:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchContactLists(); }, [fetchContactLists]);

  // Filter
  useEffect(() => {
    if (search) {
      const v = search.toLowerCase();
      setFilteredLists(contactLists.filter((cl) => cl.name?.toLowerCase().includes(v)));
    } else {
      setFilteredLists(contactLists);
    }
  }, [contactLists, search]);

  // Socket
  useEffect(() => {
    if (!socket || !user?.companyId) return;
    const handler = (data) => {
      if (data.action === 'update' || data.action === 'create') dispatch({ type: 'UPDATE', payload: data.record });
      if (data.action === 'delete') dispatch({ type: 'DELETE', payload: +data.id });
    };
    socket.on(`company-${user.companyId}-ContactList`, handler);
    return () => { socket.off(`company-${user.companyId}-ContactList`, handler); };
  }, [socket, user?.companyId]);

  const handleSearch = (e) => { setSearch(e?.target.value || ''); setPage(0); };
  const handleRequestSort = (_, property) => { const isAsc = orderBy === property && order === 'asc'; setOrder(isAsc ? 'desc' : 'asc'); setOrderBy(property); };
  const handleChangePage = (_, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); };

  const handleOpenModal = () => { setSelectedContactList(null); setContactListModalOpen(true); };
  const handleEditContactList = (cl) => { setSelectedContactList(cl); setContactListModalOpen(true); };
  const handleCloseModal = () => { setContactListModalOpen(false); setSelectedContactList(null); };

  const handleSaveContactList = async (data) => {
    try {
      if (data.id) { await api.put(`/contact-lists/${data.id}`, data); } else { await api.post('/contact-lists', data); }
      fetchContactLists();
      handleCloseModal();
    } catch (err) { console.error('Error saving contact list:', err); throw err; }
  };

  const handleDeleteClick = (cl) => { setSelectedContactList(cl); setConfirmModalOpen(true); };
  const handleConfirmDelete = async () => {
    if (selectedContactList) {
      try { await api.delete(`/contact-lists/${selectedContactList.id}`); fetchContactLists(); } catch (err) { console.error(err); }
    }
    setConfirmModalOpen(false);
    setSelectedContactList(null);
  };

  const handleViewContacts = (cl) => { navigate(`/helpchat/contact-lists/${cl.id}/contacts`); };

  if (user?.profile !== 'admin') {
    return <MainCard title="Acesso Negado"><Typography>Você não tem permissão para acessar esta página.</Typography></MainCard>;
  }

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>;

  return (
    <>
      <MainCard
        content={false}
        title={`Listas de Contatos (${filteredLists.length})`}
        secondary={
          <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={handleOpenModal}>
            Nova Lista
          </Button>
        }
      >
        <CardContent>
          <Grid container spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                onChange={handleSearch} placeholder="Buscar lista..." value={search} size="small"
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } }}
              />
            </Grid>
          </Grid>
        </CardContent>

        <TableContainer>
          <Table>
            <ContactListsTableHead order={order} orderBy={orderBy} onRequestSort={handleRequestSort} />
            <TableBody>
              {stableSort(filteredLists, getComparator(order, orderBy))
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((cl) => (
                  <TableRow hover key={cl.id}>
                    <TableCell>
                      <Typography variant="subtitle2">{cl.name}</Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={cl.contactsCount || 0} size="small" color="primary" variant="outlined" />
                    </TableCell>
                    <TableCell align="center" sx={{ pr: 3, width: 200, whiteSpace: 'nowrap' }}>
                      <Tooltip title="Ver Contatos">
                        <IconButton color="info" size="large" onClick={() => handleViewContacts(cl)}>
                          <PeopleAltTwoToneIcon sx={{ fontSize: '1.3rem' }} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Baixar Planilha Exemplo">
                        <IconButton size="large" component="a" href="/assets/planilha.xlsx" download="planilha_exemplo.xlsx">
                          <DownloadTwoToneIcon sx={{ fontSize: '1.3rem' }} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Editar">
                        <IconButton color="primary" size="large" onClick={() => handleEditContactList(cl)}>
                          <EditTwoToneIcon sx={{ fontSize: '1.3rem' }} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Excluir">
                        <IconButton color="error" size="large" onClick={() => handleDeleteClick(cl)}>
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
          count={filteredLists.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          labelRowsPerPage="Linhas por página:"
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
        />
      </MainCard>

      <ContactListModal open={contactListModalOpen} contactList={selectedContactList} onClose={handleCloseModal} onSave={handleSaveContactList} />
      <ConfirmationModal
        open={confirmModalOpen}
        title="Excluir Lista"
        message={`Tem certeza que deseja excluir a lista "${selectedContactList?.name}"? Todos os contatos serão removidos.`}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </>
  );
}
