import { useState, useEffect, useRef, useCallback } from 'react';
import PropTypes from 'prop-types';

// material-ui
import { useTheme } from '@mui/material/styles';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';

// project imports
import api from 'services/api';
import useAuth from 'hooks/useAuth';

// assets
import { IconX } from '@tabler/icons-react';

// ==============================|| CONSTANTS ||============================== //

const CATEGORY_OPTIONS = [
  { value: 'saúde', label: 'Saúde' },
  { value: 'educação', label: 'Educação' },
  { value: 'infraestrutura', label: 'Infraestrutura' },
  { value: 'segurança', label: 'Segurança' },
  { value: 'social', label: 'Social' },
  { value: 'outros', label: 'Outros' }
];

const TIPO_OPTIONS = [
  'Decreto', 'Emenda', 'Frente Parlamentar', 'Indicação', 'Memorando', 'Moção',
  'Ofício', 'Pleito', 'Protocolo', 'Requerimento', 'Projeto de Emenda à Lei Orgânica',
  'Projeto de Lei', 'Projeto de Resolução', 'Propositura', 'Projeto de Lei Complementar',
  'Projeto de Decreto Legislativo', 'Recursos', 'Ofício Enviado', 'Ofício Recebido',
  'Parecer Emitido', 'Parecer Recebido', 'Ofício de Emenda Parlamentar', 'Emenda Parlamentar',
  'Memorando Enviado', 'Memorando Recebido', 'Emenda Aprovada', 'Projeto de Emenda à Constituição',
  'Audiências Públicas', 'Justificativa de Ausência', 'Relatório de Viagem', 'Ressarcimento',
  'PEC - Projeto de Emenda Constitucional', 'Moção de pesar', 'Moção de congratulação',
  'Demandas de associações e outros', 'Comissão de Estudos', 'Pedido de Informação',
  'Sessão Solene', 'Lei Sancionada', 'Representação', 'Decreto Legislativo'
];

const STATUS_OPTIONS = [
  { value: 'nova', label: 'Nova' },
  { value: 'em_analise', label: 'Em Análise' },
  { value: 'em_andamento', label: 'Em Andamento' },
  { value: 'concluída', label: 'Concluída' },
  { value: 'cancelada', label: 'Cancelada' }
];

const PRIORITY_OPTIONS = [
  { value: 'baixa', label: 'Baixa' },
  { value: 'média', label: 'Média' },
  { value: 'alta', label: 'Alta' },
  { value: 'urgente', label: 'Urgente' }
];

const initialState = {
  tipo: '',
  title: '',
  description: '',
  category: 'outros',
  priority: 'média',
  status: 'nova',
  contactId: '',
  userId: ''
};

// ==============================|| PROPOSIÇÃO MODAL ||============================== //

export default function ProposicaoModal({ open, onClose, proposicaoId, onSave }) {
  const theme = useTheme();
  useAuth();
  const isMounted = useRef(true);
  const [form, setForm] = useState(initialState);
  const [users, setUsers] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [contactSearch, setContactSearch] = useState('');
  const [selectedContact, setSelectedContact] = useState(null);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const searchTimerRef = useRef(null);

  useEffect(() => {
    return () => { isMounted.current = false; };
  }, []);

  // Fetch users
  useEffect(() => {
    if (!open) return;
    const fetchUsers = async () => {
      try {
        const { data } = await api.get('/users/');
        if (isMounted.current) setUsers(data.users || []);
      } catch (err) {
        console.error('Error fetching users:', err);
      }
    };
    fetchUsers();
  }, [open]);

  // Fetch proposição data when editing
  useEffect(() => {
    if (!open) return;
    if (!proposicaoId) {
      setForm(initialState);
      setContactSearch('');
      setSelectedContact(null);
      return;
    }
    const fetchData = async () => {
      try {
        const { data } = await api.get(`/chamados/${proposicaoId}`);
        if (isMounted.current) {
          setForm({
            tipo: data.tipo || '',
            title: data.title || '',
            description: data.description || '',
            category: data.category || 'outros',
            priority: data.priority || 'média',
            status: data.status || 'nova',
            contactId: data.contactId || '',
            userId: data.userId || ''
          });
          if (data.contact) {
            setSelectedContact(data.contact);
            setContactSearch(data.contact.name || '');
            setContacts((prev) => {
              const exists = prev.find((c) => c.id === data.contact.id);
              return exists ? prev : [...prev, data.contact];
            });
          }
        }
      } catch (err) {
        console.error('Error fetching proposição:', err);
      }
    };
    fetchData();
  }, [proposicaoId, open]);

  // Search contacts with debounce
  const handleContactSearch = useCallback((searchValue) => {
    setContactSearch(searchValue);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (!searchValue || searchValue.length < 2) {
      setContacts([]);
      return;
    }
    setLoadingContacts(true);
    searchTimerRef.current = setTimeout(async () => {
      try {
        const { data } = await api.get('/contacts', { params: { searchParam: searchValue, pageNumber: 1 } });
        if (isMounted.current) setContacts(data.contacts || []);
      } catch (err) {
        console.error('Error searching contacts:', err);
      } finally {
        if (isMounted.current) setLoadingContacts(false);
      }
    }, 250);
  }, []);

  const handleClose = () => {
    onClose();
    setForm(initialState);
    setContactSearch('');
    setSelectedContact(null);
    setContacts([]);
    setErrors({});
  };

  const validate = () => {
    const errs = {};
    if (!form.tipo) errs.tipo = 'Tipo é obrigatório';
    if (!form.title || form.title.trim().length < 2) errs.title = 'Título é obrigatório';
    if (!form.contactId) errs.contactId = 'Contato é obrigatório';
    if (!form.category) errs.category = 'Categoria é obrigatória';
    if (!form.status) errs.status = 'Status é obrigatório';
    if (!form.priority) errs.priority = 'Prioridade é obrigatória';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSubmitting(true);
    const payload = {
      tipo: form.tipo,
      title: form.title,
      description: form.description || null,
      category: form.category,
      priority: form.priority,
      status: form.status,
      contactId: form.contactId || null,
      userId: form.userId || null,
      channel: 'proposicao',
      kanbanColumn: form.status === 'nova' ? 'backlog' : form.status === 'em_andamento' ? 'doing' : form.status === 'concluída' ? 'done' : 'todo'
    };
    try {
      if (proposicaoId) {
        await api.put(`/chamados/${proposicaoId}`, payload);
      } else {
        await api.post('/chamados', payload);
      }
      handleClose();
      if (onSave) onSave();
    } catch (err) {
      console.error('Error saving proposição:', err);
      const msg = err?.response?.data?.message || err?.response?.data?.error || 'Erro ao salvar proposição. Verifique os dados e tente novamente.';
      setErrors(prev => ({ ...prev, _general: msg }));
    } finally {
      setSubmitting(false);
    }
  };

  const isEditing = Boolean(proposicaoId);
  const setField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }));
  };

  return (
    <Dialog open={open} onClose={handleClose} fullWidth maxWidth="sm" scroll="body">
      {/* Header */}
      <Box sx={{ px: 3, pt: 3, pb: 1, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Box>
          <Typography variant="h3" fontWeight={700}>
            {isEditing ? 'Editar Proposição' : 'Nova Proposição'}
          </Typography>
          <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
            Preencha os dados para registrar uma nova proposição.
          </Typography>
        </Box>
        <IconButton onClick={handleClose} size="small">
          <IconX size={20} stroke={1.5} />
        </IconButton>
      </Box>

      <DialogContent sx={{ px: 3, pb: 2, pt: 1 }}>
        {errors._general && (
          <Box sx={{ mb: 2, p: 1.5, bgcolor: 'error.light', borderRadius: 1 }}>
            <Typography variant="body2" color="error.dark">{errors._general}</Typography>
          </Box>
        )}
        <Grid container spacing={2.5}>
          {/* Tipo */}
          <Grid size={{ xs: 12 }}>
            <TextField
              select
              label="Tipo *"
              value={form.tipo}
              onChange={(e) => setField('tipo', e.target.value)}
              error={Boolean(errors.tipo)}
              helperText={errors.tipo}
              fullWidth
              size="small"
            >
              <MenuItem value=""><em>Selecione o tipo</em></MenuItem>
              {TIPO_OPTIONS.map((tipo) => (
                <MenuItem key={tipo} value={tipo}>{tipo}</MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* Título */}
          <Grid size={{ xs: 12 }}>
            <TextField
              label="Título *"
              placeholder="Ex: Solicitação de consulta médica"
              value={form.title}
              onChange={(e) => setField('title', e.target.value)}
              error={Boolean(errors.title)}
              helperText={errors.title}
              fullWidth
              size="small"
              slotProps={{ htmlInput: { maxLength: 250 } }}
            />
          </Grid>

          {/* Descrição */}
          <Grid size={{ xs: 12 }}>
            <TextField
              label="Descrição"
              placeholder="Descreva a proposição em detalhes..."
              value={form.description}
              onChange={(e) => setField('description', e.target.value)}
              fullWidth
              multiline
              rows={3}
              size="small"
            />
          </Grid>

          {/* Contato Solicitante */}
          <Grid size={{ xs: 12 }}>
            <Autocomplete
              freeSolo
              options={contacts}
              filterOptions={(x) => x}
              getOptionLabel={(opt) => (typeof opt === 'string' ? opt : `${opt.name}${opt.number ? ` (${opt.number})` : ''}`)}
              value={selectedContact}
              inputValue={contactSearch}
              onInputChange={(_, val) => handleContactSearch(val)}
              onChange={(_, val) => {
                if (val && typeof val !== 'string') {
                  setSelectedContact(val);
                  setField('contactId', val.id);
                  setContactSearch(val.name);
                } else {
                  setSelectedContact(null);
                  setField('contactId', '');
                }
              }}
              loading={loadingContacts}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Contato Solicitante *"
                  placeholder="Selecione o contato"
                  size="small"
                  error={Boolean(errors.contactId)}
                  helperText={errors.contactId}
                  slotProps={{
                    input: {
                      ...params.InputProps,
                      endAdornment: (
                        <>
                          {loadingContacts ? <CircularProgress size={18} /> : null}
                          {params.InputProps.endAdornment}
                        </>
                      )
                    }
                  }}
                />
              )}
              renderOption={(props, option) => (
                <li {...props} key={option.id}>
                  <Box>
                    <Typography variant="body2" fontWeight={500}>{option.name}</Typography>
                    {option.number && (
                      <Typography variant="caption" color="textSecondary">{option.number}</Typography>
                    )}
                  </Box>
                </li>
              )}
              noOptionsText="Nenhum contato encontrado"
            />
          </Grid>

          {/* Líder Responsável */}
          <Grid size={{ xs: 12 }}>
            <TextField
              select
              label="Líder Responsável"
              value={form.userId}
              onChange={(e) => setField('userId', e.target.value)}
              fullWidth
              size="small"
            >
              <MenuItem value=""><em>Sem responsável</em></MenuItem>
              {users.map((u) => (
                <MenuItem key={u.id} value={u.id}>{u.name}</MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* Categoria */}
          <Grid size={{ xs: 12 }}>
            <TextField
              select
              label="Categoria *"
              value={form.category}
              onChange={(e) => setField('category', e.target.value)}
              error={Boolean(errors.category)}
              helperText={errors.category}
              fullWidth
              size="small"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* Status */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              select
              label="Status *"
              value={form.status}
              onChange={(e) => setField('status', e.target.value)}
              error={Boolean(errors.status)}
              helperText={errors.status}
              fullWidth
              size="small"
            >
              {STATUS_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </TextField>
          </Grid>

          {/* Prioridade */}
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              select
              label="Prioridade *"
              value={form.priority}
              onChange={(e) => setField('priority', e.target.value)}
              error={Boolean(errors.priority)}
              helperText={errors.priority}
              fullWidth
              size="small"
            >
              {PRIORITY_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
              ))}
            </TextField>
          </Grid>
        </Grid>
      </DialogContent>

      {/* Footer */}
      <DialogActions sx={{ px: 3, py: 2, borderTop: '1px solid', borderColor: 'divider' }}>
        <Button onClick={handleClose} color="inherit">
          Cancelar
        </Button>
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={submitting}
          startIcon={submitting ? <CircularProgress size={16} /> : null}
          sx={{ bgcolor: theme.palette.primary.main, '&:hover': { bgcolor: theme.palette.primary.dark } }}
        >
          {isEditing ? 'Salvar Proposição' : 'Criar Proposição'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

ProposicaoModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  proposicaoId: PropTypes.number,
  onSave: PropTypes.func
};
