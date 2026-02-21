import PropTypes from 'prop-types';

// material-ui
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

// project imports
import { gridSpacing } from 'store/constant';
import { resolveContactAvatar } from 'utils/avatar';
import { getContrastText } from 'utils/colorUtils';

// assets
import { IconMessage, IconEdit, IconTrash, IconCircleCheck, IconCircleX } from '@tabler/icons-react';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import InstagramIcon from '@mui/icons-material/Instagram';
import FacebookIcon from '@mui/icons-material/Facebook';
import TelegramIcon from '@mui/icons-material/Telegram';

// ==============================|| CONTACT LIST ITEM ||============================== //

const getChannelIcon = (channel) => {
  const sx = { fontSize: 16 };
  switch (channel) {
    case 'whatsapp': return <WhatsAppIcon sx={{ ...sx, color: '#25D366' }} />;
    case 'instagram': return <InstagramIcon sx={{ ...sx, color: '#E4405F' }} />;
    case 'facebook': return <FacebookIcon sx={{ ...sx, color: '#1877F2' }} />;
    case 'telegram': return <TelegramIcon sx={{ ...sx, color: '#0088cc' }} />;
    default: return <WhatsAppIcon sx={{ ...sx, color: '#25D366' }} />;
  }
};

const formatPhoneNumber = (number) => {
  if (!number) return '';
  const cleaned = number.replace(/\D/g, '');
  if (cleaned.length === 13) return `+${cleaned.slice(0, 2)} (${cleaned.slice(2, 4)}) ${cleaned.slice(4, 9)}-${cleaned.slice(9)}`;
  if (cleaned.length === 12) return `+${cleaned.slice(0, 2)} (${cleaned.slice(2, 4)}) ${cleaned.slice(4, 8)}-${cleaned.slice(8)}`;
  return number;
};

export default function ContactList({ contact, selected, onSelect, onActive, onClick, onEdit, onDelete }) {
  return (
    <Box
      sx={{
        py: 2,
        borderTop: '1px solid',
        borderColor: 'divider',
        opacity: contact.active === false ? 0.6 : 1,
        bgcolor: selected ? 'action.selected' : 'transparent',
        '&:hover': { bgcolor: 'action.hover' }
      }}
    >
      <Grid container spacing={gridSpacing} sx={{ alignItems: 'center' }}>
        {/* Checkbox */}
        <Grid>
          <Checkbox checked={selected} onChange={() => onSelect?.()} onClick={(e) => e.stopPropagation()} />
        </Grid>

        {/* Avatar and Name */}
        <Grid size={{ xs: 12, sm: 4 }} onClick={() => onClick?.()} sx={{ cursor: 'pointer' }}>
          <Grid container spacing={gridSpacing} sx={{ alignItems: 'center', flexWrap: 'nowrap' }}>
            <Grid>
              <Box sx={{ position: 'relative' }}>
                <Avatar alt={contact.name} src={resolveContactAvatar(contact)} sx={{ width: 48, height: 48 }}>
                  {contact.name?.[0]?.toUpperCase()}
                </Avatar>
                <Avatar sx={{ position: 'absolute', bottom: -2, right: -2, width: 22, height: 22, bgcolor: 'background.paper', border: '2px solid', borderColor: 'background.paper' }}>
                  {getChannelIcon(contact.channel)}
                </Avatar>
              </Box>
            </Grid>
            <Grid size={{ sm: 'grow' }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="h4">{contact.name}</Typography>
                {contact.active === false && <Chip label="Bloqueado" size="small" color="error" sx={{ height: 18, fontSize: '0.65rem' }} />}
              </Box>
              <Typography variant="caption" color="textSecondary">{formatPhoneNumber(contact.number)}</Typography>
              {contact.tags?.length > 0 && (
                <Box sx={{ display: 'flex', gap: 0.5, mt: 0.5, flexWrap: 'wrap' }}>
                  {contact.tags.slice(0, 3).map(tag => (
                    <Chip key={tag.id} label={tag.name} size="small" sx={{ backgroundColor: tag.color, color: getContrastText(tag.color), fontSize: '0.65rem', height: 18, border: '1px solid', borderColor: 'divider' }} />
                  ))}
                  {contact.tags.length > 3 && <Chip label={`+${contact.tags.length - 3}`} size="small" sx={{ fontSize: '0.65rem', height: 18 }} />}
                </Box>
              )}
            </Grid>
          </Grid>
        </Grid>

        {/* Email */}
        <Grid size={{ xs: 6, sm: 2 }} sx={{ display: { xs: 'none', md: 'block' } }}>
          <Typography variant="caption" color="textSecondary">Email</Typography>
          <Typography variant="body2" noWrap>{contact.email || '-'}</Typography>
        </Grid>

        {/* Connection */}
        <Grid size={{ xs: 6, sm: 2 }} sx={{ display: { xs: 'none', md: 'block' } }}>
          <Typography variant="caption" color="textSecondary">Conexão</Typography>
          <Typography variant="body2" noWrap>{contact.whatsapp?.name || '-'}</Typography>
        </Grid>

        {/* Status */}
        <Grid size={{ xs: 6, sm: 1 }} sx={{ display: { xs: 'none', sm: 'block' }, textAlign: 'center' }}>
          {contact.active !== false
            ? <IconCircleCheck stroke={1.5} size={20} style={{ color: 'var(--mui-palette-success-main)' }} />
            : <IconCircleX stroke={1.5} size={20} style={{ color: 'var(--mui-palette-error-main)' }} />
          }
        </Grid>

        {/* Actions */}
        <Grid size={{ xs: 12, sm: 2 }}>
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: { xs: 'flex-start', sm: 'flex-end' }, gap: 0.5 }}>
            <Tooltip placement="top" title="Conversar">
              <span>
                <IconButton size="small" onClick={() => onActive?.()} disabled={contact.active === false} color="primary">
                  <IconMessage stroke={1.5} size={18} />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip placement="top" title="Editar">
              <IconButton size="small" onClick={() => onEdit?.()} color="secondary">
                <IconEdit stroke={1.5} size={18} />
              </IconButton>
            </Tooltip>
            <Tooltip placement="top" title="Excluir">
              <IconButton size="small" onClick={() => onDelete?.()} color="error">
                <IconTrash stroke={1.5} size={18} />
              </IconButton>
            </Tooltip>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
}

ContactList.propTypes = {
  contact: PropTypes.shape({
    id: PropTypes.number, name: PropTypes.string, number: PropTypes.string, email: PropTypes.string,
    profilePicUrl: PropTypes.string, avatar: PropTypes.string, channel: PropTypes.string,
    active: PropTypes.bool, whatsapp: PropTypes.object, tags: PropTypes.array
  }),
  selected: PropTypes.bool, onSelect: PropTypes.func, onActive: PropTypes.func, onClick: PropTypes.func, onEdit: PropTypes.func, onDelete: PropTypes.func
};
