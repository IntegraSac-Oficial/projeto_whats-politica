import { useState, useEffect } from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';

// material-ui
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Button from '@mui/material/Button';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Stack from '@mui/material/Stack';
import CircularProgress from '@mui/material/CircularProgress';
import Autocomplete from '@mui/material/Autocomplete';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import IconButton from '@mui/material/IconButton';
import Divider from '@mui/material/Divider';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';

// project imports
import Avatar from 'ui-component/extended/Avatar';
import { resolveContactAvatar } from 'utils/avatar';

// assets
import { IconPlus, IconUser, IconUsers, IconPhone } from '@tabler/icons-react';
import CloseIcon from '@mui/icons-material/Close';

// services
import api from 'services/api';
import useAuth from 'hooks/useAuth';
import ExistingTicketModal from './ExistingTicketModal';

// ==============================|| NEW TICKET MODAL ||============================== //

export default function NewTicketModal({ open, onClose, onCreated, initialContact }) {
  const [loading, setLoading] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [queues, setQueues] = useState([]);
  const [whatsapps, setWhatsapps] = useState([]);
  const [loadingContacts, setLoadingContacts] = useState(false);
  
  // Form states
  const [selectedContact, setSelectedContact] = useState(null);
  const [selectedQueue, setSelectedQueue] = useState('');
  const [selectedWhatsapp, setSelectedWhatsapp] = useState('');
  const [contactSearch, setContactSearch] = useState('');
  const [creatingContact, setCreatingContact] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  // Existing ticket conflict state
  const [existingTicket, setExistingTicket] = useState(null);
  const [showExistingModal, setShowExistingModal] = useState(false);

  // Pre-select contact when initialContact is provided
  useEffect(() => {
    if (open && initialContact) {
      setSelectedContact(initialContact);
      setContacts([initialContact]);
    }
  }, [open, initialContact]);

  // Fetch queues and whatsapps
  useEffect(() => {
    const fetchData = async () => {
      if (!open) return;
      
      try {
        const [queuesRes, whatsappsRes] = await Promise.all([
          api.get('/queue'),
          api.get('/whatsapp')
        ]);
        setQueues(queuesRes.data || []);
        setWhatsapps(whatsappsRes.data || []);
      } catch (err) {
        console.error('Error fetching data:', err);
      }
    };
    fetchData();
  }, [open]);

  // Fetch contacts with debounce
  useEffect(() => {
    const fetchContacts = async () => {
      if (!contactSearch || contactSearch.length < 2) {
        setContacts([]);
        return;
      }

      setLoadingContacts(true);
      try {
        const { data } = await api.get('/contacts', {
          params: { searchParam: contactSearch, pageNumber: 1 }
        });
        const results = data.contacts || [];

        // Se a busca parece um número válido e não encontrou correspondência exata,
        // adicionar opção virtual para criar o contato
        const digitsOnly = contactSearch.replace(/\D/g, '');
        const looksLikeNumber = /^\d{10,}$/.test(digitsOnly);
        const exactMatch = results.some(c => c.number === digitsOnly);

        if (looksLikeNumber && !exactMatch) {
          results.push({
            _isNew: true,
            name: digitsOnly,
            number: digitsOnly
          });
        }

        setContacts(results);
      } catch (err) {
        console.error('Error fetching contacts:', err);
      } finally {
        setLoadingContacts(false);
      }
    };

    const timer = setTimeout(fetchContacts, 300);
    return () => clearTimeout(timer);
  }, [contactSearch]);

  // Criar contato automaticamente quando selecionado a opção virtual
  const handleContactChange = async (_, newValue) => {
    if (newValue && newValue._isNew) {
      setCreatingContact(true);
      try {
        const { data } = await api.post('/contacts', {
          name: newValue.number,
          number: newValue.number
        });
        setSelectedContact(data);
        // Atualizar lista para mostrar o contato real
        setContacts(prev => prev.filter(c => !c._isNew).concat(data));
      } catch (err) {
        console.error('Error creating contact:', err);
      } finally {
        setCreatingContact(false);
      }
    } else {
      setSelectedContact(newValue);
    }
  };

  const handleCreate = async () => {
    if (!selectedContact || !selectedQueue) return;

    setLoading(true);
    try {
      const { data } = await api.post('/tickets', {
        contactId: selectedContact.id,
        queueId: selectedQueue,
        whatsappId: selectedWhatsapp || undefined,
        status: 'open',
        userId: user?.id
      });

      onCreated?.(data);
      handleClose();
    } catch (err) {
      if (err.response?.status === 409) {
        try {
          const ticket = JSON.parse(err.response.data.error);
          // If ticket belongs to current user, go directly
          if (ticket.userId === user?.id) {
            handleClose();
            navigate(`/helpchat/tickets/${ticket.uuid}`);
            return;
          }
          setExistingTicket(ticket);
          setShowExistingModal(true);
        } catch (parseErr) {
          console.error('Error parsing ticket conflict:', parseErr);
        }
      } else {
        console.error('Error creating ticket:', err);
      }
    } finally {
      setLoading(false);
    }
  };

  const canAccessExistingTicket = () => {
    if (!existingTicket || !user) return false;
    if (user.profile === 'admin' || user.super) return true;
    if (user.allTicket === 'enabled') return true;
    if (existingTicket.queueId && user.queues?.length > 0) {
      return user.queues.some(q => q.id === existingTicket.queueId);
    }
    return false;
  };

  const handleGoToExistingTicket = (ticket) => {
    handleClose();
    if (ticket.uuid) navigate(`/helpchat/tickets/${ticket.uuid}`);
  };

  const handleClose = () => {
    setSelectedContact(null);
    setSelectedQueue('');
    setSelectedWhatsapp('');
    setContactSearch('');
    setContacts([]);
    setExistingTicket(null);
    setShowExistingModal(false);
    setCreatingContact(false);
    onClose();
  };

  const canCreate = selectedContact && selectedQueue;

  return (
    <>
    <Dialog 
      open={open} 
      onClose={handleClose} 
      maxWidth="sm" 
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 }
      }}
    >
      <DialogTitle>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 2,
                bgcolor: 'primary.lighter',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}
            >
              <IconPlus size={20} style={{ color: 'var(--mui-palette-primary-main)' }} />
            </Box>
            <Box>
              <Typography variant="h3" sx={{ mb: 0.25 }}>
                Novo Atendimento
              </Typography>
              <Typography variant="caption" color="textSecondary">
                Crie um novo ticket de atendimento
              </Typography>
            </Box>
          </Stack>
          <IconButton size="small" onClick={handleClose} sx={{ color: 'text.secondary' }}>
            <CloseIcon />
          </IconButton>
        </Stack>
      </DialogTitle>
      
      <Divider />

      <DialogContent sx={{ pt: 3 }}>
        <Stack spacing={2.5}>
          {/* Info Alert */}
          <Alert severity="info" sx={{ borderRadius: 1.5 }}>
            Selecione um contato e uma fila para iniciar o atendimento
          </Alert>

          {/* Contact Selection */}
          <Box>
            <Stack direction="row" spacing={0.5} sx={{ mb: 1 }}>
              <IconUser size={16} style={{ color: 'var(--mui-palette-text-secondary)' }} />
              <Typography variant="subtitle2" color="textSecondary">
                Contato
              </Typography>
            </Stack>
            <Autocomplete
              options={contacts}
              getOptionLabel={(option) => option._isNew ? `Criar contato: ${option.number}` : (option.name || option.number || '')}
              filterOptions={(x) => x}
              value={selectedContact}
              onChange={handleContactChange}
              onInputChange={(_, newValue) => setContactSearch(newValue)}
              loading={loadingContacts || creatingContact}
              isOptionEqualToValue={(option, value) => option.id === value.id}
              renderInput={(params) => (
                <TextField
                  {...params}
                  placeholder="Digite nome ou número do contato..."
                  InputProps={{
                    ...params.InputProps,
                    startAdornment: (
                      <>
                        <IconPhone size={18} style={{ marginLeft: 8, marginRight: 4, color: 'var(--mui-palette-text-disabled)' }} />
                        {params.InputProps.startAdornment}
                      </>
                    ),
                    endAdornment: (
                      <>
                        {(loadingContacts || creatingContact) && <CircularProgress size={20} />}
                        {params.InputProps.endAdornment}
                      </>
                    )
                  }}
                />
              )}
              renderOption={(props, option) => (
                <li {...props} key={option._isNew ? `new-${option.number}` : option.id}>
                  {option._isNew ? (
                    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ width: 1, py: 0.5 }}>
                      <Box
                        sx={{
                          width: 36,
                          height: 36,
                          borderRadius: '50%',
                          bgcolor: 'primary.lighter',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center'
                        }}
                      >
                        <IconPlus size={18} style={{ color: 'var(--mui-palette-primary-main)' }} />
                      </Box>
                      <Stack sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="body2" fontWeight={500} color="primary">
                          Criar contato
                        </Typography>
                        <Typography variant="caption" color="textSecondary" noWrap>
                          {option.number}
                        </Typography>
                      </Stack>
                    </Stack>
                  ) : (
                    <Stack direction="row" spacing={1.5} alignItems="center" sx={{ width: 1, py: 0.5 }}>
                      <Avatar
                        size="sm"
                        src={resolveContactAvatar(option)}
                        sx={{ width: 36, height: 36 }}
                      >
                        <IconUser size={18} />
                      </Avatar>
                      <Stack sx={{ flex: 1, minWidth: 0 }}>
                        <Typography variant="body2" fontWeight={500} noWrap>
                          {option.name || 'Sem nome'}
                        </Typography>
                        <Typography variant="caption" color="textSecondary" noWrap>
                          {option.number}
                        </Typography>
                      </Stack>
                    </Stack>
                  )}
                </li>
              )}
              noOptionsText={
                contactSearch.length < 2
                  ? 'Digite pelo menos 2 caracteres para buscar'
                  : 'Nenhum contato encontrado'
              }
            />
          </Box>

          {/* Queue Selection */}
          <Box>
            <Stack direction="row" spacing={0.5} sx={{ mb: 1 }}>
              <IconUsers size={16} style={{ color: 'var(--mui-palette-text-secondary)' }} />
              <Typography variant="subtitle2" color="textSecondary">
                Fila de Atendimento
              </Typography>
            </Stack>
            <FormControl fullWidth>
              <Select
                value={selectedQueue}
                onChange={(e) => setSelectedQueue(e.target.value)}
                displayEmpty
                renderValue={(selected) => {
                  if (!selected) {
                    return <Typography color="textSecondary">Selecione uma fila</Typography>;
                  }
                  const queue = queues.find(q => q.id === selected);
                  return (
                    <Stack direction="row" spacing={1} alignItems="center">
                      <Box
                        sx={{
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          bgcolor: queue?.color
                        }}
                      />
                      <Typography>{queue?.name}</Typography>
                    </Stack>
                  );
                }}
              >
                {queues.length === 0 ? (
                  <MenuItem disabled>
                    <Typography color="textSecondary">Nenhuma fila disponível</Typography>
                  </MenuItem>
                ) : (
                  queues.map((queue) => (
                    <MenuItem key={queue.id} value={queue.id}>
                      <Stack direction="row" spacing={1.5} alignItems="center">
                        <Box
                          sx={{
                            width: 14,
                            height: 14,
                            borderRadius: '50%',
                            bgcolor: queue.color
                          }}
                        />
                        <Typography>{queue.name}</Typography>
                      </Stack>
                    </MenuItem>
                  ))
                )}
              </Select>
            </FormControl>
          </Box>

          {/* WhatsApp Connection (Optional) */}
          {whatsapps.length > 1 && (
            <Box>
              <Stack direction="row" spacing={0.5} sx={{ mb: 1 }}>
                <Typography variant="subtitle2" color="textSecondary">
                  Conexão WhatsApp
                </Typography>
                <Chip label="Opcional" size="small" sx={{ height: 18, fontSize: 10 }} />
              </Stack>
              <FormControl fullWidth>
                <Select
                  value={selectedWhatsapp}
                  onChange={(e) => setSelectedWhatsapp(e.target.value)}
                  displayEmpty
                  renderValue={(selected) => {
                    if (!selected) {
                      return <Typography color="textSecondary">Usar conexão padrão</Typography>;
                    }
                    const whatsapp = whatsapps.find(w => w.id === selected);
                    return <Typography>{whatsapp?.name}</Typography>;
                  }}
                >
                  <MenuItem value="">
                    <Typography color="textSecondary">Usar conexão padrão</Typography>
                  </MenuItem>
                  {whatsapps
                    .filter(w => w.status === 'CONNECTED')
                    .map((whatsapp) => (
                      <MenuItem key={whatsapp.id} value={whatsapp.id}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Box
                            sx={{
                              width: 8,
                              height: 8,
                              borderRadius: '50%',
                              bgcolor: 'success.main'
                            }}
                          />
                          <Typography>{whatsapp.name}</Typography>
                        </Stack>
                      </MenuItem>
                    ))}
                </Select>
              </FormControl>
            </Box>
          )}
        </Stack>
      </DialogContent>

      <Divider />

      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
        <Button 
          onClick={handleClose} 
          disabled={loading}
          variant="outlined"
          color="secondary"
        >
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={handleCreate}
          disabled={loading || !canCreate}
          startIcon={loading ? <CircularProgress size={16} /> : <IconPlus size={18} />}
          sx={{ minWidth: 160 }}
        >
          {loading ? 'Criando...' : 'Criar Atendimento'}
        </Button>
      </DialogActions>
    </Dialog>
      <ExistingTicketModal
        open={showExistingModal}
        onClose={() => setShowExistingModal(false)}
        ticket={existingTicket}
        canAccess={canAccessExistingTicket()}
        onGoToTicket={handleGoToExistingTicket}
      />
    </>
  );
}

NewTicketModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onCreated: PropTypes.func,
  initialContact: PropTypes.object
};
