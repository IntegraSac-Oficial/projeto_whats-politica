import PropTypes from 'prop-types';
import { useState, useEffect, useCallback, useRef } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Button from '@mui/material/Button';
import Switch from '@mui/material/Switch';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import FormControlLabel from '@mui/material/FormControlLabel';
import CardActions from '@mui/material/CardActions';
import Divider from '@mui/material/Divider';
import Stack from '@mui/material/Stack';
import CircularProgress from '@mui/material/CircularProgress';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';
import Grid from '@mui/material/Grid';
import IconButton from '@mui/material/IconButton';
import Card from '@mui/material/Card';
import CardMedia from '@mui/material/CardMedia';
import Tooltip from '@mui/material/Tooltip';

// project imports
import MainCard from 'ui-component/cards/MainCard';
import SubCard from 'ui-component/cards/SubCard';
import AnimateButton from 'ui-component/extended/AnimateButton';
import api from 'services/api';
import useAuth from 'hooks/useAuth';
import { getBackendUrl } from 'config';

// assets - Tabler icons
import {
  IconPalette, IconPhoto, IconWorld, IconLayoutCards, IconFileText,
  IconColorSwatch, IconCloudUpload, IconTrash, IconCheck, IconRefresh,
  IconBrandTwitter, IconBrandLinkedin, IconBrandInstagram, IconBrandFacebook,
  IconRotateClockwise
} from '@tabler/icons-react';

const BACKEND_URL = getBackendUrl();

// ==============================|| TAB PANEL ||============================== //

function TabPanel({ children, value, index, ...other }) {
  return (
    <div role="tabpanel" hidden={value !== index} id={`whitelabel-tabpanel-${index}`} {...other}>
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  );
}
TabPanel.propTypes = { children: PropTypes.any, value: PropTypes.number, index: PropTypes.number };

// ==============================|| PRESET COLORS ||============================== //

const PRESET_COLORS = [
  { id: 'blue', value: '#1E3A8A' },
  { id: 'lightblue', value: '#60A5FA' },
  { id: 'sky', value: '#0EA5E9' },
  { id: 'purple', value: '#7C3AED' },
  { id: 'green', value: '#059669' },
  { id: 'red', value: '#EF4444' },
  { id: 'amber', value: '#F59E0B' },
  { id: 'teal', value: '#14B8A6' },
  { id: 'indigo', value: '#3f51b5' },
  { id: 'pink', value: '#e91e63' },
];

// ==============================|| COLOR PICKER ||============================== //

const ColorPicker = ({ value, onChange, label }) => {
  const isPreset = PRESET_COLORS.some(c => c.value === value);
  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2" color="text.secondary">{label}</Typography>
      <Stack direction="row" spacing={0.75} sx={{ flexWrap: 'wrap', gap: 0.75, alignItems: 'center' }}>
        {PRESET_COLORS.map((color) => (
          <Box
            key={color.id}
            onClick={() => onChange(color.value)}
            sx={{
              width: 28, height: 28, borderRadius: 1, cursor: 'pointer',
              bgcolor: color.value,
              border: '2px solid',
              borderColor: value === color.value ? 'text.primary' : 'divider',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.15s',
              '&:hover': { transform: 'scale(1.15)', borderColor: 'text.secondary' }
            }}
          >
            {value === color.value && <IconCheck size={14} color="white" />}
          </Box>
        ))}
        <Tooltip title="Cor personalizada">
          <Box
            sx={{
              width: 28, height: 28, borderRadius: 1, position: 'relative', overflow: 'hidden',
              bgcolor: !isPreset && value ? value : 'transparent', cursor: 'pointer',
              border: '2px solid',
              borderColor: !isPreset && value ? 'text.primary' : 'divider',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'all 0.15s',
              ...(!(!isPreset && value) && {
                background: 'conic-gradient(from 0deg, #f44336, #ff9800, #ffeb3b, #4caf50, #2196f3, #9c27b0, #f44336)',
              }),
              '&:hover': { transform: 'scale(1.15)', borderColor: 'text.secondary' }
            }}
          >
            <input
              type="color"
              value={value || '#2196f3'}
              onChange={(e) => onChange(e.target.value)}
              style={{ position: 'absolute', width: '100%', height: '100%', opacity: 0, cursor: 'pointer' }}
            />
            {!isPreset && value ? (
              <IconCheck size={14} color="white" />
            ) : (
              <IconColorSwatch size={14} color="white" />
            )}
          </Box>
        </Tooltip>
        {value && (
          <Tooltip title="Limpar cor">
            <IconButton size="small" onClick={() => onChange('')}>
              <IconTrash size={16} stroke={1.5} />
            </IconButton>
          </Tooltip>
        )}
      </Stack>
      {value && (
        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>{value}</Typography>
      )}
    </Stack>
  );
};
ColorPicker.propTypes = { value: PropTypes.string, onChange: PropTypes.func, label: PropTypes.string };

// ==============================|| IMAGE UPLOAD ||============================== //

const ImageUpload = ({ value, onUpload, onDelete, label, width = 120, height = 120, uploading = false }) => {
  const inputRef = useRef(null);
  const imageUrl = value ? (value.startsWith('http') ? value : `${BACKEND_URL}/public/${value}`) : null;

  return (
    <Stack spacing={1} sx={{ alignItems: 'center' }}>
      <Typography variant="subtitle2" color="text.secondary">{label}</Typography>
      <Card
        sx={{
          width, height, display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', position: 'relative', bgcolor: 'action.hover',
          border: '2px dashed', borderColor: 'divider', borderRadius: 2, overflow: 'hidden',
          transition: 'all 0.2s',
          '&:hover': { borderColor: 'primary.main', '& .overlay': { opacity: 1 } }
        }}
        onClick={() => !uploading && inputRef.current?.click()}
      >
        {uploading ? (
          <CircularProgress size={32} />
        ) : imageUrl ? (
          <>
            <CardMedia component="img" image={imageUrl} alt={label} sx={{ width: '100%', height: '100%', objectFit: 'contain' }} />
            <Box className="overlay" sx={{ position: 'absolute', inset: 0, bgcolor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, transition: 'opacity 0.2s' }}>
              <IconCloudUpload size={32} color="white" />
            </Box>
          </>
        ) : (
          <Stack sx={{ alignItems: 'center', gap: 0.5 }}>
            <IconCloudUpload size={28} color="#9e9e9e" />
            <Typography variant="caption" color="text.secondary">Clique para enviar</Typography>
          </Stack>
        )}
        <input ref={inputRef} type="file" accept="image/*" onChange={(e) => e.target.files?.[0] && onUpload(e.target.files[0])} style={{ display: 'none' }} />
      </Card>
      {value && !uploading && (
        <Tooltip title="Remover imagem">
          <IconButton size="small" color="error" onClick={(e) => { e.stopPropagation(); onDelete(); }}>
            <IconTrash size={16} stroke={1.5} />
          </IconButton>
        </Tooltip>
      )}
    </Stack>
  );
};
ImageUpload.propTypes = { value: PropTypes.string, onUpload: PropTypes.func, onDelete: PropTypes.func, label: PropTypes.string, width: PropTypes.number, height: PropTypes.number, uploading: PropTypes.bool };

// ==============================|| DEFAULT LANDING COLORS ||============================== //

const DEFAULT_LANDING_COLORS = {
  landingColorBackground: '#0f172a',
  landingColorPrimary: '#10b981',
  landingColorTextPrimary: '#ffffff',
  landingColorTextSecondary: '#94a3b8',
  landingColorBorder: '#1e293b'
};

// ==============================|| WHITELABEL PAGE ||============================== //

export default function WhitelabelPage() {
  const theme = useTheme();
  const { user } = useAuth();
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState({});
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const saveTimersRef = useRef({});
  const [settings, setSettings] = useState({
    appName: '',
    appLogoLight: '',
    appLogoDark: '',
    appLogoFavicon: '',
    primaryColorLight: '',
    primaryColorDark: '',
    landingHeroTitle: '',
    landingHeroSubtitle: '',
    landingHeroDescription: '',
    landingCtaText: '',
    landingHeroImage: '',
    landingShowFeatures: 'true',
    landingFeaturesTitle: '',
    landingFeatureImage1: '',
    landingFeatureImage2: '',
    landingFeatureImage3: '',
    landingShowPlans: 'true',
    landingPlansTitle: '',
    landingPlansSubtitle: '',
    landingFooterShow: 'true',
    landingFooterDescription: '',
    landingFooterCopyright: '',
    landingFooterIcon: '',
    landingFooterSocialTwitter: '',
    landingFooterSocialLinkedin: '',
    landingFooterSocialInstagram: '',
    landingFooterSocialFacebook: '',
    landingColorBackground: '',
    landingColorPrimary: '',
    landingColorTextPrimary: '',
    landingColorTextSecondary: '',
    landingColorBorder: ''
  });

  const showMessage = useCallback((message, severity = 'success') => {
    setSnackbar({ open: true, message, severity });
  }, []);

  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/settings');
      if (Array.isArray(data)) {
        const mapped = {};
        data.forEach(s => { if (s.key && s.key in settings) mapped[s.key] = s.value || ''; });
        setSettings(prev => ({ ...prev, ...mapped }));
      }
    } catch (err) {
      console.error('Error fetching settings:', err);
      showMessage('Erro ao carregar configurações', 'error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const handleChange = useCallback((key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  }, []);

  // Debounced auto-save for text fields
  const handleChangeDebounced = useCallback((key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    if (saveTimersRef.current[key]) clearTimeout(saveTimersRef.current[key]);
    saveTimersRef.current[key] = setTimeout(async () => {
      try {
        await api.put(`/settings/${key}`, { value: String(value ?? '') });
      } catch (err) {
        console.error(`Error auto-saving ${key}:`, err);
      }
    }, 1000);
  }, []);

  // Immediate save for switches and colors
  const handleSaveImmediate = useCallback(async (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    try {
      await api.put(`/settings/${key}`, { value: String(value ?? '') });
      // Apply theme colors in real-time
      if (key === 'primaryColorLight') {
        localStorage.setItem('primaryColorLight', value);
        if (document.documentElement) {
          document.documentElement.style.setProperty('--primaryColor', value);
        }
      }
      if (key === 'primaryColorDark') {
        localStorage.setItem('primaryColorDark', value);
      }
      if (key === 'appName') {
        localStorage.setItem('appName', value);
        document.title = value || 'HelpChats';
      }
    } catch (err) {
      console.error(`Error saving ${key}:`, err);
      showMessage('Erro ao salvar configuração', 'error');
    }
  }, [showMessage]);

  const handleSave = useCallback(async () => {
    setSaving(true);
    try {
      // Only save settings that have changed - batch save
      const promises = Object.entries(settings).map(([key, value]) =>
        api.put(`/settings/${key}`, { value: String(value ?? '') })
      );
      await Promise.all(promises);

      // Apply theme colors
      if (settings.primaryColorLight) {
        localStorage.setItem('primaryColorLight', settings.primaryColorLight);
      }
      if (settings.primaryColorDark) {
        localStorage.setItem('primaryColorDark', settings.primaryColorDark);
      }
      if (settings.appName) {
        localStorage.setItem('appName', settings.appName);
        document.title = settings.appName;
      }
      // Update favicon
      if (settings.appLogoFavicon) {
        const faviconUrl = `${BACKEND_URL}/public/${settings.appLogoFavicon}?v=${Date.now()}`;
        const link = document.querySelector("link[rel*='icon']") || document.createElement('link');
        link.type = 'image/x-icon';
        link.rel = 'shortcut icon';
        link.href = faviconUrl;
        if (!link.parentNode) document.getElementsByTagName('head')[0].appendChild(link);
      }

      showMessage('Configurações salvas com sucesso!');
    } catch (err) {
      console.error('Error saving settings:', err);
      showMessage('Erro ao salvar configurações', 'error');
    } finally {
      setSaving(false);
    }
  }, [settings, showMessage]);

  const handleRestoreDefaultColors = useCallback(async () => {
    try {
      const promises = Object.entries(DEFAULT_LANDING_COLORS).map(([key, value]) =>
        api.put(`/settings/${key}`, { value })
      );
      await Promise.all(promises);
      setSettings(prev => ({ ...prev, ...DEFAULT_LANDING_COLORS }));
      showMessage('Cores padrão restauradas com sucesso!');
    } catch (err) {
      console.error('Error restoring default colors:', err);
      showMessage('Erro ao restaurar cores padrão', 'error');
    }
  }, [showMessage]);

  const handleUploadLogo = useCallback(async (file, mode) => {
    const key = `appLogo${mode}`;
    setUploading(prev => ({ ...prev, [key]: true }));
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('mode', mode);
      formData.append('typeArch', 'logo');
      const { data } = await api.post('/settings-whitelabel/logo', formData);
      if (data) {
        setSettings(prev => ({ ...prev, [key]: data }));
        // Update favicon in real-time
        if (mode === 'Favicon') {
          const faviconUrl = `${BACKEND_URL}/public/${data}?v=${Date.now()}`;
          const link = document.querySelector("link[rel*='icon']") || document.createElement('link');
          link.type = 'image/x-icon';
          link.rel = 'shortcut icon';
          link.href = faviconUrl;
          if (!link.parentNode) document.getElementsByTagName('head')[0].appendChild(link);
        }
        showMessage('Logo enviado com sucesso!');
      }
    } catch (err) {
      console.error('Error uploading logo:', err);
      showMessage('Erro ao enviar logo', 'error');
    } finally {
      setUploading(prev => ({ ...prev, [key]: false }));
    }
  }, [showMessage]);

  const handleUploadLandingImage = useCallback(async (file, imageType) => {
    const keyMap = { Hero: 'landingHeroImage', Feature1: 'landingFeatureImage1', Feature2: 'landingFeatureImage2', Feature3: 'landingFeatureImage3' };
    const key = keyMap[imageType];
    setUploading(prev => ({ ...prev, [key]: true }));
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('imageType', imageType);
      formData.append('typeArch', 'logo');
      const { data } = await api.post('/settings-whitelabel/landing-image', formData);
      if (data) {
        setSettings(prev => ({ ...prev, [key]: data }));
        showMessage('Imagem enviada com sucesso!');
      }
    } catch (err) {
      console.error('Error uploading image:', err);
      showMessage('Erro ao enviar imagem', 'error');
    } finally {
      setUploading(prev => ({ ...prev, [key]: false }));
    }
  }, [showMessage]);

  const handleUploadFooterIcon = useCallback(async (file) => {
    setUploading(prev => ({ ...prev, landingFooterIcon: true }));
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('imageType', 'FooterIcon');
      formData.append('typeArch', 'logo');
      const { data } = await api.post('/settings-whitelabel/landing-image', formData);
      if (data) {
        setSettings(prev => ({ ...prev, landingFooterIcon: data }));
        showMessage('Ícone do footer enviado com sucesso!');
      }
    } catch (err) {
      console.error('Error uploading footer icon:', err);
      showMessage('Erro ao enviar ícone', 'error');
    } finally {
      setUploading(prev => ({ ...prev, landingFooterIcon: false }));
    }
  }, [showMessage]);

  const handleDeleteImage = useCallback(async (key) => {
    setSettings(prev => ({ ...prev, [key]: '' }));
    try {
      await api.put(`/settings/${key}`, { value: '' });
      showMessage('Imagem removida');
    } catch (err) {
      console.error('Error deleting image:', err);
    }
  }, [showMessage]);

  if (loading) {
    return (
      <MainCard title="Whitelabel">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
      </MainCard>
    );
  }

  return (
    <MainCard
      title={
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
          <IconPalette size={20} stroke={1.5} />
          <Typography variant="h3">Whitelabel</Typography>
        </Stack>
      }
      secondary={
        <Tooltip title="Recarregar">
          <IconButton onClick={fetchSettings}>
            <IconRefresh size={20} stroke={1.5} />
          </IconButton>
        </Tooltip>
      }
    >
      <Tabs
        value={tabValue}
        onChange={(e, v) => setTabValue(v)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab icon={<IconPhoto size={18} stroke={1.5} />} label="Identidade" iconPosition="start" />
        <Tab icon={<IconWorld size={18} stroke={1.5} />} label="Hero" iconPosition="start" />
        <Tab icon={<IconLayoutCards size={18} stroke={1.5} />} label="Seções" iconPosition="start" />
        <Tab icon={<IconFileText size={18} stroke={1.5} />} label="Footer" iconPosition="start" />
        <Tab icon={<IconColorSwatch size={18} stroke={1.5} />} label="Cores" iconPosition="start" />
      </Tabs>

      {/* Tab 0: Identidade */}
      <TabPanel value={tabValue} index={0}>
        <Stack spacing={3}>
          <SubCard title="Informações Básicas">
            <TextField
              fullWidth
              label="Nome da Aplicação"
              value={settings.appName}
              onChange={(e) => handleChangeDebounced('appName', e.target.value)}
              size="small"
              placeholder="Ex: MeuChat"
              helperText="Nome exibido no título da página e cabeçalho do sistema"
            />
          </SubCard>

          <SubCard title="Logos">
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Faça upload dos logos para personalizar a identidade visual do sistema. Recomendamos imagens PNG com fundo transparente.
            </Typography>
            <Grid container spacing={3} justifyContent="center">
              <Grid size={{ xs: 12, sm: 4 }}>
                <ImageUpload
                  label="Logo Modo Claro"
                  value={settings.appLogoLight}
                  onUpload={(f) => handleUploadLogo(f, 'Light')}
                  onDelete={() => handleDeleteImage('appLogoLight')}
                  uploading={uploading.appLogoLight}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <ImageUpload
                  label="Logo Modo Escuro"
                  value={settings.appLogoDark}
                  onUpload={(f) => handleUploadLogo(f, 'Dark')}
                  onDelete={() => handleDeleteImage('appLogoDark')}
                  uploading={uploading.appLogoDark}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <ImageUpload
                  label="Favicon"
                  value={settings.appLogoFavicon}
                  onUpload={(f) => handleUploadLogo(f, 'Favicon')}
                  onDelete={() => handleDeleteImage('appLogoFavicon')}
                  width={64}
                  height={64}
                  uploading={uploading.appLogoFavicon}
                />
              </Grid>
            </Grid>
          </SubCard>

          <SubCard title="Cores do Tema">
            <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
              Defina as cores primárias do sistema para os modos claro e escuro.
            </Typography>
            <Grid container spacing={4}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <ColorPicker
                  label="Cor Primária (Modo Claro)"
                  value={settings.primaryColorLight}
                  onChange={(v) => handleSaveImmediate('primaryColorLight', v)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <ColorPicker
                  label="Cor Primária (Modo Escuro)"
                  value={settings.primaryColorDark}
                  onChange={(v) => handleSaveImmediate('primaryColorDark', v)}
                />
              </Grid>
            </Grid>
          </SubCard>
        </Stack>
      </TabPanel>

      {/* Tab 1: Hero */}
      <TabPanel value={tabValue} index={1}>
        <SubCard title="Seção Hero da Landing Page">
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Configure o conteúdo principal que aparece no topo da sua landing page.
          </Typography>
          <Stack spacing={3}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Stack spacing={2}>
                  <TextField
                    fullWidth label="Título Principal" size="small"
                    value={settings.landingHeroTitle}
                    onChange={(e) => handleChangeDebounced('landingHeroTitle', e.target.value)}
                    placeholder="Ex: Transforme seu atendimento"
                  />
                  <TextField
                    fullWidth label="Subtítulo" size="small"
                    value={settings.landingHeroSubtitle}
                    onChange={(e) => handleChangeDebounced('landingHeroSubtitle', e.target.value)}
                    placeholder="Ex: A solução completa para sua empresa"
                  />
                  <TextField
                    fullWidth label="Descrição" size="small" multiline rows={3}
                    value={settings.landingHeroDescription}
                    onChange={(e) => handleChangeDebounced('landingHeroDescription', e.target.value)}
                    placeholder="Descrição detalhada do produto..."
                  />
                  <TextField
                    fullWidth label="Texto do Botão CTA" size="small"
                    value={settings.landingCtaText}
                    onChange={(e) => handleChangeDebounced('landingCtaText', e.target.value)}
                    placeholder="Ex: Começar Agora"
                  />
                </Stack>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                  <ImageUpload
                    label="Imagem do Hero"
                    value={settings.landingHeroImage}
                    onUpload={(f) => handleUploadLandingImage(f, 'Hero')}
                    onDelete={() => handleDeleteImage('landingHeroImage')}
                    width={280} height={180}
                    uploading={uploading.landingHeroImage}
                  />
                </Box>
              </Grid>
            </Grid>
          </Stack>
        </SubCard>
      </TabPanel>

      {/* Tab 2: Seções */}
      <TabPanel value={tabValue} index={2}>
        <Stack spacing={3}>
          <SubCard title="Seção de Features">
            <Stack spacing={3}>
              <FormControlLabel
                control={
                  <Switch
                    checked={settings.landingShowFeatures === 'true'}
                    onChange={(e) => handleSaveImmediate('landingShowFeatures', e.target.checked ? 'true' : 'false')}
                    color="primary"
                  />
                }
                label="Exibir seção de Features na landing page"
              />
              {settings.landingShowFeatures === 'true' && (
                <>
                  <TextField
                    fullWidth label="Título da Seção" size="small"
                    value={settings.landingFeaturesTitle}
                    onChange={(e) => handleChangeDebounced('landingFeaturesTitle', e.target.value)}
                    placeholder="Ex: Recursos Incríveis"
                  />
                  <Divider />
                  <Typography variant="subtitle2" color="text.secondary">Imagens das Features</Typography>
                  <Grid container spacing={3} justifyContent="center">
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <ImageUpload
                        label="Feature 1"
                        value={settings.landingFeatureImage1}
                        onUpload={(f) => handleUploadLandingImage(f, 'Feature1')}
                        onDelete={() => handleDeleteImage('landingFeatureImage1')}
                        uploading={uploading.landingFeatureImage1}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <ImageUpload
                        label="Feature 2"
                        value={settings.landingFeatureImage2}
                        onUpload={(f) => handleUploadLandingImage(f, 'Feature2')}
                        onDelete={() => handleDeleteImage('landingFeatureImage2')}
                        uploading={uploading.landingFeatureImage2}
                      />
                    </Grid>
                    <Grid size={{ xs: 12, sm: 4 }}>
                      <ImageUpload
                        label="Feature 3"
                        value={settings.landingFeatureImage3}
                        onUpload={(f) => handleUploadLandingImage(f, 'Feature3')}
                        onDelete={() => handleDeleteImage('landingFeatureImage3')}
                        uploading={uploading.landingFeatureImage3}
                      />
                    </Grid>
                  </Grid>
                </>
              )}
            </Stack>
          </SubCard>

          <SubCard title="Seção de Planos">
            <Stack spacing={3}>
              <FormControlLabel
                control={
                  <Switch
                    checked={settings.landingShowPlans === 'true'}
                    onChange={(e) => handleSaveImmediate('landingShowPlans', e.target.checked ? 'true' : 'false')}
                    color="primary"
                  />
                }
                label="Exibir seção de Planos na landing page"
              />
              {settings.landingShowPlans === 'true' && (
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <TextField
                      fullWidth label="Título da Seção" size="small"
                      value={settings.landingPlansTitle}
                      onChange={(e) => handleChangeDebounced('landingPlansTitle', e.target.value)}
                      placeholder="Ex: Nossos Planos"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <TextField
                      fullWidth label="Subtítulo" size="small"
                      value={settings.landingPlansSubtitle}
                      onChange={(e) => handleChangeDebounced('landingPlansSubtitle', e.target.value)}
                      placeholder="Ex: Escolha o plano ideal para você"
                    />
                  </Grid>
                </Grid>
              )}
            </Stack>
          </SubCard>
        </Stack>
      </TabPanel>

      {/* Tab 3: Footer */}
      <TabPanel value={tabValue} index={3}>
        <SubCard title="Footer da Landing Page">
          <Stack spacing={3}>
            <FormControlLabel
              control={
                <Switch
                  checked={settings.landingFooterShow === 'true'}
                  onChange={(e) => handleSaveImmediate('landingFooterShow', e.target.checked ? 'true' : 'false')}
                  color="primary"
                />
              }
              label="Exibir Footer na landing page"
            />
            {settings.landingFooterShow === 'true' && (
              <>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 8 }}>
                    <Stack spacing={2}>
                      <TextField
                        fullWidth label="Descrição do Footer" size="small" multiline rows={2}
                        value={settings.landingFooterDescription}
                        onChange={(e) => handleChangeDebounced('landingFooterDescription', e.target.value)}
                        placeholder="Breve descrição da empresa..."
                      />
                      <TextField
                        fullWidth label="Copyright" size="small"
                        value={settings.landingFooterCopyright}
                        onChange={(e) => handleChangeDebounced('landingFooterCopyright', e.target.value)}
                        placeholder="Ex: © 2025 Sua Empresa. Todos os direitos reservados."
                      />
                    </Stack>
                  </Grid>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                      <ImageUpload
                        label="Ícone do Footer"
                        value={settings.landingFooterIcon}
                        onUpload={(f) => handleUploadFooterIcon(f)}
                        onDelete={() => handleDeleteImage('landingFooterIcon')}
                        width={80} height={80}
                        uploading={uploading.landingFooterIcon}
                      />
                    </Box>
                  </Grid>
                </Grid>
                <Divider />
                <Typography variant="subtitle1">Redes Sociais</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                  Adicione os links das suas redes sociais para exibir no footer.
                </Typography>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth label="Twitter/X" size="small"
                      value={settings.landingFooterSocialTwitter}
                      onChange={(e) => handleChangeDebounced('landingFooterSocialTwitter', e.target.value)}
                      placeholder="https://twitter.com/..."
                      slotProps={{ input: { startAdornment: <IconBrandTwitter size={18} stroke={1.5} style={{ marginRight: 8, color: '#1DA1F2' }} /> } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth label="LinkedIn" size="small"
                      value={settings.landingFooterSocialLinkedin}
                      onChange={(e) => handleChangeDebounced('landingFooterSocialLinkedin', e.target.value)}
                      placeholder="https://linkedin.com/..."
                      slotProps={{ input: { startAdornment: <IconBrandLinkedin size={18} stroke={1.5} style={{ marginRight: 8, color: '#0A66C2' }} /> } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth label="Instagram" size="small"
                      value={settings.landingFooterSocialInstagram}
                      onChange={(e) => handleChangeDebounced('landingFooterSocialInstagram', e.target.value)}
                      placeholder="https://instagram.com/..."
                      slotProps={{ input: { startAdornment: <IconBrandInstagram size={18} stroke={1.5} style={{ marginRight: 8, color: '#E4405F' }} /> } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12, sm: 6 }}>
                    <TextField
                      fullWidth label="Facebook" size="small"
                      value={settings.landingFooterSocialFacebook}
                      onChange={(e) => handleChangeDebounced('landingFooterSocialFacebook', e.target.value)}
                      placeholder="https://facebook.com/..."
                      slotProps={{ input: { startAdornment: <IconBrandFacebook size={18} stroke={1.5} style={{ marginRight: 8, color: '#1877F2' }} /> } }}
                    />
                  </Grid>
                </Grid>
              </>
            )}
          </Stack>
        </SubCard>
      </TabPanel>

      {/* Tab 4: Cores */}
      <TabPanel value={tabValue} index={4}>
        <SubCard
          title="Cores da Landing Page"
          secondary={
            <Tooltip title="Restaurar cores padrão">
              <Button
                variant="outlined"
                size="small"
                startIcon={<IconRotateClockwise size={16} stroke={1.5} />}
                onClick={handleRestoreDefaultColors}
                sx={{ textTransform: 'none' }}
              >
                Restaurar Padrão
              </Button>
            </Tooltip>
          }
        >
          <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
            Personalize as cores da sua landing page. Deixe em branco para usar as cores padrão do tema.
          </Typography>
          <Grid container spacing={4}>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <ColorPicker
                label="Cor de Fundo"
                value={settings.landingColorBackground}
                onChange={(v) => handleSaveImmediate('landingColorBackground', v)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <ColorPicker
                label="Cor Primária"
                value={settings.landingColorPrimary}
                onChange={(v) => handleSaveImmediate('landingColorPrimary', v)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <ColorPicker
                label="Texto Primário"
                value={settings.landingColorTextPrimary}
                onChange={(v) => handleSaveImmediate('landingColorTextPrimary', v)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <ColorPicker
                label="Texto Secundário"
                value={settings.landingColorTextSecondary}
                onChange={(v) => handleSaveImmediate('landingColorTextSecondary', v)}
              />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
              <ColorPicker
                label="Cor das Bordas"
                value={settings.landingColorBorder}
                onChange={(v) => handleSaveImmediate('landingColorBorder', v)}
              />
            </Grid>
          </Grid>
        </SubCard>
      </TabPanel>

      <Divider sx={{ mt: 3 }} />
      <CardActions sx={{ justifyContent: 'flex-end', pt: 2 }}>
        <AnimateButton>
          <Button
            variant="contained"
            color="primary"
            onClick={handleSave}
            disabled={saving}
            startIcon={saving && <CircularProgress size={18} color="inherit" />}
          >
            {saving ? 'Salvando...' : 'Salvar Configurações'}
          </Button>
        </AnimateButton>
      </CardActions>

      <Snackbar
        open={snackbar.open}
        autoHideDuration={4000}
        onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert severity={snackbar.severity} onClose={() => setSnackbar(prev => ({ ...prev, open: false }))}>
          {snackbar.message}
        </Alert>
      </Snackbar>
    </MainCard>
  );
}
