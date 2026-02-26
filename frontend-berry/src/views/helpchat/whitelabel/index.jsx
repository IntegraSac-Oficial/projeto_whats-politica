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
import CardContent from '@mui/material/CardContent';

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
  IconRotateClockwise, IconCards, IconAdjustments, IconStar, IconApps,
  IconUsers, IconRocket, IconCode, IconCreditCard, IconPlus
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

// ==============================|| JSON LIST EDITOR ||============================== //

const JsonListEditor = ({ value, onChange, label, fields }) => {
  let items = [];
  try {
    const parsed = JSON.parse(value || '[]');
    if (Array.isArray(parsed)) items = parsed;
  } catch { /* keep empty */ }

  const handleItemChange = (index, key, val) => {
    const updated = [...items];
    if (fields) {
      updated[index] = { ...updated[index], [key]: val };
    } else {
      updated[index] = val;
    }
    onChange(JSON.stringify(updated));
  };

  const handleAdd = () => {
    const newItem = fields ? fields.reduce((acc, f) => ({ ...acc, [f.key]: '' }), {}) : '';
    onChange(JSON.stringify([...items, newItem]));
  };

  const handleRemove = (index) => {
    const updated = items.filter((_, i) => i !== index);
    onChange(JSON.stringify(updated));
  };

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="subtitle2" color="text.secondary">{label}</Typography>
        <Button size="small" startIcon={<IconPlus size={16} />} onClick={handleAdd} variant="outlined">
          Adicionar
        </Button>
      </Stack>
      {items.map((item, index) => (
        <Card key={index} variant="outlined" sx={{ p: 2 }}>
          <Stack spacing={1.5}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="caption" color="text.secondary">Item {index + 1}</Typography>
              <IconButton size="small" color="error" onClick={() => handleRemove(index)}>
                <IconTrash size={16} stroke={1.5} />
              </IconButton>
            </Stack>
            {fields ? (
              fields.map((field) => (
                <TextField
                  key={field.key}
                  fullWidth
                  size="small"
                  label={field.label}
                  value={item[field.key] || ''}
                  onChange={(e) => handleItemChange(index, field.key, e.target.value)}
                  multiline={field.multiline || false}
                  rows={field.multiline ? 2 : 1}
                />
              ))
            ) : (
              <TextField
                fullWidth
                size="small"
                label="Texto"
                value={typeof item === 'string' ? item : ''}
                onChange={(e) => handleItemChange(index, null, e.target.value)}
              />
            )}
          </Stack>
        </Card>
      ))}
      {items.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
          Nenhum item adicionado. Clique em &quot;Adicionar&quot; para começar.
        </Typography>
      )}
    </Stack>
  );
};
JsonListEditor.propTypes = { value: PropTypes.string, onChange: PropTypes.func, label: PropTypes.string, fields: PropTypes.array };

// ==============================|| NESTED JSON LIST EDITOR (for footerColumns) ||============================== //

const FooterColumnsEditor = ({ value, onChange }) => {
  let columns = [];
  try {
    const parsed = JSON.parse(value || '[]');
    if (Array.isArray(parsed)) columns = parsed;
  } catch { /* keep empty */ }

  const handleColumnChange = (colIdx, key, val) => {
    const updated = [...columns];
    updated[colIdx] = { ...updated[colIdx], [key]: val };
    onChange(JSON.stringify(updated));
  };

  const handleAddColumn = () => {
    onChange(JSON.stringify([...columns, { title: '', links: [] }]));
  };

  const handleRemoveColumn = (colIdx) => {
    onChange(JSON.stringify(columns.filter((_, i) => i !== colIdx)));
  };

  const handleLinkChange = (colIdx, linkIdx, key, val) => {
    const updated = [...columns];
    const links = [...(updated[colIdx].links || [])];
    links[linkIdx] = { ...links[linkIdx], [key]: val };
    updated[colIdx] = { ...updated[colIdx], links };
    onChange(JSON.stringify(updated));
  };

  const handleAddLink = (colIdx) => {
    const updated = [...columns];
    updated[colIdx] = { ...updated[colIdx], links: [...(updated[colIdx].links || []), { label: '', url: '' }] };
    onChange(JSON.stringify(updated));
  };

  const handleRemoveLink = (colIdx, linkIdx) => {
    const updated = [...columns];
    updated[colIdx] = { ...updated[colIdx], links: (updated[colIdx].links || []).filter((_, i) => i !== linkIdx) };
    onChange(JSON.stringify(updated));
  };

  return (
    <Stack spacing={2}>
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="subtitle2" color="text.secondary">Colunas do Footer</Typography>
        <Button size="small" startIcon={<IconPlus size={16} />} onClick={handleAddColumn} variant="outlined">
          Adicionar Coluna
        </Button>
      </Stack>
      {columns.map((col, colIdx) => (
        <Card key={colIdx} variant="outlined" sx={{ p: 2 }}>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="caption" color="text.secondary">Coluna {colIdx + 1}</Typography>
              <IconButton size="small" color="error" onClick={() => handleRemoveColumn(colIdx)}>
                <IconTrash size={16} stroke={1.5} />
              </IconButton>
            </Stack>
            <TextField
              fullWidth size="small" label="Título da Coluna"
              value={col.title || ''}
              onChange={(e) => handleColumnChange(colIdx, 'title', e.target.value)}
            />
            <Divider />
            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="caption" color="text.secondary">Links</Typography>
              <Button size="small" startIcon={<IconPlus size={14} />} onClick={() => handleAddLink(colIdx)} variant="text">
                Adicionar Link
              </Button>
            </Stack>
            {(col.links || []).map((link, linkIdx) => (
              <Stack key={linkIdx} direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <TextField
                  size="small" label="Label" value={link.label || ''}
                  onChange={(e) => handleLinkChange(colIdx, linkIdx, 'label', e.target.value)}
                  sx={{ flex: 1 }}
                />
                <TextField
                  size="small" label="URL" value={link.url || ''}
                  onChange={(e) => handleLinkChange(colIdx, linkIdx, 'url', e.target.value)}
                  sx={{ flex: 1 }}
                />
                <IconButton size="small" color="error" onClick={() => handleRemoveLink(colIdx, linkIdx)}>
                  <IconTrash size={16} stroke={1.5} />
                </IconButton>
              </Stack>
            ))}
          </Stack>
        </Card>
      ))}
      {columns.length === 0 && (
        <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 2 }}>
          Nenhuma coluna adicionada. Clique em &quot;Adicionar Coluna&quot; para começar.
        </Typography>
      )}
    </Stack>
  );
};
FooterColumnsEditor.propTypes = { value: PropTypes.string, onChange: PropTypes.func };

// ==============================|| DEFAULT LANDING COLORS ||============================== //

const DEFAULT_LANDING_COLORS = {
  landingColorBackground: '#0f172a',
  landingColorPrimary: '#10b981',
  landingColorTextPrimary: '#ffffff',
  landingColorTextSecondary: '#94a3b8',
  landingColorBorder: '#1e293b'
};

// ==============================|| DEFAULTS PER TAB ||============================== //

const DEFAULTS_TAB_IDENTITY = {
  appName: '',
  appLogoLight: '',
  appLogoDark: '',
  appLogoFavicon: '',
  primaryColorLight: '',
  primaryColorDark: ''
};

const DEFAULTS_TAB_HERO = {
  landingHeroTitle: 'Bem-vindo ao HelpchatsV2',
  landingHeroSubtitle: 'Sua solução completa para atendimento ao cliente',
  landingHeroDescription: 'Gerencie tickets, organize conversas e ofereça suporte excepcional aos seus clientes.',
  landingCtaText: 'Começar Agora',
  landingHeroImage: ''
};

const DEFAULTS_TAB_CARDS = {
  landingShowCards: 'true',
  landingCard1Title: 'Atendimentos', landingCard1Count: '10.000+',
  landingCard2Title: 'Integrações', landingCard2Count: '15+',
  landingCard3Title: 'Empresas', landingCard3Count: '500+'
};

const DEFAULTS_TAB_CUSTOMIZE = {
  landingShowCustomize: 'true',
  landingCustomizeTitle1: 'Fácil de Configurar e Usar',
  landingCustomizeDescription1: 'O HelpChats foi projetado para que qualquer equipe consiga configurar e começar a atender em minutos, sem complicação.',
  landingCustomizeItems1: JSON.stringify(['Painel administrativo intuitivo e organizado.', 'Configuração de filas e setores em poucos cliques.', 'Personalização completa de cores e identidade visual.', 'Múltiplos canais de atendimento integrados.', 'Automações configuráveis sem necessidade de código.']),
  landingCustomizeTitle2: 'Inteligência Artificial Integrada',
  landingCustomizeDescription2: 'Automatize respostas, classifique conversas e agilize o atendimento com IA de ponta integrada nativamente.',
  landingCustomizeItems2: JSON.stringify(['Agentes de IA para respostas automáticas.', 'Classificação inteligente de mensagens.', 'Fluxos de atendimento com IA.', 'Análise de sentimento em tempo real.', 'Sugestões de respostas para atendentes.']),
  landingCustomizeImage1: '',
  landingCustomizeImage2: ''
};

const DEFAULTS_TAB_FEATURES = {
  landingShowFeatures: 'true',
  landingFeaturesTitle: 'Recursos Poderosos',
  landingFeaturesSubtitle: 'Uma plataforma completa para gerenciar o atendimento ao cliente da sua empresa, com recursos avançados e fáceis de usar.',
  landingFeatureImage1: '', landingFeatureImage2: '', landingFeatureImage3: '',
  landingFeature1Title: 'Atendimento Multicanal',
  landingFeature1Caption: 'Gerencie conversas do WhatsApp, Telegram e outros canais em uma única interface unificada e intuitiva.',
  landingFeature2Title: 'Automação com Fluxos',
  landingFeature2Caption: 'Crie fluxos de atendimento automatizados com nosso editor visual drag-and-drop, sem precisar programar.',
  landingFeature3Title: 'Gestão de Equipes',
  landingFeature3Caption: 'Organize sua equipe em filas, setores e permissões para garantir que cada cliente seja atendido pelo especialista certo.',
  landingFeature4Title: 'Relatórios e Métricas',
  landingFeature4Caption: 'Acompanhe o desempenho da sua equipe com dashboards em tempo real, relatórios detalhados e indicadores de performance.',
  landingFeature4Image: '',
  landingFeature5Title: 'CRM e Pipeline',
  landingFeature5Caption: 'Gerencie oportunidades de negócio com pipeline visual estilo Kanban, integrado diretamente às conversas de atendimento.',
  landingFeature5Image: '',
  landingFeature6Title: 'Campanhas em Massa',
  landingFeature6Caption: 'Envie mensagens em massa para listas de contatos segmentadas, com agendamento e acompanhamento de entregas.',
  landingFeature6Image: ''
};

const DEFAULTS_TAB_APPS = {
  landingShowApps: 'true',
  landingAppsTitle: 'Módulos Integrados',
  landingAppsSubtitle: 'O HelpChats possui módulos completos como Chat, CRM, Kanban, Campanhas, Agendamentos, Catálogo e muito mais.',
  landingAppsItems: JSON.stringify([{title:'Dashboard',image:''},{title:'Tickets de Atendimento',image:''},{title:'Chat em Tempo Real',image:''},{title:'Contatos e CRM',image:''},{title:'Pipeline Kanban',image:''},{title:'Campanhas',image:''},{title:'Agendamentos',image:''},{title:'Catálogo de Produtos',image:''},{title:'Relatórios',image:''},{title:'Flow Builder',image:''},{title:'Integrações',image:''}])
};

const DEFAULTS_TAB_TESTIMONIALS = {
  landingShowTestimonials: 'true',
  landingTestimonialsTitle: 'Depoimentos',
  landingTestimonialsSubtitle: 'Veja o que nossos clientes dizem sobre a experiência com o HelpChats.',
  landingTestimonialsItems: JSON.stringify([{name:'CARLOS M.',tag:'@Atendimento',content:'O HelpChats transformou nosso atendimento. Conseguimos reduzir o tempo de resposta em 70% e nossos clientes estão muito mais satisfeitos com o suporte.',view:1},{name:'ANA P.',tag:'@Automação',content:'Os fluxos automatizados são incríveis. Configuramos chatbots que resolvem 60% das dúvidas sem precisar de um atendente humano. Recomendo muito!',view:1},{name:'ROBERTO S.',tag:'@Gestão',content:'A visão unificada de todos os canais e os relatórios detalhados nos deram controle total sobre a operação de atendimento. Ferramenta essencial.',view:1}])
};

const DEFAULTS_TAB_STARTUP = {
  landingShowStartup: 'true',
  landingStartupTitle: 'Escolha o HelpChats para',
  landingStartupItems: JSON.stringify(['Atendimento Inteligente','Automação Completa','Gestão Eficiente','Suporte Multicanal','Escalabilidade','Resultados Reais'])
};

const DEFAULTS_TAB_FRAMEWORKS = {
  landingShowFrameworks: 'true',
  landingFrameworksTitle: 'Integrações disponíveis',
  landingFrameworksSubtitle: 'Conecte o HelpChats com as ferramentas que sua equipe já utiliza.',
  landingFrameworksItems: JSON.stringify([{title:'WhatsApp',logo:'',link:'#'},{title:'Telegram',logo:'',link:'#'},{title:'Instagram',logo:'',link:'#'},{title:'Facebook',logo:'',link:'#'},{title:'E-mail',logo:'',link:'#'},{title:'API REST',logo:'',link:'#'},{title:'Webhooks',logo:'',link:'#'},{title:'Zapier',logo:'',link:'#'}])
};

const DEFAULTS_TAB_PLANS = {
  landingShowPlans: 'true',
  landingPlansTitle: 'Escolha seu Plano',
  landingPlansSubtitle: 'Planos flexíveis para atender sua necessidade'
};

const DEFAULTS_TAB_FOOTER = {
  landingFooterShow: 'true',
  landingFooterDescription: 'A solução definitiva para empresas que buscam excelência no atendimento via WhatsApp utilizando o poder da Inteligência Artificial.',
  landingFooterCopyright: `© ${new Date().getFullYear()} HelpchatsV2. Todos os direitos reservados.`,
  landingFooterIcon: '',
  landingFooterSocialTwitter: '',
  landingFooterSocialLinkedin: '',
  landingFooterSocialInstagram: '',
  landingFooterSocialFacebook: '',
  landingFooterColumns: JSON.stringify([{title:'Produto',links:[{label:'Recursos',url:'#'},{label:'Preços',url:'#'},{label:'Integrações',url:'#'}]},{title:'Suporte',links:[{label:'Central de Ajuda',url:'#'},{label:'Documentação',url:'#'},{label:'Contato',url:'#'}]},{title:'Legal',links:[{label:'Termos de Uso',url:'#'},{label:'Privacidade',url:'#'},{label:'LGPD',url:'#'}]}])
};

// ==============================|| WHITELABEL PAGE ||============================== //

export default function WhitelabelPage({ embedded = false }) {
  const theme = useTheme();
  const { user } = useAuth();
  const [tabValue, setTabValue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState({});
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });
  const saveTimersRef = useRef({});
  const [settings, setSettings] = useState({
    // Identidade
    appName: '',
    appLogoLight: '',
    appLogoDark: '',
    appLogoFavicon: '',
    primaryColorLight: '',
    primaryColorDark: '',
    // Hero
    landingHeroTitle: '',
    landingHeroSubtitle: '',
    landingHeroDescription: '',
    landingCtaText: '',
    landingHeroImage: '',
    // Cards
    landingShowCards: 'true',
    landingCard1Title: '',
    landingCard1Count: '',
    landingCard2Title: '',
    landingCard2Count: '',
    landingCard3Title: '',
    landingCard3Count: '',
    // Personalização (Customize)
    landingShowCustomize: 'true',
    landingCustomizeTitle1: '',
    landingCustomizeDescription1: '',
    landingCustomizeItems1: '',
    landingCustomizeTitle2: '',
    landingCustomizeDescription2: '',
    landingCustomizeItems2: '',
    landingCustomizeImage1: '',
    landingCustomizeImage2: '',
    // Features
    landingShowFeatures: 'true',
    landingFeaturesTitle: '',
    landingFeaturesSubtitle: '',
    landingFeatureImage1: '',
    landingFeatureImage2: '',
    landingFeatureImage3: '',
    landingFeature1Title: '',
    landingFeature1Caption: '',
    landingFeature2Title: '',
    landingFeature2Caption: '',
    landingFeature3Title: '',
    landingFeature3Caption: '',
    landingFeature4Title: '',
    landingFeature4Caption: '',
    landingFeature4Image: '',
    landingFeature5Title: '',
    landingFeature5Caption: '',
    landingFeature5Image: '',
    landingFeature6Title: '',
    landingFeature6Caption: '',
    landingFeature6Image: '',
    // Apps (PreBuildDashBoard)
    landingShowApps: 'true',
    landingAppsTitle: '',
    landingAppsSubtitle: '',
    landingAppsItems: '',
    // Depoimentos (PeopleSection)
    landingShowTestimonials: 'true',
    landingTestimonialsTitle: '',
    landingTestimonialsSubtitle: '',
    landingTestimonialsItems: '',
    // Startup
    landingShowStartup: 'true',
    landingStartupTitle: '',
    landingStartupItems: '',
    // Frameworks
    landingShowFrameworks: 'true',
    landingFrameworksTitle: '',
    landingFrameworksSubtitle: '',
    landingFrameworksItems: '',
    // Planos
    landingShowPlans: 'true',
    landingPlansTitle: '',
    landingPlansSubtitle: '',
    // Footer
    landingFooterShow: 'true',
    landingFooterDescription: '',
    landingFooterCopyright: '',
    landingFooterIcon: '',
    landingFooterSocialTwitter: '',
    landingFooterSocialLinkedin: '',
    landingFooterSocialInstagram: '',
    landingFooterSocialFacebook: '',
    landingFooterColumns: '',
    // Cores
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
        data.forEach(s => {
          if (s.key && s.key in settings) {
            mapped[s.key] = (s.value !== null && s.value !== undefined) ? s.value : '';
          }
        });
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
      const promises = Object.entries(settings).map(([key, value]) =>
        api.put(`/settings/${key}`, { value: String(value ?? '') })
      );
      await Promise.all(promises);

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

  const handleRestoreDefaults = useCallback(async (defaults, label) => {
    try {
      const promises = Object.entries(defaults).map(([key, value]) =>
        api.put(`/settings/${key}`, { value: String(value ?? '') })
      );
      await Promise.all(promises);
      setSettings(prev => ({ ...prev, ...defaults }));
      showMessage(`${label} restaurado com sucesso!`);
    } catch (err) {
      console.error('Error restoring defaults:', err);
      showMessage(`Erro ao restaurar ${label}`, 'error');
    }
  }, [showMessage]);

  const RestoreButton = ({ defaults, label }) => (
    <Tooltip title={`Restaurar padrão: ${label}`}>
      <Button
        variant="outlined"
        size="small"
        startIcon={<IconRotateClockwise size={16} stroke={1.5} />}
        onClick={() => handleRestoreDefaults(defaults, label)}
        sx={{ textTransform: 'none' }}
      >
        Restaurar Padrão
      </Button>
    </Tooltip>
  );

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
    const keyMap = {
      Hero: 'landingHeroImage',
      Feature1: 'landingFeatureImage1',
      Feature2: 'landingFeatureImage2',
      Feature3: 'landingFeatureImage3',
      Feature4: 'landingFeature4Image',
      Feature5: 'landingFeature5Image',
      Feature6: 'landingFeature6Image',
      Customize1: 'landingCustomizeImage1',
      Customize2: 'landingCustomizeImage2',
      FooterIcon: 'landingFooterIcon'
    };
    const key = keyMap[imageType];
    if (!key) return;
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
    if (embedded) {
      return <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>;
    }
    return (
      <MainCard title="Whitelabel">
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}><CircularProgress /></Box>
      </MainCard>
    );
  }

  const content = (
    <>
      <Tabs
        value={tabValue}
        onChange={(e, v) => setTabValue(v)}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ borderBottom: 1, borderColor: 'divider' }}
      >
        <Tab icon={<IconPhoto size={18} stroke={1.5} />} label="Identidade" iconPosition="start" />
        <Tab icon={<IconWorld size={18} stroke={1.5} />} label="Hero" iconPosition="start" />
        <Tab icon={<IconCards size={18} stroke={1.5} />} label="Cards" iconPosition="start" />
        <Tab icon={<IconAdjustments size={18} stroke={1.5} />} label="Personalização" iconPosition="start" />
        <Tab icon={<IconStar size={18} stroke={1.5} />} label="Features" iconPosition="start" />
        <Tab icon={<IconApps size={18} stroke={1.5} />} label="Apps" iconPosition="start" />
        <Tab icon={<IconUsers size={18} stroke={1.5} />} label="Depoimentos" iconPosition="start" />
        <Tab icon={<IconRocket size={18} stroke={1.5} />} label="Startup" iconPosition="start" />
        <Tab icon={<IconCode size={18} stroke={1.5} />} label="Frameworks" iconPosition="start" />
        <Tab icon={<IconCreditCard size={18} stroke={1.5} />} label="Planos" iconPosition="start" />
        <Tab icon={<IconFileText size={18} stroke={1.5} />} label="Footer" iconPosition="start" />
        <Tab icon={<IconColorSwatch size={18} stroke={1.5} />} label="Cores" iconPosition="start" />
      </Tabs>

      {/* Tab 0: Identidade */}
      <TabPanel value={tabValue} index={0}>
        <Stack spacing={3}>
          <SubCard title="Informações Básicas" secondary={<RestoreButton defaults={DEFAULTS_TAB_IDENTITY} label="Identidade" />}>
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
        <SubCard title="Seção Hero da Landing Page" secondary={<RestoreButton defaults={DEFAULTS_TAB_HERO} label="Hero" />}>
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

      {/* Tab 2: Cards */}
      <TabPanel value={tabValue} index={2}>
        <SubCard title="Seção de Cards (Estatísticas)" secondary={<RestoreButton defaults={DEFAULTS_TAB_CARDS} label="Cards" />}>
          <Stack spacing={3}>
            <FormControlLabel
              control={
                <Switch
                  checked={settings.landingShowCards === 'true'}
                  onChange={(e) => handleSaveImmediate('landingShowCards', e.target.checked ? 'true' : 'false')}
                  color="primary"
                />
              }
              label="Exibir seção de Cards na landing page"
            />
            {settings.landingShowCards === 'true' && (
              <Grid container spacing={2}>
                {[1, 2, 3].map((n) => (
                  <Grid key={n} size={{ xs: 12, md: 4 }}>
                    <SubCard title={`Card ${n}`}>
                      <Stack spacing={2}>
                        <TextField
                          fullWidth label="Título" size="small"
                          value={settings[`landingCard${n}Title`]}
                          onChange={(e) => handleChangeDebounced(`landingCard${n}Title`, e.target.value)}
                          placeholder="Ex: Componentes"
                        />
                        <TextField
                          fullWidth label="Contagem" size="small"
                          value={settings[`landingCard${n}Count`]}
                          onChange={(e) => handleChangeDebounced(`landingCard${n}Count`, e.target.value)}
                          placeholder="Ex: 150+"
                        />
                      </Stack>
                    </SubCard>
                  </Grid>
                ))}
              </Grid>
            )}
          </Stack>
        </SubCard>
      </TabPanel>

      {/* Tab 3: Personalização (CustomizeSection) */}
      <TabPanel value={tabValue} index={3}>
        <SubCard title="Seção de Personalização" secondary={<RestoreButton defaults={DEFAULTS_TAB_CUSTOMIZE} label="Personalização" />}>
          <Stack spacing={3}>
            <FormControlLabel
              control={
                <Switch
                  checked={settings.landingShowCustomize === 'true'}
                  onChange={(e) => handleSaveImmediate('landingShowCustomize', e.target.checked ? 'true' : 'false')}
                  color="primary"
                />
              }
              label="Exibir seção de Personalização na landing page"
            />
            {settings.landingShowCustomize === 'true' && (
              <>
                <Divider />
                <Typography variant="subtitle1">Bloco 1</Typography>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 8 }}>
                    <Stack spacing={2}>
                      <TextField
                        fullWidth label="Título (Bloco 1)" size="small"
                        value={settings.landingCustomizeTitle1}
                        onChange={(e) => handleChangeDebounced('landingCustomizeTitle1', e.target.value)}
                        placeholder="Ex: Powerful & Easy to Customize"
                      />
                      <TextField
                        fullWidth label="Descrição (Bloco 1)" size="small" multiline rows={2}
                        value={settings.landingCustomizeDescription1}
                        onChange={(e) => handleChangeDebounced('landingCustomizeDescription1', e.target.value)}
                      />
                    </Stack>
                  </Grid>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                      <ImageUpload
                        label="Imagem Bloco 1"
                        value={settings.landingCustomizeImage1}
                        onUpload={(f) => handleUploadLandingImage(f, 'Customize1')}
                        onDelete={() => handleDeleteImage('landingCustomizeImage1')}
                        uploading={uploading.landingCustomizeImage1}
                      />
                    </Box>
                  </Grid>
                </Grid>
                <JsonListEditor
                  label="Itens do Checklist (Bloco 1)"
                  value={settings.landingCustomizeItems1}
                  onChange={(v) => handleChangeDebounced('landingCustomizeItems1', v)}
                  fields={null}
                />

                <Divider />
                <Typography variant="subtitle1">Bloco 2</Typography>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 8 }}>
                    <Stack spacing={2}>
                      <TextField
                        fullWidth label="Título (Bloco 2)" size="small"
                        value={settings.landingCustomizeTitle2}
                        onChange={(e) => handleChangeDebounced('landingCustomizeTitle2', e.target.value)}
                        placeholder="Ex: Design Figma"
                      />
                      <TextField
                        fullWidth label="Descrição (Bloco 2)" size="small" multiline rows={2}
                        value={settings.landingCustomizeDescription2}
                        onChange={(e) => handleChangeDebounced('landingCustomizeDescription2', e.target.value)}
                      />
                    </Stack>
                  </Grid>
                  <Grid size={{ xs: 12, md: 4 }}>
                    <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                      <ImageUpload
                        label="Imagem Bloco 2"
                        value={settings.landingCustomizeImage2}
                        onUpload={(f) => handleUploadLandingImage(f, 'Customize2')}
                        onDelete={() => handleDeleteImage('landingCustomizeImage2')}
                        uploading={uploading.landingCustomizeImage2}
                      />
                    </Box>
                  </Grid>
                </Grid>
                <JsonListEditor
                  label="Itens do Checklist (Bloco 2)"
                  value={settings.landingCustomizeItems2}
                  onChange={(v) => handleChangeDebounced('landingCustomizeItems2', v)}
                  fields={null}
                />
              </>
            )}
          </Stack>
        </SubCard>
      </TabPanel>

      {/* Tab 4: Features */}
      <TabPanel value={tabValue} index={4}>
        <SubCard title="Seção de Features" secondary={<RestoreButton defaults={DEFAULTS_TAB_FEATURES} label="Features" />}>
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
                <TextField
                  fullWidth label="Subtítulo da Seção" size="small"
                  value={settings.landingFeaturesSubtitle}
                  onChange={(e) => handleChangeDebounced('landingFeaturesSubtitle', e.target.value)}
                  placeholder="Ex: Tudo que você precisa para seu projeto"
                />
                <Divider />
                <Typography variant="subtitle2" color="text.secondary">Features (6 cards)</Typography>
                <Grid container spacing={2}>
                  {[1, 2, 3, 4, 5, 6].map((n) => {
                    const imgKey = n <= 3 ? `landingFeatureImage${n}` : `landingFeature${n}Image`;
                    return (
                      <Grid key={n} size={{ xs: 12, md: 6 }}>
                        <SubCard title={`Feature ${n}`}>
                          <Stack spacing={2}>
                            <TextField
                              fullWidth label="Título" size="small"
                              value={settings[`landingFeature${n}Title`]}
                              onChange={(e) => handleChangeDebounced(`landingFeature${n}Title`, e.target.value)}
                            />
                            <TextField
                              fullWidth label="Descrição" size="small" multiline rows={2}
                              value={settings[`landingFeature${n}Caption`]}
                              onChange={(e) => handleChangeDebounced(`landingFeature${n}Caption`, e.target.value)}
                            />
                            <Box sx={{ display: 'flex', justifyContent: 'center' }}>
                              <ImageUpload
                                label={`Imagem Feature ${n}`}
                                value={settings[imgKey]}
                                onUpload={(f) => handleUploadLandingImage(f, `Feature${n}`)}
                                onDelete={() => handleDeleteImage(imgKey)}
                                uploading={uploading[imgKey]}
                              />
                            </Box>
                          </Stack>
                        </SubCard>
                      </Grid>
                    );
                  })}
                </Grid>
              </>
            )}
          </Stack>
        </SubCard>
      </TabPanel>

      {/* Tab 5: Apps (PreBuildDashBoard) */}
      <TabPanel value={tabValue} index={5}>
        <SubCard title="Seção de Apps (Dashboard)" secondary={<RestoreButton defaults={DEFAULTS_TAB_APPS} label="Apps" />}>
          <Stack spacing={3}>
            <FormControlLabel
              control={
                <Switch
                  checked={settings.landingShowApps === 'true'}
                  onChange={(e) => handleSaveImmediate('landingShowApps', e.target.checked ? 'true' : 'false')}
                  color="primary"
                />
              }
              label="Exibir seção de Apps na landing page"
            />
            {settings.landingShowApps === 'true' && (
              <>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <TextField
                      fullWidth label="Título" size="small"
                      value={settings.landingAppsTitle}
                      onChange={(e) => handleChangeDebounced('landingAppsTitle', e.target.value)}
                      placeholder="Ex: Explore Starter Apps"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <TextField
                      fullWidth label="Subtítulo" size="small"
                      value={settings.landingAppsSubtitle}
                      onChange={(e) => handleChangeDebounced('landingAppsSubtitle', e.target.value)}
                      placeholder="Ex: Aplicações pré-construídas"
                    />
                  </Grid>
                </Grid>
                <Divider />
                <JsonListEditor
                  label="Itens do Carrossel (título + URL da imagem)"
                  value={settings.landingAppsItems}
                  onChange={(v) => handleChangeDebounced('landingAppsItems', v)}
                  fields={[
                    { key: 'title', label: 'Título' },
                    { key: 'image', label: 'URL da Imagem' }
                  ]}
                />
              </>
            )}
          </Stack>
        </SubCard>
      </TabPanel>

      {/* Tab 6: Depoimentos (PeopleSection) */}
      <TabPanel value={tabValue} index={6}>
        <SubCard title="Seção de Depoimentos" secondary={<RestoreButton defaults={DEFAULTS_TAB_TESTIMONIALS} label="Depoimentos" />}>
          <Stack spacing={3}>
            <FormControlLabel
              control={
                <Switch
                  checked={settings.landingShowTestimonials === 'true'}
                  onChange={(e) => handleSaveImmediate('landingShowTestimonials', e.target.checked ? 'true' : 'false')}
                  color="primary"
                />
              }
              label="Exibir seção de Depoimentos na landing page"
            />
            {settings.landingShowTestimonials === 'true' && (
              <>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <TextField
                      fullWidth label="Título" size="small"
                      value={settings.landingTestimonialsTitle}
                      onChange={(e) => handleChangeDebounced('landingTestimonialsTitle', e.target.value)}
                      placeholder="Ex: O que dizem nossos clientes"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <TextField
                      fullWidth label="Subtítulo" size="small"
                      value={settings.landingTestimonialsSubtitle}
                      onChange={(e) => handleChangeDebounced('landingTestimonialsSubtitle', e.target.value)}
                      placeholder="Ex: Depoimentos reais"
                    />
                  </Grid>
                </Grid>
                <Divider />
                <JsonListEditor
                  label="Depoimentos (nome, cargo, avaliação)"
                  value={settings.landingTestimonialsItems}
                  onChange={(v) => handleChangeDebounced('landingTestimonialsItems', v)}
                  fields={[
                    { key: 'name', label: 'Nome' },
                    { key: 'role', label: 'Cargo / Empresa' },
                    { key: 'review', label: 'Depoimento', multiline: true }
                  ]}
                />
              </>
            )}
          </Stack>
        </SubCard>
      </TabPanel>

      {/* Tab 7: Startup */}
      <TabPanel value={tabValue} index={7}>
        <SubCard title="Seção Startup (Texto Rotativo)" secondary={<RestoreButton defaults={DEFAULTS_TAB_STARTUP} label="Startup" />}>
          <Stack spacing={3}>
            <FormControlLabel
              control={
                <Switch
                  checked={settings.landingShowStartup === 'true'}
                  onChange={(e) => handleSaveImmediate('landingShowStartup', e.target.checked ? 'true' : 'false')}
                  color="primary"
                />
              }
              label="Exibir seção Startup na landing page"
            />
            {settings.landingShowStartup === 'true' && (
              <>
                <TextField
                  fullWidth label="Título Estático" size="small"
                  value={settings.landingStartupTitle}
                  onChange={(e) => handleChangeDebounced('landingStartupTitle', e.target.value)}
                  placeholder="Ex: Choose Berry for"
                />
                <Divider />
                <JsonListEditor
                  label="Textos Rotativos (cada item é um texto que aparece no slider)"
                  value={settings.landingStartupItems}
                  onChange={(v) => handleChangeDebounced('landingStartupItems', v)}
                  fields={null}
                />
              </>
            )}
          </Stack>
        </SubCard>
      </TabPanel>

      {/* Tab 8: Frameworks */}
      <TabPanel value={tabValue} index={8}>
        <SubCard title="Seção de Frameworks" secondary={<RestoreButton defaults={DEFAULTS_TAB_FRAMEWORKS} label="Frameworks" />}>
          <Stack spacing={3}>
            <FormControlLabel
              control={
                <Switch
                  checked={settings.landingShowFrameworks === 'true'}
                  onChange={(e) => handleSaveImmediate('landingShowFrameworks', e.target.checked ? 'true' : 'false')}
                  color="primary"
                />
              }
              label="Exibir seção de Frameworks na landing page"
            />
            {settings.landingShowFrameworks === 'true' && (
              <>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <TextField
                      fullWidth label="Título" size="small"
                      value={settings.landingFrameworksTitle}
                      onChange={(e) => handleChangeDebounced('landingFrameworksTitle', e.target.value)}
                      placeholder="Ex: Technologies we support"
                    />
                  </Grid>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <TextField
                      fullWidth label="Subtítulo" size="small"
                      value={settings.landingFrameworksSubtitle}
                      onChange={(e) => handleChangeDebounced('landingFrameworksSubtitle', e.target.value)}
                      placeholder="Ex: Frameworks e tecnologias"
                    />
                  </Grid>
                </Grid>
                <Divider />
                <JsonListEditor
                  label="Frameworks (título, URL do logo, link)"
                  value={settings.landingFrameworksItems}
                  onChange={(v) => handleChangeDebounced('landingFrameworksItems', v)}
                  fields={[
                    { key: 'title', label: 'Título' },
                    { key: 'logo', label: 'URL do Logo' },
                    { key: 'link', label: 'Link' }
                  ]}
                />
              </>
            )}
          </Stack>
        </SubCard>
      </TabPanel>

      {/* Tab 9: Planos */}
      <TabPanel value={tabValue} index={9}>
        <SubCard title="Seção de Planos" secondary={<RestoreButton defaults={DEFAULTS_TAB_PLANS} label="Planos" />}>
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
      </TabPanel>

      {/* Tab 10: Footer */}
      <TabPanel value={tabValue} index={10}>
        <SubCard title="Footer da Landing Page" secondary={<RestoreButton defaults={DEFAULTS_TAB_FOOTER} label="Footer" />}>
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
                <Divider />
                <FooterColumnsEditor
                  value={settings.landingFooterColumns}
                  onChange={(v) => handleChangeDebounced('landingFooterColumns', v)}
                />
              </>
            )}
          </Stack>
        </SubCard>
      </TabPanel>

      {/* Tab 11: Cores */}
      <TabPanel value={tabValue} index={11}>
        <SubCard
          title="Cores da Landing Page"
          secondary={<RestoreButton defaults={DEFAULT_LANDING_COLORS} label="Cores" />}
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
    </>
  );

  if (embedded) return content;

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
      {content}
    </MainCard>
  );
}
