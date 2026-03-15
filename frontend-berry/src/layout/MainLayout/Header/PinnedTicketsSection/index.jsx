import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

// material-ui
import { useTheme } from '@mui/material/styles';
import Badge from '@mui/material/Badge';
import Box from '@mui/material/Box';
import MuiAvatar from '@mui/material/Avatar';
import Tooltip from '@mui/material/Tooltip';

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
          <Tooltip title={`+${extra} tickets fixados`} arrow placement="bottom">
            <MuiAvatar
              sx={{
                width: 38,
                height: 38,
                fontSize: '0.75rem',
                fontWeight: 700,
                ml: '-4px',
                bgcolor: theme.palette.grey[300],
                color: theme.palette.grey[700],
                border: 'none',
                cursor: 'default',
                ...theme.applyStyles('dark', {
                  bgcolor: theme.palette.grey[700],
                  color: theme.palette.grey[300]
                })
              }}
            >
              +{extra}
            </MuiAvatar>
          </Tooltip>
        )}
      </Box>
    </Box>
  );
}
