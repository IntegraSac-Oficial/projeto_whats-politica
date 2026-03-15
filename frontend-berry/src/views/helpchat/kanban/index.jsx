import { useEffect, useState, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { format } from 'date-fns';

// third party - drag and drop
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';

// MUI imports
import { useTheme, alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Tooltip from '@mui/material/Tooltip';
import Avatar from '@mui/material/Avatar';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Grid from '@mui/material/Grid';
import Badge from '@mui/material/Badge';

// Project imports
import MainCard from 'ui-component/cards/MainCard';
import api from 'services/api';
import useAuth from 'hooks/useAuth';
import useConfig from 'hooks/useConfig';
import { TagModal } from '../tags/index';
import ConfirmationModal from '../connections/ConfirmationModal';

// Icons
import RefreshIcon from '@mui/icons-material/Refresh';
import ViewKanbanIcon from '@mui/icons-material/ViewKanban';
import SearchIcon from '@mui/icons-material/Search';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import PersonIcon from '@mui/icons-material/Person';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import MessageIcon from '@mui/icons-material/Message';
import AddIcon from '@mui/icons-material/AddTwoTone';
import EditIcon from '@mui/icons-material/EditTwoTone';
import DeleteIcon from '@mui/icons-material/DeleteTwoTone';
import { useNavigate } from 'react-router-dom';

// Kanban Card Component
function KanbanCard({ ticket, index, onClick }) {
  const theme = useTheme();
  const { state: { borderRadius } } = useConfig();
  
  const getOpportunityValue = () => {
    const customFields = ticket.contact?.extraInfo || [];
    const valueField = customFields.find((field) => field.name === 'valor');
    return valueField ? parseFloat(valueField.value) : 0;
  };

  const opportunityValue = getOpportunityValue();
  const hasUnread = ticket.unreadMessages > 0;

  return (
    <Draggable draggableId={String(ticket.id)} index={index}>
      {(provided, snapshot) => (
        <Box
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={() => onClick(ticket)}
          sx={{
            userSelect: 'none',
            m: '0 0 8px 0',
            p: 1.5,
            border: '1px solid',
            borderRadius: `${borderRadius}px`,
            bgcolor: 'background.paper',
            borderColor: 'divider',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            '&:hover': {
              borderColor: theme.palette.primary.main,
              boxShadow: theme.shadows[2]
            },
            ...(snapshot.isDragging && {
              bgcolor: alpha(theme.palette.primary.light, 0.1),
              boxShadow: theme.shadows[4]
            }),
            ...provided.draggableProps.style
          }}
        >
          <Stack spacing={1}>
            {/* Header with contact name and ticket number */}
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Stack direction="row" spacing={1} alignItems="center">
                <Badge 
                  badgeContent={hasUnread ? ticket.unreadMessages : 0} 
                  color="error"
                  max={99}
                >
                  <Avatar 
                    src={ticket.contact?.urlPicture} 
                    sx={{ width: 32, height: 32, bgcolor: theme.palette.primary.main }}
                  >
                    {ticket.contact?.name?.charAt(0) || '?'}
                  </Avatar>
                </Badge>
                <Box>
                  <Typography variant="subtitle2" noWrap sx={{ maxWidth: 140 }}>
                    {ticket.contact?.name || 'Sem nome'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    #{ticket.id}
                  </Typography>
                </Box>
              </Stack>
              <WhatsAppIcon sx={{ color: '#25d366', fontSize: 18 }} />
            </Stack>

            {/* Queue and User */}
            <Stack direction="row" spacing={0.5} flexWrap="wrap">
              {ticket.queue && (
                <Chip 
                  label={ticket.queue.name} 
                  size="small" 
                  sx={{ 
                    height: 20, 
                    fontSize: '0.7rem',
                    bgcolor: ticket.queue.color || theme.palette.grey[300],
                    color: '#fff'
                  }} 
                />
              )}
              {ticket.user && (
                <Chip 
                  icon={<PersonIcon sx={{ fontSize: '0.8rem !important' }} />}
                  label={ticket.user.name} 
                  size="small" 
                  variant="outlined"
                  sx={{ height: 20, fontSize: '0.7rem' }} 
                />
              )}
            </Stack>

            {/* Footer with value and time */}
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              {opportunityValue > 0 && (
                <Chip
                  icon={<AttachMoneyIcon sx={{ fontSize: '0.9rem !important' }} />}
                  label={opportunityValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  size="small"
                  color="success"
                  variant="outlined"
                  sx={{ height: 20, fontSize: '0.7rem' }}
                />
              )}
              <Stack direction="row" spacing={0.5} alignItems="center">
                <AccessTimeIcon sx={{ fontSize: 12, color: 'text.secondary' }} />
                <Typography variant="caption" color="text.secondary">
                  {format(new Date(ticket.updatedAt), 'dd/MM HH:mm')}
                </Typography>
              </Stack>
            </Stack>
          </Stack>
        </Box>
      )}
    </Draggable>
  );
}

KanbanCard.propTypes = {
  ticket: PropTypes.object.isRequired,
  index: PropTypes.number.isRequired,
  onClick: PropTypes.func.isRequired
};

// Kanban Column Component
function KanbanColumn({ lane, onCardClick, onCardMove, onEditLane, onDeleteLane }) {
  const theme = useTheme();
  const { state: { borderRadius } } = useConfig();

  const isDefaultLane = lane.id === 'lane0';

  const totalValue = useMemo(() => {
    return lane.tickets.reduce((sum, ticket) => {
      const customFields = ticket.contact?.extraInfo || [];
      const valueField = customFields.find((field) => field.name === 'valor');
      return sum + (valueField ? parseFloat(valueField.value) : 0);
    }, 0);
  }, [lane.tickets]);

  return (
    <Box
      sx={{
        minWidth: 280,
        maxWidth: 280,
        height: '100%',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <Droppable droppableId={lane.id}>
        {(provided, snapshot) => (
          <Box
            ref={provided.innerRef}
            {...provided.droppableProps}
            sx={{
              flex: 1,
              p: 1.5,
              borderRadius: `${borderRadius}px`,
              border: '1px solid',
              borderColor: snapshot.isDraggingOver 
                ? theme.palette.primary.main 
                : 'divider',
              bgcolor: snapshot.isDraggingOver 
                ? alpha(theme.palette.primary.light, 0.1)
                : 'transparent',
              transition: 'all 0.2s ease',
              display: 'flex',
              flexDirection: 'column',
              minHeight: 400
            }}
          >
            {/* Column Header */}
            <Stack 
              direction="row" 
              justifyContent="space-between" 
              alignItems="center" 
              sx={{ mb: 1.5, pb: 1, borderBottom: `2px solid ${lane.color || theme.palette.grey[400]}` }}
            >
              <Stack direction="row" spacing={1} alignItems="center">
                <Box
                  sx={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    bgcolor: lane.color || theme.palette.grey[400]
                  }}
                />
                <Typography variant="subtitle1" fontWeight={600}>
                  {lane.title}
                </Typography>
                <Chip 
                  label={lane.tickets.length} 
                  size="small" 
                  sx={{ height: 20, minWidth: 24 }}
                />
              </Stack>
              {!isDefaultLane && (
                <Stack direction="row" spacing={0}>
                  <Tooltip title="Editar etapa">
                    <IconButton size="small" onClick={(e) => { e.stopPropagation(); onEditLane?.(lane); }}>
                      <EditIcon sx={{ fontSize: '1rem' }} />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Excluir etapa">
                    <IconButton size="small" color="error" onClick={(e) => { e.stopPropagation(); onDeleteLane?.(lane); }}>
                      <DeleteIcon sx={{ fontSize: '1rem' }} />
                    </IconButton>
                  </Tooltip>
                </Stack>
              )}
            </Stack>

            {/* Total Value */}
            {totalValue > 0 && (
              <Chip
                icon={<AttachMoneyIcon />}
                label={`Total: R$ ${totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                size="small"
                color="success"
                sx={{ mb: 1.5, alignSelf: 'flex-start' }}
              />
            )}

            {/* Cards */}
            <Box sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
              {lane.tickets.map((ticket, index) => (
                <KanbanCard
                  key={ticket.id}
                  ticket={ticket}
                  index={index}
                  onClick={onCardClick}
                />
              ))}
              {provided.placeholder}
            </Box>

            {/* Empty state */}
            {lane.tickets.length === 0 && (
              <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
                <MessageIcon sx={{ fontSize: 32, opacity: 0.5, mb: 1 }} />
                <Typography variant="body2">Nenhum ticket</Typography>
              </Box>
            )}
          </Box>
        )}
      </Droppable>
    </Box>
  );
}

KanbanColumn.propTypes = {
  lane: PropTypes.object.isRequired,
  onCardClick: PropTypes.func.isRequired,
  onCardMove: PropTypes.func.isRequired,
  onEditLane: PropTypes.func,
  onDeleteLane: PropTypes.func,
};


// Main Kanban Page Component
export default function HelpChatKanban() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { user, socket } = useAuth();
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tags, setTags] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [lanes, setLanes] = useState([]);
  const [startDate, setStartDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [sortOrder, setSortOrder] = useState(() => localStorage.getItem('kanbanSortOrder') || 'ticketNumber');

  // Lane management state
  const [laneModalOpen, setLaneModalOpen] = useState(false);
  const [selectedLane, setSelectedLane] = useState(null);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletingLane, setDeletingLane] = useState(null);

  const queueIds = useMemo(() => user?.queues?.map((queue) => queue.UserQueue?.queueId || queue.id) || [], [user]);

  // Save sort order to localStorage
  useEffect(() => {
    localStorage.setItem('kanbanSortOrder', sortOrder);
  }, [sortOrder]);

  // Fetch kanban tags (lanes)
  const fetchTags = useCallback(async () => {
    try {
      const response = await api.get('/tag/kanban/');
      const fetchedTags = response.data.lista || response.data || [];
      setTags(fetchedTags);
      return fetchedTags;
    } catch (err) {
      console.error('Error fetching kanban tags:', err);
      return [];
    }
  }, []);

  // Fetch tickets
  const fetchTickets = useCallback(async (fetchedTags = tags) => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get('/ticket/kanban', {
        params: {
          queueIds: JSON.stringify(queueIds),
          startDate,
          endDate
        }
      });
      const ticketsList = data.tickets || data || [];
      setTickets(ticketsList);
      organizeLanes(fetchedTags, ticketsList);
    } catch (err) {
      console.error('Error fetching kanban tickets:', err);
      setError(err.response?.data?.error || 'Erro ao carregar tickets');
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, [queueIds, startDate, endDate, tags]);

  // Initial load
  useEffect(() => {
    const loadData = async () => {
      const fetchedTags = await fetchTags();
      await fetchTickets(fetchedTags);
    };
    loadData();
  }, []);

  // Socket events
  useEffect(() => {
    if (!socket || !user?.companyId) return;
    
    const handleTicketEvent = (data) => {
      if (['create', 'update', 'delete'].includes(data.action)) {
        fetchTickets(tags);
      }
    };

    socket.on(`company-${user.companyId}-ticket`, handleTicketEvent);
    socket.on(`company-${user.companyId}-appMessage`, handleTicketEvent);

    return () => {
      socket.off(`company-${user.companyId}-ticket`, handleTicketEvent);
      socket.off(`company-${user.companyId}-appMessage`, handleTicketEvent);
    };
  }, [socket, user?.companyId, tags, fetchTickets]);

  // Get opportunity value from ticket
  const getOpportunityValue = (ticket) => {
    const customFields = ticket.contact?.extraInfo || [];
    const valueField = customFields.find((field) => field.name === 'valor');
    return valueField ? parseFloat(valueField.value) : 0;
  };

  // Organize tickets into lanes
  const organizeLanes = useCallback((fetchedTags = tags, fetchedTickets = tickets) => {
    const sortedTickets = [...fetchedTickets];

    // Sort tickets based on selected order
    if (sortOrder === 'ticketNumber') {
      sortedTickets.sort((a, b) => a.id - b.id);
    } else if (sortOrder === 'lastMessageTime') {
      sortedTickets.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
    } else if (sortOrder === 'valorDesc') {
      sortedTickets.sort((a, b) => getOpportunityValue(b) - getOpportunityValue(a));
    }

    // Tickets without tags go to default lane
    const defaultTickets = sortedTickets.filter((ticket) => !ticket.tags || ticket.tags.length === 0);

    const lanesData = [
      {
        id: 'lane0',
        title: 'Sem Etapa',
        tickets: defaultTickets,
        color: '#757575'
      },
      ...fetchedTags.map((tag) => {
        const taggedTickets = sortedTickets.filter((ticket) =>
          ticket.tags?.some((t) => t.id === tag.id)
        );
        return {
          id: String(tag.id),
          title: tag.name,
          tickets: taggedTickets,
          color: tag.color || '#757575'
        };
      })
    ];

    setLanes(lanesData);
  }, [sortOrder, tags, tickets]);

  // Re-organize when sort order changes
  useEffect(() => {
    if (tickets.length > 0) {
      organizeLanes(tags, tickets);
    }
  }, [sortOrder, organizeLanes]);

  // Lane management handlers
  const handleOpenLaneModal = () => { setSelectedLane(null); setLaneModalOpen(true); };
  const handleEditLane = (tag) => { setSelectedLane(tag); setLaneModalOpen(true); };
  const handleCloseLaneModal = () => { setLaneModalOpen(false); setSelectedLane(null); };

  const handleSaveLane = async (laneData) => {
    try {
      if (laneData.id) {
        await api.put(`/tags/${laneData.id}`, { ...laneData, kanban: 1 });
      } else {
        await api.post('/tags', { ...laneData, kanban: 1 });
      }
      handleCloseLaneModal();
      handleRefresh();
    } catch (err) {
      console.error('Error saving lane:', err);
      throw err;
    }
  };

  const handleDeleteLaneClick = (tag) => { setDeletingLane(tag); setConfirmDeleteOpen(true); };

  const handleConfirmDeleteLane = async () => {
    if (deletingLane) {
      try {
        await api.delete(`/tags/${deletingLane.id}`);
        handleRefresh();
      } catch (err) {
        console.error('Error deleting lane:', err);
      }
    }
    setConfirmDeleteOpen(false);
    setDeletingLane(null);
  };

  // Handle card move between lanes
  const handleDragEnd = async (result) => {
    const { source, destination, draggableId } = result;

    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const ticketId = parseInt(draggableId, 10);
    const targetLaneId = destination.droppableId;

    try {
      // Remove all kanban tags from ticket
      await api.delete(`/ticket-tags/${ticketId}`);

      // Add new tag if not default lane
      if (targetLaneId !== 'lane0') {
        await api.put(`/ticket-tags/${ticketId}/${targetLaneId}`);
      }

      // Refresh tickets
      fetchTickets(tags);
    } catch (err) {
      console.error('Error moving card:', err);
    }
  };

  // Handle card click - navigate to ticket
  const handleCardClick = (ticket) => {
    navigate(`/helpchat/tickets/${ticket.id}`);
  };

  // Handle search
  const handleSearch = () => {
    fetchTickets(tags);
  };

  // Handle refresh
  const handleRefresh = async () => {
    const fetchedTags = await fetchTags();
    await fetchTickets(fetchedTags);
  };

  // Calculate totals
  const totalTickets = useMemo(() => tickets.length, [tickets]);
  const totalValue = useMemo(() => {
    return tickets.reduce((sum, ticket) => sum + getOpportunityValue(ticket), 0);
  }, [tickets]);

  if (loading && lanes.length === 0) {
    return (
      <MainCard title="Pipeline de Clientes">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      </MainCard>
    );
  }

  if (error) {
    return (
      <MainCard title="Pipeline de Clientes">
        <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>
        <Box sx={{ textAlign: 'center' }}>
          <Button variant="outlined" startIcon={<RefreshIcon />} onClick={handleRefresh}>
            Tentar Novamente
          </Button>
        </Box>
      </MainCard>
    );
  }

  return (
    <MainCard
      title={
        <Stack direction="row" spacing={1} alignItems="center">
          <ViewKanbanIcon />
          <Typography variant="h3">Pipeline de Clientes</Typography>
          <Chip label={`${totalTickets} tickets`} size="small" color="primary" />
          {totalValue > 0 && (
            <Chip 
              label={`R$ ${totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`} 
              size="small" 
              color="success" 
            />
          )}
        </Stack>
      }
      secondary={
        <Button 
          variant="contained" 
          startIcon={<AddIcon />} 
          onClick={handleOpenLaneModal}
          size="small"
        >
          Nova Etapa
        </Button>
      }
    >
      {/* Filters */}
      <Grid container spacing={2} sx={{ mb: 2 }}>
        <Grid size={{ xs: 12, sm: 6, md: 2 }}>
          <FormControl fullWidth size="small">
            <InputLabel>Ordenar por</InputLabel>
            <Select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              label="Ordenar por"
            >
              <MenuItem value="ticketNumber">Número do Ticket</MenuItem>
              <MenuItem value="lastMessageTime">Última Mensagem</MenuItem>
              <MenuItem value="valorDesc">Valor (maior para menor)</MenuItem>
            </Select>
          </FormControl>
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2 }}>
          <TextField
            fullWidth
            size="small"
            label="Data início"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2 }}>
          <TextField
            fullWidth
            size="small"
            label="Data fim"
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 6, md: 2 }}>
          <Stack direction="row" spacing={1}>
            <Button 
              variant="contained" 
              startIcon={<SearchIcon />} 
              onClick={handleSearch}
              fullWidth
            >
              Buscar
            </Button>
            <IconButton onClick={handleRefresh} color="primary">
              <RefreshIcon />
            </IconButton>
          </Stack>
        </Grid>
      </Grid>

      {/* Kanban Board */}
      <Box 
        sx={{ 
          display: 'flex', 
          gap: 2, 
          overflowX: 'auto', 
          pb: 2,
          minHeight: 500,
          '&::-webkit-scrollbar': { height: 8 },
          '&::-webkit-scrollbar-thumb': { 
            bgcolor: alpha(theme.palette.primary.main, 0.3),
            borderRadius: 4
          }
        }}
      >
        <DragDropContext onDragEnd={handleDragEnd}>
          {lanes.map((lane) => (
            <KanbanColumn
              key={lane.id}
              lane={lane}
              onCardClick={handleCardClick}
              onCardMove={handleDragEnd}
              onEditLane={(l) => {
                const tag = tags.find((t) => String(t.id) === String(l.id));
                if (tag) handleEditLane(tag);
              }}
              onDeleteLane={(l) => {
                const tag = tags.find((t) => String(t.id) === String(l.id));
                if (tag) handleDeleteLaneClick(tag);
              }}
            />
          ))}
        </DragDropContext>
      </Box>

      {/* Empty state */}
      {lanes.length === 0 && (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <ViewKanbanIcon sx={{ fontSize: 48, color: 'text.secondary', mb: 2 }} />
          <Typography color="textSecondary">
            Nenhuma etapa configurada. Crie a primeira etapa do Kanban.
          </Typography>
          <Button 
            variant="contained" 
            startIcon={<AddIcon />} 
            onClick={handleOpenLaneModal}
            sx={{ mt: 2 }}
          >
            Nova Etapa
          </Button>
        </Box>
      )}

      {/* Lane Modal */}
      <TagModal
        open={laneModalOpen}
        tag={selectedLane}
        onClose={handleCloseLaneModal}
        onSave={handleSaveLane}
        kanban={1}
      />

      {/* Confirm Delete */}
      <ConfirmationModal
        open={confirmDeleteOpen}
        title="Excluir Etapa"
        message={`Tem certeza que deseja excluir a etapa "${deletingLane?.name}"?`}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDeleteLane}
      />
    </MainCard>
  );
}
