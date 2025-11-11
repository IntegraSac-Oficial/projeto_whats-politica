import React, { useState, useEffect, useRef } from 'react';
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
  Paper,
  Chip,
  IconButton,
} from '@material-ui/core';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import {
  FiX,
  FiCheck,
  FiDatabase,
  FiPlay,
  FiSettings,
  FiCode,
  FiHash,
  FiFileText
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';
import CodeEditor from '../CodeEditor';
import FlowBuilderJSONReturnVariableSetter from '../FlowBuilderJSONReturnVariableSetter';
import VariableInput from '../VariableInput';
import api from '../../services/api';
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
    }
  },
  dialogContent: {
    padding: '28px',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
    backdropFilter: 'blur(20px)',
  },
  connectionContainer: {
    display: 'flex',
    gap: theme.spacing(2),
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
  databaseSelect: {
    minWidth: 150,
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
  connectionField: {
    flex: 1,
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
  tabPanel: {
    padding: theme.spacing(2, 0),
  },
  queryContainer: {
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    padding: '20px',
    borderRadius: '16px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    marginBottom: theme.spacing(2),
    backdropFilter: 'blur(10px)',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      borderColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
      boxShadow: theme.palette.type === 'dark' 
        ? '0 4px 12px rgba(0, 0, 0, 0.2)' 
        : '0 4px 12px rgba(0, 0, 0, 0.04)',
    },
  },
  testResult: {
    marginTop: theme.spacing(2),
    padding: '20px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    borderRadius: '16px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    maxHeight: '300px',
    overflow: 'auto',
    backdropFilter: 'blur(10px)',
  },
  queryTypeChip: {
    marginBottom: theme.spacing(1),
    fontWeight: 600,
  },
  formRow: {
    display: 'flex',
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2),
  },
  timeoutField: {
    minWidth: 120,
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
  dbConfigContainer: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: theme.spacing(2),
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
  dbConfigField: {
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
  dbConfigFieldFull: {
    gridColumn: '1 / -1',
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
}));

const DATABASE_TYPES = [
  'MySQL',
  'PostgreSQL',
  'MariaDB',
];

function TabPanel({ children, value, index, ...other }) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`sql-tabpanel-${index}`}
      aria-labelledby={`sql-tab-${index}`}
      {...other}
    >
      {value === index && <Box>{children}</Box>}
    </div>
  );
}

export default function FlowBuilderAddSqlModal({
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
  const isMounted = useRef(true);

  // Obter cor da categoria do node (SQL está na categoria Integrações - ciano)
  const nodeCategoryColor = getNodeColorByCategory('sql');
  const darkMode = theme.palette.type === 'dark';
  
  const [activeModal, setActiveModal] = useState(false);
  const [name, setName] = useState('Consulta SQL');
  const [query, setQuery] = useState('');
  const [database, setDatabase] = useState('');
  const [dbConfig, setDbConfig] = useState({
    host: '',
    port: '',
    username: '',
    password: '',
    databaseName: '',
    schema: '',
    ssl: false,
    connectionOptions: ''
  });
  const [timeout, setTimeout] = useState(30);
  const [variablesTestValues, setVariablesTestValues] = useState({});
  const [setters, setSetters] = useState({});
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);
  const [tabValue, setTabValue] = useState(0);
  const [clipboard, setClipboard] = useState(false);

  useEffect(() => {
    if (open === 'edit' && data) {
      setName(data.data?.name || 'Consulta SQL');
      setQuery(data.data?.query || '');
      setDatabase(data.data?.database || '');
      setDbConfig(data.data?.dbConfig || {
        host: '',
        port: '',
        username: '',
        password: '',
        databaseName: '',
        schema: '',
        ssl: false,
        connectionOptions: ''
      });
      setTimeout(data.data?.timeout || 30);
      setVariablesTestValues(data.data?.variablesTestValues || {});
      setSetters(data.data?.setters || {});
      setActiveModal(true);
    } else if (open === 'create') {
      setName('Consulta SQL');
      setQuery('');
      setDatabase('');
      setDbConfig({
        host: '',
        port: '',
        username: '',
        password: '',
        databaseName: '',
        schema: '',
        ssl: false,
        connectionOptions: ''
      });
      setTimeout(30);
      setVariablesTestValues({});
      setSetters({});
      setActiveModal(true);
    } else {
      setActiveModal(false);
    }

    return () => {
      isMounted.current = false;
    };
  }, [open, data]);

  const getQueryType = (query) => {
    if (!query) return 'QUERY';
    const trimmed = query.trim().toUpperCase();
    if (trimmed.startsWith('SELECT')) return 'SELECT';
    if (trimmed.startsWith('INSERT')) return 'INSERT';
    if (trimmed.startsWith('UPDATE')) return 'UPDATE';
    if (trimmed.startsWith('DELETE')) return 'DELETE';
    if (trimmed.startsWith('CREATE')) return 'CREATE';
    if (trimmed.startsWith('DROP')) return 'DROP';
    if (trimmed.startsWith('ALTER')) return 'ALTER';
    return 'QUERY';
  };

  const getQueryTypeColor = (type) => {
    switch (type) {
      case 'SELECT': return 'primary';
      case 'INSERT': return 'secondary';
      case 'UPDATE': return 'default';
      case 'DELETE': return 'secondary';
      case 'CREATE': return 'primary';
      case 'DROP': return 'secondary';
      case 'ALTER': return 'default';
      default: return 'default';
    }
  };

  const handleSave = () => {
    if (!query.trim()) {
      toast.error('Por favor, insira uma consulta SQL');
      return;
    }

    if (!database.trim()) {
      toast.error('Por favor, selecione um banco de dados');
      return;
    }

    if (!dbConfig.host.trim()) {
      toast.error('Por favor, insira o host do banco de dados');
      return;
    }

    if (!dbConfig.databaseName.trim()) {
      toast.error('Por favor, insira o nome do banco de dados');
      return;
    }

    const nodeData = {
      name,
      query: query.trim(),
      database,
      dbConfig,
      timeout,
      variablesTestValues,
      setters,
    };

    if (open === 'edit') {
      onUpdate(nodeData);
    } else {
      onSave(nodeData);
    }

    handleClose();
  };

  const handleClose = () => {
    setActiveModal(false);
    close();
  };

  const handleTest = async () => {
    if (!query.trim()) {
      toast.error('Por favor, insira uma consulta SQL para testar');
      return;
    }

    if (!dbConfig.host.trim()) {
      toast.error('Por favor, configure o host do banco de dados');
      return;
    }

    if (!dbConfig.databaseName.trim()) {
      toast.error('Por favor, configure o nome do banco de dados');
      return;
    }

    setTesting(true);
    try {
      // Preparar dados para teste
      const testData = {
        query: query.trim(),
        database: database,
        dbConfig: dbConfig,
        timeout: timeout,
        variables: variablesTestValues,
      };

      // Fazer chamada real para o backend
      const response = await api.post('/flowbuilder/test/sql', testData);
      const result = response.data;

      if (result.success) {
        setTestResult({
          success: true,
          rows: result.data || [],
          rowCount: result.rowCount || 0,
          executionTime: result.executionTime || '0.000s',
          columns: result.columns || [],
        });
        toast.success(`Consulta executada com sucesso! ${result.rowCount || 0} linha(s) retornada(s)`);
      } else {
        throw new Error(result.error || 'Erro desconhecido');
      }
    } catch (error) {
      // Fallback para simulação se a API não estiver disponível
      if (error.message.includes('fetch')) {
        console.warn('API não disponível, usando simulação');
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const mockResult = {
          success: true,
          rows: [
            { id: 1, name: 'Exemplo 1', status: 'ativo' },
            { id: 2, name: 'Exemplo 2', status: 'inativo' },
          ],
          rowCount: 2,
          executionTime: '0.045s',
          columns: ['id', 'name', 'status'],
        };

        setTestResult(mockResult);
        toast.success('Consulta executada com sucesso! (simulação)');
      } else {
        setTestResult({
          success: false,
          error: error.message || 'Erro ao executar consulta',
        });
        toast.error(`Erro ao executar consulta: ${error.message}`);
      }
    } finally {
      setTesting(false);
    }
  };

  const queryType = getQueryType(query);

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
            <FiDatabase style={{ fontSize: '24px', color: nodeCategoryColor }} />
            {open === 'edit' ? 'Editar Consulta SQL' : 'Adicionar Consulta SQL'}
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
        </div>
      </DialogTitle>

      <DialogContent className={classes.dialogContent}>
        <Box className={classes.connectionContainer}>
          <FormControl variant="outlined" size="small" className={classes.databaseSelect}>
            <InputLabel>Tipo de Banco</InputLabel>
            <Select
              value={database}
              onChange={(e) => setDatabase(e.target.value)}
              label="Tipo de Banco"
            >
              {DATABASE_TYPES.map((type) => (
                <MenuItem key={type} value={type}>
                  {type}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          <TextField
            label="Timeout (s)"
            type="number"
            value={timeout}
            onChange={(e) => setTimeout(parseInt(e.target.value) || 30)}
            variant="outlined"
            size="small"
            className={classes.timeoutField}
          />

          <Button
            variant="contained"
            startIcon={<FiPlay style={{ fontSize: '18px' }} />}
            onClick={handleTest}
            disabled={testing || !query.trim() || !dbConfig.host.trim() || !dbConfig.databaseName.trim()}
            className={classes.testButton}
          >
            {testing ? 'Testando...' : 'Testar'}
          </Button>
        </Box>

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
                  <FiSettings style={{ fontSize: '16px' }} />
                  Configuração
                </Box>
              } 
            />
            <Tab 
              label={
                <Box display="flex" alignItems="center" gap={1}>
                  <FiHash style={{ fontSize: '16px' }} />
                  Variáveis
                </Box>
              } 
            />
            <Tab 
              label={
                <Box display="flex" alignItems="center" gap={1}>
                  <FiFileText style={{ fontSize: '16px' }} />
                  Teste
                </Box>
              } 
            />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0} className={classes.tabPanel}>
          <Box className={classes.formRow}>
            <TextField
              fullWidth
              label="Nome do Node"
              value={name}
              onChange={(e) => setName(e.target.value)}
              variant="outlined"
              size="small"
              className={classes.modernInput}
            />
          </Box>

          <Typography 
            variant="subtitle1" 
            className={classes.sectionTitle}
            style={{ marginBottom: 16 }}
          >
            <FiDatabase style={{ fontSize: '18px', color: nodeCategoryColor }} />
            Configuração do Banco de Dados
          </Typography>

          <Box className={classes.dbConfigContainer}>
            <VariableInput
              label="Host"
              value={dbConfig.host}
              onChange={(value) => setDbConfig(prev => ({ ...prev, host: value }))}
              variables={variables}
              variant="outlined"
              size="small"
              className={classes.dbConfigField}
              placeholder="localhost"
              required
            />

            <VariableInput
              label="Porta"
              value={dbConfig.port}
              onChange={(value) => setDbConfig(prev => ({ ...prev, port: value }))}
              variables={variables}
              variant="outlined"
              size="small"
              className={classes.dbConfigField}
              placeholder="3306, 5432"
            />

            <VariableInput
              label="Usuário"
              value={dbConfig.username}
              onChange={(value) => setDbConfig(prev => ({ ...prev, username: value }))}
              variables={variables}
              variant="outlined"
              size="small"
              className={classes.dbConfigField}
              placeholder="admin"
            />

            <VariableInput
              label="Senha"
              value={dbConfig.password}
              onChange={(value) => setDbConfig(prev => ({ ...prev, password: value }))}
              variables={variables}
              variant="outlined"
              size="small"
              type="password"
              className={classes.dbConfigField}
              placeholder="••••••••"
            />

            <VariableInput
              label="Nome do Banco"
              value={dbConfig.databaseName}
              onChange={(value) => setDbConfig(prev => ({ ...prev, databaseName: value }))}
              variables={variables}
              variant="outlined"
              size="small"
              className={classes.dbConfigField}
              placeholder="meu_banco"
              required
            />

            <VariableInput
              label="Schema (Opcional)"
              value={dbConfig.schema}
              onChange={(value) => setDbConfig(prev => ({ ...prev, schema: value }))}
              variables={variables}
              variant="outlined"
              size="small"
              className={classes.dbConfigField}
              placeholder="public, dbo..."
            />

            <VariableInput
              label="Opções de Conexão (Opcional)"
              value={dbConfig.connectionOptions}
              onChange={(value) => setDbConfig(prev => ({ ...prev, connectionOptions: value }))}
              variables={variables}
              variant="outlined"
              size="small"
              className={classes.dbConfigFieldFull}
              placeholder="charset=utf8&timeout=30"
            />
          </Box>

          <Box className={classes.queryContainer}>
            <Box display="flex" justifyContent="space-between" alignItems="center" mb={2}>
              <Typography 
                variant="subtitle1" 
                className={classes.sectionTitle}
                style={{ marginBottom: 0 }}
              >
                <FiCode style={{ fontSize: '18px', color: nodeCategoryColor }} />
                Consulta SQL
              </Typography>
              {query && (
                <Chip
                  label={queryType}
                  color={getQueryTypeColor(queryType)}
                  size="small"
                  className={classes.queryTypeChip}
                  style={{
                    fontWeight: 600,
                    borderRadius: '8px',
                  }}
                />
              )}
            </Box>
            
            <CodeEditor
              value={query}
              onChange={setQuery}
              language="sql"
              placeholder="Digite sua consulta SQL aqui..."
              minRows={8}
              maxRows={15}
            />
          </Box>
        </TabPanel>

        <TabPanel value={tabValue} index={1} className={classes.tabPanel}>
          {testResult && (
            <Paper className={classes.testResult}>
              <Typography variant="subtitle2" gutterBottom>
                Dados da Requisição/Teste:
              </Typography>
              <Typography variant="body2" gutterBottom>
                Clique em qualquer valor do JSON para copiar seu caminho:
              </Typography>
              <InteractiveJsonViewer
                data={testResult}
                onPathClick={() => setClipboard(true)}
              />
            </Paper>
          )}
          <FlowBuilderJSONReturnVariableSetter
            setters={setters}
            setSetters={setSetters}
            variables={variables}
            setVariables={setVariables}
            clipboard={clipboard}
            setClipboard={setClipboard}
          />
        </TabPanel>

        <TabPanel value={tabValue} index={2} className={classes.tabPanel}>
          <Box mb={2}>
            <Typography variant="subtitle2" gutterBottom>
              Teste da Consulta SQL
            </Typography>
            <Typography variant="body2" color="textSecondary" gutterBottom>
              Execute a consulta para verificar se está funcionando corretamente
            </Typography>
          </Box>

          <VariableInput
            variables={variables}
            variablesTestValues={variablesTestValues}
            setVariablesTestValues={setVariablesTestValues}
          />

          <Box mt={2}>
            <Button
              variant="contained"
              onClick={handleTest}
              disabled={testing || !query.trim()}
              startIcon={<FiPlay style={{ fontSize: '18px' }} />}
              className={classes.testButton}
            >
              {testing ? 'Executando...' : 'Testar Consulta'}
            </Button>
          </Box>

          {testResult && (
            <Paper className={classes.testResult}>
              <Typography variant="subtitle2" gutterBottom>
                Resultado do Teste:
              </Typography>
              {testResult.success === false ? (
                <Box>
                  <Typography variant="body2" color="error" gutterBottom>
                    Erro: {testResult.error || 'Erro ao executar consulta'}
                  </Typography>
                </Box>
              ) : (
                <Box>
                  <Typography variant="body2" gutterBottom>
                    Clique em qualquer valor do JSON para copiar seu caminho:
                  </Typography>
                  <InteractiveJsonViewer
                    data={testResult}
                    onPathClick={() => setClipboard(true)}
                  />
                </Box>
              )}
             </Paper>
           )}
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
          className={classes.modernButton}
          disabled={!query.trim() || !database}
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
          {open === 'edit' ? 'Atualizar' : 'Adicionar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}