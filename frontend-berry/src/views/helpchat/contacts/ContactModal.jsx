import PropTypes from 'prop-types';
import { useEffect, useState, useRef, useCallback, cloneElement } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import ButtonGroup from '@mui/material/ButtonGroup';
import CardContent from '@mui/material/CardContent';
import Collapse from '@mui/material/Collapse';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import InputLabel from '@mui/material/InputLabel';
import MenuItem from '@mui/material/MenuItem';
import Modal from '@mui/material/Modal';
import OutlinedInput from '@mui/material/OutlinedInput';
import Select from '@mui/material/Select';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import CircularProgress from '@mui/material/CircularProgress';
import Chip from '@mui/material/Chip';
import Autocomplete from '@mui/material/Autocomplete';
import useScrollTrigger from '@mui/material/useScrollTrigger';
import Menu from '@mui/material/Menu';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import Stack from '@mui/material/Stack';
import Badge from '@mui/material/Badge';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import { gridSpacing } from 'store/constant';
import api from 'services/api';

// assets
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';

import {
  IconX, IconUser, IconPhone, IconMail, IconUpload, IconPlus, IconTrash,
  IconThumbUp, IconThumbDown, IconMinus, IconBrandInstagram, IconBrandFacebook,
  IconBrandTwitter, IconBrandLinkedin, IconWorld, IconHome, IconBriefcase,
  IconChevronDown, IconChevronUp, IconSearch, IconCamera, IconPhoto, IconQuestionMark,
  IconBrandWhatsapp, IconRefresh, IconMapPin, IconCurrentLocation
} from '@tabler/icons-react';

// ==============================|| HELPERS ||============================== //

// CPF formatting & validation (módulo 11)
const formatCPF = (value) => {
  const digits = (value || '').replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
  if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
  return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
};

const stripCPF = (value) => (value || '').replace(/\D/g, '');

const isValidCPF = (cpf) => {
  const stripped = stripCPF(cpf);
  if (stripped.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(stripped)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(stripped[i]) * (10 - i);
  let rest = (sum * 10) % 11;
  if (rest === 10) rest = 0;
  if (rest !== parseInt(stripped[9])) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(stripped[i]) * (11 - i);
  rest = (sum * 10) % 11;
  if (rest === 10) rest = 0;
  return rest === parseInt(stripped[10]);
};

// CEP formatting
const formatCEP = (value) => {
  const digits = (value || '').replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 5) return digits;
  return `${digits.slice(0, 5)}-${digits.slice(5)}`;
};

const stripCEP = (value) => (value || '').replace(/\D/g, '');

// Phone formatting
const formatPhone = (value) => {
  const digits = (value || '').replace(/\D/g, '').slice(0, 11);
  if (digits.length <= 2) return digits;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
};

// Social media options
const SOCIAL_MEDIA_OPTIONS = [
  { key: 'instagram', label: 'Instagram', icon: IconBrandInstagram },
  { key: 'facebook', label: 'Facebook', icon: IconBrandFacebook },
  { key: 'twitter', label: 'Twitter/X', icon: IconBrandTwitter },
  { key: 'linkedin', label: 'LinkedIn', icon: IconBrandLinkedin },
  { key: 'website', label: 'Website', icon: IconWorld }
];

const GENDER_OPTIONS = ['Feminino', 'Masculino', 'Prefiro não dizer', 'Personalizado'];
const ESTADO_CIVIL_OPTIONS = ['Solteiro', 'Casado', 'Divorciado', 'Viúvo', 'União Estável'];
const ESCOLARIDADE_OPTIONS = ['Fundamental', 'Médio', 'Superior', 'Pós-graduação', 'Mestrado', 'Doutorado'];
const FAMILIAR_TYPES = ['Cônjuge', 'Filho(a)', 'Pai', 'Mãe', 'Irmão(ã)', 'Outro'];

// Default form state with all new fields
const getDefaultFormData = () => ({
  name: '', number: '', email: '', extraInfo: [], disableBot: false,
  // Header fields
  sobrenome: '', nomeTratamento: '', worksForPolitician: false, functionRole: '',
  // Tab 1 - Essenciais
  voto: 'neutro', pessoaRelacionada: '', unidadeVinculada: '',
  socialMedia: [], birthDate: '',
  // Tab 2 - Pessoais
  gender: '', estadoCivil: '', zonaEleitoral: '', secaoEleitoral: '',
  rg: '', cpf: '', orgaoEmissor: '',
  naturalidadePais: '', naturalidadeUF: '', naturalidadeCidade: '',
  filiacaoPai: '', filiacaoMae: '', familiares: [],
  telefoneResidencial: '', observations: '',
  cep: '', street: '', addressNumber: '', complement: '', neighborhood: '', city: '', state: '',
  latitude: '', longitude: '',
  showEnderecoResidencial: false,
  // Tab 3 - Profissionais
  tratamento: '', profession: '', escolaridade: '', organizacao: '',
  telefoneComercial: '',
  cepComercial: '', streetComercial: '', addressNumberComercial: '', complementComercial: '',
  neighborhoodComercial: '', cityComercial: '', stateComercial: '',
  showEnderecoComercial: false
});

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

  const [formData, setFormData] = useState(getDefaultFormData());
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [availableTags, setAvailableTags] = useState([]);
  const [selectedTags, setSelectedTags] = useState([]);
  const [walletUsers, setWalletUsers] = useState([]);
  const [selectedWalletUser, setSelectedWalletUser] = useState(null);
  const [tabValue, setTabValue] = useState(0);
  const [cpfError, setCpfError] = useState('');
  const [fetchingCep, setFetchingCep] = useState(false);
  const [fetchingCepComercial, setFetchingCepComercial] = useState(false);

  // Avatar state
  const [avatarMenuAnchor, setAvatarMenuAnchor] = useState(null);
  const [avatarDialogOpen, setAvatarDialogOpen] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const avatarInputRef = useRef(null);

  // WhatsApp validation state
  const [whatsappWarning, setWhatsappWarning] = useState(false);
  const [isWhatsappValid, setIsWhatsappValid] = useState(true);
  const [revalidating, setRevalidating] = useState(false);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  // Pipeline classification state
  const [pipelines, setPipelines] = useState([]);
  const [pipelineStages, setPipelineStages] = useState([]);
  const [selectedPipelineId, setSelectedPipelineId] = useState('');
  const [selectedStageId, setSelectedStageId] = useState('');
  const [selectedPipelineCategory, setSelectedPipelineCategory] = useState('');
  const [pipelinesLoading, setPipelinesLoading] = useState(false);
  const [stagesLoading, setStagesLoading] = useState(false);

  const PIPELINE_CATEGORY_OPTIONS = [
    'Eleitor', 'Apoiador', 'Simpatizante', 'Indeciso', 'Neutro',
    'Oposição', 'Liderança', 'Voluntário', 'Doador', 'Outro'
  ];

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
            const sm = data.socialMedia;
            let socialMediaArr = [];
            if (Array.isArray(sm)) {
              socialMediaArr = sm;
            } else if (sm && typeof sm === 'object') {
              socialMediaArr = Object.entries(sm).map(([key, value]) => ({ type: key, value }));
            }

            setFormData({
              ...getDefaultFormData(),
              id: data.id,
              name: data.name || '',
              number: data.number || '',
              email: data.email || '',
              extraInfo: data.extraInfo || [],
              disableBot: data.disableBot || false,
              sobrenome: data.sobrenome || '',
              nomeTratamento: data.nomeTratamento || '',
              worksForPolitician: data.worksForPolitician || false,
              functionRole: data.functionRole || '',
              voto: data.voto || 'neutro',
              pessoaRelacionada: data.pessoaRelacionada || '',
              unidadeVinculada: data.unidadeVinculada || '',
              socialMedia: socialMediaArr,
              birthDate: data.birthDate ? data.birthDate.split('T')[0] : '',
              gender: data.gender || '',
              estadoCivil: data.estadoCivil || '',
              zonaEleitoral: data.zonaEleitoral || '',
              secaoEleitoral: data.secaoEleitoral || '',
              rg: data.rg || '',
              orgaoEmissor: data.orgaoEmissor || '',
              cpf: data.cpf ? formatCPF(data.cpf) : '',
              naturalidadePais: data.naturalidadePais || '',
              naturalidadeUF: data.naturalidadeUF || '',
              naturalidadeCidade: data.naturalidadeCidade || '',
              filiacaoPai: data.filiacaoPai || '',
              filiacaoMae: data.filiacaoMae || '',
              familiares: data.familiares || [],
              telefoneResidencial: data.telefoneResidencial || '',
              observations: data.observations || '',
              cep: data.cep ? formatCEP(data.cep) : '',
              street: data.street || '',
              addressNumber: data.addressNumber || '',
              complement: data.complement || '',
              neighborhood: data.neighborhood || '',
              city: data.city || '',
              state: data.state || '',
              showEnderecoResidencial: !!(data.cep || data.street),
              latitude: data.latitude || '',
              longitude: data.longitude || '',
              tratamento: data.tratamento || '',
              profession: data.profession || '',
              escolaridade: data.escolaridade || '',
              organizacao: data.organizacao || data.workplace || '',
              telefoneComercial: data.telefoneComercial || '',
              cepComercial: data.cepComercial || '',
              streetComercial: data.streetComercial || '',
              addressNumberComercial: data.addressNumberComercial || '',
              complementComercial: data.complementComercial || '',
              neighborhoodComercial: data.neighborhoodComercial || '',
              cityComercial: data.cityComercial || '',
              stateComercial: data.stateComercial || '',
              showEnderecoComercial: !!(data.cepComercial || data.streetComercial)
            });
            setSelectedTags(data.tags || []);
            setSelectedWalletUser(data.wallets?.length > 0 ? data.wallets[0] : null);
            setAvatarUrl(data.profilePicUrl || data.avatar || '');
            setIsWhatsappValid(data.isWhatsappValid !== false);
            setWhatsappWarning(false);
          }
        } catch (err) {
          console.error('Error fetching contact:', err);
          if (isMounted.current) {
            setFormData({ ...getDefaultFormData(), id: contact.id, name: contact.name || '', number: contact.number || '', email: contact.email || '', extraInfo: contact.extraInfo || [], disableBot: contact.disableBot || false });
          }
        } finally {
          if (isMounted.current) setLoading(false);
        }
      } else {
        setFormData(getDefaultFormData());
        setSelectedTags([]);
        setSelectedWalletUser(null);
        setAvatarUrl('');
        setIsWhatsappValid(true);
        setWhatsappWarning(false);
      }
      setErrors({});
      setCpfError('');
      setTabValue(0);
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

  // Fetch pipelines for classification
  useEffect(() => {
    if (!open && !inline) return;
    const fetchPipelines = async () => {
      try {
        setPipelinesLoading(true);
        const { data } = await api.get('/pipelines', { params: { status: true } });
        setPipelines(data.records || []);
      } catch { setPipelines([]); }
      finally { setPipelinesLoading(false); }
    };
    fetchPipelines();
  }, [open, inline]);

  // Fetch stages when pipeline changes
  useEffect(() => {
    if (!selectedPipelineId) {
      setPipelineStages([]);
      setSelectedStageId('');
      return;
    }
    const fetchStages = async () => {
      try {
        setStagesLoading(true);
        const { data } = await api.get(`/pipelines/${selectedPipelineId}/stages`);
        setPipelineStages(data || []);
        if (data && data.length > 0) setSelectedStageId(data[0].id);
      } catch { setPipelineStages([]); }
      finally { setStagesLoading(false); }
    };
    fetchStages();
  }, [selectedPipelineId]);

  // ── Handlers ──

  const handleChange = (field) => (event) => {
    setFormData(prev => ({ ...prev, [field]: event.target.value }));
    if (errors[field]) setErrors(prev => ({ ...prev, [field]: null }));
  };

  const handleCPFChange = useCallback((e) => {
    const formatted = formatCPF(e.target.value);
    setFormData(prev => ({ ...prev, cpf: formatted }));
    const stripped = stripCPF(formatted);
    if (stripped.length === 11) {
      setCpfError(isValidCPF(stripped) ? '' : 'CPF inválido');
    } else {
      setCpfError('');
    }
  }, []);

  const handleCEPChange = useCallback(async (e, prefix = '') => {
    const formatted = formatCEP(e.target.value);
    const cepField = prefix ? `cep${prefix}` : 'cep';
    setFormData(prev => ({ ...prev, [cepField]: formatted }));
    const stripped = stripCEP(formatted);
    if (stripped.length === 8) {
      const setFetching = prefix ? setFetchingCepComercial : setFetchingCep;
      setFetching(true);
      try {
        const response = await fetch(`https://viacep.com.br/ws/${stripped}/json/`);
        const data = await response.json();
        if (!data.erro) {
          const sfx = prefix || '';
          setFormData(prev => ({
            ...prev,
            [`street${sfx}`]: data.logradouro || '',
            [`neighborhood${sfx}`]: data.bairro || '',
            [`city${sfx}`]: data.localidade || '',
            [`state${sfx}`]: data.uf || ''
          }));
        }
      } catch { /* user can fill manually */ }
      finally { (prefix ? setFetchingCepComercial : setFetchingCep)(false); }
    }
  }, []);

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

  const handleAddSocialMedia = () => {
    setFormData(prev => ({ ...prev, socialMedia: [...prev.socialMedia, { type: 'instagram', value: '' }] }));
  };

  const handleRemoveSocialMedia = (index) => {
    setFormData(prev => ({ ...prev, socialMedia: prev.socialMedia.filter((_, i) => i !== index) }));
  };

  const handleSocialMediaChange = (index, field) => (event) => {
    const newSM = [...formData.socialMedia];
    newSM[index] = { ...newSM[index], [field]: event.target.value };
    setFormData(prev => ({ ...prev, socialMedia: newSM }));
  };

  const handleAddFamiliar = () => {
    setFormData(prev => ({ ...prev, familiares: [...prev.familiares, { type: 'Outro', name: '' }] }));
  };

  const handleRemoveFamiliar = (index) => {
    setFormData(prev => ({ ...prev, familiares: prev.familiares.filter((_, i) => i !== index) }));
  };

  const handleFamiliarChange = (index, field) => (event) => {
    const newFam = [...formData.familiares];
    newFam[index] = { ...newFam[index], [field]: event.target.value };
    setFormData(prev => ({ ...prev, familiares: newFam }));
  };

  const validate = () => {
    const newErrors = {};
    if (!formData.name.trim()) newErrors.name = 'Nome é obrigatório';
    const strippedCpf = stripCPF(formData.cpf);
    if (strippedCpf.length === 11 && !isValidCPF(strippedCpf)) {
      setCpfError('CPF inválido');
      newErrors.cpf = 'CPF inválido';
    }
    if (formData.worksForPolitician && !formData.functionRole) {
      newErrors.functionRole = 'Selecione a função na equipe';
    }
    if (formData.worksForPolitician && !formData.profession && !formData.organizacao) {
      // soft validation — not blocking
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    try {
      setSaving(true);
      // Build payload — strip formatting before sending
      const socialMediaPayload = formData.socialMedia.length > 0
        ? formData.socialMedia.reduce((acc, item) => { if (item.value) acc[item.type] = item.value; return acc; }, {})
        : undefined;

      const payload = {
        name: formData.name,
        number: formData.number,
        email: formData.email,
        extraInfo: formData.extraInfo,
        disableBot: formData.disableBot,
        profilePicUrl: avatarUrl || undefined,
        sobrenome: formData.sobrenome || undefined,
        nomeTratamento: formData.nomeTratamento || undefined,
        worksForPolitician: formData.worksForPolitician,
        functionRole: formData.functionRole || undefined,
        voto: formData.voto || undefined,
        pessoaRelacionada: formData.pessoaRelacionada || undefined,
        unidadeVinculada: formData.unidadeVinculada || undefined,
        socialMedia: socialMediaPayload,
        birthDate: formData.birthDate || undefined,
        gender: formData.gender || undefined,
        estadoCivil: formData.estadoCivil || undefined,
        zonaEleitoral: formData.zonaEleitoral || undefined,
        secaoEleitoral: formData.secaoEleitoral || undefined,
        rg: formData.rg || undefined,
        orgaoEmissor: formData.orgaoEmissor || undefined,
        cpf: stripCPF(formData.cpf) || undefined,
        naturalidadePais: formData.naturalidadePais || undefined,
        naturalidadeUF: formData.naturalidadeUF || undefined,
        naturalidadeCidade: formData.naturalidadeCidade || undefined,
        filiacaoPai: formData.filiacaoPai || undefined,
        filiacaoMae: formData.filiacaoMae || undefined,
        familiares: formData.familiares.length > 0 ? formData.familiares : undefined,
        telefoneResidencial: formData.telefoneResidencial || undefined,
        observations: formData.observations || undefined,
        cep: stripCEP(formData.cep) || undefined,
        street: formData.street || undefined,
        addressNumber: formData.addressNumber || undefined,
        complement: formData.complement || undefined,
        neighborhood: formData.neighborhood || undefined,
        city: formData.city || undefined,
        state: formData.state || undefined,
        tratamento: formData.tratamento || undefined,
        profession: formData.profession || undefined,
        escolaridade: formData.escolaridade || undefined,
        workplace: formData.organizacao || undefined,
        organizacao: formData.organizacao || undefined,
        telefoneComercial: formData.telefoneComercial || undefined,
        cepComercial: stripCEP(formData.cepComercial) || undefined,
        streetComercial: formData.streetComercial || undefined,
        addressNumberComercial: formData.addressNumberComercial || undefined,
        complementComercial: formData.complementComercial || undefined,
        neighborhoodComercial: formData.neighborhoodComercial || undefined,
        cityComercial: formData.cityComercial || undefined,
        stateComercial: formData.stateComercial || undefined,
        latitude: formData.latitude ? parseFloat(formData.latitude) : undefined,
        longitude: formData.longitude ? parseFloat(formData.longitude) : undefined
      };

      let savedContact;
      console.log('Saving contact payload:', JSON.stringify(payload, null, 2));
      if (formData.id) {
        const { data } = await api.put(`/contacts/${formData.id}`, payload);
        savedContact = data;
      } else {
        const { data } = await api.post('/contacts', payload);
        savedContact = data;
        // Show warning chip if WhatsApp validation was unavailable during creation
        if (data.whatsappValidated === false) {
          setWhatsappWarning(true);
          setIsWhatsappValid(false);
        }
      }

      // Sync tags
      if (savedContact?.id || formData.id) {
        const cId = savedContact?.id || formData.id;
        try {
          await api.post('/tags/sync', { contactId: cId, tags: selectedTags });
        } catch (err) { console.error('Error syncing tags:', err); }

        // Create opportunity in pipeline if classification was selected (only for new contacts)
        if (!formData.id && selectedPipelineId && selectedStageId) {
          try {
            await api.post('/opportunities', {
              title: `${formData.name || 'Novo Contato'}${formData.sobrenome ? ' ' + formData.sobrenome : ''}`,
              description: selectedPipelineCategory ? `Categoria: ${selectedPipelineCategory}` : '',
              contactId: cId,
              pipelineId: parseInt(selectedPipelineId),
              stageId: parseInt(selectedStageId),
              value: 0,
              priority: 'medium',
            });
          } catch (oppErr) {
            console.error('Erro ao criar oportunidade no pipeline:', oppErr);
          }
        }
      }

      if (onSave) onSave(savedContact || formData);
      // Only close if WhatsApp was validated (no warning to show)
      if (!whatsappWarning && !(savedContact?.whatsappValidated === false)) {
        if (onClose) onClose();
      }
    } catch (err) {
      console.error('Error saving contact:', err);
      const status = err?.response?.status;
      if (status === 503) {
        // Network/timeout error from CheckContactNumber — keep form data intact
        const serverMsg = err?.response?.data?.message || 'Erro de rede ao verificar o número no WhatsApp. Tente novamente mais tarde.';
        setSnackbar({ open: true, message: serverMsg, severity: 'error' });
      } else {
        const errorMsg = err?.response?.data?.error || err?.response?.data?.message || 'Erro ao salvar contato.';
        setSnackbar({ open: true, message: errorMsg, severity: 'error' });
      }
    } finally {
      if (isMounted.current) setSaving(false);
    }
  };

  const handleCancel = () => { if (inline && onCancel) onCancel(); else if (onClose) onClose(); };

  // Handle WhatsApp revalidation
  const handleRevalidateWhatsapp = async () => {
    if (!formData.id) return;
    setRevalidating(true);
    try {
      const { data } = await api.put(`/contacts/${formData.id}/revalidate-whatsapp`);
      setIsWhatsappValid(true);
      setWhatsappWarning(false);
      setSnackbar({ open: true, message: 'Número validado no WhatsApp com sucesso!', severity: 'success' });
    } catch (err) {
      console.error('Error revalidating WhatsApp:', err);
      const status = err?.response?.status;
      if (status === 503) {
        setSnackbar({ open: true, message: 'Serviço WhatsApp indisponível. Tente novamente mais tarde.', severity: 'error' });
      } else {
        const errorMsg = err?.response?.data?.message || 'Erro ao revalidar número no WhatsApp.';
        setSnackbar({ open: true, message: errorMsg, severity: 'error' });
      }
    } finally {
      if (isMounted.current) setRevalidating(false);
    }
  };

  // Get initials for avatar
  const getInitials = () => {
    const first = (formData.name || '')[0] || '';
    const last = (formData.sobrenome || '')[0] || '';
    return (first + last).toUpperCase() || '?';
  };

  // ── Avatar handlers ──
  const handleAvatarUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const formPayload = new FormData();
      formPayload.append('file', file);
      if (formData.id) {
        const { data } = await api.post(`/contacts/${formData.id}/avatar`, formPayload, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
        setAvatarUrl(data.profilePicUrl || data.url || URL.createObjectURL(file));
      } else {
        setAvatarUrl(URL.createObjectURL(file));
      }
    } catch (err) {
      console.error('Error uploading avatar:', err);
      setAvatarUrl(URL.createObjectURL(file));
    } finally {
      setUploadingAvatar(false);
      setAvatarMenuAnchor(null);
    }
  };

  const handleSelectDiceBearAvatar = (style, seed) => {
    const url = `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(seed)}`;
    setAvatarUrl(url);
    setAvatarDialogOpen(false);
  };

  const handleRemoveAvatar = () => {
    setAvatarUrl('');
    setAvatarMenuAnchor(null);
  };

  // DiceBear avatar styles
  const AVATAR_STYLES = [
    { id: 'initials', label: 'Iniciais' },
    { id: 'avataaars', label: 'Cartoon' },
    { id: 'bottts', label: 'Robôs' },
    { id: 'fun-emoji', label: 'Emoji' },
    { id: 'lorelei', label: 'Lorelei' },
    { id: 'notionists', label: 'Notionists' },
    { id: 'open-peeps', label: 'Open Peeps' },
    { id: 'personas', label: 'Personas' },
    { id: 'pixel-art', label: 'Pixel Art' },
    { id: 'thumbs', label: 'Thumbs' },
  ];

  const AVATAR_SEEDS = ['Felix', 'Aneka', 'Luna', 'Max', 'Zoe', 'Leo', 'Mia', 'Sam', 'Aria', 'Kai', 'Nova', 'Rio'];

  // ── Address Section (reusable for residential & commercial) ──
  const renderAddressFields = (prefix = '') => {
    const sfx = prefix || '';
    const cepVal = formData[`cep${sfx}`] || '';
    const isFetching = prefix ? fetchingCepComercial : fetchingCep;

    return (
      <Grid container spacing={1.5} sx={{ mt: 0.5 }}>
        <Grid size={{ xs: 12, sm: 4 }}>
          <TextField
            size="small" fullWidth label="CEP" placeholder="00000-000"
            value={cepVal}
            onChange={(e) => handleCEPChange(e, prefix)}
            disabled={isFetching}
            slotProps={{ input: { endAdornment: isFetching ? <CircularProgress size={16} /> : null } }}
          />
        </Grid>
        <Grid size={{ xs: 12, sm: 8 }}>
          <TextField size="small" fullWidth label="Rua / Logradouro" value={formData[`street${sfx}`] || ''} onChange={(e) => setFormData(prev => ({ ...prev, [`street${sfx}`]: e.target.value }))} />
        </Grid>
        <Grid size={{ xs: 4, sm: 3 }}>
          <TextField size="small" fullWidth label="Número" value={formData[`addressNumber${sfx}`] || ''} onChange={(e) => setFormData(prev => ({ ...prev, [`addressNumber${sfx}`]: e.target.value }))} />
        </Grid>
        <Grid size={{ xs: 8, sm: 4 }}>
          <TextField size="small" fullWidth label="Complemento" value={formData[`complement${sfx}`] || ''} onChange={(e) => setFormData(prev => ({ ...prev, [`complement${sfx}`]: e.target.value }))} />
        </Grid>
        <Grid size={{ xs: 12, sm: 5 }}>
          <TextField size="small" fullWidth label="Bairro" value={formData[`neighborhood${sfx}`] || ''} onChange={(e) => setFormData(prev => ({ ...prev, [`neighborhood${sfx}`]: e.target.value }))} />
        </Grid>
        <Grid size={{ xs: 8, sm: 8 }}>
          <TextField size="small" fullWidth label="Cidade" value={formData[`city${sfx}`] || ''} onChange={(e) => setFormData(prev => ({ ...prev, [`city${sfx}`]: e.target.value }))} />
        </Grid>
        <Grid size={{ xs: 4, sm: 4 }}>
          <TextField size="small" fullWidth label="Estado (UF)" value={formData[`state${sfx}`] || ''} onChange={(e) => setFormData(prev => ({ ...prev, [`state${sfx}`]: e.target.value }))} slotProps={{ htmlInput: { maxLength: 2 } }} />
        </Grid>
      </Grid>
    );
  };

  // ══════════════════════════════════════════════════════════
  // HEADER SECTION (always visible above tabs)
  // ══════════════════════════════════════════════════════════
  const headerSection = (
    <Box sx={{ mb: 2 }}>
      <Grid container spacing={2} sx={{ alignItems: 'flex-start' }}>
        {/* Avatar with menu */}
        <Grid>
          <input
            type="file" accept="image/*" hidden ref={avatarInputRef}
            onChange={handleAvatarUpload}
          />
          <Badge
            overlap="circular"
            anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
            badgeContent={
              <IconButton
                size="small"
                sx={{
                  width: 24, height: 24,
                  bgcolor: 'primary.main', color: 'primary.contrastText',
                  '&:hover': { bgcolor: 'primary.dark' },
                  boxShadow: 1,
                }}
                onClick={(e) => setAvatarMenuAnchor(e.currentTarget)}
              >
                <IconCamera size={14} />
              </IconButton>
            }
          >
            <Avatar
              alt={formData.name}
              src={avatarUrl || contact?.profilePicUrl || contact?.avatar}
              sx={{
                width: 64, height: 64,
                bgcolor: avatarUrl ? 'transparent' : 'primary.main',
                color: 'primary.contrastText',
                fontSize: '1.25rem', fontWeight: 600,
                cursor: 'pointer',
                border: '2px solid',
                borderColor: 'divider',
              }}
              onClick={(e) => setAvatarMenuAnchor(e.currentTarget)}
            >
              {!avatarUrl && getInitials()}
            </Avatar>
          </Badge>

          {/* Avatar context menu */}
          <Menu
            anchorEl={avatarMenuAnchor}
            open={Boolean(avatarMenuAnchor)}
            onClose={() => setAvatarMenuAnchor(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            transformOrigin={{ vertical: 'top', horizontal: 'center' }}
          >
            <MenuItem onClick={() => { avatarInputRef.current?.click(); setAvatarMenuAnchor(null); }}>
              <ListItemIcon><IconUpload size={18} /></ListItemIcon>
              <ListItemText>Enviar foto</ListItemText>
            </MenuItem>
            <MenuItem onClick={() => { setAvatarDialogOpen(true); setAvatarMenuAnchor(null); }}>
              <ListItemIcon><IconPhoto size={18} /></ListItemIcon>
              <ListItemText>Escolher avatar</ListItemText>
            </MenuItem>
            {avatarUrl && (
              <MenuItem onClick={handleRemoveAvatar}>
                <ListItemIcon><IconTrash size={18} color="red" /></ListItemIcon>
                <ListItemText sx={{ color: 'error.main' }}>Remover</ListItemText>
              </MenuItem>
            )}
          </Menu>

          {/* Avatar library dialog */}
          <Dialog open={avatarDialogOpen} onClose={() => setAvatarDialogOpen(false)} maxWidth="sm" fullWidth>
            <DialogTitle>Escolher Avatar</DialogTitle>
            <DialogContent>
              {AVATAR_STYLES.map((style) => (
                <Box key={style.id} sx={{ mb: 2 }}>
                  <Typography variant="subtitle2" sx={{ mb: 1 }}>{style.label}</Typography>
                  <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', gap: 1 }}>
                    {AVATAR_SEEDS.map((seed) => (
                      <Avatar
                        key={`${style.id}-${seed}`}
                        src={`https://api.dicebear.com/9.x/${style.id}/svg?seed=${seed}`}
                        sx={{
                          width: 48, height: 48, cursor: 'pointer',
                          border: '2px solid transparent',
                          '&:hover': { border: '2px solid', borderColor: 'primary.main', transform: 'scale(1.1)' },
                          transition: 'all 0.2s',
                        }}
                        onClick={() => handleSelectDiceBearAvatar(style.id, seed)}
                      />
                    ))}
                  </Stack>
                </Box>
              ))}
            </DialogContent>
            <DialogActions>
              <Button onClick={() => setAvatarDialogOpen(false)}>Fechar</Button>
            </DialogActions>
          </Dialog>
        </Grid>

        {/* Name fields */}
        <Grid size="grow">
          <Grid container spacing={1.5}>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                size="small" fullWidth label="Nome *" value={formData.name}
                onChange={handleChange('name')} error={!!errors.name}
                helperText={errors.name}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                size="small" fullWidth label="Sobrenome" value={formData.sobrenome}
                onChange={handleChange('sobrenome')}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 4 }}>
              <TextField
                size="small" fullWidth label="Nome de tratamento" value={formData.nomeTratamento}
                onChange={handleChange('nomeTratamento')}
              />
            </Grid>
          </Grid>

          {/* Membro da equipe */}
          <Box sx={{ mt: 1.5 }}>
            <FormControlLabel
              control={
                <Switch
                  checked={formData.worksForPolitician}
                  onChange={(e) => setFormData(prev => ({
                    ...prev,
                    worksForPolitician: e.target.checked,
                    ...(e.target.checked ? { voto: 'apoiador' } : {})
                  }))}
                  color="primary"
                />
              }
              label={
                <Stack direction="row" spacing={0.5} alignItems="center">
                  <Typography variant="body2" fontWeight={formData.worksForPolitician ? 600 : 400}>
                    Membro da equipe política
                  </Typography>
                  {formData.worksForPolitician && (
                    <Chip label="Equipe" size="small" color="primary" sx={{ height: 20, fontSize: '0.65rem' }} />
                  )}
                </Stack>
              }
            />
            {formData.worksForPolitician && (
              <FormControl fullWidth size="small" sx={{ mt: 1 }}>
                <InputLabel>Função na equipe *</InputLabel>
                <Select value={formData.functionRole || ''} label="Função na equipe *" onChange={(e) => setFormData(prev => ({ ...prev, functionRole: e.target.value }))}>
                  <MenuItem value="Assessor(a)">Assessor(a)</MenuItem>
                  <MenuItem value="Secretário(a)">Secretário(a)</MenuItem>
                  <MenuItem value="Coordenador(a)">Coordenador(a)</MenuItem>
                  <MenuItem value="Diretor(a)">Diretor(a)</MenuItem>
                  <MenuItem value="Chefe de Gabinete">Chefe de Gabinete</MenuItem>
                  <MenuItem value="Motorista">Motorista</MenuItem>
                  <MenuItem value="Segurança">Segurança</MenuItem>
                  <MenuItem value="Líder">Líder</MenuItem>
                  <MenuItem value="Apoiador">Apoiador</MenuItem>
                  <MenuItem value="Outro">Outro</MenuItem>
                </Select>
              </FormControl>
            )}
          </Box>
        </Grid>
      </Grid>
    </Box>
  );

  // ══════════════════════════════════════════════════════════
  // TAB 1 — ESSENCIAIS
  // ══════════════════════════════════════════════════════════
  const tabEssenciais = (
    <Grid container spacing={2}>
      {/* Posicionamento Político */}
      <Grid size={12}>
        <Typography variant="subtitle2" sx={{ mb: 1 }}>Posicionamento</Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
          {[
            { value: 'apoiador', label: 'Apoiador', color: '#4CAF50', icon: <IconThumbUp size={14} /> },
            { value: 'simpatizante', label: 'Simpatizante', color: '#8BC34A', icon: <IconThumbUp size={14} /> },
            { value: 'indeciso', label: 'Indeciso', color: '#FF9800', icon: <IconQuestionMark size={14} /> },
            { value: 'neutro', label: 'Neutro', color: '#9E9E9E', icon: <IconMinus size={14} /> },
            { value: 'oposicao', label: 'Oposição', color: '#F44336', icon: <IconThumbDown size={14} /> },
          ].map(opt => (
            <Chip
              key={opt.value}
              label={opt.label}
              icon={opt.icon}
              onClick={() => setFormData(prev => ({ ...prev, voto: opt.value }))}
              variant={formData.voto === opt.value ? 'filled' : 'outlined'}
              sx={{
                bgcolor: formData.voto === opt.value ? opt.color : 'transparent',
                color: formData.voto === opt.value ? '#fff' : 'text.primary',
                borderColor: opt.color,
                fontWeight: formData.voto === opt.value ? 600 : 400,
                cursor: 'pointer',
                transition: 'all 0.2s',
                '& .MuiChip-icon': { color: formData.voto === opt.value ? '#fff' : opt.color },
                '&:hover': { bgcolor: formData.voto === opt.value ? opt.color : `${opt.color}15` }
              }}
            />
          ))}
        </Stack>
      </Grid>

      {/* Pessoa relacionada */}
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <TextField
          size="small" fullWidth label="Pessoa relacionada" placeholder="Buscar pessoa relacionada"
          value={formData.pessoaRelacionada} onChange={handleChange('pessoaRelacionada')}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><IconSearch size={16} /></InputAdornment> } }}
        />
      </Grid>

      {/* Unidade vinculada */}
      <Grid size={{ xs: 12, sm: inline ? 12 : (formData.worksForPolitician ? 6 : 6) }}>
        <TextField size="small" fullWidth label="Unidade vinculada" value={formData.unidadeVinculada} onChange={handleChange('unidadeVinculada')} placeholder="Ex: Sede, Regional, cidade..." />
      </Grid>

      {/* Função (only when worksForPolitician = true) */}
      {formData.worksForPolitician && (
        <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
          <FormControl size="small" fullWidth>
            <InputLabel>Função</InputLabel>
            <Select value={formData.functionRole || ''} onChange={handleChange('functionRole')} label="Função">
              <MenuItem value=""><em>Selecione</em></MenuItem>
              <MenuItem value="Assessor(a)">Assessor(a)</MenuItem>
              <MenuItem value="Secretário(a)">Secretário(a)</MenuItem>
              <MenuItem value="Coordenador(a)">Coordenador(a)</MenuItem>
              <MenuItem value="Diretor(a)">Diretor(a)</MenuItem>
              <MenuItem value="Chefe de Gabinete">Chefe de Gabinete</MenuItem>
              <MenuItem value="Motorista">Motorista</MenuItem>
              <MenuItem value="Segurança">Segurança</MenuItem>
              <MenuItem value="Outro">Outro</MenuItem>
            </Select>
          </FormControl>
        </Grid>
      )}

      {/* Email */}
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <TextField
          size="small" fullWidth label="Email" placeholder="exemplo@dominio.com"
          value={formData.email} onChange={handleChange('email')} type="email"
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><IconMail size={16} /></InputAdornment> } }}
        />
      </Grid>

      {/* Celular */}
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <TextField
          size="small" fullWidth label="Celular" placeholder="(11) 99999-9999"
          value={formData.number} onChange={handleChange('number')}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><IconPhone size={16} /></InputAdornment> } }}
        />
      </Grid>

      {/* Tags */}
      <Grid size={12}>
        <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Tags</Typography>
        <Autocomplete
          multiple size="small"
          options={availableTags.filter(t => !selectedTags.some(s => s.id === t.id))}
          getOptionLabel={(o) => o.name || ''}
          value={selectedTags}
          onChange={(_, newVal) => setSelectedTags(newVal)}
          renderTags={(value, getTagProps) =>
            value.map((option, index) => (
              <Chip
                size="small" label={option.name} {...getTagProps({ index })} key={option.id}
                sx={{ bgcolor: option.color || 'primary.main', color: '#fff', '& .MuiChip-deleteIcon': { color: 'rgba(255,255,255,0.7)' } }}
              />
            ))
          }
          renderInput={(params) => <TextField {...params} placeholder="Selecionar tags..." variant="outlined" />}
        />
      </Grid>

      {/* Classificação no Pipeline (only for new contacts) */}
      {!formData.id && (
        <>
          <Grid size={12}>
            <Divider sx={{ my: 0.5 }} />
            <Typography variant="subtitle2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
              Classificação no Pipeline
            </Typography>
            <Grid container spacing={1.5}>
              <Grid size={12}>
                <FormControl size="small" fullWidth>
                  <InputLabel>Pipeline</InputLabel>
                  <Select
                    value={selectedPipelineId}
                    onChange={(e) => setSelectedPipelineId(e.target.value)}
                    label="Pipeline"
                    disabled={pipelinesLoading}
                  >
                    <MenuItem value=""><em>Nenhum</em></MenuItem>
                    {pipelines.map((p) => (
                      <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>
              {selectedPipelineId && (
                <>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControl size="small" fullWidth>
                      <InputLabel>Estágio</InputLabel>
                      <Select
                        value={selectedStageId}
                        onChange={(e) => setSelectedStageId(e.target.value)}
                        label="Estágio"
                        disabled={stagesLoading}
                      >
                        {stagesLoading ? (
                          <MenuItem disabled>
                            <CircularProgress size={14} sx={{ mr: 1 }} /> Carregando...
                          </MenuItem>
                        ) : (
                          pipelineStages.map((s) => (
                            <MenuItem key={s.id} value={s.id}>{s.name}</MenuItem>
                          ))
                        )}
                      </Select>
                    </FormControl>
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <FormControl size="small" fullWidth>
                      <InputLabel>Categoria</InputLabel>
                      <Select
                        value={selectedPipelineCategory}
                        onChange={(e) => setSelectedPipelineCategory(e.target.value)}
                        label="Categoria"
                      >
                        <MenuItem value=""><em>Nenhuma</em></MenuItem>
                        {PIPELINE_CATEGORY_OPTIONS.map((cat) => (
                          <MenuItem key={cat} value={cat}>{cat}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Grid>
                </>
              )}
            </Grid>
          </Grid>
        </>
      )}

      {/* RG / Órgão emissor / CPF — shown in Essenciais when worksForPolitician */}
      {formData.worksForPolitician && (
        <>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField size="small" fullWidth label="RG" value={formData.rg} onChange={handleChange('rg')} />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField size="small" fullWidth label="Órgão emissor" value={formData.orgaoEmissor || ''} onChange={handleChange('orgaoEmissor')} />
          </Grid>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField
              size="small" fullWidth label="CPF válido" placeholder="000.000.000-00"
              value={formData.cpf} onChange={handleCPFChange}
              error={!!cpfError} helperText={cpfError}
            />
          </Grid>
        </>
      )}

      {/* Redes sociais */}
      <Grid size={12}>
        <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Redes sociais</Typography>
        {formData.socialMedia.map((sm, index) => {
          const opt = SOCIAL_MEDIA_OPTIONS.find(o => o.key === sm.type) || SOCIAL_MEDIA_OPTIONS[0];
          const SocialIcon = opt.icon;
          return (
            <Grid container spacing={1} key={index} sx={{ mb: 1, alignItems: 'center' }}>
              <Grid size={4}>
                <FormControl size="small" fullWidth>
                  <Select value={sm.type} onChange={handleSocialMediaChange(index, 'type')}>
                    {SOCIAL_MEDIA_OPTIONS.map(o => <MenuItem key={o.key} value={o.key}>{o.label}</MenuItem>)}
                  </Select>
                </FormControl>
              </Grid>
              <Grid size="grow">
                <TextField
                  size="small" fullWidth placeholder={`@usuario`} value={sm.value}
                  onChange={handleSocialMediaChange(index, 'value')}
                  slotProps={{ input: { startAdornment: <InputAdornment position="start"><SocialIcon size={16} /></InputAdornment> } }}
                />
              </Grid>
              <Grid>
                <IconButton size="small" onClick={() => handleRemoveSocialMedia(index)} color="error"><IconTrash size={16} /></IconButton>
              </Grid>
            </Grid>
          );
        })}
        <Button size="small" startIcon={<IconPlus size={16} />} onClick={handleAddSocialMedia}>
          Adicionar rede social
        </Button>
      </Grid>

      {/* Data de nascimento */}
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <TextField
          size="small" fullWidth label="Data de nascimento" type="date"
          value={formData.birthDate} onChange={handleChange('birthDate')}
          slotProps={{ inputLabel: { shrink: true } }}
        />
      </Grid>
    </Grid>
  );

  // ══════════════════════════════════════════════════════════
  // TAB 2 — PESSOAIS
  // ══════════════════════════════════════════════════════════
  const tabPessoais = (
    <Grid container spacing={2}>
      {/* Gênero */}
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <FormControl size="small" fullWidth>
          <InputLabel>Gênero</InputLabel>
          <Select value={formData.gender} onChange={handleChange('gender')} label="Gênero">
            <MenuItem value=""><em>Selecione</em></MenuItem>
            {GENDER_OPTIONS.map(o => <MenuItem key={o} value={o}>{o}</MenuItem>)}
          </Select>
        </FormControl>
      </Grid>

      {/* Estado civil */}
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <FormControl size="small" fullWidth>
          <InputLabel>Estado civil</InputLabel>
          <Select value={formData.estadoCivil} onChange={handleChange('estadoCivil')} label="Estado civil">
            <MenuItem value=""><em>Selecione</em></MenuItem>
            {ESTADO_CIVIL_OPTIONS.map(o => <MenuItem key={o} value={o}>{o}</MenuItem>)}
          </Select>
        </FormControl>
      </Grid>

      {/* Zona / Seção eleitoral */}
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <TextField size="small" fullWidth label="Zona eleitoral" value={formData.zonaEleitoral} onChange={handleChange('zonaEleitoral')} />
      </Grid>
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <TextField size="small" fullWidth label="Seção eleitoral" value={formData.secaoEleitoral} onChange={handleChange('secaoEleitoral')} />
      </Grid>

      {/* RG */}
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <TextField size="small" fullWidth label="RG - Órgão emissor" value={formData.rg} onChange={handleChange('rg')} />
      </Grid>

      {/* CPF */}
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <TextField
          size="small" fullWidth label="CPF válido" placeholder="000.000.000-00"
          value={formData.cpf} onChange={handleCPFChange}
          error={!!cpfError} helperText={cpfError}
        />
      </Grid>

      {/* Naturalidade */}
      <Grid size={12}>
        <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Naturalidade</Typography>
        <Grid container spacing={1.5}>
          <Grid size={{ xs: 12, sm: 4 }}>
            <TextField size="small" fullWidth label="País" value={formData.naturalidadePais} onChange={handleChange('naturalidadePais')} />
          </Grid>
          <Grid size={{ xs: 6, sm: 4 }}>
            <TextField size="small" fullWidth label="UF" value={formData.naturalidadeUF} onChange={handleChange('naturalidadeUF')} slotProps={{ htmlInput: { maxLength: 2 } }} />
          </Grid>
          <Grid size={{ xs: 6, sm: 4 }}>
            <TextField size="small" fullWidth label="Cidade" value={formData.naturalidadeCidade} onChange={handleChange('naturalidadeCidade')} />
          </Grid>
        </Grid>
      </Grid>

      {/* Filiação */}
      <Grid size={12}>
        <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Filiação</Typography>
        <Grid container spacing={1.5}>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField size="small" fullWidth label="Pai" value={formData.filiacaoPai} onChange={handleChange('filiacaoPai')} />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField size="small" fullWidth label="Mãe" value={formData.filiacaoMae} onChange={handleChange('filiacaoMae')} />
          </Grid>
        </Grid>
      </Grid>

      {/* Familiares */}
      <Grid size={12}>
        <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Familiares</Typography>
        {formData.familiares.map((fam, index) => (
          <Grid container spacing={1} key={index} sx={{ mb: 1, alignItems: 'center' }}>
            <Grid size={4}>
              <FormControl size="small" fullWidth>
                <Select value={fam.type} onChange={handleFamiliarChange(index, 'type')}>
                  {FAMILIAR_TYPES.map(t => <MenuItem key={t} value={t}>{t}</MenuItem>)}
                </Select>
              </FormControl>
            </Grid>
            <Grid size="grow">
              <TextField size="small" fullWidth placeholder="Buscar pessoa" value={fam.name} onChange={handleFamiliarChange(index, 'name')}
                slotProps={{ input: { startAdornment: <InputAdornment position="start"><IconSearch size={16} /></InputAdornment> } }}
              />
            </Grid>
            <Grid>
              <IconButton size="small" onClick={() => handleRemoveFamiliar(index)} color="error"><IconTrash size={16} /></IconButton>
            </Grid>
          </Grid>
        ))}
        <Button size="small" startIcon={<IconPlus size={16} />} onClick={handleAddFamiliar}>
          Adicionar familiar
        </Button>
      </Grid>

      {/* Telefone residencial */}
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <TextField
          size="small" fullWidth label="Telefone residencial" value={formData.telefoneResidencial}
          onChange={handleChange('telefoneResidencial')}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><IconPhone size={16} /></InputAdornment> } }}
        />
      </Grid>

      {/* Nota */}
      <Grid size={12}>
        <TextField
          size="small" fullWidth label="Nota" multiline rows={3}
          value={formData.observations} onChange={handleChange('observations')}
        />
      </Grid>

      {/* Endereço residencial (expandable) */}
      <Grid size={12}>
        <Button
          size="small" variant="text"
          startIcon={formData.showEnderecoResidencial ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
          onClick={() => setFormData(prev => ({ ...prev, showEnderecoResidencial: !prev.showEnderecoResidencial }))}
          sx={{ textTransform: 'none' }}
        >
          <IconHome size={16} style={{ marginRight: 4 }} />
          {formData.showEnderecoResidencial ? 'Ocultar endereço residencial' : '+ Endereço residencial'}
        </Button>
        <Collapse in={formData.showEnderecoResidencial}>
          {renderAddressFields('')}
          <Grid container spacing={1.5} sx={{ mt: 1 }}>
            <Grid size={12}>
              <Divider sx={{ my: 0.5 }} />
              <Typography variant="subtitle2" sx={{ mb: 1, display: 'flex', alignItems: 'center', gap: 0.5 }}>
                <IconMapPin size={16} /> Geolocalização
              </Typography>
              <Stack direction="row" spacing={1.5} alignItems="flex-end">
                <TextField size="small" label="Latitude" value={formData.latitude} onChange={handleChange('latitude')} sx={{ flex: 1 }} placeholder="-23.550520" />
                <TextField size="small" label="Longitude" value={formData.longitude} onChange={handleChange('longitude')} sx={{ flex: 1 }} placeholder="-46.633308" />
                <Button
                  variant="outlined"
                  size="small"
                  startIcon={<IconCurrentLocation size={16} />}
                  onClick={() => {
                    if (!navigator.geolocation) { return; }
                    navigator.geolocation.getCurrentPosition(
                      (pos) => setFormData(prev => ({ ...prev, latitude: pos.coords.latitude.toFixed(8), longitude: pos.coords.longitude.toFixed(8) })),
                      () => {},
                      { enableHighAccuracy: true, timeout: 10000 }
                    );
                  }}
                  sx={{ height: 40, whiteSpace: 'nowrap', flexShrink: 0 }}
                >
                  Obter GPS
                </Button>
              </Stack>
              {formData.latitude && formData.longitude && (
                <Typography variant="caption" color="success.main" sx={{ mt: 0.5, display: 'block' }}>
                  📍 Localização definida: {formData.latitude}, {formData.longitude}
                </Typography>
              )}
            </Grid>
          </Grid>
        </Collapse>
      </Grid>

      {/* Wallet (only for existing contacts) */}
      {formData.id && walletUsers.length > 0 && (
        <>
          <Grid size={12}><Divider /></Grid>
          <Grid size={12}>
            <Typography variant="subtitle2" sx={{ mb: 0.5 }}>Carteira (Responsável)</Typography>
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
      <Grid size={12}><Typography variant="subtitle2">Campos Extras</Typography></Grid>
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
              <IconButton size="small" onClick={() => handleRemoveExtraInfo(index)} color="error"><IconTrash stroke={1.5} size={16} /></IconButton>
            </Grid>
          </Grid>
        </Grid>
      ))}
      <Grid size={12}>
        <Button variant="text" size="small" startIcon={<IconPlus size={16} />} onClick={handleAddExtraInfo}>
          Adicionar Campo
        </Button>
      </Grid>
    </Grid>
  );

  // ══════════════════════════════════════════════════════════
  // TAB 3 — PROFISSIONAIS
  // ══════════════════════════════════════════════════════════
  const tabProfissionais = (
    <Grid container spacing={2}>
      {/* Tratamento */}
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <FormControl size="small" fullWidth>
          <InputLabel>Tratamento</InputLabel>
          <Select value={formData.tratamento} onChange={handleChange('tratamento')} label="Tratamento">
            <MenuItem value=""><em>Nenhum</em></MenuItem>
            <MenuItem value="Sr.">Sr.</MenuItem>
            <MenuItem value="Sra.">Sra.</MenuItem>
            <MenuItem value="Dr.">Dr.</MenuItem>
            <MenuItem value="Dra.">Dra.</MenuItem>
            <MenuItem value="Prof.">Prof.</MenuItem>
            <MenuItem value="Profa.">Profa.</MenuItem>
            <MenuItem value="Exmo.">Exmo.</MenuItem>
            <MenuItem value="Exma.">Exma.</MenuItem>
            <MenuItem value="Vossa Excelência">Vossa Excelência</MenuItem>
          </Select>
        </FormControl>
      </Grid>

      {/* Profissão */}
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <FormControl size="small" fullWidth>
          <InputLabel>Profissão</InputLabel>
          <Select value={formData.profession} onChange={handleChange('profession')} label="Profissão">
            <MenuItem value=""><em>Selecione</em></MenuItem>
            <MenuItem value="Advogado(a)">Advogado(a)</MenuItem>
            <MenuItem value="Médico(a)">Médico(a)</MenuItem>
            <MenuItem value="Engenheiro(a)">Engenheiro(a)</MenuItem>
            <MenuItem value="Professor(a)">Professor(a)</MenuItem>
            <MenuItem value="Empresário(a)">Empresário(a)</MenuItem>
            <MenuItem value="Servidor Público">Servidor Público</MenuItem>
            <MenuItem value="Autônomo(a)">Autônomo(a)</MenuItem>
            <MenuItem value="Estudante">Estudante</MenuItem>
            <MenuItem value="Aposentado(a)">Aposentado(a)</MenuItem>
            <MenuItem value="Outro">Outro</MenuItem>
          </Select>
        </FormControl>
      </Grid>

      {/* Escolaridade */}
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <FormControl size="small" fullWidth>
          <InputLabel>Escolaridade</InputLabel>
          <Select value={formData.escolaridade} onChange={handleChange('escolaridade')} label="Escolaridade">
            <MenuItem value=""><em>Selecione</em></MenuItem>
            {ESCOLARIDADE_OPTIONS.map(o => <MenuItem key={o} value={o}>{o}</MenuItem>)}
          </Select>
        </FormControl>
      </Grid>

      {/* Organização */}
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <TextField
          size="small" fullWidth label="Organização" placeholder="Buscar organização"
          value={formData.organizacao} onChange={handleChange('organizacao')}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><IconSearch size={16} /></InputAdornment> } }}
        />
      </Grid>

      {/* Telefone comercial */}
      <Grid size={{ xs: 12, sm: inline ? 12 : 6 }}>
        <TextField
          size="small" fullWidth label="Telefone comercial" value={formData.telefoneComercial}
          onChange={handleChange('telefoneComercial')}
          slotProps={{ input: { startAdornment: <InputAdornment position="start"><IconPhone size={16} /></InputAdornment> } }}
        />
      </Grid>

      {/* Endereço comercial (expandable) */}
      <Grid size={12}>
        <Button
          size="small" variant="text"
          startIcon={formData.showEnderecoComercial ? <IconChevronUp size={16} /> : <IconChevronDown size={16} />}
          onClick={() => setFormData(prev => ({ ...prev, showEnderecoComercial: !prev.showEnderecoComercial }))}
          sx={{ textTransform: 'none' }}
        >
          <IconBriefcase size={16} style={{ marginRight: 4 }} />
          {formData.showEnderecoComercial ? 'Ocultar endereço comercial' : '+ Endereço comercial'}
        </Button>
        <Collapse in={formData.showEnderecoComercial}>
          {renderAddressFields('Comercial')}
        </Collapse>
      </Grid>
    </Grid>
  );

  // ══════════════════════════════════════════════════════════
  // TABS + CONTENT
  // ══════════════════════════════════════════════════════════
  const tabsSection = (
    <Box>
      <Tabs
        value={tabValue}
        onChange={(_, v) => setTabValue(v)}
        variant="fullWidth"
        sx={{
          minHeight: 40,
          borderBottom: 1,
          borderColor: 'divider',
          mb: 2,
          '& .MuiTab-root': { minHeight: 40, textTransform: 'none', fontWeight: 600, fontSize: '0.85rem' }
        }}
      >
        <Tab label="Essenciais" icon={<IconUser size={16} />} iconPosition="start" />
        <Tab label="Pessoais" icon={<IconHome size={16} />} iconPosition="start" />
        <Tab label="Profissionais" icon={<IconBriefcase size={16} />} iconPosition="start" />
      </Tabs>

      <Box role="tabpanel" hidden={tabValue !== 0}>{tabValue === 0 && tabEssenciais}</Box>
      <Box role="tabpanel" hidden={tabValue !== 1}>{tabValue === 1 && tabPessoais}</Box>
      <Box role="tabpanel" hidden={tabValue !== 2}>{tabValue === 2 && tabProfissionais}</Box>
    </Box>
  );

  // WhatsApp status section (warning chip + revalidate button)
  const whatsappStatusSection = (
    <>
      {whatsappWarning && (
        <Chip
          icon={<IconBrandWhatsapp size={16} />}
          label="Validação WhatsApp indisponível — contato salvo sem verificação"
          color="warning"
          variant="outlined"
          size="small"
          sx={{ mb: 1.5 }}
        />
      )}
      {formData.id && !isWhatsappValid && (
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
          <Chip
            icon={<IconBrandWhatsapp size={16} />}
            label="WhatsApp não validado"
            color="warning"
            size="small"
          />
          <Button
            variant="outlined"
            size="small"
            color="success"
            startIcon={revalidating ? <CircularProgress size={14} /> : <IconRefresh size={16} />}
            onClick={handleRevalidateWhatsapp}
            disabled={revalidating}
          >
            {revalidating ? 'Revalidando...' : 'Revalidar WhatsApp'}
          </Button>
        </Box>
      )}
    </>
  );

  // Full form content
  const formContent = loading ? (
    <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}><CircularProgress /></Box>
  ) : (
    <>
      {headerSection}
      <Divider sx={{ mb: 2 }} />
      {whatsappStatusSection}
      {tabsSection}
    </>
  );

  // ══════════════════════════════════════════════════════════
  // INLINE MODE (sidebar edit)
  // ══════════════════════════════════════════════════════════
  if (inline) {
    const isFullWidth = others.fullWidth;
    return (
      <MainCard
        title={formData.id ? 'Editar Contato' : 'Novo Contato'}
        sx={{
          width: '100%',
          maxWidth: isFullWidth ? '100%' : 400,
          ...(isFullWidth ? {} : { height: 'calc(100vh - 105px)', overflowY: 'auto' }),
        }}
      >
        {formContent}
        <Box sx={{ display: 'flex', gap: 1, mt: 3, justifyContent: 'flex-end' }}>
          <Button variant="contained" size="large" onClick={handleSubmit} disabled={saving} sx={{ minWidth: 140 }}>
            {saving ? <CircularProgress size={20} /> : (formData.id ? 'Salvar' : 'Criar')}
          </Button>
          <Button variant="outlined" size="large" onClick={handleCancel} sx={{ minWidth: 120 }}>Cancelar</Button>
        </Box>
        <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={() => setSnackbar(prev => ({ ...prev, open: false }))} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
          <Alert onClose={() => setSnackbar(prev => ({ ...prev, open: false }))} severity={snackbar.severity} variant="filled" sx={{ width: '100%' }}>
            {snackbar.message}
          </Alert>
        </Snackbar>
      </MainCard>
    );
  }

  // ══════════════════════════════════════════════════════════
  // MODAL MODE
  // ══════════════════════════════════════════════════════════
  return (
    <Modal open={!!open} onClose={onClose} aria-labelledby="contact-modal-title">
      <MainCard
        sx={{
          position: 'absolute',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: { xs: '95%', sm: 700, md: 800 },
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
          {formContent}
          <Box sx={{ display: 'flex', gap: 1, justifyContent: 'flex-end', mt: 2 }}>
            <Button onClick={onClose}>Cancelar</Button>
            <Button variant="contained" onClick={handleSubmit} disabled={saving}>
              {saving ? <CircularProgress size={20} /> : (formData.id ? 'Salvar' : 'Criar')}
            </Button>
          </Box>
        </CardContent>
        <Snackbar open={snackbar.open} autoHideDuration={6000} onClose={() => setSnackbar(prev => ({ ...prev, open: false }))} anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}>
          <Alert onClose={() => setSnackbar(prev => ({ ...prev, open: false }))} severity={snackbar.severity} variant="filled" sx={{ width: '100%' }}>
            {snackbar.message}
          </Alert>
        </Snackbar>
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
