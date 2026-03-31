import { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

// material-ui
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import Box from '@mui/material/Box';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import SwipeableDrawer from '@mui/material/SwipeableDrawer';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogContentText from '@mui/material/DialogContentText';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import useAuth from 'hooks/useAuth';
import useConfig from 'hooks/useConfig';

// components
import TicketDrawer from './TicketDrawer';
import TicketChat from './TicketChat';
import TicketInfo from './TicketInfo';
import TransferTicketModal from './TransferTicketModal';
import ResolveTicketModal from './ResolveTicketModal';
import AcceptTicketModal from './AcceptTicketModal';

// assets
import { IconMessageCircle } from '@tabler/icons-react';

// services
import api from 'services/api';

// ==============================|| HELPCHAT TICKETS ||============================== //

export default function HelpChatTickets() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { ticketId } = useParams();
  const { user, socket } = useAuth();
  const { state: { borderRadius } } = useConfig();
  const downLG = useMediaQuery(theme.breakpoints.down('lg'));
  const downMD = useMediaQuery(theme.breakpoints.down('md'));

  // Get user's queue IDs (like original frontend)
  const userQueueIds = useMemo(() => user?.queues?.map(q => q.id) || [], [user?.queues]);
  const isAdmin = user?.profile === 'admin' || user?.super;

  // States
  const [loading, setLoading] = useState(true);
  const [openDrawer, setOpenDrawer] = useState(true);
  const [tabValue, setTabValue] = useState('open');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [ticketCounts, setTicketCounts] = useState({ open: 0, pending: 0, group: 0 });
  const [showContactInfo, setShowContactInfo] = useState(false);
  const [selectedQueueIds, setSelectedQueueIds] = useState([]);
  const [showAll, setShowAll] = useState(false);
  const [sortBy, setSortBy] = useState('updatedAt-desc');
  const [filters, setFilters] = useState({});
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [resolveModalOpen, setResolveModalOpen] = useState(false);
  const [acceptModalOpen, setAcceptModalOpen] = useState(false);
  const [actionTicket, setActionTicket] = useState(null);
  const [mobileView, setMobileView] = useState('list'); // 'list' | 'chat'
  const [closeAllModalOpen, setCloseAllModalOpen] = useState(false);
  const [closingAll, setClosingAll] = useState(false);
  const [transferredIds, setTransferredIds] = useState(new Set());
  const [pinnedTicketIds, setPinnedTicketIds] = useState([]);

  useEffect(() => {
    if (userQueueIds.length > 0) {
      setSelectedQueueIds(userQueueIds);
    }
    // Admin always starts with showAll enabled to see all tickets
    if (isAdmin) {
      setShowAll(true);
    }
  }, [userQueueIds, isAdmin]);

  // Sync mobileView with ticket selection
  useEffect(() => {
    if (downMD) {
      setMobileView(selectedTicket ? 'chat' : 'list');
    }
  }, [selectedTicket, downMD]);

  // Toggle drawer
  const handleDrawerToggle = () => {
    setOpenDrawer((prev) => !prev);
  };

  // Mobile back handler
  const handleMobileBack = useCallback(() => {
    setSelectedTicket(null);
    setMobileView('list');
    navigate('/helpchat/tickets');
  }, [navigate]);

  // Close drawer on desktop resize
  useEffect(() => {
    if (!downMD) {
      setOpenDrawer(!downLG);
    }
  }, [downLG, downMD]);

  // Fetch ticket counts
  const fetchTicketCounts = useCallback(async () => {
    try {
      const { data } = await api.get('/tickets/count', {
        params: {
          queueIds: JSON.stringify(selectedQueueIds),
          showAll: showAll ? 'true' : 'false'
        }
      });
      setTicketCounts({
        open: parseInt(data.open) || 0,
        pending: parseInt(data.pending) || 0,
        group: parseInt(data.group) || 0
      });
    } catch (err) {
      console.error('Error fetching ticket counts:', err);
    }
  }, [selectedQueueIds, showAll]);

  // Fetch pinned ticket IDs
  const fetchPinnedTicketIds = useCallback(async () => {
    try {
      const { data } = await api.get('/pinned-tickets');
      setPinnedTicketIds(data.map(t => t.id));
    } catch (err) {
      console.error('Error fetching pinned tickets:', err);
    }
  }, []);

  // Fetch tickets
  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true);
      
      const params = {
        status: tabValue,
        showAll: showAll ? 'true' : 'false',
        withUnreadMessages: 'false',
        queueIds: JSON.stringify(selectedQueueIds),
        pageNumber: 1
      };
      
      const { data } = await api.get('/tickets', { params });
      
      if (data.tickets && Array.isArray(data.tickets)) {
        setTickets(data.tickets);
      } else {
        setTickets([]);
      }
    } catch (err) {
      console.error('Error fetching tickets:', err);
      setTickets([]);
    } finally {
      setLoading(false);
    }
  }, [tabValue, selectedQueueIds, showAll]);

  useEffect(() => {
    // Only fetch when user is loaded
    if (user?.id) {
      fetchTickets();
      fetchTicketCounts();
      fetchPinnedTicketIds();
    }
  }, [fetchTickets, fetchTicketCounts, fetchPinnedTicketIds, user?.id]);

  // Handle ticket selection
  const handleSelectTicket = useCallback((ticket) => {
    setSelectedTicket(ticket);
    // Clear transfer badge when ticket is opened
    setTransferredIds(prev => {
      if (!prev.has(ticket.id)) return prev;
      const next = new Set(prev);
      next.delete(ticket.id);
      return next;
    });
    if (downMD) {
      setMobileView('chat');
    } else {
      // Desktop: close drawer on smaller screens
      if (downLG) setOpenDrawer(false);
    }
    navigate(`/helpchat/tickets/${ticket.uuid}`);
  }, [navigate, downMD, downLG]);

  // Fetch selected ticket by ID
  useEffect(() => {
    const fetchTicketById = async () => {
      if (ticketId && ticketId !== 'undefined') {
        try {
          const { data } = await api.get(`/tickets/u/${ticketId}`);
          setSelectedTicket(data);
        } catch (err) {
          console.error('Error fetching ticket:', err);
          navigate('/helpchat/tickets');
        }
      }
    };
    fetchTicketById();
  }, [ticketId, navigate]);

  // Helper: check if a ticket matches the current tab filter
  const shouldTicketBeInCurrentTab = useCallback((ticket) => {
    if (!ticket) return false;
    const status = ticket.status;
    if (tabValue === 'open') return status === 'open';
    if (tabValue === 'pending') return status === 'pending';
    if (tabValue === 'group') return status === 'group';
    return false;
  }, [tabValue]);

  // Socket events
  useEffect(() => {
    if (!socket || !user?.companyId) return;

    const handleTicketUpdate = (data) => {
      if (data.action === 'update' && data.ticket) {
        // Track transferred tickets
        if (data.ticket.isTransfered) {
          setTransferredIds(prev => new Set(prev).add(data.ticket.id));
        }

        setTickets(prev => {
          const index = prev.findIndex(t => t.id === data.ticket.id);
          if (index >= 0) {
            // Ticket exists in list — update it, or remove if status no longer matches tab
            if (shouldTicketBeInCurrentTab(data.ticket)) {
              const updatedTicket = { ...prev[index], ...data.ticket };
              const rest = prev.filter(t => t.id !== data.ticket.id);
              return [updatedTicket, ...rest];
            }
            // Status changed and no longer belongs in this tab — remove
            return prev.filter(t => t.id !== data.ticket.id);
          }
          // Ticket NOT in list — add if it matches current tab (new ticket arriving)
          if (shouldTicketBeInCurrentTab(data.ticket)) {
            return [data.ticket, ...prev];
          }
          return prev;
        });

        // Update selected ticket if it's the one being updated
        if (selectedTicket?.id === data.ticket.id) {
          setSelectedTicket(prev => ({ ...prev, ...data.ticket }));
        }

        // Refresh counts whenever any ticket update arrives
        fetchTicketCounts();
      } else if (data.action === 'delete') {
        setTickets(prev => prev.filter(t => t.id !== data.ticketId));
        if (selectedTicket?.id === data.ticketId) {
          setSelectedTicket(null);
          navigate('/helpchat/tickets');
        }
        fetchTicketCounts();
      }
    };

    // Handle new messages — this is the main event when a WhatsApp message arrives
    const handleAppMessage = (data) => {
      if (data.action !== 'create' || !data.ticket) return;

      setTickets(prev => {
        const index = prev.findIndex(t => t.id === data.ticket.id);
        if (index >= 0) {
          // Ticket already in list — update and move to top (most recent message)
          const updatedTicket = { ...prev[index], ...data.ticket, updatedAt: new Date().toISOString() };
          const rest = prev.filter(t => t.id !== data.ticket.id);
          return [updatedTicket, ...rest];
        }
        // New ticket not in list — add at top if it matches current tab
        if (shouldTicketBeInCurrentTab(data.ticket)) {
          return [data.ticket, ...prev];
        }
        return prev;
      });

      // Update selected ticket if viewing it
      if (selectedTicket?.id === data.ticket.id) {
        setSelectedTicket(prev => ({ ...prev, ...data.ticket }));
      }

      fetchTicketCounts();
    };

    socket.on(`company-${user.companyId}-ticket`, handleTicketUpdate);
    socket.on(`company-${user.companyId}-appMessage`, handleAppMessage);

    return () => {
      socket.off(`company-${user.companyId}-ticket`, handleTicketUpdate);
      socket.off(`company-${user.companyId}-appMessage`, handleAppMessage);
    };
  }, [socket, user?.companyId, selectedTicket?.id, fetchTicketCounts, shouldTicketBeInCurrentTab, navigate]);

  // Handle tab change
  const handleTabChange = (_, newValue) => {
    setTabValue(newValue);
  };

  // Toggle contact info panel
  const handleToggleContactInfo = () => {
    setShowContactInfo(prev => !prev);
  };

  // Handle accept ticket
  const handleAcceptTicket = async (ticket) => {
    // Clear transfer badge
    setTransferredIds(prev => {
      const next = new Set(prev);
      next.delete(ticket.id);
      return next;
    });

    if (ticket.queueId) {
      // Já tem fila — aceita direto
      try {
        const { data } = await api.put(`/tickets/${ticket.id}`, {
          status: 'open',
          userId: user.id
        });
        // Switch to "Abertos" tab, select the ticket and navigate to it
        setTabValue('open');
        const accepted = data?.ticket || data || { ...ticket, status: 'open', userId: user.id };
        setSelectedTicket(accepted);
        navigate(`/helpchat/tickets/${accepted.uuid || ticket.uuid}`);
        fetchTickets();
        fetchTicketCounts();
      } catch (err) {
        console.error('Error accepting ticket:', err);
      }
    } else {
      // Sem fila — abre modal para escolher
      setActionTicket(ticket);
      setAcceptModalOpen(true);
    }
  };

  // Handle transfer ticket
  const handleTransferTicket = (ticket) => {
    setActionTicket(ticket);
    setTransferModalOpen(true);
  };

  // Handle resolve ticket
  const handleResolveTicket = async (ticket) => {
    if (ticket.status === 'pending' || ticket.isGroup) {
      // Ticket aguardando ou grupo — fecha direto sem mensagem de despedida
      try {
        await api.put(`/tickets/${ticket.id}`, {
          status: 'closed',
          userId: user?.id || null,
          sendFarewellMessage: false,
          amountUsedBotQueues: 0
        });
        handleTicketActionDone();
      } catch (err) {
        console.error('Error resolving ticket:', err);
      }
    } else {
      // Verifica se existe mensagem de despedida configurada (usuário ou conexão)
      const userHasFarewell = user?.farewellMessage && user.farewellMessage.trim() !== '';
      let connectionHasFarewell = false;

      if (!userHasFarewell) {
        try {
          const { data: fullTicket } = await api.get(`/tickets/${ticket.id}`);
          connectionHasFarewell = fullTicket?.whatsapp?.complationMessage && fullTicket.whatsapp.complationMessage.trim() !== '';
        } catch (err) {
          // Em caso de erro, mostra o modal por segurança
          connectionHasFarewell = true;
        }
      }

      if (userHasFarewell || connectionHasFarewell) {
        // Tem mensagem de despedida — abre modal para escolher
        setActionTicket(ticket);
        setResolveModalOpen(true);
      } else {
        // Sem mensagem de despedida — fecha direto
        try {
          await api.put(`/tickets/${ticket.id}`, {
            status: 'closed',
            userId: user?.id || null,
            sendFarewellMessage: false,
            amountUsedBotQueues: 0
          });
          handleTicketActionDone();
        } catch (err) {
          console.error('Error resolving ticket:', err);
        }
      }
    }
  };

  // After resolve/transfer action completes
  const handleTicketActionDone = () => {
    setSelectedTicket(null);
    setActionTicket(null);
    navigate('/helpchat/tickets');
    fetchTickets();
    fetchTicketCounts();
  };

  // Toggle show all tickets
  const handleToggleShowAll = () => {
    setShowAll(prev => !prev);
  };

  // Close all tickets
  const handleCloseAllTickets = useCallback(() => {
    setCloseAllModalOpen(true);
  }, []);

  const handleConfirmCloseAll = useCallback(async () => {
    try {
      setClosingAll(true);
      await api.post('/tickets/closeAll', {
        status: tabValue,
        selectedQueueIds
      });
      setCloseAllModalOpen(false);
      fetchTickets();
      fetchTicketCounts();
    } catch (err) {
      console.error('Error closing all tickets:', err);
    } finally {
      setClosingAll(false);
    }
  }, [tabValue, selectedQueueIds, fetchTickets, fetchTicketCounts]);

  // Pin/Unpin ticket handlers
  const handlePinTicket = useCallback(async (ticket) => {
    try {
      await api.post(`/pinned-tickets/${ticket.id}`);
      setPinnedTicketIds(prev => [...prev, ticket.id]);
    } catch (err) {
      console.error('Error pinning ticket:', err);
    }
  }, []);

  const handleUnpinTicket = useCallback(async (ticket) => {
    try {
      await api.delete(`/pinned-tickets/${ticket.id}`);
      setPinnedTicketIds(prev => prev.filter(id => id !== ticket.id));
    } catch (err) {
      console.error('Error unpinning ticket:', err);
    }
  }, []);
  // Handle sort change
  const handleSortChange = (newSort) => {
    setSortBy(newSort);
  };

  // Handle filters change
  const handleFiltersChange = (newFilters) => {
    setFilters(newFilters);
    // Optionally refetch tickets with new filters
    // fetchTickets();
  };

  // Sort tickets locally
  const sortedTickets = useMemo(() => {
    if (!tickets.length) return [];

    let filtered = [...tickets];

    // Apply filters
    if (filters.queueIds?.length > 0) {
      filtered = filtered.filter(t => filters.queueIds.includes(t.queueId));
    }
    if (filters.userIds?.length > 0) {
      filtered = filtered.filter(t => filters.userIds.includes(t.userId));
    }
    if (filters.tagIds?.length > 0) {
      filtered = filtered.filter(t => 
        t.tags?.some(tag => filters.tagIds.includes(tag.id))
      );
    }
    if (filters.connectionIds?.length > 0) {
      filtered = filtered.filter(t => filters.connectionIds.includes(t.whatsappId));
    }
    if (filters.channel) {
      filtered = filtered.filter(t => t.channel === filters.channel);
    }

    // Sort
    const [field, order] = sortBy.split('-');
    filtered.sort((a, b) => {
      let aValue, bValue;

      switch (field) {
        case 'updatedAt':
        case 'createdAt':
          aValue = new Date(a[field]).getTime();
          bValue = new Date(b[field]).getTime();
          break;
        case 'name':
          aValue = (a.contact?.name || a.contact?.number || '').toLowerCase();
          bValue = (b.contact?.name || b.contact?.number || '').toLowerCase();
          break;
        case 'unread':
          aValue = a.unreadMessages || 0;
          bValue = b.unreadMessages || 0;
          break;
        default:
          return 0;
      }

      if (order === 'asc') {
        return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
      } else {
        return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
      }
    });

    // Inject isTransfered flag from tracked set
    const withFlags = filtered.map(t => transferredIds.has(t.id) ? { ...t, isTransfered: true } : t);

    // Pin transferred tickets to the top so they don't get lost in the middle of the list
    const transferred = withFlags.filter(t => t.isTransfered);
    const rest = withFlags.filter(t => !t.isTransfered);
    return [...transferred, ...rest];
  }, [tickets, sortBy, filters, transferredIds]);

  return (
    <Box sx={{ 
      display: 'flex', 
      overflow: 'hidden', 
      height: { xs: 'calc(100dvh - 64px)', md: 'calc(100dvh - 128px)' },
      '@supports not (height: 100dvh)': {
        height: { xs: 'calc(100vh - 64px)', md: 'calc(100vh - 128px)' }
      },
      gap: downMD ? 0 : 1
    }}>
      {downMD ? (
        /* ===== MOBILE LAYOUT: uma view por vez ===== */
        <>
          {/* Lista de tickets — fullscreen */}
          <Box sx={{ 
            display: mobileView === 'list' ? 'block' : 'none',
            width: '100%', 
            height: '100%'
          }}>
            <TicketDrawer
              open={true}
              onClose={() => {}}
              tickets={sortedTickets}
              loading={loading}
              selectedTicket={selectedTicket}
              onSelectTicket={handleSelectTicket}
              tabValue={tabValue}
              onTabChange={handleTabChange}
              ticketCounts={ticketCounts}
              onRefresh={fetchTickets}
              onAcceptTicket={handleAcceptTicket}
              onTransferTicket={handleTransferTicket}
              onResolveTicket={handleResolveTicket}
              showAll={showAll}
              onToggleShowAll={handleToggleShowAll}
              sortBy={sortBy}
              onSortChange={handleSortChange}
              filters={filters}
              onFiltersChange={handleFiltersChange}
              onCloseAll={handleCloseAllTickets}
              isMobile
              pinnedTicketIds={pinnedTicketIds}
              onPinTicket={handlePinTicket}
              onUnpinTicket={handleUnpinTicket}
            />
          </Box>

          {/* Chat — fullscreen */}
          <Box sx={{ 
            display: mobileView === 'chat' ? 'flex' : 'none',
            width: '100%', 
            height: '100%',
            flexDirection: 'column'
          }}>
            <MainCard
              content={false}
              sx={{
                height: 1,
                bgcolor: 'grey.50',
                borderRadius: { xs: 0, sm: `${borderRadius}px` },
                overflow: 'hidden',
                px: { xs: 0.5, sm: 1.5 },
                pt: { xs: 0.5, sm: 1.5 },
                pb: { xs: 0, sm: 0.5 },
                border: { xs: 'none', sm: undefined },
                display: 'flex',
                flexDirection: 'column',
                ...theme.applyStyles('dark', { bgcolor: 'dark.main' })
              }}
            >
              {selectedTicket ? (
                <TicketChat
                  ticket={selectedTicket}
                  onDrawerToggle={handleDrawerToggle}
                  onToggleContactInfo={handleToggleContactInfo}
                  onTicketAction={handleTicketActionDone}
                  onAcceptTicket={handleAcceptTicket}
                  isMobile
                  onMobileBack={handleMobileBack}
                />
              ) : (
                <Stack sx={{ height: 1, justifyContent: 'center', alignItems: 'center' }}>
                  <IconMessageCircle size={80} stroke={1} style={{ color: 'var(--mui-palette-grey-400)', marginBottom: 16 }} />
                  <Typography variant="h4" color="textSecondary">
                    Selecione um atendimento
                  </Typography>
                </Stack>
              )}
            </MainCard>
          </Box>

          {/* TicketInfo como BottomSheet no mobile */}
          <SwipeableDrawer
            anchor="bottom"
            open={showContactInfo && !!selectedTicket}
            onClose={handleToggleContactInfo}
            onOpen={() => {}}
            disableSwipeToOpen
            sx={{
              '& .MuiDrawer-paper': {
                maxHeight: '80vh',
                borderTopLeftRadius: 16,
                borderTopRightRadius: 16
              }
            }}
          >
            {selectedTicket && (
              <TicketInfo
                ticket={selectedTicket}
                onClose={handleToggleContactInfo}
              />
            )}
          </SwipeableDrawer>
        </>
      ) : (
        /* ===== DESKTOP LAYOUT: side-by-side (comportamento original) ===== */
        <>
          <TicketDrawer
            open={openDrawer}
            onClose={handleDrawerToggle}
            tickets={sortedTickets}
            loading={loading}
            selectedTicket={selectedTicket}
            onSelectTicket={handleSelectTicket}
            tabValue={tabValue}
            onTabChange={handleTabChange}
            ticketCounts={ticketCounts}
            onRefresh={fetchTickets}
            onAcceptTicket={handleAcceptTicket}
            onTransferTicket={handleTransferTicket}
            onResolveTicket={handleResolveTicket}
            showAll={showAll}
            onToggleShowAll={handleToggleShowAll}
            sortBy={sortBy}
            onSortChange={handleSortChange}
            filters={filters}
            onFiltersChange={handleFiltersChange}
            onCloseAll={handleCloseAllTickets}
            pinnedTicketIds={pinnedTicketIds}
            onPinTicket={handlePinTicket}
            onUnpinTicket={handleUnpinTicket}
          />

          <Box sx={{ 
            display: 'flex',
            flex: 1, 
            minWidth: 0, 
            height: '100%',
            gap: 1
          }}>
            <Box sx={{ 
              flex: showContactInfo ? 2 : 1,
              minWidth: 0,
              height: '100%'
            }}>
              <MainCard
                content={false}
                sx={{
                  height: 1,
                  bgcolor: 'grey.50',
                  borderRadius: `${borderRadius}px`,
                  overflow: 'hidden',
                  px: 2,
                  pt: 2,
                  pb: 0.5,
                  display: 'flex',
                  flexDirection: 'column',
                  ...theme.applyStyles('dark', { bgcolor: 'dark.main' })
                }}
              >
                {selectedTicket ? (
                  <TicketChat
                    ticket={selectedTicket}
                    onDrawerToggle={handleDrawerToggle}
                    onToggleContactInfo={handleToggleContactInfo}
                    onTicketAction={handleTicketActionDone}
                    onAcceptTicket={handleAcceptTicket}
                  />
                ) : (
                  <Stack sx={{ height: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <IconMessageCircle size={80} stroke={1} style={{ color: 'var(--mui-palette-grey-400)', marginBottom: 16 }} />
                    <Typography variant="h4" color="textSecondary">
                      Selecione um atendimento
                    </Typography>
                    <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                      Escolha uma conversa na lista ao lado para começar
                    </Typography>
                  </Stack>
                )}
              </MainCard>
            </Box>

            {showContactInfo && selectedTicket && (
              <Box sx={{ 
                flex: 1,
                minWidth: 0,
                height: '100%'
              }}>
                <TicketInfo
                  ticket={selectedTicket}
                  onClose={handleToggleContactInfo}
                />
              </Box>
            )}
          </Box>
        </>
      )}

      {/* Modais de ação da lista de tickets */}
      <TransferTicketModal
        open={transferModalOpen}
        onClose={() => { setTransferModalOpen(false); setActionTicket(null); }}
        ticket={actionTicket}
        onTransferred={handleTicketActionDone}
      />
      <ResolveTicketModal
        open={resolveModalOpen}
        onClose={() => { setResolveModalOpen(false); setActionTicket(null); }}
        ticket={actionTicket}
        onResolved={handleTicketActionDone}
      />
      <AcceptTicketModal
        open={acceptModalOpen}
        onClose={() => { setAcceptModalOpen(false); setActionTicket(null); }}
        ticket={actionTicket}
        onAccepted={() => {
          const t = actionTicket;
          setAcceptModalOpen(false);
          setTabValue('open');
          if (t) {
            setSelectedTicket({ ...t, status: 'open', userId: user.id });
            navigate(`/helpchat/tickets/${t.uuid}`);
          }
          setActionTicket(null);
          fetchTickets();
          fetchTicketCounts();
        }}
      />

      {/* Close All Tickets Confirmation Dialog */}
      <Dialog
        open={closeAllModalOpen}
        onClose={() => setCloseAllModalOpen(false)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>Encerrar todos os tickets</DialogTitle>
        <DialogContent>
          <DialogContentText>
            Tem certeza que deseja encerrar todos os tickets da aba atual? Esta ação não pode ser desfeita.
          </DialogContentText>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCloseAllModalOpen(false)} disabled={closingAll}>
            Cancelar
          </Button>
          <Button onClick={handleConfirmCloseAll} color="error" variant="contained" disabled={closingAll}>
            {closingAll ? 'Encerrando...' : 'Encerrar Todos'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
