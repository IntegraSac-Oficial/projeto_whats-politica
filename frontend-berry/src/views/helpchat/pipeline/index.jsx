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
import Autocomplete from '@mui/material/Autocomplete';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemText from '@mui/material/ListItemText';
import ListItemSecondaryAction from '@mui/material/ListItemSecondaryAction';
import Drawer from '@mui/material/Drawer';

// Project imports
import MainCard from 'ui-component/cards/MainCard';
import AnimateButton from 'ui-component/extended/AnimateButton';
import api from 'services/api';
import useConfig from 'hooks/useConfig';

// Icons
import {
  IconRefresh, IconLayoutKanban, IconPlus,
  IconPhone, IconBuilding, IconCalendar, IconSettings,
  IconX, IconEdit, IconTrash, IconCirclePlus, IconBrandWhatsapp,
  IconEye, IconClock, IconTag,
  IconUserPlus
} from '@tabler/icons-react';

// Pipeline components
import StageFormModal from './StageFormModal';
import ContactModal from '../contacts/ContactModal';
import NewTicketModal from '../tickets/NewTicketModal';
import { enqueueSnackbar } from 'notistack';

// ==============================|| CONTACT PREVIEW DRAWER ||============================== //

function ContactPreviewDrawer({ open, onClose, opportunity, stages, onEdit }) {
  const theme = useTheme();
  if (!opportunity) return null;
  const contact = opportunity.contact || {};
  const stage = stages.find(s => s.id === opportunity.stageId);

  return (
    <Drawer anchor="right" open={open} onClose={onClose} PaperProps={{ sx: { width: 360, p: 0 } }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', p: 2, pb: 1 }}>
        <Box>
          <Typography variant="h5">{contact.name || opportunity.title}</Typography>
          <Typography variant="caption" color="text.secondary">
            Estágio atual: {stage?.name || 'N/A'}
          </Typography>
        </Box>
        <Stack direction="row" spacing={0.5} alignItems="center">
          <Button size="small" onClick={() => onEdit(opportunity)}>Editar</Button>
          <IconButton size="small" onClick={onClose}><IconX size={18} /></IconButton>
        </Stack>
      </Box>
      <Divider />

      <Box sx={{ p: 2 }}>
        {/* Stage chip */}
        {stage && (
          <Chip
            label={stage.name}
            size="small"
            sx={{ mb: 2, bgcolor: alpha(stage.color || '#9e9e9e', 0.15), color: stage.color || '#9e9e9e', fontWeight: 600 }}
          />
        )}

        {/* Avatar + Name */}
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
          <Avatar
            src={contact.profilePicUrl || ''}
            sx={{ width: 40, height: 40, bgcolor: theme.palette.primary.main, fontSize: 16 }}
          >
            {(contact.name || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()}
          </Avatar>
          <Typography variant="subtitle1" fontWeight={600}>{contact.name || 'Sem nome'}</Typography>
        </Stack>

        {/* Phone */}
        {contact.number && (
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
            <IconPhone size={16} style={{ color: theme.palette.text.secondary }} />
            <Typography variant="body2">{contact.number}</Typography>
          </Stack>
        )}

        {/* Email */}
        {contact.email && (
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
            <Typography variant="body2" color="text.secondary">✉</Typography>
            <Typography variant="body2">{contact.email}</Typography>
          </Stack>
        )}

        {/* Tags */}
        {contact.tags && contact.tags.length > 0 && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 0.5 }}>TAGS</Typography>
            <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
              {contact.tags.map(tag => (
                <Chip
                  key={tag.id}
                  label={tag.name}
                  size="small"
                  icon={<IconTag size={12} />}
                  sx={{
                    bgcolor: alpha(tag.color || '#2196f3', 0.1),
                    color: tag.color || '#2196f3',
                    borderColor: alpha(tag.color || '#2196f3', 0.3),
                    border: '1px solid',
                    fontSize: '0.75rem'
                  }}
                />
              ))}
            </Stack>
          </Box>
        )}

        {/* Description */}
        {opportunity.description && (
          <Box sx={{ mt: 2 }}>
            <Typography variant="subtitle2" sx={{ mb: 0.5 }}>OBSERVAÇÕES</Typography>
            <Typography variant="body2" color="text.secondary">{opportunity.description}</Typography>
          </Box>
        )}
      </Box>
    </Drawer>
  );
}

ContactPreviewDrawer.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  opportunity: PropTypes.object,
  stages: PropTypes.array.isRequired,
  onEdit: PropTypes.func.isRequired
};


// ==============================|| EDIT CONTACT DIALOG ||============================== //

function EditContactDialog({ open, onClose, opportunity, stages, onSaved }) {
  const [form, setForm] = useState({ name: '', email: '', number: '', stageId: '', tags: '', observations: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (opportunity && open) {
      const contact = opportunity.contact || {};
      const tagNames = (contact.tags || []).map(t => t.name).join(', ');
      setForm({
        name: contact.name || opportunity.title || '',
        email: contact.email || '',
        number: contact.number || '',
        stageId: opportunity.stageId || '',
        tags: tagNames,
        observations: opportunity.description || ''
      });
    }
  }, [opportunity, open]);

  const handleChange = (field) => (e) => setForm(prev => ({ ...prev, [field]: e.target.value }));

  const handleSave = async () => {
    if (!form.name.trim()) {
      enqueueSnackbar('Nome é obrigatório.', { variant: 'error' });
      return;
    }
    setSaving(true);
    try {
      // 1. Update contact info if contact exists
      if (opportunity.contact?.id) {
        await api.put(`/contacts/${opportunity.contact.id}`, {
          name: form.name,
          email: form.email,
          number: form.number
        });

        // Sync tags
        const tagNames = form.tags.split(',').map(t => t.trim()).filter(Boolean);
        if (tagNames.length > 0) {
          try {
            // Get or create tags, then sync
            const { data: allTags } = await api.get('/tags');
            const tagList = Array.isArray(allTags) ? allTags : (allTags?.tags || []);
            const tagsToSync = [];
            for (const tagName of tagNames) {
              let existing = tagList.find(t => t.name.toLowerCase() === tagName.toLowerCase());
              if (!existing) {
                try {
                  const { data: newTag } = await api.post('/tags', { name: tagName, color: '#A4CCCC', kanban: 0 });
                  existing = newTag;
                } catch { continue; }
              }
              if (existing) tagsToSync.push(existing);
            }
            await api.post('/tags/sync', { contactId: opportunity.contact.id, tags: tagsToSync });
          } catch (err) {
            console.error('Error syncing tags:', err);
          }
        }
      }

      // 2. Update opportunity (stage + description)
      const payload = {
        title: form.name,
        description: form.observations,
        stageId: Number(form.stageId),
        contactId: opportunity.contactId,
        pipelineId: opportunity.pipelineId
      };
      await api.put(`/opportunities/${opportunity.id}`, payload);

      // 3. If stage changed, also update via stage endpoint
      if (form.stageId && form.stageId !== opportunity.stageId) {
        try {
          await api.put(`/opportunities/${opportunity.id}/stage`, { stageId: Number(form.stageId) });
        } catch { /* already updated above */ }
      }

      enqueueSnackbar('Contato atualizado com sucesso.', { variant: 'success' });
      onSaved();
      onClose();
    } catch (err) {
      console.error('Error saving:', err);
      enqueueSnackbar(err.response?.data?.message || 'Erro ao salvar.', { variant: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <Typography variant="h4">Editar Contato</Typography>
        <IconButton size="small" onClick={onClose}><IconX size={18} /></IconButton>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField label="Nome Completo *" value={form.name} onChange={handleChange('name')} fullWidth />
          <Stack direction="row" spacing={2}>
            <TextField label="Email" value={form.email} onChange={handleChange('email')} fullWidth />
            <TextField label="Telefone" value={form.number} onChange={handleChange('number')} fullWidth />
          </Stack>
          <FormControl fullWidth>
            <InputLabel>Estágio</InputLabel>
            <Select value={form.stageId} onChange={handleChange('stageId')} label="Estágio">
              {stages.map(s => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField
            label="Tags"
            value={form.tags}
            onChange={handleChange('tags')}
            fullWidth
            helperText="Separe por vírgula"
          />
          <TextField
            label="Observações"
            value={form.observations}
            onChange={handleChange('observations')}
            fullWidth
            multiline
            rows={3}
          />
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button onClick={onClose} disabled={saving}>Cancelar</Button>
        <Button variant="contained" onClick={handleSave} disabled={saving} sx={{ minWidth: 140 }}>
          {saving ? <CircularProgress size={20} /> : 'Salvar Alterações'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

EditContactDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  opportunity: PropTypes.object,
  stages: PropTypes.array.isRequired,
  onSaved: PropTypes.func.isRequired
};


// ==============================|| OPPORTUNITY CARD ||============================== //

function OpportunityCard({ opportunity, index, onPreview, onWhatsAppClick }) {
  const theme = useTheme();
  const { state: { borderRadius } } = useConfig();
  const isDark = theme.palette.mode === 'dark';
  const contact = opportunity.contact || {};
  const initials = (contact.name || '?').split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
  const tags = contact.tags || [];

  return (
    <Draggable draggableId={String(opportunity.id)} index={index}>
      {(provided, snapshot) => (
        <Box
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          sx={{
            userSelect: 'none',
            m: '0 0 8px 0',
            p: 1.5,
            border: '1px solid',
            borderRadius: `${borderRadius}px`,
            bgcolor: isDark ? 'dark.800' : 'background.paper',
            borderColor: isDark ? 'dark.light' : alpha(theme.palette.grey[300], 0.8),
            transition: 'all 0.2s ease',
            '&:hover': { borderColor: 'primary.main', boxShadow: theme.shadows[2] },
            ...(snapshot.isDragging && {
              bgcolor: isDark ? alpha(theme.palette.primary.dark, 0.3) : alpha(theme.palette.primary.light, 0.1),
              boxShadow: theme.shadows[4]
            }),
            ...provided.draggableProps.style
          }}
        >
          <Stack spacing={1}>
            {/* Header: Avatar + Name + Eye icon */}
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Stack direction="row" spacing={1} alignItems="center" sx={{ flex: 1, minWidth: 0 }}>
                <Avatar
                  src={contact.profilePicUrl || ''}
                  sx={{ width: 36, height: 36, bgcolor: theme.palette.primary.main, fontSize: 14, flexShrink: 0 }}
                >
                  {initials}
                </Avatar>
                <Typography variant="subtitle2" noWrap sx={{ flex: 1 }}>
                  {contact.name || opportunity.title || 'Sem nome'}
                </Typography>
              </Stack>
              <IconButton
                size="small"
                onClick={(e) => { e.stopPropagation(); onPreview(opportunity); }}
                sx={{ opacity: 0.5, '&:hover': { opacity: 1 } }}
              >
                <IconEye size={16} />
              </IconButton>
            </Stack>

            {/* Phone */}
            {contact.number && (
              <Stack
                direction="row"
                spacing={0.5}
                alignItems="center"
                onClick={(e) => { e.stopPropagation(); onWhatsAppClick?.(opportunity); }}
                sx={{ cursor: 'pointer', borderRadius: 1, px: 0.5, mx: -0.5, '&:hover': { bgcolor: alpha(theme.palette.success.main, 0.08) } }}
              >
                <IconPhone size={14} style={{ color: theme.palette.text.secondary }} />
                <Typography variant="caption" color="text.secondary">{contact.number}</Typography>
              </Stack>
            )}

            {/* Tags */}
            {tags.length > 0 && (
              <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                {tags.slice(0, 3).map(tag => (
                  <Chip
                    key={tag.id}
                    label={tag.name}
                    size="small"
                    icon={<IconTag size={10} />}
                    sx={{
                      height: 22,
                      fontSize: '0.7rem',
                      bgcolor: alpha(tag.color || '#2196f3', 0.08),
                      color: tag.color || '#2196f3',
                      '& .MuiChip-icon': { color: tag.color || '#2196f3' }
                    }}
                  />
                ))}
                {tags.length > 3 && (
                  <Chip label={`+${tags.length - 3}`} size="small" sx={{ height: 22, fontSize: '0.7rem' }} />
                )}
              </Stack>
            )}

            {/* Last contact */}
            <Divider sx={{ my: 0.5 }} />
            <Stack direction="row" spacing={0.5} alignItems="center">
              <IconClock size={12} style={{ color: theme.palette.text.disabled }} />
              <Typography variant="caption" color="text.disabled">
                Último contato: Nunca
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
  onPreview: PropTypes.func.isRequired,
  onWhatsAppClick: PropTypes.func
};


// ==============================|| PIPELINE COLUMN ||============================== //

function PipelineColumn({ stage, onPreview, onWhatsAppClick }) {
  const theme = useTheme();
  const { state: { borderRadius } } = useConfig();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Box sx={{ minWidth: 280, maxWidth: 280, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Droppable droppableId={String(stage.id)}>
        {(provided, snapshot) => (
          <Box
            ref={provided.innerRef}
            {...provided.droppableProps}
            sx={{
              flex: 1, p: 1.5,
              borderRadius: `${borderRadius}px`,
              border: '1px solid',
              borderColor: snapshot.isDraggingOver ? theme.palette.primary.main : alpha(stage.color || theme.palette.grey[400], 0.3),
              bgcolor: snapshot.isDraggingOver
                ? alpha(theme.palette.primary.light, isDark ? 0.05 : 0.1)
                : isDark ? alpha(stage.color || theme.palette.grey[700], 0.08) : alpha(stage.color || theme.palette.grey[100], 0.1),
              transition: 'all 0.2s ease',
              display: 'flex', flexDirection: 'column', minHeight: 400
            }}
          >
            {/* Column Header */}
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5, pb: 1, borderBottom: `2px solid ${stage.color || theme.palette.grey[400]}` }}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Box sx={{ width: 12, height: 12, borderRadius: '50%', bgcolor: stage.color || theme.palette.grey[400] }} />
                <Typography variant="subtitle1" fontWeight={600}>{stage.name}</Typography>
              </Stack>
              <Chip label={(stage.opportunities || []).length} size="small" sx={{ height: 22, minWidth: 26, bgcolor: 'background.paper' }} />
            </Stack>

            {/* Cards */}
            <Box sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
              {(stage.opportunities || []).map((opportunity, index) => (
                <OpportunityCard
                  key={opportunity.id}
                  opportunity={opportunity}
                  index={index}
                  onPreview={onPreview}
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
  onPreview: PropTypes.func.isRequired,
  onWhatsAppClick: PropTypes.func
};


// ==============================|| OPPORTUNITY MODAL (CREATE) ||============================== //


// ==============================|| CREATE CONTACT DRAWER (PIPELINE) ||============================== //

function CreateContactDrawer({ open, onClose, stages, selectedPipeline, onCreated }) {
  const theme = useTheme();
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '', number: '', email: '', cpf: '',
    stageId: '', category: 'Eleitor',
    cep: '', state: '', city: '', street: '', addressNumber: '', neighborhood: '',
    observations: ''
  });

  useEffect(() => {
    if (open) setForm(f => ({ ...f, stageId: stages[0]?.id || '', name: '', number: '', email: '', cpf: '', category: 'Eleitor', cep: '', state: '', city: '', street: '', addressNumber: '', neighborhood: '', observations: '' }));
  }, [open, stages]);

  const handleCepBlur = async () => {
    const cep = (form.cep || '').replace(/\D/g, '');
    if (cep.length !== 8) return;
    try {
      const resp = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
      const data = await resp.json();
      if (!data.erro) setForm(f => ({ ...f, street: data.logradouro || f.street, neighborhood: data.bairro || f.neighborhood, city: data.localidade || f.city, state: data.uf || f.state }));
    } catch {}
  };

  const handleSave = async () => {
    if (!form.name.trim() || !form.number.trim()) return;
    setSaving(true);
    try {
      const { data: contact } = await api.post('/contacts', {
        name: form.name, number: form.number.replace(/\D/g, ''), email: form.email, cpf: form.cpf,
        cep: form.cep, street: form.street, addressNumber: form.addressNumber,
        neighborhood: form.neighborhood, city: form.city, state: form.state, observations: form.observations
      });
      onCreated(contact);
      onClose();
    } catch (err) {
      const msg = err?.response?.data?.error || err?.response?.data?.message || 'Erro ao criar contato';
      enqueueSnackbar(msg, { variant: 'error' });
    } finally { setSaving(false); }
  };

  const set = (field) => (e) => setForm(f => ({ ...f, [field]: e.target.value }));

  return (
    <Drawer anchor="right" open={open} onClose={onClose} sx={{ zIndex: 1400 }} PaperProps={{ sx: { width: { xs: '100%', sm: 420 }, p: 3 } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Box>
          <Typography variant="h4" fontWeight={700}>Novo Contato</Typography>
          <Typography variant="body2" color="textSecondary">Cadastre um novo contato na base e defina sua posição no pipeline.</Typography>
        </Box>
        <IconButton onClick={onClose}><IconX size={20} /></IconButton>
      </Stack>
      <Divider sx={{ mb: 2.5 }} />
      <Stack spacing={2.5} sx={{ overflowY: 'auto', flex: 1, pb: 2 }}>
        <Typography variant="subtitle2" fontWeight={700}>Informações Pessoais</Typography>
        <TextField label="Nome Completo *" value={form.name} onChange={set('name')} size="small" fullWidth />
        <Stack direction="row" spacing={1.5}>
          <TextField label="Email" value={form.email} onChange={set('email')} size="small" fullWidth />
          <TextField label="Telefone *" value={form.number} onChange={set('number')} size="small" fullWidth placeholder="(11) 98765-4321" />
        </Stack>
        <TextField label="CPF" value={form.cpf} onChange={set('cpf')} size="small" fullWidth placeholder="000.000.000-00" />

        <Divider />
        <Typography variant="subtitle2" fontWeight={700}>📍 Endereço</Typography>
        <Stack direction="row" spacing={1.5}>
          <TextField label="CEP" value={form.cep} onChange={set('cep')} onBlur={handleCepBlur} size="small" sx={{ width: 140 }} />
          <TextField label="UF" value={form.state} onChange={set('state')} size="small" sx={{ width: 80 }} />
          <TextField label="Cidade" value={form.city} onChange={set('city')} size="small" fullWidth />
        </Stack>
        <Stack direction="row" spacing={1.5}>
          <TextField label="Logradouro" value={form.street} onChange={set('street')} size="small" fullWidth />
          <TextField label="Número" value={form.addressNumber} onChange={set('addressNumber')} size="small" sx={{ width: 100 }} />
        </Stack>
        <TextField label="Bairro" value={form.neighborhood} onChange={set('neighborhood')} size="small" fullWidth />

        <Divider />
        <TextField label="Observações" value={form.observations} onChange={set('observations')} size="small" fullWidth multiline rows={3} />
      </Stack>
      <Divider sx={{ my: 2 }} />
      <Stack direction="row" spacing={2} justifyContent="flex-end">
        <Button onClick={onClose} disabled={saving}>Cancelar</Button>
        <Button variant="contained" onClick={handleSave} disabled={saving || !form.name.trim() || !form.number.trim()}
          startIcon={saving ? <CircularProgress size={16} /> : <IconUserPlus size={16} />}>
          {saving ? 'Salvando...' : 'Salvar Contato'}
        </Button>
      </Stack>
    </Drawer>
  );
}

const OpportunityModal = ({ open, onClose, stages, onSave, selectedPipeline }) => {
  const [formData, setFormData] = useState({ title: '', description: '', contactId: '', stageId: '' });
  const [contactSearch, setContactSearch] = useState('');
  const [contactOptions, setContactOptions] = useState([]);
  const [selectedContact, setSelectedContact] = useState(null);
  const [loadingContacts, setLoadingContacts] = useState(false);
  const [createDrawerOpen, setCreateDrawerOpen] = useState(false);

  useEffect(() => {
    if (open) {
      setFormData({ title: '', description: '', contactId: '', stageId: stages[0]?.id || '' });
      setSelectedContact(null);
      setContactOptions([]);
      setContactSearch('');
    }
  }, [open, stages]);

  useEffect(() => {
    if (!open || contactSearch.length < 2) {
      setContactOptions(selectedContact ? [selectedContact] : []);
      return;
    }
    const timer = setTimeout(async () => {
      setLoadingContacts(true);
      try {
        const { data } = await api.get('/contacts', { params: { searchParam: contactSearch, pageNumber: 1 } });
        const results = data?.contacts || [];
        if (selectedContact && !results.some(c => c.id === selectedContact.id)) results.unshift(selectedContact);
        setContactOptions(results);
      } catch { /* ignore */ }
      finally { setLoadingContacts(false); }
    }, 300);
    return () => clearTimeout(timer);
  }, [contactSearch, open, selectedContact]);

  const handleSubmit = () => onSave(formData);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Novo Contato</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ mt: 1 }}>
          <TextField label="Título" value={formData.title} onChange={(e) => setFormData(p => ({ ...p, title: e.target.value }))} fullWidth />
          <Autocomplete
            options={contactOptions}
            getOptionLabel={(o) => o.name || o.number || ''}
            filterOptions={(x) => x}
            value={selectedContact}
            onChange={(_, v) => { setSelectedContact(v); setFormData(p => ({ ...p, contactId: v?.id || '' })); }}
            onInputChange={(_, v) => setContactSearch(v)}
            loading={loadingContacts}
            isOptionEqualToValue={(a, b) => a.id === b.id}
            renderInput={(params) => (
              <TextField {...params} label="Contato" placeholder="Digite para buscar..." InputProps={{ ...params.InputProps, endAdornment: <>{loadingContacts && <CircularProgress size={20} />}{params.InputProps.endAdornment}</> }} />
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
              contactSearch.length < 2 ? 'Digite pelo menos 2 caracteres' : (
                <Stack spacing={1} alignItems="center">
                  <Typography variant="body2" color="textSecondary">Nenhum contato encontrado</Typography>
                  <Button size="small" startIcon={<IconPlus size={16} />} onClick={() => setCreateDrawerOpen(true)}>Criar contato</Button>
                </Stack>
              )
            }
          />
          <Button variant="outlined" size="small" startIcon={<IconUserPlus size={16} />} onClick={() => setCreateDrawerOpen(true)} sx={{ whiteSpace: 'nowrap', minWidth: 'auto' }}>Criar Contato</Button>
          <FormControl fullWidth>
            <InputLabel>Estágio</InputLabel>
            <Select value={formData.stageId} onChange={(e) => setFormData(p => ({ ...p, stageId: e.target.value }))} label="Estágio">
              {stages.map(s => <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>)}
            </Select>
          </FormControl>
          <TextField label="Descrição" value={formData.description} onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))} fullWidth multiline rows={3} />
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button onClick={handleSubmit} variant="contained" disabled={!formData.title || !formData.contactId || !formData.stageId}>Criar</Button>
      </DialogActions>
      <CreateContactDrawer open={createDrawerOpen} onClose={() => setCreateDrawerOpen(false)} stages={stages} selectedPipeline={selectedPipeline} onCreated={(c) => { if (c?.id) { setSelectedContact(c); setContactOptions([c]); setFormData(p => ({ ...p, contactId: c.id, title: p.title || c.name })); } setCreateDrawerOpen(false); }} />
    </Dialog>
  );
};

OpportunityModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  stages: PropTypes.array.isRequired,
  onSave: PropTypes.func.isRequired
};


// ==============================|| PIPELINE SETTINGS MODAL ||============================== //

const PipelineSettingsModal = ({ open, onClose, pipelines, selectedPipeline, onSelectPipeline, onPipelinesChanged }) => {
  const theme = useTheme();
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(false);
  const [stages, setStages] = useState([]);
  const [stageModalOpen, setStageModalOpen] = useState(false);
  const [selectedStage, setSelectedStage] = useState(null);
  const [formData, setFormData] = useState({ name: '', description: '', color: '#3F51B5', type: 'political' });
  const [newPipelineName, setNewPipelineName] = useState('');
  const [newPipelineType, setNewPipelineType] = useState('political');
  const editingPipeline = pipelines.find(p => p.id === selectedPipeline?.id) || null;

  useEffect(() => {
    if (open && editingPipeline) {
      setFormData({ name: editingPipeline.name || '', description: editingPipeline.description || '', color: editingPipeline.color || '#3F51B5', type: editingPipeline.type || 'custom' });
      fetchStages();
    }
    if (open) setTabValue(0);
  }, [open, editingPipeline?.id]);

  const fetchStages = async () => {
    if (!editingPipeline) return;
    try { const { data } = await api.get(`/pipelines/${editingPipeline.id}/stages`); setStages(Array.isArray(data) ? data : []); } catch { /* ignore */ }
  };

  const handleSavePipeline = async () => {
    if (!formData.name.trim()) { enqueueSnackbar('Preencha o nome.', { variant: 'error' }); return; }
    setLoading(true);
    try {
      await api.put(`/pipelines/${editingPipeline.id}`, { name: formData.name.trim(), description: formData.description?.trim() || '', color: formData.color, type: formData.type });
      enqueueSnackbar('Pipeline atualizado.', { variant: 'success' });
      if (onPipelinesChanged) onPipelinesChanged();
    } catch (err) { enqueueSnackbar(err.response?.data?.message || 'Erro ao salvar.', { variant: 'error' }); }
    finally { setLoading(false); }
  };

  const handleDeletePipeline = async () => {
    if (!editingPipeline || !window.confirm(`Excluir "${editingPipeline.name}"?`)) return;
    setLoading(true);
    try { await api.delete(`/pipelines/${editingPipeline.id}`); enqueueSnackbar('Pipeline excluído.', { variant: 'success' }); if (onPipelinesChanged) onPipelinesChanged(); onClose(); }
    catch (err) { enqueueSnackbar(err.response?.data?.message || 'Erro.', { variant: 'error' }); }
    finally { setLoading(false); }
  };

  const handleCreatePipeline = async () => {
    if (!newPipelineName.trim()) return;
    setLoading(true);
    try { const { data } = await api.post('/pipelines', { name: newPipelineName.trim(), type: newPipelineType }); enqueueSnackbar('Pipeline criado.', { variant: 'success' }); setNewPipelineName(''); if (onPipelinesChanged) onPipelinesChanged(data); }
    catch (err) { enqueueSnackbar(err.response?.data?.message || 'Erro.', { variant: 'error' }); }
    finally { setLoading(false); }
  };

  const handleDeleteStage = async (stageId) => {
    if (!window.confirm('Excluir este estágio?')) return;
    try { await api.delete(`/stages/${stageId}`); enqueueSnackbar('Estágio excluído.', { variant: 'success' }); fetchStages(); if (onPipelinesChanged) onPipelinesChanged(); }
    catch { enqueueSnackbar('Erro ao excluir.', { variant: 'error' }); }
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
            <FormControl fullWidth>
              <InputLabel>Pipeline Ativo</InputLabel>
              <Select value={selectedPipeline?.id || ''} onChange={(e) => onSelectPipeline(e.target.value)} label="Pipeline Ativo">
                {pipelines.map(p => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}
              </Select>
            </FormControl>
            <Stack direction="row" spacing={1} alignItems="center">
              <TextField label="Novo Pipeline" value={newPipelineName} onChange={(e) => setNewPipelineName(e.target.value)} fullWidth size="small" onKeyDown={(e) => e.key === 'Enter' && handleCreatePipeline()} />
              <FormControl size="small" sx={{ minWidth: 130 }}>
                <InputLabel>Tipo</InputLabel>
                <Select value={newPipelineType} onChange={(e) => setNewPipelineType(e.target.value)} label="Tipo">
                  <MenuItem value="political">Político</MenuItem>
                  <MenuItem value="custom">Geral</MenuItem>
                  <MenuItem value="support">Suporte</MenuItem>
                </Select>
              </FormControl>
              <Button variant="contained" onClick={handleCreatePipeline} disabled={!newPipelineName.trim() || loading} startIcon={<IconPlus size={16} />}>Criar</Button>
            </Stack>
            <Divider />
            {editingPipeline && (
              <>
                <Tabs value={tabValue} onChange={(_, v) => setTabValue(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
                  <Tab label="Informações" />
                  <Tab label="Estágios" />
                </Tabs>
                {tabValue === 0 && (
                  <Stack spacing={2}>
                    <TextField label="Nome" value={formData.name} onChange={(e) => setFormData(p => ({ ...p, name: e.target.value }))} fullWidth />
                    <TextField label="Descrição" value={formData.description} onChange={(e) => setFormData(p => ({ ...p, description: e.target.value }))} fullWidth multiline rows={2} />
                    <Stack direction="row" spacing={2}>
                      <TextField label="Cor" type="color" value={formData.color} onChange={(e) => setFormData(p => ({ ...p, color: e.target.value }))} fullWidth sx={{ '& input': { height: 40, cursor: 'pointer' } }} />
                      <FormControl fullWidth>
                        <InputLabel>Tipo</InputLabel>
                        <Select value={formData.type} onChange={(e) => setFormData(p => ({ ...p, type: e.target.value }))} label="Tipo">
                          <MenuItem value="custom">Geral</MenuItem>
                          <MenuItem value="political">Político</MenuItem>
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
                      <Button variant="contained" size="small" startIcon={<IconCirclePlus size={16} />} onClick={() => { setSelectedStage(null); setStageModalOpen(true); }}>Adicionar Estágio</Button>
                    </Stack>
                    <List sx={{ maxHeight: 350, overflowY: 'auto' }}>
                      {stages.map((stage) => (
                        <ListItem key={stage.id} sx={{ borderRadius: 2, mb: 1, border: '1px solid', borderColor: 'divider', bgcolor: alpha(stage.color || theme.palette.grey[200], 0.08) }}>
                          <Box sx={{ width: 20, height: 20, borderRadius: '50%', bgcolor: stage.color || '#ccc', mr: 1.5, flexShrink: 0 }} />
                          <ListItemText primary={stage.name} secondary={stage.description || 'Sem descrição'} />
                          <ListItemSecondaryAction>
                            <IconButton size="small" onClick={() => { setSelectedStage(stage); setStageModalOpen(true); }}><IconEdit size={18} /></IconButton>
                            <IconButton size="small" onClick={() => handleDeleteStage(stage.id)} color="error"><IconTrash size={18} /></IconButton>
                          </ListItemSecondaryAction>
                        </ListItem>
                      ))}
                      {stages.length === 0 && <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>Nenhum estágio cadastrado.</Typography>}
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
              <Button color="error" variant="outlined" startIcon={<IconTrash size={16} />} onClick={handleDeletePipeline} disabled={loading}>Excluir Pipeline</Button>
            )}
          </Box>
          <Stack direction="row" spacing={1}>
            <Button onClick={onClose} disabled={loading}>Fechar</Button>
            {editingPipeline && tabValue === 0 && (
              <Button variant="contained" onClick={handleSavePipeline} disabled={loading}>{loading ? <CircularProgress size={20} /> : 'Salvar'}</Button>
            )}
          </Stack>
        </DialogActions>
      </Dialog>
      {stageModalOpen && (
        <StageFormModal open={stageModalOpen} onClose={() => { setStageModalOpen(false); setSelectedStage(null); }} stage={selectedStage} pipelineId={editingPipeline?.id}
          onSave={() => { setStageModalOpen(false); setSelectedStage(null); fetchStages(); if (onPipelinesChanged) onPipelinesChanged(); }} />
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
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [accessDenied, setAccessDenied] = useState(false);
  const [pipelines, setPipelines] = useState([]);
  const [selectedPipeline, setSelectedPipeline] = useState(null);
  const [stages, setStages] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [newTicketModalOpen, setNewTicketModalOpen] = useState(false);
  const [newTicketContact, setNewTicketContact] = useState(null);

  // Preview drawer state
  const [previewOpen, setPreviewOpen] = useState(false);
  const [previewOpportunity, setPreviewOpportunity] = useState(null);

  // Edit dialog state
  const [editOpen, setEditOpen] = useState(false);
  const [editOpportunity, setEditOpportunity] = useState(null);

  const fetchPipelines = useCallback(async () => {
    try {
      const { data } = await api.get('/pipelines');
      const list = Array.isArray(data?.records) ? data.records : (Array.isArray(data) ? data : []);
      setPipelines(list);
      if (list.length > 0 && !selectedPipeline) setSelectedPipeline(list[0]);
      return list;
    } catch (err) {
      if (err.response?.status === 403) { setError('Sem permissão para acessar o Pipeline.'); setAccessDenied(true); setLoading(false); }
      setPipelines([]);
      return [];
    }
  }, [selectedPipeline]);

  const fetchStages = useCallback(async (pipelineId) => {
    if (!pipelineId) { setLoading(false); return; }
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get(`/pipelines/${pipelineId}/stages`);
      const stagesList = Array.isArray(data) ? data : (Array.isArray(data?.records) ? data.records : []);
      let opportunities = [];
      try {
        const { data: oppsData } = await api.get('/opportunities', { params: { pipelineId, orderBy: 'position', order: 'ASC' } });
        opportunities = Array.isArray(oppsData?.records) ? oppsData.records : (Array.isArray(oppsData) ? oppsData : []);
      } catch { /* ignore */ }
      setStages(stagesList.map(stage => ({ ...stage, opportunities: opportunities.filter(o => o.stageId === stage.id) })));
    } catch { setError('Erro ao carregar estágios'); setStages([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const load = async () => {
      const list = await fetchPipelines();
      if (list.length > 0) await fetchStages(list[0].id);
      else setLoading(false);
    };
    load();
  }, []);

  useEffect(() => { if (selectedPipeline?.id) fetchStages(selectedPipeline.id); }, [selectedPipeline, fetchStages]);

  // Drag end
  const handleDragEnd = async (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;
    const oppId = parseInt(draggableId, 10);
    const sameStage = source.droppableId === destination.droppableId;

    if (sameStage) {
      // Reorder within the same stage
      const stageId = parseInt(source.droppableId, 10);
      // Optimistic update
      const prevStages = stages;
      const movedOpp = stages.flatMap(s => s.opportunities || []).find(o => o.id === oppId);
      setStages(prev => prev.map(stage => {
        if (String(stage.id) !== source.droppableId) return stage;
        const opps = [...(stage.opportunities || [])];
        const [moved] = opps.splice(source.index, 1);
        if (moved) opps.splice(destination.index, 0, moved);
        return { ...stage, opportunities: opps };
      }));
      try {
        await api.put(`/opportunities/${oppId}/reorder`, {
          position: destination.index,
          stageId,
          updatedAt: movedOpp?.updatedAt
        });
      } catch (err) {
        if (err.response?.status === 409) {
          enqueueSnackbar('Outro operador moveu esta oportunidade. Atualizando dados...', { variant: 'warning' });
          fetchStages(selectedPipeline.id);
        } else {
          enqueueSnackbar('Erro ao reordenar oportunidade. Revertendo alteração.', { variant: 'error' });
          setStages(prevStages);
        }
      }
    } else {
      // Move between stages
      const newStageId = parseInt(destination.droppableId, 10);
      // Optimistic update
      const movedOpp = stages.flatMap(s => s.opportunities || []).find(o => o.id === oppId);
      setStages(prev => prev.map(stage => {
        const opps = [...(stage.opportunities || [])];
        if (String(stage.id) === source.droppableId) { const idx = opps.findIndex(o => o.id === oppId); if (idx !== -1) opps.splice(idx, 1); }
        if (String(stage.id) === destination.droppableId) {
          const moved = stages.flatMap(s => s.opportunities || []).find(o => o.id === oppId);
          if (moved) opps.splice(destination.index, 0, { ...moved, stageId: newStageId });
        }
        return { ...stage, opportunities: opps };
      }));
      try {
        await api.put(`/opportunities/${oppId}/stage`, {
          stageId: newStageId,
          updatedAt: movedOpp?.updatedAt
        });
      }
      catch (err) {
        if (err.response?.status === 409) {
          enqueueSnackbar('Outro operador moveu esta oportunidade. Atualizando dados...', { variant: 'warning' });
        } else {
          enqueueSnackbar('Erro ao mover oportunidade. Revertendo alteração.', { variant: 'error' });
        }
        fetchStages(selectedPipeline.id);
      }
    }
  };

  // Preview (eye icon)
  const handlePreview = (opp) => { setPreviewOpportunity(opp); setPreviewOpen(true); };

  // Edit from preview
  const handleEditFromPreview = (opp) => { setPreviewOpen(false); setEditOpportunity(opp); setEditOpen(true); };

  // WhatsApp click
  const handleWhatsAppClick = async (opp) => {
    if (!opp.contact?.id) return;
    try {
      const { data } = await api.get('/tickets', { params: { searchParam: '', pageNumber: 1, status: 'open', contactId: opp.contact.id } });
      const tickets = data?.tickets || [];
      const openTicket = tickets.find(t => t.contactId === opp.contact.id && (t.status === 'open' || t.status === 'pending'));
      if (openTicket?.uuid) navigate(`/helpchat/tickets/${openTicket.uuid}`);
      else { setNewTicketContact(opp.contact); setNewTicketModalOpen(true); }
    } catch { setNewTicketContact(opp.contact); setNewTicketModalOpen(true); }
  };

  // Save new opportunity
  const handleSaveOpportunity = async (formData) => {
    try {
      await api.post('/opportunities', { title: formData.title, description: formData.description, contactId: Number(formData.contactId), stageId: Number(formData.stageId), pipelineId: selectedPipeline.id });
      fetchStages(selectedPipeline.id);
      setModalOpen(false);
    } catch (err) { console.error('Error saving:', err); }
  };

  const handleSelectPipeline = (id) => { const p = pipelines.find(x => x.id === id); if (p) setSelectedPipeline(p); };
  const handlePipelinesChanged = async (newP) => { const list = await fetchPipelines(); if (newP) setSelectedPipeline(newP); else if (selectedPipeline?.id) fetchStages(selectedPipeline.id); };
  const handleRefresh = () => { if (selectedPipeline?.id) fetchStages(selectedPipeline.id); };

  const totalOpportunities = useMemo(() => stages.reduce((s, st) => s + (st.opportunities?.length || 0), 0), [stages]);


  if (loading && stages.length === 0) {
    return (<MainCard title="Pipeline de Conquista"><Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box></MainCard>);
  }

  if (error) {
    return (
      <MainCard title="Pipeline de Conquista">
        <Alert severity={accessDenied ? 'warning' : 'error'} sx={{ mb: 2 }}>{error}</Alert>
        {!accessDenied && <Box sx={{ textAlign: 'center' }}><Button variant="outlined" startIcon={<IconRefresh />} onClick={handleRefresh}>Tentar Novamente</Button></Box>}
      </MainCard>
    );
  }

  return (
    <MainCard
      title={
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ flexWrap: 'nowrap' }}>
          <IconLayoutKanban />
          <Box>
            <Typography variant="h3" sx={{ whiteSpace: 'nowrap' }}>Pipeline de Conquista</Typography>
            <Typography variant="body2" color="text.secondary">Gerencie a jornada dos seus contatos através dos estágios do pipeline</Typography>
          </Box>
          <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>{totalOpportunities} oportunidades</Typography>
        </Stack>
      }
      secondary={
        <Stack direction="row" spacing={1} alignItems="center">
          <Select value={selectedPipeline?.id || ''} onChange={(e) => handleSelectPipeline(e.target.value)} size="small" displayEmpty sx={{ minWidth: 150, height: 32, borderRadius: `${borderRadius}px`, '& .MuiSelect-select': { py: 0.5 } }}>
            {pipelines.map(p => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}
          </Select>
          <AnimateButton>
            <Button variant="contained" color="secondary" startIcon={<IconPlus size={18} />} onClick={() => setModalOpen(true)} size="small" sx={{ borderRadius: `${borderRadius}px`, whiteSpace: 'nowrap' }}>Novo Contato</Button>
          </AnimateButton>
          <IconButton onClick={handleRefresh} size="small"><IconRefresh size={18} /></IconButton>
          <IconButton onClick={() => setSettingsOpen(true)} size="small"><IconSettings size={18} /></IconButton>
        </Stack>
      }
    >
      {stages.length > 0 ? (
        <Box sx={{ display: 'flex', gap: 2, overflowX: 'auto', pb: 2, minHeight: 500, '&::-webkit-scrollbar': { height: 8 }, '&::-webkit-scrollbar-thumb': { bgcolor: alpha(theme.palette.primary.main, 0.3), borderRadius: 4 } }}>
          <DragDropContext onDragEnd={handleDragEnd}>
            {stages.map((stage) => (
              <PipelineColumn key={stage.id} stage={stage} onPreview={handlePreview} onWhatsAppClick={handleWhatsAppClick} />
            ))}
          </DragDropContext>
        </Box>
      ) : (
        <Box sx={{ textAlign: 'center', py: 4 }}>
          <IconLayoutKanban size={48} style={{ opacity: 0.5, marginBottom: 8 }} />
          <Typography color="textSecondary">{pipelines.length === 0 ? 'Nenhum pipeline configurado.' : 'Nenhum estágio configurado.'}</Typography>
          <Button variant="contained" startIcon={<IconSettings size={18} />} onClick={() => setSettingsOpen(true)} sx={{ mt: 2 }}>Configurar Pipeline</Button>
        </Box>
      )}

      {/* Create Opportunity Modal */}
      <OpportunityModal open={modalOpen} onClose={() => setModalOpen(false)} stages={stages} onSave={handleSaveOpportunity} selectedPipeline={selectedPipeline} />

      {/* Settings Modal */}
      <PipelineSettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} pipelines={pipelines} selectedPipeline={selectedPipeline} onSelectPipeline={handleSelectPipeline} onPipelinesChanged={handlePipelinesChanged} />

      {/* Contact Preview Drawer */}
      <ContactPreviewDrawer open={previewOpen} onClose={() => setPreviewOpen(false)} opportunity={previewOpportunity} stages={stages} onEdit={handleEditFromPreview} />

      {/* Edit Contact Dialog */}
      <EditContactDialog open={editOpen} onClose={() => { setEditOpen(false); setEditOpportunity(null); }} opportunity={editOpportunity} stages={stages} onSaved={() => fetchStages(selectedPipeline?.id)} />

      {/* New Ticket Modal */}
      <NewTicketModal open={newTicketModalOpen} onClose={() => { setNewTicketModalOpen(false); setNewTicketContact(null); }} initialContact={newTicketContact}
        onCreated={(ticket) => { setNewTicketModalOpen(false); setNewTicketContact(null); if (ticket?.uuid) navigate(`/helpchat/tickets/${ticket.uuid}`); }} />
    </MainCard>
  );
}
