import PropTypes from 'prop-types';
import { memo, useMemo } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Chip from '@mui/material/Chip';
import List from '@mui/material/List';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

// project imports
import { resolveTicketContactAvatar } from 'utils/avatar';
import { withAlpha } from 'utils/colorUtils';

// assets
import { IconBrandWhatsapp, IconWorldWww, IconBrandInstagram, IconBrandFacebook, IconBrandTelegram } from '@tabler/icons-react';
import PersonTwoToneIcon from '@mui/icons-material/PersonTwoTone';
import GroupsTwoToneIcon from '@mui/icons-material/GroupsTwoTone';

// ==============================|| CHANNEL ICON ||============================== //

const getChannelIcon = (channel) => {
  const size = 14;
  switch (channel) {
    case 'whatsapp':
      return <IconBrandWhatsapp size={size} />;
    case 'instagram':
      return <IconBrandInstagram size={size} />;
    case 'facebook':
    case 'messenger':
      return <IconBrandFacebook size={size} />;
    case 'telegram':
      return <IconBrandTelegram size={size} />;
    case 'website':
    case 'webchat':
      return <IconWorldWww size={size} />;
    default:
      return <IconBrandWhatsapp size={size} />;
  }
};

// ==============================|| FORMAT TIME ||============================== //

const formatTime = (date) => {
  if (!date) return '';
  try {
    const d = new Date(date);
    const now = new Date();
    const diffMs = now - d;
    const diffMin = Math.floor(diffMs / 60000);

    if (diffMin < 1) return 'agora';
    if (diffMin < 60) return `${diffMin}min`;
    if (diffMin < 1440) return `${Math.floor(diffMin / 60)}h`;
    return `${Math.floor(diffMin / 1440)}d`;
  } catch (_) {
    return '';
  }
};

// ==============================|| NOTIFICATION LIST ||============================== //

function NotificationList({ notifications, onNotificationClick }) {
  const theme = useTheme();

  const items = useMemo(
    () =>
      notifications.map((ticket) => {
        const contact = ticket.contact || {};
        const contactName = contact.name || contact.number || 'Contato';
        const avatarUrl = resolveTicketContactAvatar(ticket);
        const channel = ticket.channel || 'whatsapp';
        const hasUnread = ticket.unreadMessages > 0;
        const lastMessage = ticket.lastMessage || '';
        const connectionName = ticket.whatsapp?.name || '';
        const queueName = ticket.queue?.name || '';
        const queueColor = ticket.queue?.color || theme.palette.primary.main;

        // Truncate message
        let preview = lastMessage;
        if (preview.length > 50) preview = preview.substring(0, 50) + '...';
        if (!preview) preview = 'Nova conversa';

        return {
          id: ticket.id,
          ticket,
          contactName,
          avatarUrl,
          channel,
          hasUnread,
          preview,
          connectionName,
          queueName,
          queueColor,
          isGroup: ticket.isGroup,
          updatedAt: ticket.updatedAt
        };
      }),
    [notifications, theme.palette.primary.main]
  );

  return (
    <List sx={{ width: '100%', py: 0 }}>
      {items.map((item) => (
        <ListItemButton
          key={item.id}
          onClick={() => onNotificationClick(item.ticket)}
          sx={{
            py: 1.25,
            px: 2,
            borderBottom: '1px solid',
            borderColor: 'divider',
            ...(item.hasUnread && {
              bgcolor: withAlpha(theme.palette.warning.light, 0.08),
              ...theme.applyStyles('dark', {
                bgcolor: withAlpha(theme.palette.warning.dark, 0.08)
              })
            }),
            '&:hover': {
              bgcolor: withAlpha(theme.palette.grey[200], 0.3),
              ...theme.applyStyles('dark', { bgcolor: 'dark.900' })
            }
          }}
        >
          <ListItemAvatar sx={{ minWidth: 48 }}>
            <Avatar
              alt={item.contactName}
              src={avatarUrl(item.avatarUrl)}
              sx={{ width: 36, height: 36 }}
            >
              {item.isGroup ? (
                <GroupsTwoToneIcon sx={{ fontSize: '1.2rem' }} />
              ) : (
                <PersonTwoToneIcon sx={{ fontSize: '1.2rem' }} />
              )}
            </Avatar>
          </ListItemAvatar>
          <ListItemText
            primary={
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                <Stack direction="row" sx={{ alignItems: 'center', gap: 0.5, minWidth: 0, flex: 1 }}>
                  {getChannelIcon(item.channel)}
                  <Typography
                    variant="subtitle2"
                    noWrap
                    sx={{
                      fontWeight: item.hasUnread ? 700 : 500,
                      maxWidth: 160
                    }}
                  >
                    {item.contactName}
                  </Typography>
                </Stack>
                <Typography variant="caption" sx={{ color: 'text.secondary', whiteSpace: 'nowrap', ml: 1 }}>
                  {formatTime(item.updatedAt)}
                </Typography>
              </Stack>
            }
            secondary={
              <Stack sx={{ gap: 0.5, mt: 0.25 }}>
                <Typography
                  variant="caption"
                  noWrap
                  sx={{
                    color: item.hasUnread ? 'text.primary' : 'text.secondary',
                    fontWeight: item.hasUnread ? 600 : 400,
                    maxWidth: 240
                  }}
                >
                  {item.preview}
                </Typography>
                <Stack direction="row" sx={{ gap: 0.5, flexWrap: 'wrap' }}>
                  {item.queueName && (
                    <Chip
                      label={item.queueName}
                      size="small"
                      sx={{
                        height: 18,
                        fontSize: '0.65rem',
                        bgcolor: item.queueColor,
                        color: '#fff',
                        '& .MuiChip-label': { px: 0.75 }
                      }}
                    />
                  )}
                  {item.connectionName && (
                    <Chip
                      label={item.connectionName}
                      size="small"
                      variant="outlined"
                      sx={{
                        height: 18,
                        fontSize: '0.65rem',
                        '& .MuiChip-label': { px: 0.75 }
                      }}
                    />
                  )}
                  {item.hasUnread && (
                    <Chip
                      label={item.ticket.unreadMessages}
                      size="small"
                      color="error"
                      sx={{
                        height: 18,
                        fontSize: '0.65rem',
                        '& .MuiChip-label': { px: 0.75 }
                      }}
                    />
                  )}
                </Stack>
              </Stack>
            }
          />
        </ListItemButton>
      ))}
    </List>
  );
}

// Helper to handle avatar URL
function avatarUrl(url) {
  if (!url || url === '/nopicture.png' || url === '/webchat-avatar.svg') return '';
  return url;
}

NotificationList.propTypes = {
  notifications: PropTypes.array.isRequired,
  onNotificationClick: PropTypes.func.isRequired
};

export default memo(NotificationList);
