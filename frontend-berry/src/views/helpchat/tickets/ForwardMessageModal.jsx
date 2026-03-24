import { useState, useEffect, useCallback, useRef } from 'react';
import PropTypes from 'prop-types';

// material-ui
import Modal from '@mui/material/Modal';
import Grid from '@mui/material/Grid';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import CircularProgress from '@mui/material/CircularProgress';
import Divider from '@mui/material/Divider';
import CardContent from '@mui/material/CardContent';
import CardActions from '@mui/material/CardActions';
import TextField from '@mui/material/TextField';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import InputAdornment from '@mui/material/InputAdornment';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import { resolveContactAvatar } from 'utils/avatar';

// third-party
import { useNavigate } from 'react-router-dom';

// assets
import { IconX, IconShare, IconSearch } from '@tabler/icons-react';

// services
import api from 'services/api';

// ==============================|| FORWARD MESSAGE MODAL ||============================== //

export default function ForwardMessageModal({ open, onClose, messages }) {
  const navigate = useNavigate();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const searchRef = useRef(null);

  // Fetch contacts with debounce
  const fetchContacts = useCallback(async (searchParam) => {
    setLoading(true);
    try {
      const { data } = await api.get('/contacts', { params: { searchParam } });
      setContacts(data?.contacts || []);
    } catch (err) {
      console.error('Error fetching contacts:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!open) return;
    const timer = setTimeout(() => fetchContacts(search), 400);
    return () => clearTimeout(timer);
  }, [search, open, fetchContacts]);

  // Focus + reset on open/close
  useEffect(() => {
    if (open) {
      setTimeout(() => searchRef.current?.focus(), 100);
    } else {
      setSearch('');
      setSelected(null);
      setContacts([]);
    }
  }, [open]);

  const handleForward = async () => {
    if (!selected || !messages || sending) return;
    setSending(true);
    try {
      const messageIds = Array.isArray(messages) ? messages.map(m => m.id) : [messages.id];
      const { data } = await api.post('/message/forward', { messageIds, contactId: selected.id, signMessage: false });
      onClose();
      if (data?.ticket?.uuid) {
        navigate(`/helpchat/tickets/${data.ticket.uuid}`);
      }
    } catch (err) {
      console.error('Error forwarding message:', err);
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose}>
      <MainCard
        sx={{
          position: 'absolute',
          width: { xs: '90%', sm: 440 },
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column'
        }}
        title={
          <Stack direction="row" spacing={1} alignItems="center">
            <IconShare size={20} />
            <span>Encaminhar mensagem</span>
          </Stack>
        }
        content={false}
        secondary={
          <IconButton onClick={onClose} size="small">
            <IconX size={18} />
          </IconButton>
        }
      >
        <CardContent sx={{ p: 0, flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ p: 2, pb: 1 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Buscar contato..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              inputRef={searchRef}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <IconSearch size={18} />
                  </InputAdornment>
                ),
                endAdornment: loading ? (
                  <InputAdornment position="end">
                    <CircularProgress size={20} />
                  </InputAdornment>
                ) : null
              }}
            />
          </Box>

          <Box sx={{ flex: 1, overflowY: 'auto', px: 2, maxHeight: 340 }}>
            {contacts.length === 0 && !loading && (
              <Typography variant="body2" color="textSecondary" sx={{ textAlign: 'center', py: 4 }}>
                {search ? 'Nenhum contato encontrado' : 'Digite para buscar'}
              </Typography>
            )}

            {loading && contacts.length === 0 && (
              <Stack sx={{ py: 4, alignItems: 'center' }}>
                <CircularProgress size={28} />
              </Stack>
            )}

            {contacts.map((contact) => (
              <Box
                key={contact.id}
                onClick={() => setSelected(contact)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  p: 1,
                  mb: 0.5,
                  borderRadius: 1,
                  cursor: 'pointer',
                  bgcolor: selected?.id === contact.id ? 'primary.lighter' : 'background.default',
                  border: selected?.id === contact.id ? '1px solid' : '1px solid transparent',
                  borderColor: selected?.id === contact.id ? 'primary.main' : 'transparent',
                  '&:hover': { bgcolor: selected?.id === contact.id ? 'primary.lighter' : 'action.hover' }
                }}
              >
                <Avatar src={resolveContactAvatar(contact)} sx={{ width: 36, height: 36, mr: 1.5 }}>
                  {contact.name?.charAt(0)?.toUpperCase() || '?'}
                </Avatar>
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={600} noWrap>
                    {contact.name}
                  </Typography>
                  <Typography variant="caption" color="textSecondary">
                    {contact.number}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
        </CardContent>
        <Divider />
        <CardActions>
          <Grid container justifyContent="flex-end" spacing={1}>
            <Grid>
              <Button onClick={onClose} disabled={sending}>Cancelar</Button>
            </Grid>
            <Grid>
              <Button
                variant="contained"
                onClick={handleForward}
                disabled={!selected || sending}
                startIcon={sending ? <CircularProgress size={16} /> : <IconShare size={16} />}
              >
                Encaminhar
              </Button>
            </Grid>
          </Grid>
        </CardActions>
      </MainCard>
    </Modal>
  );
}

ForwardMessageModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  messages: PropTypes.oneOfType([PropTypes.array, PropTypes.object])
};
