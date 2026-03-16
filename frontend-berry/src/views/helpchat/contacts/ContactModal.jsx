import PropTypes from 'prop-types';
import { useEffect, useState, useRef, cloneElement } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import CardContent from '@mui/material/CardContent';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import InputLabel from '@mui/material/InputLabel';
import Modal from '@mui/material/Modal';
import OutlinedInput from '@mui/material/OutlinedInput';
import Typography from '@mui/material/Typography';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';
import Chip from '@mui/material/Chip';
import Autocomplete from '@mui/material/Autocomplete';
import TextField from '@mui/material/TextField';
import useScrollTrigger from '@mui/material/useScrollTrigger';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import { gridSpacing } from 'store/constant';
import api from 'services/api';

// assets
import { IconX, IconUser, IconPhone, IconMail, IconUpload, IconPlus, IconTrash } from '@tabler/icons-react';

// ==============================|| ELEVATION SCROLL ||============================== //

function ElevationScroll({ children, window }) {
  const trigger = useScrollTrigger({ disableHysteresis: true, threshold: 230, target: window || undefined });
  return cloneElement(children, {
    style: { position: trigger ? 'fixed' : 'relative', top: trigger ? 83 : 0, width: trigger ? 318 : '100%' }
  });
}

// ==============================|| CONTACT MODAL/EDIT ||============================== //

export default function ContactModal({ open, contact, inline, onClose, onSave, onCancel, ...others }) {
  const theme = useTheme();
  const isMounted = useRef(true);

  const [formData, setFormData] = useState({ name: '', number: '', email: '', extraInfo: [], disableBot: false });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [availableTags, setAvailableTags] = useState([]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [walletUsers, setWalletUsers] = useState([]);
  const [selectedWalletUser, setSelectedWalletUser] = useState(null);

  useEffect(() => { return () => { isMounted.current = false; }; }, []);

  // Fetch full contact data from API when modal opens
  useEffect(() => {
    if (!open && !inline) return;

    const fetchFullContact = async () => {
      if (contact?.id) {
        try {
          setLoading(true);
          const { data } = await api.get(`/contacts/${contact.id}`);
          if (isMounted.current) {
            setFormData({
              id: data.id,
              name: data.name || '',
              number: data.number || '',
              email: data.email || '',
              extraInfo: data.extraInfo || [],
              disableBot: data.disableBot || false
            });
            setSelectedTags(data.tags || []);
            // Load wallet user
            if (data.wallets?.length > 0) {
              setSelectedWalletUser(data.wallets[0]);
            } else {
              setSelectedWalletUser(null);
            }
          }
        } catch (err) {
          console.error('Error fetching contact:', err);
          // Fallback to passed contact data
          if (isMounted.current) {
            setFormData({
              id: contact.id,
              name: contact.name || '',
              number: contact.number || '',
              email: contact.email || '',
              extraInfo: contact.extraInfo || [],
              disableBot: contact.disableBot || false
            });
          }
        } finally {
          if (isMounted.current) setLoading(false);
        }
      } else {
        setFormData({ name: '', number: '', email: '', extraInfo: [], disableBot: false });
        setSelectedTags([]);
        setSelectedWalletUser(null);
      }
      setErrors({});
    };

    fetchFullContact();
  }, [contact?.id, open, inline]);

  // Fetch available tags
  useEffect(() => {
    if (!open && !inline) return;
    const fetchTags = async () => {
      try {
        const { data } = await api.get('/tags');
        setAvailableTags(Array.isArray(data) ? data : (data?.tags || []));
      } catch { setAvailableTags([]); }
    };
    fetchTags();
  }, [open, inline]);

  // Fetch users for wallet
  useEffect(() => {
    if (!open && !inline) return;
    if (!contact?.id) return;
    const fetchUsers = async () => {
      try {
        const { data } = await api.get('/users');
        setWalletUsers(Array.isArray(data) ? data : (data?.users || []));
      } catch { setWalletUsers([]); }
    };
    fetchUsers();
  }, [open, inline, contact?.id]);

  const handleChange = (field) => (event) => {
    setFormData(prev => ({ ...prev, [field]: event.target.value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: null }));
  };

  const handleExtraInfoChange = (index, field) => (event) => {
    const newExtraInfo = [...formData.extraInfo];
    newExtraInfo[index] = { ...newExtraInfo[index], [field]: event.target.value };
    setFormData(prev => ({ ...prev, extraInfo: newExtraInfo }));
  };

  const handleAddExtraInfo = () => {
    setFormData(prev => ({ ...prev, extraInfo: [...prev.extraInfo, { name: '', value: '' }] }));
  };

  const handleRemoveExtraInfo = (index) => {
    setFormData(prev => ({ ...prev, extraInfo: prev.extraInfo.filter((_, i) => i !== index) }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Nome é obrigatório';
    if (!formData.number.trim()) newErrors.number = 'Número é obrigatório';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    try {
      setSaving(true);
      const payload = {
        name: formData.name,
        number: formData.number,
        email: formData.email,
        extraInfo: formData.extraInfo,
        disableBot: formData.disableBot
      };

      let savedContact;
      if (formData.id) {
        const { data } = await api.put(`/contacts/${formData.id}`, payload);
        savedContact = data;
      } else {
        const { data } = await api.post('/contacts', payload);
        savedContact = data;
      }

      // Sync tags
      if (savedContact?.id || formData.id) {
        const cId = savedContact?.id || formData.id;
        try {
          await api.post('/tags/sync', { contactId: cId, tags: selectedTags });
        } catch (err) { console.error('Error syncing tags:', err); }
      }

      if (onSave) onSave(savedContact || formData);
      if (onClose) onClose();
    } catch (err) {
      console.error('Error saving contact:', err);
    } finally {
      if (isMounted.current) setSaving(false);
    }
  };

  const handleCancel = () => { if (inline && onCancel) onCancel(); else if (onClose) onClose(); };

  // Form fields shared between inline and modal
  const formFields = loading ? (
    <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>
  ) : (
    <Grid container spacing={gridSpacing}>
      <Grid size={12}>
        <FormControl fullWidth error={!!errors.name}>
          <InputLabel>Nome</InputLabel>
          <OutlinedInput
            value={formData.name}
            onChange={handleChange('name')}
            label="Nome"
            startAdornment={<InputAdornment position="start"><IconUser stroke={1.5} size={18} /></InputAdornment>}
          />
          {errors.name && <Typography variant="caption" color="error">{errors.name}</Typography>}
        </FormControl>
      </Grid>
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <FormControl fullWidth error={!!errors.number}>
          <InputLabel>Número</InputLabel>
          <OutlinedInput
            value={formData.number}
            onChange={handleChange('number')}
            label="Número"
            placeholder="5511999999999"
            startAdornment={<InputAdornment position="start"><IconPhone stroke={1.5} size={18} /></InputAdornment>}
          />
          {errors.number && <Typography variant="caption" color="error">{errors.number}</Typography>}
        </FormControl>
      </Grid>
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <FormControl fullWidth>
          <InputLabel>Email</InputLabel>
          <OutlinedInput
            value={formData.email}
            onChange={handleChange('email')}
            type="email"
            label="Email"
            startAdornment={<InputAdornment position="start"><IconMail stroke={1.5} size={18} /></InputAdornment>}
          />
        </FormControl>
      </Grid>

      {/* Tags */}
      <Grid size={12}><Divider /></Grid>
      <Grid size={12}>
        <Typography variant="subtitle1" sx={{ mb: 1 }}>Tags</Typography>
        <Autocomplete
          multiple
          size="small"
          options={availableTags.filter(t => !selectedTags.some(s => s.id === t.id))}
          getOptionLabel={(o) => o.name || ''}
          value={selectedTags}
          onChange={(_, newVal) => setSelectedTags(newVal)}
          renderTags={(value, getTagProps) =>
            value.map((option, index) => (
              <Chip
                size="small"
                label={option.name}
                {...getTagProps({ index })}
                key={option.id}
                sx={{ bgcolor: option.color || 'primary.main', color: '#fff', '& .MuiChip-deleteIcon': { color: 'rgba(255,255,255,0.7)' } }}
              />
            ))
          }
          renderInput={(params) => <TextField {...params} placeholder="Selecionar tags..." variant="outlined" />}
        />
      </Grid>

      {/* Wallet (only for existing contacts) */}
      {formData.id && walletUsers.length > 0 && (
        <>
          <Grid size={12}><Divider /></Grid>
          <Grid size={12}>
            <Typography variant="subtitle1" sx={{ mb: 1 }}>Carteira (Responsável)</Typography>
            <Autocomplete
              size="small"
              options={walletUsers}
              getOptionLabel={(o) => o.name || ''}
              value={selectedWalletUser}
              onChange={(_, newVal) => setSelectedWalletUser(newVal)}
              renderInput={(params) => <TextField {...params} placeholder="Selecionar usuário..." variant="outlined" />}
              isOptionEqualToValue={(option, value) => option?.id === value?.id}
            />
          </Grid>
        </>
      )}

      {/* Disable Bot */}
      <Grid size={12}><Divider /></Grid>
      <Grid size={12}>
        <FormControlLabel
          control={
            <Switch
              checked={formData.disableBot || false}
              onChange={(e) => setFormData(prev => ({ ...prev, disableBot: e.target.checked }))}
              size="small"
            />
          }
          label="Desabilitar chatbot para este contato"
        />
      </Grid>

      {/* Extra Info */}
      <Grid size={12}><Divider /></Grid>
      <Grid size={12}><Typography variant="subtitle1">Campos Extras</Typography></Grid>

      {formData.extraInfo.map((info, index) => (
        <Grid size={12} key={index}>
          <Grid container spacing={1} sx={{ alignItems: 'center' }}>
            <Grid size={5}>
              <OutlinedInput size="small" placeholder="Nome do campo" value={info.name} onChange={handleExtraInfoChange(index, 'name')} fullWidth />
            </Grid>
            <Grid size={5}>
              <OutlinedInput size="small" placeholder="Valor" value={info.value} onChange={handleExtraInfoChange(index, 'value')} fullWidth />
            </Grid>
            <Grid size={2}>
              <IconButton size="small" onClick={() => handleRemoveExtraInfo(index)} color="error">
                <IconTrash stroke={1.5} size={18} />
              </IconButton>
            </Grid>
          </Grid>
        </Grid>
      ))}

      <Grid size={12}>
        <Button variant="text" startIcon={<IconPlus size={18} />} onClick={handleAddExtraInfo}>
          Adicionar Campo
        </Button>
      </Grid>
    </Grid>
  );

  // Inline edit mode (sidebar)
  if (inline) {
    return (
      <ElevationScroll {...others}>
        <SubCard
          sx={{
            bgcolor: 'grey.50',
            ...theme.applyStyles('dark', { bgcolor: 'dark.main' }),
            width: '100%',
            maxWidth: 342,
            height: 'calc(100vh - 105px)',
            overflowY: 'auto'
          }}
          content={false}
        >
          <Grid container spacing={gridSpacing} sx={{ p: 3 }}>
            <Grid size={12}>
              <Grid container spacing={1} sx={{ alignItems: 'center' }}>
                <Grid>
                  <Avatar alt={formData.name} src={contact?.profilePicUrl || contact?.avatar} sx={{ width: 64, height: 64 }}>
                    {formData.name?.[0]?.toUpperCase()}
                  </Avatar>
                </Grid>
                <Grid size="grow">
                  <label htmlFor="contact-avatar-upload">
                    <input accept="image/*" style={{ display: 'none' }} id="contact-avatar-upload" type="file" />
                    <Button variant="outlined" size="small" startIcon={<IconUpload size={16} />} component="span">Upload</Button>
                  </label>
                  <Typography variant="caption" display="block">Tamanho máximo: 125kb</Typography>
                </Grid>
                <Grid>
                  <IconButton onClick={handleCancel} size="large"><IconX stroke={1.5} size={20} /></IconButton>
                </Grid>
              </Grid>
            </Grid>
            <Grid size={12}><Divider /></Grid>
            <Grid size={12}>{formFields}</Grid>
            <Grid size={12}>
              <Grid container spacing={1}>
                <Grid size={6}><Button variant="contained" fullWidth onClick={handleSubmit} disabled={saving}>{saving ? <CircularProgress size={20} /> : 'Salvar'}</Button></Grid>
                <Grid size={6}><Button variant="outlined" fullWidth onClick={handleCancel}>Cancelar</Button></Grid>
              </Grid>
            </Grid>
          </Grid>
        </SubCard>
      </ElevationScroll>
    );
  }

  // Modal mode
  return (
    <Modal open={!!open} onClose={onClose} aria-labelledby="contact-modal-title">
      <MainCard
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: { xs: '90%', sm: 560 },
          maxHeight: '85vh',
          overflow: 'auto'
        }}
        title={formData.id ? 'Editar Contato' : 'Novo Contato'}
        content={false}
        secondary={
          <IconButton onClick={onClose} size="large"><IconX stroke={1.5} size={20} /></IconButton>
        }
      >
        <CardContent>
          {formFields}
          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', mt: 2 }}>
            <Button onClick={onClose}>Cancelar</Button>
            <Button variant="contained" onClick={handleSubmit} disabled={saving}>
              {saving ? <CircularProgress size={20} /> : (formData.id ? 'Salvar' : 'Criar')}
            </Button>
          </Box>
        </CardContent>
      </MainCard>
    </Modal>
  );
}

ElevationScroll.propTypes = { children: PropTypes.node, window: PropTypes.any };

ContactModal.propTypes = {
  open: PropTypes.bool,
  contact: PropTypes.object,
  inline: PropTypes.bool,
  onClose: PropTypes.func,
  onSave: PropTypes.func,
  onCancel: PropTypes.func
};
