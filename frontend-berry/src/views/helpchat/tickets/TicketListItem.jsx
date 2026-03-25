import { Fragment, useMemo, useState } from 'react';
import PropTypes from 'prop-types';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Badge from '@mui/material/Badge';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemText from '@mui/material/ListItemText';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import IconButton from '@mui/material/IconButton';
import Tooltip from '@mui/material/Tooltip';

// project imports
import Avatar from 'ui-component/extended/Avatar';
import useConfig from 'hooks/useConfig';

// assets
import { 
  IconMessageCircle,
  IconUsers,
  IconUser,
  IconCircles,
  IconBrandWhatsapp,
  IconBrandInstagram,
  IconBrandFacebook,
  IconBrandTelegram,
  IconWorld,
  IconCheck,
  IconArrowsLeftRight,
  IconX,
  IconTag,
  IconPin,
  IconPinnedOff
} from '@tabler/icons-react';

// utils
import { formatDistanceToNow } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { resolveContactAvatar } from 'utils/avatar';
import { getContrastText } from 'utils/colorUtils';
import useLgpdSettings from 'hooks/useLgpdSettings';

// ==============================|| TICKET LIST ITEM ||============================== //

// Get channel icon
const getChannelIcon = (channel) => {
  const iconProps = { size: 10, style: { marginRight: 2 } };
  
  switch (channel) {
    case 'whatsapp':
      return <IconBrandWhatsapp {...iconProps} />;
    case 'instagram':
      return <IconBrandInstagram {...iconProps} />;
    case 'facebook':
      return <IconBrandFacebook {...iconProps} />;
    case 'telegram':
      return <IconBrandTelegram {...iconProps} />;
    case 'website':
      return <IconWorld {...iconProps} />;
    default:
      return <IconBrandWhatsapp {...iconProps} />;
  }
};

// Get default channel color
const getChannelColor = (channel) => {
  switch (channel) {
    case 'whatsapp':
      return '#25D366';
    case 'instagram':
      return '#E4405F';
    case 'facebook':
      return '#1877F2';
    case 'telegram':
      return '#0088cc';
    case 'website':
      return '#7D7D7D';
    default:
      return '#25D366';
  }
};

export default function TicketListItem({ ticket, selected, onClick, onAccept, onTransfer, onResolve, isPinned, onPin, onUnpin }) {
  const theme = useTheme();
  const { state: { borderRadius } } = useConfig();
  const { hideNumber, maskPhone } = useLgpdSettings();
  const [hover, setHover] = useState(false);
  const contact = ticket.contact || {};
  const hasUnread = ticket.unreadMessages > 0;

  // Format time
  const formatTime = (date) => {
    if (!date) return '';
    try {
      return formatDistanceToNow(new Date(date), { addSuffix: false, locale: ptBR });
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

  // Format last message preview — friendly labels for media types
  const formatLastMessage = (msg) => {
    if (!msg) return { icon: null, text: 'Sem mensagens' };
    // Patterns: "media:audio||", "media:image||caption", "media:video||", etc.
    const mediaMatch = msg.match(/^media:(\w+)\|/);
    if (mediaMatch) {
      const type = mediaMatch[1];
      const caption = msg.split('|').pop();
      const map = {
        audio: { emoji: '🎵', label: 'Áudio' },
        ptt: { emoji: '🎤', label: 'Áudio' },
        image: { emoji: '📷', label: 'Foto' },
        video: { emoji: '🎥', label: 'Vídeo' },
        document: { emoji: '📄', label: 'Documento' },
        sticker: { emoji: '🏷️', label: 'Figurinha' },
        location: { emoji: '📍', label: 'Localização' },
        vcard: { emoji: '👤', label: 'Contato' },
        contactMessage: { emoji: '👤', label: 'Contato' },
        contactsArrayMessage: { emoji: '👥', label: 'Contatos' }
      };
      const info = map[type] || { emoji: '📎', label: 'Mídia' };
      return { emoji: info.emoji, text: caption || info.label };
    }
    return { emoji: null, text: truncateMessage(msg, 30) };
  };

  const lastMsg = formatLastMessage(ticket.lastMessage);

  // Get connection chip props
  const connectionChip = useMemo(() => {
    if (!ticket.whatsapp) return null;

    const customColor = ticket.whatsapp.tagColor;
    const channel = ticket.channel || 'whatsapp';
    const connectionName = ticket.whatsapp.name || 'Conexão';
    
    const color = customColor || getChannelColor(channel);

    // Ícone maior e mais bold para melhor visibilidade
    const icon = (() => {
      const iconProps = { size: 11, stroke: 3 };
      switch (channel) {
        case 'whatsapp':
          return <IconBrandWhatsapp {...iconProps} />;
        case 'instagram':
          return <IconBrandInstagram {...iconProps} />;
        case 'facebook':
          return <IconBrandFacebook {...iconProps} />;
        case 'telegram':
          return <IconBrandTelegram {...iconProps} />;
        case 'website':
          return <IconWorld {...iconProps} />;
        default:
          return <IconBrandWhatsapp {...iconProps} />;
      }
    })();

    return {
      label: connectionName,
      icon,
      color
    };
  }, [ticket.whatsapp, ticket.channel]);

  // Handle action buttons
  const handleAccept = (e) => {
    e.stopPropagation();
    onAccept?.(ticket);
  };

  const handleTransfer = (e) => {
    e.stopPropagation();
    onTransfer?.(ticket);
  };

  const handleResolve = (e) => {
    e.stopPropagation();
    onResolve?.(ticket);
  };

  const handlePin = (e) => {
    e.stopPropagation();
    if (isPinned) {
      onUnpin?.(ticket);
    } else {
      onPin?.(ticket);
    }
  };

  return (
    <Fragment>
      <ListItemButton 
        onClick={onClick} 
        selected={selected}
        onMouseEnter={() => setHover(true)}
        onMouseLeave={() => setHover(false)}
        sx={{
          py: 1,
          pb: 2.5,
          position: 'relative',
          transition: theme.transitions.create(['background-color', 'border-left-color', 'padding-left', 'box-shadow'], {
            easing: theme.transitions.easing.easeInOut,
            duration: theme.transitions.duration.shorter
          }),
          ...(selected && {
            borderLeft: '4px solid',
            borderLeftColor: 'primary.main',
            bgcolor: 'primary.lighter',
            pl: 1.5,
            '&:hover': {
              bgcolor: 'primary.lighter'
            },
            ...theme.applyStyles('dark', {
              bgcolor: 'primary.dark'
            })
          }),
          ...(!selected && ticket.isTransfered && {
            bgcolor: 'error.lighter',
            borderLeft: '4px solid',
            borderLeftColor: 'error.main',
            pl: 1.5,
            '&:hover': {
              bgcolor: 'error.lighter'
            },
            ...theme.applyStyles('dark', {
              bgcolor: 'rgba(211, 47, 47, 0.08)',
              '&:hover': {
                bgcolor: 'rgba(211, 47, 47, 0.12)'
              }
            })
          }),
          ...(!selected && !ticket.isTransfered && {
            '&:hover': {
              bgcolor: 'grey.50',
              ...theme.applyStyles('dark', {
                bgcolor: 'dark.800'
              })
            }
          })
        }}
      >
        {/* Avatar */}
        <ListItemAvatar sx={{ minWidth: 'auto', mr: 1.5 }}>
          <Badge
            badgeContent={hasUnread ? ticket.unreadMessages : 0}
            color="secondary"
            max={99}
            overlap="circular"
            anchorOrigin={{
              vertical: 'top',
              horizontal: 'right'
            }}
            sx={{
              '& .MuiBadge-badge': {
                fontSize: '0.625rem',
                height: 18,
                minWidth: 18,
                fontWeight: 600
              }
            }}
          >
            <Avatar
              size="md"
              alt={contact.name}
              src={resolveContactAvatar(contact, ticket.channel, ticket)}
              color={ticket.queue?.color ? undefined : 'primary'}
              sx={{
                width: 50,
                height: 50,
                ...(ticket.queue?.color && {
                  bgcolor: ticket.queue.color,
                  color: getContrastText(ticket.queue.color)
                })
              }}
            >
              {ticket.isGroup ? (
                <IconUsers size={20} />
              ) : (
                contact.name?.charAt(0)?.toUpperCase() || '?'
              )}
            </Avatar>
          </Badge>
        </ListItemAvatar>
        
        <ListItemText
          disableTypography
          sx={{ my: 0 }}
          primary={(
            <Stack component="div" spacing={0}>
              {/* Linha 1: Nome + Tempo */}
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 0.25 }}>
                <Stack direction="row" sx={{ alignItems: 'center', gap: 0.75, flex: 1, minWidth: 0 }}>
                  <Tooltip title={contact.name || (hideNumber ? maskPhone(contact.number) : contact.number) || 'Sem nome'} placement="top">
                    <Typography
                      variant="subtitle1"
                      component="div"
                      sx={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        fontWeight: 600,
                        color: 'text.primary',
                        textTransform: 'uppercase',
                        fontSize: '0.875rem'
                      }}
                    >
                      {contact.name || (hideNumber ? maskPhone(contact.number) : contact.number) || 'Sem nome'}
                    </Typography>
                  </Tooltip>
                  {(() => {
                    const kanbanLane = ticket.tags?.find(t => t.kanban === 1 || t.kanban === '1');
                    if (kanbanLane) {
                      return (
                        <Tooltip title={`Etapa: ${kanbanLane.name}`} placement="top">
                          <Box
                            sx={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              px: 0.5,
                              py: 0.125,
                              fontSize: '0.625rem',
                              fontWeight: 800,
                              lineHeight: 1,
                              bgcolor: kanbanLane.color || 'grey.500',
                              color: getContrastText(kanbanLane.color || '#757575'),
                              borderRadius: `${borderRadius}px`,
                              gap: 0.25,
                              flexShrink: 0
                            }}
                          >
                            <IconTag size={10} stroke={3} />
                            {kanbanLane.name}
                          </Box>
                        </Tooltip>
                      );
                    }
                    if (ticket.isTransfered) {
                      return (
                        <Tooltip title="Ticket transferido" placement="top">
                          <Box
                            sx={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              px: 0.5,
                              py: 0.125,
                              fontSize: '0.625rem',
                              fontWeight: 800,
                              lineHeight: 1,
                              bgcolor: 'error.main',
                              color: '#fff',
                              borderRadius: `${borderRadius}px`,
                              gap: 0.25,
                              flexShrink: 0,
                              animation: 'pulse 2s ease-in-out 3',
                              '@keyframes pulse': {
                                '0%, 100%': { opacity: 1 },
                                '50%': { opacity: 0.5 }
                              }
                            }}
                          >
                            <IconArrowsLeftRight size={10} stroke={3} />
                            Transferido
                          </Box>
                        </Tooltip>
                      );
                    }
                    return null;
                  })()}
                </Stack>
                <Typography 
                  variant="caption" 
                  component="span"
                  color="text.secondary"
                  sx={{ 
                    flexShrink: 0,
                    fontSize: '0.75rem',
                    ml: 1
                  }}
                >
                  {formatTime(ticket.updatedAt)}
                </Typography>
              </Stack>

              {/* Linha 2: Mensagem + Tag de Conexão */}
              <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 0.75 }}>
                <Stack direction="row" spacing={0.25} sx={{ alignItems: 'center', flex: 1, minWidth: 0 }}>
                  <IconMessageCircle size={14} style={{ color: 'var(--mui-palette-text-disabled)', flexShrink: 0 }} />
                  <Tooltip title={lastMsg.text} placement="bottom-start">
                    <Typography
                      variant="body2"
                      component="span"
                      color="text.secondary"
                      sx={{
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        fontSize: '0.8125rem'
                      }}
                    >
                      {lastMsg.emoji && `${lastMsg.emoji} `}{lastMsg.text}
                    </Typography>
                  </Tooltip>
                </Stack>
                
                {connectionChip && (
                  <Tooltip title={`Conexão: ${connectionChip.label}`} placement="top">
                    <Box
                      sx={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        px: 0.375,
                        py: 0.125,
                        fontSize: '0.6875rem',
                        fontWeight: 800,
                        lineHeight: 1,
                        textTransform: 'capitalize',
                        bgcolor: connectionChip.color,
                        color: getContrastText(connectionChip.color),
                        borderRadius: `${borderRadius}px`,
                        gap: 0.375,
                        flexShrink: 0
                      }}
                    >
                      {connectionChip.icon}
                      {connectionChip.label}
                    </Box>
                  </Tooltip>
                )}
              </Stack>
            </Stack>
          )}
        />

        {/* Linha 3: Tags abaixo (alinhadas com avatar) */}
        <Stack 
          direction="row" 
          spacing={0.5} 
          sx={{ 
            position: 'absolute',
            bottom: 4,
            left: 16,
            alignItems: 'center'
          }}
        >
          {ticket.user && (
            <Tooltip title={`Atendente: ${ticket.user.name}`} placement="bottom">
              <Box
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  px: 0.375,
                  py: 0.125,
                  fontSize: '0.6875rem',
                  fontWeight: 800,
                  lineHeight: 1,
                  textTransform: 'capitalize',
                  bgcolor: 'secondary.main',
                  color: '#fff',
                  borderRadius: `${borderRadius}px`,
                  gap: 0.375,
                  ...theme.applyStyles('dark', {
                    bgcolor: 'secondary.main'
                  })
                }}
              >
                <IconUser size={11} stroke={3} />
                {ticket.user.name}
              </Box>
            </Tooltip>
          )}

          {ticket.queue && (
            <Tooltip title={`Fila: ${ticket.queue.name}`} placement="bottom">
              <Box
                sx={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  px: 0.375,
                  py: 0.125,
                  fontSize: '0.6875rem',
                  fontWeight: 800,
                  lineHeight: 1,
                  textTransform: 'capitalize',
                  bgcolor: ticket.queue.color,
                  color: getContrastText(ticket.queue.color),
                  borderRadius: `${borderRadius}px`,
                  gap: 0.375
                }}
              >
                <IconCircles size={11} stroke={3} />
                {ticket.queue.name}
              </Box>
            </Tooltip>
          )}
        </Stack>

        {/* Botões de ação - visíveis no hover */}
        <Stack
          direction="row"
          spacing={0.5}
          sx={{
            position: 'absolute',
            right: 8,
            bottom: 3,
            alignItems: 'center',
            opacity: hover ? 1 : 0,
            transition: 'opacity 0.2s ease'
          }}
        >
          {ticket.status === 'pending' && (
            <Tooltip title="Aceitar atendimento">
              <IconButton 
                size="small" 
                color="success" 
                onClick={handleAccept} 
                sx={{ 
                  p: 0.5,
                  borderRadius: `${borderRadius}px`,
                  '&:hover': { bgcolor: 'success.lighter' }
                }}
              >
                <IconCheck size={16} stroke={2.5} />
              </IconButton>
            </Tooltip>
          )}
          <Tooltip title={isPinned ? 'Desafixar' : 'Fixar na barra'}>
            <IconButton
              size="small"
              color={isPinned ? 'warning' : 'default'}
              onClick={handlePin}
              sx={{
                p: 0.5,
                borderRadius: `${borderRadius}px`,
                '&:hover': { bgcolor: isPinned ? 'warning.lighter' : 'grey.100' }
              }}
            >
              {isPinned ? <IconPinnedOff size={16} stroke={2.5} /> : <IconPin size={16} stroke={2.5} />}
            </IconButton>
          </Tooltip>
          {ticket.status !== 'closed' && (
            <>
              <Tooltip title="Transferir atendimento">
                <IconButton 
                  size="small" 
                  color="primary" 
                  onClick={handleTransfer} 
                  sx={{ 
                    p: 0.5,
                    borderRadius: `${borderRadius}px`,
                    '&:hover': { bgcolor: 'primary.lighter' }
                  }}
                >
                  <IconArrowsLeftRight size={16} stroke={2.5} />
                </IconButton>
              </Tooltip>
              <Tooltip title="Resolver atendimento">
                <IconButton 
                  size="small" 
                  color="error" 
                  onClick={handleResolve} 
                  sx={{ 
                    p: 0.5,
                    borderRadius: `${borderRadius}px`,
                    '&:hover': { bgcolor: 'error.lighter' }
                  }}
                >
                  <IconX size={16} stroke={2.5} />
                </IconButton>
              </Tooltip>
            </>
          )}
        </Stack>
      </ListItemButton>
      <Divider />
    </Fragment>
  );
}

TicketListItem.propTypes = {
  ticket: PropTypes.object.isRequired,
  selected: PropTypes.bool,
  onClick: PropTypes.func,
  onAccept: PropTypes.func,
  onTransfer: PropTypes.func,
  onResolve: PropTypes.func,
  isPinned: PropTypes.bool,
  onPin: PropTypes.func,
  onUnpin: PropTypes.func
};
