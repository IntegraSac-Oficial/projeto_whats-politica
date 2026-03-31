import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';

// material-ui
import { useColorScheme, useTheme, alpha } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import Collapse from '@mui/material/Collapse';
import Grid from '@mui/material/Grid';
import InputAdornment from '@mui/material/InputAdornment';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import OutlinedInput from '@mui/material/OutlinedInput';
import Pagination from '@mui/material/Pagination';
import Stack from '@mui/material/Stack';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Table from '@mui/material/Table';
import TableBody from '@mui/material/TableBody';
import TableContainer from '@mui/material/TableContainer';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import { ThemeMode } from 'config';
import useConfig from 'hooks/useConfig';
import { gridSpacing } from 'store/constant';
import api from 'services/api';
import ContactCard from './ContactCard';
import ContactList, { ContactListHeader } from './ContactList';
import ContactDetails from './ContactDetails';
import ContactModal from './ContactModal';
import AssignTagsModal from './AssignTagsModal';
import AddToContactListModal from './AddToContactListModal';
import NewTicketModal from '../tickets/NewTicketModal';

// assets
import {
  IconSearch, IconPlus, IconUpload, IconDownload,
  IconList, IconLayoutGrid, IconTag, IconX,
  IconRefresh, IconFileSpreadsheet, IconTags, IconListDetails, IconTrash,
  IconUsers, IconUserCheck, IconUserOff
} from '@tabler/icons-react';

// ==============================|| CONTACTS PAGE ||============================== //

export default function ContactsPage() {
  const theme = useTheme();
  const { colorScheme } = useColorScheme();
  const { state: { borderRadius } } = useConfig();
  const navigate = useNavigate();

  // View mode
  const [viewMode, setViewMode] = useState('list');

  // Contacts data
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchParam, setSearchParam] = useState('');
  const [pageNumber, setPageNumber] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalContacts, setTotalContacts] = useState(0);

  // Selected contact for details/edit
  const [selectedContact, setSelectedContact] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [showEdit, setShowEdit] = useState(false);

  // Modal for add/edit
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [editingContact, setEditingContact] = useState(null);

  // Toolbar toggles
  const [showSearch, setShowSearch] = useState(false);
  const [showTags, setShowTags] = useState(false);

  // Import/Export menu
  const [anchorEl, setAnchorEl] = useState(null);

  // Multi-select
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectAll, setSelectAll] = useState(false);

  // Tags filter
  const [selectedTags, setSelectedTags] = useState([]);
  const [availableTags, setAvailableTags] = useState([]);

  // Bulk action modals
  const [assignTagsModalOpen, setAssignTagsModalOpen] = useState(false);
  const [addToListModalOpen, setAddToListModalOpen] = useState(false);

  // New ticket modal
  const [newTicketModalOpen, setNewTicketModalOpen] = useState(false);
  const [ticketContact, setTicketContact] = useState(null);

  // Delete all confirmation dialog
  const [deleteAllDialogOpen, setDeleteAllDialogOpen] = useState(false);

  // Sort: letters first (A-Z), then numbers/symbols
  const sortedContacts = useMemo(() => {
    return [...contacts].sort((a, b) => {
      const nameA = (a.name || '').toUpperCase();
      const nameB = (b.name || '').toUpperCase();
      const aIsLetter = /^[A-ZÀ-Ú]/.test(nameA);
      const bIsLetter = /^[A-ZÀ-Ú]/.test(nameB);
      if (aIsLetter && !bIsLetter) return -1;
      if (!aIsLetter && bIsLetter) return 1;
      return nameA.localeCompare(nameB, 'pt-BR');
    });
  }, [contacts]);

  // Fetch contacts
  const fetchContacts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/contacts/', {
        params: { searchParam, pageNumber, contactTag: JSON.stringify(selectedTags) }
      });
      setContacts(data.contacts || []);
      setTotalContacts(data.count || 0);
      setTotalPages(Math.ceil((data.count || 0) / 20));
    } catch (err) {
      console.error('Error fetching contacts:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch tags
  const fetchTags = async () => {
    try {
      const { data } = await api.get('/tags/');
      setAvailableTags(data.tags || data || []);
    } catch (err) {
      console.error('Error fetching tags:', err);
    }
  };

  useEffect(() => { fetchContacts(); }, [searchParam, pageNumber, selectedTags]);
  useEffect(() => { fetchTags(); }, []);

  // Handlers
  const handleSearch = (e) => { setSearchParam(e.target.value); setPageNumber(1); };

  const handleContactClick = (contact) => {
    setSelectedContact(contact);
    setShowDetails(true);
    setShowEdit(false);
  };

  const handleEditClick = () => { setShowDetails(false); setShowEdit(true); };
  const handleClosePanel = () => { setShowDetails(false); setShowEdit(false); setSelectedContact(null); };

  const handleStartConversation = (contact) => {
    setTicketContact(contact);
    setNewTicketModalOpen(true);
  };

  const handleTicketCreated = (ticket) => {
    if (ticket?.uuid) navigate(`/helpchat/tickets/${ticket.uuid}`);
    else if (ticket?.id) navigate(`/helpchat/tickets`);
  };

  const handleAddContact = () => { navigate('/helpchat/contacts/new'); };
  const handleEditContact = (contact) => { navigate(`/helpchat/contacts/${contact.id}/edit`); };

  const handleSaveContact = async () => {
    fetchContacts();
    setContactModalOpen(false);
    if (showEdit) { setShowEdit(false); setShowDetails(true); }
  };

  const handleDeleteContact = async (contactId) => {
    if (!window.confirm('Tem certeza que deseja excluir este contato?')) return;
    try {
      await api.delete(`/contacts/${contactId}`);
      fetchContacts();
      handleClosePanel();
    } catch (err) {
      console.error('Error deleting contact:', err);
    }
  };

  const handleDeleteAll = async () => {
    try {
      if (selectAll) {
        await api.delete('/contacts-all');
      } else {
        await Promise.all(selectedIds.map(id => api.delete(`/contacts/${id}`)));
      }
      setSelectedIds([]);
      setSelectAll(false);
      setDeleteAllDialogOpen(false);
      fetchContacts();
    } catch (err) {
      console.error('Error deleting contacts:', err);
    }
  };

  const handleBlockContact = async (contactId, block) => {
    try {
      await api.put(`/contacts/block/${contactId}`, { active: !block });
      fetchContacts();
    } catch (err) {
      console.error('Error blocking contact:', err);
    }
  };

  const handleImportFromPhone = async () => {
    setAnchorEl(null);
    try { await api.post('/contacts/import'); fetchContacts(); } catch (err) { console.error(err); }
  };

  const handleImportExcel = () => {
    setAnchorEl(null);
    navigate('/helpchat/contacts/import');
  };

  const handleExportExcel = async () => {
    setAnchorEl(null);
    try {
      const allContacts = [];
      let page = 1;
      let hasMore = true;
      while (hasMore) {
        const { data } = await api.get('/contacts/', {
          params: { searchParam: '', pageNumber: page, contactTag: JSON.stringify(selectedTags) }
        });
        const items = data.contacts || [];
        items.forEach((c) => {
          const tags = c.tags?.map(t => t.name).join(', ') || '';
          allContacts.push({ name: c.name, number: c.number, email: c.email || '', tags });
        });
        const totalPages = Math.ceil((data.count || 0) / 20);
        page++;
        hasMore = page <= totalPages;
      }
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(allContacts);
      XLSX.utils.book_append_sheet(wb, ws, 'Contatos');
      XLSX.writeFile(wb, 'backup_contatos.xlsx');
    } catch (err) {
      console.error('Erro ao exportar Excel:', err);
    }
  };

  // Multi-select
  const handleSelectAll = (e) => {
    if (e.target.checked) { setSelectedIds(sortedContacts.map(c => c.id)); setSelectAll(true); }
    else { setSelectedIds([]); setSelectAll(false); }
  };

  const handleSelectContact = (contactId) => {
    setSelectedIds(prev => prev.includes(contactId) ? prev.filter(id => id !== contactId) : [...prev, contactId]);
  };

  const handleTagFilter = (tagId) => {
    setSelectedTags(prev => prev.includes(tagId) ? prev.filter(id => id !== tagId) : [...prev, tagId]);
    setPageNumber(1);
  };

  // Bulk actions
  const handleAssignTagsComplete = () => { setSelectedIds([]); setSelectAll(false); fetchContacts(); };
  const handleAddToListComplete = () => { setSelectedIds([]); setSelectAll(false); };

  // Avatar button style helper
  const avatarSx = (active = false) => ({
    ...theme.typography.commonAvatar,
    ...theme.typography.mediumAvatar,
    transition: 'all .2s ease-in-out',
    bgcolor: active ? 'primary.main' : 'transparent',
    color: active ? 'primary.contrastText' : 'text.secondary',
    cursor: 'pointer',
    '&:hover': {
      bgcolor: active ? 'primary.dark' : 'grey.100',
      color: active ? 'primary.contrastText' : 'primary.main'
    },
    ...theme.applyStyles('dark', {
      bgcolor: active ? 'primary.main' : 'transparent',
      '&:hover': { bgcolor: active ? 'primary.dark' : 'dark.800' }
    })
  });

  return (
    <MainCard
      content={false}
      sx={{
        bgcolor: 'grey.50',
        borderRadius: `${borderRadius}px`,
        ...theme.applyStyles('dark', { bgcolor: 'dark.main' })
      }}
      border={colorScheme === ThemeMode.LIGHT}
    >
      <Box sx={{ p: 2, pb: 1.5 }}>
        <Stack spacing={1.5}>
          {/* Gradient Header with Stats */}
          <Box sx={{
            background: `linear-gradient(135deg, ${theme.palette.primary.dark} 0%, ${theme.palette.secondary.dark} 100%)`,
            borderRadius: 2, p: 2.5, color: '#fff', position: 'relative', overflow: 'hidden',
            '&:after': { content: '""', position: 'absolute', width: 210, height: 210, background: 'rgba(255,255,255,0.08)', borderRadius: '50%', top: -85, right: -95, animation: 'pulse 4s ease-in-out infinite' },
            '&:before': { content: '""', position: 'absolute', width: 210, height: 210, background: 'rgba(255,255,255,0.05)', borderRadius: '50%', bottom: -125, left: -15, opacity: 0.5, animation: 'pulse 4s ease-in-out infinite 1s' },
            '@keyframes pulse': { '0%, 100%': { transform: 'scale(1)', opacity: 0.5 }, '50%': { transform: 'scale(1.05)', opacity: 0.8 } }
          }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ position: 'relative', zIndex: 1 }}>
              <Box>
                <Typography variant="h2" sx={{ color: '#fff', mb: 0.5 }}>Contatos</Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                  Gerencie seus contatos e conexões
                </Typography>
              </Box>
              <Stack direction="row" spacing={3}>
                <Box sx={{ textAlign: 'center' }}>
                  <Avatar sx={{ width: 48, height: 48, bgcolor: 'rgba(255,255,255,0.15)', mx: 'auto', mb: 0.5 }}>
                    <IconUsers size={24} color="#fff" />
                  </Avatar>
                  <Typography variant="h3" sx={{ color: '#fff' }}>{totalContacts}</Typography>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>Total</Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <Avatar sx={{ width: 48, height: 48, bgcolor: 'rgba(255,255,255,0.15)', mx: 'auto', mb: 0.5 }}>
                    <IconUserCheck size={24} color="#fff" />
                  </Avatar>
                  <Typography variant="h3" sx={{ color: '#fff' }}>{contacts.filter(c => c.active !== false).length}</Typography>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>Ativos</Typography>
                </Box>
                <Box sx={{ textAlign: 'center' }}>
                  <Avatar sx={{ width: 48, height: 48, bgcolor: 'rgba(255,255,255,0.15)', mx: 'auto', mb: 0.5 }}>
                    <IconUserOff size={24} color="#fff" />
                  </Avatar>
                  <Typography variant="h3" sx={{ color: '#fff' }}>{contacts.filter(c => c.active === false).length}</Typography>
                  <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>Bloqueados</Typography>
                </Box>
              </Stack>
            </Stack>
          </Box>

          {/* Toolbar */}
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              {/* Add */}
              <Button variant="contained" size="small" startIcon={<IconPlus stroke={1.5} size={18} />} onClick={handleAddContact}
                sx={{ bgcolor: 'rgba(255,255,255,0.9)', color: theme.palette.primary.dark, '&:hover': { bgcolor: '#fff' } }}>
                Novo Contato
              </Button>
            </Box>

            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
              {/* Search Toggle */}
              <Tooltip title={showSearch ? 'Fechar pesquisa' : 'Pesquisar'}>
                <Avatar variant="rounded" onClick={() => { setShowSearch(p => !p); if (showSearch) setSearchParam(''); }} sx={avatarSx(showSearch)}>
                  <IconSearch stroke={1.5} size={22} />
                </Avatar>
              </Tooltip>

              {/* Tags Toggle */}
              <Tooltip title={showTags ? 'Ocultar tags' : 'Filtrar por tags'}>
                <Badge badgeContent={selectedTags.length} color="primary" max={9}>
                  <Avatar variant="rounded" onClick={() => setShowTags(p => !p)} sx={avatarSx(showTags || selectedTags.length > 0)}>
                    <IconTag stroke={1.5} size={22} />
                  </Avatar>
                </Badge>
              </Tooltip>

              {/* Import/Export */}
              <Tooltip title="Importar / Exportar">
                <Avatar variant="rounded" onClick={(e) => setAnchorEl(e.currentTarget)} sx={avatarSx()}>
                  <IconFileSpreadsheet stroke={1.5} size={22} />
                </Avatar>
              </Tooltip>
              <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
                <MenuItem onClick={handleImportFromPhone}>
                  <IconUpload size={18} style={{ marginRight: 8 }} /> Importar do Telefone
                </MenuItem>
                <MenuItem onClick={handleImportExcel}>
                  <IconUpload size={18} style={{ marginRight: 8 }} /> Importar Excel
                </MenuItem>
                <MenuItem onClick={handleExportExcel}>
                  <IconDownload size={18} style={{ marginRight: 8 }} /> Exportar Excel
                </MenuItem>
              </Menu>

              {/* Refresh */}
              <Tooltip title="Atualizar">
                <Avatar variant="rounded" onClick={() => fetchContacts()} sx={avatarSx()}>
                  <IconRefresh stroke={1.5} size={22} />
                </Avatar>
              </Tooltip>

              {/* View Toggle */}
              <ToggleButtonGroup value={viewMode} exclusive onChange={(_, v) => v && setViewMode(v)} size="small">
                <ToggleButton value="card" aria-label="card view"><IconLayoutGrid size={18} /></ToggleButton>
                <ToggleButton value="list" aria-label="list view"><IconList size={18} /></ToggleButton>
              </ToggleButtonGroup>
            </Stack>
          </Stack>

          {/* Search Field - Collapsible */}
          <Collapse in={showSearch}>
            <OutlinedInput
              fullWidth
              size="small"
              placeholder="Buscar por nome, número ou email..."
              value={searchParam}
              onChange={handleSearch}
              autoFocus
              startAdornment={<InputAdornment position="start"><IconSearch stroke={1.5} size={16} /></InputAdornment>}
              endAdornment={searchParam && (
                <InputAdornment position="end">
                  <Avatar
                    variant="rounded"
                    onClick={() => { setSearchParam(''); }}
                    sx={{ ...theme.typography.smallAvatar, bgcolor: 'orange.light', color: 'orange.dark', cursor: 'pointer', '&:hover': { bgcolor: 'orange.dark', color: 'orange.light' } }}
                  >
                    <IconX stroke={1.5} size={16} />
                  </Avatar>
                </InputAdornment>
              )}
              sx={{ '& .MuiOutlinedInput-input': { py: 1, fontSize: '0.875rem' } }}
            />
          </Collapse>

          {/* Tags Filter - Collapsible */}
          <Collapse in={showTags && availableTags.length > 0}>
            <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
              {availableTags.map(tag => (
                <Chip
                  key={tag.id}
                  label={tag.name}
                  size="small"
                  onClick={() => handleTagFilter(tag.id)}
                  color={selectedTags.includes(tag.id) ? 'primary' : 'default'}
                  variant={selectedTags.includes(tag.id) ? 'filled' : 'outlined'}
                  sx={{
                    backgroundColor: selectedTags.includes(tag.id) ? tag.color : 'transparent',
                    borderColor: tag.color
                  }}
                />
              ))}
              {selectedTags.length > 0 && (
                <Chip label="Limpar" size="small" variant="outlined" color="error" onClick={() => { setSelectedTags([]); setPageNumber(1); }} />
              )}
            </Box>
          </Collapse>

          {/* Bulk actions bar - visible when contacts selected */}
          <Collapse in={selectedIds.length > 0}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
              <Chip label={`${selectedIds.length} selecionado(s)`} color="primary" size="small" />
              <Button variant="contained" size="small" startIcon={<IconTags stroke={1.5} size={16} />} onClick={() => setAssignTagsModalOpen(true)}>
                Atribuir Tags
              </Button>
              <Button variant="contained" size="small" startIcon={<IconListDetails stroke={1.5} size={16} />} onClick={() => setAddToListModalOpen(true)}>
                Adicionar à Lista
              </Button>
              <Button variant="contained" size="small" color="error" startIcon={<IconTrash stroke={1.5} size={16} />} onClick={() => setDeleteAllDialogOpen(true)}>
                {selectAll ? 'Excluir todos' : `Excluir ${selectedIds.length}`}
              </Button>
              <Button variant="outlined" size="small" color="error" onClick={() => { setSelectedIds([]); setSelectAll(false); }}>
                Limpar seleção
              </Button>
            </Stack>
          </Collapse>
        </Stack>
      </Box>

      {/* Content */}
      <Box sx={{ px: 2, pb: 2 }}>
        <Grid container spacing={gridSpacing}>
          {/* Main content area */}
          <Grid sx={{ display: showDetails || showEdit ? { xs: 'none', md: 'flex' } : 'flex', minWidth: 0, flex: '1 1 auto' }} size="grow">
            <Grid container spacing={gridSpacing}>
              {/* Contacts display */}
              {loading ? (
                <Grid size={12}>
                  <Stack sx={{ height: 200, justifyContent: 'center', alignItems: 'center' }}>
                    <CircularProgress size={32} />
                  </Stack>
                </Grid>
              ) : sortedContacts.length === 0 ? (
                <Grid size={12}>
                  <Typography color="textSecondary" align="center" sx={{ py: 4 }}>
                    Nenhum contato encontrado
                  </Typography>
                </Grid>
              ) : viewMode === 'card' ? (
                <Grid size={12}>
                  <Grid container direction="row" spacing={gridSpacing}>
                    {sortedContacts.map((contact) => (
                      <Grid key={contact.id} sx={{ display: 'flex', minWidth: 280 }} size={{ xs: 12, sm: 6, md: showDetails || showEdit ? 12 : 6, lg: showDetails || showEdit ? 6 : 4, xl: showDetails || showEdit ? 6 : 4 }}>
                        <ContactCard
                          contact={contact}
                          onActive={() => handleStartConversation(contact)}
                          onClick={() => handleContactClick(contact)}
                          onEdit={() => handleEditContact(contact)}
                          onBlock={() => handleBlockContact(contact.id, contact.active)}
                          onDelete={() => handleDeleteContact(contact.id)}
                        />
                      </Grid>
                    ))}
                  </Grid>
                </Grid>
              ) : (
                <Grid size={12}>
                  <TableContainer sx={{ width: '100%', overflowX: 'auto' }}>
                    <Table sx={{ minWidth: 900, tableLayout: 'fixed' }}>
                      <ContactListHeader
                        onSelectAll={handleSelectAll}
                        selectAll={selectAll}
                        indeterminate={selectedIds.length > 0 && selectedIds.length < contacts.length}
                      />
                      <TableBody>
                        {sortedContacts.map((contact) => (
                          <ContactList
                            key={contact.id}
                            contact={contact}
                            selected={selectedIds.includes(contact.id)}
                            onSelect={() => handleSelectContact(contact.id)}
                            onActive={() => handleStartConversation(contact)}
                            onClick={() => handleContactClick(contact)}
                            onEdit={() => handleEditContact(contact)}
                            onDelete={() => handleDeleteContact(contact.id)}
                          />
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                </Grid>
              )}

              {/* Pagination */}
              {totalPages > 1 && (
                <Grid size={12}>
                  <Box sx={{ display: 'flex', justifyContent: 'center', mt: 2 }}>
                    <Pagination count={totalPages} page={pageNumber} onChange={(_, v) => setPageNumber(v)} color="primary" />
                  </Box>
                </Grid>
              )}
            </Grid>
          </Grid>

          {/* Details Panel */}
          {showDetails && selectedContact && (
            <Grid sx={{ width: 342, margin: { xs: '0 auto', md: 'initial' } }}>
              <ContactDetails
                contact={selectedContact}
                onEditClick={handleEditClick}
                onClose={handleClosePanel}
                onDelete={() => handleDeleteContact(selectedContact.id)}
                onBlock={() => handleBlockContact(selectedContact.id, selectedContact.active)}
                onStartConversation={() => handleStartConversation(selectedContact)}
              />
            </Grid>
          )}

          {/* Edit Panel */}
          {showEdit && selectedContact && (
            <Grid sx={{ width: 400, margin: { xs: '0 auto', md: 'initial' } }}>
              <ContactModal
                contact={selectedContact}
                inline
                onSave={() => { fetchContacts(); setShowEdit(false); setShowDetails(true); }}
                onCancel={() => { setShowEdit(false); setShowDetails(true); }}
              />
            </Grid>
          )}
        </Grid>
      </Box>

      {/* Add/Edit Modal */}
      <ContactModal
        open={contactModalOpen}
        contact={editingContact}
        onClose={() => setContactModalOpen(false)}
        onSave={handleSaveContact}
      />

      {/* Bulk Assign Tags Modal */}
      <AssignTagsModal
        open={assignTagsModalOpen}
        onClose={() => setAssignTagsModalOpen(false)}
        contactIds={selectedIds}
        onComplete={handleAssignTagsComplete}
      />

      {/* Bulk Add to Contact List Modal */}
      <AddToContactListModal
        open={addToListModalOpen}
        onClose={() => setAddToListModalOpen(false)}
        contactIds={selectedIds}
        onComplete={handleAddToListComplete}
      />

      {/* New Ticket Modal */}
      <NewTicketModal
        open={newTicketModalOpen}
        onClose={() => { setNewTicketModalOpen(false); setTicketContact(null); }}
        onCreated={handleTicketCreated}
        initialContact={ticketContact}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteAllDialogOpen} onClose={() => setDeleteAllDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Confirmar exclusão</DialogTitle>
        <DialogContent>
          <Typography>
            {selectAll
              ? 'Tem certeza que deseja excluir TODOS os contatos? Esta ação não pode ser desfeita.'
              : `Tem certeza que deseja excluir ${selectedIds.length} contato(s)? Esta ação não pode ser desfeita.`
            }
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDeleteAllDialogOpen(false)}>Cancelar</Button>
          <Button variant="contained" color="error" onClick={handleDeleteAll}>Excluir</Button>
        </DialogActions>
      </Dialog>
    </MainCard>
  );
}
