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
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemText from '@mui/material/ListItemText';
import Avatar from '@mui/material/Avatar';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { visuallyHidden } from '@mui/utils';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import api from 'services/api';
import useAuth from 'hooks/useAuth';
import ConfirmationModal from '../connections/ConfirmationModal';
import { getContrastText } from 'utils/colorUtils';

// assets
import AddIcon from '@mui/icons-material/AddTwoTone';
import EditTwoToneIcon from '@mui/icons-material/EditTwoTone';
import DeleteTwoToneIcon from '@mui/icons-material/DeleteTwoTone';
import SearchIcon from '@mui/icons-material/SearchTwoTone';
import CloseIcon from '@mui/icons-material/Close';
import LocalOfferIcon from '@mui/icons-material/LocalOffer';
import PeopleAltTwoToneIcon from '@mui/icons-material/PeopleAltTwoTone';
import PersonTwoToneIcon from '@mui/icons-material/PersonTwoTone';

// ==============================|| TAGS - HELPERS ||============================== //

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
  '#795548', '#9E9E9E', '#607D8B', '#000000',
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

// ==============================|| TAGS - TABLE HEAD ||============================== //

const headCells = [
  { id: 'id', label: 'ID', align: 'center' },
  { id: 'name', label: 'Nome', align: 'left' },
  { id: 'contactsCount', label: 'Contatos', align: 'center' },
  { id: 'preview', label: 'Preview', align: 'center', disableSorting: true },
];

const TagsTableHead = ({ order, orderBy, onRequestSort }) => {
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

TagsTableHead.propTypes = {
  order: PropTypes.string.isRequired,
  orderBy: PropTypes.string.isRequired,
  onRequestSort: PropTypes.func.isRequired,
};


// ==============================|| TAGS - MODAL ||============================== //

export function TagModal({ open, tag, onClose, onSave, kanban = 0 }) {
  const [formData, setFormData] = useState({ name: '', color: getRandomColor(), timeLane: 0, nextLaneId: '', greetingMessageLane: '', rollbackLaneId: '' });
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  const [lanes, setLanes] = useState([]);

  const isLane = kanban === 1;

  useEffect(() => {
    if (open) {
      if (tag) {
        setFormData({
          name: tag.name || '',
          color: tag.color || getRandomColor(),
          timeLane: tag.timeLane || 0,
          nextLaneId: tag.nextLaneId || '',
          greetingMessageLane: tag.greetingMessageLane || '',
          rollbackLaneId: tag.rollbackLaneId || '',
        });
      } else {
        setFormData({ name: '', color: getRandomColor(), timeLane: 0, nextLaneId: '', greetingMessageLane: '', rollbackLaneId: '' });
      }
      setErrors({});
      if (isLane) {
        api.get('/tags/', { params: { kanban: 1 } }).then(({ data }) => {
          const list = data.tags || data || [];
          setLanes(list.filter((l) => l.id !== tag?.id));
        }).catch(() => {});
      }
    }
  }, [open, tag, isLane]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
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
      await onSave({ ...formData, kanban, id: tag?.id });
    } catch (err) {
      console.error('Error saving tag:', err);
    } finally {
      setSaving(false);
    }
  };

  const entityName = isLane ? 'Etapa' : 'Tag';

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <LocalOfferIcon color="primary" />
            <Typography variant="h4">{tag ? `Editar ${entityName}` : `Nova ${entityName}`}</Typography>
          </Box>
          <IconButton onClick={onClose} size="small"><CloseIcon /></IconButton>
        </Box>
      </DialogTitle>
      <DialogContent dividers>
        <Grid container spacing={2}>
          <Grid size={{ xs: 12 }}>
            <TextField fullWidth label={`Nome da ${entityName}`} name="name" value={formData.name} onChange={handleChange} error={!!errors.name} helperText={errors.name} autoFocus />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Cor</Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
              {presetColors.map((color) => (
                <Box key={color} onClick={() => handleColorSelect(color)} sx={{ width: 32, height: 32, bgcolor: color, borderRadius: 1, cursor: 'pointer', border: formData.color === color ? '3px solid #1976d2' : '1px solid #ccc', transition: 'transform 0.1s', '&:hover': { transform: 'scale(1.1)' } }} />
              ))}
            </Box>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <TextField size="small" label="Cor personalizada" name="color" value={formData.color} onChange={handleChange} sx={{ width: 150 }} />
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="body2">Preview:</Typography>
                <Chip label={formData.name || entityName} size="small" sx={{ bgcolor: formData.color, color: getContrastText(formData.color), fontWeight: 500 }} />
              </Box>
            </Box>
          </Grid>
          {isLane && (
            <>
              <Grid size={{ xs: 12 }}>
                <Typography variant="subtitle1" sx={{ fontWeight: 600, mt: 1 }}>Configurações da Etapa</Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth size="small" label="Tempo na etapa (min)" name="timeLane" type="number" value={formData.timeLane} onChange={handleChange} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth size="small" label="Próxima etapa" name="nextLaneId" value={formData.nextLaneId} onChange={handleChange} select>
                  <MenuItem value="">Nenhuma</MenuItem>
                  {lanes.map((l) => <MenuItem key={l.id} value={l.id}>{l.name}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid size={{ xs: 12 }}>
                <TextField fullWidth size="small" label="Mensagem ao entrar na etapa" name="greetingMessageLane" value={formData.greetingMessageLane} onChange={handleChange} multiline rows={2} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField fullWidth size="small" label="Etapa de rollback" name="rollbackLaneId" value={formData.rollbackLaneId} onChange={handleChange} select>
                  <MenuItem value="">Nenhuma</MenuItem>
                  {lanes.map((l) => <MenuItem key={l.id} value={l.id}>{l.name}</MenuItem>)}
                </TextField>
              </Grid>
            </>
          )}
        </Grid>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} color="inherit">Cancelar</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={saving} startIcon={saving ? <CircularProgress size={16} /> : null}>
          {tag ? 'Salvar' : 'Criar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

TagModal.propTypes = {
  open: PropTypes.bool.isRequired,
  tag: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  kanban: PropTypes.number,
};


// ==============================|| TAGS - CONTACTS DIALOG ||============================== //

function TagContactsDialog({ open, tag, onClose }) {
  const contacts = tag?.contacts || [];

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <PeopleAltTwoToneIcon color="primary" />
            <Typography variant="h4">Contatos da tag "{tag?.name}"</Typography>
            <Chip label={contacts.length} size="small" color="primary" />
          </Box>
          <IconButton onClick={onClose} size="small"><CloseIcon /></IconButton>
        </Box>
      </DialogTitle>
      <DialogContent dividers>
        {contacts.length === 0 ? (
          <Box sx={{ textAlign: 'center', py: 3 }}>
            <Typography color="text.secondary">Nenhum contato vinculado a esta tag</Typography>
          </Box>
        ) : (
          <List disablePadding>
            {contacts.map((contact) => (
              <ListItem key={contact.id} divider>
                <ListItemAvatar>
                  <Avatar src={contact.profilePicUrl} sx={{ bgcolor: tag?.color }}>
                    <PersonTwoToneIcon />
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary={contact.name || 'Sem nome'}
                  secondary={contact.number || '-'}
                />
              </ListItem>
            ))}
          </List>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} variant="contained">Fechar</Button>
      </DialogActions>
    </Dialog>
  );
}

TagContactsDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  tag: PropTypes.object,
  onClose: PropTypes.func.isRequired,
};

// ==============================|| TAGS - REDUCER ||============================== //

const reducer = (state, action) => {
  switch (action.type) {
    case 'LOAD_TAGS':
      return action.payload;
    case 'UPDATE_TAG': {
      const tag = action.payload;
      const index = state.findIndex((t) => t.id === tag.id);
      if (index !== -1) {
        const newState = [...state];
        newState[index] = tag;
        return newState;
      }
      return [tag, ...state];
    }
    case 'DELETE_TAG':
      return state.filter((t) => t.id !== action.payload);
    default:
      return state;
  }
};

// ==============================|| TAGS - PAGE ||============================== //

export default function TagsPage() {
  const { user, socket } = useAuth();
  const [tags, dispatch] = useReducer(reducer, []);
  const [filteredTags, setFilteredTags] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tagModalOpen, setTagModalOpen] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [selectedTag, setSelectedTag] = useState(null);
  const [contactsDialogOpen, setContactsDialogOpen] = useState(false);
  const [contactsTag, setContactsTag] = useState(null);
  const [search, setSearch] = useState('');
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('id');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const fetchTags = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/tags/list');
      const list = data || [];
      dispatch({ type: 'LOAD_TAGS', payload: list });
      setFilteredTags(list);
    } catch (err) {
      console.error('Error fetching tags:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchTags(); }, [fetchTags]);

  // Keep filteredTags in sync when tags change via socket
  useEffect(() => {
    if (search) {
      const value = search.toLowerCase();
      setFilteredTags(tags.filter((t) =>
        t.name?.toLowerCase().includes(value) ||
        String(t.id).includes(value)
      ));
    } else {
      setFilteredTags(tags);
    }
  }, [tags, search]);

  useEffect(() => {
    if (!socket || !user?.companyId) return;
    const handleTagEvent = (data) => {
      if (data.action === 'update' || data.action === 'create') {
        dispatch({ type: 'UPDATE_TAG', payload: data.tag });
      }
      if (data.action === 'delete') {
        dispatch({ type: 'DELETE_TAG', payload: data.tagId });
      }
    };
    socket.on(`company-${user.companyId}-tag`, handleTagEvent);
    return () => { socket.off(`company-${user.companyId}-tag`, handleTagEvent); };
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

  const handleOpenTagModal = () => { setSelectedTag(null); setTagModalOpen(true); };
  const handleEditTag = (tag) => { setSelectedTag(tag); setTagModalOpen(true); };
  const handleCloseTagModal = () => { setTagModalOpen(false); setSelectedTag(null); };

  const handleSaveTag = async (tagData) => {
    try {
      if (tagData.id) {
        await api.put(`/tags/${tagData.id}`, tagData);
      } else {
        await api.post('/tags', tagData);
      }
      fetchTags();
      handleCloseTagModal();
    } catch (err) {
      console.error('Error saving tag:', err);
      throw err;
    }
  };

  const handleDeleteClick = (tag) => { setSelectedTag(tag); setConfirmModalOpen(true); };

  const handleShowContacts = (tag) => { setContactsTag(tag); setContactsDialogOpen(true); };

  const handleConfirmDelete = async () => {
    if (selectedTag) {
      try {
        await api.delete(`/tags/${selectedTag.id}`);
        fetchTags();
      } catch (err) {
        console.error('Error deleting tag:', err);
      }
    }
    setConfirmModalOpen(false);
    setSelectedTag(null);
  };

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>;

  return (
    <>
      <MainCard
        content={false}
        title={`Gerenciamento de Tags (${filteredTags.length})`}
        secondary={
          <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={handleOpenTagModal}>
            Nova Tag
          </Button>
        }
      >
        <CardContent>
          <Grid container spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                onChange={handleSearch}
                placeholder="Buscar tag..."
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
            <TagsTableHead order={order} orderBy={orderBy} onRequestSort={handleRequestSort} />
            <TableBody>
              {stableSort(filteredTags, getComparator(order, orderBy))
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((tag) => (
                  <TableRow hover key={tag.id}>
                    <TableCell align="center">
                      <Typography variant="h5">#{tag.id}</Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="h5">{tag.name}</Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Tooltip title="Ver contatos">
                        <Button
                          size="small"
                          variant="outlined"
                          startIcon={<PeopleAltTwoToneIcon />}
                          onClick={() => handleShowContacts(tag)}
                          sx={{ minWidth: 80 }}
                        >
                          {tag.contacts?.length || 0}
                        </Button>
                      </Tooltip>
                    </TableCell>
                    <TableCell align="center">
                      <Chip label={tag.name} size="small" sx={{ bgcolor: tag.color, color: getContrastText(tag.color), fontWeight: 500 }} />
                    </TableCell>
                    <TableCell align="center" sx={{ pr: 3 }}>
                      <Tooltip title="Editar">
                        <IconButton color="primary" size="large" onClick={() => handleEditTag(tag)}>
                          <EditTwoToneIcon sx={{ fontSize: '1.3rem' }} />
                        </IconButton>
                      </Tooltip>
                      <Tooltip title="Excluir">
                        <IconButton color="error" size="large" onClick={() => handleDeleteClick(tag)}>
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
          count={filteredTags.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          labelRowsPerPage="Linhas por página:"
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
        />
      </MainCard>

      <TagModal open={tagModalOpen} tag={selectedTag} onClose={handleCloseTagModal} onSave={handleSaveTag} />
      <ConfirmationModal
        open={confirmModalOpen}
        title="Excluir Tag"
        message={`Tem certeza que deseja excluir a tag "${selectedTag?.name}"?`}
        onClose={() => setConfirmModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />
      <TagContactsDialog
        open={contactsDialogOpen}
        tag={contactsTag}
        onClose={() => setContactsDialogOpen(false)}
      />
    </>
  );
}
