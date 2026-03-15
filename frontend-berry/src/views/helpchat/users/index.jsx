import React, { useState, useEffect, useReducer, useCallback, useRef } from 'react';
import { getBackendUrl } from 'config';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogTitle from '@mui/material/DialogTitle';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import FormControlLabel from '@mui/material/FormControlLabel';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import InputLabel from '@mui/material/InputLabel';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Select from '@mui/material/Select';
import Stack from '@mui/material/Stack';
import Switch from '@mui/material/Switch';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableContainer from '@mui/material/TableContainer';
import TableHead from '@mui/material/TableHead';
import TablePagination from '@mui/material/TablePagination';
import TableRow from '@mui/material/TableRow';
import TableSortLabel from '@mui/material/TableSortLabel';
import TextField from '@mui/material/TextField';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import { visuallyHidden } from '@mui/utils';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import Avatar from 'ui-component/extended/Avatar';
import { gridSpacing } from 'store/constant';
import api from 'services/api';
import useHelpChatAuth from 'hooks/useHelpChatAuth';

// assets
import AddIcon from '@mui/icons-material/AddTwoTone';
import SearchIcon from '@mui/icons-material/SearchTwoTone';
import EditTwoToneIcon from '@mui/icons-material/EditTwoTone';
import DeleteTwoToneIcon from '@mui/icons-material/DeleteTwoTone';
import CheckCircleTwoToneIcon from '@mui/icons-material/CheckCircleTwoTone';
import CancelTwoToneIcon from '@mui/icons-material/CancelTwoTone';
import ChatBubbleTwoToneIcon from '@mui/icons-material/ChatBubbleTwoTone';
import PersonIcon from '@mui/icons-material/Person';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import MoreHorizOutlinedIcon from '@mui/icons-material/MoreHorizOutlined';
import { IconList, IconLayoutGrid, IconMail, IconClock, IconEdit, IconTrash, IconCamera, IconPhoto } from '@tabler/icons-react';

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
  { id: 'id', label: 'ID', align: 'center', sx: { width: 60 } },
  { id: 'online', label: 'Status', align: 'center', sx: { width: 80 } },
  { id: 'name', label: 'Usuário', align: 'left' },
  { id: 'email', label: 'Email', align: 'left' },
  { id: 'profile', label: 'Perfil', align: 'center', sx: { width: 120 } },
  { id: 'startWork', label: 'Horário', align: 'center', sx: { width: 130 } },
  { id: 'queues', label: 'Filas', align: 'left', disableSorting: true },
];

const UsersTableHead = ({ order, orderBy, onRequestSort }) => {
  const createSortHandler = (property) => (event) => onRequestSort(event, property);
  return (
    <TableHead>
      <TableRow>
        {headCells.map((h) => (
          <TableCell key={h.id} align={h.align} sx={h.sx} sortDirection={orderBy === h.id ? order : false}>
            {h.disableSorting ? h.label : (
              <TableSortLabel active={orderBy === h.id} direction={orderBy === h.id ? order : 'asc'} onClick={createSortHandler(h.id)}>
                {h.label}
                {orderBy === h.id ? <Box component="span" sx={visuallyHidden}>{order === 'desc' ? 'sorted descending' : 'sorted ascending'}</Box> : null}
              </TableSortLabel>
            )}
          </TableCell>
        ))}
        <TableCell align="center" sx={{ pr: 3 }}>Ações</TableCell>
      </TableRow>
    </TableHead>
  );
};

// ==============================|| REDUCER ||============================== //

const reducer = (state, action) => {
  switch (action.type) {
    case 'LOAD_USERS': return action.payload;
    case 'UPDATE_USER': {
      const user = action.payload;
      const idx = state.findIndex((u) => u.id === user.id);
      if (idx !== -1) { const s = [...state]; s[idx] = user; return s; }
      return [user, ...state];
    }
    case 'DELETE_USER': return state.filter((u) => u.id !== action.payload);
    case 'RESET': return [];
    default: return state;
  }
};

// ==============================|| USER CARD COMPONENT ||============================== //

const UserCard = ({ user, onEdit, onDelete }) => {
  const theme = useTheme();
  const [anchorEl, setAnchorEl] = useState(null);
  const coverInputRef = useRef(null);

  const handleMenuClick = (event) => { event.stopPropagation(); setAnchorEl(event.currentTarget); };
  const handleMenuClose = () => setAnchorEl(null);
  const handleEdit = () => { handleMenuClose(); onEdit && onEdit(user); };
  const handleDelete = () => { handleMenuClose(); onDelete && onDelete(user); };

  const handleCoverChange = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const formData = new FormData();
      formData.append('typeArch', 'user');
      formData.append('coverImage', file);
      await api.post(`/users/${user.id}/cover-upload`, formData);
    } catch (err) {
      console.error('Erro ao atualizar capa:', err);
    }
    event.target.value = '';
  };

  const getAvatarUrl = () => {
    if (user.profileImage) {
      return `${getBackendUrl()}/public/company${user.companyId}/user/${user.profileImage}`;
    }
    return null;
  };

  const getCoverUrl = () => {
    if (user.coverImage) {
      return `${getBackendUrl()}/public/company${user.companyId}/user/${user.coverImage}`;
    }
    return null;
  };

  const canDelete = !(user.id === 1 && user.companyId === 1);
  const isAdmin = user.profile === 'admin';
  const coverUrl = getCoverUrl();

  return (
    <Card
      sx={{
        bgcolor: 'grey.50',
        ...theme.applyStyles('dark', { bgcolor: 'background.default' }),
        border: '1px solid',
        borderColor: 'divider',
        textAlign: 'center',
        overflow: 'visible',
        position: 'relative',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        '&:hover': { borderColor: 'primary.main' }
      }}
    >
      {/* Banner */}
      <Box
        sx={{
          height: 125,
          borderRadius: '11px 11px 0 0',
          position: 'relative',
          overflow: 'hidden',
          ...(coverUrl
            ? { backgroundImage: `url(${coverUrl})`, backgroundSize: 'contain', backgroundPosition: 'center', backgroundRepeat: 'no-repeat', backgroundColor: 'rgba(0,0,0,0.3)' }
            : {
                background: isAdmin
                  ? `linear-gradient(135deg, ${theme.vars.palette.primary.dark} 0%, ${theme.vars.palette.primary.main} 50%, ${theme.vars.palette.primary.light} 100%)`
                  : `linear-gradient(135deg, ${theme.vars.palette.grey[600]} 0%, ${theme.vars.palette.grey[400]} 50%, ${theme.vars.palette.grey[300]} 100%)`,
                ...theme.applyStyles('dark', {
                  background: isAdmin
                    ? `linear-gradient(135deg, ${theme.vars.palette.primary.dark} 0%, ${theme.vars.palette.primary.main} 100%)`
                    : `linear-gradient(135deg, ${theme.vars.palette.dark.dark} 0%, ${theme.vars.palette.dark.main} 100%)`
                })
              }
          )
        }}
      >
        {/* Cover change button */}
        <IconButton
          size="small"
          onClick={() => coverInputRef.current?.click()}
          sx={{ position: 'absolute', bottom: 6, left: 6, color: 'rgba(255,255,255,0.8)', bgcolor: 'rgba(0,0,0,0.25)', '&:hover': { color: '#fff', bgcolor: 'rgba(0,0,0,0.45)' } }}
        >
          <IconPhoto size={16} />
        </IconButton>
        <input ref={coverInputRef} type="file" accept="image/*" hidden onChange={handleCoverChange} />
      </Box>

      {/* Menu button - absolute top right */}
      <IconButton
        size="small"
        onClick={handleMenuClick}
        sx={{ position: 'absolute', top: 8, right: 8, color: 'rgba(255,255,255,0.8)', '&:hover': { color: '#fff', bgcolor: 'rgba(255,255,255,0.15)' } }}
      >
        <MoreHorizOutlinedIcon fontSize="small" />
      </IconButton>
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
        <MenuItem onClick={handleEdit}><IconEdit size={18} style={{ marginRight: 8 }} />Editar</MenuItem>
        {canDelete && <MenuItem onClick={handleDelete} sx={{ color: 'error.main' }}><IconTrash size={18} style={{ marginRight: 8 }} />Excluir</MenuItem>}
      </Menu>

      {/* Card Content */}
      <CardContent sx={{ p: 2, pb: '16px !important', flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        <Grid container spacing={gridSpacing} sx={{ flexGrow: 1, alignContent: 'flex-start' }}>
          {/* Avatar overlapping banner */}
          <Grid size={12}>
            <Box sx={{ position: 'relative', display: 'inline-block', mt: '-55px' }}>
              <Avatar alt={user.name} src={getAvatarUrl()} sx={{ width: 72, height: 72, border: '3px solid', borderColor: 'background.paper', margin: '0 auto' }}>
                {user.name?.[0]?.toUpperCase()}
              </Avatar>
              <Box
                sx={{
                  position: 'absolute', bottom: 2, right: 2,
                  width: 14, height: 14, borderRadius: '50%',
                  bgcolor: user.online ? 'success.main' : 'grey.400',
                  border: '2px solid', borderColor: 'background.paper'
                }}
              />
            </Box>
          </Grid>

          {/* Name */}
          <Grid size={12}>
            <Typography variant="h4">{user.name}</Typography>
          </Grid>

          {/* Email */}
          <Grid size={12}>
            <Stack direction="row" justifyContent="center" alignItems="center" spacing={0.5}>
              <IconMail size={14} color="#9e9e9e" />
              <Typography variant="body2" color="textSecondary" noWrap>{user.email}</Typography>
            </Stack>
          </Grid>

          {/* Profile chip + status */}
          <Grid size={12}>
            <Stack direction="row" justifyContent="center" spacing={1}>
              <Chip
                label={isAdmin ? 'Admin' : 'Usuário'}
                size="small"
                color={isAdmin ? 'primary' : 'default'}
                icon={isAdmin ? <AdminPanelSettingsIcon /> : <PersonIcon />}
              />
              {user.online
                ? <Chip label="Online" size="small" color="success" sx={{ height: 24 }} />
                : <Chip label="Offline" size="small" sx={{ height: 24 }} />
              }
            </Stack>
          </Grid>

          {/* Work hours */}
          <Grid size={12}>
            <Stack direction="row" justifyContent="center" alignItems="center" spacing={0.5}>
              <IconClock size={14} color="#9e9e9e" />
              <Typography variant="caption" color="textSecondary">{user.startWork} - {user.endWork}</Typography>
            </Stack>
          </Grid>

          {/* Queue chips */}
          {user.queues && user.queues.length > 0 && (
            <Grid size={12}>
              <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', justifyContent: 'center' }}>
                {user.queues.slice(0, 3).map((queue) => (
                  <Chip key={queue.id} label={queue.name} size="small" sx={{ backgroundColor: queue.color || '#1976d2', color: '#fff', fontSize: '0.7rem', height: 20 }} />
                ))}
                {user.queues.length > 3 && <Chip label={`+${user.queues.length - 3}`} size="small" sx={{ fontSize: '0.7rem', height: 20 }} />}
              </Box>
            </Grid>
          )}
        </Grid>

        {/* Action buttons - always at bottom */}
        <Grid container spacing={1} sx={{ mt: 'auto', pt: 2 }}>
          <Grid size={6}>
            <Button variant="outlined" fullWidth size="small" startIcon={<IconEdit size={16} />} onClick={() => onEdit && onEdit(user)}>Editar</Button>
          </Grid>
          <Grid size={6}>
            <Button variant="outlined" color="secondary" fullWidth size="small" startIcon={<ChatBubbleTwoToneIcon sx={{ fontSize: '16px' }} />}>Mensagem</Button>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  );
};

// ==============================|| HELPCHAT USERS ||============================== //

const HelpChatUsers = () => {
  const theme = useTheme();
  const { user: loggedInUser, socket } = useHelpChatAuth();

  const [viewMode, setViewMode] = useState('list');
  const [users, dispatch] = useReducer(reducer, []);
  const [filteredUsers, setFilteredUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [order, setOrder] = useState('asc');
  const [orderBy, setOrderBy] = useState('name');
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Modal states
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingUser, setDeletingUser] = useState(null);

  // Form states
  const [formData, setFormData] = useState({
    name: '', email: '', password: '', profile: 'user',
    startWork: '00:00', endWork: '23:59', farewellMessage: '',
    allTicket: 'disabled', allowGroup: false, showGroupNotifications: true,
    allHistoric: 'disabled', allUserChat: 'disabled',
    userClosePendingTicket: 'enabled', showDashboard: 'disabled',
    allowRealTime: 'disabled', allowConnections: 'disabled', allowPipeline: 'disabled'
  });
  const [userTab, setUserTab] = useState('general');
  const [queues, setQueues] = useState([]);
  const [selectedQueueIds, setSelectedQueueIds] = useState([]);
  const [whatsapps, setWhatsapps] = useState([]);
  const [selectedWhatsappIds, setSelectedWhatsappIds] = useState([]);
  const [saving, setSaving] = useState(false);
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(null);
  const avatarInputRef = useRef(null);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      let allUsers = [];
      let pageNumber = 1;
      let hasMore = true;
      while (hasMore) {
        const { data } = await api.get('/users/', { params: { searchParam: '', pageNumber } });
        allUsers = [...allUsers, ...(data.users || [])];
        hasMore = data.hasMore;
        pageNumber += 1;
      }
      dispatch({ type: 'LOAD_USERS', payload: allUsers });
    } catch (err) {
      console.error('Erro ao carregar usuários:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  // Fetch queues and whatsapps for form
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [queuesRes, whatsappsRes] = await Promise.all([api.get('/queue'), api.get('/whatsapp')]);
        setQueues(queuesRes.data);
        setWhatsapps(whatsappsRes.data);
      } catch (err) {
        console.error('Erro ao carregar dados:', err);
      }
    };
    fetchData();
  }, []);

  // Filter
  useEffect(() => {
    if (search) {
      const v = search.toLowerCase();
      setFilteredUsers(users.filter((u) => u.name?.toLowerCase().includes(v) || u.email?.toLowerCase().includes(v)));
    } else {
      setFilteredUsers(users);
    }
  }, [users, search]);

  // Socket events
  useEffect(() => {
    if (!socket || !loggedInUser) return;
    const companyId = loggedInUser.companyId;
    const handler = (data) => {
      if (data.action === 'update' || data.action === 'create') dispatch({ type: 'UPDATE_USER', payload: data.user });
      if (data.action === 'delete') dispatch({ type: 'DELETE_USER', payload: +data.userId });
    };
    socket.on(`company-${companyId}-user`, handler);
    return () => { socket.off(`company-${companyId}-user`, handler); };
  }, [socket, loggedInUser]);

  const handleSearch = (e) => { setSearch(e?.target.value || ''); setPage(0); };
  const handleRequestSort = (_, property) => { const isAsc = orderBy === property && order === 'asc'; setOrder(isAsc ? 'desc' : 'asc'); setOrderBy(property); };
  const handleChangePage = (_, newPage) => setPage(newPage);
  const handleChangeRowsPerPage = (e) => { setRowsPerPage(parseInt(e.target.value, 10)); setPage(0); };
  const handleViewModeChange = (_, newMode) => { if (newMode !== null) setViewMode(newMode); };

  const handleOpenUserModal = async (user = null) => {
    setUserTab('general');
    setAvatarFile(null);
    setAvatarPreview(null);
    if (user) {
      // Buscar dados completos do usuário (a listagem não retorna campos de permissão)
      try {
        const { data: fullUser } = await api.get(`/users/${user.id}`);
        setSelectedUser(fullUser);
        setFormData({
          name: fullUser.name || '', email: fullUser.email || '', password: '', profile: fullUser.profile || 'user',
          startWork: fullUser.startWork || '00:00', endWork: fullUser.endWork || '23:59',
          farewellMessage: fullUser.farewellMessage || '',
          allTicket: fullUser.allTicket || 'disabled', allowGroup: fullUser.allowGroup || false,
          showGroupNotifications: fullUser.showGroupNotifications !== false,
          allHistoric: fullUser.allHistoric || 'disabled', allUserChat: fullUser.allUserChat || 'disabled',
          userClosePendingTicket: fullUser.userClosePendingTicket || 'enabled',
          showDashboard: fullUser.showDashboard || 'disabled', allowRealTime: fullUser.allowRealTime || 'disabled',
          allowConnections: fullUser.allowConnections || 'disabled', allowPipeline: fullUser.allowPipeline || 'disabled'
        });
        setSelectedQueueIds(fullUser.queues?.map((q) => q.id) || []);
        setSelectedWhatsappIds(fullUser.whatsapps?.map((w) => w.id) || []);
      } catch (err) {
        console.error('Erro ao carregar dados do usuário:', err);
        return;
      }
    } else {
      setSelectedUser(null);
      setFormData({
        name: '', email: '', password: '', profile: 'user',
        startWork: '00:00', endWork: '23:59', farewellMessage: '',
        allTicket: 'disabled', allowGroup: false, showGroupNotifications: true,
        allHistoric: 'disabled', allUserChat: 'disabled',
        userClosePendingTicket: 'enabled', showDashboard: 'disabled',
        allowRealTime: 'disabled', allowConnections: 'disabled', allowPipeline: 'disabled'
      });
      setSelectedQueueIds([]);
      setSelectedWhatsappIds([]);
    }
    setUserModalOpen(true);
  };

  const handleCloseUserModal = () => { setUserModalOpen(false); setSelectedUser(null); };

  const handleSaveUser = async () => {
    setSaving(true);
    try {
      const userData = { ...formData, queueIds: selectedQueueIds, whatsappIds: selectedWhatsappIds, whatsappId: selectedWhatsappIds[0] || null };
      if (!userData.password) delete userData.password;
      let savedUser;
      if (selectedUser) {
        const { data } = await api.put(`/users/${selectedUser.id}`, userData);
        savedUser = data;
      } else {
        const { data } = await api.post('/users', userData);
        savedUser = data;
      }
      // Upload avatar if changed
      if (avatarFile) {
        const formDataUpload = new FormData();
        formDataUpload.append('userId', savedUser.id);
        formDataUpload.append('typeArch', 'user');
        formDataUpload.append('profileImage', avatarFile);
        await api.post(`/users/${savedUser.id}/media-upload`, formDataUpload);
      }
      handleCloseUserModal();
      fetchUsers();
    } catch (err) {
      console.error('Erro ao salvar usuário:', err);
      alert(err.response?.data?.error || 'Erro ao salvar usuário');
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleRemoveAvatar = async () => {
    if (selectedUser?.profileImage) {
      try {
        await api.delete(`/users/${selectedUser.id}/media-upload`);
      } catch (err) {
        console.error('Erro ao remover avatar:', err);
      }
    }
    setAvatarFile(null);
    setAvatarPreview(null);
  };

  const getModalAvatarUrl = () => {
    if (avatarPreview) return avatarPreview;
    if (selectedUser?.profileImage) {
      return `${getBackendUrl()}/public/company${selectedUser.companyId}/user/${selectedUser.profileImage}`;
    }
    return null;
  };

  const handleDeleteUser = async () => {
    if (!deletingUser) return;
    try {
      await api.delete(`/users/${deletingUser.id}`);
      setDeleteModalOpen(false);
      setDeletingUser(null);
      fetchUsers();
    } catch (err) {
      console.error('Erro ao excluir usuário:', err);
      alert(err.response?.data?.error || 'Erro ao excluir usuário');
    }
  };

  const getProfileLabel = (profile) => profile === 'admin' ? 'Administrador' : 'Usuário';

  const getAvatarUrl = (user) => {
    if (user.profileImage) return `${getBackendUrl()}/public/company${user.companyId}/user/${user.profileImage}`;
    return null;
  };

  if (loggedInUser?.profile !== 'admin') {
    return <MainCard title="Acesso Negado"><Typography>Você não tem permissão para acessar esta página.</Typography></MainCard>;
  }

  if (loading) return <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>;

  return (
    <>
      <MainCard
        content={false}
        title={`Usuários (${filteredUsers.length})`}
        secondary={
          <Stack direction="row" spacing={1} alignItems="center">
            <ToggleButtonGroup value={viewMode} exclusive onChange={handleViewModeChange} size="small">
              <ToggleButton value="list" aria-label="list view"><IconList size={18} /></ToggleButton>
              <ToggleButton value="card" aria-label="card view"><IconLayoutGrid size={18} /></ToggleButton>
            </ToggleButtonGroup>
            <Button variant="contained" size="small" startIcon={<AddIcon />} onClick={() => handleOpenUserModal()}>
              Novo Usuário
            </Button>
          </Stack>
        }
      >
        <CardContent>
          <Grid container spacing={2} sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Grid size={{ xs: 12, sm: 6 }}>
              <TextField
                onChange={handleSearch} placeholder="Buscar usuário..." value={search} size="small"
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" /></InputAdornment> } }}
              />
            </Grid>
          </Grid>
        </CardContent>

        {viewMode === 'card' ? (
          <CardContent>
            <Grid container spacing={gridSpacing}>
              {stableSort(filteredUsers, getComparator(order, orderBy))
                .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                .map((user) => (
                  <Grid key={user.id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }} sx={{ display: 'flex' }}>
                    <UserCard user={user} onEdit={handleOpenUserModal} onDelete={(u) => { setDeletingUser(u); setDeleteModalOpen(true); }} />
                  </Grid>
                ))}
              {filteredUsers.length === 0 && (
                <Grid size={12}>
                  <Typography color="textSecondary" align="center" sx={{ py: 4 }}>Nenhum usuário encontrado</Typography>
                </Grid>
              )}
            </Grid>
          </CardContent>
        ) : (
          <TableContainer>
            <Table sx={{ minWidth: 750 }}>
              <UsersTableHead order={order} orderBy={orderBy} onRequestSort={handleRequestSort} />
              <TableBody>
                {stableSort(filteredUsers, getComparator(order, orderBy))
                  .slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage)
                  .map((user) => (
                    <TableRow hover key={user.id}>
                      <TableCell align="center">
                        <Typography variant="h5">#{user.id}</Typography>
                      </TableCell>
                      <TableCell align="center">
                        {user.online ? (
                          <Tooltip title="Online"><CheckCircleTwoToneIcon color="success" sx={{ fontSize: '1.3rem' }} /></Tooltip>
                        ) : (
                          <Tooltip title="Offline"><CancelTwoToneIcon sx={{ fontSize: '1.3rem', color: 'grey.400' }} /></Tooltip>
                        )}
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={1.5} alignItems="center">
                          <Avatar src={getAvatarUrl(user)} alt={user.name} size="sm">{user.name?.charAt(0).toUpperCase()}</Avatar>
                          <Typography variant="subtitle2">{user.name}</Typography>
                        </Stack>
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell align="center">
                        <Chip label={getProfileLabel(user.profile)} size="small" color={user.profile === 'admin' ? 'primary' : 'default'} />
                      </TableCell>
                      <TableCell align="center">
                        <Typography variant="caption">{user.startWork} - {user.endWork}</Typography>
                      </TableCell>
                      <TableCell>
                        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                          {user.queues?.slice(0, 2).map((queue) => (
                            <Chip key={queue.id} label={queue.name} size="small" sx={{ backgroundColor: queue.color || '#1976d2', color: '#fff', fontSize: '0.7rem', height: 20 }} />
                          ))}
                          {user.queues?.length > 2 && <Chip label={`+${user.queues.length - 2}`} size="small" sx={{ fontSize: '0.7rem', height: 20 }} />}
                        </Box>
                      </TableCell>
                      <TableCell align="center" sx={{ pr: 3 }}>
                        <Tooltip title="Editar">
                          <IconButton color="primary" size="large" onClick={() => handleOpenUserModal(user)}>
                            <EditTwoToneIcon sx={{ fontSize: '1.3rem' }} />
                          </IconButton>
                        </Tooltip>
                        {!(user.id === 1 && user.companyId === 1) && (
                          <Tooltip title="Excluir">
                            <IconButton color="error" size="large" onClick={() => { setDeletingUser(user); setDeleteModalOpen(true); }}>
                              <DeleteTwoToneIcon sx={{ fontSize: '1.3rem' }} />
                            </IconButton>
                          </Tooltip>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>
        )}

        <TablePagination
          rowsPerPageOptions={[5, 10, 25]}
          component="div"
          count={filteredUsers.length}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={handleChangePage}
          onRowsPerPageChange={handleChangeRowsPerPage}
          labelRowsPerPage="Linhas por página:"
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} de ${count}`}
        />
      </MainCard>

      {/* User Modal */}
      <Dialog open={userModalOpen} onClose={handleCloseUserModal} maxWidth="sm" fullWidth>
        <DialogTitle>{selectedUser ? 'Editar Usuário' : 'Novo Usuário'}</DialogTitle>
        <DialogContent>
          {/* Avatar Section */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 2, mt: 1 }}>
            <Box sx={{ position: 'relative', display: 'inline-block' }}>
              <Avatar
                src={getModalAvatarUrl()}
                sx={{ width: 64, height: 64, bgcolor: 'primary.main', fontSize: '1.5rem', cursor: 'pointer' }}
                onClick={() => avatarInputRef.current?.click()}
              >
                {formData.name?.[0]?.toUpperCase() || <PersonIcon />}
              </Avatar>
              <IconButton
                size="small"
                sx={{
                  position: 'absolute', bottom: -2, right: -2,
                  bgcolor: 'primary.main', color: '#fff', width: 24, height: 24,
                  '&:hover': { bgcolor: 'primary.dark' }
                }}
                onClick={() => avatarInputRef.current?.click()}
              >
                <IconCamera size={14} />
              </IconButton>
              <input ref={avatarInputRef} type="file" accept="image/*" hidden onChange={handleAvatarChange} />
            </Box>
            <Box>
              <Typography variant="h5">{formData.name || 'Novo Usuário'}</Typography>
              <Typography variant="caption" color="text.secondary">{formData.email || 'email@exemplo.com'}</Typography>
              {(avatarPreview || selectedUser?.profileImage) && (
                <Typography variant="caption" color="error" sx={{ display: 'block', cursor: 'pointer', mt: 0.5 }} onClick={handleRemoveAvatar}>
                  Remover foto
                </Typography>
              )}
            </Box>
          </Box>

          <Tabs value={userTab} onChange={(_, v) => setUserTab(v)} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
            <Tab label="Geral" value="general" />
            <Tab label="Permissões" value="permissions" />
          </Tabs>

          {userTab === 'general' && (
            <Grid container spacing={2}>
              <Grid size={12}>
                <Typography variant="subtitle1" sx={{ mb: 1 }}>Dados Pessoais</Typography>
                <Divider sx={{ mb: 2 }} />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField fullWidth label="Nome" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField fullWidth label="Email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField fullWidth label="Senha" type="password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} helperText={selectedUser ? 'Deixe em branco para manter a senha atual' : ''} required={!selectedUser} />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>Perfil</InputLabel>
                  <Select value={formData.profile} label="Perfil" onChange={(e) => setFormData({ ...formData, profile: e.target.value })}>
                    <MenuItem value="admin">Administrador</MenuItem>
                    <MenuItem value="user">Usuário</MenuItem>
                  </Select>
                </FormControl>
              </Grid>

              <Grid size={12}>
                <Typography variant="subtitle1" sx={{ mb: 1, mt: 2 }}>Configurações</Typography>
                <Divider sx={{ mb: 2 }} />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>Filas</InputLabel>
                  <Select multiple value={selectedQueueIds} label="Filas" onChange={(e) => setSelectedQueueIds(e.target.value)}
                    renderValue={(selected) => queues.filter((q) => selected.includes(q.id)).map((q) => q.name).join(', ')}>
                    {queues.map((queue) => <MenuItem key={queue.id} value={queue.id}>{queue.name}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <FormControl fullWidth>
                  <InputLabel>Conexões WhatsApp</InputLabel>
                  <Select multiple value={selectedWhatsappIds} label="Conexões WhatsApp" onChange={(e) => setSelectedWhatsappIds(e.target.value)}
                    renderValue={(selected) => whatsapps.filter((w) => selected.includes(w.id)).map((w) => w.name).join(', ')}>
                    {whatsapps.map((w) => <MenuItem key={w.id} value={w.id}>{w.name}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField fullWidth label="Início do Expediente" type="time" value={formData.startWork} onChange={(e) => setFormData({ ...formData, startWork: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <TextField fullWidth label="Fim do Expediente" type="time" value={formData.endWork} onChange={(e) => setFormData({ ...formData, endWork: e.target.value })} slotProps={{ inputLabel: { shrink: true } }} />
              </Grid>
              <Grid size={12}>
                <TextField fullWidth label="Mensagem de Despedida" value={formData.farewellMessage} onChange={(e) => setFormData({ ...formData, farewellMessage: e.target.value })} multiline rows={2} />
              </Grid>
            </Grid>
          )}

          {userTab === 'permissions' && (
            <Grid container spacing={1.5}>
              <Grid size={12}>
                <Tooltip title="Quando ativado, permite visualizar tickets sem fila atribuída. Caso contrário, o usuário só verá tickets de suas filas." arrow placement="top">
                  <FormControlLabel
                    control={<Switch checked={formData.allTicket === 'enabled'} onChange={(e) => setFormData({ ...formData, allTicket: e.target.checked ? 'enabled' : 'disabled' })} />}
                    label="Visualizar chamados sem fila"
                    sx={{ width: '100%', ml: 0, py: 0.5, borderBottom: '1px solid', borderColor: 'divider' }}
                  />
                </Tooltip>
              </Grid>
              <Grid size={12}>
                <Tooltip title="Quando ativado, permite ver todo o histórico de tickets, incluindo tickets de outros atendentes e de todas as filas" arrow placement="top">
                  <FormControlLabel
                    control={<Switch checked={formData.allHistoric === 'enabled'} onChange={(e) => setFormData({ ...formData, allHistoric: e.target.checked ? 'enabled' : 'disabled' })} />}
                    label="Ver conversas de outras filas"
                    sx={{ width: '100%', ml: 0, py: 0.5, borderBottom: '1px solid', borderColor: 'divider' }}
                  />
                </Tooltip>
              </Grid>
              <Grid size={12}>
                <Tooltip title="Quando ativado, permite ver e responder a conversas de outros atendentes, mas apenas nas filas a que o usuário tem acesso" arrow placement="top">
                  <FormControlLabel
                    control={<Switch checked={formData.allUserChat === 'enabled'} onChange={(e) => setFormData({ ...formData, allUserChat: e.target.checked ? 'enabled' : 'disabled' })} />}
                    label="Ver conversas de outros usuários"
                    sx={{ width: '100%', ml: 0, py: 0.5, borderBottom: '1px solid', borderColor: 'divider' }}
                  />
                </Tooltip>
              </Grid>
              <Grid size={12}>
                <Tooltip title="Quando ativado, permite acessar e responder a conversas em grupo. Se desativado, mensagens de grupo não serão exibidas." arrow placement="top">
                  <FormControlLabel
                    control={<Switch checked={formData.allowGroup} onChange={(e) => setFormData({ ...formData, allowGroup: e.target.checked })} />}
                    label="Permitir Grupos"
                    sx={{ width: '100%', ml: 0, py: 0.5, borderBottom: '1px solid', borderColor: 'divider' }}
                  />
                </Tooltip>
              </Grid>
              <Grid size={12}>
                <Tooltip title="Quando desativado, o usuário não receberá notificações sonoras e alertas de mensagens recebidas em grupos do WhatsApp" arrow placement="top">
                  <FormControlLabel
                    control={<Switch checked={formData.showGroupNotifications} onChange={(e) => setFormData({ ...formData, showGroupNotifications: e.target.checked })} />}
                    label="Notificações de Grupos"
                    sx={{ width: '100%', ml: 0, py: 0.5, borderBottom: '1px solid', borderColor: 'divider' }}
                  />
                </Tooltip>
              </Grid>
              <Grid size={12}>
                <Tooltip title="Quando ativado, permite fechar tickets pendentes" arrow placement="top">
                  <FormControlLabel
                    control={<Switch checked={formData.userClosePendingTicket === 'enabled'} onChange={(e) => setFormData({ ...formData, userClosePendingTicket: e.target.checked ? 'enabled' : 'disabled' })} />}
                    label="Permitir fechar tickets pendentes"
                    sx={{ width: '100%', ml: 0, py: 0.5, borderBottom: '1px solid', borderColor: 'divider' }}
                  />
                </Tooltip>
              </Grid>
              <Grid size={12}>
                <Tooltip title="Quando ativado, permite realizar ações nas conexões (conectar, desconectar, etc.)" arrow placement="top">
                  <FormControlLabel
                    control={<Switch checked={formData.allowConnections === 'enabled'} onChange={(e) => setFormData({ ...formData, allowConnections: e.target.checked ? 'enabled' : 'disabled' })} />}
                    label="Permitir ações nas conexões"
                    sx={{ width: '100%', ml: 0, py: 0.5, borderBottom: '1px solid', borderColor: 'divider' }}
                  />
                </Tooltip>
              </Grid>
              <Grid size={12}>
                <Tooltip title="Quando ativado, permite visualizar o dashboard" arrow placement="top">
                  <FormControlLabel
                    control={<Switch checked={formData.showDashboard === 'enabled'} onChange={(e) => setFormData({ ...formData, showDashboard: e.target.checked ? 'enabled' : 'disabled' })} />}
                    label="Ver Dashboard"
                    sx={{ width: '100%', ml: 0, py: 0.5, borderBottom: '1px solid', borderColor: 'divider' }}
                  />
                </Tooltip>
              </Grid>
              <Grid size={12}>
                <Tooltip title="Quando ativado, permite visualizar o painel de atendimentos em tempo real" arrow placement="top">
                  <FormControlLabel
                    control={<Switch checked={formData.allowRealTime === 'enabled'} onChange={(e) => setFormData({ ...formData, allowRealTime: e.target.checked ? 'enabled' : 'disabled' })} />}
                    label="Ver Painel de Atendimentos"
                    sx={{ width: '100%', ml: 0, py: 0.5, borderBottom: '1px solid', borderColor: 'divider' }}
                  />
                </Tooltip>
              </Grid>
              <Grid size={12}>
                <Tooltip title="Quando ativado, permite acessar o pipeline" arrow placement="top">
                  <FormControlLabel
                    control={<Switch checked={formData.allowPipeline === 'enabled'} onChange={(e) => setFormData({ ...formData, allowPipeline: e.target.checked ? 'enabled' : 'disabled' })} />}
                    label="Pipeline"
                    sx={{ width: '100%', ml: 0, py: 0.5 }}
                  />
                </Tooltip>
              </Grid>
            </Grid>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={handleCloseUserModal}>Cancelar</Button>
          <Button variant="contained" onClick={handleSaveUser} disabled={saving}>
            {saving ? <CircularProgress size={20} /> : 'Salvar'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog open={deleteModalOpen} onClose={() => setDeleteModalOpen(false)}>
        <DialogTitle>Excluir Usuário</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Tem certeza que deseja excluir o usuário <strong>{deletingUser?.name}</strong>? Esta ação não pode ser desfeita.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteModalOpen(false)}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={handleDeleteUser}>Excluir</Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default HelpChatUsers;
