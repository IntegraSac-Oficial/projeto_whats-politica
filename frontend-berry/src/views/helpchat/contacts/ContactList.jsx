import { useState } from 'react';
import PropTypes from 'prop-types';

// material-ui
import { useTheme, alpha } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import Chip from '@mui/material/Chip';
import Collapse from '@mui/material/Collapse';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Stack from '@mui/material/Stack';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TableRow from '@mui/material/TableRow';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

// project imports
import { resolveContactAvatar } from 'utils/avatar';
import { getContrastText } from 'utils/colorUtils';

// assets
import {
  IconChevronDown, IconChevronUp, IconMessage, IconEdit, IconTrash,
  IconCircleCheck, IconCircleX, IconPhone, IconMail, IconMapPin,
  IconCalendar, IconBriefcase, IconX
} from '@tabler/icons-react';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import InstagramIcon from '@mui/icons-material/Instagram';
import FacebookIcon from '@mui/icons-material/Facebook';
import TelegramIcon from '@mui/icons-material/Telegram';

// ==============================|| HELPERS ||============================== //

const getChannelIcon = (channel) => {
  const sx = { fontSize: 18 };
  switch (channel) {
    case 'whatsapp': return <WhatsAppIcon sx={{ ...sx, color: '#25D366' }} />;
    case 'instagram': return <InstagramIcon sx={{ ...sx, color: '#E4405F' }} />;
    case 'facebook': return <FacebookIcon sx={{ ...sx, color: '#1877F2' }} />;
    case 'telegram': return <TelegramIcon sx={{ ...sx, color: '#0088cc' }} />;
    default: return <WhatsAppIcon sx={{ ...sx, color: '#25D366' }} />;
  }
};

const getStatusChip = (contact) => {
  if (contact.active === false) return <Chip label="Bloqueado" size="small" color="error" sx={{ height: 22, fontSize: '0.7rem' }} />;
  if (contact.isWhatsappValid === true) return <Chip label="Verificado" size="small" color="success" sx={{ height: 22, fontSize: '0.7rem' }} />;
  if (contact.isWhatsappValid === false) return <Chip label="Inválido" size="small" color="warning" sx={{ height: 22, fontSize: '0.7rem' }} />;
  return <Chip label="Novo" size="small" sx={{ height: 22, fontSize: '0.7rem', bgcolor: (t) => alpha(t.palette.info.main, 0.1), color: 'info.main' }} />;
};

const formatPhone = (number) => {
  if (!number) return '';
  const c = number.replace(/\D/g, '');
  if (c.length === 13) return `+${c.slice(0, 2)} (${c.slice(2, 4)}) ${c.slice(4, 9)}-${c.slice(9)}`;
  if (c.length === 12) return `+${c.slice(0, 2)} (${c.slice(2, 4)}) ${c.slice(4, 8)}-${c.slice(8)}`;
  return number;
};

const fmtDate = (d) => {
  if (!d) return '-';
  const dt = new Date(d);
  return isNaN(dt.getTime()) ? '-' : dt.toLocaleDateString('pt-BR');
};

const ORIGIN_MAP = {
  whatsapp: 'WhatsApp', instagram: 'Instagram', facebook: 'Facebook',
  telegram: 'Telegram', web: 'Web', import: 'Importação', manual: 'Manual'
};

const COL_HEADER_SX = { fontWeight: 600, fontSize: '0.8rem', color: 'text.secondary', whiteSpace: 'nowrap' };

// ==============================|| TABLE HEADER ||============================== //

export function ContactListHeader({ onSelectAll, selectAll, indeterminate }) {
  return (
    <TableHead>
      <TableRow sx={{ '& th': { bgcolor: (t) => alpha(t.palette.primary.main, 0.03), borderBottom: '2px solid', borderColor: 'divider' } }}>
        <TableCell padding="checkbox" sx={{ pl: 2, width: 48 }}>
          <Checkbox checked={selectAll} indeterminate={indeterminate} onChange={onSelectAll} />
        </TableCell>
        <TableCell sx={{ ...COL_HEADER_SX, width: '6%' }}>ID</TableCell>
        <TableCell sx={{ ...COL_HEADER_SX, width: '20%' }}>Nome</TableCell>
        <TableCell sx={{ ...COL_HEADER_SX, width: '14%', display: { xs: 'none', md: 'table-cell' } }}>Telefone</TableCell>
        <TableCell sx={{ ...COL_HEADER_SX, width: '10%', display: { xs: 'none', md: 'table-cell' } }}>Origem</TableCell>
        <TableCell sx={{ ...COL_HEADER_SX, width: '10%', display: { xs: 'none', sm: 'table-cell' } }}>Tag</TableCell>
        <TableCell sx={{ ...COL_HEADER_SX, width: '12%', display: { xs: 'none', lg: 'table-cell' } }}>Cidade</TableCell>
        <TableCell sx={{ ...COL_HEADER_SX, width: '8%', display: { xs: 'none', md: 'table-cell' } }} align="center">Conexão</TableCell>
        <TableCell sx={{ ...COL_HEADER_SX, width: '10%', display: { xs: 'none', lg: 'table-cell' } }}>Criado</TableCell>
        <TableCell sx={{ width: 48 }} />
      </TableRow>
    </TableHead>
  );
}

ContactListHeader.propTypes = { onSelectAll: PropTypes.func, selectAll: PropTypes.bool, indeterminate: PropTypes.bool };

// ==============================|| EXPANDED DETAILS ||============================== //

function ContactExpandedDetails({ contact, onEdit, onDelete, onActive }) {
  const theme = useTheme();
  const social = contact.socialMedia || {};
  const hasSocial = Object.values(social).some(Boolean);

  return (
    <Box sx={{
      p: 3, bgcolor: (t) => alpha(t.palette.primary.main, 0.02),
      borderTop: '1px solid', borderColor: 'divider'
    }}>
      <Grid container spacing={3}>
        {/* Left — avatar + identity */}
        <Grid size={{ xs: 12, md: 3 }}>
          <Stack direction="row" spacing={2} alignItems="flex-start">
            <Avatar alt={contact.name} src={resolveContactAvatar(contact)}
              sx={{ width: 64, height: 64 }}>
              {contact.name?.[0]?.toUpperCase()}
            </Avatar>
            <Box>
              <Stack direction="row" alignItems="center" spacing={1}>
                <Typography variant="h4">{contact.name}</Typography>
                {getChannelIcon(contact.channel)}
              </Stack>
              <Typography variant="caption" color="textSecondary">{contact.city || '-'}</Typography>
              {contact.tags?.length > 0 && (
                <Box sx={{ display: 'flex', gap: 0.5, mt: 0.5, flexWrap: 'wrap' }}>
                  {contact.tags.map(tag => (
                    <Chip key={tag.id} label={tag.name} size="small"
                      sx={{ backgroundColor: tag.color, color: getContrastText(tag.color), fontSize: '0.65rem', height: 18 }} />
                  ))}
                </Box>
              )}
              {hasSocial && (
                <Box sx={{ mt: 1 }}>
                  <Typography variant="caption" color="textSecondary">Redes Sociais</Typography>
                  <Stack direction="row" spacing={0.5} sx={{ mt: 0.5 }}>
                    {social.instagram && (
                      <IconButton size="small" component="a" href={social.instagram} target="_blank">
                        <InstagramIcon sx={{ fontSize: 18, color: '#E4405F' }} />
                      </IconButton>
                    )}
                    {social.facebook && (
                      <IconButton size="small" component="a" href={social.facebook} target="_blank">
                        <FacebookIcon sx={{ fontSize: 18, color: '#1877F2' }} />
                      </IconButton>
                    )}
                  </Stack>
                </Box>
              )}
            </Box>
          </Stack>
        </Grid>

        {/* Middle — details grid */}
        <Grid size={{ xs: 12, md: 6 }}>
          <Grid container spacing={2}>
            {contact.birthDate && (
              <Grid size={{ xs: 6, sm: 4 }}>
                <DetailItem icon={IconCalendar} label="Nascimento" value={fmtDate(contact.birthDate)} />
              </Grid>
            )}
            <Grid size={{ xs: 6, sm: 4 }}>
              <DetailItem icon={IconMail} label="Email" value={contact.email || '-'} />
            </Grid>
            <Grid size={{ xs: 6, sm: 4 }}>
              <DetailItem icon={IconMapPin} label="Endereço"
                value={[contact.street, contact.addressNumber, contact.neighborhood].filter(Boolean).join(', ') || '-'} />
            </Grid>
            <Grid size={{ xs: 6, sm: 4 }}>
              <DetailItem icon={IconPhone} label="Telefone" value={formatPhone(contact.number)} />
            </Grid>
            {contact.sourceOrigin && (
              <Grid size={{ xs: 6, sm: 4 }}>
                <DetailItem icon={IconMapPin} label="Origem" value={ORIGIN_MAP[contact.sourceOrigin] || contact.sourceOrigin} />
              </Grid>
            )}
            {contact.profession && (
              <Grid size={{ xs: 6, sm: 4 }}>
                <DetailItem icon={IconBriefcase} label="Profissão" value={contact.profession} />
              </Grid>
            )}
            {contact.workplace && (
              <Grid size={{ xs: 6, sm: 4 }}>
                <DetailItem icon={IconBriefcase} label="Trabalho" value={contact.workplace} />
              </Grid>
            )}
            <Grid size={{ xs: 6, sm: 4 }}>
              <DetailItem icon={IconCalendar} label="Cadastrado" value={fmtDate(contact.createdAt)} />
            </Grid>
          </Grid>
          {contact.observations && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="caption" color="textSecondary">Observações</Typography>
              <Typography variant="body2" sx={{ mt: 0.25 }}>{contact.observations}</Typography>
            </Box>
          )}
        </Grid>

        {/* Right — actions */}
        <Grid size={{ xs: 12, md: 3 }}>
          <Stack spacing={1}>
            <Stack direction="row" justifyContent="flex-end" spacing={0.5}>
              <Tooltip title="Editar">
                <IconButton size="small" onClick={() => onEdit?.()}
                  sx={{ bgcolor: (t) => alpha(t.palette.secondary.main, 0.08) }}>
                  <IconEdit stroke={1.5} size={18} />
                </IconButton>
              </Tooltip>
              <Tooltip title="Excluir">
                <IconButton size="small" onClick={() => onDelete?.()}
                  sx={{ bgcolor: (t) => alpha(t.palette.error.main, 0.08) }}>
                  <IconTrash stroke={1.5} size={18} />
                </IconButton>
              </Tooltip>
            </Stack>
            <Button variant="contained" fullWidth startIcon={<IconMessage stroke={1.5} size={18} />}
              onClick={() => onActive?.()} disabled={contact.active === false} sx={{ borderRadius: 2 }}>
              Mensagem
            </Button>
            <Button variant="outlined" fullWidth startIcon={<IconPhone stroke={1.5} size={18} />}
              disabled={!contact.number} sx={{ borderRadius: 2 }}
              component="a" href={`tel:${contact.number}`}>
              Ligar
            </Button>
          </Stack>
        </Grid>
      </Grid>
    </Box>
  );
}

/** Small helper for detail rows */
function DetailItem({ icon: Icon, label, value }) {
  const theme = useTheme();
  return (
    <>
      <Stack direction="row" spacing={0.5} alignItems="center">
        <Icon size={14} stroke={1.5} color={theme.palette.text.secondary} />
        <Typography variant="caption" color="textSecondary">{label}</Typography>
      </Stack>
      <Typography variant="body2" fontWeight={500}>{value}</Typography>
    </>
  );
}

// ==============================|| CONTACT LIST ROW ||============================== //

export default function ContactList({ contact, selected, onSelect, onActive, onClick, onEdit, onDelete }) {
  const theme = useTheme();
  const [expanded, setExpanded] = useState(false);

  const toggle = (e) => { e.stopPropagation(); setExpanded(p => !p); };

  return (
    <>
      <TableRow
        hover
        sx={{
          cursor: 'pointer',
          bgcolor: selected ? alpha(theme.palette.primary.main, 0.06) : 'transparent',
          transition: 'background-color 0.2s',
          '& td': { borderBottom: expanded ? 'none' : '1px solid', borderColor: 'divider', py: 1.8 }
        }}
      >
        {/* Checkbox */}
        <TableCell padding="checkbox" sx={{ pl: 2, width: 48 }}>
          <Checkbox checked={selected} onChange={() => onSelect?.()} onClick={(e) => e.stopPropagation()} />
        </TableCell>

        {/* ID */}
        <TableCell onClick={() => onClick?.()} sx={{ width: '6%' }}>
          <Typography variant="body2" color="textSecondary" fontWeight={500}>#{contact.id}</Typography>
        </TableCell>

        {/* Nome + Avatar + cidade */}
        <TableCell onClick={() => onClick?.()} sx={{ width: '20%' }}>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box sx={{ position: 'relative', flexShrink: 0 }}>
              <Avatar alt={contact.name} src={resolveContactAvatar(contact)} sx={{ width: 40, height: 40 }}>
                {contact.name?.[0]?.toUpperCase()}
              </Avatar>
              {contact.active !== false
                ? <IconCircleCheck size={14} stroke={2} style={{ position: 'absolute', bottom: -1, right: -1, color: theme.palette.success.main, background: theme.palette.background.paper, borderRadius: '50%' }} />
                : <IconCircleX size={14} stroke={2} style={{ position: 'absolute', bottom: -1, right: -1, color: theme.palette.error.main, background: theme.palette.background.paper, borderRadius: '50%' }} />
              }
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" fontWeight={600} noWrap>{contact.name}</Typography>
              <Typography variant="caption" color="textSecondary" noWrap>{contact.city || '-'}</Typography>
            </Box>
          </Stack>
        </TableCell>

        {/* Telefone */}
        <TableCell sx={{ display: { xs: 'none', md: 'table-cell' }, width: '14%' }}>
          <Typography variant="body2">{formatPhone(contact.number)}</Typography>
        </TableCell>

        {/* Origem */}
        <TableCell sx={{ display: { xs: 'none', md: 'table-cell' }, width: '10%' }}>
          <Typography variant="body2">{ORIGIN_MAP[contact.sourceOrigin] || contact.sourceOrigin || contact.channel || '-'}</Typography>
        </TableCell>

        {/* Tag */}
        <TableCell sx={{ display: { xs: 'none', sm: 'table-cell' }, width: '10%' }}>
          {contact.tags?.length > 0 ? (
            <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
              {contact.tags.slice(0, 2).map(tag => (
                <Chip key={tag.id} label={tag.name} size="small"
                  sx={{ backgroundColor: tag.color, color: getContrastText(tag.color), fontSize: '0.65rem', height: 20 }} />
              ))}
              {contact.tags.length > 2 && <Chip label={`+${contact.tags.length - 2}`} size="small" sx={{ fontSize: '0.65rem', height: 20 }} />}
            </Stack>
          ) : getStatusChip(contact)}
        </TableCell>

        {/* Cidade */}
        <TableCell sx={{ display: { xs: 'none', lg: 'table-cell' }, width: '12%' }}>
          <Typography variant="body2">{contact.city || '-'}</Typography>
        </TableCell>

        {/* Conexão */}
        <TableCell align="center" sx={{ display: { xs: 'none', md: 'table-cell' }, width: '8%' }}>
          {getChannelIcon(contact.channel)}
        </TableCell>

        {/* Criado */}
        <TableCell sx={{ display: { xs: 'none', lg: 'table-cell' }, width: '10%' }}>
          <Typography variant="caption" color="textSecondary">{fmtDate(contact.createdAt)}</Typography>
        </TableCell>

        {/* Chevron */}
        <TableCell align="center" sx={{ pr: 2, width: 48 }}>
          <IconButton size="small" onClick={toggle}
            sx={{
              transition: 'transform 0.2s',
              transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)'
            }}>
            <IconChevronDown size={18} />
          </IconButton>
        </TableCell>
      </TableRow>

      {/* Expanded row */}
      <TableRow>
        <TableCell colSpan={10} sx={{ p: 0, border: expanded ? undefined : 'none' }}>
          <Collapse in={expanded} timeout="auto" unmountOnExit>
            <ContactExpandedDetails contact={contact} onEdit={onEdit} onDelete={onDelete} onActive={onActive} />
          </Collapse>
        </TableCell>
      </TableRow>
    </>
  );
}

ContactList.propTypes = {
  contact: PropTypes.object,
  selected: PropTypes.bool,
  onSelect: PropTypes.func,
  onActive: PropTypes.func,
  onClick: PropTypes.func,
  onEdit: PropTypes.func,
  onDelete: PropTypes.func
};
