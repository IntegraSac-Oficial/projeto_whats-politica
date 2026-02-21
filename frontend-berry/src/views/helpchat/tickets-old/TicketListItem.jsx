import React from 'react';
import PropTypes from 'prop-types';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import Badge from '@mui/material/Badge';
import Chip from '@mui/material/Chip';
import ButtonBase from '@mui/material/ButtonBase';

// project imports
import Avatar from 'ui-component/extended/Avatar';

// assets
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import InstagramIcon from '@mui/icons-material/Instagram';
import FacebookIcon from '@mui/icons-material/Facebook';
import TelegramIcon from '@mui/icons-material/Telegram';
import LanguageIcon from '@mui/icons-material/Language';
import GroupIcon from '@mui/icons-material/Group';

// utils
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// ==============================|| TICKET LIST ITEM ||============================== //

const getChannelIcon = (channel) => {
  switch (channel) {
    case 'whatsapp':
      return <WhatsAppIcon sx={{ fontSize: 14, color: '#25D366' }} />;
    case 'instagram':
      return <InstagramIcon sx={{ fontSize: 14, color: '#E4405F' }} />;
    case 'facebook':
      return <FacebookIcon sx={{ fontSize: 14, color: '#1877F2' }} />;
    case 'telegram':
      return <TelegramIcon sx={{ fontSize: 14, color: '#0088cc' }} />;
    case 'website':
      return <LanguageIcon sx={{ fontSize: 14, color: 'grey.500' }} />;
    default:
      return <WhatsAppIcon sx={{ fontSize: 14, color: '#25D366' }} />;
  }
};

const getStatusColor = (status) => {
  switch (status) {
    case 'open':
      return 'primary';
    case 'pending':
      return 'warning';
    case 'closed':
      return 'default';
    default:
      return 'default';
  }
};

export default function TicketListItem({ ticket, selected, onClick }) {
  const theme = useTheme();
  const contact = ticket.contact || {};
  const hasUnread = ticket.unreadMessages > 0;

  // Format time
  const formatTime = (date) => {
    if (!date) return '';
    try {
      return formatDistanceToNow(new Date(date), { addSuffix: true, locale: ptBR });
    } catch {
      return '';
    }
  };

  // Truncate message
  const truncateMessage = (message, maxLength = 40) => {
    if (!message) return 'Sem mensagens';
    if (message.length <= maxLength) return message;
    return message.substring(0, maxLength) + '...';
  };

  return (
    <ButtonBase
      onClick={onClick}
      sx={{
        width: 1,
        p: 2,
        textAlign: 'left',
        bgcolor: selected ? 'action.selected' : 'transparent',
        '&:hover': {
          bgcolor: selected ? 'action.selected' : 'action.hover'
        },
        transition: 'background-color 0.2s'
      }}
    >
      <Stack direction="row" spacing={1.5} sx={{ width: 1, alignItems: 'flex-start' }}>
        {/* Avatar */}
        <Badge
          overlap="circular"
          anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
          badgeContent={getChannelIcon(ticket.channel)}
          sx={{
            '& .MuiBadge-badge': {
              bgcolor: 'background.paper',
              border: `1px solid ${theme.palette.divider}`,
              borderRadius: '50%',
              p: 0.25
            }
          }}
        >
          <Avatar
            alt={contact.name}
            src={contact.profilePicUrl}
            sx={{
              width: 48,
              height: 48,
              bgcolor: ticket.queue?.color || 'primary.main'
            }}
          >
            {ticket.isGroup ? (
              <GroupIcon />
            ) : (
              contact.name?.charAt(0)?.toUpperCase() || '?'
            )}
          </Avatar>
        </Badge>

        {/* Content */}
        <Stack sx={{ flex: 1, minWidth: 0 }}>
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
            <Typography
              variant="subtitle1"
              sx={{
                fontWeight: hasUnread ? 700 : 500,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 150
              }}
            >
              {contact.name || contact.number || 'Sem nome'}
            </Typography>
            <Typography variant="caption" color="textSecondary">
              {formatTime(ticket.updatedAt)}
            </Typography>
          </Stack>

          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mt: 0.5 }}>
            <Typography
              variant="body2"
              color={hasUnread ? 'textPrimary' : 'textSecondary'}
              sx={{
                fontWeight: hasUnread ? 600 : 400,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: 160
              }}
            >
              {truncateMessage(ticket.lastMessage)}
            </Typography>
            {hasUnread && (
              <Badge
                badgeContent={ticket.unreadMessages}
                color="primary"
                max={99}
                sx={{
                  '& .MuiBadge-badge': {
                    fontSize: 10,
                    height: 18,
                    minWidth: 18
                  }
                }}
              />
            )}
          </Stack>

          {/* Tags/Queue */}
          <Stack direction="row" spacing={0.5} sx={{ mt: 1, flexWrap: 'wrap', gap: 0.5 }}>
            {ticket.queue && (
              <Chip
                label={ticket.queue.name}
                size="small"
                sx={{
                  height: 20,
                  fontSize: 10,
                  bgcolor: ticket.queue.color,
                  color: '#fff',
                  '& .MuiChip-label': { px: 1 }
                }}
              />
            )}
            {ticket.user && (
              <Chip
                label={ticket.user.name}
                size="small"
                variant="outlined"
                sx={{
                  height: 20,
                  fontSize: 10,
                  '& .MuiChip-label': { px: 1 }
                }}
              />
            )}
          </Stack>
        </Stack>
      </Stack>
    </ButtonBase>
  );
}

TicketListItem.propTypes = {
  ticket: PropTypes.object.isRequired,
  selected: PropTypes.bool,
  onClick: PropTypes.func
};
