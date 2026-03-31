import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
import Grid from '@mui/material/Grid';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Stack from '@mui/material/Stack';
import Chip from '@mui/material/Chip';
import Breadcrumbs from '@mui/material/Breadcrumbs';
import Link from '@mui/material/Link';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import api from 'services/api';
import { enqueueSnackbar } from 'notistack';
import useAuth from 'hooks/useAuth';
import ContactModal from '../contacts/ContactModal';
import { gridSpacing } from 'store/constant';

// assets
import {
  IconUser, IconPhone, IconBrandWhatsapp, IconMail,
  IconMapPin, IconCategory, IconFlag, IconCalendar,
  IconPaperclip, IconPlus, IconArrowLeft, IconUpload,
  IconCheck, IconClipboardList, IconArrowRight, IconLink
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
  title: '', description: '', category: '', priority: 'média',
  status: 'aberto', contactId: '', userId: '', channel: '',
  kanbanColumn: '', referredBy: '', location: '', deadline: ''
};

// ==============================|| SECTION CARD ||============================== //

function SectionCard({ icon: Icon, title, children }) {
  const theme = useTheme();
  return (
    <SubCard
      title={
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          {Icon && <Icon size={18} stroke={1.5} color={theme.palette.primary.main} />}
          <Typography variant="h5">{title}</Typography>
        </Box>
      }
      sx={{ mb: 2.5 }}
    >
      {children}
    </SubCard>
  );
}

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
        '&:hover': { borderColor: theme.palette.primary.main, boxShadow: `0 0 0 1px ${alpha(theme.palette.primary.main, 0.25)}` },
        textAlign: 'center', flex: 1, minWidth: 0
      }}
    >
      <CardContent sx={{ p: '16px !important', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0.5 }}>
        <Icon size={24} stroke={1.5} color={selected ? theme.palette.primary.main : theme.palette.text.secondary} />
        <Typography variant="caption" fontWeight={selected ? 600 : 400} color={selected ? 'primary' : 'textSecondary'}>{label}</Typography>
        {selected && <IconCheck size={14} stroke={2.5} color={theme.palette.primary.main} />}
      </CardContent>
    </Card>
  );
}

// ==============================|| FILE DROP ZONE ||============================== //

function FileDropZone({ files, onFilesChange }) {
  const fileInputRef = useRef(null);
  const [dragOver, setDragOver] = useState(false);
  const theme = useTheme();

  const handleFiles = (newFiles) => {
    const validFiles = Array.from(newFiles).filter((f) => f.size <= 5 * 1024 * 1024);
    onFilesChange([...files, ...validFiles]);
  };

  const handleDrop = (e) => { e.preventDefault(); setDragOver(false); handleFiles(e.dataTransfer.files); };
  const handleRemove = (index) => onFilesChange(files.filter((_, i) => i !== index));

  return (
    <Box>
      <Box
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        sx={{
          border: '2px dashed', borderColor: dragOver ? 'primary.main' : 'divider',
          borderRadius: 2, p: 3, textAlign: 'center', cursor: 'pointer',
          bgcolor: dragOver ? alpha(theme.palette.primary.main, 0.04) : 'transparent',
          transition: 'all 0.2s ease',
          '&:hover': { borderColor: 'primary.light', bgcolor: alpha(theme.palette.primary.main, 0.02) }
        }}
      >
        <IconUpload size={32} stroke={1.5} color={theme.palette.text.secondary} />
        <Typography variant="subtitle1" sx={{ mt: 1 }}>Clique ou arraste arquivos aqui</Typography>
        <Typography variant="caption" color="textSecondary">PDF, Word, Excel, imagens. Máximo 5MB por arquivo</Typography>
        <input ref={fileInputRef} type="file" multiple hidden onChange={(e) => handleFiles(e.target.files)} />
      </Box>
      {files.length > 0 && (
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
          {files.map((file, idx) => (
            <Chip key={`${file.name}-${idx}`} label={`${file.name} (${(file.size / 1024).toFixed(0)}KB)`} onDelete={() => handleRemove(idx)} size="small" variant="outlined" />
          ))}
        </Box>
      )}
    </Box>
  );
}

// ==============================|| NEW CHAMADO PAGE ||============================== //

export default function NewChamadoPage() {
  const theme = useTheme();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  useAuth();

  const isMounted = useRef(true);
  const [users, setUsers] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [contactSearch, setContactSearch] = useState('');
  const [selectedContact, setSelectedContact] = useState(null);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const searchTimerRef = useRef(null);
  const [contactModalOpen, setContactModalOpen] = useState(false);

  useEffect(() => { return () => { isMounted.current = false; }; }, []);

  // Fetch users
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const { data } = await api.get('/users/');
        if (isMounted.current) setUsers(data.users || []);
      } catch (err) { console.error('Error fetching users:', err); }
    };
    fetchUsers();
  }, []);

  // Pre-select contact if contactId in URL
  useEffect(() => {
    const contactId = searchParams.get('contactId');
    if (contactId) {
      const fetchContact = async () => {
        try {
          const { data } = await api.get(`/contacts/${contactId}`);
          setSelectedContact(data);
          setContactSearch(data.name || '');
          setContacts([data]);
        } catch (err) { console.error('Error fetching contact:', err); }
      };
      fetchContact();
    }
  }, [searchParams]);

  // Search contacts with debounce
  const handleContactSearch = useCallback((searchValue) => {
    setContactSearch(searchValue);
    if (searchTimerRef.current) clearTimeout(searchTimerRef.current);
    if (!searchValue || searchValue.length < 2) { setContacts([]); setLoadingContacts(false); return; }
    setLoadingContacts(true);
    searchTimerRef.current = setTimeout(async () => {
      try {
        const { data } = await api.get('/contacts/', { params: { searchParam: searchValue, pageNumber: 1 } });
        console.log('📇 Contatos encontrados:', data.contacts?.length || 0, data);
        setContacts(data.contacts || []);
      } catch (err) {
        console.error('Error searching contacts:', err);
        setContacts([]);
      } finally {
        setLoadingContacts(false);
      }
    }, 400);
  }, []);

  const handleSaveChamado = async (values, { setSubmitting }) => {
    const payload = {
      title: values.title, description: values.description,
      category: values.category || null, priority: values.priority,
      status: values.status, contactId: values.contactId || null,
      userId: values.userId || null, channel: values.channel || null,
      kanbanColumn: values.kanbanColumn || null, referredBy: values.referredBy || null,
      location: values.location || null, deadline: values.deadline || null
    };
    try {
      await api.post('/chamados', payload);
      enqueueSnackbar('Atendimento criado com sucesso!', { variant: 'success' });
      navigate('/helpchat/atendimentos');
    } catch (err) {
      console.error('Error saving chamado:', err);
      enqueueSnackbar('Erro ao criar atendimento', { variant: 'error' });
    } finally { setSubmitting(false); }
  };

  return (
    <Formik initialValues={initialState} validationSchema={ChamadoSchema} onSubmit={handleSaveChamado}>
      {({ values, errors, touched, isSubmitting, setFieldValue, handleSubmit }) => (
        <Form>
          <Grid container spacing={gridSpacing}>
            {/* Breadcrumbs */}
            <Grid size={12}>
              <Breadcrumbs aria-label="breadcrumb">
                <Link underline="hover" color="inherit" onClick={() => navigate('/helpchat/atendimentos')} sx={{ cursor: 'pointer' }}>
                  Atendimentos
                </Link>
                <Typography color="text.primary">Novo Atendimento</Typography>
              </Breadcrumbs>
            </Grid>

            {/* Main Content */}
            <Grid size={12}>
              <MainCard>
                <Stack spacing={3}>
                  {/* Header */}
                  <Stack direction="row" alignItems="center" spacing={2}>
                    <Box sx={{ width: 48, height: 48, borderRadius: 2, bgcolor: alpha(theme.palette.primary.main, 0.1), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <IconClipboardList size={24} stroke={1.5} color={theme.palette.primary.main} />
                    </Box>
                    <Box>
                      <Typography variant="h3" fontWeight={700}>Novo Atendimento</Typography>
                      <Typography variant="body2" color="textSecondary">Preencha as informações do atendimento ao cidadão</Typography>
                    </Box>
                  </Stack>

                  {/* SECTION 1: CONTATO */}
                  <SectionCard icon={IconUser} title="Contato">
                    <Grid container spacing={2}>
                      <Grid size={{ xs: 12, sm: 9 }}>
                        <Stack direction="row" spacing={1} alignItems="flex-start">
                          <Autocomplete
                            fullWidth
                            freeSolo
                            filterOptions={(x) => x}
                            options={contacts}
                            getOptionLabel={(opt) => (typeof opt === 'string' ? opt : opt.name || '')}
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
                                label="Buscar contato"
                                placeholder="Digite o nome, telefone ou email..."
                                size="small"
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
                                  {option.number && <Typography variant="caption" color="textSecondary">{option.number}</Typography>}
                                </Box>
                              </li>
                            )}
                            noOptionsText="Nenhum contato encontrado"
                          />
                          <Button variant="outlined" size="small" startIcon={<IconPlus size={16} />} onClick={() => setContactModalOpen(true)} sx={{ height: 40, whiteSpace: 'nowrap', flexShrink: 0 }}>
                            Criar Contato
                          </Button>
                        </Stack>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 3 }}>
                        <TextField label="Indicado por" placeholder="Nome de quem indicou" value={values.referredBy} onChange={(e) => setFieldValue('referredBy', e.target.value)} fullWidth size="small" />
                      </Grid>
                    </Grid>
                  </SectionCard>

                  {/* SECTION 2: INFORMAÇÕES PRINCIPAIS */}
                  <SectionCard icon={IconFlag} title="Informações Principais">
                    <Grid container spacing={2}>
                      <Grid size={12}>
                        <TextField
                          label="Título do atendimento *"
                          placeholder="Descreva brevemente o atendimento"
                          value={values.title}
                          onChange={(e) => setFieldValue('title', e.target.value)}
                          error={touched.title && Boolean(errors.title)}
                          helperText={(touched.title && errors.title) || `${values.title.length}/250`}
                          fullWidth size="small"
                          slotProps={{ htmlInput: { maxLength: 250 } }}
                        />
                      </Grid>
                      <Grid size={12}>
                        <TextField
                          label="Descrição detalhada"
                          placeholder="Descreva em detalhes o problema, necessidade ou demanda do cidadão..."
                          value={values.description}
                          onChange={(e) => setFieldValue('description', e.target.value)}
                          fullWidth multiline rows={4} size="small"
                        />
                      </Grid>
                    </Grid>
                  </SectionCard>

                  {/* SECTION 3: LOCALIZAÇÃO */}
                  <SectionCard icon={IconMapPin} title="Localização">
                    <TextField
                      label="Endereço ou localização"
                      placeholder="Endereço completo ou ponto de referência (aparece no mapa)"
                      value={values.location}
                      onChange={(e) => setFieldValue('location', e.target.value)}
                      fullWidth size="small"
                    />
                  </SectionCard>

                  {/* SECTION 4: TIPO E CATEGORIA */}
                  <SectionCard icon={IconCategory} title="Tipo e Categoria">
                    <Grid container spacing={2}>
                      <Grid size={12}>
                        <Typography variant="subtitle2" color="textSecondary" sx={{ mb: 1 }}>Canal de atendimento</Typography>
                        <Box sx={{ display: 'flex', gap: 1.5, flexWrap: 'wrap' }}>
                          {CHANNEL_OPTIONS.map((ch) => (
                            <ChannelCard key={ch.value} icon={ch.icon} label={ch.label} selected={values.channel === ch.value} onClick={() => setFieldValue('channel', values.channel === ch.value ? '' : ch.value)} />
                          ))}
                        </Box>
                      </Grid>
                      <Grid size={12}>
                        <TextField select label="Categoria" value={values.category} onChange={(e) => setFieldValue('category', e.target.value)} fullWidth size="small">
                          <MenuItem value=""><em>Selecione...</em></MenuItem>
                          {CATEGORY_OPTIONS.map((opt) => (<MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>))}
                        </TextField>
                      </Grid>
                    </Grid>
                  </SectionCard>

                  {/* SECTION 5: PRIORIDADE */}
                  <SectionCard icon={IconFlag} title="Prioridade">
                    <ButtonGroup fullWidth variant="outlined">
                      {PRIORITY_OPTIONS.map((opt) => {
                        const isSelected = values.priority === opt.value;
                        return (
                          <Button key={opt.value} onClick={() => setFieldValue('priority', opt.value)} sx={{
                            bgcolor: isSelected ? alpha(opt.color, 0.15) : 'transparent',
                            color: isSelected ? opt.color : 'text.secondary',
                            borderColor: isSelected ? opt.color : 'divider',
                            fontWeight: isSelected ? 700 : 400,
                            '&:hover': { bgcolor: alpha(opt.color, 0.1), borderColor: opt.color }
                          }}>
                            {opt.label}
                          </Button>
                        );
                      })}
                    </ButtonGroup>
                  </SectionCard>

                  {/* SECTION 6: GESTÃO E PRAZOS */}
                  <SectionCard icon={IconCalendar} title="Gestão e Prazos">
                    <Grid container spacing={2}>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <TextField select label="Status Inicial" value={values.status} onChange={(e) => setFieldValue('status', e.target.value)} fullWidth size="small">
                          {STATUS_OPTIONS.map((opt) => (<MenuItem key={opt.value} value={opt.value}>{opt.label}</MenuItem>))}
                        </TextField>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <TextField select label="Coluna no Kanban *" value={values.kanbanColumn} onChange={(e) => setFieldValue('kanbanColumn', e.target.value)} error={touched.kanbanColumn && Boolean(errors.kanbanColumn)} helperText={touched.kanbanColumn && errors.kanbanColumn} fullWidth size="small">
                          <MenuItem value=""><em>Selecione...</em></MenuItem>
                          <MenuItem value="backlog">Backlog</MenuItem>
                          <MenuItem value="todo">A Fazer</MenuItem>
                          <MenuItem value="doing">Em Andamento</MenuItem>
                          <MenuItem value="review">Em Revisão</MenuItem>
                          <MenuItem value="done">Concluído</MenuItem>
                        </TextField>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 4 }}>
                        <TextField label="Prazo" type="date" value={values.deadline} onChange={(e) => setFieldValue('deadline', e.target.value)} fullWidth size="small" slotProps={{ inputLabel: { shrink: true } }} />
                      </Grid>
                    </Grid>
                  </SectionCard>

                  {/* SECTION 7: ANEXOS */}
                  <SectionCard icon={IconPaperclip} title="Anexos">
                    <FileDropZone files={attachments} onFilesChange={setAttachments} />
                  </SectionCard>

                  {/* SECTION 8: ENCAMINHAR ATENDIMENTO */}
                  <SectionCard icon={IconArrowRight} title="Encaminhar Atendimento">
                    <Grid container spacing={2} alignItems="center">
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                          select
                          label="Encaminhar para"
                          value={values.userId}
                          onChange={(e) => {
                            setFieldValue('userId', e.target.value);
                            // Ao encaminhar, muda status para em_andamento automaticamente
                            if (e.target.value && values.status === 'aberto') {
                              setFieldValue('status', 'em_andamento');
                            }
                          }}
                          fullWidth
                          size="small"
                        >
                          <MenuItem value=""><em>Selecione um responsável...</em></MenuItem>
                          {users.map((u) => (<MenuItem key={u.id} value={u.id}>{u.name}</MenuItem>))}
                        </TextField>
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        {values.userId ? (
                          <Chip
                            label={`Encaminhado para: ${users.find(u => u.id === values.userId)?.name || ''}`}
                            color="primary"
                            variant="outlined"
                            onDelete={() => setFieldValue('userId', '')}
                          />
                        ) : (
                          <Typography variant="caption" color="textSecondary">
                            Selecione um responsável para encaminhar o atendimento
                          </Typography>
                        )}
                      </Grid>
                    </Grid>
                  </SectionCard>

                  {/* SECTION 9: VÍNCULOS */}
                  <SectionCard icon={IconLink} title="Vínculos">
                    <Stack spacing={2}>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                        <Box>
                          <Typography variant="subtitle2">Proposição vinculada</Typography>
                          <Typography variant="caption" color="textSecondary">Vincule a uma proposição, projeto de lei, etc.</Typography>
                        </Box>
                        <Button variant="outlined" size="small" disabled={!selectedContact} onClick={() => selectedContact && navigate(`/helpchat/proposicoes?contactId=${selectedContact.id}`)}>
                          {selectedContact ? 'Ver Proposições Relacionadas' : 'Selecione um contato primeiro'}
                        </Button>
                      </Box>
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1 }}>
                        <Box>
                          <Typography variant="subtitle2">Conversa WhatsApp</Typography>
                          <Typography variant="caption" color="textSecondary">Vincule uma conversa existente do WhatsApp</Typography>
                        </Box>
                        <Button variant="outlined" size="small" disabled={!selectedContact} onClick={() => selectedContact && navigate(`/helpchat/tickets?contactId=${selectedContact.id}`)}>
                          {selectedContact ? 'Selecionar Conversa WhatsApp' : 'Selecione um contato primeiro'}
                        </Button>
                      </Box>
                    </Stack>
                  </SectionCard>

                  {/* Actions */}
                  <Stack direction="row" spacing={2} justifyContent="flex-end" sx={{ pt: 1, borderTop: '1px solid', borderColor: 'divider' }}>
                    <Button variant="outlined" color="secondary" onClick={() => navigate('/helpchat/atendimentos')} disabled={isSubmitting} startIcon={<IconArrowLeft size={18} />}>
                      Cancelar
                    </Button>
                    <Button variant="contained" onClick={() => handleSubmit()} disabled={isSubmitting} startIcon={isSubmitting ? <CircularProgress size={18} /> : <IconCheck size={18} />} sx={{ minWidth: 180 }}>
                      {isSubmitting ? 'Criando...' : 'Criar Atendimento'}
                    </Button>
                  </Stack>
                </Stack>
              </MainCard>
            </Grid>
          </Grid>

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
