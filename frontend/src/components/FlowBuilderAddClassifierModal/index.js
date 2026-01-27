import React, { useState, useEffect, useRef, memo, useMemo } from 'react';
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
  InputLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
  Box,
  CircularProgress,
  Paper,
} from '@material-ui/core';
import {
  FiX,
  FiPlus,
  FiTrash2,
  FiSettings,
  FiPlay,
  FiCode
} from 'react-icons/fi';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import api from '../../services/api';
import { toast } from 'react-toastify';
import VariableInput from '../VariableInput';
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';

const useStyles = makeStyles((theme) => ({
  dialogContent: {
    padding: '28px',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
    backdropFilter: 'blur(20px)',
  },
  btnWrapper: {
    position: 'relative',
  },
  buttonProgress: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    marginTop: -12,
    marginLeft: -12,
  },
  tabPanel: {
    padding: theme.spacing(3, 0),
  },
  tabsContainer: {
    borderBottom: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.02)' 
      : 'rgba(248, 250, 252, 0.8)',
    margin: `-28px -28px 0 -28px`,
    padding: '0 28px',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 600,
    marginBottom: theme.spacing(2),
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
  },
  outputItem: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    marginBottom: theme.spacing(1),
    padding: theme.spacing(1.5),
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    borderRadius: '12px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.03)' 
      : 'rgba(255, 255, 255, 0.8)',
  },
  testSection: {
    marginTop: theme.spacing(2),
    padding: theme.spacing(2),
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    borderRadius: '12px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
  },
  chipContainer: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: theme.spacing(1),
    marginTop: theme.spacing(1),
  },
  chip: {
    cursor: 'pointer',
    borderRadius: '8px',
    '&:hover': {
      opacity: 0.8,
    },
  },
  mb2: {
    marginBottom: theme.spacing(2),
  },
  modernSelect: {
    '& .MuiOutlinedInput-root': {
      borderRadius: '12px',
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.05)' 
        : '#ffffff',
      transition: 'all 0.2s ease',
      '&:hover': {
        backgroundColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.08)' 
          : '#f8fafc',
      },
      '&.Mui-focused': {
        backgroundColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.08)' 
          : '#ffffff',
        boxShadow: `0 0 0 3px ${theme.palette.primary.main}15`,
      },
      '& fieldset': {
        borderColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.1)' 
          : 'rgba(0, 0, 0, 0.12)',
      },
      '&:hover fieldset': {
        borderColor: theme.palette.type === 'dark' 
          ? 'rgba(255, 255, 255, 0.2)' 
          : 'rgba(0, 0, 0, 0.2)',
      },
      '&.Mui-focused fieldset': {
        borderColor: theme.palette.primary.main,
        borderWidth: '2px',
      },
    },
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
}));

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
  anthropic: ['claude-3-5-sonnet-20241022', 'claude-3-5-haiku-20241022', 'claude-3-opus-20240229'],
  gemini: [
    'gemini-3.0-pro',        // Mais recente e poderoso (nov 2025)
    'gemini-2.5-flash',      // Versão 2.5 Flash (rápido e equilibrado)
    'gemini-2.5-pro',        // Versão 2.5 Pro (raciocínio complexo)
    'gemini-2.5-flash-lite', // Versão 2.5 Flash Lite (mais econômico)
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
  ollama: ['llama3', 'mistral', 'codellama'],
  custom: ['custom-model'],
};

// Componente TabPanel
const TabPanel = memo(({ children, value, index, className }) => {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      className={className}
    >
      {value === index && children}
    </div>
  );
});

// Componente para itens de output
const OutputItem = memo(({ output, onOutputChange, onRemoveOutput, canRemove, classes, darkMode }) => (
  <div className={classes.outputItem}>
    <TextField
      label="Valor"
      value={output.value}
      onChange={(e) => onOutputChange(output.id, 'value', e.target.value)}
      variant="outlined"
      size="small"
      style={{ flex: 1 }}
      InputLabelProps={{
        style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
      }}
      InputProps={{
        style: { 
          color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
          backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff'
        }
      }}
    />
    <TextField
      label="Label"
      value={output.label}
      onChange={(e) => onOutputChange(output.id, 'label', e.target.value)}
      variant="outlined"
      size="small"
      style={{ flex: 1 }}
      InputLabelProps={{
        style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
      }}
      InputProps={{
        style: { 
          color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
          backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff'
        }
      }}
    />
    {canRemove && (
      <IconButton
        onClick={() => onRemoveOutput(output.id)}
        size="small"
        style={{ 
          color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
        }}
      >
        <FiTrash2 />
      </IconButton>
    )}
  </div>
));

export default function FlowBuilderAddClassifierModal({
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
  const isMounted = useRef(true);
  
  // Cor da categoria IA (rosa) - sempre usada para o node classifier
  const nodeCategoryColor = '#EC4899';
  const darkMode = theme.palette.type === 'dark';
  
  const [activeModal, setActiveModal] = useState(false);
  const [tabValue, setTabValue] = useState(0);
  const [testLoading, setTestLoading] = useState(false);
  const [testResponse, setTestResponse] = useState(null);
  const [testPrompt, setTestPrompt] = useState('');
  
  const [model, setModel] = useState('openai');
  const [modelName, setModelName] = useState('gpt-4o-mini');
  const [systemPrompt, setSystemPrompt] = useState(`Você é um classificador de mensagens. Classifique a mensagem do usuário em uma das categorias: vendas, suporte ou financeiro.

REGRAS DE CLASSIFICAÇÃO:
- vendas: produtos, preços, compras, orçamentos, demonstrações, catálogos, novos produtos
- suporte: problemas, bugs, dúvidas de uso, configurações, ajuda, login, sistema
- financeiro: cobranças, faturas, reembolsos, valores, departamento financeiro

EXEMPLOS:
- "Gostaria de conhecer os novos produtos" → vendas
- "Estou com problemas para acessar minha conta" → suporte
- "Preciso falar sobre uma cobrança" → financeiro

Responda apenas com: vendas, suporte ou financeiro. Não adicione explicações ou texto extra.`);
  const [userPromptTemplate, setUserPromptTemplate] = useState('Mensagem do usuário: {{mensagem_usuario}}');
  const [temperature, setTemperature] = useState(0.1);
  const [maxTokens, setMaxTokens] = useState(50);
  
  // API Keys
  const [openaiApiKey, setOpenaiApiKey] = useState('');
  const [anthropicApiKey, setAnthropicApiKey] = useState('');
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [groqApiKey, setGroqApiKey] = useState('');
  const [customEndpoint, setCustomEndpoint] = useState('');
  const [customHeaders, setCustomHeaders] = useState('');
  const [apiKey, setApiKey] = useState('');
  
  // Outputs
  const [outputs, setOutputs] = useState([
    { id: '1', label: 'Vendas', value: 'vendas' },
    { id: '2', label: 'Suporte', value: 'suporte' },
    { id: '3', label: 'Financeiro', value: 'financeiro' },
  ]);
  
  const [newOutputLabel, setNewOutputLabel] = useState('');
  const [newOutputValue, setNewOutputValue] = useState('');
  
  const [variablesTestValues, setVariablesTestValues] = useState({});
  
  // ========== ESTADOS PARA CONFIGURAÇÃO DE ENTRADA ==========
  const [inputSource, setInputSource] = useState('user_message');
  const [inputVariableName, setInputVariableName] = useState('');
  
  // ========== ESTADOS PARA CONFIGURAÇÃO DE ÁUDIO ==========
  const [audioConfig, setAudioConfig] = useState({
    enabled: false,
    provider: 'groq',
    model: 'whisper-large-v3-turbo',
    apiKey: '',
    fallbackBehavior: 'placeholder'
  });

  // Função para gerar mensagens de exemplo baseadas no label/value do output
  const generateExampleMessage = (output) => {
    const label = output.label?.toLowerCase() || '';
    const value = output.value?.toLowerCase() || '';
    
    // Mapeamento de palavras-chave comuns para gerar mensagens de exemplo
    const exampleTemplates = {
      'vendas': 'Gostaria de conhecer os novos produtos da empresa',
      'suporte': 'Estou com problemas para acessar minha conta',
      'financeiro': 'Preciso falar sobre uma cobrança indevida na minha fatura',
      'urgente': 'Preciso de ajuda urgente com um problema crítico',
      'normal': 'Tenho uma dúvida sobre o funcionamento do sistema',
      'baixa': 'Gostaria de obter mais informações sobre os serviços',
      'sim': 'Sim, concordo com essa proposta',
      'não': 'Não, não estou interessado nessa opção',
      'aprovar': 'Aprovo essa solicitação',
      'rejeitar': 'Rejeito essa solicitação',
    };
    
    // Tentar encontrar um template baseado no value ou label
    const key = value || label;
    if (exampleTemplates[key]) {
      return exampleTemplates[key];
    }
    
    // Se não encontrar, gerar uma mensagem genérica baseada no label
    if (label) {
      return `Preciso de informações sobre ${label.toLowerCase()}`;
    }
    
    // Fallback genérico
    return 'Tenho uma dúvida que precisa ser classificada';
  };

  // Gerar exemplos de teste dinamicamente baseados nos outputs
  const testExamples = useMemo(() => {
    if (!outputs || outputs.length === 0) {
      return [];
    }
    
    return outputs.map(output => ({
      label: output.label || output.value || 'Exemplo',
      value: output.value || '',
      exampleMessage: generateExampleMessage(output),
      outputId: output.id
    }));
  }, [outputs]);

  // Atualizar mensagem padrão quando outputs mudar (apenas se testPrompt estiver vazio)
  useEffect(() => {
    if (outputs && outputs.length > 0 && !testPrompt.trim()) {
      const firstOutput = outputs[0];
      if (firstOutput) {
        const exampleMsg = generateExampleMessage(firstOutput);
        setTestPrompt(exampleMsg);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [outputs.length]); // Usar apenas outputs.length para evitar loops infinitos

  useEffect(() => {
    if (open === 'edit' && data) {
      setModel(data.data?.model || 'openai');
      setModelName(data.data?.modelName || 'gpt-4o-mini');
      setSystemPrompt(data.data?.systemPrompt || `Você é um classificador de mensagens. Classifique a mensagem do usuário em uma das categorias: vendas, suporte ou financeiro.

REGRAS DE CLASSIFICAÇÃO:
- vendas: produtos, preços, compras, orçamentos, demonstrações, catálogos, novos produtos
- suporte: problemas, bugs, dúvidas de uso, configurações, ajuda, login, sistema
- financeiro: cobranças, faturas, reembolsos, valores, departamento financeiro

EXEMPLOS:
- "Gostaria de conhecer os novos produtos" → vendas
- "Estou com problemas para acessar minha conta" → suporte
- "Preciso falar sobre uma cobrança" → financeiro

Responda apenas com: vendas, suporte ou financeiro. Não adicione explicações ou texto extra.`);
      setUserPromptTemplate(data.data?.userPromptTemplate || 'Mensagem do usuário: {{mensagem_usuario}}');
      setTemperature(data.data?.temperature || 0.1);
      setMaxTokens(data.data?.maxTokens || 50);
      setOpenaiApiKey(data.data?.openaiApiKey || '');
      setAnthropicApiKey(data.data?.anthropicApiKey || '');
      setGeminiApiKey(data.data?.geminiApiKey || '');
      setGroqApiKey(data.data?.groqApiKey || '');
      setCustomEndpoint(data.data?.customEndpoint || '');
      setCustomHeaders(data.data?.customHeaders || '');
      setApiKey(data.data?.apiKey || '');
      const savedOutputs = data.data?.outputs || [
        { id: '1', label: 'Vendas', value: 'vendas' },
        { id: '2', label: 'Suporte', value: 'suporte' },
        { id: '3', label: 'Financeiro', value: 'financeiro' },
      ];
      setOutputs(savedOutputs);
      
      // Atualizar mensagem de teste baseada na primeira saída (apenas se não houver mensagem salva)
      if (savedOutputs.length > 0 && !testPrompt) {
        const firstOutput = savedOutputs[0];
        const exampleMsg = generateExampleMessage(firstOutput);
        setTestPrompt(exampleMsg);
      }
      
      setVariablesTestValues(data.data?.variablesTestValues || {});
      
      // ========== CARREGAR DADOS DE CONFIGURAÇÃO DE ENTRADA ==========
      if (data.data?.inputConfig) {
        setInputSource(data.data.inputConfig.source || 'user_message');
        setInputVariableName(data.data.inputConfig.variableName || '');
      }
      
      // ========== CARREGAR DADOS DE CONFIGURAÇÃO DE ÁUDIO ==========
      if (data.data?.audioConfig) {
        setAudioConfig({
          enabled: data.data.audioConfig.enabled || false,
          provider: data.data.audioConfig.provider || 'groq',
          model: data.data.audioConfig.model || 'whisper-large-v3-turbo',
          apiKey: data.data.audioConfig.apiKey || '',
          fallbackBehavior: data.data.audioConfig.fallbackBehavior || 'placeholder'
        });
      }
      
      setActiveModal(true);
    } else if (open === 'create') {
      setModel('openai');
      setModelName('gpt-4o-mini');
      setSystemPrompt(`Você é um classificador de mensagens. Classifique a mensagem do usuário em uma das categorias: vendas, suporte ou financeiro.

REGRAS DE CLASSIFICAÇÃO:
- vendas: produtos, preços, compras, orçamentos, demonstrações, catálogos, novos produtos
- suporte: problemas, bugs, dúvidas de uso, configurações, ajuda, login, sistema
- financeiro: cobranças, faturas, reembolsos, valores, departamento financeiro

EXEMPLOS:
- "Gostaria de conhecer os novos produtos" → vendas
- "Estou com problemas para acessar minha conta" → suporte
- "Preciso falar sobre uma cobrança" → financeiro

Responda apenas com: vendas, suporte ou financeiro. Não adicione explicações ou texto extra.`);
      setUserPromptTemplate('Mensagem do usuário: {{mensagem_usuario}}');
      setTemperature(0.1);
      setMaxTokens(50);
      setOpenaiApiKey('');
      setAnthropicApiKey('');
      setGeminiApiKey('');
      setGroqApiKey('');
      setCustomEndpoint('');
      setCustomHeaders('');
      setApiKey('');
      const defaultOutputs = [
        { id: '1', label: 'Vendas', value: 'vendas' },
        { id: '2', label: 'Suporte', value: 'suporte' },
        { id: '3', label: 'Financeiro', value: 'financeiro' },
      ];
      setOutputs(defaultOutputs);
      
      // Atualizar mensagem de teste baseada na primeira saída
      if (defaultOutputs.length > 0) {
        const firstOutput = defaultOutputs[0];
        const exampleMsg = generateExampleMessage(firstOutput);
        setTestPrompt(exampleMsg);
      }
      
      setVariablesTestValues({});
      setActiveModal(true);
    } else {
      setActiveModal(false);
    }

    // Garantir que a variável mensagem_usuario sempre exista
    if (open !== null) {
      setVariables(prev => ({
        ...prev,
        mensagem_usuario: prev.mensagem_usuario || 'Mensagem do usuário'
      }));
      
      setVariablesTestValues(prev => ({
        ...prev,
        mensagem_usuario: prev.mensagem_usuario || testPrompt
      }));
    }

    return () => {
      isMounted.current = false;
    };
  }, [open, data, setVariables, testPrompt]);

  const handleModelChange = (event) => {
    const newModel = event.target.value;
    setModel(newModel);
    // Só atualiza o modelName se o modelo atual não tiver opções válidas
    if (!MODEL_OPTIONS[newModel].includes(modelName)) {
      setModelName(MODEL_OPTIONS[newModel][0]);
    }
  };

  const handleAddOutput = () => {
    if (newOutputLabel.trim() && newOutputValue.trim()) {
      const newOutput = {
        id: Date.now().toString(),
        label: newOutputLabel.trim(),
        value: newOutputValue.trim()
      };
      setOutputs(prev => [...prev, newOutput]);
      setNewOutputLabel('');
      setNewOutputValue('');
    }
  };

  const handleRemoveOutput = (id) => {
    setOutputs(prev => prev.filter(output => output.id !== id));
  };

  const handleOutputChange = (id, field, value) => {
    setOutputs(prev => prev.map(output => 
      output.id === id ? { ...output, [field]: value } : output
    ));
  };

  const testClassifier = async () => {
    setTestLoading(true);
    setTestResponse(null);
    
    try {
      const response = await api.post('/flowbuilder/test/classifier', {
        model,
        modelName,
        systemPrompt,
        userPromptTemplate,
        temperature,
        maxTokens,
        outputs,
        testPrompt,
        variables,
        openaiApiKey,
        anthropicApiKey,
        geminiApiKey,
        groqApiKey,
        customEndpoint,
        customHeaders,
        apiKey,
      });
      
      setTestResponse(response.data);
    } catch (error) {
      console.error('Erro ao testar classificador:', error);
      toast.error(error.response?.data?.message || 'Erro ao testar classificador');
    } finally {
      setTestLoading(false);
    }
  };

  const handleSave = () => {
    const nodeData = {
      model,
      modelName,
      systemPrompt,
      userPromptTemplate,
      temperature,
      maxTokens,
      outputs,
      variablesTestValues,
      openaiApiKey,
      anthropicApiKey,
      geminiApiKey,
      groqApiKey,
      customEndpoint: customEndpoint.trim().length > 0 ? customEndpoint : undefined,
      customHeaders: customHeaders.trim().length > 0 ? customHeaders : undefined,
      apiKey,
      // ========== NOVO: CONFIGURAÇÃO DE ENTRADA ==========
      inputConfig: {
        source: inputSource,
        variableName: inputSource === 'variable' ? inputVariableName : undefined
      },
      // ========== NOVO: CONFIGURAÇÃO DE ÁUDIO ==========
      audioConfig: audioConfig.enabled ? audioConfig : undefined,
    };

    if (open === 'edit') {
      onUpdate({
        ...data,
        data: nodeData,
      });
    } else {
      onSave(nodeData);
    }
    
    handleClose();
  };

  const handleClose = () => {
    setActiveModal(false);
    close(null);
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  return (
    <Dialog
      open={activeModal}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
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
            <FiCode style={{ fontSize: '24px', color: nodeCategoryColor }} />
            {open === 'edit' ? 'Editar Classificador IA' : 'Adicionar Classificador IA'}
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
      
      <DialogContent className={classes.dialogContent}>
        <Box className={classes.tabsContainer}>
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            indicatorColor="primary"
            textColor="primary"
            variant="scrollable"
            scrollButtons="auto"
            TabIndicatorProps={{
              style: {
                backgroundColor: nodeCategoryColor,
              }
            }}
            style={{
              backgroundColor: darkMode 
                ? 'rgba(255, 255, 255, 0.02)' 
                : 'rgba(248, 250, 252, 0.8)',
            }}
          >
            <Tab 
              label={
                <Box display="flex" alignItems="center" gap={1}>
                  <FiSettings style={{ fontSize: '16px' }} />
                  Configuração
                </Box>
              }
              style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
            />
            <Tab 
              label={
                <Box display="flex" alignItems="center" gap={1}>
                  <FiSettings style={{ fontSize: '16px' }} />
                  Áudio
                </Box>
              }
              style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
            />
            <Tab 
              label={
                <Box display="flex" alignItems="center" gap={1}>
                  <FiPlay style={{ fontSize: '16px' }} />
                  Teste
                </Box>
              }
              style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}
            />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0} className={classes.tabPanel}>
          <Grid container spacing={2}>
              {/* ========== SEÇÃO: CONFIGURAÇÃO DE ENTRADA ========== */}
              <Grid item xs={12}>
                <Paper style={{
                  padding: 16,
                  marginBottom: 16,
                  backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.04)' : 'rgba(248, 250, 252, 0.8)',
                  borderRadius: '12px',
                  border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
                }}>
                  <Typography variant="h6" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b', marginBottom: 16 }}>
                    ⚙️ Configuração de Entrada
                  </Typography>
                  <Typography variant="body2" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b', marginBottom: 16 }}>
                    Defina de onde o classificador receberá a informação para processar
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
              
              {/* ========== SEÇÃO: CONFIGURAÇÃO DO MODELO ========== */}
              <Grid item xs={12} md={6}>
                <FormControl fullWidth variant="outlined" className={classes.modernSelect}>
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
                <FormControl fullWidth variant="outlined" className={classes.modernSelect}>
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

              <Grid item xs={12} md={6}>
                <TextField
                  label="Temperatura"
                  type="number"
                  value={temperature}
                  onChange={(e) => setTemperature(parseFloat(e.target.value))}
                  fullWidth
                  variant="outlined"
                  inputProps={{ min: 0, max: 2, step: 0.1 }}
                  helperText="0 = mais determinístico, 2 = mais criativo"
                  InputLabelProps={{
                    style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                  }}
                  InputProps={{
                    style: { 
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff'
                    }
                  }}
                  FormHelperTextProps={{
                    style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                  }}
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
                  inputProps={{ min: 1, max: 4000 }}
                  InputLabelProps={{
                    style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                  }}
                  InputProps={{
                    style: { 
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff'
                    }
                  }}
                />
              </Grid>

              <Grid item xs={12}>
                <TextField
                  label="Prompt do Sistema"
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  fullWidth
                  multiline
                  minRows={8}
                  variant="outlined"
                  helperText="Instruções para o classificador sobre como categorizar as mensagens"
                  InputLabelProps={{
                    style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                  }}
                  inputProps={{
                    style: { resize: 'vertical', minHeight: '160px' }
                  }}
                  InputProps={{
                    style: { 
                      color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                      backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff'
                    }
                  }}
                  FormHelperTextProps={{
                    style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                  }}
                />
              </Grid>

              <Grid item xs={12}>
                <VariableInput
                  label="Template do Prompt do Usuário"
                  value={userPromptTemplate}
                  onChange={setUserPromptTemplate}
                  variables={variables}
                  fullWidth
                  multiline
                  minRows={2}
                  variant="outlined"
                  helperText="Template para formatar a mensagem do usuário. Use {{mensagem_usuario}} para inserir a mensagem"
                  inputProps={{ style: { resize: 'vertical', minHeight: '40px' } }}
                />
              </Grid>

              {/* API Keys */}
              {model === 'openai' && (
                <Grid item xs={12}>
                  <TextField
                    label="OpenAI API Key"
                    value={openaiApiKey}
                    onChange={(e) => setOpenaiApiKey(e.target.value)}
                    fullWidth
                    variant="outlined"
                    type="password"
                    helperText="Deixe em branco para usar a chave padrão"
                    InputLabelProps={{
                      style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                    }}
                    InputProps={{
                      style: { 
                        color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                        backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff'
                      }
                    }}
                    FormHelperTextProps={{
                      style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                    }}
                  />
                </Grid>
              )}
              
              {model === 'anthropic' && (
                <Grid item xs={12}>
                  <TextField
                    label="Anthropic API Key"
                    value={anthropicApiKey}
                    onChange={(e) => setAnthropicApiKey(e.target.value)}
                    fullWidth
                    variant="outlined"
                    type="password"
                    helperText="Deixe em branco para usar a chave padrão"
                    InputLabelProps={{
                      style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                    }}
                    InputProps={{
                      style: { 
                        color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                        backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff'
                      }
                    }}
                    FormHelperTextProps={{
                      style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                    }}
                  />
                </Grid>
              )}
              
              {model === 'gemini' && (
                <Grid item xs={12}>
                  <TextField
                    label="Gemini API Key"
                    value={geminiApiKey}
                    onChange={(e) => setGeminiApiKey(e.target.value)}
                    fullWidth
                    variant="outlined"
                    type="password"
                    helperText="Deixe em branco para usar a chave padrão"
                    InputLabelProps={{
                      style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                    }}
                    InputProps={{
                      style: { 
                        color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                        backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff'
                      }
                    }}
                    FormHelperTextProps={{
                      style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                    }}
                  />
                </Grid>
              )}
              
              {model === 'groq' && (
                <Grid item xs={12}>
                  <TextField
                    label="Groq API Key"
                    value={groqApiKey}
                    onChange={(e) => setGroqApiKey(e.target.value)}
                    fullWidth
                    variant="outlined"
                    type="password"
                    helperText="Deixe em branco para usar a chave padrão"
                    InputLabelProps={{
                      style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                    }}
                    InputProps={{
                      style: { 
                        color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                        backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff'
                      }
                    }}
                    FormHelperTextProps={{
                      style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                    }}
                  />
                </Grid>
              )}
              
              {model === 'custom' && (
                <>
                  <Grid item xs={12}>
                    <TextField
                      label="Endpoint Personalizado"
                      value={customEndpoint}
                      onChange={(e) => setCustomEndpoint(e.target.value)}
                      fullWidth
                      variant="outlined"
                      helperText="URL do endpoint da API personalizada"
                      InputLabelProps={{
                        style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                      }}
                      InputProps={{
                        style: { 
                          color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                          backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff'
                        }
                      }}
                      FormHelperTextProps={{
                        style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                      }}
                    />
                  </Grid>

                  <Grid item xs={12}>
                    <TextField
                      label="API Key"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      fullWidth
                      variant="outlined"
                      type="password"
                      InputLabelProps={{
                        style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                      }}
                      InputProps={{
                        style: { 
                          color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                          backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff'
                        }
                      }}
                    />
                  </Grid>
                </>
              )}

              <Grid item xs={12}>
                <Typography variant="h6" className={classes.sectionTitle}>
                  Saídas do Classificador
                </Typography>
                <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b', marginBottom: 16 }}>
                  Configure as possíveis classificações que o modelo pode retornar
                </Typography>

                <Box display="flex" gap={1} marginBottom={2} flexWrap="wrap">
                  <TextField
                    label="Valor"
                    value={newOutputValue}
                    onChange={(e) => setNewOutputValue(e.target.value)}
                    style={{ flex: 1, minWidth: '120px' }}
                    variant="outlined"
                    size="small"
                    helperText="Valor que a IA deve retornar"
                    InputLabelProps={{
                      style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                    }}
                    InputProps={{
                      style: { 
                        color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                        backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff'
                      }
                    }}
                    FormHelperTextProps={{
                      style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                    }}
                  />

                  <TextField
                    label="Label"
                    value={newOutputLabel}
                    onChange={(e) => setNewOutputLabel(e.target.value)}
                    style={{ flex: 1, minWidth: '120px' }}
                    variant="outlined"
                    size="small"
                    helperText="Nome exibido no nó"
                    InputLabelProps={{
                      style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                    }}
                    InputProps={{
                      style: { 
                        color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                        backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff'
                      }
                    }}
                    FormHelperTextProps={{
                      style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                    }}
                  />

                  <Button
                    onClick={handleAddOutput}
                    variant="contained"
                    startIcon={<FiPlus />}
                    disabled={!newOutputValue.trim() || !newOutputLabel.trim()}
                    className={classes.modernButton}
                    style={{
                      background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
                      color: '#fff',
                      boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
                      minWidth: '120px',
                    }}
                  >
                    Adicionar
                  </Button>
                </Box>

                <Typography variant="subtitle2" style={{ marginBottom: 8, color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                  Saídas Configuradas
                </Typography>
                
                {outputs.length === 0 && (
                  <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                    Nenhuma saída configurada
                  </Typography>
                )}
                
                {outputs.map((output) => (
                  <OutputItem
                    key={output.id}
                    output={output}
                    onOutputChange={handleOutputChange}
                    onRemoveOutput={handleRemoveOutput}
                    canRemove={outputs.length > 1}
                    classes={classes}
                    darkMode={darkMode}
                  />
                ))}
              </Grid>
          </Grid>
        </TabPanel>

        {/* ========== ABA: ÁUDIO ========== */}
        <TabPanel value={tabValue} index={1} className={classes.tabPanel}>
          <Typography variant="h6" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
            🎙️ Configuração de Áudio
          </Typography>
          <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#64748b', marginBottom: '24px' }}>
            Configure como o classificador deve processar mensagens de áudio
          </Typography>

          <Grid container spacing={3}>
            <Grid item xs={12}>
              <FormControlLabel
                control={
                  <Switch
                    checked={audioConfig?.enabled || false}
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

            {audioConfig?.enabled && (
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
                      value={audioConfig?.provider || 'groq'}
                      onChange={(e) => setAudioConfig({
                        ...audioConfig,
                        provider: e.target.value,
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
                  <FormControl fullWidth variant="outlined">
                    <InputLabel style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                      Modelo
                    </InputLabel>
                    <Select
                      value={audioConfig?.model || 'whisper-large-v3-turbo'}
                      onChange={(e) => setAudioConfig({
                        ...audioConfig,
                        model: e.target.value
                      })}
                      label="Modelo"
                      style={{
                        color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                        backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : 'rgba(248, 250, 252, 0.8)',
                      }}
                    >
                      {audioConfig?.provider === 'groq' && [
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
                      {audioConfig?.provider === 'openai' && 
                        <MenuItem key="whisper-1" value="whisper-1" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                          whisper-1
                        </MenuItem>
                      }
                      {audioConfig?.provider === 'gemini' && [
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
                    value={audioConfig?.apiKey || ''}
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
                      value={audioConfig?.fallbackBehavior || 'placeholder'}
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

        <TabPanel value={tabValue} index={2} className={classes.tabPanel}>
          <div className={classes.testSection}>
              <Typography variant="h6" className={classes.sectionTitle}>
                Testar Classificador
              </Typography>

              <Typography variant="subtitle2" style={{ marginBottom: 8, color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                Exemplos de teste
              </Typography>
              {testExamples.length === 0 ? (
                <Typography variant="body2" style={{ 
                  color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#888',
                  fontStyle: 'italic',
                  marginBottom: 8
                }}>
                  Configure pelo menos uma saída na aba "Configuração" para ver exemplos de teste
                </Typography>
              ) : (
                <div className={classes.chipContainer}>
                  {testExamples.map((example, index) => (
                    <Chip
                      key={`example-${example.outputId}-${index}`}
                      label={example.label}
                      className={classes.chip}
                      size="small"
                      variant="outlined"
                      onClick={() => setTestPrompt(example.exampleMessage)}
                      style={{
                        backgroundColor: testPrompt === example.exampleMessage
                          ? (darkMode ? 'rgba(236, 72, 153, 0.2)' : 'rgba(236, 72, 153, 0.1)')
                          : (darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.04)'),
                        borderColor: testPrompt === example.exampleMessage
                          ? nodeCategoryColor
                          : (darkMode ? 'rgba(255, 255, 255, 0.2)' : 'rgba(0, 0, 0, 0.2)'),
                        color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                        borderWidth: testPrompt === example.exampleMessage ? '2px' : '1px',
                        fontWeight: testPrompt === example.exampleMessage ? 600 : 400,
                        cursor: 'pointer',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        if (testPrompt !== example.exampleMessage) {
                          e.currentTarget.style.backgroundColor = darkMode 
                            ? 'rgba(255, 255, 255, 0.12)' 
                            : 'rgba(0, 0, 0, 0.06)';
                        }
                      }}
                      onMouseLeave={(e) => {
                        if (testPrompt !== example.exampleMessage) {
                          e.currentTarget.style.backgroundColor = darkMode 
                            ? 'rgba(255, 255, 255, 0.08)' 
                            : 'rgba(0, 0, 0, 0.04)';
                        }
                      }}
                    />
                  ))}
                </div>
              )}

              <TextField
                label="Mensagem de Teste"
                value={testPrompt}
                onChange={(e) => setTestPrompt(e.target.value)}
                fullWidth
                multiline
                minRows={3}
                variant="outlined"
                helperText="Digite uma mensagem para testar o classificador ou use os exemplos acima"
                style={{ marginTop: 16 }}
                InputLabelProps={{
                  style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                }}
                inputProps={{
                  style: { resize: 'vertical', minHeight: '60px' }
                }}
                InputProps={{
                  style: { 
                    color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                    backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff'
                  }
                }}
                FormHelperTextProps={{
                  style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                }}
              />

              <Box display="flex" justifyContent="center" marginTop={2}>
                <div className={classes.btnWrapper}>
                  <Button
                    onClick={testClassifier}
                    variant="contained"
                    color="primary"
                    disabled={testLoading || !testPrompt.trim()}
                    className={classes.modernButton}
                    style={{
                      background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
                      color: '#fff',
                      boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
                    }}
                    startIcon={<FiPlay />}
                  >
                    {testLoading ? 'Testando...' : 'Testar'}
                  </Button>
                  {testLoading && (
                    <CircularProgress size={24} className={classes.buttonProgress} />
                  )}
                </div>
              </Box>

              {testResponse && (
                <Box marginTop={2}>
                  <Typography variant="subtitle2" style={{ marginBottom: 8, color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                    Resultado
                  </Typography>
                  
                  {testResponse.success ? (
                    <>
                      <TextField
                        label="Resposta da IA"
                        value={
                          testResponse.outputs?.classification || 
                          testResponse.outputs?.debugInfo?.originalResponse ||
                          testResponse.classification || 
                          testResponse.response ||
                          'N/A'
                        }
                        fullWidth
                        multiline
                        minRows={3}
                        variant="outlined"
                        inputProps={{
                          style: { resize: 'vertical', minHeight: '60px' }
                        }}
                        InputProps={{
                          readOnly: true,
                          style: { 
                            color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                            backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.05)' : '#ffffff'
                          }
                        }}
                        InputLabelProps={{
                          style: { color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }
                        }}
                        helperText={
                          testResponse.outputs?.classification?.includes('[Resposta vazia') 
                            ? 'A API retornou uma resposta vazia. O classificador usou fallback para determinar a saída.'
                            : 'Resposta bruta retornada pela API de IA'
                        }
                        FormHelperTextProps={{
                          style: { 
                            color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#64748b',
                            fontSize: '0.75rem'
                          }
                        }}
                        style={{ marginBottom: 12 }}
                      />
                      
                      {testResponse.outputs?.selectedOutput && (
                        <Box style={{ 
                          padding: 16, 
                          borderRadius: 12, 
                          backgroundColor: darkMode ? 'rgba(34, 197, 94, 0.1)' : 'rgba(34, 197, 94, 0.05)',
                          border: `2px solid ${darkMode ? 'rgba(34, 197, 94, 0.3)' : 'rgba(34, 197, 94, 0.2)'}`,
                          marginTop: 12
                        }}>
                          <Typography variant="body2" style={{ 
                            fontWeight: 600, 
                            marginBottom: 8,
                            color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8
                          }}>
                            <span style={{ fontSize: '20px' }}>✅</span>
                            Saída Selecionada:
                          </Typography>
                          
                          {/* Encontrar o output correspondente para mostrar informações completas */}
                          {(() => {
                            const selectedOutput = outputs.find(
                              out => out.value === testResponse.outputs.selectedOutput || 
                                     out.id === testResponse.outputs.selectedOutput
                            );
                            const displayLabel = testResponse.outputs.selectedLabel || selectedOutput?.label || testResponse.outputs.selectedOutput;
                            const displayValue = testResponse.outputs.selectedOutput;
                            
                            return (
                              <>
                                <Box style={{
                                  display: 'flex',
                                  alignItems: 'center',
                                  gap: 8,
                                  marginBottom: 8,
                                  padding: '8px 12px',
                                  backgroundColor: darkMode ? 'rgba(34, 197, 94, 0.15)' : 'rgba(34, 197, 94, 0.08)',
                                  borderRadius: 8,
                                  border: `1px solid ${darkMode ? 'rgba(34, 197, 94, 0.3)' : 'rgba(34, 197, 94, 0.2)'}`
                                }}>
                                  <Chip
                                    label={displayLabel}
                                    size="small"
                                    style={{
                                      backgroundColor: nodeCategoryColor,
                                      color: '#fff',
                                      fontWeight: 600,
                                      fontSize: '12px'
                                    }}
                                  />
                                  <Typography variant="body2" style={{ 
                                    color: darkMode ? 'rgba(255, 255, 255, 0.8)' : '#64748b',
                                    fontFamily: 'monospace',
                                    fontSize: '11px'
                                  }}>
                                    ({displayValue})
                                  </Typography>
                                </Box>
                                
                                <Typography variant="body2" style={{ 
                                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
                                  fontSize: '12px',
                                  marginBottom: 4
                                }}>
                                  <strong>Label:</strong> {displayLabel}
                                </Typography>
                                <Typography variant="body2" style={{ 
                                  color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
                                  fontSize: '12px',
                                  marginBottom: 4
                                }}>
                                  <strong>Valor:</strong> {displayValue}
                                </Typography>
                                {testResponse.outputs.matchType && (
                                  <Typography variant="caption" style={{ 
                                    color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#64748b',
                                    fontStyle: 'italic',
                                    marginTop: 4,
                                    display: 'block',
                                    fontSize: '11px'
                                  }}>
                                    Método de correspondência: {testResponse.outputs.matchType}
                                  </Typography>
                                )}
                              </>
                            );
                          })()}
                        </Box>
                      )}
                    </>
                  ) : (
                    <Box style={{ 
                      padding: 12, 
                      borderRadius: 8, 
                      backgroundColor: darkMode ? 'rgba(239, 68, 68, 0.1)' : 'rgba(239, 68, 68, 0.05)',
                      border: `1px solid ${darkMode ? 'rgba(239, 68, 68, 0.3)' : 'rgba(239, 68, 68, 0.2)'}`
                    }}>
                      <Typography variant="body2" style={{ 
                        color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b'
                      }}>
                        ❌ Erro: {testResponse.error || 'Erro desconhecido'}
                      </Typography>
                    </Box>
                  )}
                </Box>
              )}
          </div>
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
        >
          {open === 'edit' ? 'Atualizar' : 'Salvar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
