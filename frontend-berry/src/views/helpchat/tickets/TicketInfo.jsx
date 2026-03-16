import { useState, useEffect, useMemo } from 'react';
import PropTypes from 'prop-types';

// material-ui
import { useTheme } from '@mui/material/styles';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';
import Chip from '@mui/material/Chip';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Tooltip from '@mui/material/Tooltip';
import Box from '@mui/material/Box';
import Badge from '@mui/material/Badge';
import Select from '@mui/material/Select';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Collapse from '@mui/material/Collapse';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import Avatar from 'ui-component/extended/Avatar';
import SimpleBar from 'ui-component/third-party/SimpleBar';

// third party
import Chart from 'react-apexcharts';

// components
import ContactModal from '../contacts/ContactModal';

// assets
import {
  IconX,
  IconPhone,
  IconMail,
  IconUser,
  IconBuilding,
  IconBrandWhatsapp,
  IconUsers,
  IconCalendar,
  IconNotes,
  IconEdit,
  IconWallet,
  IconMessage,
  IconClock,
  IconHash,
  IconBan,
  IconTag,
  IconPlus,
  IconTrash,
  IconChevronDown,
  IconChevronUp,
  IconClipboardList,
  IconInfoCircle,
  IconLayoutKanban,
  IconChartBar
} from '@tabler/icons-react';

// utils
import { format, formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { getContrastText } from 'utils/colorUtils';
import { resolveContactAvatar } from 'utils/avatar';

// services
import api from 'services/api';

// ==============================|| STAT MINI CARD ||============================== //

function StatMiniCard({ icon, label, value, color }) {
  return (
    <Stack sx={{ alignItems: 'center', p: 1.5, borderRadius: 2, bgcolor: `${color}.lighter`, flex: 1, minWidth: 0 }}>
      <Box sx={{ color: `${color}.main`, mb: 0.5 }}>{icon}</Box>
      <Typography variant="h4" sx={{ color: `${color}.main` }}>{value}</Typography>
      <Typography variant="caption" sx={{ color: 'text.secondary', fontSize: '0.65rem', textAlign: 'center', lineHeight: 1.2, mt: 0.25 }}>
        {label}
      </Typography>
    </Stack>
  );
}

StatMiniCard.propTypes = { icon: PropTypes.node, label: PropTypes.string, value: PropTypes.any, color: PropTypes.string };

// ==============================|| TICKET INFO ||============================== //

export default function TicketInfo({ ticket, onClose }) {
  const theme = useTheme();
  const contact = ticket?.contact || {};

  // Contact modal
  const [contactModalOpen, setContactModalOpen] = useState(false);

  // Wallet states
  const [responsibleUser, setResponsibleUser] = useState(null);
  const [walletUsers, setWalletUsers] = useState([]);
  const [walletAnchor, setWalletAnchor] = useState(null);

  // Kanban states
  const [kanbanTags, setKanbanTags] = useState([]);
  const [selectedKanban, setSelectedKanban] = useState('');

  // Notes states
  const [notes, setNotes] = useState([]);
  const [newNote, setNewNote] = useState('');
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [savingNote, setSavingNote] = useState(false);

  // Extra info expand
  const [expandedInfoId, setExpandedInfoId] = useState(null);

  // Contact tickets history (for charts)
  const [contactTickets, setContactTickets] = useState([]);

  // Computed
  const ticketAge = useMemo(() => {
    if (!ticket?.createdAt) return '-';
    try { return formatDistanceToNow(new Date(ticket.createdAt), { locale: ptBR, addSuffix: false }); }
    catch { return '-'; }
  }, [ticket?.createdAt]);

  const formatDate = (date) => {
    if (!date) return '-';
    try { return format(new Date(date), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR }); }
    catch { return '-'; }
  };

  const queueColor = ticket?.queue?.color || theme.palette.primary.main;

  // ===== FETCH DATA =====
  useEffect(() => {
    if (!contact?.id) return;
    const fetchWalletData = async () => {
      try {
        const [contactRes, usersRes] = await Promise.all([
          api.get(`/contacts/${contact.id}`),
          api.get('/users', { params: { forCarteira: true } })
        ]);
        const userList = usersRes.data?.users || [];
        setWalletUsers(userList);
        const wallets = contactRes.data?.wallets;
        setResponsibleUser(wallets?.length > 0 ? (userList.find(u => u.id === wallets[0].id) || null) : null);
      } catch (err) {
        console.error('Error fetching wallet data:', err);
      }
    };
    fetchWalletData();
  }, [contact?.id]);

  // Fetch kanban tags
  useEffect(() => {
    const fetchKanbanTags = async () => {
      try {
        const { data } = await api.get('/tags/list', { params: { kanban: 1 } });
        setKanbanTags(data || []);
        if (ticket?.tags?.length > 0) {
          setSelectedKanban(ticket.tags[0].id);
        }
      } catch (err) {
        console.error('Error fetching kanban tags:', err);
      }
    };
    fetchKanbanTags();
  }, [ticket?.tags]);

  // Fetch notes
  useEffect(() => {
    if (!ticket?.id || !contact?.id) return;
    const fetchNotes = async () => {
      try {
        const { data } = await api.get('/ticket-notes/list', { params: { ticketId: ticket.id, contactId: contact.id } });
        setNotes(data || []);
      } catch (err) {
        console.error('Error fetching notes:', err);
      }
    };
    fetchNotes();
  }, [ticket?.id, contact?.id]);

  // Fetch contact tickets history (for charts)
  useEffect(() => {
    if (!contact?.id) return;
    const fetchContactTickets = async () => {
      try {
        const { data } = await api.get(`/tickets/contact/${contact.id}`);
        setContactTickets(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Error fetching contact tickets:', err);
      }
    };
    fetchContactTickets();
  }, [contact?.id]);

  // ===== CHART DATA =====
  const { monthlyData, monthLabels } = useMemo(() => {
    if (!contactTickets.length) return { monthlyData: [], monthLabels: [] };
    const now = new Date();
    const months = [];
    const labels = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({ year: d.getFullYear(), month: d.getMonth() });
      labels.push(format(d, 'MMM', { locale: ptBR }));
    }
    const data = months.map(({ year, month }) =>
      contactTickets.filter((t) => {
        const created = new Date(t.createdAt);
        return created.getFullYear() === year && created.getMonth() === month;
      }).length
    );
    return { monthlyData: data, monthLabels: labels };
  }, [contactTickets]);

  const sparklineOptions = useMemo(() => ({
    chart: { type: 'area', sparkline: { enabled: true }, background: 'transparent' },
    stroke: { curve: 'smooth', width: 2 },
    fill: { type: 'gradient', gradient: { shadeIntensity: 1, opacityFrom: 0.4, opacityTo: 0.1, stops: [0, 100] } },
    colors: [theme.palette.primary.main],
    tooltip: {
      fixed: { enabled: false },
      x: { show: true, formatter: (val, { dataPointIndex }) => monthLabels[dataPointIndex] || '' },
      y: { title: { formatter: () => 'Tickets:' } }
    },
    xaxis: { categories: monthLabels }
  }), [theme.palette.primary.main, monthLabels]);

  // ===== HANDLERS =====
  const handleSelectWalletUser = async (user) => {
    try {
      await api.put(`/contact-wallet/${contact.id}`, { wallets: user ? [user.id] : [] });
      setResponsibleUser(user);
      setWalletAnchor(null);
    } catch (err) {
      console.error('Error updating wallet:', err);
    }
  };

  const handleKanbanChange = async (e) => {
    const value = e.target.value;
    try {
      if (ticket.tags?.length > 0) {
        await api.delete(`/ticket-tags/${ticket.id}`);
      }
      if (value) {
        await api.put(`/ticket-tags/${ticket.id}/${value}`);
      }
      setSelectedKanban(value);
    } catch (err) {
      console.error('Error updating kanban:', err);
    }
  };

  const handleSaveNote = async () => {
    if (!newNote.trim() || savingNote) return;
    setSavingNote(true);
    try {
      await api.post('/ticket-notes', { note: newNote, ticketId: ticket.id, contactId: contact.id });
      const { data } = await api.get('/ticket-notes/list', { params: { ticketId: ticket.id, contactId: contact.id } });
      setNotes(data || []);
      setNewNote('');
      setShowNoteForm(false);
    } catch (err) {
      console.error('Error saving note:', err);
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId) => {
    try {
      await api.delete(`/ticket-notes/${noteId}`);
      setNotes(prev => prev.filter(n => n.id !== noteId));
    } catch (err) {
      console.error('Error deleting note:', err);
    }
  };

  return (
    <MainCard sx={{ height: 1, overflow: 'hidden', bgcolor: 'grey.50', ...theme.applyStyles('dark', { bgcolor: 'dark.main' }) }} content={false}>
      <SimpleBar sx={{ height: 1 }}>
        {/* ===== PROFILE BANNER ===== */}
        <Box sx={{ position: 'relative' }}>
          <Box
            sx={{
              height: 100,
              background: `linear-gradient(135deg, ${queueColor} 0%, ${theme.palette.primary.dark} 100%)`,
              position: 'relative',
              overflow: 'hidden',
              '&::after': { content: '""', position: 'absolute', width: 200, height: 200, bgcolor: 'rgba(255,255,255,0.08)', borderRadius: '50%', top: -80, right: -50 },
              '&::before': { content: '""', position: 'absolute', width: 120, height: 120, bgcolor: 'rgba(255,255,255,0.05)', borderRadius: '50%', bottom: -40, left: -20 }
            }}
          />
          <Stack direction="row" sx={{ position: 'absolute', top: 8, right: 8, gap: 0.5, zIndex: 2 }}>
            <Tooltip title="Carteira">
              <IconButton size="small" onClick={(e) => setWalletAnchor(e.currentTarget)} sx={{ color: 'rgba(255,255,255,0.85)', bgcolor: 'rgba(255,255,255,0.15)', '&:hover': { bgcolor: 'rgba(255,255,255,0.25)' } }}>
                <IconWallet size={16} />
              </IconButton>
            </Tooltip>
            <IconButton size="small" onClick={onClose} sx={{ color: 'rgba(255,255,255,0.85)', bgcolor: 'rgba(255,255,255,0.15)', '&:hover': { bgcolor: 'rgba(255,255,255,0.25)' } }}>
              <IconX size={16} />
            </IconButton>
          </Stack>

          <Stack sx={{ alignItems: 'center', mt: -5, position: 'relative', zIndex: 1 }}>
            <Badge overlap="circular" anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} badgeContent={
              <Box sx={{ width: 14, height: 14, borderRadius: '50%', bgcolor: ticket?.status === 'open' ? 'success.main' : 'warning.main', border: '2px solid', borderColor: 'background.paper' }} />
            }>
              <Avatar alt={contact.name} src={resolveContactAvatar(contact, ticket?.channel, ticket)} sx={{ width: 72, height: 72, border: '3px solid', borderColor: 'background.paper', boxShadow: 2, bgcolor: queueColor }}>
                {ticket?.isGroup ? <IconUsers size={36} /> : (
                  <Typography variant="h2" sx={{ color: getContrastText(queueColor) }}>{contact.name?.charAt(0)?.toUpperCase() || '?'}</Typography>
                )}
              </Avatar>
            </Badge>
            <Typography variant="h4" sx={{ mt: 1, fontWeight: 700 }}>{contact.name || 'Sem nome'}</Typography>
            <Typography variant="caption" color="textSecondary">{contact.number}</Typography>
            <Stack direction="row" spacing={0.5} sx={{ mt: 1, flexWrap: 'wrap', justifyContent: 'center', gap: 0.5 }}>
              <Chip icon={<IconWallet size={12} />} label={responsibleUser ? responsibleUser.name : 'Sem carteira'} size="small" color={responsibleUser ? 'primary' : 'default'} variant={responsibleUser ? 'filled' : 'outlined'} sx={{ height: 22, fontSize: '0.7rem' }} />
              {ticket?.queue && <Chip label={ticket.queue.name} size="small" sx={{ height: 22, fontSize: '0.7rem', bgcolor: queueColor, color: getContrastText(queueColor) }} />}
            </Stack>
          </Stack>
        </Box>

        <Stack sx={{ p: 2, gap: 2 }}>
          {/* ===== STAT CARDS ===== */}
          <Stack direction="row" spacing={1}>
            <StatMiniCard icon={<IconClock size={18} />} label="Tempo" value={ticketAge} color="primary" />
            <StatMiniCard icon={<IconHash size={18} />} label="Ticket" value={`#${ticket?.id || '-'}`} color="secondary" />
            <StatMiniCard icon={<IconMessage size={18} />} label="Canal" value={ticket?.channel === 'whatsapp' ? 'WA' : ticket?.channel || '-'} color="success" />
          </Stack>

          {/* ===== CHARTS - HISTÓRICO DE ATENDIMENTOS ===== */}
          {contactTickets.length > 0 && (
            <SubCard
              title={
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                  <IconChartBar size={16} />
                  <Typography variant="h5">Histórico</Typography>
                  <Chip label={contactTickets.length} size="small" color="secondary" sx={{ height: 18, fontSize: '0.65rem', ml: 0.5 }} />
                </Stack>
              }
              contentSX={{ p: 1.5 }}
            >
              <Box>
                <Typography variant="caption" color="textSecondary" sx={{ fontSize: '0.65rem', mb: 0.5, display: 'block' }}>
                  Tickets nos últimos 6 meses
                </Typography>
                <Chart options={sparklineOptions} series={[{ data: monthlyData }]} type="area" height={80} />
              </Box>
            </SubCard>
          )}

          {/* ===== KANBAN STAGE ===== */}
          <SubCard
            title={<Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}><IconLayoutKanban size={16} /><Typography variant="h5">Etapa Kanban</Typography></Stack>}
            contentSX={{ p: 1.5 }}
          >
            <FormControl fullWidth size="small">
              <InputLabel id="kanban-select-label">Etapa</InputLabel>
              <Select
                labelId="kanban-select-label"
                value={selectedKanban}
                onChange={handleKanbanChange}
                label="Etapa"
                renderValue={(val) => {
                  const tag = kanbanTags.find(t => t.id === val);
                  return tag ? <Chip label={tag.name} size="small" sx={{ height: 22, bgcolor: tag.color, color: '#fff', fontWeight: 600, fontSize: '0.7rem' }} /> : <em>Nenhuma</em>;
                }}
              >
                <MenuItem value=""><em>Nenhuma</em></MenuItem>
                {kanbanTags.map((tag) => (
                  <MenuItem key={tag.id} value={tag.id}>
                    <Chip label={tag.name} size="small" sx={{ height: 20, bgcolor: tag.color, color: '#fff', fontWeight: 600, fontSize: '0.65rem', mr: 1 }} />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </SubCard>

          {/* ===== CONTACT DATA ===== */}
          <SubCard
            title={<Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', width: '100%' }}><Typography variant="h5">Contato</Typography><IconButton size="small" onClick={() => setContactModalOpen(true)}><IconEdit size={16} /></IconButton></Stack>}
            contentSX={{ p: 1.5 }}
          >
            <List dense disablePadding>
              <ListItem disableGutters sx={{ py: 0.5 }}>
                <ListItemIcon sx={{ minWidth: 32 }}><IconPhone size={16} color={theme.palette.text.secondary} /></ListItemIcon>
                <ListItemText primary={contact.number || '-'} secondary="Telefone" slotProps={{ primary: { variant: 'body2' }, secondary: { variant: 'caption' } }} />
              </ListItem>
              {contact.email && (
                <ListItem disableGutters sx={{ py: 0.5 }}>
                  <ListItemIcon sx={{ minWidth: 32 }}><IconMail size={16} color={theme.palette.text.secondary} /></ListItemIcon>
                  <ListItemText primary={contact.email} secondary="Email" slotProps={{ primary: { variant: 'body2' }, secondary: { variant: 'caption' } }} />
                </ListItem>
              )}
              {contact.company && (
                <ListItem disableGutters sx={{ py: 0.5 }}>
                  <ListItemIcon sx={{ minWidth: 32 }}><IconBuilding size={16} color={theme.palette.text.secondary} /></ListItemIcon>
                  <ListItemText primary={contact.company} secondary="Empresa" slotProps={{ primary: { variant: 'body2' }, secondary: { variant: 'caption' } }} />
                </ListItem>
              )}
            </List>
          </SubCard>

          {/* ===== TICKET DATA ===== */}
          <SubCard title="Atendimento" contentSX={{ p: 1.5 }}>
            <List dense disablePadding>
              <ListItem disableGutters sx={{ py: 0.5 }}>
                <ListItemIcon sx={{ minWidth: 32 }}><IconUser size={16} color={theme.palette.text.secondary} /></ListItemIcon>
                <ListItemText primary={ticket?.user?.name || 'Não atribuído'} secondary="Atendente" slotProps={{ primary: { variant: 'body2', fontWeight: 600 }, secondary: { variant: 'caption' } }} />
              </ListItem>
              <ListItem disableGutters sx={{ py: 0.5 }}>
                <ListItemIcon sx={{ minWidth: 32 }}><IconBrandWhatsapp size={16} color={theme.palette.text.secondary} /></ListItemIcon>
                <ListItemText primary={ticket?.whatsapp?.name || '-'} secondary="Conexão" slotProps={{ primary: { variant: 'body2' }, secondary: { variant: 'caption' } }} />
              </ListItem>
              <ListItem disableGutters sx={{ py: 0.5 }}>
                <ListItemIcon sx={{ minWidth: 32 }}><IconCalendar size={16} color={theme.palette.text.secondary} /></ListItemIcon>
                <ListItemText primary={formatDate(ticket?.createdAt)} secondary="Criado em" slotProps={{ primary: { variant: 'body2' }, secondary: { variant: 'caption' } }} />
              </ListItem>
              {ticket?.updatedAt && (
                <ListItem disableGutters sx={{ py: 0.5 }}>
                  <ListItemIcon sx={{ minWidth: 32 }}><IconClock size={16} color={theme.palette.text.secondary} /></ListItemIcon>
                  <ListItemText primary={formatDate(ticket.updatedAt)} secondary="Última atualização" slotProps={{ primary: { variant: 'body2' }, secondary: { variant: 'caption' } }} />
                </ListItem>
              )}
            </List>
          </SubCard>

          {/* ===== OBSERVAÇÕES (NOTES) ===== */}
          <SubCard
            title={
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                  <IconClipboardList size={16} />
                  <Typography variant="h5">Observações</Typography>
                  {notes.length > 0 && <Chip label={notes.length} size="small" color="primary" sx={{ height: 18, fontSize: '0.65rem', ml: 0.5 }} />}
                </Stack>
                <IconButton size="small" onClick={() => setShowNoteForm(prev => !prev)}>
                  <IconPlus size={16} />
                </IconButton>
              </Stack>
            }
            contentSX={{ p: 1.5 }}
          >
            {/* Add note form */}
            <Collapse in={showNoteForm}>
              <Stack spacing={1} sx={{ mb: notes.length > 0 ? 1.5 : 0 }}>
                <TextField
                  fullWidth
                  size="small"
                  multiline
                  rows={3}
                  placeholder="Escreva uma observação..."
                  value={newNote}
                  onChange={(e) => setNewNote(e.target.value)}
                />
                <Stack direction="row" spacing={1} sx={{ justifyContent: 'flex-end' }}>
                  <Button size="small" onClick={() => { setShowNoteForm(false); setNewNote(''); }}>Cancelar</Button>
                  <Button size="small" variant="contained" onClick={handleSaveNote} disabled={!newNote.trim() || savingNote} startIcon={savingNote ? <CircularProgress size={14} /> : null}>
                    Salvar
                  </Button>
                </Stack>
              </Stack>
            </Collapse>

            {/* Notes list */}
            {notes.length > 0 ? (
              <Stack spacing={1}>
                {notes.map((note) => (
                  <Box
                    key={note.id}
                    sx={{
                      p: 1.5,
                      borderRadius: 1.5,
                      bgcolor: 'grey.50',
                      border: '1px solid',
                      borderColor: 'divider',
                      position: 'relative',
                      ...theme.applyStyles('dark', { bgcolor: 'dark.800' })
                    }}
                  >
                    <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap', wordBreak: 'break-word', pr: 3, fontSize: '0.8125rem' }}>
                      {note.note}
                    </Typography>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mt: 1 }}>
                      <Typography variant="caption" color="textSecondary" sx={{ fontSize: '0.65rem' }}>
                        {note.user?.name || 'Sistema'} • {formatDate(note.createdAt)}
                      </Typography>
                      <IconButton size="small" onClick={() => handleDeleteNote(note.id)} sx={{ p: 0.25 }}>
                        <IconTrash size={14} color={theme.palette.error.main} />
                      </IconButton>
                    </Stack>
                  </Box>
                ))}
              </Stack>
            ) : !showNoteForm ? (
              <Typography variant="body2" color="textSecondary" sx={{ textAlign: 'center', py: 1, fontSize: '0.8rem' }}>
                Nenhuma observação
              </Typography>
            ) : null}
          </SubCard>

          {/* ===== TAGS ===== */}
          {contact.tags && contact.tags.length > 0 && (
            <SubCard title={<Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}><IconTag size={16} /><Typography variant="h5">Tags</Typography></Stack>} contentSX={{ p: 1.5 }}>
              <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75 }}>
                {contact.tags.map((tag) => (
                  <Chip key={tag.id} label={tag.name} size="small" sx={{ bgcolor: tag.color, color: getContrastText(tag.color), fontWeight: 500, fontSize: '0.7rem' }} />
                ))}
              </Stack>
            </SubCard>
          )}

          {/* ===== OUTRAS INFORMAÇÕES (EXTRA INFO) ===== */}
          <SubCard
            title={<Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}><IconInfoCircle size={16} /><Typography variant="h5">Outras Informações</Typography></Stack>}
            contentSX={{ p: 1.5 }}
          >
            {contact.extraInfo && contact.extraInfo.length > 0 ? (
              <Stack spacing={1}>
                {contact.extraInfo.map((info) => (
                  <Box
                    key={info.id || info.name}
                    sx={{
                      p: 1.5,
                      borderRadius: 1.5,
                      bgcolor: 'grey.50',
                      border: '1px solid',
                      borderColor: 'divider',
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      '&:hover': { borderColor: 'primary.light' },
                      ...theme.applyStyles('dark', { bgcolor: 'dark.800' })
                    }}
                    onClick={() => setExpandedInfoId(expandedInfoId === info.id ? null : info.id)}
                  >
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600, fontSize: '0.8rem' }}>
                        {info.name}
                      </Typography>
                      {info.value?.length > 80 && (
                        expandedInfoId === info.id ? <IconChevronUp size={14} /> : <IconChevronDown size={14} />
                      )}
                    </Stack>
                    <Typography
                      variant="body2"
                      sx={{
                        mt: 0.5,
                        color: 'text.secondary',
                        fontSize: '0.8rem',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        ...(expandedInfoId !== info.id && info.value?.length > 80 && {
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical'
                        })
                      }}
                    >
                      {info.value}
                    </Typography>
                  </Box>
                ))}
              </Stack>
            ) : (
              <Typography variant="body2" color="textSecondary" sx={{ textAlign: 'center', py: 1, fontSize: '0.8rem' }}>
                Nenhuma informação adicional
              </Typography>
            )}
          </SubCard>

          {/* ===== ACTION BUTTONS ===== */}
          <Stack direction="row" spacing={1}>
            <Button fullWidth size="small" variant="outlined" startIcon={<IconEdit size={16} />} onClick={() => setContactModalOpen(true)}>
              Editar
            </Button>
            <Button fullWidth size="small" variant="outlined" color="error" startIcon={<IconBan size={16} />}>
              Bloquear
            </Button>
          </Stack>
        </Stack>
      </SimpleBar>

      {/* ===== WALLET MENU ===== */}
      <Menu
        anchorEl={walletAnchor}
        open={Boolean(walletAnchor)}
        onClose={() => setWalletAnchor(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { minWidth: 240, maxHeight: 360, borderRadius: 2 } } }}
      >
        <Box sx={{ px: 2, py: 1.5 }}>
          <Typography variant="subtitle1" fontWeight={700}>Carteira</Typography>
          <Typography variant="caption" color="textSecondary">Atribuir responsável ao contato</Typography>
        </Box>
        <Divider />
        <MenuItem onClick={() => handleSelectWalletUser(null)} sx={{ py: 1, mx: 0.5, borderRadius: 1 }}>
          <ListItemIcon sx={{ minWidth: 32 }}><IconX size={16} /></ListItemIcon>
          <ListItemText primary="Remover carteira" slotProps={{ primary: { variant: 'body2', fontSize: '0.8125rem', color: 'error.main' } }} />
        </MenuItem>
        <Divider sx={{ my: 0.5 }} />
        {walletUsers.map((user) => (
          <MenuItem key={user.id} onClick={() => handleSelectWalletUser(user)} selected={responsibleUser?.id === user.id} sx={{ py: 1, mx: 0.5, borderRadius: 1 }}>
            <ListItemIcon sx={{ minWidth: 32 }}>
              <Avatar size="badge" alt={user.name} color={responsibleUser?.id === user.id ? 'primary' : undefined}>{user.name?.charAt(0)?.toUpperCase()}</Avatar>
            </ListItemIcon>
            <ListItemText primary={user.name} slotProps={{ primary: { variant: 'body2', fontSize: '0.8125rem', fontWeight: responsibleUser?.id === user.id ? 600 : 400 } }} />
          </MenuItem>
        ))}
        {walletUsers.length === 0 && (
          <MenuItem disabled><ListItemText primary="Nenhum usuário disponível" slotProps={{ primary: { variant: 'body2', color: 'textSecondary' } }} /></MenuItem>
        )}
      </Menu>

      {/* ===== CONTACT MODAL ===== */}
      <ContactModal
        open={contactModalOpen}
        contact={contact}
        onClose={() => setContactModalOpen(false)}
        onSave={() => setContactModalOpen(false)}
      />
    </MainCard>
  );
}

TicketInfo.propTypes = {
  ticket: PropTypes.object,
  onClose: PropTypes.func
};
