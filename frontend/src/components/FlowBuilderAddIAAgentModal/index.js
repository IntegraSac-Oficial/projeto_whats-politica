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
  FiHelpCircle,
  FiPlus,
  FiTrash2,
  FiSettings,
  FiCode,
  FiPlay,
  FiChevronDown,
  FiCpu,
  FiList
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import api from '../../services/api';
import VariableInput from '../VariableInput';
import { SYSTEM_VARIABLES_LIST } from '../../constants/systemVariables';
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';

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
  toolItem: {
    borderRadius: theme.spacing(1),
    padding: theme.spacing(1),
    marginBottom: theme.spacing(1),
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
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

const DEFAULT_TOOLS = [
  { name: 'web_search', enabled: false, description: 'Busca na web' },
  { name: 'calculator', enabled: false, description: 'Calculadora' },
  { name: 'date_time', enabled: true, description: 'Data e hora atual' },
  { name: 'file_reader', enabled: false, description: 'Leitor de arquivos' },
  { name: 'image_generator', enabled: false, description: 'Gerador de imagens' },
];

const MODEL_OPTIONS = {
  openai: [
    // Modelos GPT-5 (mais recentes)
    'gpt-5.1',          // GPT-5.1 (mais avançado para codificação e agentes)
    'gpt-5-mini',       // GPT-5 mini (rápido e econômico)
    'gpt-5-nano',      // GPT-5 nano (mais rápido e econômico)
    // Modelos GPT-4
    'gpt-4o',           // GPT-4o (multimodal)
    'gpt-4o-mini',      // GPT-4o mini (versão rápida e econômica)
    'gpt-4-turbo'       // GPT-4 Turbo (otimizado para desempenho)
  ],
  anthropic: [
    'claude-3-5-sonnet-20241022',  // Mais recente (Claude 3.5 Sonnet)
    'claude-3-5-haiku-20241022',   // Claude 3.5 Haiku (rápido)
    'claude-3-opus-20240229',      // Claude 3 Opus
    'claude-3-sonnet-20240229',    // Claude 3 Sonnet
    'claude-3-haiku-20240307'      // Claude 3 Haiku
  ],
  gemini: [
    'gemini-2.5-flash',      // Mais recente e equilibrado (1M tokens)
    'gemini-2.5-pro',        // Modelo mais avançado para raciocínio complexo
    'gemini-2.5-flash-lite', // Mais rápido e econômico
    'gemini-2.0-flash',      // Versão 2.0 Flash
    'gemini-1.5-pro',        // Versão 1.5 Pro (legado)
    'gemini-1.5-flash'       // Versão 1.5 Flash (legado)
  ],
  groq: [
    // Modelos Llama 4 (mais recentes)
    'meta-llama/llama-4-maverick-17b-128e-instruct',  // Llama 4 Maverick 17B (multimodal, 128K tokens) - MAIS RECENTE
    'meta-llama/llama-guard-4-12b',                   // Llama Guard 4 12B (moderação de conteúdo)
    // Modelos Llama 3.3 e 3.1
    'llama-3.3-70b-versatile',          // Llama 3.3 70B (versátil e poderoso)
    'llama-3.1-8b-instant',            // Llama 3.1 8B (rápido)
    // Modelos Llama legado (mantidos para compatibilidade)
    'llama3-8b-8192',                  // Llama 3 8B (formato antigo)
    // Modelos especializados
    'openai/gpt-oss-120b',             // GPT OSS 120B (código aberto, 120B parâmetros)
    'openai/gpt-oss-20b',              // GPT OSS 20B (versão menor, 20B parâmetros)
    // Modelos Gemma
    'gemma-7b-it'                      // Gemma 7B
  ],
  ollama: [
    'llama3.2',      // Llama 3.2 (mais recente)
    'llama3.1',      // Llama 3.1
    'llama3',        // Llama 3
    'mistral',       // Mistral
    'codellama',     // CodeLlama
    'phi3',          // Phi-3
    'qwen2'          // Qwen 2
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
  
  // Cor da categoria IA (rosa) - sempre usada para o node iaAgent
  const nodeCategoryColor = '#EC4899';
  const darkMode = theme.palette.type === 'dark';
  
  const [tabValue, setTabValue] = useState(0);
  const [testLoading, setTestLoading] = useState(false);
  const [testResponse, setTestResponse] = useState(null);
  const [testPrompt, setTestPrompt] = useState('Olá! Como você pode me ajudar?');
  
  // Estados do agente
  const [model, setModel] = useState('openai');
  const [modelName, setModelName] = useState('gpt-4o');
  const [enableMemory, setEnableMemory] = useState(false);
  const [memoryType, setMemoryType] = useState('ticket'); // 'ticket' ou 'contact'
  const [memoryTurnLimit, setMemoryTurnLimit] = useState(10);
  const [memoryContextWindow, setMemoryContextWindow] = useState(4000);
  const [clearingMemory, setClearingMemory] = useState(false);
  const [clearMemoryDialogOpen, setClearMemoryDialogOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState(null);
  const [contactsSearchTerm, setContactsSearchTerm] = useState('');
  const [contactsList, setContactsList] = useState([]);
  const [contactsLoading, setContactsLoading] = useState(false);
  const [systemPrompt, setSystemPrompt] = useState('Você é um assistente útil e prestativo.');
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
  
  // Tools e variáveis
  const [tools, setTools] = useState(DEFAULT_TOOLS);
  const [setters, setSetters] = useState([]);
  const [newVariableName, setNewVariableName] = useState('');
  const [newVariablePath, setNewVariablePath] = useState('');
  
  // Estado para o popover de variáveis no template
  const [variablePopoverAnchor, setVariablePopoverAnchor] = useState(null);
  const [userPromptInputRef, setUserPromptInputRef] = useState(null);
  
  // Estado para o menu de seleção de variável existente
  const [variableSelectMenuAnchor, setVariableSelectMenuAnchor] = useState(null);
  
  // ========== ESTADOS PARA CONFIGURAÇÃO DE ENTRADA ==========
  const [inputSource, setInputSource] = useState('user_message');
  const [inputVariableName, setInputVariableName] = useState('');
  
  // ========== ESTADOS PARA MODO AUTÔNOMO ==========
  const [autonomousEnabled, setAutonomousEnabled] = useState(false);
  const [selfEvaluationPrompt, setSelfEvaluationPrompt] = useState('');
  const [maxInteractions, setMaxInteractions] = useState(10);
  const [enableFallback, setEnableFallback] = useState(true);
  const [generateSummary, setGenerateSummary] = useState(true);
  const [saveSummaryToVariable, setSaveSummaryToVariable] = useState('');
  const [timeoutEnabled, setTimeoutEnabled] = useState(false);
  const [timeoutDuration, setTimeoutDuration] = useState(300);
  const [timeoutAction, setTimeoutAction] = useState('fallback');
  
  // ========== ESTADOS PARA CONFIGURAÇÃO DE ÁUDIO ==========
  const [audioConfig, setAudioConfig] = useState({
    enabled: false,
    provider: 'groq',
    model: 'whisper-large-v3-turbo',
    apiKey: '',
    fallbackBehavior: 'placeholder'
  });

  useEffect(() => {
    // Só carregar dados quando o modal estiver aberto
    if (open === 'create' || open === 'edit') {
      if (data) {
        // Os dados podem estar em data.data (quando vem do node) ou diretamente em data
        const nodeDataFromProps = data.data || data;
        
        // Só atualizar se realmente houver dados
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
          setSystemPrompt(nodeDataFromProps.systemPrompt || 'Você é um assistente útil e prestativo.');
          setUserPromptTemplate(nodeDataFromProps.userPromptTemplate || '{{message}}');
          setTemperature(nodeDataFromProps.temperature || 0.7);
          setMaxTokens(nodeDataFromProps.maxTokens || 2000);
          setDisplayResponse(nodeDataFromProps.displayResponse !== undefined ? nodeDataFromProps.displayResponse : true);
          setOpenaiApiKey(nodeDataFromProps.openaiApiKey || '');
          setAnthropicApiKey(nodeDataFromProps.anthropicApiKey || '');
          setGeminiApiKey(nodeDataFromProps.geminiApiKey || '');
          setGroqApiKey(nodeDataFromProps.groqApiKey || '');
          setCustomEndpoint(nodeDataFromProps.customEndpoint || '');
          setTools(Array.isArray(nodeDataFromProps.tools) ? nodeDataFromProps.tools : DEFAULT_TOOLS);
          
          // Garantir que setters seja sempre um array
          let settersData = [];
          if (nodeDataFromProps.setters) {
            if (Array.isArray(nodeDataFromProps.setters)) {
              settersData = nodeDataFromProps.setters;
            } else if (typeof nodeDataFromProps.setters === 'object') {
              // Converter objeto para array [{key, path}]
              settersData = Object.entries(nodeDataFromProps.setters).map(([key, path]) => ({
                key,
                path: path || ''
              }));
            }
          }
          setSetters(settersData);
          
          // ========== CARREGAR DADOS DE CONFIGURAÇÃO DE ENTRADA ==========
          if (nodeDataFromProps.inputConfig) {
            setInputSource(nodeDataFromProps.inputConfig.source || 'user_message');
            setInputVariableName(nodeDataFromProps.inputConfig.variableName || '');
          }
          
          // ========== CARREGAR DADOS DO MODO AUTÔNOMO ==========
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
          
          // ========== CARREGAR DADOS DE CONFIGURAÇÃO DE ÁUDIO ==========
          if (nodeDataFromProps.audioConfig) {
            setAudioConfig({
              enabled: nodeDataFromProps.audioConfig.enabled || false,
              provider: nodeDataFromProps.audioConfig.provider || 'groq',
              model: nodeDataFromProps.audioConfig.model || 'whisper-large-v3-turbo',
              apiKey: nodeDataFromProps.audioConfig.apiKey || '',
              fallbackBehavior: nodeDataFromProps.audioConfig.fallbackBehavior || 'placeholder'
            });
          }
        }
      } else {
        // Resetar quando não há dados (criação de novo node)
        setModel('openai');
        setModelName('gpt-4o');
        setEnableMemory(false);
        setMemoryTurnLimit(10);
        setMemoryContextWindow(4000);
      setSystemPrompt('Você é um assistente útil e prestativo.');
      setUserPromptTemplate('{{message}}');
      setTemperature(0.7);
        setMaxTokens(2000);
      setDisplayResponse(true);
        setOpenaiApiKey('');
        setAnthropicApiKey('');
        setGeminiApiKey('');
        setGroqApiKey('');
        setCustomEndpoint('');
        setTools(DEFAULT_TOOLS);
        setSetters([]);
        setNewVariableName('');
        setNewVariablePath('');
        setVariableSelectMenuAnchor(null);
        // Resetar audioConfig
        setAudioConfig({
          enabled: false,
          provider: 'groq',
          model: 'whisper-large-v3-turbo',
          apiKey: '',
          fallbackBehavior: 'placeholder'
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
          params: {
            name: contactsSearchTerm
          }
        });
        // O endpoint retorna um array de contatos diretamente
        setContactsList(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error('Erro ao buscar contatos:', error);
        setContactsList([]);
      } finally {
        setContactsLoading(false);
      }
    };

    const timeoutId = setTimeout(searchContacts, 300); // Debounce de 300ms
    return () => clearTimeout(timeoutId);
  }, [contactsSearchTerm]);

  const handleSave = () => {
    const agentData = {
      model,
      modelName,
      enableMemory,
      memoryType: enableMemory ? memoryType : undefined, // Só incluir se memória estiver habilitada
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
      tools,
      setters,
      displayResponse,
      // ========== NOVO: CONFIGURAÇÃO DE ENTRADA ==========
      inputConfig: {
        source: inputSource,
        variableName: inputSource === 'variable' ? inputVariableName : undefined
      },
      // ========== NOVO: CONFIGURAÇÃO DE MODO AUTÔNOMO ==========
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
      // ========== NOVO: CONFIGURAÇÃO DE ÁUDIO ==========
      audioConfig: audioConfig.enabled ? audioConfig : undefined,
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

  const handleToolToggle = (toolIndex) => {
    const updatedTools = [...tools];
    updatedTools[toolIndex].enabled = !updatedTools[toolIndex].enabled;
    setTools(updatedTools);
  };

  const handleAddVariable = () => {
    if (!newVariableName.trim() || !newVariablePath.trim()) {
      toast.error('Nome e caminho da variável são obrigatórios');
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

  // Função para inserir variável no template do usuário
  const handleInsertVariableInTemplate = (variableName) => {
    const input = userPromptInputRef;
    if (!input) {
      // Se não houver referência, apenas adiciona ao final
      setUserPromptTemplate(prev => prev + `{{${variableName}}}`);
    } else {
      const cursorPosition = input.selectionStart || 0;
      const currentValue = userPromptTemplate || '';
      const newValue = 
        currentValue.substring(0, cursorPosition) +
        `{{${variableName}}}` +
        currentValue.substring(cursorPosition);
      setUserPromptTemplate(newValue);
      
      // Reposiciona o cursor após a variável inserida
      setTimeout(() => {
        if (input) {
          const newPosition = cursorPosition + variableName.length + 4; // 4 = "{{}}"
          input.setSelectionRange(newPosition, newPosition);
          input.focus();
        }
      }, 0);
    }
    setVariablePopoverAnchor(null);
  };

  // Obter todas as variáveis disponíveis (sistema + personalizadas)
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
        testMessage: testPrompt, // Mensagem de teste que será usada como variável
        temperature,
        maxTokens,
        enableMemory,
        memoryType: enableMemory ? memoryType : undefined, // Só incluir se memória estiver habilitada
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
        {/* Efeito de brilho sutil */}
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
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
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
            variant="scrollable"
            scrollButtons="auto"
            style={{
              backgroundColor: darkMode 
                ? 'rgba(255, 255, 255, 0.02)' 
                : 'rgba(248, 250, 252, 0.8)',
            }}
          >
            <Tab 
              label="Configuração" 
              icon={<FiSettings style={{ fontSize: '18px' }} />}
              style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
            />
            <Tab 
              label="Prompts" 
              icon={<FiCode style={{ fontSize: '18px' }} />}
              style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
            />
            <Tab 
              label="Ferramentas" 
              icon={<FiSettings style={{ fontSize: '18px' }} />}
              style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
            />
            <Tab 
              label="Variáveis" 
              icon={<FiCpu style={{ fontSize: '18px' }} />}
              style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
            />
            <Tab 
              label="Modo Autônomo" 
              icon={<FiSettings style={{ fontSize: '18px' }} />}
              style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
            />
            <Tab 
              label="Áudio" 
              icon={<FiSettings style={{ fontSize: '18px' }} />}
              style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
            />
            <Tab 
              label="Teste" 
              icon={<FiPlay style={{ fontSize: '18px' }} />}
              style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
            />
          </Tabs>
        </div>

        <TabPanel value={tabValue} index={0}>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth variant="outlined" className={classes.formControl}>
                <InputLabel style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>Provedor</InputLabel>
                <Select
                  value={model}
                  onChange={handleModelChange}
                  label="Provedor"
                  style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
                >
                  <MenuItem value="openai" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>OpenAI</MenuItem>
                  <MenuItem value="anthropic" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Anthropic</MenuItem>
                  <MenuItem value="gemini" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Google Gemini</MenuItem>
                  <MenuItem value="groq" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Groq</MenuItem>
                  <MenuItem value="ollama" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Ollama</MenuItem>
                  <MenuItem value="custom" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Personalizado</MenuItem>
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
                    <MenuItem key={modelOption} value={modelOption} style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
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
                helperText="0 = Determinístico, 2 = Muito criativo"
                className={classes.formControl}
              />
            </Grid>

            <Grid item xs={12} md={6}>
              <TextField
                label="Máximo de Tokens"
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
              <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b', marginTop: 8, marginBottom: 16 }}>
                Se marcado, a resposta da IA será enviada como mensagem ao usuário. Se desmarcado, apenas salvará nas variáveis configuradas.
              </Typography>
            </Grid>

            <Grid item xs={12}>
              <Accordion className={classes.accordion}>
                <AccordionSummary expandIcon={<FiChevronDown style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }} />}>
                  <Typography style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Configurações de Memória</Typography>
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
                        label={<span style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Habilitar Memória de Conversação</span>}
                      />
                    </Grid>
                    {enableMemory && (
                      <>
                        <Grid item xs={12}>
                          <FormControl fullWidth variant="outlined" className={classes.formControl}>
                            <InputLabel>Tipo de Memória</InputLabel>
                            <Select
                              value={memoryType}
                              onChange={(e) => setMemoryType(e.target.value)}
                              label="Tipo de Memória"
                            >
                              <MenuItem value="ticket">Por Conversa (Ticket)</MenuItem>
                              <MenuItem value="contact">Por Cliente (Contato)</MenuItem>
                            </Select>
                          </FormControl>
                          <Typography variant="caption" style={{ marginTop: 4, display: 'block', color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#64748b' }}>
                            {memoryType === 'ticket' 
                              ? 'A memória persiste apenas durante o ticket aberto. Quando o ticket fecha, a memória é isolada.'
                              : 'A memória persiste entre diferentes tickets do mesmo cliente. A IA lembrará de conversas anteriores mesmo após fechar o ticket.'}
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
                                Limpar Memória do Cliente
                              </Button>
                              <Dialog
                                open={clearMemoryDialogOpen}
                                onClose={() => {
                                  setClearMemoryDialogOpen(false);
                                  setSelectedContact(null);
                                  setContactsSearchTerm('');
                                  setContactsList([]);
                                }}
                                aria-labelledby="clear-memory-dialog-title"
                                maxWidth="sm"
                                fullWidth
                              >
                                <DialogTitle id="clear-memory-dialog-title">
                                  Limpar Memória do Cliente
                                </DialogTitle>
                                <DialogContent>
                                  <Autocomplete
                                    autoFocus
                                    loading={contactsLoading}
                                    options={contactsList}
                                    value={selectedContact}
                                    onChange={(event, newValue) => {
                                      setSelectedContact(newValue);
                                    }}
                                    onInputChange={(event, newInputValue) => {
                                      setContactsSearchTerm(newInputValue);
                                    }}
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
                                        placeholder="Digite o nome ou número do contato"
                                        helperText="Digite pelo menos 2 caracteres para buscar"
                                      />
                                    )}
                                    noOptionsText={contactsSearchTerm.length < 2 ? "Digite pelo menos 2 caracteres para buscar" : "Nenhum contato encontrado"}
                                    ListboxProps={{
                                      style: {
                                        maxHeight: '300px',
                                      }
                                    }}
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
                                        <strong>Número:</strong> {selectedContact.number || 'N/A'}
                                      </Typography>
                                      {selectedContact.email && (
                                        <Typography variant="body2">
                                          <strong>Email:</strong> {selectedContact.email}
                                        </Typography>
                                      )}
                                    </Box>
                                  )}
                                  <Typography variant="body2" style={{ marginTop: 16, color: '#d32f2f' }}>
                                    ⚠️ Atenção: Esta ação não pode ser desfeita. Todas as mensagens salvas na memória deste cliente serão permanentemente removidas.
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
                                          toast.success(`Memória limpa com sucesso! ${response.data.deletedCount || 0} mensagens removidas.`);
                                          setClearMemoryDialogOpen(false);
                                          setSelectedContact(null);
                                          setContactsSearchTerm('');
                                          setContactsList([]);
                                        } else {
                                          toast.error(response.data.error || 'Erro ao limpar memória');
                                        }
                                      } catch (error) {
                                        console.error('Erro ao limpar memória:', error);
                                        toast.error(error.response?.data?.error || 'Erro ao limpar memória');
                                      } finally {
                                        setClearingMemory(false);
                                      }
                                    }}
                                    color="secondary"
                                    variant="contained"
                                    disabled={clearingMemory || !selectedContact}
                                    startIcon={<FiTrash2 />}
                                  >
                                    {clearingMemory ? 'Limpando...' : 'Limpar Memória'}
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

        <TabPanel value={tabValue} index={1}>
          <Grid container spacing={3}>
            {/* ========== SEÇÃO: CONFIGURAÇÃO DE ENTRADA ========== */}
            <Grid item xs={12}>
              <Paper className={classes.sectionPaper}>
                <Typography variant="h6" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b', marginBottom: 16 }}>
                  ⚙️ Configuração de Entrada
                </Typography>
                <Typography variant="body2" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b', marginBottom: 16 }}>
                  Defina de onde o agente receberá a informação para processar
                </Typography>
                
                <FormControl component="fieldset" fullWidth>
                  <Typography variant="subtitle2" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b', marginBottom: 8 }}>
                    Fonte do Input:
                  </Typography>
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
                            Mensagem do usuário (padrão)
                          </Typography>
                          <Typography variant="caption" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#94a3b8' }}>
                            Usa a variável {`{{message}}`} automaticamente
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
                            Variável específica
                          </Typography>
                          <Typography variant="caption" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#94a3b8' }}>
                            Escolha uma variável existente no fluxo
                          </Typography>
                        </Box>
                      }
                    />
                    
                    {inputSource === 'variable' && (
                      <Box style={{ marginLeft: 32, marginTop: 8, marginBottom: 16 }}>
                        <FormControl fullWidth variant="outlined" size="small">
                          <InputLabel style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>Selecione a variável</InputLabel>
                          <Select
                            value={inputVariableName}
                            onChange={(e) => setInputVariableName(e.target.value)}
                            label="Selecione a variável"
                            style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
                          >
                            <MenuItem value="" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                              <em>Selecione uma variável</em>
                            </MenuItem>
                            {Object.keys(variables || {}).map((varName) => (
                              <MenuItem key={varName} value={varName} style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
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
                            Output do node anterior (automático)
                          </Typography>
                          <Typography variant="caption" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#94a3b8' }}>
                            Pega automaticamente o resultado do node conectado antes
                          </Typography>
                        </Box>
                      }
                    />
                  </RadioGroup>
                </FormControl>
              </Paper>
            </Grid>
            
            {/* ========== SEÇÃO: PROMPTS ========== */}
            <Grid item xs={12}>
              <TextField
                label="Prompt do Sistema"
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                fullWidth
                multiline
                rows={6}
                variant="outlined"
                placeholder="Defina o comportamento e personalidade do agente..."
                className={classes.formControl}
              />
            </Grid>
            <Grid item xs={12}>
              <Box style={{ position: 'relative' }}>
                <TextField
                  label="Template do Prompt do Usuário"
                  value={userPromptTemplate}
                  onChange={(e) => setUserPromptTemplate(e.target.value)}
                  inputRef={(ref) => setUserPromptInputRef(ref)}
                  fullWidth
                  multiline
                  rows={3}
                  variant="outlined"
                  placeholder="{{message}} - Use {{variavel}} para inserir variáveis"
                  helperText="Use {{message}} para a mensagem do usuário e {{variavel}} para outras variáveis"
                  className={classes.formControl}
                  InputProps={{
                    endAdornment: (
                      <InputAdornment position="end">
                        <Tooltip title="Inserir variável" arrow>
                          <IconButton
                            onClick={(e) => setVariablePopoverAnchor(e.currentTarget)}
                            edge="end"
                            size="small"
                            style={{
                              marginRight: -8,
                              color: nodeCategoryColor
                            }}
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
                  anchorOrigin={{
                    vertical: 'bottom',
                    horizontal: 'left',
                  }}
                  transformOrigin={{
                    vertical: 'top',
                    horizontal: 'left',
                  }}
                  PaperProps={{
                    style: {
                      backgroundColor: darkMode ? 'rgba(30, 30, 30, 0.95)' : '#ffffff',
                      border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
                    }
                  }}
                >
                  <List style={{ maxHeight: 300, overflow: 'auto', minWidth: 250 }}>
                    <ListItem disabled>
                      <ListItemText 
                        primary="Variáveis do Sistema" 
                        primaryTypographyProps={{ style: { fontWeight: 'bold', color: nodeCategoryColor } }}
                      />
                    </ListItem>
                    {SYSTEM_VARIABLES_LIST.map((varName) => (
                      <ListItem
                        button
                        key={varName}
                        onClick={() => handleInsertVariableInTemplate(varName)}
                        style={{
                          color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                        }}
                      >
                        <ListItemText 
                          primary={`{{${varName}}}`}
                          secondary="Variável do sistema"
                          primaryTypographyProps={{ style: { color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' } }}
                          secondaryTypographyProps={{ style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' } }}
                        />
                      </ListItem>
                    ))}
                    
                    {variables && Object.keys(variables).filter(v => !SYSTEM_VARIABLES_LIST.includes(v)).length > 0 && (
                      <>
                        <ListItem disabled>
                          <ListItemText 
                            primary="Variáveis Personalizadas" 
                            primaryTypographyProps={{ style: { fontWeight: 'bold', color: nodeCategoryColor, marginTop: 8 } }}
                          />
                        </ListItem>
                        {Object.keys(variables).filter(v => !SYSTEM_VARIABLES_LIST.includes(v)).map((varName) => (
                          <ListItem
                            button
                            key={varName}
                            onClick={() => handleInsertVariableInTemplate(varName)}
                            style={{
                              color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                            }}
                          >
                            <ListItemText 
                              primary={`{{${varName}}}`}
                              secondary="Variável personalizada"
                              primaryTypographyProps={{ style: { color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' } }}
                              secondaryTypographyProps={{ style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' } }}
                            />
                          </ListItem>
                        ))}
                      </>
                    )}
                    
                    {getAllAvailableVariables().length === 0 && (
                      <ListItem disabled>
                        <ListItemText 
                          primary="Nenhuma variável disponível"
                          secondary="Crie variáveis no fluxo para usá-las aqui"
                          primaryTypographyProps={{ style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' } }}
                          secondaryTypographyProps={{ style: { color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8' } }}
                        />
                      </ListItem>
                    )}
                  </List>
                </Popover>
              </Box>
            </Grid>
          </Grid>
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          <Typography variant="h6" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
            Ferramentas Disponíveis
          </Typography>
          {tools.map((tool, index) => (
            <Paper key={tool.name} className={classes.toolItem}>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="subtitle1" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>{tool.name}</Typography>
                  <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                    {tool.description}
                  </Typography>
                </Box>
                <Switch
                  checked={tool.enabled}
                  onChange={() => handleToolToggle(index)}
                  color="primary"
                />
              </Box>
            </Paper>
          ))}
        </TabPanel>

        <TabPanel value={tabValue} index={3}>
          <Typography variant="h6" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
            Variáveis de Retorno
          </Typography>
          
          <Typography variant="body2" style={{ marginBottom: 16, color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
            Configure quais dados da resposta da IA serão salvos em variáveis para uso posterior no fluxo.
          </Typography>

          <Paper className={classes.sectionPaper} style={{ marginBottom: 16 }}>
            <Grid container spacing={2}>
              <Grid item xs={12} md={5}>
                <TextField
                  label="Nome da Variável"
                  value={newVariableName}
                  onChange={(e) => setNewVariableName(e.target.value)}
                  fullWidth
                  variant="outlined"
                  placeholder="resposta_ia"
                  helperText="Digite um novo nome ou escolha uma variável existente"
                  className={classes.formControl}
                  InputLabelProps={{
                    style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                  }}
                  InputProps={{
                    style: { 
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff'
                    },
                    endAdornment: (
                      <InputAdornment position="end">
                        <Tooltip title="Escolher variável existente" arrow>
                          <IconButton
                            onClick={(e) => setVariableSelectMenuAnchor(e.currentTarget)}
                            edge="end"
                            size="small"
                            style={{
                              marginRight: -8,
                              color: nodeCategoryColor
                            }}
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
                      border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
                    }
                  }}
                >
                  <MenuItem 
                    disabled
                    style={{ 
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)',
                      fontWeight: 'bold',
                      color: nodeCategoryColor
                    }}
                  >
                    Variáveis do Sistema
                  </MenuItem>
                  {SYSTEM_VARIABLES_LIST.map((varName) => (
                    <MenuItem
                      key={varName}
                      onClick={() => {
                        setNewVariableName(varName);
                        setVariableSelectMenuAnchor(null);
                      }}
                      style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
                    >
                      <Box style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                        <span>{varName}</span>
                        <Typography variant="caption" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#999', marginLeft: 8 }}>
                          (Sistema)
                        </Typography>
                      </Box>
                    </MenuItem>
                  ))}
                  
                  {variables && Object.keys(variables).filter(v => !SYSTEM_VARIABLES_LIST.includes(v)).length > 0 && (
                    <>
                      <MenuItem 
                        disabled
                        style={{ 
                          backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)',
                          fontWeight: 'bold',
                          color: nodeCategoryColor,
                          marginTop: 8
                        }}
                      >
                        Variáveis Personalizadas
                      </MenuItem>
                      {Object.keys(variables).filter(v => !SYSTEM_VARIABLES_LIST.includes(v)).map((varName) => (
                        <MenuItem
                          key={varName}
                          onClick={() => {
                            setNewVariableName(varName);
                            setVariableSelectMenuAnchor(null);
                          }}
                          style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
                        >
                          <Box style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                            <span>{varName}</span>
                            <Typography variant="caption" style={{ color: darkMode ? '#4ade80' : '#4caf50', marginLeft: 8 }}>
                              (Personalizada)
                            </Typography>
                          </Box>
                        </MenuItem>
                      ))}
                    </>
                  )}
                  
                  {(!SYSTEM_VARIABLES_LIST || SYSTEM_VARIABLES_LIST.length === 0) && 
                   (!variables || Object.keys(variables).length === 0) && (
                    <MenuItem disabled style={{ color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#999' }}>
                      Nenhuma variável disponível
                    </MenuItem>
                  )}
                </Menu>
              </Grid>
              
              <Grid item xs={12} md={7}>
                <TextField
                  label="Caminho JSON"
                  value={newVariablePath}
                  onChange={(e) => setNewVariablePath(e.target.value)}
                  fullWidth
                  variant="outlined"
                  placeholder="response ou response.content"
                  helperText="Caminho para extrair o valor da resposta da IA"
                  className={classes.formControl}
                />
                
                <Box style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  <Button
                    size="small"
                    variant="outlined"
                    color="primary"
                    onClick={() => setNewVariablePath('response')}
                    style={{ textTransform: 'none' }}
                  >
                    Resposta Completa
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    color="primary"
                    onClick={() => setNewVariablePath('text')}
                    style={{ textTransform: 'none' }}
                  >
                    Texto
                  </Button>
                  <Button
                    size="small"
                    variant="outlined"
                    color="primary"
                    onClick={() => setNewVariablePath('content')}
                    style={{ textTransform: 'none' }}
                  >
                    Conteúdo
                  </Button>
                  <Button
                    size="small"
                    variant="contained"
                    color="primary"
                    onClick={() => {
                      setNewVariableName('resposta_ia');
                      setNewVariablePath('response');
                    }}
                    style={{ textTransform: 'none' }}
                  >
                    ✨ Usar Resposta da IA
                  </Button>
                </Box>
              </Grid>
            </Grid>
            
            <Box style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
              <Button
                onClick={handleAddVariable}
                variant="contained"
                color="primary"
                startIcon={<FiPlus />}
                disabled={!newVariableName.trim() || !newVariablePath.trim()}
                className={classes.modernButton}
              >
                Adicionar Variável
              </Button>
            </Box>
          </Paper>

          {setters.length > 0 && (
            <Box>
              <Typography variant="subtitle2" style={{ marginBottom: 8, fontWeight: 600 }}>
                Variáveis Configuradas ({setters.length})
              </Typography>
              <div className={classes.chipContainer}>
                {setters.map((setter, index) => (
                  <Chip
                    key={index}
                    label={`${setter.key}: ${setter.path || '(vazio)'}`}
                    onDelete={() => handleRemoveVariable(index)}
                    color="primary"
                    className={classes.chip}
                    style={{ margin: 4 }}
                  />
                ))}
              </div>
            </Box>
          )}

          {setters.length === 0 && (
            <Paper className={classes.sectionPaper}>
              <Typography variant="body2" style={{ textAlign: 'center', padding: 16, color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                Nenhuma variável configurada. Use o botão "✨ Usar Resposta da IA" para configurar rapidamente ou adicione manualmente.
              </Typography>
            </Paper>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={4}>
          <Typography variant="h6" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
            Modo Autônomo
          </Typography>
          <Typography variant="body2" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b', marginBottom: 16 }}>
            Configure o agente para responder automaticamente e decidir quando precisa de ajuda
          </Typography>
          
          <FormControlLabel
            control={
              <Switch
                checked={autonomousEnabled}
                onChange={(e) => setAutonomousEnabled(e.target.checked)}
                color="primary"
              />
            }
            label={<span style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Ativar Modo Autônomo</span>}
          />
          
          {autonomousEnabled && (
            <>
              <Divider className={classes.divider} />
              
              <Typography variant="subtitle2" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                Auto-avaliação
              </Typography>
              <Typography variant="body2" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b', marginBottom: 16 }}>
                O agente avaliará automaticamente se consegue responder adequadamente. Se não conseguir, acionará o fallback.
              </Typography>
              
              <TextField
                label="Prompt de Auto-avaliação (opcional)"
                multiline
                rows={4}
                value={selfEvaluationPrompt}
                onChange={(e) => setSelfEvaluationPrompt(e.target.value)}
                fullWidth
                placeholder="Deixe vazio para usar avaliação automática"
                variant="outlined"
                helperText="Instruções adicionais para o agente avaliar se pode responder (opcional)"
                className={classes.formControl}
              />
              
              <Divider className={classes.divider} />
              
              <Typography variant="subtitle2" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                Limites
              </Typography>
              
              <TextField
                label="Máximo de Interações"
                type="number"
                value={maxInteractions}
                onChange={(e) => setMaxInteractions(Number(e.target.value))}
                fullWidth
                inputProps={{ min: 1, max: 50 }}
                variant="outlined"
                helperText="Número máximo de loops antes de forçar fallback (padrão: 10)"
                className={classes.formControl}
              />
              
              <Divider className={classes.divider} />
              
              <Typography variant="subtitle2" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                Fallback
              </Typography>
              
              <FormControlLabel
                control={
                  <Switch
                    checked={enableFallback}
                    onChange={(e) => setEnableFallback(e.target.checked)}
                    color="primary"
                  />
                }
                label={<span style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Habilitar Saída de Fallback</span>}
              />
              
              {enableFallback && (
                <>
                  <FormControlLabel
                    control={
                      <Switch
                        checked={generateSummary}
                        onChange={(e) => setGenerateSummary(e.target.checked)}
                        color="primary"
                      />
                    }
                    label={<span style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Gerar Resumo da Conversa</span>}
                    style={{ marginTop: 8 }}
                  />
                  
                  {generateSummary && (
                    <FormControl fullWidth variant="outlined" style={{ marginTop: 16 }} className={classes.formControl}>
                      <InputLabel style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>Salvar Resumo em Variável (opcional)</InputLabel>
                      <Select
                        value={saveSummaryToVariable}
                        onChange={(e) => setSaveSummaryToVariable(e.target.value)}
                        label="Salvar Resumo em Variável (opcional)"
                        style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
                      >
                        <MenuItem value="" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}><em>Não salvar em variável</em></MenuItem>
                        {Object.keys(variables || {}).map((varName) => (
                          <MenuItem key={varName} value={varName} style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>{varName}</MenuItem>
                        ))}
                      </Select>
                      <Typography variant="caption" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#94a3b8', marginTop: 8 }}>
                        O resumo será salvo como texto formatado. O objeto completo estará em {saveSummaryToVariable}_object
                      </Typography>
                    </FormControl>
                  )}
                </>
              )}
              
              <Divider className={classes.divider} />
              
              <Typography variant="subtitle2" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                Timeout
              </Typography>
              
              <FormControlLabel
                control={
                  <Switch
                    checked={timeoutEnabled}
                    onChange={(e) => setTimeoutEnabled(e.target.checked)}
                    color="primary"
                  />
                }
                label={<span style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Habilitar Timeout de Inatividade</span>}
              />
              
              {timeoutEnabled && (
                <>
                  <TextField
                    label="Duração do Timeout (segundos)"
                    type="number"
                    value={timeoutDuration}
                    onChange={(e) => setTimeoutDuration(Number(e.target.value))}
                    fullWidth
                    inputProps={{ min: 30, max: 3600 }}
                    variant="outlined"
                    helperText="Tempo de inatividade antes de acionar ação (padrão: 300s = 5min)"
                    style={{ marginTop: 16 }}
                    className={classes.formControl}
                  />
                  
                  <FormControl fullWidth variant="outlined" className={classes.formControl}>
                    <InputLabel style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>Ação ao Atingir Timeout</InputLabel>
                    <Select
                      value={timeoutAction}
                      onChange={(e) => setTimeoutAction(e.target.value)}
                      label="Ação ao Atingir Timeout"
                      style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
                    >
                      <MenuItem value="fallback" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Acionar Fallback</MenuItem>
                      <MenuItem value="end_flow" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Encerrar Fluxo</MenuItem>
                      <MenuItem value="transfer_agent" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>Transferir para Atendente</MenuItem>
                    </Select>
                  </FormControl>
                </>
              )}
            </>
          )}
        </TabPanel>

        {/* ========== ABA: ÁUDIO ========== */}
        <TabPanel value={tabValue} index={5}>
          <Typography variant="h6" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
            🎙️ Configuração de Áudio
          </Typography>
          <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#64748b', marginBottom: '24px' }}>
            Configure como o agente deve processar mensagens de áudio
          </Typography>

          <Grid container spacing={3}>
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
                    Aceitar mensagens de áudio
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
                      padding: '16px', 
                      backgroundColor: darkMode ? 'rgba(59, 130, 246, 0.1)' : 'rgba(59, 130, 246, 0.05)',
                      border: `1px solid ${darkMode ? 'rgba(59, 130, 246, 0.3)' : 'rgba(59, 130, 246, 0.2)'}`,
                      borderRadius: '8px'
                    }}
                  >
                    <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.8)' : '#475569' }}>
                      💡 <strong>Otimização de Custos:</strong> Se a transcrição automática estiver ativa na empresa, 
                      ela será reutilizada (sem custo adicional). Caso contrário, o áudio será transcrito sob demanda 
                      usando as configurações abaixo.
                    </Typography>
                  </Paper>
                </Grid>

                <Grid item xs={12} md={6}>
                  <FormControl fullWidth variant="outlined">
                    <InputLabel style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                      Provedor de Transcrição
                    </InputLabel>
                    <Select
                      value={audioConfig.provider || 'groq'}
                      onChange={(e) => setAudioConfig({
                        ...audioConfig,
                        provider: e.target.value,
                        // Reset model when provider changes
                        model: e.target.value === 'groq' ? 'whisper-large-v3-turbo' : 
                               e.target.value === 'openai' ? 'whisper-1' : 
                               'gemini-1.5-flash'
                      })}
                      label="Provedor de Transcrição"
                      style={{
                        color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                        backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(248, 250, 252, 0.8)',
                      }}
                    >
                      <MenuItem value="groq" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                        Groq (Recomendado - Grátis) ⚡
                      </MenuItem>
                      <MenuItem value="openai" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                        OpenAI Whisper
                      </MenuItem>
                      <MenuItem value="gemini" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                        Google Gemini
                      </MenuItem>
                    </Select>
                  </FormControl>
                </Grid>

                <Grid item xs={12} md={6}>
                  <FormControl fullWidth variant="outlined" key={`model-select-${audioConfig.provider}`}>
                    <InputLabel style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                      Modelo
                    </InputLabel>
                    <Select
                      value={audioConfig.model || 'whisper-large-v3-turbo'}
                      onChange={(e) => {
                        console.log('Modelo selecionado:', e.target.value);
                        setAudioConfig({
                          ...audioConfig,
                          model: e.target.value
                        });
                      }}
                      label="Modelo"
                      style={{
                        color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                        backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(248, 250, 252, 0.8)',
                      }}
                    >
                      {audioConfig.provider === 'groq' && [
                        <MenuItem key="whisper-large-v3-turbo" value="whisper-large-v3-turbo" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                          whisper-large-v3-turbo (Rápido)
                        </MenuItem>,
                        <MenuItem key="whisper-large-v3" value="whisper-large-v3" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                          whisper-large-v3 (Preciso)
                        </MenuItem>,
                        <MenuItem key="distil-whisper-large-v3-en" value="distil-whisper-large-v3-en" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                          distil-whisper (Inglês)
                        </MenuItem>
                      ]}
                      {audioConfig.provider === 'openai' && 
                        <MenuItem key="whisper-1" value="whisper-1" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                          whisper-1
                        </MenuItem>
                      }
                      {audioConfig.provider === 'gemini' && [
                        <MenuItem key="gemini-1.5-flash" value="gemini-1.5-flash" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                          gemini-1.5-flash (Rápido)
                        </MenuItem>,
                        <MenuItem key="gemini-1.5-pro" value="gemini-1.5-pro" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                          gemini-1.5-pro (Preciso)
                        </MenuItem>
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
                    InputLabelProps={{
                      style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                    }}
                    InputProps={{
                      style: {
                        color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                        backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(248, 250, 252, 0.8)',
                      }
                    }}
                    FormHelperTextProps={{
                      style: { color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8' }
                    }}
                  />
                </Grid>

                <Grid item xs={12}>
                  <FormControl fullWidth variant="outlined">
                    <InputLabel style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                      Comportamento de Fallback
                    </InputLabel>
                    <Select
                      value={audioConfig.fallbackBehavior || 'placeholder'}
                      onChange={(e) => setAudioConfig({
                        ...audioConfig,
                        fallbackBehavior: e.target.value
                      })}
                      label="Comportamento de Fallback"
                      style={{
                        color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                        backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(248, 250, 252, 0.8)',
                      }}
                    >
                      <MenuItem value="placeholder" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                        Usar placeholder (recomendado)
                      </MenuItem>
                      <MenuItem value="ignore" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                        Ignorar áudio
                      </MenuItem>
                      <MenuItem value="error" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                        Gerar erro
                      </MenuItem>
                    </Select>
                  </FormControl>
                  <Typography variant="caption" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.5)' : '#94a3b8', marginTop: '8px', display: 'block' }}>
                    Define o que fazer quando o áudio não pode ser transcrito
                  </Typography>
                </Grid>
              </>
            )}
          </Grid>
        </TabPanel>

        <TabPanel value={tabValue} index={6}>
          <Grid container spacing={3}>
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
                <Typography variant="h6" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                  Resposta do Agente:
                </Typography>
                <div className={classes.testResponseContainer}>
                  {testResponse}
                </div>
              </Grid>
            )}
          </Grid>
        </TabPanel>
      </DialogContent>

      <DialogActions
        style={{
          padding: '20px 28px',
          borderTop: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
          flexShrink: 0,
          background: darkMode 
            ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.02) 100%)' 
            : 'linear-gradient(135deg, rgba(248, 250, 252, 0.8) 0%, rgba(241, 245, 249, 0.6) 100%)',
          justifyContent: 'flex-end',
          gap: '12px',
          backdropFilter: 'blur(20px)',
        }}
      >
        <Button 
          onClick={handleClose} 
          variant="outlined"
          className={classes.modernButton}
          style={{
            color: '#ef4444',
            borderColor: 'rgba(239, 68, 68, 0.3)',
            backgroundColor: 'rgba(239, 68, 68, 0.05)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-1px)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.5)';
            e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'none';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
            e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.05)';
          }}
        >
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          variant="contained"
          className={classes.modernButton}
          style={{
            background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
            color: '#fff',
            boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-1px)';
            e.currentTarget.style.boxShadow = `0 6px 20px ${theme.palette.primary.main}40`;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = `0 4px 12px ${theme.palette.primary.main}30`;
          }}
          startIcon={<FiSettings style={{ fontSize: '18px' }} />}
        >
          {open === 'edit' ? 'Atualizar' : 'Salvar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}