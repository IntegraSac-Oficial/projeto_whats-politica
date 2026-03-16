import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

// material-ui
import { useTheme } from '@mui/material/styles';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import MuiAvatar from '@mui/material/Avatar';
import Tooltip from '@mui/material/Tooltip';
import Popover from '@mui/material/Popover';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';

// project imports
import useAuth from 'hooks/useAuth';
import api from 'services/api';
import { resolveContactAvatar } from 'utils/avatar';

const MAX_VISIBLE = 5;

// ==============================|| PINNED TICKETS SECTION ||============================== //

export default function PinnedTicketsSection() {
  const theme = useTheme();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, socket } = useAuth();
  const [pinnedTickets, setPinnedTickets] = useState([]);
  const [overflowAnchor, setOverflowAnchor] = useState(null);

  const fetchPinned = useCallback(async () => {
    try {
      const { data } = await api.get('/pinned-tickets');
      setPinnedTickets(data);
    } catch (err) {
      console.error('Erro ao carregar tickets fixados:', err);
    }
  }, []);

  useEffect(() => {
    if (user) fetchPinned();
  }, [user, fetchPinned]);

  // Listen for pin/unpin events via socket
  useEffect(() => {
    if (!socket || !user) return;
    const companyId = user.companyId;

    const handlePinEvent = (data) => {
      if (data.userId !== user.id) return;
      if (data.action === 'pin' && data.ticket) {
        setPinnedTickets(prev => {
          if (prev.some(t => t.id === data.ticket.id)) return prev;
          return [...prev, data.ticket];
        });
      }
      if (data.action === 'unpin' && data.ticketId) {
        setPinnedTickets(prev => prev.filter(t => t.id !== data.ticketId));
      }
    };

    const handleTicketUpdate = (data) => {
      if (data.action === 'update' && data.ticket) {
        setPinnedTickets(prev =>
          prev.map(t => (t.id === data.ticket.id ? { ...t, ...data.ticket, pinnedAt: t.pinnedAt } : t))
        );
      }
      if (data.action === 'delete') {
        setPinnedTickets(prev => prev.filter(t => t.id !== data.ticketId));
      }
    };

    socket.on(`company-${companyId}-pinned-ticket`, handlePinEvent);
    socket.on(`company-${companyId}-ticket`, handleTicketUpdate);

    return () => {
      socket.off(`company-${companyId}-pinned-ticket`, handlePinEvent);
      socket.off(`company-${companyId}-ticket`, handleTicketUpdate);
    };
  }, [socket, user]);

  const handleClick = (ticket) => {
    navigate(`/helpchat/tickets/${ticket.uuid}`);
  };

  if (!pinnedTickets.length) return null;

  const visible = pinnedTickets.slice(0, MAX_VISIBLE);
  const extra = pinnedTickets.length - MAX_VISIBLE;

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', mx: 1 }}>
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        {visible.map((ticket, index) => {
          const contact = ticket.contact || {};
          const isActive = pathname === `/helpchat/tickets/${ticket.uuid}`;
          const hasUnread = ticket.unreadMessages > 0;

          return (
            <Tooltip
              key={ticket.id}
              title={`${contact.name || contact.number || 'Sem nome'} #${ticket.id}`}
              arrow
              placement="bottom"
            >
              <Badge
                badgeContent={hasUnread ? ticket.unreadMessages : 0}
                color="error"
                max={99}
                overlap="circular"
                anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
                sx={{
                  ml: index === 0 ? 0 : '-4px',
                  zIndex: visible.length - index,
                  '& .MuiBadge-badge': {
                    fontSize: '0.6rem',
                    height: 16,
                    minWidth: 16,
                    fontWeight: 700
                  }
                }}
              >
                <MuiAvatar
                  alt={contact.name}
                  src={resolveContactAvatar(contact, ticket.channel, ticket)}
                  onClick={() => handleClick(ticket)}
                  sx={{
                    width: 38,
                    height: 38,
                    fontSize: '0.8rem',
                    cursor: 'pointer',
                    border: 'none',
                    ...(isActive && {
                      outline: `2px solid ${theme.palette.primary.main}`,
                      outlineOffset: 1
                    }),
                    transition: 'transform 0.2s',
                    '&:hover': {
                      transform: 'scale(1.15)',
                      zIndex: 20
                    }
                  }}
                >
                  {contact.name?.charAt(0)?.toUpperCase() || '?'}
                </MuiAvatar>
              </Badge>
            </Tooltip>
          );
        })}

        {extra > 0 && (
          <>
            <MuiAvatar
              onClick={(e) => setOverflowAnchor(e.currentTarget)}
              sx={{
                width: 38,
                height: 38,
                fontSize: '0.75rem',
                fontWeight: 700,
                ml: '-4px',
                bgcolor: theme.palette.grey[300],
                color: theme.palette.grey[700],
                border: 'none',
                cursor: 'pointer',
                transition: 'transform 0.2s',
                '&:hover': { transform: 'scale(1.15)', zIndex: 20 },
                ...theme.applyStyles('dark', {
                  bgcolor: theme.palette.grey[700],
                  color: theme.palette.grey[300]
                })
              }}
            >
              +{extra}
            </MuiAvatar>
            <Popover
              open={Boolean(overflowAnchor)}
              anchorEl={overflowAnchor}
              onClose={() => setOverflowAnchor(null)}
              anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
              transformOrigin={{ vertical: 'top', horizontal: 'center' }}
              slotProps={{ paper: { sx: { borderRadius: 2, mt: 1, minWidth: 220, maxHeight: 300, overflow: 'auto' } } }}
            >
              <Typography variant="subtitle2" sx={{ px: 2, pt: 1.5, pb: 0.5, color: 'text.secondary' }}>
                Tickets fixados
              </Typography>
              <List dense disablePadding>
                {pinnedTickets.slice(MAX_VISIBLE).map((ticket) => {
                  const c = ticket.contact || {};
                  const isActive = pathname === `/helpchat/tickets/${ticket.uuid}`;
                  return (
                    <ListItemButton
                      key={ticket.id}
                      selected={isActive}
                      onClick={() => { handleClick(ticket); setOverflowAnchor(null); }}
                      sx={{ py: 0.75, px: 2 }}
                    >
                      <ListItemAvatar sx={{ minWidth: 40 }}>
                        <Badge badgeContent={ticket.unreadMessages > 0 ? ticket.unreadMessages : 0} color="error" max={99} overlap="circular"
                          sx={{ '& .MuiBadge-badge': { fontSize: '0.55rem', height: 14, minWidth: 14, fontWeight: 700 } }}
                        >
                          <MuiAvatar
                            alt={c.name}
                            src={resolveContactAvatar(c, ticket.channel, ticket)}
                            sx={{ width: 30, height: 30, fontSize: '0.7rem' }}
                          >
                            {c.name?.charAt(0)?.toUpperCase() || '?'}
                          </MuiAvatar>
                        </Badge>
                      </ListItemAvatar>
                      <ListItemText
                        primary={c.name || c.number || 'Sem nome'}
                        secondary={`#${ticket.id}`}
                        primaryTypographyProps={{ variant: 'body2', noWrap: true, fontWeight: 500 }}
                        secondaryTypographyProps={{ variant: 'caption' }}
                      />
                    </ListItemButton>
                  );
                })}
              </List>
            </Popover>
          </>
        )}
      </Box>
    </Box>
  );
}
