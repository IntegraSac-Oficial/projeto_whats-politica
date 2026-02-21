import { useState, useEffect, useRef, useCallback } from 'react';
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
import Checkbox from '@mui/material/Checkbox';
import InputAdornment from '@mui/material/InputAdornment';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import { gridSpacing } from 'store/constant';
import { resolveContactAvatar } from 'utils/avatar';

// assets
import { IconX, IconUserPlus, IconSend, IconSearch } from '@tabler/icons-react';

// services
import api from 'services/api';

// ==============================|| SEND CONTACT MODAL ||============================== //

export default function SendContactModal({ open, onClose, ticket }) {
  const [loading, setLoading] = useState(false);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [selectedContacts, setSelectedContacts] = useState([]);
  const [searchParam, setSearchParam] = useState('');
  const searchInputRef = useRef(null);

  useEffect(() => {
    if (open) {
      loadInitialContacts();
      setTimeout(() => {
        searchInputRef.current?.focus();
      }, 100);
    } else {
      setSearchParam('');
      setSelectedContacts([]);
    }
  }, [open]);

  const loadInitialContacts = async () => {
    setLoadingContacts(true);
    try {
      const { data } = await api.get('/contacts', {
        params: { pageSize: 20, channel: 'whatsapp', isGroup: 'false' }
      });
      setContacts(data?.contacts || []);
    } catch (err) {
      console.error('Error fetching contacts:', err);
    } finally {
      setLoadingContacts(false);
    }
  };

  const searchContacts = useCallback(async () => {
    try {
      const { data } = await api.get('/contacts', {
        params: { searchParam, channel: 'whatsapp', isGroup: 'false' }
      });
      setContacts(data?.contacts || []);
    } catch (err) {
      console.error('Error searching contacts:', err);
    } finally {
      setLoadingContacts(false);
    }
  }, [searchParam]);

  useEffect(() => {
    if (!open) return;

    if (searchParam.length >= 3) {
      setLoadingContacts(true);
      const delayDebounceFn = setTimeout(() => {
        searchContacts();
      }, 500);
      return () => clearTimeout(delayDebounceFn);
    }
  }, [searchParam, open, searchContacts]);

  const handleToggleContact = (contact) => {
    const contactIndex = selectedContacts.findIndex((c) => c.number === contact.number);
    if (contactIndex !== -1) {
      setSelectedContacts((prev) => prev.filter((c) => c.number !== contact.number));
    } else {
      setSelectedContacts((prev) => [...prev, contact]);
    }
  };

  const isContactSelected = (contact) => {
    return selectedContacts.some((c) => c.number === contact.number);
  };

  const handleSend = async () => {
    if (selectedContacts.length === 0) return;

    setLoading(true);
    try {
      await api.post(`/messages/${ticket.id}`, {
        body: '',
        fromMe: true,
        vCard: selectedContacts
      });
      setSelectedContacts([]);
      setSearchParam('');
      onClose();
    } catch (err) {
      console.error('Error sending contacts:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setSelectedContacts([]);
    setSearchParam('');
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose}>
      <MainCard
        sx={{
          position: 'absolute',
          width: { xs: '90%', sm: 500 },
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          maxHeight: '80vh',
          display: 'flex',
          flexDirection: 'column'
        }}
        title={
          <Stack direction="row" spacing={1} alignItems="center">
            <IconUserPlus size={20} />
            <span>Enviar Contato</span>
            {selectedContacts.length > 0 && (
              <Typography variant="subtitle2" color="primary" sx={{ ml: 1 }}>
                ({selectedContacts.length} {selectedContacts.length === 1 ? 'selecionado' : 'selecionados'})
              </Typography>
            )}
          </Stack>
        }
        content={false}
        secondary={
          <IconButton onClick={handleClose} size="small">
            <IconX size={18} />
          </IconButton>
        }
      >
        <CardContent sx={{ p: 0, flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          <Box sx={{ p: 2, pb: 1 }}>
            <TextField
              fullWidth
              size="small"
              placeholder="Buscar contato (mínimo 3 caracteres)..."
              value={searchParam}
              onChange={(e) => setSearchParam(e.target.value)}
              inputRef={searchInputRef}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <IconSearch size={18} />
                  </InputAdornment>
                ),
                endAdornment: loadingContacts ? (
                  <InputAdornment position="end">
                    <CircularProgress size={20} />
                  </InputAdornment>
                ) : null
              }}
            />
          </Box>

          <Box sx={{ flex: 1, overflowY: 'auto', px: 2 }}>
            {contacts.length === 0 && !loadingContacts && searchParam.length < 3 && (
              <Typography variant="body2" color="textSecondary" sx={{ textAlign: 'center', py: 4 }}>
                Digite pelo menos 3 caracteres para pesquisar
              </Typography>
            )}

            {contacts.length === 0 && !loadingContacts && searchParam.length >= 3 && (
              <Typography variant="body2" color="textSecondary" sx={{ textAlign: 'center', py: 4 }}>
                Nenhum contato encontrado
              </Typography>
            )}

            {loadingContacts && contacts.length === 0 && (
              <Typography variant="body2" color="textSecondary" sx={{ textAlign: 'center', py: 4 }}>
                Carregando contatos...
              </Typography>
            )}

            {contacts.map((contact) => (
              <Box
                key={contact.id}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  p: 1,
                  mb: 0.5,
                  borderRadius: 1,
                  bgcolor: 'background.default',
                  cursor: 'pointer',
                  '&:hover': { bgcolor: 'action.hover' }
                }}
                onClick={() => handleToggleContact(contact)}
              >
                <Checkbox size="small" checked={isContactSelected(contact)} sx={{ mr: 1 }} />
                <Avatar src={resolveContactAvatar(contact)} sx={{ width: 32, height: 32, mr: 1.5 }}>
                  {contact.name?.charAt(0)?.toUpperCase() || '?'}
                </Avatar>
                <Box sx={{ flex: 1 }}>
                  <Typography variant="body2" fontWeight={500}>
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
              <Button onClick={handleClose} disabled={loading}>
                Cancelar
              </Button>
            </Grid>
            <Grid>
              <Button
                variant="contained"
                onClick={handleSend}
                disabled={selectedContacts.length === 0 || loading}
                startIcon={loading ? <CircularProgress size={16} /> : <IconSend size={18} />}
              >
                Enviar {selectedContacts.length > 0 && `(${selectedContacts.length})`}
              </Button>
            </Grid>
          </Grid>
        </CardActions>
      </MainCard>
    </Modal>
  );
}

SendContactModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  ticket: PropTypes.object
};
