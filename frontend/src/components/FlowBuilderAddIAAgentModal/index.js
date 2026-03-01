import React, { useState, useEffect, useRef } from 'react';
import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Menu,
  Select,
  Slider,
  Switch,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
  RadioGroup,
  Radio,
  Box,
  Paper,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Popover,
  List,
  ListItem,
  ListItemText
} from '@material-ui/core';
import Autocomplete from '@material-ui/lab/Autocomplete';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import {
  FiX,
  FiPlus,
  FiTrash2,
  FiSettings,
  FiCode,
  FiPlay,
  FiChevronDown,
  FiCpu,
  FiList,
  FiMic
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import api from '../../services/api';
import { SYSTEM_VARIABLES_LIST } from '../../constants/systemVariables';


// Componente de TabPanel
function TabPanel({ children, value, index, ...other }) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`ia-agent-tabpanel-${index}`}
      aria-labelledby={`ia-agent-tab-${index}`}
      {...other}
    >
      {value === index && <Box p={3}>{children}</Box>}
    </div>
  );
}

const useStyles = makeStyles((theme) => ({
  dialogContent: {
    padding: '28px',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
    backdropFilter: 'blur(20px)',
  },
  formControl: {
    marginBottom: theme.spacing(2),
    minWidth: 120,
  },
  chip: {
    margin: theme.spacing(0.5),
  },
  fullWidth: {
    width: '100%',
  },
  chipContainer: {
    display: 'flex',
    flexWrap: 'wrap',
    marginTop: theme.spacing(1),
  },
  divider: {
    margin: theme.spacing(2, 0),
  },
  mb2: {
    marginBottom: theme.spacing(2),
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing(2),
  },
  testResponseContainer: {
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#e0e0e0'}`,
    borderRadius: theme.spacing(1),
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : '#f8f9fa',
    maxHeight: 300,
    overflow: 'auto',
    whiteSpace: 'pre-wrap',
    padding: theme.spacing(2),
    fontFamily: 'monospace',
    fontSize: '0.875rem',
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
  },
  tabsContainer: {
    borderBottom: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.02)' 
      : 'rgba(248, 250, 252, 0.8)',
  },
  sectionPaper: {
    padding: theme.spacing(2),
    marginBottom: theme.spacing(2),
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    borderRadius: '12px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
  },
  modernButton: {
    borderRadius: '12px',
    textTransform: 'none',
    fontWeight: 600,
    padding: '10px 20px',
    fontSize: '14px',
    letterSpacing: '-0.01em',
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: 'none',
    '&:hover': {
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    },
  },
  accordion: {
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.03)' 
      : 'transparent',
    '&:before': {
      display: 'none'
    }
  },
}));


const MODEL_OPTIONS = {
  openai: [
    'gpt-5.1',
    'gpt-5-mini',
    'gpt-5-nano',
    'gpt-4o',
    'gpt-4o-mini',
    'gpt-4-turbo'
  ],
  anthropic: [
    'claude-3-5-sonnet-20241022',
    'claude-3-5-haiku-20241022',
    'claude-3-opus-20240229',
    'claude-3-sonnet-20240229',
    'claude-3-haiku-20240307'
  ],
  gemini: [
    'gemini-2.5-flash',
    'gemini-2.5-pro',
    'gemini-2.5-flash-lite',
    'gemini-2.0-flash',
    'gemini-1.5-pro',
    'gemini-1.5-flash'
  ],
  groq: [
    'meta-llama/llama-4-maverick-17b-128e-instruct',
    'meta-llama/llama-guard-4-12b',
    'llama-3.3-70b-versatile',
    'llama-3.1-8b-instant',
    'llama3-8b-8192',
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
    'gemma-7b-it'
  ],
  ollama: [
    'llama3.2',
    'llama3.1',
    'llama3',
    'mistral',
    'codellama',
    'phi3',
    'qwen2'
  ],
  custom: ['custom-model'],
};

export default function FlowBuilderAddIAAgentModal({
  open,
  onSave,
  data,
  onUpdate,
  close,
  variables,
  setVariables,
}) {
  const classes = useStyles();
  const theme = useTheme();
  
  const nodeCategoryColor = '#EC4899';
  const darkMode = theme.palette.type === 'dark';
  
  const [tabValue, setTabValue] = useState(0);
  const [testLoading, setTestLoading] = useState(false);
  const [testResponse, setTestResponse] = useState(null);
  const [testPrompt, setTestPrompt] = useState('Ola! Como voce pode me ajudar?');
  
  // Estados do agente
  const [model, setModel] = useState('openai');
  const [modelName, setModelName] = useState('gpt-4o');
  const [enableMemory, setEnableMemory] = useState(false);
  const [memoryType, setMemoryType] = useState('ticket');
  const [memoryTurnLimit, setMemoryTurnLimit] = useState(10);
  const [memoryContextWindow, setMemoryContextWindow] = useState(4000);
  const [clearingMemory, setClearingMemory] = useState(false);
  const [clearMemoryDialogOpen, setClearMemoryDialogOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState(null);
  const [contactsSearchTerm, setContactsSearchTerm] = useState('');
  const [contactsList, setContactsList] = useState([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState('Voce e um assistente util e prestativo.');
  const [userPromptTemplate, setUserPromptTemplate] = useState('{{message}}');
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(2000);
  const [displayResponse, setDisplayResponse] = useState(true);
  
  // API Keys
  const [openaiApiKey, setOpenaiApiKey] = useState('');
  const [anthropicApiKey, setAnthropicApiKey] = useState('');
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [groqApiKey, setGroqApiKey] = useState('');
  const [customEndpoint, setCustomEndpoint] = useState('');
  
  // Variaveis de retorno
  const [setters, setSetters] = useState([]);
  const [newVariableName, setNewVariableName] = useState('');
  const [newVariablePath, setNewVariablePath] = useState('');
  
  // Estado para o popover de variaveis no template
  const [variablePopoverAnchor, setVariablePopoverAnchor] = useState(null);
  const [userPromptInputRef, setUserPromptInputRef] = useState(null);
  
  // Estado para o menu de selecao de variavel existente
  const [variableSelectMenuAnchor, setVariableSelectMenuAnchor] = useState(null);
  
  // Estados para configuracao de entrada
  const [inputSource, setInputSource] = useState('user_message');
  const [inputVariableName, setInputVariableName] = useState('');
  
  // Estados para modo autonomo
  const [autonomousEnabled, setAutonomousEnabled] = useState(false);
  const [selfEvaluationPrompt, setSelfEvaluationPrompt] = useState('');
  const [maxInteractions, setMaxInteractions] = useState(10);
  const [enableFallback, setEnableFallback] = useState(true);
  const [generateSummary, setGenerateSummary] = useState(true);
  const [saveSummaryToVariable, setSaveSummaryToVariable] = useState('');
  const [timeoutEnabled, setTimeoutEnabled] = useState(false);
  const [timeoutDuration, setTimeoutDuration] = useState(300);
  const [timeoutAction, setTimeoutAction] = useState('fallback');

  
  // Estados para configuracao de audio (STT)
  const [audioConfig, setAudioConfig] = useState({
    enabled: false,
    provider: 'groq',
    model: 'whisper-large-v3-turbo',
    apiKey: '',
    fallbackBehavior: 'placeholder'
  });

  // Estados para configuracao de TTS
  const [ttsConfig, setTtsConfig] = useState({
    enabled: false,
    provider: 'company_default',
    voice: '',
    apiKey: '',
    azureRegion: '',
    format: 'mp3',
    speed: 1.0,
    expressiveness: 0.667,
    sentenceSilence: 0,
    sendMode: 'audio_and_text'
  });

  useEffect(() => {
    if (open === 'create' || open === 'edit') {
      if (data) {
        const nodeDataFromProps = data.data || data;
        
        if (nodeDataFromProps && (nodeDataFromProps.model || data.name)) {
          setModel(nodeDataFromProps.model || 'openai');
          setModelName(nodeDataFromProps.modelName || (nodeDataFromProps.model === 'openai' ? 'gpt-4o' : 
                                                      nodeDataFromProps.model === 'gemini' ? 'gemini-2.5-flash' :
                                                      nodeDataFromProps.model === 'anthropic' ? 'claude-3-5-sonnet-20241022' :
                                                      nodeDataFromProps.model === 'groq' ? 'llama-3.3-70b-versatile' : 'gpt-4o'));
          setEnableMemory(nodeDataFromProps.enableMemory || false);
          setMemoryType(nodeDataFromProps.memoryType || 'ticket');
          setMemoryTurnLimit(nodeDataFromProps.memoryTurnLimit || 10);
          setMemoryContextWindow(nodeDataFromProps.memoryContextWindow || 4000);
          setSystemPrompt(nodeDataFromProps.systemPrompt || 'Voce e um assistente util e prestativo.');
          setUserPromptTemplate(nodeDataFromProps.userPromptTemplate || '{{message}}');
          setTemperature(nodeDataFromProps.temperature || 0.7);
          setMaxTokens(nodeDataFromProps.maxTokens || 2000);
          setDisplayResponse(nodeDataFromProps.displayResponse !== undefined ? nodeDataFromProps.displayResponse : true);
          setOpenaiApiKey(nodeDataFromProps.openaiApiKey || '');
          setAnthropicApiKey(nodeDataFromProps.anthropicApiKey || '');
          setGeminiApiKey(nodeDataFromProps.geminiApiKey || '');
          setGroqApiKey(nodeDataFromProps.groqApiKey || '');
          setCustomEndpoint(nodeDataFromProps.customEndpoint || '');
          
          let settersData = [];
          if (nodeDataFromProps.setters) {
            if (Array.isArray(nodeDataFromProps.setters)) {
              settersData = nodeDataFromProps.setters;
            } else if (typeof nodeDataFromProps.setters === 'object') {
              settersData = Object.entries(nodeDataFromProps.setters).map(([key, path]) => ({
                key,
                path: path || ''
              }));
            }
          }
          setSetters(settersData);
          
          if (nodeDataFromProps.inputConfig) {
            setInputSource(nodeDataFromProps.inputConfig.source || 'user_message');
            setInputVariableName(nodeDataFromProps.inputConfig.variableName || '');
          }
          
          if (nodeDataFromProps.autonomousConfig) {
            setAutonomousEnabled(nodeDataFromProps.autonomousConfig.enabled || false);
            setSelfEvaluationPrompt(nodeDataFromProps.autonomousConfig.selfEvaluationPrompt || '');
            setMaxInteractions(nodeDataFromProps.autonomousConfig.maxInteractions || 10);
            setEnableFallback(nodeDataFromProps.autonomousConfig.enableFallback !== false);
            setGenerateSummary(nodeDataFromProps.autonomousConfig.generateSummary !== false);
            setSaveSummaryToVariable(nodeDataFromProps.autonomousConfig.saveSummaryToVariable || '');
            if (nodeDataFromProps.autonomousConfig.timeout) {
              setTimeoutEnabled(nodeDataFromProps.autonomousConfig.timeout.enabled || false);
              setTimeoutDuration(nodeDataFromProps.autonomousConfig.timeout.duration || 300);
              setTimeoutAction(nodeDataFromProps.autonomousConfig.timeout.action || 'fallback');
            }
          }
          
          if (nodeDataFromProps.audioConfig) {
            setAudioConfig({
              enabled: nodeDataFromProps.audioConfig.enabled || false,
              provider: nodeDataFromProps.audioConfig.provider || 'groq',
              model: nodeDataFromProps.audioConfig.model || 'whisper-large-v3-turbo',
              apiKey: nodeDataFromProps.audioConfig.apiKey || '',
              fallbackBehavior: nodeDataFromProps.audioConfig.fallbackBehavior || 'placeholder'
            });
          }

          if (nodeDataFromProps.ttsConfig) {
            setTtsConfig({
              enabled: nodeDataFromProps.ttsConfig.enabled || false,
              provider: nodeDataFromProps.ttsConfig.provider || 'company_default',
              voice: nodeDataFromProps.ttsConfig.voice || '',
              apiKey: nodeDataFromProps.ttsConfig.apiKey || '',
              azureRegion: nodeDataFromProps.ttsConfig.azureRegion || '',
              format: nodeDataFromProps.ttsConfig.format || 'mp3',
              speed: nodeDataFromProps.ttsConfig.speed ?? 1.0,
              expressiveness: nodeDataFromProps.ttsConfig.expressiveness ?? 0.667,
              sentenceSilence: nodeDataFromProps.ttsConfig.sentenceSilence ?? 0,
              sendMode: nodeDataFromProps.ttsConfig.sendMode || 'audio_and_text'
            });
          }
        }
      } else {
        // Reset para novo node
        setModel('openai');
        setModelName('gpt-4o');
        setEnableMemory(false);
        setMemoryTurnLimit(10);
        setMemoryContextWindow(4000);
        setSystemPrompt('Voce e um assistente util e prestativo.');
        setUserPromptTemplate('{{message}}');
        setTemperature(0.7);
        setMaxTokens(2000);
        setDisplayResponse(true);
        setOpenaiApiKey('');
        setAnthropicApiKey('');
        setGeminiApiKey('');
        setGroqApiKey('');
        setCustomEndpoint('');
        setSetters([]);
        setNewVariableName('');
        setNewVariablePath('');
        setVariableSelectMenuAnchor(null);
        setInputSource('user_message');
        setInputVariableName('');
        setAutonomousEnabled(false);
        setSelfEvaluationPrompt('');
        setMaxInteractions(10);
        setEnableFallback(true);
        setGenerateSummary(true);
        setSaveSummaryToVariable('');
        setTimeoutEnabled(false);
        setTimeoutDuration(300);
        setTimeoutAction('fallback');
        setAudioConfig({
          enabled: false,
          provider: 'groq',
          model: 'whisper-large-v3-turbo',
          apiKey: '',
          fallbackBehavior: 'placeholder'
        });
        setTtsConfig({
          enabled: false,
          provider: 'company_default',
          voice: '',
          apiKey: '',
          azureRegion: '',
          format: 'mp3',
          speed: 1.0,
          expressiveness: 0.667,
          sentenceSilence: 0,
          sendMode: 'audio_and_text'
        });
      }
    }
  }, [open, data]);

  useEffect(() => {
    setTestResponse(null);
  }, [tabValue, open]);

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  const handleClose = () => {
    close(null);
  };


  // Buscar contatos quando o termo de busca mudar
  useEffect(() => {
    const searchContacts = async () => {
      if (!contactsSearchTerm || contactsSearchTerm.length < 2) {
        setContactsList([]);
        return;
      }

      setContactsLoading(true);
      try {
        const { data } = await api.get('/contacts/list', {
          params: { name: contactsSearchTerm }
        });
        setContactsList(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Erro ao buscar contatos:', error);
        setContactsList([]);
      } finally {
        setContactsLoading(false);
      }
    };

    const timeoutId = setTimeout(searchContacts, 300);
    return () => clearTimeout(timeoutId);
  }, [contactsSearchTerm]);

  const handleSave = () => {
    const agentData = {
      model,
      modelName,
      enableMemory,
      memoryType: enableMemory ? memoryType : undefined,
      memoryTurnLimit,
      memoryContextWindow,
      systemPrompt,
      userPromptTemplate,
      temperature,
      maxTokens,
      openaiApiKey,
      anthropicApiKey,
      geminiApiKey,
      groqApiKey,
      customEndpoint,
      setters,
      displayResponse,
      inputConfig: {
        source: inputSource,
        variableName: inputSource === 'variable' ? inputVariableName : undefined
      },
      autonomousConfig: autonomousEnabled ? {
        enabled: true,
        selfEvaluationPrompt: selfEvaluationPrompt || undefined,
        maxInteractions: maxInteractions,
        enableFallback: enableFallback,
        generateSummary: generateSummary,
        saveSummaryToVariable: saveSummaryToVariable || undefined,
        timeout: timeoutEnabled ? {
          enabled: true,
          duration: timeoutDuration,
          action: timeoutAction
        } : undefined
      } : undefined,
      audioConfig: audioConfig.enabled ? audioConfig : undefined,
      ttsConfig: ttsConfig.enabled ? ttsConfig : undefined,
    };

    if (open === 'edit') {
      onUpdate({
        ...data,
        data: agentData,
      });
    } else {
      onSave(agentData);
    }

    handleClose();
  };

  const handleModelChange = (event) => {
    const newModel = event.target.value;
    setModel(newModel);
    setModelName(MODEL_OPTIONS[newModel][0]);
  };

  const handleAddVariable = () => {
    if (!newVariableName.trim() || !newVariablePath.trim()) {
      toast.error('Nome e caminho da variavel sao obrigatorios');
      return;
    }

    const newSetter = {
      key: newVariableName,
      path: newVariablePath,
    };

    setSetters([...setters, newSetter]);
    setNewVariableName('');
    setNewVariablePath('');
  };

  const handleRemoveVariable = (index) => {
    const updatedSetters = setters.filter((_, i) => i !== index);
    setSetters(updatedSetters);
  };

  const handleInsertVariableInTemplate = (variableName) => {
    const input = userPromptInputRef;
    if (!input) {
      setUserPromptTemplate(prev => prev + `{{${variableName}}}`);
    } else {
      const cursorPosition = input.selectionStart || 0;
      const currentValue = userPromptTemplate || '';
      const newValue = 
        currentValue.substring(0, cursorPosition) +
        `{{${variableName}}}` +
        currentValue.substring(cursorPosition);
      setUserPromptTemplate(newValue);
      
      setTimeout(() => {
        if (input) {
          const newPosition = cursorPosition + variableName.length + 4;
          input.setSelectionRange(newPosition, newPosition);
          input.focus();
        }
      }, 0);
    }
    setVariablePopoverAnchor(null);
  };

  const getAllAvailableVariables = () => {
    const systemVars = SYSTEM_VARIABLES_LIST || [];
    const customVars = variables && typeof variables === 'object' 
      ? Object.keys(variables).filter(v => !SYSTEM_VARIABLES_LIST.includes(v))
      : [];
    return [...systemVars, ...customVars];
  };

  const handleTestAgent = async () => {
    if (!testPrompt.trim()) {
      toast.error('Digite uma mensagem para testar');
      return;
    }

    setTestLoading(true);
    setTestResponse(null);

    try {
      const response = await api.post('/flowbuilder/test-ia-agent', {
        model,
        modelName,
        systemPrompt,
        userPromptTemplate: userPromptTemplate || '{{message}}',
        testMessage: testPrompt,
        temperature,
        maxTokens,
        enableMemory,
        memoryType: enableMemory ? memoryType : undefined,
        memoryTurnLimit,
        memoryContextWindow,
        apiKey: model === 'openai' ? openaiApiKey : 
                model === 'anthropic' ? anthropicApiKey :
                model === 'gemini' ? geminiApiKey :
                model === 'groq' ? groqApiKey : '',
        customEndpoint: model === 'custom' ? customEndpoint : '',
      });

      setTestResponse(response.data.response);
    } catch (error) {
      console.error('Erro ao testar agente:', error);
      setTestResponse(`Erro: ${error.response?.data?.message || error.message}`);
    } finally {
      setTestLoading(false);
    }
  };

  const getCurrentApiKey = () => {
    switch (model) {
      case 'openai': return openaiApiKey;
      case 'anthropic': return anthropicApiKey;
      case 'gemini': return geminiApiKey;
      case 'groq': return groqApiKey;
      default: return '';
    }
  };

  const setCurrentApiKey = (value) => {
    switch (model) {
      case 'openai': setOpenaiApiKey(value); break;
      case 'anthropic': setAnthropicApiKey(value); break;
      case 'gemini': setGeminiApiKey(value); break;
      case 'groq': setGroqApiKey(value); break;
    }
  };


  return (
    <Dialog
      open={open === 'create' || open === 'edit'}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="ia-agent-modal-title"
      PaperProps={{
        style: {
          borderRadius: '24px',
          overflow: 'hidden',
          boxShadow: darkMode 
            ? '0 20px 60px rgba(0, 0, 0, 0.5)' 
            : '0 20px 60px rgba(0, 0, 0, 0.15)',
          background: darkMode 
            ? 'linear-gradient(180deg, #1e1e1e 0%, #2c2c2c 100%)' 
            : 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
          border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
        }
      }}
    >
      <DialogTitle
        style={{
          background: darkMode 
            ? `linear-gradient(135deg, ${nodeCategoryColor}20 0%, ${nodeCategoryColor}10 100%)` 
            : `linear-gradient(135deg, ${nodeCategoryColor}15 0%, ${nodeCategoryColor}08 100%)`,
          borderBottom: `2px solid ${nodeCategoryColor}40`,
          padding: '20px 28px',
          margin: 0,
          position: 'relative',
          overflow: 'hidden',
          backdropFilter: 'blur(20px)',
        }}
      >
        <Box
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            background: `linear-gradient(90deg, transparent 0%, ${nodeCategoryColor} 50%, transparent 100%)`,
            opacity: 0.6,
          }}
        />
        
        <Box style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
          <Typography 
            variant="h6" 
            style={{ 
              fontWeight: 700,
              fontSize: '20px',
              letterSpacing: '-0.02em',
              color: darkMode ? 'rgba(255, 255, 255, 0.95)' : '#1e293b',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <FiCpu style={{ fontSize: '24px', color: nodeCategoryColor }} />
            {open === 'edit' ? 'Editar Agente IA' : 'Adicionar Agente IA'}
          </Typography>
          <IconButton
            onClick={handleClose}
            size="small"
            style={{ 
              color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
              padding: '8px',
              borderRadius: '10px',
              transition: 'all 0.2s ease',
            }}
          >
            <FiX style={{ fontSize: '20px' }} />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent className={classes.dialogContent} style={{ padding: 0 }}>
        <div className={classes.tabsContainer}>
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            indicatorColor="primary"
            textColor="primary"
            variant="fullWidth"
            style={{
              backgroundColor: darkMode 
                ? 'rgba(255, 255, 255, 0.02)' 
                : 'rgba(248, 250, 252, 0.8)',
            }}
          >
            <Tab 
              label="Configuracao" 
              icon={<FiSettings style={{ fontSize: '18px' }} />}
              style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
            />
            <Tab 
              label="Prompts" 
              icon={<FiCode style={{ fontSize: '18px' }} />}
              style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
            />
            <Tab 
              label="Midia" 
              icon={<FiMic style={{ fontSize: '18px' }} />}
              style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
            />
          </Tabs>
        </div>


        {/* ========== ABA 1: CONFIGURACAO ========== */}
        <TabPanel value={tabValue} index={0}>
          <Grid container spacing={3}>
            {/* Provedor e Modelo */}
            <Grid item xs={12} md={6}>
              <FormControl fullWidth variant="outlined" className={classes.formControl}>
                <InputLabel style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>Provedor</InputLabel>
                <Select
                  value={model}
                  onChange={handleModelChange}
                  label="Provedor"
                  style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
                >
                  <MenuItem value="openai">OpenAI</MenuItem>
                  <MenuItem value="anthropic">Anthropic</MenuItem>
                  <MenuItem value="gemini">Google Gemini</MenuItem>
                  <MenuItem value="groq">Groq</MenuItem>
                  <MenuItem value="ollama">Ollama</MenuItem>
                  <MenuItem value="custom">Personalizado</MenuItem>
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12} md={6}>
              <FormControl fullWidth variant="outlined" className={classes.formControl}>
                <InputLabel style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>Modelo</InputLabel>
                <Select
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  label="Modelo"
                  style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
                >
                  {MODEL_OPTIONS[model]?.map((modelOption) => (
                    <MenuItem key={modelOption} value={modelOption}>
                      {modelOption}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>

            <Grid item xs={12}>
              <TextField
                label={`Chave API ${model.charAt(0).toUpperCase() + model.slice(1)}`}
                value={getCurrentApiKey()}
                onChange={(e) => setCurrentApiKey(e.target.value)}
                fullWidth
                variant="outlined"
                type="password"
                placeholder="Insira sua chave API"
                className={classes.formControl}
              />
            </Grid>

            {model === 'custom' && (
              <Grid item xs={12}>
                <TextField
                  label="Endpoint Personalizado"
                  value={customEndpoint}
                  onChange={(e) => setCustomEndpoint(e.target.value)}
                  fullWidth
                  variant="outlined"
                  placeholder="https://api.exemplo.com/v1/chat/completions"
                  className={classes.formControl}
                />
              </Grid>
            )}

            <Grid item xs={12} md={6}>
              <TextField
                label="Temperatura"
                type="number"
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                fullWidth
                variant="outlined"
                inputProps={{ min: 0, max: 2, step: 0.1 }}
                helperText="0 = Deterministico, 2 = Muito criativo"
                className={classes.formControl}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                label="Maximo de Tokens"
                type="number"
                value={maxTokens}
                onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                fullWidth
                variant="outlined"
                inputProps={{ min: 100, max: 32000 }}
                helperText="Valor recomendado: 2000-4000 tokens"
                className={classes.formControl}
              />
            </Grid>

            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={displayResponse}
                    onChange={(e) => setDisplayResponse(e.target.checked)}
                    color="primary"
                  />
                }
                label={<span style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Exibir resposta</span>}
              />
              <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b', marginTop: 8 }}>
                Se marcado, a resposta da IA sera enviada como mensagem ao usuario.
              </Typography>
            </Grid>

            <Grid item xs={12}>
              <Divider style={{ margin: '8px 0' }} />
            </Grid>


            {/* Configuracao de Entrada */}
            <Grid item xs={12}>
              <Accordion className={classes.accordion} defaultExpanded>
                <AccordionSummary expandIcon={<FiChevronDown style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }} />}>
                  <Typography style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b', fontWeight: 600 }}>
                    Configuracao de Entrada
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b', marginBottom: 16 }}>
                        Defina de onde o agente recebera a informacao para processar
                      </Typography>
                      
                      <FormControl component="fieldset" fullWidth>
                        <RadioGroup
                          value={inputSource}
                          onChange={(e) => setInputSource(e.target.value)}
                        >
                          <FormControlLabel
                            value="user_message"
                            control={<Radio color="primary" />}
                            label={
                              <Box>
                                <Typography variant="body1" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                                  Mensagem do usuario (padrao)
                                </Typography>
                                <Typography variant="caption" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#94a3b8' }}>
                                  Usa a variavel {'{{message}}'} automaticamente
                                </Typography>
                              </Box>
                            }
                          />
                          
                          <FormControlLabel
                            value="variable"
                            control={<Radio color="primary" />}
                            label={
                              <Box>
                                <Typography variant="body1" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                                  Variavel especifica
                                </Typography>
                                <Typography variant="caption" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#94a3b8' }}>
                                  Escolha uma variavel existente no fluxo
                                </Typography>
                              </Box>
                            }
                          />
                          
                          {inputSource === 'variable' && (
                            <Box style={{ marginLeft: 32, marginTop: 8, marginBottom: 16 }}>
                              <FormControl fullWidth variant="outlined" size="small">
                                <InputLabel>Selecione a variavel</InputLabel>
                                <Select
                                  value={inputVariableName}
                                  onChange={(e) => setInputVariableName(e.target.value)}
                                  label="Selecione a variavel"
                                >
                                  <MenuItem value=""><em>Selecione uma variavel</em></MenuItem>
                                  {Object.keys(variables || {}).map((varName) => (
                                    <MenuItem key={varName} value={varName}>
                                      {`{{${varName}}}`}
                                    </MenuItem>
                                  ))}
                                </Select>
                              </FormControl>
                            </Box>
                          )}
                          
                          <FormControlLabel
                            value="previous_node"
                            control={<Radio color="primary" />}
                            label={
                              <Box>
                                <Typography variant="body1" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                                  Output do node anterior (automatico)
                                </Typography>
                                <Typography variant="caption" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#94a3b8' }}>
                                  Pega automaticamente o resultado do node conectado antes
                                </Typography>
                              </Box>
                            }
                          />
                        </RadioGroup>
                      </FormControl>
                    </Grid>
                  </Grid>
                </AccordionDetails>
              </Accordion>
            </Grid>


            {/* Variaveis de Retorno */}
            <Grid item xs={12}>
              <Accordion className={classes.accordion}>
                <AccordionSummary expandIcon={<FiChevronDown style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }} />}>
                  <Typography style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b', fontWeight: 600 }}>
                    Variaveis de Retorno
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <Typography variant="body2" style={{ marginBottom: 16, color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                        Configure quais dados da resposta da IA serao salvos em variaveis para uso posterior no fluxo.
                      </Typography>
                    </Grid>

                    <Grid item xs={12} md={5}>
                      <TextField
                        label="Nome da Variavel"
                        value={newVariableName}
                        onChange={(e) => setNewVariableName(e.target.value)}
                        fullWidth
                        variant="outlined"
                        placeholder="resposta_ia"
                        helperText="Digite um novo nome ou escolha uma variavel existente"
                        InputProps={{
                          endAdornment: (
                            <InputAdornment position="end">
                              <Tooltip title="Escolher variavel existente" arrow>
                                <IconButton
                                  onClick={(e) => setVariableSelectMenuAnchor(e.currentTarget)}
                                  edge="end"
                                  size="small"
                                  style={{ color: nodeCategoryColor }}
                                >
                                  <FiList />
                                </IconButton>
                              </Tooltip>
                            </InputAdornment>
                          )
                        }}
                      />
                      
                      <Menu
                        anchorEl={variableSelectMenuAnchor}
                        open={Boolean(variableSelectMenuAnchor)}
                        onClose={() => setVariableSelectMenuAnchor(null)}
                        PaperProps={{
                          style: {
                            maxHeight: 400,
                            width: '300px',
                            backgroundColor: darkMode ? 'rgba(30, 30, 30, 0.95)' : '#ffffff',
                          }
                        }}
                      >
                        <MenuItem disabled style={{ fontWeight: 'bold', color: nodeCategoryColor }}>
                          Variaveis do Sistema
                        </MenuItem>
                        {SYSTEM_VARIABLES_LIST.map((varName) => (
                          <MenuItem
                            key={varName}
                            onClick={() => {
                              setNewVariableName(varName);
                              setVariableSelectMenuAnchor(null);
                            }}
                          >
                            {varName}
                          </MenuItem>
                        ))}
                        
                        {variables && Object.keys(variables).filter(v => !SYSTEM_VARIABLES_LIST.includes(v)).length > 0 && (
                          <>
                            <MenuItem disabled style={{ fontWeight: 'bold', color: nodeCategoryColor, marginTop: 8 }}>
                              Variaveis Personalizadas
                            </MenuItem>
                            {Object.keys(variables).filter(v => !SYSTEM_VARIABLES_LIST.includes(v)).map((varName) => (
                              <MenuItem
                                key={varName}
                                onClick={() => {
                                  setNewVariableName(varName);
                                  setVariableSelectMenuAnchor(null);
                                }}
                              >
                                {varName}
                              </MenuItem>
                            ))}
                          </>
                        )}
                      </Menu>
                    </Grid>
                    
                    <Grid item xs={12} md={5}>
                      <TextField
                        label="Caminho JSON"
                        value={newVariablePath}
                        onChange={(e) => setNewVariablePath(e.target.value)}
                        fullWidth
                        variant="outlined"
                        placeholder="response ou response.content"
                        helperText="Caminho para extrair o valor da resposta da IA"
                      />
                    </Grid>

                    <Grid item xs={12} md={2}>
                      <Button
                        onClick={handleAddVariable}
                        variant="contained"
                        color="primary"
                        startIcon={<FiPlus />}
                        disabled={!newVariableName.trim() || !newVariablePath.trim()}
                        fullWidth
                        style={{ height: '56px' }}
                      >
                        Adicionar
                      </Button>
                    </Grid>

                    <Grid item xs={12}>
                      <Box style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                        <Button
                          size="small"
                          variant="outlined"
                          color="primary"
                          onClick={() => {
                            setNewVariableName('resposta_ia');
                            setNewVariablePath('response');
                          }}
                        >
                          Usar Resposta da IA
                        </Button>
                      </Box>
                    </Grid>

                    {setters.length > 0 && (
                      <Grid item xs={12}>
                        <Typography variant="subtitle2" style={{ marginBottom: 8, fontWeight: 600 }}>
                          Variaveis Configuradas ({setters.length})
                        </Typography>
                        <div className={classes.chipContainer}>
                          {setters.map((setter, index) => (
                            <Chip
                              key={index}
                              label={`${setter.key}: ${setter.path || '(vazio)'}`}
                              onDelete={() => handleRemoveVariable(index)}
                              color="primary"
                              className={classes.chip}
                            />
                          ))}
                        </div>
                      </Grid>
                    )}
                  </Grid>
                </AccordionDetails>
              </Accordion>
            </Grid>


            {/* Modo Autonomo */}
            <Grid item xs={12}>
              <Accordion className={classes.accordion}>
                <AccordionSummary expandIcon={<FiChevronDown style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }} />}>
                  <Typography style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b', fontWeight: 600 }}>
                    Modo Autonomo
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={autonomousEnabled}
                            onChange={(e) => setAutonomousEnabled(e.target.checked)}
                            color="primary"
                          />
                        }
                        label={<span style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Ativar Modo Autonomo</span>}
                      />
                      <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b', marginTop: 8 }}>
                        Configure o agente para responder automaticamente e decidir quando precisa de ajuda
                      </Typography>
                    </Grid>
                    
                    {autonomousEnabled && (
                      <>
                        <Grid item xs={12}>
                          <TextField
                            label="Prompt de Auto-avaliacao (opcional)"
                            multiline
                            rows={3}
                            value={selfEvaluationPrompt}
                            onChange={(e) => setSelfEvaluationPrompt(e.target.value)}
                            fullWidth
                            placeholder="Deixe vazio para usar avaliacao automatica"
                            variant="outlined"
                            helperText="Instrucoes adicionais para o agente avaliar se pode responder"
                          />
                        </Grid>
                        
                        <Grid item xs={12} md={6}>
                          <TextField
                            label="Maximo de Interacoes"
                            type="number"
                            value={maxInteractions}
                            onChange={(e) => setMaxInteractions(Number(e.target.value))}
                            fullWidth
                            inputProps={{ min: 1, max: 50 }}
                            variant="outlined"
                            helperText="Numero maximo de loops antes de forcar fallback"
                          />
                        </Grid>
                        
                        <Grid item xs={12} md={6}>
                          <FormControlLabel
                            control={
                              <Switch
                                checked={enableFallback}
                                onChange={(e) => setEnableFallback(e.target.checked)}
                                color="primary"
                              />
                            }
                            label="Habilitar Saida de Fallback"
                          />
                        </Grid>
                        
                        {enableFallback && (
                          <>
                            <Grid item xs={12} md={6}>
                              <FormControlLabel
                                control={
                                  <Switch
                                    checked={generateSummary}
                                    onChange={(e) => setGenerateSummary(e.target.checked)}
                                    color="primary"
                                  />
                                }
                                label="Gerar Resumo da Conversa"
                              />
                            </Grid>
                            
                            {generateSummary && (
                              <Grid item xs={12} md={6}>
                                <FormControl fullWidth variant="outlined">
                                  <InputLabel>Salvar Resumo em Variavel</InputLabel>
                                  <Select
                                    value={saveSummaryToVariable}
                                    onChange={(e) => setSaveSummaryToVariable(e.target.value)}
                                    label="Salvar Resumo em Variavel"
                                  >
                                    <MenuItem value=""><em>Nao salvar em variavel</em></MenuItem>
                                    {Object.keys(variables || {}).map((varName) => (
                                      <MenuItem key={varName} value={varName}>{varName}</MenuItem>
                                    ))}
                                  </Select>
                                </FormControl>
                              </Grid>
                            )}
                          </>
                        )}
                        
                        <Grid item xs={12}>
                          <FormControlLabel
                            control={
                              <Switch
                                checked={timeoutEnabled}
                                onChange={(e) => setTimeoutEnabled(e.target.checked)}
                                color="primary"
                              />
                            }
                            label="Habilitar Timeout de Inatividade"
                          />
                        </Grid>
                        
                        {timeoutEnabled && (
                          <>
                            <Grid item xs={12} md={6}>
                              <TextField
                                label="Duracao do Timeout (segundos)"
                                type="number"
                                value={timeoutDuration}
                                onChange={(e) => setTimeoutDuration(Number(e.target.value))}
                                fullWidth
                                inputProps={{ min: 30, max: 3600 }}
                                variant="outlined"
                                helperText="Tempo de inatividade antes de acionar acao"
                              />
                            </Grid>
                            
                            <Grid item xs={12} md={6}>
                              <FormControl fullWidth variant="outlined">
                                <InputLabel>Acao ao Atingir Timeout</InputLabel>
                                <Select
                                  value={timeoutAction}
                                  onChange={(e) => setTimeoutAction(e.target.value)}
                                  label="Acao ao Atingir Timeout"
                                >
                                  <MenuItem value="fallback">Acionar Fallback</MenuItem>
                                  <MenuItem value="end_flow">Encerrar Fluxo</MenuItem>
                                  <MenuItem value="transfer_agent">Transferir para Atendente</MenuItem>
                                </Select>
                              </FormControl>
                            </Grid>
                          </>
                        )}
                      </>
                    )}
                  </Grid>
                </AccordionDetails>
              </Accordion>
            </Grid>


            {/* Configuracoes de Memoria */}
            <Grid item xs={12}>
              <Accordion className={classes.accordion}>
                <AccordionSummary expandIcon={<FiChevronDown style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }} />}>
                  <Typography style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b', fontWeight: 600 }}>
                    Configuracoes de Memoria
                  </Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Grid container spacing={2}>
                    <Grid item xs={12}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={enableMemory}
                            onChange={(e) => setEnableMemory(e.target.checked)}
                            color="primary"
                          />
                        }
                        label={<span style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Habilitar Memoria de Conversacao</span>}
                      />
                    </Grid>
                    {enableMemory && (
                      <>
                        <Grid item xs={12}>
                          <FormControl fullWidth variant="outlined">
                            <InputLabel>Tipo de Memoria</InputLabel>
                            <Select
                              value={memoryType}
                              onChange={(e) => setMemoryType(e.target.value)}
                              label="Tipo de Memoria"
                            >
                              <MenuItem value="ticket">Por Conversa (Ticket)</MenuItem>
                              <MenuItem value="contact">Por Cliente (Contato)</MenuItem>
                            </Select>
                          </FormControl>
                          <Typography variant="caption" style={{ marginTop: 4, display: 'block', color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#64748b' }}>
                            {memoryType === 'ticket' 
                              ? 'A memoria persiste apenas durante o ticket aberto.'
                              : 'A memoria persiste entre diferentes tickets do mesmo cliente.'}
                          </Typography>
                          {memoryType === 'contact' && (
                            <>
                              <Button
                                variant="outlined"
                                color="secondary"
                                size="small"
                                onClick={() => {
                                  setSelectedContact(null);
                                  setContactsSearchTerm('');
                                  setContactsList([]);
                                  setClearMemoryDialogOpen(true);
                                }}
                                style={{ marginTop: 8 }}
                                startIcon={<FiTrash2 />}
                              >
                                Limpar Memoria do Cliente
                              </Button>
                              <Dialog
                                open={clearMemoryDialogOpen}
                                onClose={() => {
                                  setClearMemoryDialogOpen(false);
                                  setSelectedContact(null);
                                  setContactsSearchTerm('');
                                  setContactsList([]);
                                }}
                                maxWidth="sm"
                                fullWidth
                              >
                                <DialogTitle>Limpar Memoria do Cliente</DialogTitle>
                                <DialogContent>
                                  <Autocomplete
                                    autoFocus
                                    loading={contactsLoading}
                                    options={contactsList}
                                    value={selectedContact}
                                    onChange={(event, newValue) => setSelectedContact(newValue)}
                                    onInputChange={(event, newInputValue) => setContactsSearchTerm(newInputValue)}
                                    getOptionLabel={(option) => {
                                      if (typeof option === 'string') return option;
                                      return option.name ? `${option.name} (${option.number || 'N/A'})` : `Contato #${option.id}`;
                                    }}
                                    renderInput={(params) => (
                                      <TextField
                                        {...params}
                                        margin="dense"
                                        label="Buscar Contato"
                                        variant="outlined"
                                        fullWidth
                                        placeholder="Digite o nome ou numero do contato"
                                        helperText="Digite pelo menos 2 caracteres para buscar"
                                      />
                                    )}
                                    noOptionsText={contactsSearchTerm.length < 2 ? "Digite pelo menos 2 caracteres" : "Nenhum contato encontrado"}
                                    style={{ marginTop: 8, marginBottom: 16 }}
                                  />
                                  {selectedContact && (
                                    <Box style={{ marginTop: 16, padding: 12, backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)', borderRadius: 8 }}>
                                      <Typography variant="body2" style={{ fontWeight: 600, marginBottom: 4 }}>
                                        Contato Selecionado:
                                      </Typography>
                                      <Typography variant="body2">
                                        <strong>Nome:</strong> {selectedContact.name || 'N/A'}
                                      </Typography>
                                      <Typography variant="body2">
                                        <strong>Numero:</strong> {selectedContact.number || 'N/A'}
                                      </Typography>
                                    </Box>
                                  )}
                                  <Typography variant="body2" style={{ marginTop: 16, color: '#d32f2f' }}>
                                    Atencao: Esta acao nao pode ser desfeita.
                                  </Typography>
                                </DialogContent>
                                <DialogActions>
                                  <Button 
                                    onClick={() => {
                                      setClearMemoryDialogOpen(false);
                                      setSelectedContact(null);
                                      setContactsSearchTerm('');
                                      setContactsList([]);
                                    }} 
                                    color="primary"
                                  >
                                    Cancelar
                                  </Button>
                                  <Button
                                    onClick={async () => {
                                      if (!selectedContact || !selectedContact.id) {
                                        toast.error('Por favor, selecione um contato');
                                        return;
                                      }
                                      
                                      setClearingMemory(true);
                                      try {
                                        const response = await api.delete(`/flowbuilder/ia-agent-memory/contact/${selectedContact.id}`);
                                        if (response.data.success) {
                                          toast.success(`Memoria limpa com sucesso! ${response.data.deletedCount || 0} mensagens removidas.`);
                                          setClearMemoryDialogOpen(false);
                                          setSelectedContact(null);
                                          setContactsSearchTerm('');
                                          setContactsList([]);
                                        } else {
                                          toast.error(response.data.error || 'Erro ao limpar memoria');
                                        }
                                      } catch (error) {
                                        console.error('Erro ao limpar memoria:', error);
                                        toast.error(error.response?.data?.error || 'Erro ao limpar memoria');
                                      } finally {
                                        setClearingMemory(false);
                                      }
                                    }}
                                    color="secondary"
                                    variant="contained"
                                    disabled={clearingMemory || !selectedContact}
                                    startIcon={<FiTrash2 />}
                                  >
                                    {clearingMemory ? 'Limpando...' : 'Limpar Memoria'}
                                  </Button>
                                </DialogActions>
                              </Dialog>
                            </>
                          )}
                        </Grid>
                        <Grid item xs={6}>
                          <TextField
                            label="Limite de Turnos"
                            type="number"
                            value={memoryTurnLimit}
                            onChange={(e) => setMemoryTurnLimit(parseInt(e.target.value))}
                            fullWidth
                            variant="outlined"
                            inputProps={{ min: 1, max: 50 }}
                          />
                        </Grid>
                        <Grid item xs={6}>
                          <TextField
                            label="Janela de Contexto"
                            type="number"
                            value={memoryContextWindow}
                            onChange={(e) => setMemoryContextWindow(parseInt(e.target.value))}
                            fullWidth
                            variant="outlined"
                            inputProps={{ min: 1000, max: 32000 }}
                          />
                        </Grid>
                      </>
                    )}
                  </Grid>
                </AccordionDetails>
              </Accordion>
            </Grid>
          </Grid>
        </TabPanel>


        {/* ========== ABA 2: PROMPTS ========== */}
        <TabPanel value={tabValue} index={1}>
          <Grid container spacing={3}>
            {/* Secao: Prompts do Sistema */}
            <Grid item xs={12}>
              <Paper className={classes.sectionPaper}>
                <Typography variant="h6" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                  Prompts do Sistema
                </Typography>
                <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#64748b', marginBottom: '16px' }}>
                  Defina o comportamento e personalidade do agente
                </Typography>

                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <TextField
                      label="Prompt do Sistema"
                      value={systemPrompt}
                      onChange={(e) => setSystemPrompt(e.target.value)}
                      fullWidth
                      multiline
                      rows={6}
                      variant="outlined"
                      placeholder="Voce e um assistente virtual prestativo e amigavel..."
                      className={classes.formControl}
                    />
                  </Grid>
                  
                  <Grid item xs={12}>
                    <Box style={{ position: 'relative' }}>
                      <TextField
                        label="Template do Prompt do Usuario"
                        value={userPromptTemplate}
                        onChange={(e) => setUserPromptTemplate(e.target.value)}
                        inputRef={(ref) => setUserPromptInputRef(ref)}
                        fullWidth
                        multiline
                        rows={3}
                        variant="outlined"
                        placeholder="{{message}} - Use {{variavel}} para inserir variaveis"
                        helperText="Use {{message}} para a mensagem do usuario e {{variavel}} para outras variaveis"
                        className={classes.formControl}
                        InputProps={{
                          endAdornment: (
                            <InputAdornment position="end">
                              <Tooltip title="Inserir variavel" arrow>
                                <IconButton
                                  onClick={(e) => setVariablePopoverAnchor(e.currentTarget)}
                                  edge="end"
                                  size="small"
                                  style={{ marginRight: -8, color: nodeCategoryColor }}
                                >
                                  <FiCode />
                                </IconButton>
                              </Tooltip>
                            </InputAdornment>
                          )
                        }}
                      />
                      
                      <Popover
                        open={Boolean(variablePopoverAnchor)}
                        anchorEl={variablePopoverAnchor}
                        onClose={() => setVariablePopoverAnchor(null)}
                        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
                        transformOrigin={{ vertical: 'top', horizontal: 'left' }}
                        PaperProps={{
                          style: {
                            backgroundColor: darkMode ? 'rgba(30, 30, 30, 0.95)' : '#ffffff',
                            border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
                            borderRadius: '12px',
                            maxHeight: '300px',
                            overflow: 'auto',
                            minWidth: '200px',
                          }
                        }}
                      >
                        <List dense>
                          <ListItem disabled>
                            <ListItemText 
                              primary="Variaveis do Sistema" 
                              primaryTypographyProps={{ style: { fontWeight: 'bold', color: nodeCategoryColor } }}
                            />
                          </ListItem>
                          {SYSTEM_VARIABLES_LIST.map((varName) => (
                            <ListItem 
                              key={varName} 
                              button 
                              onClick={() => handleInsertVariableInTemplate(varName)}
                            >
                              <ListItemText primary={varName} />
                            </ListItem>
                          ))}
                          
                          {variables && Object.keys(variables).filter(v => !SYSTEM_VARIABLES_LIST.includes(v)).length > 0 && (
                            <>
                              <Divider style={{ margin: '8px 0' }} />
                              <ListItem disabled>
                                <ListItemText 
                                  primary="Variaveis Personalizadas" 
                                  primaryTypographyProps={{ style: { fontWeight: 'bold', color: nodeCategoryColor } }}
                                />
                              </ListItem>
                              {Object.keys(variables).filter(v => !SYSTEM_VARIABLES_LIST.includes(v)).map((varName) => (
                                <ListItem 
                                  key={varName} 
                                  button 
                                  onClick={() => handleInsertVariableInTemplate(varName)}
                                >
                                  <ListItemText primary={varName} />
                                </ListItem>
                              ))}
                            </>
                          )}
                        </List>
                      </Popover>
                    </Box>
                  </Grid>
                </Grid>
              </Paper>
            </Grid>

            {/* Secao: Teste do Agente */}
            <Grid item xs={12}>
              <Paper className={classes.sectionPaper}>
                <Typography variant="h6" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                  Teste do Agente
                </Typography>
                <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#64748b', marginBottom: '16px' }}>
                  Envie uma mensagem de teste para verificar o comportamento do agente
                </Typography>

                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <TextField
                      label="Mensagem de Teste"
                      value={testPrompt}
                      onChange={(e) => setTestPrompt(e.target.value)}
                      fullWidth
                      multiline
                      rows={3}
                      variant="outlined"
                      placeholder="Digite uma mensagem para testar o agente..."
                      className={classes.formControl}
                    />
                  </Grid>
                  
                  <Grid item xs={12}>
                    <Button
                      onClick={handleTestAgent}
                      variant="contained"
                      color="primary"
                      startIcon={<FiPlay />}
                      disabled={testLoading || !testPrompt.trim()}
                      fullWidth
                      className={classes.modernButton}
                    >
                      {testLoading ? 'Testando...' : 'Testar Agente'}
                    </Button>
                  </Grid>
                  
                  {testResponse && (
                    <Grid item xs={12}>
                      <Typography variant="subtitle2" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b', fontWeight: 600 }}>
                        Resposta do Agente:
                      </Typography>
                      <div className={classes.testResponseContainer}>
                        {testResponse}
                      </div>
                    </Grid>
                  )}
                </Grid>
              </Paper>
            </Grid>
          </Grid>
        </TabPanel>


        {/* ========== ABA 3: MIDIA (Audio STT + TTS) ========== */}
        <TabPanel value={tabValue} index={2}>
          <Grid container spacing={3}>
            {/* Secao: Audio (STT - Speech to Text) */}
            <Grid item xs={12}>
              <Paper className={classes.sectionPaper}>
                <Typography variant="h6" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                  Transcricao de Audio (STT)
                </Typography>
                <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#64748b', marginBottom: '16px' }}>
                  Configure como o agente deve processar mensagens de audio recebidas
                </Typography>

                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={audioConfig.enabled || false}
                          onChange={(e) => setAudioConfig({
                            ...audioConfig,
                            enabled: e.target.checked
                          })}
                          color="primary"
                        />
                      }
                      label={
                        <Typography style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                          Aceitar mensagens de audio
                        </Typography>
                      }
                    />
                  </Grid>

                  {audioConfig.enabled && (
                    <>
                      <Grid item xs={12}>
                        <Paper 
                          elevation={0} 
                          style={{ 
                            padding: '12px', 
                            backgroundColor: darkMode ? 'rgba(59, 130, 246, 0.1)' : 'rgba(59, 130, 246, 0.05)',
                            border: `1px solid ${darkMode ? 'rgba(59, 130, 246, 0.3)' : 'rgba(59, 130, 246, 0.2)'}`,
                            borderRadius: '8px'
                          }}
                        >
                          <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.8)' : '#475569' }}>
                            Se a transcricao automatica estiver ativa na empresa, ela sera reutilizada (sem custo adicional).
                          </Typography>
                        </Paper>
                      </Grid>

                      <Grid item xs={12} md={6}>
                        <FormControl fullWidth variant="outlined">
                          <InputLabel>Provedor de Transcricao</InputLabel>
                          <Select
                            value={audioConfig.provider || 'groq'}
                            onChange={(e) => setAudioConfig({
                              ...audioConfig,
                              provider: e.target.value,
                              model: e.target.value === 'groq' ? 'whisper-large-v3-turbo' : 
                                     e.target.value === 'openai' ? 'whisper-1' : 
                                     'gemini-1.5-flash'
                            })}
                            label="Provedor de Transcricao"
                          >
                            <MenuItem value="groq">Groq (Recomendado - Gratis)</MenuItem>
                            <MenuItem value="openai">OpenAI Whisper</MenuItem>
                            <MenuItem value="gemini">Google Gemini</MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>

                      <Grid item xs={12} md={6}>
                        <FormControl fullWidth variant="outlined">
                          <InputLabel>Modelo</InputLabel>
                          <Select
                            value={audioConfig.model || 'whisper-large-v3-turbo'}
                            onChange={(e) => setAudioConfig({
                              ...audioConfig,
                              model: e.target.value
                            })}
                            label="Modelo"
                          >
                            {audioConfig.provider === 'groq' && [
                              <MenuItem key="whisper-large-v3-turbo" value="whisper-large-v3-turbo">whisper-large-v3-turbo (Rapido)</MenuItem>,
                              <MenuItem key="whisper-large-v3" value="whisper-large-v3">whisper-large-v3 (Preciso)</MenuItem>,
                              <MenuItem key="distil-whisper-large-v3-en" value="distil-whisper-large-v3-en">distil-whisper (Ingles)</MenuItem>
                            ]}
                            {audioConfig.provider === 'openai' && 
                              <MenuItem key="whisper-1" value="whisper-1">whisper-1</MenuItem>
                            }
                            {audioConfig.provider === 'gemini' && [
                              <MenuItem key="gemini-1.5-flash" value="gemini-1.5-flash">gemini-1.5-flash (Rapido)</MenuItem>,
                              <MenuItem key="gemini-1.5-pro" value="gemini-1.5-pro">gemini-1.5-pro (Preciso)</MenuItem>
                            ]}
                          </Select>
                        </FormControl>
                      </Grid>

                      <Grid item xs={12}>
                        <TextField
                          fullWidth
                          label="API Key (opcional)"
                          type="password"
                          variant="outlined"
                          value={audioConfig.apiKey || ''}
                          onChange={(e) => setAudioConfig({
                            ...audioConfig,
                            apiKey: e.target.value
                          })}
                          helperText="Deixe vazio para usar a chave configurada na empresa"
                        />
                      </Grid>

                      <Grid item xs={12}>
                        <FormControl fullWidth variant="outlined">
                          <InputLabel>Comportamento de Fallback</InputLabel>
                          <Select
                            value={audioConfig.fallbackBehavior || 'placeholder'}
                            onChange={(e) => setAudioConfig({
                              ...audioConfig,
                              fallbackBehavior: e.target.value
                            })}
                            label="Comportamento de Fallback"
                          >
                            <MenuItem value="placeholder">Usar placeholder (recomendado)</MenuItem>
                            <MenuItem value="ignore">Ignorar audio</MenuItem>
                            <MenuItem value="error">Gerar erro</MenuItem>
                          </Select>
                        </FormControl>
                        <Typography variant="caption" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8', marginTop: '8px', display: 'block' }}>
                          Define o que fazer quando o audio nao pode ser transcrito
                        </Typography>
                      </Grid>
                    </>
                  )}
                </Grid>
              </Paper>
            </Grid>


            {/* Secao: TTS (Text to Speech) */}
            <Grid item xs={12}>
              <Paper className={classes.sectionPaper}>
                <Typography variant="h6" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                  Sintese de Voz (TTS)
                </Typography>
                <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b', marginBottom: '16px' }}>
                  Configure a conversao de texto em audio. Quando habilitado, as respostas do agente serao convertidas em audio.
                </Typography>

                <Grid container spacing={2}>
                  <Grid item xs={12}>
                    <FormControlLabel
                      control={
                        <Switch
                          checked={ttsConfig.enabled || false}
                          onChange={(e) => setTtsConfig({
                            ...ttsConfig,
                            enabled: e.target.checked
                          })}
                          color="primary"
                        />
                      }
                      label={
                        <Typography style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                          Habilitar TTS (Conversao de Texto em Audio)
                        </Typography>
                      }
                    />
                  </Grid>

                  {ttsConfig.enabled && (
                    <>
                      <Grid item xs={12} md={6}>
                        <FormControl fullWidth variant="outlined">
                          <InputLabel>Provedor TTS</InputLabel>
                          <Select
                            value={ttsConfig.provider || 'company_default'}
                            onChange={(e) => setTtsConfig({
                              ...ttsConfig,
                              provider: e.target.value,
                              voice: ''
                            })}
                            label="Provedor TTS"
                          >
                            <MenuItem value="company_default">Padrao da Empresa</MenuItem>
                            <MenuItem value="piper">Piper (Local - Gratis)</MenuItem>
                            <MenuItem value="openai">OpenAI TTS</MenuItem>
                            <MenuItem value="azure">Azure Speech</MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>

                      <Grid item xs={12} md={6}>
                        <FormControl fullWidth variant="outlined">
                          <InputLabel>Voz</InputLabel>
                          <Select
                            value={ttsConfig.voice || ''}
                            onChange={(e) => setTtsConfig({
                              ...ttsConfig,
                              voice: e.target.value
                            })}
                            label="Voz"
                          >
                            <MenuItem value=""><em>Padrao do provedor</em></MenuItem>
                            {(ttsConfig.provider === 'piper' || ttsConfig.provider === 'company_default') && [
                              <MenuItem key="pt_BR-faber-medium" value="pt_BR-faber-medium">Faber (Masculino PT-BR)</MenuItem>,
                              <MenuItem key="pt_BR-dii-medium" value="pt_BR-dii-medium">Dii (Feminino PT-BR)</MenuItem>
                            ]}
                            {ttsConfig.provider === 'openai' && [
                              <MenuItem key="alloy" value="alloy">Alloy</MenuItem>,
                              <MenuItem key="echo" value="echo">Echo</MenuItem>,
                              <MenuItem key="fable" value="fable">Fable</MenuItem>,
                              <MenuItem key="onyx" value="onyx">Onyx</MenuItem>,
                              <MenuItem key="nova" value="nova">Nova</MenuItem>,
                              <MenuItem key="shimmer" value="shimmer">Shimmer</MenuItem>
                            ]}
                            {ttsConfig.provider === 'azure' && [
                              <MenuItem key="pt-BR-FranciscaNeural" value="pt-BR-FranciscaNeural">Francisca (Feminino PT-BR)</MenuItem>,
                              <MenuItem key="pt-BR-AntonioNeural" value="pt-BR-AntonioNeural">Antonio (Masculino PT-BR)</MenuItem>
                            ]}
                          </Select>
                        </FormControl>
                      </Grid>

                      {ttsConfig.provider === 'openai' && (
                        <Grid item xs={12}>
                          <TextField
                            label="OpenAI API Key (Opcional)"
                            fullWidth
                            variant="outlined"
                            type="password"
                            value={ttsConfig.apiKey || ''}
                            onChange={(e) => setTtsConfig({
                              ...ttsConfig,
                              apiKey: e.target.value
                            })}
                            placeholder="sk-..."
                            helperText="Deixe vazio para usar a chave configurada no ambiente ou na empresa"
                          />
                        </Grid>
                      )}

                      {ttsConfig.provider === 'azure' && (
                        <>
                          <Grid item xs={12} md={6}>
                            <TextField
                              label="Azure API Key (Opcional)"
                              fullWidth
                              variant="outlined"
                              type="password"
                              value={ttsConfig.apiKey || ''}
                              onChange={(e) => setTtsConfig({
                                ...ttsConfig,
                                apiKey: e.target.value
                              })}
                              helperText="Deixe vazio para usar a chave da empresa"
                            />
                          </Grid>
                          <Grid item xs={12} md={6}>
                            <TextField
                              label="Azure Region (Opcional)"
                              fullWidth
                              variant="outlined"
                              value={ttsConfig.azureRegion || ''}
                              onChange={(e) => setTtsConfig({
                                ...ttsConfig,
                                azureRegion: e.target.value
                              })}
                              placeholder="brazilsouth"
                              helperText="Ex: brazilsouth, eastus"
                            />
                          </Grid>
                        </>
                      )}

                      <Grid item xs={12} md={6}>
                        <FormControl fullWidth variant="outlined">
                          <InputLabel>Formato de Audio</InputLabel>
                          <Select
                            value={ttsConfig.format || 'mp3'}
                            onChange={(e) => setTtsConfig({
                              ...ttsConfig,
                              format: e.target.value
                            })}
                            label="Formato de Audio"
                          >
                            <MenuItem value="mp3">MP3 (Recomendado)</MenuItem>
                            <MenuItem value="wav">WAV</MenuItem>
                            <MenuItem value="ogg">OGG</MenuItem>
                          </Select>
                        </FormControl>
                      </Grid>

                      <Grid item xs={12} md={6}>
                        <FormControl fullWidth variant="outlined">
                          <InputLabel>Modo de Envio</InputLabel>
                          <Select
                            value={ttsConfig.sendMode || 'audio_and_text'}
                            onChange={(e) => setTtsConfig({
                              ...ttsConfig,
                              sendMode: e.target.value
                            })}
                            label="Modo de Envio"
                          >
                            <MenuItem value="audio_and_text">Audio + Texto</MenuItem>
                            <MenuItem value="audio_only">Somente Audio</MenuItem>
                            <MenuItem value="text_only">Somente Texto</MenuItem>
                          </Select>
                        </FormControl>
                        <Typography variant="caption" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#94a3b8' }}>
                          {ttsConfig.sendMode === 'audio_and_text' && 'Envia audio e texto para o cliente'}
                          {ttsConfig.sendMode === 'audio_only' && 'Envia apenas o audio (sem mensagem de texto)'}
                          {ttsConfig.sendMode === 'text_only' && 'Envia apenas texto (TTS desabilitado temporariamente)'}
                        </Typography>
                      </Grid>


                      {/* Controles Avancados (Piper) */}
                      {(ttsConfig.provider === 'piper' || ttsConfig.provider === 'company_default') && (
                        <>
                          <Grid item xs={12}>
                            <Divider style={{ margin: '16px 0' }} />
                            <Typography variant="subtitle1" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b', marginBottom: '16px', fontWeight: 600 }}>
                              Controles Avancados (Piper)
                            </Typography>
                          </Grid>

                          <Grid item xs={12} md={6}>
                            <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b', marginBottom: '8px' }}>
                              Velocidade da Fala: {ttsConfig.speed?.toFixed(2) || '1.00'}x
                            </Typography>
                            <Slider
                              value={ttsConfig.speed || 1.0}
                              onChange={(e, value) => setTtsConfig({
                                ...ttsConfig,
                                speed: value
                              })}
                              min={0.75}
                              max={1.5}
                              step={0.05}
                              marks={[
                                { value: 0.75, label: 'Lento' },
                                { value: 1.0, label: 'Normal' },
                                { value: 1.5, label: 'Rapido' }
                              ]}
                              valueLabelDisplay="auto"
                              valueLabelFormat={(value) => `${value.toFixed(2)}x`}
                            />
                            <Typography variant="caption" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8' }}>
                              Ajusta a velocidade da fala. 1.0 = normal
                            </Typography>
                          </Grid>

                          <Grid item xs={12} md={6}>
                            <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b', marginBottom: '8px' }}>
                              Expressividade: {((ttsConfig.expressiveness || 0.667) * 100).toFixed(0)}%
                            </Typography>
                            <Slider
                              value={ttsConfig.expressiveness || 0.667}
                              onChange={(e, value) => setTtsConfig({
                                ...ttsConfig,
                                expressiveness: value
                              })}
                              min={0.1}
                              max={1.0}
                              step={0.05}
                              marks={[
                                { value: 0.1, label: 'Robotico' },
                                { value: 0.5, label: 'Neutro' },
                                { value: 1.0, label: 'Expressivo' }
                              ]}
                              valueLabelDisplay="auto"
                              valueLabelFormat={(value) => `${(value * 100).toFixed(0)}%`}
                            />
                            <Typography variant="caption" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8' }}>
                              Controla a variacao na entonacao
                            </Typography>
                          </Grid>

                          <Grid item xs={12} md={6}>
                            <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b', marginBottom: '8px' }}>
                              Pausa entre Frases: {(ttsConfig.sentenceSilence || 0).toFixed(1)}s
                            </Typography>
                            <Slider
                              value={ttsConfig.sentenceSilence || 0}
                              onChange={(e, value) => setTtsConfig({
                                ...ttsConfig,
                                sentenceSilence: value
                              })}
                              min={0}
                              max={2}
                              step={0.1}
                              marks={[
                                { value: 0, label: 'Sem pausa' },
                                { value: 1, label: '1s' },
                                { value: 2, label: '2s' }
                              ]}
                              valueLabelDisplay="auto"
                              valueLabelFormat={(value) => `${value.toFixed(1)}s`}
                            />
                            <Typography variant="caption" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8' }}>
                              Adiciona uma pausa entre cada frase
                            </Typography>
                          </Grid>
                        </>
                      )}
                    </>
                  )}
                </Grid>
              </Paper>
            </Grid>
          </Grid>
        </TabPanel>
      </DialogContent>

      <DialogActions style={{ padding: '16px 24px', borderTop: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}` }}>
        <Button onClick={handleClose} style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          variant="contained"
          color="primary"
          className={classes.modernButton}
        >
          {open === 'edit' ? 'Salvar Alteracoes' : 'Adicionar Agente'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
