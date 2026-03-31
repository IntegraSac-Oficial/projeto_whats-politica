import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

// material-ui
import { useTheme } from '@mui/material/styles';
import Button from '@mui/material/Button';
import FormControl from '@mui/material/FormControl';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Stack from '@mui/material/Stack';
import CircularProgress from '@mui/material/CircularProgress';
import Autocomplete from '@mui/material/Autocomplete';
import Typography from '@mui/material/Typography';
import Box from '@mui/material/Box';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import Grid from '@mui/material/Grid';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Link from '@mui/material/Link';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import Avatar from 'ui-component/extended/Avatar';
import { resolveContactAvatar } from 'utils/avatar';
import { gridSpacing } from 'store/constant';

// assets
import { IconPlus, IconUser, IconUsers, IconPhone, IconArrowLeft, IconCheck } from '@tabler/icons-react';

// services
import api from 'services/api';
import useAuth from 'hooks/useAuth';
import ExistingTicketModal from './ExistingTicketModal';

// ==============================|| NEW TICKET PAGE ||============================== //

export default function NewTicketPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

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

  // Existing ticket conflict state
  const [existingTicket, setExistingTicket] = useState(null);
  const [showExistingModal, setShowExistingModal] = useState(false);

  // Fetch queues and whatsapps on mount
  useEffect(() => {
    const fetchData = async () => {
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
  }, []);

  // Pre-select contact if contactId is in URL
  useEffect(() => {
    const contactId = searchParams.get('contactId');
    if (contactId) {
      const fetchContact = async () => {
        try {
          const { data } = await api.get(`/contacts/${contactId}`);
          setSelectedContact(data);
          setContacts([data]);
        } catch (err) {
          console.error('Error fetching contact:', err);
        }
      };
      fetchContact();
    }
  }, [searchParams]);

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

      // Redirecionar para o ticket criado
      navigate(`/helpchat/tickets/${data.uuid}`);
    } catch (err) {
      if (err.response?.status === 409) {
        try {
          const ticket = JSON.parse(err.response.data.error);
          // If ticket belongs to current user, go directly
          if (ticket.userId === user?.id) {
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
    if (ticket.uuid) navigate(`/helpchat/tickets/${ticket.uuid}`);
  };

  const handleCancel = () => {
    navigate('/helpchat/tickets');
  };

  const canCreate = selectedContact && selectedQueue;

  return (
    <>
      <Grid container spacing={gridSpacing}>
        {/* Breadcrumbs */}
        <Grid item xs={12}>
          <Breadcrumbs aria-label="breadcrumb">
            <Link
              underline="hover"
              color="inherit"
              onClick={() => navigate('/helpchat/tickets')}
              sx={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 0.5 }}
            >
              Atendimentos
            </Link>
            <Typography color="text.primary">Novo Atendimento</Typography>
          </Breadcrumbs>
        </Grid>

        {/* Main Card */}
        <Grid item xs={12}>
          <MainCard>
            {/* Header */}
            <Stack spacing={3}>
              <Stack direction="row" alignItems="center" spacing={2}>
                <Box
                  sx={{
                    width: 56,
                    height: 56,
                    borderRadius: 2,
                    bgcolor: 'primary.lighter',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center'
                  }}
                >
                  <IconPlus size={28} style={{ color: theme.palette.primary.main }} />
                </Box>
                <Box>
                  <Typography variant="h2" sx={{ mb: 0.5 }}>
                    Novo Atendimento
                  </Typography>
                  <Typography variant="body2" color="textSecondary">
                    Preencha os dados abaixo para criar um novo ticket de atendimento
                  </Typography>
                </Box>
              </Stack>

              {/* Info Alert */}
              <Alert severity="info" sx={{ borderRadius: 2 }}>
                Selecione um contato e uma fila para iniciar o atendimento. O ticket será criado automaticamente.
              </Alert>

              {/* Form */}
              <Grid container spacing={3}>
                {/* Contact Selection */}
                <Grid item xs={12} md={6}>
                  <Stack spacing={1.5}>
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <IconUser size={18} style={{ color: theme.palette.text.secondary }} />
                      <Typography variant="subtitle1" fontWeight={600}>
                        Contato *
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
                                <IconPhone size={18} style={{ marginLeft: 8, marginRight: 4, color: theme.palette.text.disabled }} />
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
                                  width: 40,
                                  height: 40,
                                  borderRadius: '50%',
                                  bgcolor: 'primary.lighter',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center'
                                }}
                              >
                                <IconPlus size={20} style={{ color: theme.palette.primary.main }} />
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
                                sx={{ width: 40, height: 40 }}
                              >
                                <IconUser size={20} />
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
                    <Typography variant="caption" color="textSecondary">
                      Digite o nome ou número do contato. Se não existir, você pode criar um novo.
                    </Typography>
                  </Stack>
                </Grid>

                {/* Queue Selection */}
                <Grid item xs={12} md={6}>
                  <Stack spacing={1.5}>
                    <Stack direction="row" spacing={0.5} alignItems="center">
                      <IconUsers size={18} style={{ color: theme.palette.text.secondary }} />
                      <Typography variant="subtitle1" fontWeight={600}>
                        Fila de Atendimento *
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
                    <Typography variant="caption" color="textSecondary">
                      Selecione a fila que irá gerenciar este atendimento.
                    </Typography>
                  </Stack>
                </Grid>

                {/* WhatsApp Connection (Optional) */}
                {whatsapps.length > 1 && (
                  <Grid item xs={12} md={6}>
                    <Stack spacing={1.5}>
                      <Stack direction="row" spacing={1} alignItems="center">
                        <Typography variant="subtitle1" fontWeight={600}>
                          Conexão WhatsApp
                        </Typography>
                        <Chip label="Opcional" size="small" sx={{ height: 20, fontSize: 11 }} />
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
                      <Typography variant="caption" color="textSecondary">
                        Deixe em branco para usar a conexão padrão do sistema.
                      </Typography>
                    </Stack>
                  </Grid>
                )}
              </Grid>

              {/* Actions */}
              <Stack direction="row" spacing={2} justifyContent="flex-end" sx={{ pt: 2 }}>
                <Button
                  variant="outlined"
                  color="secondary"
                  onClick={handleCancel}
                  disabled={loading}
                  startIcon={<IconArrowLeft size={18} />}
                  sx={{ minWidth: 140 }}
                >
                  Cancelar
                </Button>
                <Button
                  variant="contained"
                  onClick={handleCreate}
                  disabled={loading || !canCreate}
                  startIcon={loading ? <CircularProgress size={18} /> : <IconCheck size={18} />}
                  sx={{ minWidth: 180 }}
                >
                  {loading ? 'Criando...' : 'Criar Atendimento'}
                </Button>
              </Stack>
            </Stack>
          </MainCard>
        </Grid>
      </Grid>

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
