import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import * as XLSX from 'xlsx';

// material-ui
import { useColorScheme, useTheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Checkbox from '@mui/material/Checkbox';
import CircularProgress from '@mui/material/CircularProgress';
import Collapse from '@mui/material/Collapse';
import FormControlLabel from '@mui/material/FormControlLabel';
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

// project imports
import MainCard from 'ui-component/cards/MainCard';
import { ThemeMode } from 'config';
import useConfig from 'hooks/useConfig';
import { gridSpacing } from 'store/constant';
import api from 'services/api';
import ContactCard from './ContactCard';
import ContactList from './ContactList';
import ContactDetails from './ContactDetails';
import ContactModal from './ContactModal';
import AssignTagsModal from './AssignTagsModal';
import AddToContactListModal from './AddToContactListModal';
import NewTicketModal from '../tickets/NewTicketModal';

// assets
import {
  IconSearch, IconPlus, IconUpload, IconDownload,
  IconList, IconLayoutGrid, IconTag, IconX,
  IconRefresh, IconFileSpreadsheet, IconTags, IconListDetails
} from '@tabler/icons-react';

// ==============================|| CONTACTS PAGE ||============================== //

export default function ContactsPage() {
  const theme = useTheme();
  const { colorScheme } = useColorScheme();
  const { state: { borderRadius } } = useConfig();
  const navigate = useNavigate();

  // View mode
  const [viewMode, setViewMode] = useState('card');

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

  const handleAddContact = () => { setEditingContact(null); setContactModalOpen(true); };
  const handleEditContact = (contact) => { setEditingContact(contact); setContactModalOpen(true); };

  const handleSaveContact = async (contactData) => {
    try {
      if (contactData.id) {
        await api.put(`/contacts/${contactData.id}`, contactData);
      } else {
        await api.post('/contacts', contactData);
      }
      fetchContacts();
      setContactModalOpen(false);
      if (showEdit) { setShowEdit(false); setShowDetails(true); }
    } catch (err) {
      console.error('Error saving contact:', err);
    }
  };

  const handleDeleteContact = async (contactId) => {
    try {
      await api.delete(`/contacts/${contactId}`);
      fetchContacts();
      handleClosePanel();
    } catch (err) {
      console.error('Error deleting contact:', err);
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
        <Stack spacing={1}>
          {/* Toolbar */}
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
              <Typography variant="h3">Contatos</Typography>
              <Chip label={totalContacts} size="small" color="primary" />
            </Box>

            <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
              {/* Add */}
              <Tooltip title="Novo contato">
                <Avatar variant="rounded" onClick={handleAddContact} sx={avatarSx()}>
                  <IconPlus stroke={1.5} size={22} />
                </Avatar>
              </Tooltip>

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
          <Grid sx={{ display: showDetails || showEdit ? { xs: 'none', md: 'flex' } : 'flex' }} size="grow">
            <Grid container spacing={gridSpacing}>
              {/* Select all (list view) */}
              {viewMode === 'list' && sortedContacts.length > 0 && (
                <Grid size={12}>
                  <FormControlLabel
                    control={
                      <Checkbox
                        checked={selectAll}
                        indeterminate={selectedIds.length > 0 && selectedIds.length < contacts.length}
                        onChange={handleSelectAll}
                      />
                    }
                    label={`Selecionar todos (${selectedIds.length} selecionados)`}
                  />
                </Grid>
              )}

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
                      <Grid key={contact.id} sx={{ display: 'flex' }} size={{ xs: 12, md: showDetails || showEdit ? 12 : 6, lg: showDetails || showEdit ? 6 : 4, xl: showDetails || showEdit ? 6 : 4 }}>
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
                  <Grid container direction="row" spacing={0}>
                    {sortedContacts.map((contact) => (
                      <Grid key={contact.id} size={12}>
                        <ContactList
                          contact={contact}
                          selected={selectedIds.includes(contact.id)}
                          onSelect={() => handleSelectContact(contact.id)}
                          onActive={() => handleStartConversation(contact)}
                          onClick={() => handleContactClick(contact)}
                          onEdit={() => handleEditContact(contact)}
                          onDelete={() => handleDeleteContact(contact.id)}
                        />
                      </Grid>
                    ))}
                  </Grid>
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
            <Grid sx={{ width: 342, margin: { xs: '0 auto', md: 'initial' } }}>
              <ContactModal
                contact={selectedContact}
                inline
                onSave={(data) => { handleSaveContact(data); setSelectedContact({ ...selectedContact, ...data }); }}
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
    </MainCard>
  );
}
