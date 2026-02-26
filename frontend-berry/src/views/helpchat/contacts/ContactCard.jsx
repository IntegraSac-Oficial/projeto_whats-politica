import PropTypes from 'prop-types';
import { useState } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Card from '@mui/material/Card';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Typography from '@mui/material/Typography';

// project imports
import { gridSpacing } from 'store/constant';
import { resolveContactAvatar } from 'utils/avatar';
import { getContrastText } from 'utils/colorUtils';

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
  const theme = useTheme();
  const [anchorEl, setAnchorEl] = useState(null);

  const handleMenuClick = (e) => { e.stopPropagation(); setAnchorEl(e.currentTarget); };
  const handleMenuClose = () => setAnchorEl(null);

  return (
    <Card
      sx={{
        p: 2,
        bgcolor: 'background.paper',
        border: '1px solid',
        borderColor: contact.active === false ? 'error.light' : 'divider',
        opacity: contact.active === false ? 0.7 : 1,
        height: '100%',
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      <Grid container spacing={gridSpacing} sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* Header */}
        <Grid size={12}>
          <Grid container spacing={gridSpacing}>
            <Grid onClick={() => onClick?.()} sx={{ cursor: 'pointer' }} size="grow">
              <Box sx={{ position: 'relative', display: 'inline-block' }}>
                <Avatar alt={contact.name} src={resolveContactAvatar(contact)} sx={{ width: 72, height: 72 }}>
                  {contact.name?.[0]?.toUpperCase()}
                </Avatar>
                <Avatar sx={{ position: 'absolute', bottom: 0, right: 0, width: 24, height: 24, bgcolor: 'background.paper', border: '2px solid', borderColor: 'background.paper' }}>
                  {getChannelIcon(contact.channel)}
                </Avatar>
              </Box>
            </Grid>
            <Grid>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                {contact.active === false && <Chip label="Bloqueado" size="small" color="error" />}
                <IconButton size="small" onClick={handleMenuClick}>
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
            </Grid>
          </Grid>
        </Grid>

        {/* Name and tags - fixed height area */}
        <Grid size={12} sx={{ minHeight: 64 }}>
          <Typography variant="h3" noWrap>{contact.name}</Typography>
          {contact.tags?.length > 0 && (
            <Box sx={{ display: 'flex', gap: 0.5, mt: 0.5, flexWrap: 'wrap', maxHeight: 44, overflow: 'hidden' }}>
              {contact.tags.map(tag => (
                <Chip key={tag.id} label={tag.name} size="small" sx={{ backgroundColor: tag.color, color: getContrastText(tag.color), fontSize: '0.7rem', height: 20, border: '1px solid', borderColor: 'divider' }} />
              ))}
            </Box>
          )}
        </Grid>

        {/* Phone */}
        <Grid size={12}>
          <Typography variant="caption" color="textSecondary">Telefone</Typography>
          <Typography variant="h6">{formatPhoneNumber(contact.number)}</Typography>
        </Grid>

        {/* Email and Connection */}
        <Grid size={12}>
          <Grid container spacing={gridSpacing}>
            <Grid size={6}>
              <Typography variant="caption" color="textSecondary">Email</Typography>
              <Typography variant="h6" noWrap>{contact.email || '-'}</Typography>
            </Grid>
            <Grid size={6}>
              <Typography variant="caption" color="textSecondary">Conexão</Typography>
              <Typography variant="h6" noWrap>{contact.whatsapp?.name || '-'}</Typography>
            </Grid>
          </Grid>
        </Grid>

        {/* Actions - pushed to bottom */}
        <Grid size={12} sx={{ mt: 'auto' }}>
          <Button variant="outlined" fullWidth startIcon={<IconMessage stroke={1.5} size={18} />} onClick={() => onActive?.()} disabled={contact.active === false}>
            Conversar
          </Button>
        </Grid>
      </Grid>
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
