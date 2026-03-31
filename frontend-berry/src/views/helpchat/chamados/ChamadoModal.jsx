import { useState, useEffect, useRef, useCallback } from 'react';
import PropTypes from 'prop-types';
import * as Yup from 'yup';
import { Formik, Form } from 'formik';

// material-ui
import { useTheme, alpha } from '@mui/material/styles';
import Autocomplete from '@mui/material/Autocomplete';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonGroup from '@mui/material/ButtonGroup';
import Card from '@mui/material/Card';
import CardContent from '@mui/material/CardContent';
import CircularProgress from '@mui/material/CircularProgress';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Chip from '@mui/material/Chip';

// project imports
import SubCard from 'ui-component/cards/SubCard';
import api from 'services/api';
import { enqueueSnackbar } from 'notistack';
import useAuth from 'hooks/useAuth';
import ContactModal from '../contacts/ContactModal';

// assets
import {
  IconX,
  IconUser,
  IconPhone,
  IconBrandWhatsapp,
  IconMail,
  IconMapPin,
  IconCategory,
  IconFlag,
  IconCalendar,
  IconPaperclip,
  IconArrowRight,
  IconLink,
  IconPlus,
  IconArrowLeft,
  IconUpload,
  IconCheck,
} from '@tabler/icons-react';

// ==============================|| CONSTANTS ||============================== //

const PRIORITY_OPTIONS = [
  { value: 'baixa', label: 'Baixa', color: '#4caf50' },
  { value: 'média', label: 'Média', color: '#ff9800' },
  { value: 'alta', label: 'Alta', color: '#f44336' },
  { value: 'urgente', label: 'Urgente', color: '#9c27b0' }
];

const STATUS_OPTIONS = [
  { value: 'aberto', label: 'Aberto' },
  { value: 'em_andamento', label: 'Em Andamento' },
  { value: 'concluído', label: 'Concluído' },
  { value: 'cancelado', label: 'Cancelado' }
];

const CATEGORY_OPTIONS = [
  { value: 'saúde', label: 'Saúde' },
  { value: 'educação', label: 'Educação' },
  { value: 'infraestrutura', label: 'Infraestrutura' },
  { value: 'segurança', label: 'Segurança' },
  { value: 'social', label: 'Social' },
  { value: 'outros', label: 'Outros' }
];

const CHANNEL_OPTIONS = [
  { value: 'presencial', label: 'Presencial', icon: IconUser },
  { value: 'telefone', label: 'Telefone', icon: IconPhone },
  { value: 'whatsapp', label: 'WhatsApp', icon: IconBrandWhatsapp },
  { value: 'email', label: 'Email', icon: IconMail }
];

const ChamadoSchema = Yup.object().shape({
  title: Yup.string().min(2, 'Título muito curto').max(250, 'Título muito longo').required('Título é obrigatório'),
  kanbanColumn: Yup.string().required('Coluna no Kanban é obrigatória')
});

const initialState = {
  title: '',
  description: '',
  category: '',
  priority: 'média',
  status: 'aberto',
  contactId: '',
  userId: '',
  channel: '',
  kanbanColumn: '',
  referredBy: '',
  location: '',
  deadline: '',
  attachments: []
};


// ==============================|| SECTION CARD WRAPPER ||============================== //

function SectionCard({ icon: Icon, title, children }) {
  return (
    <SubCard
      title={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {Icon && <Icon size={18} stroke={1.5} />}
          <Typography variant="h5">{title}</Typography>
        </Box>
      }
    >
      {children}
    </SubCard>
  );
}

SectionCard.propTypes = {
  icon: PropTypes.elementType,
  title: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired
};

// ==============================|| CHANNEL CARD ||============================== //

function ChannelCard({ icon: Icon, label, selected, onClick }) {
  const theme = useTheme();
  return (
    <Card
      onClick={onClick}
      sx={{
        cursor: 'pointer',
        border: '2px solid',
        borderColor: selected ? theme.palette.primary.main : 'divider',
        bgcolor: selected ? alpha(theme.palette.primary.main, 0.08) : 'background.paper',
        transition: 'all 0.2s ease',
        '&:hover': {
          borderColor: theme.palette.primary.main,
          boxShadow: `0 0 0 1px ${alpha(theme.palette.primary.main, 0.25)}`
        },
        textAlign: 'center',
        flex: 1,
        minWidth: 0
      }}
    >
      <CardContent sx={{ p: '16px !important', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
        <Icon size={24} stroke={1.5} color={selected ? theme.palette.primary.main : theme.palette.text.secondary} />
        <Typography variant="caption" fontWeight={selected ? 600 : 400} color={selected ? 'primary' : 'textSecondary'}>
          {label}
        </Typography>
        {selected && (
          <IconCheck size={14} stroke={2.5} color={theme.palette.primary.main} />
        )}
      </CardContent>
    </Card>
  );
}

ChannelCard.propTypes = {
  icon: PropTypes.elementType.isRequired,
  label: PropTypes.string.isRequired,
  selected: PropTypes.bool.isRequired,
  onClick: PropTypes.func.isRequired
};

// ==============================|| FILE DROP ZONE ||============================== //

function FileDropZone({ files, onFilesChange }) {
  const fileInputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const theme = useTheme();

  const handleFiles = (newFiles) => {
    const validFiles = Array.from(newFiles).filter((f) => f.size <= 5 * 1024 * 1024);
    onFilesChange([...files, ...validFiles]);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleRemove = (index) => {
    onFilesChange(files.filter((_, i) => i !== index));
  };

  return (
    <Box>
      <Box
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        sx={{
          border: '2px dashed',
          borderColor: dragOver ? 'primary.main' : 'divider',
          borderRadius: 2,
          p: 3,
          textAlign: 'center',
          cursor: 'pointer',
          bgcolor: dragOver ? alpha(theme.palette.primary.main, 0.04) : 'transparent',
          transition: 'all 0.2s ease',
          '&:hover': { borderColor: 'primary.light', bgcolor: alpha(theme.palette.primary.main, 0.02) }
        }}
      >
        <IconUpload size={32} stroke={1.5} color={theme.palette.text.secondary} />
        <Typography variant="subtitle1" sx={{ mt: 1 }}>Clique ou arraste arquivos aqui</Typography>
        <Typography variant="caption" color="textSecondary">
          PDF, Word, Excel, imagens. Máximo 5MB por arquivo
        </Typography>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          hidden
          onChange={(e) => handleFiles(e.target.files)}
        />
      </Box>
      {files.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
          {files.map((file, idx) => (
            <Chip
              key={`${file.name}-${idx}`}
              label={`${file.name} (${(file.size / 1024).toFixed(0)}KB)`}
              onDelete={() => handleRemove(idx)}
              size="small"
              variant="outlined"
            />
          ))}
        </Box>
      )}
    </Box>
  );
}

FileDropZone.propTypes = {
  files: PropTypes.array.isRequired,
  onFilesChange: PropTypes.func.isRequired
};


// ==============================|| CHAMADO MODAL ||============================== //

export default 
// ==============================|| QUICK CREATE CONTACT DRAWER ||============================== //



// ==============================|| CREATE CONTACT DRAWER (CHAMADOS) ||============================== //

function ChamadoModal({ open, onClose, chamadoId, onSave }) {
  const theme = useTheme();
  useAuth(); // ensure auth context is available
  const isMounted = useRef(true);
  const [chamado, setChamado] = useState(initialState);
  const [users, setUsers] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [contactSearch, setContactSearch] = useState('');
  
  const [selectedContact, setSelectedContact] = useState(null);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const searchTimerRef = useRef(null);
  const [contactModalOpen, setContactModalOpen] = useState(false);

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

  // Fetch chamado data when editing
  useEffect(() => {
    if (!open) return;
    if (!chamadoId) {
      setChamado(initialState);
      setContactSearch('');
      setSelectedContact(null);
      setAttachments([]);
      return;
    }
    const fetchChamado = async () => {
      try {
        const { data } = await api.get(`/chamados/${chamadoId}`);
        if (isMounted.current) {
          setChamado({
            title: data.title || '',
            description: data.description || '',
            category: data.category || '',
            priority: data.priority || 'média',
            status: data.status || 'aberto',
            contactId: data.contactId || '',
            userId: data.userId || '',
            channel: data.channel || '',
            kanbanColumn: data.kanbanColumn || '',
            referredBy: data.referredBy || '',
            location: data.location || '',
            deadline: data.deadline ? data.deadline.split('T')[0] : '',
            attachments: []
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
        console.error('Error fetching chamado:', err);
      }
    };
    fetchChamado();
  }, [chamadoId, open]);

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
        const { data } = await api.get('/contacts/', { params: { searchParam: searchValue, pageNumber: 1 } });
        if (isMounted.current) setContacts(data.contacts || []);
      } catch (err) {
        console.error('Error searching contacts:', err);
      } finally {
        if (isMounted.current) setLoadingContacts(false);
      }
    }, 400);
  }, []);

  const handleClose = () => {
    onClose();
    setChamado(initialState);
    setContactSearch('');
    setSelectedContact(null);
    setContacts([]);
    setAttachments([]);
    setContactModalOpen(false);
  };

  const handleSaveChamado = async (values, { setSubmitting }) => {
    const payload = {
      title: values.title,
      description: values.description,
      category: values.category || null,
      priority: values.priority,
      status: values.status,
      contactId: values.contactId || null,
      userId: values.userId || null,
      channel: values.channel || null,
      kanbanColumn: values.kanbanColumn || null,
      referredBy: values.referredBy || null,
      location: values.location || null,
      deadline: values.deadline || null
    };
    try {
      if (chamadoId) {
        await api.put(`/chamados/${chamadoId}`, payload);
      } else {
        await api.post('/chamados', payload);
      }
      handleClose();
      if (onSave) onSave();
    } catch (err) {
      console.error('Error saving chamado:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const isEditing = Boolean(chamadoId);


  return (
    <Formik initialValues={chamado} enableReinitialize validationSchema={ChamadoSchema} onSubmit={handleSaveChamado}>
      {({ values, errors, touched, isSubmitting, setFieldValue, handleSubmit }) => (
        <Form>
          <Dialog open={open} onClose={handleClose} fullWidth maxWidth="md" scroll="body">
            {/* ==================== HEADER ==================== */}
            <Box sx={{ px: 3, pt: 3, pb: 2, display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
              <Box>
                <Typography variant="h3" fontWeight={700}>
                  {isEditing ? 'Editar Atendimento' : 'Novo Atendimento'}
                </Typography>
                <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>
                  Preencha as informações do atendimento ao cidadão
                </Typography>
              </Box>
              <IconButton onClick={handleClose} size="small">
                <IconX size={20} stroke={1.5} />
              </IconButton>
            </Box>

            <DialogContent sx={{ px: 3, pb: 3, pt: 0 }}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2.5 }}>

                {/* ==================== SECTION 1: CONTATO ==================== */}
                <SectionCard icon={IconUser} title="Contato">
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 9 }}>
                      <Stack direction="row" spacing={1} alignItems="flex-start">
                      <Autocomplete
                        fullWidth
                        freeSolo
                        options={contacts}
                        getOptionLabel={(opt) => (typeof opt === 'string' ? opt : `${opt.name}${opt.number ? ` (${opt.number})` : ''}`)}
                        value={selectedContact}
                        inputValue={contactSearch}
                        onInputChange={(_, val) => handleContactSearch(val)}
                        onChange={(_, val) => {
                          if (val && typeof val !== 'string') {
                            setSelectedContact(val);
                            setFieldValue('contactId', val.id);
                            setContactSearch(val.name);
                          } else {
                            setSelectedContact(null);
                            setFieldValue('contactId', '');
                          }
                        }}
                        loading={loadingContacts}
                        renderInput={(params) => (
                          <TextField
                            {...params}
                            label="Buscar contato *"
                            placeholder="Digite o nome, telefone ou email..."
                            size="small"
                            slotProps={{
                              input: {
                                ...params.InputProps,
                                endAdornment: (
                                  <>
                                    {loadingContacts ? <CircularProgress size={18} /> : null}
                                    {params.InputProps.endAdornment}</>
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
                      <Button variant="outlined" size="small" startIcon={<IconPlus size={16} />} onClick={() => setContactModalOpen(true)} sx={{ mt: 0, height: 40, whiteSpace: "nowrap", flexShrink: 0 }}>Criar Contato</Button>
                      </Stack>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 3 }}>
                      <TextField
                        label="Indicado por"
                        placeholder="Nome de quem indicou o cidadão (opcional)"
                        value={values.referredBy}
                        onChange={(e) => setFieldValue('referredBy', e.target.value)}
                        fullWidth
                        size="small"
                      />
                    </Grid>
                  </Grid>
                </SectionCard>

                {/* ==================== SECTION 2: INFORMAÇÕES PRINCIPAIS ==================== */}
                <SectionCard icon={IconFlag} title="Informações Principais">
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12 }}>
                      <TextField
                        label="Título do atendimento *"
                        placeholder="Título do atendimento"
                        value={values.title}
                        onChange={(e) => setFieldValue('title', e.target.value)}
                        error={touched.title && Boolean(errors.title)}
                        helperText={
                          (touched.title && errors.title) || `${values.title.length}/250`
                        }
                        fullWidth
                        size="small"
                        slotProps={{ htmlInput: { maxLength: 250 } }}
                      />
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <TextField
                        label="Descrição detalhada"
                        placeholder="Descreva em detalhes o problema, necessidade ou demanda do cidadão..."
                        value={values.description}
                        onChange={(e) => setFieldValue('description', e.target.value)}
                        fullWidth
                        multiline
                        rows={4}
                        size="small"
                      />
                    </Grid>
                  </Grid>
                </SectionCard>

                {/* ==================== SECTION 3: LOCALIZAÇÃO ==================== */}
                <SectionCard icon={IconMapPin} title="Localização (aparece no mapa)">
                  <TextField
                    label="Adicionar localização"
                    placeholder="Opcional — aparece no mapa"
                    value={values.location}
                    onChange={(e) => setFieldValue('location', e.target.value)}
                    fullWidth
                    size="small"
                  />
                </SectionCard>

                {/* ==================== SECTION 4: TIPO E CATEGORIA ==================== */}
                <SectionCard icon={IconCategory} title="Tipo e Categoria">
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12 }}>
                      <Typography variant="subtitle2" color="textSecondary" sx={{ mb: 1 }}>
                        Canal de atendimento
                      </Typography>
                      <Box sx={{ display: 'flex', gap: 1.5 }}>
                        {CHANNEL_OPTIONS.map((ch) => (
                          <ChannelCard
                            key={ch.value}
                            icon={ch.icon}
                            label={ch.label}
                            selected={values.channel === ch.value}
                            onClick={() => setFieldValue('channel', values.channel === ch.value ? '' : ch.value)}
                          />
                        ))}
                      </Box>
                    </Grid>
                    <Grid size={{ xs: 12 }}>
                      <TextField
                        select
                        label="Categoria"
                        value={values.category}
                        onChange={(e) => setFieldValue('category', e.target.value)}
                        fullWidth
                        size="small"
                      >
                        <MenuItem value=""><em>Selecione...</em></MenuItem>
                        {CATEGORY_OPTIONS.map((opt) => (
                          <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                  </Grid>
                </SectionCard>

                {/* ==================== SECTION 5: PRIORIDADE ==================== */}
                <SectionCard icon={IconFlag} title="Prioridade">
                  <ButtonGroup fullWidth variant="outlined">
                    {PRIORITY_OPTIONS.map((opt) => {
                      const isSelected = values.priority === opt.value;
                      return (
                        <Button
                          key={opt.value}
                          onClick={() => setFieldValue('priority', opt.value)}
                          sx={{
                            bgcolor: isSelected ? alpha(opt.color, 0.15) : 'transparent',
                            color: isSelected ? opt.color : 'text.secondary',
                            borderColor: isSelected ? opt.color : 'divider',
                            fontWeight: isSelected ? 700 : 400,
                            '&:hover': {
                              bgcolor: alpha(opt.color, 0.1),
                              borderColor: opt.color
                            }
                          }}
                        >
                          {opt.label}
                        </Button>
                      );
                    })}
                  </ButtonGroup>
                </SectionCard>

                {/* ==================== SECTION 6: GESTÃO E PRAZOS ==================== */}
                <SectionCard icon={IconCalendar} title="Gestão e Prazos">
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        select
                        label="Status Inicial"
                        value={values.status}
                        onChange={(e) => setFieldValue('status', e.target.value)}
                        fullWidth
                        size="small"
                      >
                        {STATUS_OPTIONS.map((opt) => (
                          <MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        select
                        label="Coluna no Kanban *"
                        value={values.kanbanColumn}
                        onChange={(e) => setFieldValue('kanbanColumn', e.target.value)}
                        error={touched.kanbanColumn && Boolean(errors.kanbanColumn)}
                        helperText={touched.kanbanColumn && errors.kanbanColumn}
                        fullWidth
                        size="small"
                      >
                        <MenuItem value=""><em>Selecione...</em></MenuItem>
                        <MenuItem value="backlog">Backlog</MenuItem>
                        <MenuItem value="todo">A Fazer</MenuItem>
                        <MenuItem value="doing">Em Andamento</MenuItem>
                        <MenuItem value="review">Em Revisão</MenuItem>
                        <MenuItem value="done">Concluído</MenuItem>
                      </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        select
                        label="Responsável"
                        value={values.userId}
                        onChange={(e) => setFieldValue('userId', e.target.value)}
                        fullWidth
                        size="small"
                      >
                        <MenuItem value=""><em>Sem responsável</em></MenuItem>
                        {users.map((u) => (
                          <MenuItem key={u.id} value={u.id}>{u.name}</MenuItem>
                        ))}
                      </TextField>
                    </Grid>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <TextField
                        label="Prazo"
                        type="date"
                        value={values.deadline}
                        onChange={(e) => setFieldValue('deadline', e.target.value)}
                        fullWidth
                        size="small"
                        placeholder="dd/mm/aaaa"
                        slotProps={{ inputLabel: { shrink: true } }}
                      />
                    </Grid>
                  </Grid>
                </SectionCard>

                {/* ==================== SECTION 7: ANEXOS ==================== */}
                <SectionCard icon={IconPaperclip} title="Anexos">
                  <FileDropZone files={attachments} onFilesChange={setAttachments} />
                </SectionCard>

                {/* ==================== SECTION 8: ENCAMINHAR ATENDIMENTO ==================== */}
                <SectionCard icon={IconArrowRight} title="Encaminhar Atendimento">
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Typography variant="body2" color="textSecondary">
                      Indicar um responsável ou equipe
                    </Typography>
                    <Button variant="outlined" size="small" startIcon={<IconPlus size={16} />}>
                      Encaminhar atendimento
                    </Button>
                  </Box>
                </SectionCard>

                {/* ==================== SECTION 9: VÍNCULOS ==================== */}
                <SectionCard icon={IconLink} title="Vínculos">
                  <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    {/* Proposição vinculada */}
                    <Box>
                      <Typography variant="subtitle2" gutterBottom>Proposição vinculada</Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="textSecondary">
                          Vincule atendimento a uma proposição, projeto de lei, etc.
                        </Typography>
                        <Button variant="outlined" size="small" sx={{ whiteSpace: 'nowrap', ml: 2 }}>
                          Selecione um contato para ver proposições relacionadas
                        </Button>
                      </Box>
                    </Box>
                    {/* Conversa WhatsApp */}
                    <Box>
                      <Typography variant="subtitle2" gutterBottom>Conversa WhatsApp</Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Typography variant="body2" color="textSecondary">
                          Vincule uma conversa existente do WhatsApp a este atendimento
                        </Typography>
                        <Button variant="outlined" size="small" sx={{ whiteSpace: 'nowrap', ml: 2 }}>
                          Selecione a conversa WhatsApp disponível
                        </Button>
                      </Box>
                    </Box>
                  </Box>
                </SectionCard>

              </Box>
            </DialogContent>

            {/* ==================== FOOTER ==================== */}
            <DialogActions sx={{ px: 3, py: 2, justifyContent: 'space-between', borderTop: '1px solid', borderColor: 'divider' }}>
              <Button
                onClick={handleClose}
                color="inherit"
                startIcon={<IconArrowLeft size={18} />}
              >
                Cancelar
              </Button>
              <Button
                variant="contained"
                onClick={() => handleSubmit()}
                disabled={isSubmitting}
                startIcon={isSubmitting ? <CircularProgress size={16} /> : null}
                sx={{
                  bgcolor: theme.palette.primary.main,
                  '&:hover': { bgcolor: theme.palette.primary.dark }
                }}
              >
                {isEditing ? 'Salvar Atendimento' : 'Criar Atendimento'}
              </Button>
            </DialogActions>
          </Dialog>
          <ContactModal
            open={contactModalOpen}
            onClose={() => setContactModalOpen(false)}
            onSave={(savedContact) => {
              if (savedContact && savedContact.id) {
                setSelectedContact(savedContact);
                setFieldValue('contactId', savedContact.id);
                setContactSearch(savedContact.name || '');
                setContacts((prev) => {
                  const exists = prev.find((c) => c.id === savedContact.id);
                  return exists ? prev : [...prev, savedContact];
                });
              }
              setContactModalOpen(false);
            }}
          />
        </Form>
      )}
    </Formik>
  );
}

ChamadoModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  chamadoId: PropTypes.number,
  onSave: PropTypes.func
};
