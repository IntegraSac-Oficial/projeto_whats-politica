import { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

// material-ui
import { useTheme, styled } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import Box from '@mui/material/Box';
import Grid from '@mui/material/Grid';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import { appDrawerWidth as drawerWidth, gridSpacing } from 'store/constant';
import useAuth from 'hooks/useAuth';

// components
import TicketDrawer from './TicketDrawer';
import TicketChat from './TicketChat';
import TicketInfo from './TicketInfo';

// assets
import ChatBubbleOutlineIcon from '@mui/icons-material/ChatBubbleOutline';

// services
import api from 'services/api';

// drawer content element
const Main = styled('main', { shouldForwardProp: (prop) => prop !== 'open' })(({ theme, open }) => ({
  flexGrow: 1,
  paddingLeft: open ? theme.spacing(3) : 0,
  transition: theme.transitions.create('margin', {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.shorter
  }),
  marginLeft: `-${drawerWidth}px`,
  [theme.breakpoints.down('lg')]: {
    paddingLeft: 0,
    marginLeft: 0
  },
  ...(open && {
    transition: theme.transitions.create('margin', {
      easing: theme.transitions.easing.easeOut,
      duration: theme.transitions.duration.shorter
    }),
    marginLeft: 0
  })
}));

// ==============================|| HELPCHAT TICKETS ||============================== //

export default function HelpChatTickets() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { ticketId } = useParams();
  const { user, socket } = useAuth();
  const downLG = useMediaQuery(theme.breakpoints.down('lg'));
  const downMD = useMediaQuery(theme.breakpoints.down('md'));

  // Get user's queue IDs (like original frontend)
  const userQueueIds = useMemo(() => user?.queues?.map(q => q.id) || [], [user?.queues]);

  // States
  const [loading, setLoading] = useState(true);
  const [openDrawer, setOpenDrawer] = useState(true);
  const [tabValue, setTabValue] = useState('open');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [ticketCounts, setTicketCounts] = useState({ open: 0, pending: 0, group: 0 });
  const [showContactInfo, setShowContactInfo] = useState(false);
  const [selectedQueueIds, setSelectedQueueIds] = useState([]);

  // Update selectedQueueIds when user queues are loaded
  useEffect(() => {
    if (userQueueIds.length > 0) {
      setSelectedQueueIds(userQueueIds);
    }
  }, [userQueueIds]);

  // Toggle drawer
  const handleDrawerToggle = () => {
    setOpenDrawer((prev) => !prev);
  };

  // Close drawer on mobile
  useEffect(() => {
    setOpenDrawer(!downLG);
  }, [downLG]);

  // Fetch ticket counts
  const fetchTicketCounts = useCallback(async () => {
    try {
      const { data } = await api.get('/tickets/count', {
        params: {
          queueIds: JSON.stringify(selectedQueueIds),
          showAll: 'false'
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
  }, [selectedQueueIds]);

  // Fetch tickets
  const fetchTickets = useCallback(async () => {
    try {
      setLoading(true);
      
      const params = {
        status: tabValue,
        showAll: 'false',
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
  }, [tabValue, selectedQueueIds]);

  useEffect(() => {
    // Only fetch when user is loaded
    if (user?.id) {
      fetchTickets();
      fetchTicketCounts();
    }
  }, [fetchTickets, fetchTicketCounts, user?.id]);

  // Handle ticket selection
  const handleSelectTicket = useCallback((ticket) => {
    setSelectedTicket(ticket);
    if (downMD) {
      setOpenDrawer(false);
    }
    navigate(`/helpchat/tickets/${ticket.uuid}`);
  }, [navigate, downMD]);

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

  // Socket events
  useEffect(() => {
    if (!socket || !user?.companyId) return;

    const handleTicketUpdate = (data) => {
      if (data.action === 'update') {
        setTickets(prev => {
          const index = prev.findIndex(t => t.id === data.ticket.id);
          if (index >= 0) {
            const updated = [...prev];
            updated[index] = { ...updated[index], ...data.ticket };
            return updated;
          }
          return prev;
        });
        
        if (selectedTicket?.id === data.ticket.id) {
          setSelectedTicket(prev => ({ ...prev, ...data.ticket }));
        }
      } else if (data.action === 'create') {
        fetchTickets();
      } else if (data.action === 'delete') {
        setTickets(prev => prev.filter(t => t.id !== data.ticketId));
        if (selectedTicket?.id === data.ticketId) {
          setSelectedTicket(null);
          navigate('/helpchat/tickets');
        }
      }
    };

    socket.on(`company-${user.companyId}-ticket`, handleTicketUpdate);

    return () => {
      socket.off(`company-${user.companyId}-ticket`, handleTicketUpdate);
    };
  }, [socket, user?.companyId, selectedTicket?.id, fetchTickets, navigate]);

  // Handle tab change
  const handleTabChange = (_, newValue) => {
    setTabValue(newValue);
  };

  // Toggle contact info panel
  const handleToggleContactInfo = () => {
    setShowContactInfo(prev => !prev);
  };

  return (
    <Box sx={{ display: 'flex', overflow: 'hidden', height: 'calc(100vh - 140px)' }}>
      {/* Ticket List Drawer */}
      <TicketDrawer
        open={openDrawer}
        onClose={handleDrawerToggle}
        tickets={tickets}
        loading={loading}
        selectedTicket={selectedTicket}
        onSelectTicket={handleSelectTicket}
        tabValue={tabValue}
        onTabChange={handleTabChange}
        ticketCounts={ticketCounts}
        onRefresh={fetchTickets}
      />

      {/* Main Chat Area */}
      <Main open={openDrawer} sx={{ minWidth: 0 }}>
        <Grid container spacing={gridSpacing} sx={{ height: 1 }}>
          <Grid
            size={{ xs: 12, md: showContactInfo ? 8 : 12, xl: showContactInfo ? 9 : 12 }}
            sx={(theme) => ({
              transition: theme.transitions.create('width', {
                easing: theme.transitions.easing.easeOut,
                duration: theme.transitions.duration.shorter + 200
              })
            })}
          >
            <MainCard
              sx={{
                height: 1,
                bgcolor: 'grey.50',
                ...theme.applyStyles('dark', { bgcolor: 'dark.main' })
              }}
            >
              {selectedTicket ? (
                <TicketChat
                  ticket={selectedTicket}
                  onDrawerToggle={handleDrawerToggle}
                  onToggleContactInfo={handleToggleContactInfo}
                  showContactInfo={showContactInfo}
                />
              ) : (
                <Stack sx={{ height: 1, justifyContent: 'center', alignItems: 'center' }}>
                  <ChatBubbleOutlineIcon sx={{ fontSize: 80, color: 'grey.400', mb: 2 }} />
                  <Typography variant="h4" color="textSecondary">
                    Selecione um atendimento
                  </Typography>
                  <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
                    Escolha uma conversa na lista ao lado para começar
                  </Typography>
                </Stack>
              )}
            </MainCard>
          </Grid>

          {/* Contact Info Panel */}
          {showContactInfo && selectedTicket && (
            <Grid sx={{ overflow: 'hidden', display: { xs: 'none', md: 'flex' } }} size={{ xs: 12, md: 4, xl: 3 }}>
              <TicketInfo
                ticket={selectedTicket}
                onClose={handleToggleContactInfo}
              />
            </Grid>
          )}
        </Grid>
      </Main>
    </Box>
  );
}
