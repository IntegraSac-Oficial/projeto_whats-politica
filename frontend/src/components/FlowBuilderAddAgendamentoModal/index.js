import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Typography,
  Box,
  Tabs,
  Tab,
  Grid,
  Chip,
  Divider,
  IconButton,
} from '@material-ui/core';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import {
  FiX,
  FiCheck,
  FiCalendar,
  FiPlay,
  FiSettings,
  FiHash,
  FiList,
  FiGlobe,
  FiKey
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';
import api from '../../services/api';
import FlowBuilderJSONReturnVariableSetter from '../FlowBuilderJSONReturnVariableSetter';
import VariableInput from '../VariableInput';
import InteractiveJsonViewer from '../InteractiveJsonViewer';

const useStyles = makeStyles((theme) => ({
  dialog: {
    '& .MuiDialog-paper': {
      borderRadius: '24px',
      overflow: 'hidden',
      boxShadow: theme.palette.type === 'dark' 
        ? '0 20px 60px rgba(0, 0, 0, 0.5)' 
        : '0 20px 60px rgba(0, 0, 0, 0.15)',
      background: theme.palette.type === 'dark' 
        ? 'linear-gradient(180deg, #1e1e1e 0%, #2c2c2c 100%)' 
        : 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
      border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
    },
  },
  dialogTitle: {
    padding: theme.spacing(3),
    '& .MuiTypography-h6': {
      fontWeight: 600,
      fontSize: '1.25rem',
      color: theme.palette.type === 'dark' ? '#ffffff' : '#1e293b',
      display: 'flex',
      alignItems: 'center',
      gap: theme.spacing(1),
    }
  },
  dialogContent: {
    padding: '28px',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
    backdropFilter: 'blur(20px)',
  },
  configContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(3),
    marginBottom: theme.spacing(3),
    padding: '20px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    borderRadius: '16px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    backdropFilter: 'blur(10px)',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      borderColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
      boxShadow: theme.palette.type === 'dark' 
        ? '0 4px 12px rgba(0, 0, 0, 0.2)' 
        : '0 4px 12px rgba(0, 0, 0, 0.04)',
    },
  },
  operationSelect: {
    '& .MuiOutlinedInput-root': {
      borderRadius: '12px',
      backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#ffffff',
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
    }
  },
  apiUrlField: {
    '& .MuiOutlinedInput-root': {
      borderRadius: '12px',
      backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#ffffff',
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
    }
  },
  testButton: {
    borderRadius: '12px',
    textTransform: 'none',
    fontWeight: 600,
    padding: theme.spacing(1.25, 2.5),
    fontSize: '14px',
    letterSpacing: '-0.01em',
    backgroundColor: '#10b981',
    color: 'white',
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      backgroundColor: '#059669',
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)',
    },
    '&:disabled': {
      backgroundColor: '#9ca3af',
      color: 'white',
      opacity: 0.6,
    }
  },
  tabs: {
    marginBottom: theme.spacing(3),
    '& .MuiTabs-root': {
      borderBottom: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    },
    '& .MuiTab-root': {
      textTransform: 'none',
      fontWeight: 500,
      fontSize: '14px',
      minHeight: 48,
      letterSpacing: '-0.01em',
      transition: 'all 0.2s ease',
      color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
      '&.Mui-selected': {
        fontWeight: 600,
        color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.95)' : '#1e293b',
      },
      '&:hover': {
        color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
      }
    },
    '& .MuiTabs-indicator': {
      height: 3,
      borderRadius: '2px 2px 0 0',
    }
  },
  parameterContainer: {
    padding: '20px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    borderRadius: '16px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    backdropFilter: 'blur(10px)',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      borderColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
      boxShadow: theme.palette.type === 'dark' 
        ? '0 4px 12px rgba(0, 0, 0, 0.2)' 
        : '0 4px 12px rgba(0, 0, 0, 0.04)',
    },
  },
  endpointInfo: {
    padding: '16px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    borderRadius: '12px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    marginBottom: theme.spacing(2),
    backdropFilter: 'blur(10px)',
  },
  operationChip: {
    marginRight: theme.spacing(1),
    marginBottom: theme.spacing(1),
  },
  responseContainer: {
    maxHeight: '400px',
    overflow: 'auto',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    borderRadius: '16px',
    padding: '20px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    backdropFilter: 'blur(10px)',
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
  sectionTitle: {
    fontSize: '14px',
    fontWeight: 600,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
    marginBottom: '16px',
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    letterSpacing: '-0.01em',
  },
  modernInput: {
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
}));

const AGENDAMENTO_OPERATIONS = [
  {
    value: 'listar_agendamentos',
    label: 'Listar Agendamentos',
    method: 'GET',
    endpoint: '/appointments',
    description: 'Lista todos os agendamentos',
    parameters: ['customer_name', 'service_id', 'professional_id', 'date_from', 'date_to']
  },
  {
    value: 'criar_agendamento',
    label: 'Criar Agendamento',
    method: 'POST',
    endpoint: '/appointments',
    description: 'Cria um novo agendamento',
    parameters: ['customer_id', 'service_id', 'professional_id', 'date', 'time']
  },
  {
    value: 'verificar_disponibilidade',
    label: 'Verificar Disponibilidade',
    method: 'GET',
    endpoint: '/appointments/availability',
    description: 'Verifica disponibilidade de horários',
    parameters: ['professional_id', 'service_id', 'date']
  },
  {
    value: 'listar_dias_disponiveis',
    label: 'Listar Dias Disponíveis',
    method: 'GET',
    endpoint: '/professionals/{professional_id}/available-days',
    description: 'Lista dias disponíveis para o profissional',
    parameters: ['professional_id', 'service_id', 'days']
  },
  {
    value: 'listar_servicos',
    label: 'Listar Serviços',
    method: 'GET',
    endpoint: '/services',
    description: 'Lista todos os serviços disponíveis',
    parameters: []
  },
  {
    value: 'listar_profissionais',
    label: 'Listar Profissionais',
    method: 'GET',
    endpoint: '/professionals',
    description: 'Lista todos os profissionais',
    parameters: ['service_id']
  },
  {
    value: 'cancelar_agendamento',
    label: 'Cancelar Agendamento',
    method: 'DELETE',
    endpoint: '/appointments/{id}',
    description: 'Cancela um agendamento existente',
    parameters: ['appointment_id']
  },
  {
    value: 'listar_clientes',
    label: 'Listar Clientes',
    method: 'GET',
    endpoint: '/customers',
    description: 'Lista todos os clientes com paginação e filtros',
    parameters: ['page', 'limit', 'search', 'status', 'disabled', 'order_by', 'order_dir']
  },
  {
    value: 'obter_cliente',
    label: 'Obter Cliente',
    method: 'GET',
    endpoint: '/customers/{id}',
    description: 'Obtém um cliente específico por ID',
    parameters: ['customer_id']
  },
  {
    value: 'criar_cliente',
    label: 'Criar Cliente',
    method: 'POST',
    endpoint: '/customers',
    description: 'Cria um novo cliente',
    parameters: ['name', 'email', 'phone', 'gender', 'time_zone', 'details', 'password', 'status', 'disabled']
  },
  {
    value: 'atualizar_cliente',
    label: 'Atualizar Cliente',
    method: 'PUT',
    endpoint: '/customers/{id}',
    description: 'Atualiza um cliente existente',
    parameters: ['customer_id', 'name', 'email', 'phone', 'gender', 'time_zone', 'details', 'status', 'disabled', 'password']
  },
  {
    value: 'excluir_cliente',
    label: 'Excluir Cliente',
    method: 'DELETE',
    endpoint: '/customers/{id}',
    description: 'Exclui um cliente',
    parameters: ['customer_id']
  },
  {
    value: 'gerar_link_pagamento',
    label: 'Gerar Link de Pagamento',
    method: 'POST',
    endpoint: '/appointments/{id}/payment-link',
    description: 'Gera link de pagamento para um agendamento existente',
    parameters: ['appointment_id']
  },
  {
    value: 'verificar_status_pagamento',
    label: 'Verificar Status de Pagamento',
    method: 'GET',
    endpoint: '/appointments/{id}/payment-status',
    description: 'Verifica o status do pagamento de um agendamento',
    parameters: ['appointment_id']
  }
];

function TabPanel({ children, value, index, ...other }) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`agendamento-tabpanel-${index}`}
      aria-labelledby={`agendamento-tab-${index}`}
      {...other}
    >
      {value === index && <Box>{children}</Box>}
    </div>
  );
}

export default function FlowBuilderAddAgendamentoModal({
  open,
  onSave,
  data,
  onUpdate,
  close,
  variables = {},
  setVariables,
}) {
  const classes = useStyles();
  const theme = useTheme();

  // Obter cor da categoria do node (agendamento está na categoria Integrações - ciano)
  const nodeCategoryColor = getNodeColorByCategory('agendamento');
  const darkMode = theme.palette.type === 'dark';

  // Estados principais
  const [apiUrl, setApiUrl] = useState('https://agenda4.nowai.com.br/api/v1');
  const [apiToken, setApiToken] = useState('');
  const [operation, setOperation] = useState('');
  const [parameters, setParameters] = useState({});
  const [setters, setSetters] = useState({});
  const [variablesTestValues, setVariablesTestValues] = useState({});
  const [clipboard, setClipboard] = useState(false);
  
  // Estados da interface
  const [tabValue, setTabValue] = useState(0);
  const [testResponse, setTestResponse] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Inicializar dados quando o modal abrir
  useEffect(() => {
    console.log('🔍 [AGENDAMENTO] Modal opened:', { open, data });
    console.log('🔍 [AGENDAMENTO] Open type:', open);
    console.log('🔍 [AGENDAMENTO] Data exists:', !!data);
    console.log('🔍 [AGENDAMENTO] Data.data exists:', !!(data && data.data));
    
    if (open && data && data.data) {
      console.log('🔍 [AGENDAMENTO] Loading from data.data:', data.data);
      setApiUrl(data.data.apiUrl || 'https://agenda4.nowai.com.br/api/v1');
      setApiToken(data.data.apiToken || '');
      setOperation(data.data.operation || '');
      setParameters(data.data.parameters || {});
      setSetters(data.data.setters || {});
      setVariablesTestValues(data.data.variablesTestValues || {});
    } else if (open && data) {
      console.log('🔍 [AGENDAMENTO] Loading from data directly:', data);
      // Tentar acesso direto caso a estrutura seja diferente
      setApiUrl(data.apiUrl || 'https://agenda4.nowai.com.br/api/v1');
      setApiToken(data.apiToken || '');
      setOperation(data.operation || '');
      setParameters(data.parameters || {});
      setSetters(data.setters || {});
      setVariablesTestValues(data.variablesTestValues || {});
    } else if (open) {
      console.log('🔍 [AGENDAMENTO] Resetting for new node');
      // Reset para novos nodes
      setApiUrl('https://agenda4.nowai.com.br/api/v1');
      setApiToken('');
      setOperation('');
      setParameters({});
      setSetters({});
      setVariablesTestValues({});
      setTestResponse(null);
    }
  }, [open, data]);

  const selectedOperation = AGENDAMENTO_OPERATIONS.find(op => op.value === operation);

  const handleParameterChange = (paramName, value) => {
    setParameters(prev => ({
      ...prev,
      [paramName]: value
    }));
  };

  const handleTest = async () => {
    if (!operation || !apiToken) {
      toast.error('Selecione uma operação e configure o token da API');
      return;
    }

    setIsLoading(true);
    try {
      const testData = {
        apiUrl,
        apiToken,
        operation,
        endpoint: selectedOperation.endpoint,
        method: selectedOperation.method,
        parameters,
        variablesTestValues
      };

      const response = await api.post('/flowbuilder/test/agendamento', testData);
      setTestResponse(response.data);
      setTabValue(1); // Ir para aba de Variáveis de Retorno
      toast.success('Teste executado com sucesso!');
    } catch (error) {
      console.error('Erro no teste:', error);
      const errorMessage = error.response?.data?.message || 'Erro ao executar teste';
      toast.error(errorMessage);
      setTestResponse({
        error: true,
        message: errorMessage,
        details: error.response?.data
      });
      setTabValue(1);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = () => {
    console.log('🔍 [AGENDAMENTO] handleSave called');
    
    if (!operation || !apiToken) {
      toast.error('Selecione uma operação e configure o token da API');
      return;
    }

    const selectedOperation = AGENDAMENTO_OPERATIONS.find(op => op.value === operation);
    
    const nodeData = {
      apiUrl,
      apiToken,
      operation,
      endpoint: selectedOperation?.endpoint,
      parameters,
      setters,
      variablesTestValues,
      configured: true,
      label: selectedOperation?.label
    };
    
    console.log('🔍 [AGENDAMENTO] nodeData to save:', nodeData);
    console.log('🔍 [AGENDAMENTO] data prop:', data);
    console.log('🔍 [AGENDAMENTO] Is editing mode (data.id exists):', !!(data && data.id));
    
    if (data && data.id) {
      console.log('🔍 [AGENDAMENTO] Calling onUpdate for existing node with ID:', data.id);
      onUpdate(nodeData);
    } else {
      console.log('🔍 [AGENDAMENTO] Calling onSave for new node');
      onSave(nodeData);
    }
    
    close();
  };

  return (
    <Dialog 
      open={open} 
      onClose={close} 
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
        },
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
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: '3px',
          background: `linear-gradient(90deg, transparent 0%, ${nodeCategoryColor} 50%, transparent 100%)`,
          opacity: 0.6,
        }} />
        
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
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
            <FiCalendar style={{ fontSize: '24px', color: nodeCategoryColor }} />
            Configurar Node de Agendamento
          </Typography>
          <IconButton
            onClick={close}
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
        </div>
      </DialogTitle>

      <DialogContent className={classes.dialogContent}>
        {/* Configuração Principal */}
        <Box className={classes.configContainer}>
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <Typography className={classes.sectionTitle} style={{ marginBottom: '8px' }}>
                <FiGlobe style={{ fontSize: '18px', color: nodeCategoryColor }} />
                URL da API
              </Typography>
              <TextField
                fullWidth
                label="URL da API"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                variant="outlined"
                className={`${classes.apiUrlField} ${classes.modernInput}`}
                placeholder="https://agenda4.nowai.com.br/api"
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography className={classes.sectionTitle} style={{ marginBottom: '8px' }}>
                <FiKey style={{ fontSize: '18px', color: nodeCategoryColor }} />
                Token da API
              </Typography>
              <TextField
                fullWidth
                label="Token da API"
                value={apiToken}
                onChange={(e) => setApiToken(e.target.value)}
                variant="outlined"
                type="password"
                className={classes.modernInput}
                placeholder="Seu token de autenticação"
              />
            </Grid>
            <Grid item xs={12}>
              <FormControl fullWidth variant="outlined" className={classes.operationSelect}>
                <InputLabel>Operação</InputLabel>
                <Select
                  value={operation}
                  onChange={(e) => setOperation(e.target.value)}
                  label="Operação"
                >
                  {AGENDAMENTO_OPERATIONS.map((op) => (
                    <MenuItem key={op.value} value={op.value}>
                      <Box display="flex" alignItems="center" gap={1}>
                        <Chip 
                          label={op.method} 
                          size="small" 
                          style={{ 
                            backgroundColor: op.method === 'GET' ? '#4CAF50' : 
                                           op.method === 'POST' ? '#2196F3' : 
                                           op.method === 'PUT' ? '#FF9800' :
                                           op.method === 'DELETE' ? '#F44336' : '#757575',
                            color: 'white',
                            fontSize: '10px'
                          }} 
                        />
                        <Typography>{op.label}</Typography>
                      </Box>
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
          </Grid>

          {selectedOperation && (
            <Box className={classes.endpointInfo}>
              <Typography variant="subtitle2" gutterBottom>
                <strong>Endpoint:</strong> {selectedOperation.method} {selectedOperation.endpoint}
              </Typography>
              <Typography variant="body2" color="textSecondary">
                {selectedOperation.description}
              </Typography>
            </Box>
          )}

          <Button
            variant="contained"
            onClick={handleTest}
            disabled={!operation || !apiToken || isLoading}
            className={classes.testButton}
            startIcon={<FiPlay style={{ fontSize: '18px' }} />}
          >
            {isLoading ? 'Testando...' : 'Testar Operação'}
          </Button>
        </Box>

        {/* Tabs */}
        <Box className={classes.tabs}>
          <Tabs
            value={tabValue}
            onChange={(e, newValue) => setTabValue(newValue)}
            TabIndicatorProps={{
              style: {
                backgroundColor: nodeCategoryColor,
              }
            }}
          >
            <Tab 
              label={
                <Box display="flex" alignItems="center" gap={1}>
                  <FiList style={{ fontSize: '16px' }} />
                  Parâmetros
                </Box>
              } 
            />
            <Tab 
              label={
                <Box display="flex" alignItems="center" gap={1}>
                  <FiHash style={{ fontSize: '16px' }} />
                  Variáveis de Retorno
                </Box>
              } 
            />
          </Tabs>
        </Box>

        {/* Tab Panels */}
        <TabPanel value={tabValue} index={0}>
          <Box className={classes.parameterContainer}>
            <Typography className={classes.sectionTitle}>
              <FiSettings style={{ fontSize: '18px', color: nodeCategoryColor }} />
              Parâmetros da Operação
            </Typography>
            {selectedOperation && selectedOperation.parameters.length > 0 ? (
              <Grid container spacing={2}>
                {selectedOperation.parameters.map((param) => (
                  <Grid item xs={12} md={6} key={param}>
                    <VariableInput
                      label={param.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                      value={parameters[param] || ''}
                      onChange={(value) => handleParameterChange(param, value)}
                      variables={variables}
                      placeholder={`Valor para ${param}`}
                    />
                  </Grid>
                ))}
              </Grid>
            ) : (
              <Typography color="textSecondary">
                {selectedOperation ? 'Esta operação não requer parâmetros adicionais.' : 'Selecione uma operação para ver os parâmetros.'}
              </Typography>
            )}
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={1}>
          <FlowBuilderJSONReturnVariableSetter
            variables={variables}
            setVariables={setVariables}
            setters={setters}
            setSetters={setSetters}
            clipboard={clipboard}
            setClipboard={setClipboard}
          />

          <Box className={classes.responseContainer} style={{ marginTop: 16 }}>
            {testResponse ? (
              <InteractiveJsonViewer 
                data={testResponse} 
                onPathClick={() => setClipboard(true)}
              />
            ) : (
              <Typography color="textSecondary">
                Execute um teste para ver a resposta e copiar caminhos.
              </Typography>
            )}
          </Box>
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
          onClick={close} 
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
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'none';
          }}
        >
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          variant="contained"
          disabled={!operation || !apiToken}
          className={classes.modernButton}
          style={{
            background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
            color: '#fff',
            boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
          }}
          onMouseEnter={(e) => {
            if (!e.currentTarget.disabled) {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = `0 6px 20px ${theme.palette.primary.main}40`;
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = `0 4px 12px ${theme.palette.primary.main}30`;
          }}
          startIcon={<FiCheck />}
        >
          Salvar
        </Button>
      </DialogActions>
    </Dialog>
  );
}