import PropTypes from 'prop-types';
import { useState } from 'react';

// material-ui
import { alpha } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

// project imports
import { resolveContactAvatar } from 'utils/avatar';
import { getContrastText } from 'utils/colorUtils';
import useLgpdSettings from 'hooks/useLgpdSettings';

// assets
import { IconDots, IconMessage, IconEdit, IconBan, IconCircleCheck, IconTrash } from '@tabler/icons-react';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import InstagramIcon from '@mui/icons-material/Instagram';
import FacebookIcon from '@mui/icons-material/Facebook';
import TelegramIcon from '@mui/icons-material/Telegram';

// ==============================|| CONTACT CARD ||============================== //

const getChannelIcon = (channel) => {
  switch (channel) {
    case 'whatsapp': return <WhatsAppIcon sx={{ color: '#25D366', fontSize: 18 }} />;
    case 'instagram': return <InstagramIcon sx={{ color: '#E4405F', fontSize: 18 }} />;
    case 'facebook': return <FacebookIcon sx={{ color: '#1877F2', fontSize: 18 }} />;
    case 'telegram': return <TelegramIcon sx={{ color: '#0088cc', fontSize: 18 }} />;
    default: return <WhatsAppIcon sx={{ color: '#25D366', fontSize: 18 }} />;
  }
};

const formatPhoneNumber = (number) => {
  if (!number) return '';
  const cleaned = number.replace(/\D/g, '');
  if (cleaned.length === 13) return `+${cleaned.slice(0, 2)} (${cleaned.slice(2, 4)}) ${cleaned.slice(4, 9)}-${cleaned.slice(9)}`;
  if (cleaned.length === 12) return `+${cleaned.slice(0, 2)} (${cleaned.slice(2, 4)}) ${cleaned.slice(4, 8)}-${cleaned.slice(8)}`;
  return number;
};


export default function ContactCard({ contact, onActive, onClick, onEdit, onBlock, onDelete }) {
  const [anchorEl, setAnchorEl] = useState(null);
  const { hideNumber, maskPhone } = useLgpdSettings();

  const handleMenuClick = (e) => { e.stopPropagation(); setAnchorEl(e.currentTarget); };
  const handleMenuClose = () => setAnchorEl(null);

  return (
    <Card
      sx={{
        p: 0,
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: contact.active === false ? 'error.light' : 'divider',
        opacity: contact.active === false ? 0.7 : 1,
        width: '100%',
        minWidth: 260,
        height: 320,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        transition: 'all 0.3s ease',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: (theme) => `0 8px 24px ${alpha(theme.palette.primary.main, 0.15)}`,
          borderColor: 'primary.light'
        }
      }}
    >
      {/* Gradient top banner */}
      <Box sx={{
        height: 80, position: 'relative', overflow: 'hidden',
        background: (theme) => contact.active === false
          ? `linear-gradient(135deg, ${theme.palette.error.main} 0%, ${theme.palette.error.dark} 100%)`
          : `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.secondary.dark} 100%)`,
        '&:after': { content: '""', position: 'absolute', width: 120, height: 120, background: 'rgba(255,255,255,0.08)', borderRadius: '50%', top: -50, right: -30 },
        '&:before': { content: '""', position: 'absolute', width: 100, height: 100, background: 'rgba(255,255,255,0.05)', borderRadius: '50%', bottom: -60, left: -20 }
      }}>
        {/* Menu button on banner */}
        <Box sx={{ position: 'absolute', top: 8, right: 8, display: 'flex', alignItems: 'center', gap: 0.5 }}>
          {contact.active === false && <Chip label="Bloqueado" size="small" sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: '#fff', height: 20, fontSize: '0.65rem' }} />}
          <IconButton size="small" onClick={handleMenuClick} sx={{ color: 'rgba(255,255,255,0.8)', '&:hover': { bgcolor: 'rgba(255,255,255,0.15)' } }}>
            <IconDots stroke={1.5} size={18} />
          </IconButton>
        </Box>
        <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={handleMenuClose} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }} transformOrigin={{ vertical: 'top', horizontal: 'right' }}>
          <MenuItem onClick={() => { handleMenuClose(); onEdit?.(); }}>
            <IconEdit stroke={1.5} size={18} style={{ marginRight: 8 }} /> Editar
          </MenuItem>
          <MenuItem onClick={() => { handleMenuClose(); onBlock?.(); }}>
            {contact.active === false
              ? <><IconCircleCheck stroke={1.5} size={18} style={{ marginRight: 8 }} /> Desbloquear</>
              : <><IconBan stroke={1.5} size={18} style={{ marginRight: 8 }} /> Bloquear</>
            }
          </MenuItem>
          <MenuItem onClick={() => { handleMenuClose(); onDelete?.(); }} sx={{ color: 'error.main' }}>
            <IconTrash stroke={1.5} size={18} style={{ marginRight: 8 }} /> Excluir
          </MenuItem>
        </Menu>
      </Box>

      {/* Avatar overlapping banner */}
      <Box sx={{ px: 2, mt: -5, position: 'relative', zIndex: 1 }}>
        <Box onClick={() => onClick?.()} sx={{ cursor: 'pointer', position: 'relative', display: 'inline-block' }}>
          <Avatar alt={contact.name} src={resolveContactAvatar(contact)} sx={{
            width: 64, height: 64, border: '3px solid', borderColor: 'background.paper',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)', transition: 'transform 0.2s',
            '&:hover': { transform: 'scale(1.05)' }
          }}>
            {contact.name?.[0]?.toUpperCase()}
          </Avatar>
          <Avatar sx={{ position: 'absolute', bottom: 0, right: -4, width: 22, height: 22, bgcolor: 'background.paper', border: '2px solid', borderColor: 'background.paper' }}>
            {getChannelIcon(contact.channel)}
          </Avatar>
        </Box>
      </Box>

      <Stack spacing={1} sx={{ px: 2, pt: 1, pb: 2, flex: 1 }}>
        {/* Name and tags */}
        <Box sx={{ height: 50, overflow: 'hidden' }}>
          <Typography variant="h4" noWrap sx={{ fontWeight: 600 }}>{contact.name}</Typography>
          <Box sx={{ display: 'flex', gap: 0.5, mt: 0.5, flexWrap: 'wrap', maxHeight: 24, overflow: 'hidden' }}>
            {contact.tags?.length > 0 && contact.tags.map(tag => (
              <Chip key={tag.id} label={tag.name} size="small" sx={{ backgroundColor: tag.color, color: getContrastText(tag.color), fontSize: '0.65rem', height: 18, border: '1px solid', borderColor: 'divider' }} />
            ))}
          </Box>
        </Box>

        {/* Phone */}
        <Box>
          <Typography variant="caption" color="textSecondary">Telefone</Typography>
          <Typography variant="body2" noWrap fontWeight={500}>{hideNumber ? maskPhone(contact.number) : formatPhoneNumber(contact.number)}</Typography>
        </Box>

        {/* Email and Connection */}
        <Grid container spacing={1}>
          <Grid size={6}>
            <Typography variant="caption" color="textSecondary">Email</Typography>
            <Typography variant="body2" noWrap>{contact.email || '-'}</Typography>
          </Grid>
          <Grid size={6}>
            <Typography variant="caption" color="textSecondary">Conexão</Typography>
            <Typography variant="body2" noWrap>{contact.whatsapp?.name || '-'}</Typography>
          </Grid>
        </Grid>

        {/* Action button */}
        <Box sx={{ mt: 'auto' }}>
          <Button variant="outlined" fullWidth startIcon={<IconMessage stroke={1.5} size={18} />} onClick={() => onActive?.()} disabled={contact.active === false}
            sx={{ borderRadius: 2, transition: 'all 0.2s' }}>
            Conversar
          </Button>
        </Box>
      </Stack>
    </Card>
  );
}

ContactCard.propTypes = {
  contact: PropTypes.shape({
    id: PropTypes.number, name: PropTypes.string, number: PropTypes.string, email: PropTypes.string,
    profilePicUrl: PropTypes.string, avatar: PropTypes.string, channel: PropTypes.string,
    active: PropTypes.bool, whatsapp: PropTypes.object, tags: PropTypes.array
  }),
  onActive: PropTypes.func, onClick: PropTypes.func, onEdit: PropTypes.func, onBlock: PropTypes.func, onDelete: PropTypes.func
};