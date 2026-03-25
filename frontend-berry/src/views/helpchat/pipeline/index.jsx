import { useEffect, useState, useCallback, useMemo } from 'react';
import PropTypes from 'prop-types';
import { useNavigate } from 'react-router-dom';

// third party - drag and drop
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';

// MUI imports
import { useTheme, alpha } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import CircularProgress from '@mui/material/CircularProgress';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Alert from '@mui/material/Alert';
import Avatar from '@mui/material/Avatar';
import Stack from '@mui/material/Stack';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Divider from '@mui/material/Divider';
import InputAdornment from '@mui/material/InputAdornment';
import Autocomplete from '@mui/material/Autocomplete';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemSecondaryAction from '@mui/material/ListItemSecondaryAction';

// Project imports
import MainCard from 'ui-component/cards/MainCard';
import AnimateButton from 'ui-component/extended/AnimateButton';
import api from 'services/api';
import useConfig from 'hooks/useConfig';

// Icons
import {
  IconRefresh, IconLayoutKanban, IconPlus, IconCurrencyDollar,
  IconPhone, IconBuilding, IconCalendar, IconSettings,
  IconX, IconEdit, IconTrash, IconCirclePlus, IconBrandWhatsapp
} from '@tabler/icons-react';

// Pipeline components
import StageFormModal from './StageFormModal';
import ContactModal from '../contacts/ContactModal';
import NewTicketModal from '../tickets/NewTicketModal';
import { enqueueSnackbar } from 'notistack';

// ==============================|| OPPORTUNITY CARD ||============================== //

function OpportunityCard({ opportunity, index, onClick, onWhatsAppClick }) {
  const theme = useTheme();
  const { state: { borderRadius } } = useConfig();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Draggable draggableId={String(opportunity.id)} index={index}>
      {(provided, snapshot) => (
        <Box
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={() => onClick(opportunity)}
          sx={{
            userSelect: 'none',
            m: '0 0 8px 0',
            p: 1.5,
            border: '1px solid',
            borderRadius: `${borderRadius}px`,
            bgcolor: isDark ? 'dark.800' : 'background.paper',
            borderColor: isDark ? 'dark.light' : alpha(theme.palette.primary.light, 0.5),
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            '&:hover': {
              borderColor: 'primary.main',
              boxShadow: theme.shadows[2]
            },
            ...(snapshot.isDragging && {
              bgcolor: isDark
                ? alpha(theme.palette.primary.dark, 0.3)
                : alpha(theme.palette.primary.light, 0.1),
              boxShadow: theme.shadows[4]
            }),
            ...provided.draggableProps.style
          }}
        >
          <Stack spacing={1}>
            {/* Header */}
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Stack direction="row" spacing={1} alignItems="center">
                <Avatar sx={{ width: 32, height: 32, bgcolor: theme.palette.primary.main }}>
                  {opportunity.contact?.name?.charAt(0) || opportunity.title?.charAt(0) || '?'}
                </Avatar>
                <Box>
                  <Typography variant="subtitle2" noWrap sx={{ maxWidth: 140 }}>
                    {opportunity.title || opportunity.contact?.name || 'Sem título'}
                  </Typography>
                  {opportunity.contact?.name && opportunity.title && (
                    <Typography variant="caption" color="text.secondary">
                      {opportunity.contact.name}
                    </Typography>
                  )}
                </Box>
              </Stack>
            </Stack>

            {/* Value */}
            {opportunity.value > 0 && (
              <Chip
                icon={<IconCurrencyDollar size={14} />}
                label={`R$ ${Number(opportunity.value).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                size="small"
                color="success"
                sx={{ height: 22, fontSize: '0.75rem', alignSelf: 'flex-start' }}
              />
            )}

            {/* Contact info */}
            {opportunity.contact?.number && (
              <Stack
                direction="row"
                spacing={0.5}
                alignItems="center"
                onClick={(e) => { e.stopPropagation(); onWhatsAppClick?.(opportunity); }}
                sx={{
                  cursor: 'pointer',
                  borderRadius: 1,
                  px: 0.5,
                  mx: -0.5,
                  '&:hover': { bgcolor: alpha(theme.palette.success.main, 0.1) }
                }}
              >
                <IconBrandWhatsapp size={14} style={{ color: '#25D366' }} />
                <Typography variant="caption" color="text.secondary">
                  {opportunity.contact.number}
                </Typography>
              </Stack>
            )}

            {/* Date */}
            <Stack direction="row" spacing={0.5} alignItems="center">
              <IconCalendar size={12} />
              <Typography variant="caption" color="text.secondary">
                {new Date(opportunity.createdAt).toLocaleDateString('pt-BR')}
              </Typography>
            </Stack>
          </Stack>
        </Box>
      )}
    </Draggable>
  );
}

OpportunityCard.propTypes = {
  opportunity: PropTypes.object.isRequired,
  index: PropTypes.number.isRequired,
  onClick: PropTypes.func.isRequired
};


// ==============================|| PIPELINE COLUMN ||============================== //

function PipelineColumn({ stage, onCardClick, onWhatsAppClick }) {
  const theme = useTheme();
  const { state: { borderRadius } } = useConfig();
  const isDark = theme.palette.mode === 'dark';

  const totalValue = useMemo(() => {
    return (stage.opportunities || []).reduce((sum, opp) => sum + Number(opp.value || 0), 0);
  }, [stage.opportunities]);

  return (
    <Box sx={{ minWidth: 280, maxWidth: 280, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Droppable droppableId={String(stage.id)}>
        {(provided, snapshot) => (
          <Box
            ref={provided.innerRef}
            {...provided.droppableProps}
            sx={{
              flex: 1,
              p: 1.5,
              borderRadius: `${borderRadius}px`,
              border: '1px solid',
              borderColor: snapshot.isDraggingOver 
                ? theme.palette.primary.main 
                : alpha(stage.color || theme.palette.grey[400], 0.3),
              bgcolor: snapshot.isDraggingOver 
                ? alpha(theme.palette.primary.light, isDark ? 0.05 : 0.1)
                : isDark 
                  ? alpha(stage.color || theme.palette.grey[700], 0.08)
                  : alpha(stage.color || theme.palette.grey[100], 0.1),
              transition: 'all 0.2s ease',
              display: 'flex',
              flexDirection: 'column',
              minHeight: 400
            }}
          >
            {/* Column Header */}
            <Stack 
              direction="row" 
              justifyContent="space-between" 
              alignItems="center" 
              sx={{ mb: 1.5, pb: 1, borderBottom: `2px solid ${stage.color || theme.palette.grey[400]}` }}
            >
              <Stack direction="row" spacing={1} alignItems="center">
                <Box
                  sx={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    bgcolor: stage.color || theme.palette.grey[400]
                  }}
                />
                <Typography variant="subtitle1" fontWeight={600}>
                  {stage.name}
                </Typography>
                <Chip 
                  label={(stage.opportunities || []).length} 
                  size="small" 
                  sx={{ height: 20, minWidth: 24 }}
                />
              </Stack>
            </Stack>

            {/* Total Value */}
            {totalValue > 0 && (
              <Chip
                icon={<IconCurrencyDollar />}
                label={`R$ ${totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`}
                size="small"
                color="success"
                sx={{ mb: 1.5, alignSelf: 'flex-start' }}
              />
            )}

            {/* Cards */}
            <Box sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
              {(stage.opportunities || []).map((opportunity, index) => (
                <OpportunityCard
                  key={opportunity.id}
                  opportunity={opportunity}
                  index={index}
                  onClick={onCardClick}
                  onWhatsAppClick={onWhatsAppClick}
                />
              ))}
              {provided.placeholder}
            </Box>

            {/* Empty state */}
            {(!stage.opportunities || stage.opportunities.length === 0) && (
              <Box sx={{ textAlign: 'center', py: 4, color: 'text.secondary' }}>
                <IconBuilding size={32} />
                <Typography variant="body2">Nenhuma oportunidade</Typography>
              </Box>
            )}
          </Box>
        )}
      </Droppable>
    </Box>
  );
}

PipelineColumn.propTypes = {
  stage: PropTypes.object.isRequired,
  onCardClick: PropTypes.func.isRequired,
  onWhatsAppClick: PropTypes.func
};

// ==============================|| OPPORTUNITY MODAL ||============================== //

const OpportunityModal = ({ open, onClose, opportunity, stages, contacts, onSave, onDelete }) => {
  const [formData, setFormData] = useState({
    title: '',
    value: '',
    description: '',
    contactId: '',
    stageId: ''
  });
  const [contactSearch, setContactSearch] = useState('');
  const [contactOptions, setContactOptions] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);

  useEffect(() => {
    if (opportunity) {
      setFormData({
        title: opportunity.title || '',
        value: opportunity.value || '',
        description: opportunity.description || '',
        contactId: opportunity.contactId || '',
        stageId: opportunity.stageId || ''
      });
      // Pre-select existing contact
      if (opportunity.contact) {
        setSelectedContact(opportunity.contact);
        setContactOptions([opportunity.contact]);
      } else if (opportunity.contactId && contacts.length > 0) {
        const found = contacts.find(c => c.id === opportunity.contactId);
        if (found) {
          setSelectedContact(found);
          setContactOptions([found]);
        }
      }
    } else {
      setFormData({
        title: '',
        value: '',
        description: '',
        contactId: '',
        stageId: stages[0]?.id || ''
      });
      setSelectedContact(null);
      setContactOptions([]);
      setContactSearch('');
    }
  }, [opportunity, open, stages, contacts]);

  // Fetch contacts with debounce
  useEffect(() => {
    if (!open) return;
    if (contactSearch.length < 2) {
      setContactOptions(selectedContact ? [selectedContact] : []);
      return;
    }
    const timer = setTimeout(async () => {
      setLoadingContacts(true);
      try {
        const { data } = await api.get('/contacts', { params: { searchParam: contactSearch, pageNumber: 1 } });
        const results = data?.contacts || [];
        // Keep selected contact in options if not in results
        if (selectedContact && !results.some(c => c.id === selectedContact.id)) {
          results.unshift(selectedContact);
        }
        setContactOptions(results);
      } catch (err) {
        console.error('Error fetching contacts:', err);
      } finally {
        setLoadingContacts(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [contactSearch, open, selectedContact]);

  const handleChange = (field) => (event) => {
    setFormData(prev => ({ ...prev, [field]: event.target.value }));
  };

  const handleSubmit = () => {
    onSave(formData);
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>{opportunity ? 'Editar Oportunidade' : 'Nova Oportunidade'}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField
            label="Título da Oportunidade"
            value={formData.title}
            onChange={handleChange('title')}
            fullWidth
          />
          <TextField
            label="Valor"
            value={formData.value}
            onChange={handleChange('value')}
            fullWidth
            type="number"
            slotProps={{
              input: { startAdornment: <InputAdornment position="start">R$</InputAdornment> }
            }}
          />
          <Autocomplete
            options={contactOptions}
            getOptionLabel={(option) => option.name || option.number || ''}
            filterOptions={(x) => x}
            value={selectedContact}
            onChange={(_, newValue) => {
              setSelectedContact(newValue);
              setFormData(prev => ({ ...prev, contactId: newValue?.id || '' }));
            }}
            onInputChange={(_, newValue) => setContactSearch(newValue)}
            loading={loadingContacts}
            isOptionEqualToValue={(option, value) => option.id === value.id}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Contato"
                placeholder="Digite para buscar contato..."
                InputProps={{
                  ...params.InputProps,
                  endAdornment: (
                    <>
                      {loadingContacts && <CircularProgress size={20} />}
                      {params.InputProps.endAdornment}
                    </>
                  )
                }}
              />
            )}
            renderOption={(props, option) => (
              <li {...props} key={option.id}>
                <Stack direction="row" spacing={1} alignItems="center">
                  <Typography variant="body2">{option.name || 'Sem nome'}</Typography>
                  <Typography variant="caption" color="textSecondary">{option.number}</Typography>
                </Stack>
              </li>
            )}
            noOptionsText={
              contactSearch.length < 2
                ? 'Digite pelo menos 2 caracteres'
                : (
                  <Stack spacing={1} alignItems="center">
                    <Typography variant="body2" color="textSecondary">Nenhum contato encontrado</Typography>
                    <Button size="small" startIcon={<IconPlus size={16} />} onClick={() => setContactModalOpen(true)}>
                      Criar contato
                    </Button>
                  </Stack>
                )
            }
          />
          <FormControl fullWidth>
            <InputLabel>Estágio</InputLabel>
            <Select
              value={formData.stageId}
              onChange={handleChange('stageId')}
              label="Estágio"
            >
              {stages.map(stage => (
                <MenuItem key={stage.id} value={stage.id}>{stage.name}</MenuItem>
              ))}
            </Select>
          </FormControl>
          <TextField
            label="Descrição"
            value={formData.description}
            onChange={handleChange('description')}
            fullWidth
            multiline
            rows={3}
          />
        </Stack>
      </DialogContent>
      <DialogActions>
        {opportunity && (
          <Button color="error" onClick={() => onDelete(opportunity)} sx={{ mr: 'auto' }}>
            Excluir
          </Button>
        )}
        <Button onClick={onClose}>Cancelar</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={!formData.title || !formData.contactId || !formData.stageId}>
          {opportunity ? 'Salvar' : 'Criar'}
        </Button>
      </DialogActions>
      <ContactModal
        open={contactModalOpen}
        onClose={() => setContactModalOpen(false)}
        onSave={(savedContact) => {
          if (savedContact?.id) {
            setSelectedContact(savedContact);
            setContactOptions([savedContact]);
            setFormData(prev => ({ ...prev, contactId: savedContact.id }));
          }
          setContactModalOpen(false);
        }}
      />
    </Dialog>
  );
};

OpportunityModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  opportunity: PropTypes.object,
  stages: PropTypes.array.isRequired,
  contacts: PropTypes.array.isRequired,
  onSave: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired
};


// ==============================|| PIPELINE SETTINGS MODAL ||============================== //

const PipelineSettingsModal = ({ open, onClose, pipelines, selectedPipeline, onSelectPipeline, onPipelinesChanged }) => {
  const theme = useTheme();
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(false);
  const [stages, setStages] = useState([]);
  const [stageModalOpen, setStageModalOpen] = useState(false);
  const [selectedStage, setSelectedStage] = useState(null);
  const [formData, setFormData] = useState({ name: '', description: '', color: '#3F51B5', type: 'custom' });
  const [newPipelineName, setNewPipelineName] = useState('');

  // Current pipeline being edited (the one selected in the dropdown)
  const editingPipeline = pipelines.find(p => p.id === selectedPipeline?.id) || null;

  useEffect(() => {
    if (open && editingPipeline) {
      setFormData({
        name: editingPipeline.name || '',
        description: editingPipeline.description || '',
        color: editingPipeline.color || '#3F51B5',
        type: editingPipeline.type || 'custom'
      });
      fetchStages();
    }
    if (open) setTabValue(0);
  }, [open, editingPipeline?.id]);

  const fetchStages = async () => {
    if (!editingPipeline) return;
    try {
      const { data } = await api.get(`/pipelines/${editingPipeline.id}/stages`);
      setStages(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Erro ao carregar estágios:', err);
    }
  };

  const handleChange = (field) => (e) => {
    setFormData(prev => ({ ...prev, [field]: e.target.value }));
  };

  const handleSavePipeline = async () => {
    if (!formData.name.trim()) {
      enqueueSnackbar('Preencha o nome do pipeline.', { variant: 'error' });
      return;
    }
    setLoading(true);
    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description?.trim() || '',
        color: formData.color || '#3F51B5',
        type: formData.type || 'custom'
      };
      await api.put(`/pipelines/${editingPipeline.id}`, payload);
      enqueueSnackbar('Pipeline atualizado com sucesso.', { variant: 'success' });
      if (onPipelinesChanged) onPipelinesChanged();
    } catch (err) {
      console.error(err);
      enqueueSnackbar(err.response?.data?.message || 'Erro ao salvar pipeline.', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleDeletePipeline = async () => {
    if (!editingPipeline) return;
    if (editingPipeline.type === 'orders' && editingPipeline.isDefault) {
      enqueueSnackbar('O pipeline de pedidos padrão não pode ser excluído.', { variant: 'error' });
      return;
    }
    if (!window.confirm(`Excluir o pipeline "${editingPipeline.name}"? Esta ação não pode ser desfeita.`)) return;
    setLoading(true);
    try {
      await api.delete(`/pipelines/${editingPipeline.id}`);
      enqueueSnackbar('Pipeline excluído com sucesso.', { variant: 'success' });
      if (onPipelinesChanged) onPipelinesChanged();
      onClose();
    } catch (err) {
      console.error(err);
      enqueueSnackbar(err.response?.data?.message || 'Erro ao excluir pipeline.', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePipeline = async () => {
    if (!newPipelineName.trim()) return;
    setLoading(true);
    try {
      const { data } = await api.post('/pipelines', { name: newPipelineName.trim() });
      enqueueSnackbar('Pipeline criado com sucesso.', { variant: 'success' });
      setNewPipelineName('');
      if (onPipelinesChanged) onPipelinesChanged(data);
    } catch (err) {
      console.error(err);
      enqueueSnackbar(err.response?.data?.message || 'Erro ao criar pipeline.', { variant: 'error' });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteStage = async (stageId) => {
    if (!window.confirm('Excluir este estágio?')) return;
    try {
      await api.delete(`/stages/${stageId}`);
      enqueueSnackbar('Estágio excluído.', { variant: 'success' });
      fetchStages();
      if (onPipelinesChanged) onPipelinesChanged();
    } catch (err) {
      console.error(err);
      enqueueSnackbar('Erro ao excluir estágio.', { variant: 'error' });
    }
  };

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h4">Configurações do Pipeline</Typography>
          <IconButton onClick={onClose} size="small"><IconX size={20} /></IconButton>
        </DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {/* Pipeline selector */}
            <FormControl fullWidth>
              <InputLabel>Pipeline Ativo</InputLabel>
              <Select
                value={selectedPipeline?.id || ''}
                onChange={(e) => onSelectPipeline(e.target.value)}
                label="Pipeline Ativo"
              >
                {pipelines.map(p => (
                  <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>
                ))}
              </Select>
            </FormControl>

            {/* Create new pipeline */}
            <Stack direction="row" spacing={1} alignItems="center">
              <TextField
                label="Novo Pipeline"
                value={newPipelineName}
                onChange={(e) => setNewPipelineName(e.target.value)}
                fullWidth
                size="small"
                onKeyDown={(e) => e.key === 'Enter' && handleCreatePipeline()}
              />
              <Button variant="contained" onClick={handleCreatePipeline} disabled={!newPipelineName.trim() || loading} startIcon={<IconPlus size={16} />}>
                Criar
              </Button>
            </Stack>

            <Divider />

            {/* Tabs for editing selected pipeline */}
            {editingPipeline && (
              <>
                <Tabs value={tabValue} onChange={(_, v) => setTabValue(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
                  <Tab label="Informações" />
                  <Tab label="Estágios" />
                </Tabs>

                {tabValue === 0 && (
                  <Stack spacing={2}>
                    <TextField label="Nome" value={formData.name} onChange={handleChange('name')} fullWidth />
                    <TextField label="Descrição" value={formData.description} onChange={handleChange('description')} fullWidth multiline rows={2} />
                    <Stack direction="row" spacing={2}>
                      <TextField label="Cor" type="color" value={formData.color} onChange={handleChange('color')} fullWidth sx={{ '& input': { height: 40, cursor: 'pointer' } }} />
                      <FormControl fullWidth>
                        <InputLabel>Tipo</InputLabel>
                        <Select value={formData.type} onChange={handleChange('type')} label="Tipo">
                          <MenuItem value="custom">Geral</MenuItem>
                          <MenuItem value="sales">Vendas</MenuItem>
                          <MenuItem value="orders">Pedidos</MenuItem>
                          <MenuItem value="support">Suporte</MenuItem>
                        </Select>
                      </FormControl>
                    </Stack>
                  </Stack>
                )}

                {tabValue === 1 && (
                  <Box>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
                      <Typography variant="h5">Estágios</Typography>
                      <Button
                        variant="contained"
                        size="small"
                        startIcon={<IconCirclePlus size={16} />}
                        onClick={() => { setSelectedStage(null); setStageModalOpen(true); }}
                      >
                        Adicionar Estágio
                      </Button>
                    </Stack>
                    <List sx={{ maxHeight: 350, overflowY: 'auto' }}>
                      {stages.map((stage) => (
                        <ListItem
                          key={stage.id}
                          sx={{
                            borderRadius: 2,
                            mb: 1,
                            border: '1px solid',
                            borderColor: 'divider',
                            bgcolor: alpha(stage.color || theme.palette.grey[200], 0.08)
                          }}
                        >
                          <Box sx={{ width: 20, height: 20, borderRadius: '50%', bgcolor: stage.color || '#ccc', mr: 1.5, flexShrink: 0 }} />
                          <ListItemText
                            primary={stage.name}
                            secondary={stage.description || 'Sem descrição'}
                          />
                          <ListItemSecondaryAction>
                            <IconButton size="small" onClick={() => { setSelectedStage(stage); setStageModalOpen(true); }}>
                              <IconEdit size={18} />
                            </IconButton>
                            <IconButton size="small" onClick={() => handleDeleteStage(stage.id)} color="error">
                              <IconTrash size={18} />
                            </IconButton>
                          </ListItemSecondaryAction>
                        </ListItem>
                      ))}
                      {stages.length === 0 && (
                        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
                          Nenhum estágio cadastrado.
                        </Typography>
                      )}
                    </List>
                  </Box>
                )}
              </>
            )}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2, justifyContent: 'space-between' }}>
          <Box>
            {editingPipeline && tabValue === 0 && (
              <Button
                color="error"
                variant="outlined"
                startIcon={<IconTrash size={16} />}
                onClick={handleDeletePipeline}
                disabled={loading || (editingPipeline.type === 'orders' && editingPipeline.isDefault)}
              >
                Excluir Pipeline
              </Button>
            )}
          </Box>
          <Stack direction="row" spacing={1}>
            <Button onClick={onClose} disabled={loading}>Fechar</Button>
            {editingPipeline && tabValue === 0 && (
              <Button variant="contained" onClick={handleSavePipeline} disabled={loading}>
                {loading ? <CircularProgress size={20} /> : 'Salvar'}
              </Button>
            )}
          </Stack>
        </DialogActions>
      </Dialog>

      {stageModalOpen && (
        <StageFormModal
          open={stageModalOpen}
          onClose={() => { setStageModalOpen(false); setSelectedStage(null); }}
          stage={selectedStage}
          pipelineId={editingPipeline?.id}
          onSave={() => {
            setStageModalOpen(false);
            setSelectedStage(null);
            fetchStages();
            if (onPipelinesChanged) onPipelinesChanged();
          }}
        />
      )}
    </>
  );
};

PipelineSettingsModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  pipelines: PropTypes.array.isRequired,
  selectedPipeline: PropTypes.object,
  onSelectPipeline: PropTypes.func.isRequired,
  onPipelinesChanged: PropTypes.func
};

// ==============================|| SALES PIPELINE PAGE ||============================== //

export default function SalesPipelinePage() {
  const theme = useTheme();
  const { state: { borderRadius } } = useConfig();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [accessDenied, setAccessDenied] = useState(false);
  const [pipelines, setPipelines] = useState([]);
  const [selectedPipeline, setSelectedPipeline] = useState(null);
  const [stages, setStages] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [selectedOpportunity, setSelectedOpportunity] = useState(null);
  const [newTicketModalOpen, setNewTicketModalOpen] = useState(false);
  const [newTicketContact, setNewTicketContact] = useState(null);
  const navigate = useNavigate();

  // Fetch pipelines
  const fetchPipelines = useCallback(async () => {
    try {
      const { data } = await api.get('/pipelines');
      // API retorna { records, count }
      const pipelinesList = Array.isArray(data?.records) ? data.records : (Array.isArray(data) ? data : []);
      setPipelines(pipelinesList);
      if (pipelinesList.length > 0 && !selectedPipeline) {
        setSelectedPipeline(pipelinesList[0]);
      }
      return pipelinesList;
    } catch (err) {
      console.error('Error fetching pipelines:', err);
      if (err.response?.status === 403) {
        setError('Você não tem permissão para acessar o Pipeline. Solicite ao administrador que habilite essa permissão no seu perfil de usuário.');
        setAccessDenied(true);
        setLoading(false);
      }
      setPipelines([]);
      return [];
    }
  }, [selectedPipeline]);

  // Fetch stages for selected pipeline
  const fetchStages = useCallback(async (pipelineId) => {
    if (!pipelineId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      // API retorna array direto de stages
      const { data } = await api.get(`/pipelines/${pipelineId}/stages`);
      const stagesList = Array.isArray(data) ? data : (Array.isArray(data?.records) ? data.records : []);
      
      // Fetch opportunities for each stage - API retorna { records, count }
      let opportunities = [];
      try {
        const { data: oppsData } = await api.get('/opportunities', { params: { pipelineId } });
        opportunities = Array.isArray(oppsData?.records) ? oppsData.records : (Array.isArray(oppsData) ? oppsData : []);
      } catch (oppErr) {
        console.error('Error fetching opportunities:', oppErr);
      }
      
      // Organize opportunities by stage
      const stagesWithOpps = stagesList.map(stage => ({
        ...stage,
        opportunities: opportunities.filter(opp => opp.stageId === stage.id)
      }));
      
      setStages(stagesWithOpps);
    } catch (err) {
      console.error('Error fetching stages:', err);
      setError('Erro ao carregar estágios do pipeline');
      setStages([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch contacts for opportunity modal
  const fetchContacts = useCallback(async () => {
    try {
      const { data } = await api.get('/contacts', { params: { searchParam: '', pageNumber: 1 } });
      const contactsList = Array.isArray(data) ? data : (Array.isArray(data?.contacts) ? data.contacts : []);
      setContacts(contactsList);
    } catch (err) {
      console.error('Error fetching contacts:', err);
      setContacts([]);
    }
  }, []);

  // Initial load
  useEffect(() => {
    const loadData = async () => {
      const pipelinesList = await fetchPipelines();
      if (pipelinesList.length > 0) {
        await fetchStages(pipelinesList[0].id);
      } else {
        setLoading(false);
      }
      await fetchContacts();
    };
    loadData();
  }, []);

  // Load stages when pipeline changes
  useEffect(() => {
    if (selectedPipeline?.id) {
      fetchStages(selectedPipeline.id);
    }
  }, [selectedPipeline, fetchStages]);

  // Handle drag end
  const handleDragEnd = async (result) => {
    const { source, destination, draggableId } = result;

    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const opportunityId = parseInt(draggableId, 10);
    const newStageId = parseInt(destination.droppableId, 10);

    // Optimistic update
    const newStages = stages.map(stage => {
      const opportunities = [...(stage.opportunities || [])];
      
      if (String(stage.id) === source.droppableId) {
        const idx = opportunities.findIndex(o => o.id === opportunityId);
        if (idx !== -1) opportunities.splice(idx, 1);
      }
      
      if (String(stage.id) === destination.droppableId) {
        const movedOpp = stages
          .flatMap(s => s.opportunities || [])
          .find(o => o.id === opportunityId);
        if (movedOpp) {
          opportunities.splice(destination.index, 0, { ...movedOpp, stageId: newStageId });
        }
      }
      
      return { ...stage, opportunities };
    });
    setStages(newStages);

    // API call
    try {
      await api.put(`/opportunities/${opportunityId}/stage`, { stageId: newStageId });
    } catch (err) {
      console.error('Error moving opportunity:', err);
      fetchStages(selectedPipeline.id); // Revert on error
    }
  };

  // Handle card click
  const handleCardClick = (opportunity) => {
    setSelectedOpportunity(opportunity);
    setModalOpen(true);
  };

  // Handle WhatsApp click - navigate to ticket or open new ticket modal
  const handleWhatsAppClick = async (opportunity) => {
    if (!opportunity.contact?.id) return;
    try {
      // Check if there's an open/pending ticket for this contact
      const { data } = await api.get('/tickets', {
        params: { searchParam: '', pageNumber: 1, status: 'open', contactId: opportunity.contact.id }
      });
      const tickets = data?.tickets || [];
      const openTicket = tickets.find(t =>
        t.contactId === opportunity.contact.id && (t.status === 'open' || t.status === 'pending')
      );
      if (openTicket?.uuid) {
        navigate(`/helpchat/tickets/${openTicket.uuid}`);
      } else {
        // No open ticket, open NewTicketModal with contact pre-selected
        setNewTicketContact(opportunity.contact);
        setNewTicketModalOpen(true);
      }
    } catch (err) {
      console.error('Error checking tickets:', err);
      // Fallback: open new ticket modal
      setNewTicketContact(opportunity.contact);
      setNewTicketModalOpen(true);
    }
  };

  // Handle save opportunity
  const handleSaveOpportunity = async (formData) => {
    try {
      const payload = {
        title: formData.title,
        value: formData.value ? Number(formData.value) : undefined,
        description: formData.description,
        contactId: Number(formData.contactId),
        stageId: Number(formData.stageId),
        pipelineId: selectedPipeline.id
      };
      
      if (selectedOpportunity) {
        await api.put(`/opportunities/${selectedOpportunity.id}`, payload);
      } else {
        await api.post('/opportunities', payload);
      }
      fetchStages(selectedPipeline.id);
      setModalOpen(false);
      setSelectedOpportunity(null);
    } catch (err) {
      console.error('Error saving opportunity:', err);
    }
  };

  // Handle delete opportunity
  const handleDeleteOpportunity = async (opportunity) => {
    if (window.confirm(`Deseja excluir a oportunidade "${opportunity.title}"?`)) {
      try {
        await api.delete(`/opportunities/${opportunity.id}`);
        fetchStages(selectedPipeline.id);
        setModalOpen(false);
        setSelectedOpportunity(null);
      } catch (err) {
        console.error('Error deleting opportunity:', err);
      }
    }
  };

  // Handle select pipeline
  const handleSelectPipeline = (pipelineId) => {
    const pipeline = pipelines.find(p => p.id === pipelineId);
    if (pipeline) setSelectedPipeline(pipeline);
  };

  // Handle create pipeline - now handled inside PipelineSettingsModal
  const handlePipelinesChanged = async (newPipeline) => {
    const pipelinesList = await fetchPipelines();
    if (newPipeline) {
      setSelectedPipeline(newPipeline);
    } else if (selectedPipeline?.id) {
      // Refresh stages for current pipeline (stages may have changed)
      fetchStages(selectedPipeline.id);
    }
  };

  // Handle refresh
  const handleRefresh = () => {
    if (selectedPipeline?.id) {
      fetchStages(selectedPipeline.id);
    }
  };

  // Calculate totals
  const totalOpportunities = useMemo(() => 
    stages.reduce((sum, stage) => sum + (stage.opportunities?.length || 0), 0), [stages]);
  const totalValue = useMemo(() => 
    stages.reduce((sum, stage) => 
      sum + (stage.opportunities || []).reduce((s, o) => s + Number(o.value || 0), 0), 0), [stages]);

  if (loading && stages.length === 0) {
    return (
      <MainCard title="Pipeline de Vendas">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
          <CircularProgress />
        </Box>
      </MainCard>
    );
  }

  if (error) {
    return (
      <MainCard title="Pipeline de Vendas">
        <Alert severity={accessDenied ? 'warning' : 'error'} sx={{ mb: 2 }}>{error}</Alert>
        {!accessDenied && (
          <Box sx={{ textAlign: 'center' }}>
            <Button variant="outlined" startIcon={<IconRefresh />} onClick={handleRefresh}>
              Tentar Novamente
            </Button>
          </Box>
        )}
      </MainCard>
    );
  }

  return (
    <MainCard
      title={
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flexWrap: 'nowrap' }}>
          <IconLayoutKanban />
          <Typography variant="h3" sx={{ whiteSpace: 'nowrap' }}>Pipeline de Vendas</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
            {totalOpportunities} oportunidades
          </Typography>
          {totalValue > 0 && (
            <Typography variant="body2" color="success.main" fontWeight={500} sx={{ whiteSpace: 'nowrap' }}>
              R$ {totalValue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
            </Typography>
          )}
        </Stack>
      }
      secondary={
        <Stack direction="row" spacing={1} alignItems="center">
          <Select
            value={selectedPipeline?.id || ''}
            onChange={(e) => handleSelectPipeline(e.target.value)}
            size="small"
            displayEmpty
            sx={{ 
              minWidth: 150,
              height: 32,
              borderRadius: `${borderRadius}px`,
              '& .MuiSelect-select': { py: 0.5 }
            }}
          >
            {pipelines.map(pipeline => (
              <MenuItem key={pipeline.id} value={pipeline.id}>{pipeline.name}</MenuItem>
            ))}
          </Select>
          <AnimateButton>
            <Button 
              variant="contained" 
              color="secondary"
              startIcon={<IconPlus size={18} />} 
              onClick={() => { setSelectedOpportunity(null); setModalOpen(true); }}
              size="small"
              sx={{ borderRadius: `${borderRadius}px`, whiteSpace: 'nowrap' }}
            >
              Nova Oportunidade
            </Button>
          </AnimateButton>
          <IconButton onClick={handleRefresh} size="small">
            <IconRefresh size={18} />
          </IconButton>
          <IconButton onClick={() => setSettingsOpen(true)} size="small">
            <IconSettings size={18} />
          </IconButton>
        </Stack>
      }
    >
      {/* Pipeline Board */}
      {stages.length > 0 ? (
        <Box 
          sx={{ 
            display: 'flex', 
            gap: 2, 
            overflowX: 'auto', 
            pb: 2,
            minHeight: 500,
            '&::-webkit-scrollbar': { height: 8 },
            '&::-webkit-scrollbar-thumb': { 
              bgcolor: alpha(theme.palette.primary.main, 0.3),
              borderRadius: 4
            }
          }}
        >
          <DragDropContext onDragEnd={handleDragEnd}>
            {stages.map((stage) => (
              <PipelineColumn
                key={stage.id}
                stage={stage}
                onCardClick={handleCardClick}
                onWhatsAppClick={handleWhatsAppClick}
              />
            ))}
          </DragDropContext>
        </Box>
      ) : (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <IconLayoutKanban size={48} style={{ opacity: 0.5, marginBottom: 8 }} />
          <Typography color="textSecondary">
            {pipelines.length === 0 
              ? 'Nenhum pipeline configurado. Crie um pipeline para começar.'
              : 'Nenhum estágio configurado neste pipeline.'}
          </Typography>
          <Button 
            variant="contained" 
            startIcon={<IconSettings size={18} />} 
            onClick={() => setSettingsOpen(true)}
            sx={{ mt: 2 }}
          >
            Configurar Pipeline
          </Button>
        </Box>
      )}

      {/* Opportunity Modal */}
      <OpportunityModal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setSelectedOpportunity(null); }}
        opportunity={selectedOpportunity}
        stages={stages}
        contacts={contacts}
        onSave={handleSaveOpportunity}
        onDelete={handleDeleteOpportunity}
      />

      {/* Settings Modal */}
      <PipelineSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        pipelines={pipelines}
        selectedPipeline={selectedPipeline}
        onSelectPipeline={handleSelectPipeline}
        onPipelinesChanged={handlePipelinesChanged}
      />

      {/* New Ticket Modal for WhatsApp click */}
      <NewTicketModal
        open={newTicketModalOpen}
        onClose={() => { setNewTicketModalOpen(false); setNewTicketContact(null); }}
        initialContact={newTicketContact}
        onCreated={(ticket) => {
          setNewTicketModalOpen(false);
          setNewTicketContact(null);
          if (ticket?.uuid) navigate(`/helpchat/tickets/${ticket.uuid}`);
        }}
      />
    </MainCard>
  );
}
