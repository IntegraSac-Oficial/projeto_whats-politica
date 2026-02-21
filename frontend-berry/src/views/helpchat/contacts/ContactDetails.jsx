import PropTypes from 'prop-types';
import { cloneElement } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import useScrollTrigger from '@mui/material/useScrollTrigger';

// project imports
import SubCard from 'ui-component/cards/SubCard';
import { gridSpacing } from 'store/constant';
import { resolveContactAvatar } from 'utils/avatar';
import { getContrastText } from 'utils/colorUtils';

// assets
import {
  IconX, IconPhone, IconMail, IconLink, IconTag, IconMessage,
  IconEdit, IconBan, IconCircleCheck, IconTrash, IconHistory
} from '@tabler/icons-react';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import InstagramIcon from '@mui/icons-material/Instagram';
import FacebookIcon from '@mui/icons-material/Facebook';
import TelegramIcon from '@mui/icons-material/Telegram';

// ==============================|| ELEVATION SCROLL ||============================== //

function ElevationScroll({ children, window }) {
  const trigger = useScrollTrigger({ disableHysteresis: true, threshold: 130, target: window || undefined });
  return cloneElement(children, {
    style: { position: trigger ? 'fixed' : 'relative', top: trigger ? 83 : 0, width: trigger ? 318 : '100%' }
  });
}

const getChannelIcon = (channel) => {
  switch (channel) {
    case 'whatsapp': return <WhatsAppIcon sx={{ color: '#25D366' }} />;
    case 'instagram': return <InstagramIcon sx={{ color: '#E4405F' }} />;
    case 'facebook': return <FacebookIcon sx={{ color: '#1877F2' }} />;
    case 'telegram': return <TelegramIcon sx={{ color: '#0088cc' }} />;
    default: return <WhatsAppIcon sx={{ color: '#25D366' }} />;
  }
};

const formatPhoneNumber = (number) => {
  if (!number) return '-';
  const cleaned = number.replace(/\D/g, '');
  if (cleaned.length === 13) return `+${cleaned.slice(0, 2)} (${cleaned.slice(2, 4)}) ${cleaned.slice(4, 9)}-${cleaned.slice(9)}`;
  if (cleaned.length === 12) return `+${cleaned.slice(0, 2)} (${cleaned.slice(2, 4)}) ${cleaned.slice(4, 8)}-${cleaned.slice(8)}`;
  return number;
};

export default function ContactDetails({ contact, onClose, onEditClick, onDelete, onBlock, onStartConversation, ...others }) {
  const theme = useTheme();

  return (
    <ElevationScroll {...others}>
      <SubCard
        content={false}
        sx={{
          bgcolor: 'grey.50',
          width: '100%',
          maxWidth: 342,
          height: 'calc(100vh - 105px)',
          overflowY: 'auto',
          ...theme.applyStyles('dark', { bgcolor: 'dark.main' })
        }}
      >
        <Grid container spacing={gridSpacing} sx={{ p: 3 }}>
          {/* Header */}
          <Grid size={12}>
            <Grid container spacing={1} sx={{ alignItems: 'center' }}>
              <Grid>
                <Box sx={{ position: 'relative', display: 'inline-block' }}>
                  <Avatar alt={contact.name} src={resolveContactAvatar(contact)} sx={{ width: 64, height: 64 }}>
                    {contact.name?.[0]?.toUpperCase()}
                  </Avatar>
                  <Avatar sx={{ position: 'absolute', bottom: 0, right: 0, width: 22, height: 22, bgcolor: 'background.paper', border: '2px solid', borderColor: 'background.paper' }}>
                    {getChannelIcon(contact.channel)}
                  </Avatar>
                </Box>
              </Grid>
              <Grid size="grow">
                <Typography variant="h5" sx={{ fontSize: '1rem' }}>{contact.name}</Typography>
                <Box sx={{ display: 'flex', gap: 0.5, mt: 0.5 }}>
                  {contact.active !== false
                    ? <Chip label="Ativo" size="small" color="success" />
                    : <Chip label="Bloqueado" size="small" color="error" />
                  }
                  {contact.isGroup && <Chip label="Grupo" size="small" color="info" />}
                </Box>
              </Grid>
              <Grid>
                <IconButton onClick={onClose} size="large"><IconX stroke={1.5} size={20} /></IconButton>
              </Grid>
            </Grid>
          </Grid>

          {/* Action Buttons */}
          <Grid size={12}>
            <Grid container spacing={1}>
              <Grid size={6}>
                <Button variant="outlined" fullWidth startIcon={<IconEdit stroke={1.5} size={18} />} onClick={onEditClick}>Editar</Button>
              </Grid>
              <Grid size={6}>
                <Button
                  variant="outlined"
                  color={contact.active !== false ? 'error' : 'success'}
                  fullWidth
                  startIcon={contact.active !== false ? <IconBan stroke={1.5} size={18} /> : <IconCircleCheck stroke={1.5} size={18} />}
                  onClick={onBlock}
                >
                  {contact.active !== false ? 'Bloquear' : 'Desbloquear'}
                </Button>
              </Grid>
            </Grid>
          </Grid>

          <Grid size={12}><Divider /></Grid>

          {/* Phone */}
          <Grid size={12}>
            <Grid container spacing={1}>
              <Grid><IconPhone stroke={1.5} size={18} style={{ color: 'var(--mui-palette-primary-main)', marginTop: 2 }} /></Grid>
              <Grid size="grow">
                <Typography variant="caption" color="textSecondary">Telefone</Typography>
                <Typography variant="body2">{formatPhoneNumber(contact.number)}</Typography>
              </Grid>
            </Grid>
          </Grid>

          {/* Email */}
          <Grid size={12}>
            <Grid container spacing={1}>
              <Grid><IconMail stroke={1.5} size={18} style={{ color: 'var(--mui-palette-primary-main)', marginTop: 2 }} /></Grid>
              <Grid size="grow">
                <Typography variant="caption" color="textSecondary">Email</Typography>
                <Typography variant="body2">{contact.email || '-'}</Typography>
              </Grid>
            </Grid>
          </Grid>

          {/* Connection */}
          <Grid size={12}>
            <Grid container spacing={1}>
              <Grid><IconLink stroke={1.5} size={18} style={{ color: 'var(--mui-palette-primary-main)', marginTop: 2 }} /></Grid>
              <Grid size="grow">
                <Typography variant="caption" color="textSecondary">Conexão WhatsApp</Typography>
                <Typography variant="body2">{contact.whatsapp?.name || '-'}</Typography>
              </Grid>
            </Grid>
          </Grid>

          {/* Tags */}
          {contact.tags?.length > 0 && (
            <Grid size={12}>
              <Grid container spacing={1}>
                <Grid><IconTag stroke={1.5} size={18} style={{ color: 'var(--mui-palette-primary-main)', marginTop: 2 }} /></Grid>
                <Grid size="grow">
                  <Typography variant="caption" color="textSecondary">Tags</Typography>
                  <Box sx={{ display: 'flex', gap: 0.5, mt: 0.5, flexWrap: 'wrap' }}>
                    {contact.tags.map(tag => (
                      <Chip key={tag.id} label={tag.name} size="small" sx={{ backgroundColor: tag.color, color: getContrastText(tag.color), fontSize: '0.75rem' }} />
                    ))}
                  </Box>
                </Grid>
              </Grid>
            </Grid>
          )}

          {/* Extra Fields */}
          {contact.extraInfo?.length > 0 && (
            <>
              <Grid size={12}><Divider /></Grid>
              <Grid size={12}>
                <Typography variant="subtitle1" sx={{ mb: 1 }}>Campos Extras</Typography>
                {contact.extraInfo.map((info, index) => (
                  <Box key={index} sx={{ mb: 1 }}>
                    <Typography variant="caption" color="textSecondary">{info.name}</Typography>
                    <Typography variant="body2">{info.value}</Typography>
                  </Box>
                ))}
              </Grid>
            </>
          )}

          <Grid size={12}><Divider /></Grid>

          {/* Quick Actions */}
          <Grid size={12}>
            <Typography variant="subtitle1" sx={{ mb: 1 }}>Ações Rápidas</Typography>
            <Grid container spacing={1}>
              <Grid size={12}>
                <Button variant="contained" fullWidth startIcon={<IconMessage stroke={1.5} size={18} />} disabled={contact.active === false} onClick={onStartConversation}>
                  Iniciar Conversa
                </Button>
              </Grid>
              <Grid size={12}>
                <Button variant="outlined" fullWidth startIcon={<IconHistory stroke={1.5} size={18} />}>
                  Ver Histórico
                </Button>
              </Grid>
            </Grid>
          </Grid>

          <Grid size={12}><Divider /></Grid>

          {/* Delete */}
          <Grid size={12}>
            <Button variant="outlined" color="error" fullWidth startIcon={<IconTrash stroke={1.5} size={18} />} onClick={onDelete}>
              Excluir Contato
            </Button>
          </Grid>
        </Grid>
      </SubCard>
    </ElevationScroll>
  );
}

ElevationScroll.propTypes = { children: PropTypes.node, window: PropTypes.any };

ContactDetails.propTypes = {
  contact: PropTypes.shape({
    id: PropTypes.number, name: PropTypes.string, number: PropTypes.string, email: PropTypes.string,
    profilePicUrl: PropTypes.string, avatar: PropTypes.string, channel: PropTypes.string,
    active: PropTypes.bool, isGroup: PropTypes.bool, whatsapp: PropTypes.object,
    tags: PropTypes.array, extraInfo: PropTypes.array
  }),
  onClose: PropTypes.func, onEditClick: PropTypes.func, onDelete: PropTypes.func, onBlock: PropTypes.func, onStartConversation: PropTypes.func
};
