import { useState } from 'react';
import PropTypes from 'prop-types';

// material-ui
import { useTheme } from '@mui/material/styles';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';
import Chip from '@mui/material/Chip';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import Avatar from 'ui-component/extended/Avatar';
import SimpleBar from 'ui-component/third-party/SimpleBar';

// assets
import CloseIcon from '@mui/icons-material/Close';
import PhoneIcon from '@mui/icons-material/Phone';
import EmailIcon from '@mui/icons-material/Email';
import PersonIcon from '@mui/icons-material/Person';
import BusinessIcon from '@mui/icons-material/Business';
import WhatsAppIcon from '@mui/icons-material/WhatsApp';
import GroupIcon from '@mui/icons-material/Group';
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import NotesIcon from '@mui/icons-material/Notes';
import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';

// utils
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

// services
import api from 'services/api';

// ==============================|| TICKET INFO ||============================== //

export default function TicketInfo({ ticket, onClose }) {
  const theme = useTheme();
  const contact = ticket?.contact || {};

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editData, setEditData] = useState({
    name: contact.name || '',
    email: contact.email || '',
    company: contact.company || ''
  });

  // Format date
  const formatDate = (date) => {
    if (!date) return '-';
    try {
      return format(new Date(date), "dd 'de' MMMM 'de' yyyy", { locale: ptBR });
    } catch {
      return '-';
    }
  };

  const handleEdit = () => {
    setEditData({
      name: contact.name || '',
      email: contact.email || '',
      company: contact.company || ''
    });
    setEditing(true);
  };

  const handleCancel = () => {
    setEditing(false);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/contacts/${contact.id}`, editData);
      setEditing(false);
    } catch (err) {
      console.error('Error saving contact:', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <MainCard
      sx={{
        height: 1,
        bgcolor: 'background.paper',
        borderRadius: 0,
        borderLeft: `1px solid ${theme.palette.divider}`
      }}
      content={false}
    >
      <SimpleBar sx={{ height: 1 }}>
        <Stack sx={{ p: 2 }}>
          {/* Header */}
          <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
            <Typography variant="h5">Informações</Typography>
            <Stack direction="row" spacing={0.5}>
              {!editing && (
                <IconButton size="small" onClick={handleEdit}>
                  <EditIcon fontSize="small" />
                </IconButton>
              )}
              <IconButton size="small" onClick={onClose}>
                <CloseIcon fontSize="small" />
              </IconButton>
            </Stack>
          </Stack>

          {/* Avatar and Name */}
          <Stack sx={{ alignItems: 'center', mb: 3 }}>
            <Avatar
              alt={contact.name}
              src={contact.profilePicUrl}
              sx={{
                width: 80,
                height: 80,
                mb: 1.5,
                bgcolor: ticket?.queue?.color || 'primary.main'
              }}
            >
              {ticket?.isGroup ? (
                <GroupIcon sx={{ fontSize: 40 }} />
              ) : (
                <Typography variant="h2">
                  {contact.name?.charAt(0)?.toUpperCase() || '?'}
                </Typography>
              )}
            </Avatar>
            {editing ? (
              <TextField
                size="small"
                value={editData.name}
                onChange={(e) => setEditData(prev => ({ ...prev, name: e.target.value }))}
                placeholder="Nome"
                sx={{ width: '100%', mb: 1 }}
              />
            ) : (
              <Typography variant="h4" textAlign="center">
                {contact.name || 'Sem nome'}
              </Typography>
            )}
            <Typography variant="body2" color="textSecondary">
              {contact.number}
            </Typography>
            {ticket?.queue && (
              <Chip
                label={ticket.queue.name}
                size="small"
                sx={{ mt: 1, bgcolor: ticket.queue.color, color: '#fff' }}
              />
            )}
          </Stack>

          <Divider sx={{ mb: 2 }} />

          {/* Contact Details */}
          <Typography variant="subtitle1" sx={{ mb: 1 }}>
            Dados do Contato
          </Typography>
          
          {editing ? (
            <Stack spacing={2} sx={{ mb: 2 }}>
              <TextField
                size="small"
                label="Email"
                value={editData.email}
                onChange={(e) => setEditData(prev => ({ ...prev, email: e.target.value }))}
                fullWidth
              />
              <TextField
                size="small"
                label="Empresa"
                value={editData.company}
                onChange={(e) => setEditData(prev => ({ ...prev, company: e.target.value }))}
                fullWidth
              />
              <Stack direction="row" spacing={1}>
                <Button
                  size="small"
                  variant="contained"
                  startIcon={saving ? <CircularProgress size={16} /> : <SaveIcon />}
                  onClick={handleSave}
                  disabled={saving}
                >
                  Salvar
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  startIcon={<CancelIcon />}
                  onClick={handleCancel}
                  disabled={saving}
                >
                  Cancelar
                </Button>
              </Stack>
            </Stack>
          ) : (
            <List dense disablePadding>
              <ListItem disableGutters>
                <ListItemIcon sx={{ minWidth: 36 }}>
                  <PhoneIcon fontSize="small" color="action" />
                </ListItemIcon>
                <ListItemText primary={contact.number || '-'} secondary="Telefone" />
              </ListItem>
              {contact.email && (
                <ListItem disableGutters>
                  <ListItemIcon sx={{ minWidth: 36 }}>
                    <EmailIcon fontSize="small" color="action" />
                  </ListItemIcon>
                  <ListItemText primary={contact.email} secondary="Email" />
                </ListItem>
              )}
              {contact.company && (
                <ListItem disableGutters>
                  <ListItemIcon sx={{ minWidth: 36 }}>
                    <BusinessIcon fontSize="small" color="action" />
                  </ListItemIcon>
                  <ListItemText primary={contact.company} secondary="Empresa" />
                </ListItem>
              )}
            </List>
          )}

          <Divider sx={{ my: 2 }} />

          {/* Ticket Details */}
          <Typography variant="subtitle1" sx={{ mb: 1 }}>
            Dados do Atendimento
          </Typography>
          <List dense disablePadding>
            <ListItem disableGutters>
              <ListItemIcon sx={{ minWidth: 36 }}>
                <PersonIcon fontSize="small" color="action" />
              </ListItemIcon>
              <ListItemText primary={ticket?.user?.name || 'Não atribuído'} secondary="Atendente" />
            </ListItem>
            <ListItem disableGutters>
              <ListItemIcon sx={{ minWidth: 36 }}>
                <WhatsAppIcon fontSize="small" color="action" />
              </ListItemIcon>
              <ListItemText primary={ticket?.whatsapp?.name || '-'} secondary="Conexão" />
            </ListItem>
            <ListItem disableGutters>
              <ListItemIcon sx={{ minWidth: 36 }}>
                <CalendarTodayIcon fontSize="small" color="action" />
              </ListItemIcon>
              <ListItemText primary={formatDate(ticket?.createdAt)} secondary="Criado em" />
            </ListItem>
          </List>

          {/* Tags */}
          {contact.tags && contact.tags.length > 0 && (
            <>
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle1" sx={{ mb: 1 }}>
                Tags
              </Typography>
              <Stack direction="row" spacing={0.5} sx={{ flexWrap: 'wrap', gap: 0.5 }}>
                {contact.tags.map((tag) => (
                  <Chip
                    key={tag.id}
                    label={tag.name}
                    size="small"
                    sx={{ bgcolor: tag.color, color: '#fff' }}
                  />
                ))}
              </Stack>
            </>
          )}

          {/* Notes */}
          {contact.extraInfo && contact.extraInfo.length > 0 && (
            <>
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle1" sx={{ mb: 1 }}>
                Informações Extras
              </Typography>
              <List dense disablePadding>
                {contact.extraInfo.map((info, index) => (
                  <ListItem key={index} disableGutters>
                    <ListItemIcon sx={{ minWidth: 36 }}>
                      <NotesIcon fontSize="small" color="action" />
                    </ListItemIcon>
                    <ListItemText primary={info.value} secondary={info.name} />
                  </ListItem>
                ))}
              </List>
            </>
          )}
        </Stack>
      </SimpleBar>
    </MainCard>
  );
}

TicketInfo.propTypes = {
  ticket: PropTypes.object,
  onClose: PropTypes.func
};
