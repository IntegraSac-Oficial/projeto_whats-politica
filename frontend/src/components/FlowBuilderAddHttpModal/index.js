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
  IconButton,
  Tabs,
  Tab,
  Paper,
} from '@material-ui/core';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import {
  FiX,
  FiCheck,
  FiGlobe,
  FiPlay,
  FiSettings,
  FiHash,
  FiCode,
  FiFileText,
  FiPlus,
  FiTrash2,
  FiList
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';
import api from '../../services/api';
// import CodeEditor from '../CodeEditor'; // Componente não existe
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
    }
  },
  dialogContent: {
    padding: '28px',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
    backdropFilter: 'blur(20px)',
  },
  methodUrlContainer: {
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
  methodSelect: {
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
  urlField: {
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
    padding: 0,
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing(2),
    padding: theme.spacing(1.5, 2),
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    borderRadius: '12px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    backdropFilter: 'blur(10px)',
    '& .MuiTypography-root': {
      fontWeight: 600,
      fontSize: '14px',
      color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b',
      display: 'flex',
      alignItems: 'center',
      gap: '8px',
      letterSpacing: '-0.01em',
    }
  },
  addButton: {
    borderRadius: '12px',
    textTransform: 'none',
    fontWeight: 600,
    padding: '8px 16px',
    fontSize: '13px',
    letterSpacing: '-0.01em',
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    }
  },
  parameterContainer: {
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    borderRadius: '16px',
    padding: '20px',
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
  parameterRow: {
    display: 'flex',
    gap: theme.spacing(1.5),
    alignItems: 'center',
    marginBottom: theme.spacing(1.5),
    padding: theme.spacing(1.5),
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.03)' 
      : 'rgba(255, 255, 255, 0.8)',
    borderRadius: '12px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)'}`,
    transition: 'all 0.2s ease',
    '&:hover': {
      borderColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.12)' 
        : 'rgba(0, 0, 0, 0.12)',
      boxShadow: theme.palette.type === 'dark' 
        ? '0 2px 8px rgba(0, 0, 0, 0.2)' 
        : '0 2px 8px rgba(0, 0, 0, 0.04)',
    },
    '&:last-child': {
      marginBottom: 0,
    }
  },
  parameterField: {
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
  deleteButton: {
    width: '32px',
    height: '32px',
    borderRadius: '8px',
    color: '#ef4444',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    transition: 'all 0.2s ease',
    padding: '6px',
    minWidth: 'auto',
    '&:hover': {
      backgroundColor: 'rgba(239, 68, 68, 0.15)',
      transform: 'scale(1.05)',
    },
    '& svg': {
      width: '16px',
      height: '16px',
    },
  },
  bodyContainer: {
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    padding: '20px',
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
    '& .MuiTextField-root': {
      '& .MuiOutlinedInput-root': {
        borderRadius: '12px',
        fontFamily: '"Fira Code", "Monaco", "Consolas", monospace',
        fontSize: '0.875rem',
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
          borderColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.12)',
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
    }
  },
  testResult: {
    marginTop: theme.spacing(3),
    padding: '20px',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    borderRadius: '16px',
    maxHeight: '300px',
    overflow: 'auto',
    backdropFilter: 'blur(10px)',
    '& pre': {
      fontFamily: '"Fira Code", "Monaco", "Consolas", monospace',
      fontSize: '0.875rem',
      lineHeight: 1.5,
    }
  },
  dialogActions: {
    padding: '20px 28px',
    borderTop: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    flexShrink: 0,
    background: theme.palette.type === 'dark' 
      ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.02) 100%)' 
      : 'linear-gradient(135deg, rgba(248, 250, 252, 0.8) 0%, rgba(241, 245, 249, 0.6) 100%)',
    justifyContent: 'flex-end',
    gap: '12px',
    backdropFilter: 'blur(20px)',
  },
  cancelButton: {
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
  saveButton: {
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
  emptyState: {
    textAlign: 'center',
    padding: theme.spacing(3),
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.5)' : '#64748b',
    fontStyle: 'italic',
  }
}));

const HTTP_METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];

function TabPanel({ children, value, index, ...other }) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`http-tabpanel-${index}`}
      aria-labelledby={`http-tab-${index}`}
      {...other}
    >
      {value === index && <Box>{children}</Box>}
    </div>
  );
}

export default function FlowBuilderAddHttpModal({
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

  // Obter cor da categoria do node (HTTP está na categoria Integrações - ciano)
  const nodeCategoryColor = getNodeColorByCategory('http');
  const darkMode = theme.palette.type === 'dark';
  
  const [activeModal, setActiveModal] = useState(false);
  const [method, setMethod] = useState('GET');
  const [url, setUrl] = useState('');
  const [queryParams, setQueryParams] = useState([]);
  const [headers, setHeaders] = useState([]);
  const [body, setBody] = useState('');
  const [bodyError, setBodyError] = useState('');
  const [variablesTestValues, setVariablesTestValues] = useState({});
  const [setters, setSetters] = useState({});
  const [clipboard, setClipboard] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);
  const [tabValue, setTabValue] = useState(0);

  useEffect(() => {
    if (open === 'edit' && data) {
      setMethod(data.data.method || 'GET');
      setUrl(data.data.url || '');
      setQueryParams(data.data.queryParams || []);
      setHeaders(data.data.headers || []);
      setBody(data.data.body || '');
      setVariablesTestValues(data.data.variablesTestValues || {});
      setSetters(data.data.setters || {});
      setActiveModal(true);
    } else if (open === 'create') {
      setMethod('GET');
      setUrl('');
      setQueryParams([]);
      setHeaders([]);
      setBody('');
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

  const validateJSON = (jsonString) => {
    if (!jsonString.trim()) return true;
    try {
      JSON.parse(jsonString);
      return true;
    } catch {
      return false;
    }
  };

  const handleBodyChange = (value) => {
    setBody(value);
    if (value && !validateJSON(value)) {
      setBodyError('JSON inválido');
    } else {
      setBodyError('');
    }
  };

  const addParameter = (type) => {
    if (type === 'query') {
      setQueryParams(prev => [...prev, { key: '', value: '' }]);
    } else if (type === 'header') {
      setHeaders(prev => [...prev, { key: '', value: '' }]);
    }
  };

  const removeParameter = (type, index) => {
    if (type === 'query') {
      setQueryParams(prev => prev.filter((_, i) => i !== index));
    } else if (type === 'header') {
      setHeaders(prev => prev.filter((_, i) => i !== index));
    }
  };

  const updateParameter = (type, index, field, value) => {
    if (type === 'query') {
      setQueryParams(prev => prev.map((param, i) => 
        i === index ? { ...param, [field]: value } : param
      ));
    } else if (type === 'header') {
      setHeaders(prev => prev.map((header, i) => 
        i === index ? { ...header, [field]: value } : header
      ));
    }
  };

  const handleSave = () => {
    if (!url.trim()) {
      toast.error('URL é obrigatória');
      return;
    }

    if (bodyError) {
      toast.error('Corrija o erro no corpo da requisição');
      return;
    }

    const nodeData = {
      method,
      url,
      queryParams,
      headers,
      body,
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

  const testRequest = async () => {
    if (!url.trim()) {
      toast.error('URL é obrigatória para teste');
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const response = await api.post('/flowbuilder/test/http', {
        url: url,
        method: method,
        queryParams: queryParams || [],
        headers: headers || [],
        body: body || ''
      });
      
      setTestResult(response.data);
    } catch (error) {
      setTestResult({
        error: true,
        message: error.response?.data?.message || error.message || 'Erro ao executar teste',
        status: error.response?.status || 500
      });
    } finally {
      setTesting(false);
    }
  };

  const copyPath = async (path) => {
    try {
      await navigator.clipboard.writeText(path);
      setClipboard(true);
      toast.success('Caminho copiado para o clipboard');
    } catch (error) {
      toast.error('Erro ao copiar caminho');
    }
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
            <FiGlobe style={{ fontSize: '24px', color: nodeCategoryColor }} />
            {open === 'edit' ? 'Editar Requisição HTTP' : 'Adicionar Requisição HTTP'}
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
        <Box className={classes.methodUrlContainer}>
          <FormControl variant="outlined" size="small" className={classes.methodSelect}>
            <InputLabel>Método</InputLabel>
            <Select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              label="Método"
            >
              {HTTP_METHODS.map(m => (
                <MenuItem key={m} value={m}>{m}</MenuItem>
              ))}
            </Select>
          </FormControl>
            
            <VariableInput
              label="URL"
              value={url}
              onChange={setUrl}
              variables={variables}
              fullWidth
              variant="outlined"
              size="small"
              className={classes.urlField}
            />
            
            <Button
              variant="contained"
              startIcon={<FiPlay style={{ fontSize: '18px' }} />}
              onClick={testRequest}
              disabled={testing || !url.trim()}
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
                  <FiList style={{ fontSize: '16px' }} />
                  Parâmetros
                </Box>
              } 
            />
            <Tab 
              label={
                <Box display="flex" alignItems="center" gap={1}>
                  <FiSettings style={{ fontSize: '16px' }} />
                  Cabeçalhos
                </Box>
              } 
            />
            <Tab 
              label={
                <Box display="flex" alignItems="center" gap={1}>
                  <FiCode style={{ fontSize: '16px' }} />
                  Corpo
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
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0} className={classes.tabPanel}>
          <div className={classes.sectionHeader}>
            <Typography variant="subtitle1" className={classes.sectionTitle} style={{ marginBottom: 0 }}>
              <FiList style={{ fontSize: '18px', color: nodeCategoryColor }} />
              Parâmetros de Query
            </Typography>
            <Button
              size="small"
              startIcon={<FiPlus style={{ fontSize: '16px' }} />}
              onClick={() => addParameter('query')}
              className={classes.addButton}
              style={{
                backgroundColor: darkMode 
                  ? 'rgba(255, 255, 255, 0.06)' 
                  : 'rgba(241, 245, 249, 0.8)',
                color: darkMode ? 'rgba(255, 255, 255, 0.8)' : '#64748b',
                border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = darkMode 
                  ? 'rgba(255, 255, 255, 0.1)' 
                  : 'rgba(241, 245, 249, 1)';
                e.currentTarget.style.borderColor = nodeCategoryColor;
                e.currentTarget.style.color = nodeCategoryColor;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = darkMode 
                  ? 'rgba(255, 255, 255, 0.06)' 
                  : 'rgba(241, 245, 249, 0.8)';
                e.currentTarget.style.borderColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)';
                e.currentTarget.style.color = darkMode ? 'rgba(255, 255, 255, 0.8)' : '#64748b';
              }}
            >
              Adicionar
            </Button>
          </div>
          
          <div className={classes.parameterContainer}>
            {queryParams.map((param, index) => (
              <div key={index} className={classes.parameterRow}>
                <TextField
                  placeholder="Chave"
                  value={param.key}
                  onChange={(e) => updateParameter('query', index, 'key', e.target.value)}
                  size="small"
                  variant="outlined"
                  className={classes.parameterField}
                />
                <VariableInput
                  placeholder="Valor"
                  value={param.value}
                  onChange={(value) => updateParameter('query', index, 'value', value)}
                  variables={variables}
                  size="small"
                  variant="outlined"
                  className={classes.parameterField}
                />
                <IconButton
                  size="small"
                  onClick={() => removeParameter('query', index)}
                  className={classes.deleteButton}
                >
                  <FiTrash2 />
                </IconButton>
              </div>
            ))}
            {queryParams.length === 0 && (
              <div className={classes.emptyState}>
                Nenhum parâmetro de query definido
              </div>
            )}
          </div>
        </TabPanel>

        <TabPanel value={tabValue} index={1} className={classes.tabPanel}>
          <div className={classes.sectionHeader}>
            <Typography variant="subtitle1" className={classes.sectionTitle} style={{ marginBottom: 0 }}>
              <FiSettings style={{ fontSize: '18px', color: nodeCategoryColor }} />
              Cabeçalhos HTTP
            </Typography>
            <Button
              size="small"
              startIcon={<FiPlus style={{ fontSize: '16px' }} />}
              onClick={() => addParameter('header')}
              className={classes.addButton}
              style={{
                backgroundColor: darkMode 
                  ? 'rgba(255, 255, 255, 0.06)' 
                  : 'rgba(241, 245, 249, 0.8)',
                color: darkMode ? 'rgba(255, 255, 255, 0.8)' : '#64748b',
                border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = darkMode 
                  ? 'rgba(255, 255, 255, 0.1)' 
                  : 'rgba(241, 245, 249, 1)';
                e.currentTarget.style.borderColor = nodeCategoryColor;
                e.currentTarget.style.color = nodeCategoryColor;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = darkMode 
                  ? 'rgba(255, 255, 255, 0.06)' 
                  : 'rgba(241, 245, 249, 0.8)';
                e.currentTarget.style.borderColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)';
                e.currentTarget.style.color = darkMode ? 'rgba(255, 255, 255, 0.8)' : '#64748b';
              }}
            >
              Adicionar
            </Button>
          </div>
          
          <div className={classes.parameterContainer}>
            {headers.map((header, index) => (
              <div key={index} className={classes.parameterRow}>
                <TextField
                  placeholder="Cabeçalho"
                  value={header.key}
                  onChange={(e) => updateParameter('header', index, 'key', e.target.value)}
                  size="small"
                  variant="outlined"
                  className={classes.parameterField}
                />
                <VariableInput
                  placeholder="Valor"
                  value={header.value}
                  onChange={(value) => updateParameter('header', index, 'value', value)}
                  variables={variables}
                  size="small"
                  variant="outlined"
                  className={classes.parameterField}
                />
                <IconButton
                  size="small"
                  onClick={() => removeParameter('header', index)}
                  className={classes.deleteButton}
                >
                  <FiTrash2 />
                </IconButton>
              </div>
            ))}
            {headers.length === 0 && (
              <div className={classes.emptyState}>
                Nenhum cabeçalho definido
              </div>
            )}
          </div>
        </TabPanel>

        <TabPanel value={tabValue} index={2} className={classes.tabPanel}>
          <Typography 
            variant="subtitle1" 
            className={classes.sectionTitle}
            style={{ marginBottom: '16px' }}
          >
            <FiCode style={{ fontSize: '18px', color: nodeCategoryColor }} />
            Corpo da Requisição (JSON)
          </Typography>
          
          <div className={classes.bodyContainer}>
            <TextField
              value={body}
              onChange={(e) => handleBodyChange(e.target.value)}
              multiline
              rows={8}
              fullWidth
              variant="outlined"
              placeholder="Digite o JSON aqui..."
              error={!!bodyError}
              helperText={bodyError}
            />
          </div>
          
          {bodyError && (
            <Typography variant="body2" color="error" style={{ marginTop: 8 }}>
              {bodyError}
            </Typography>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={3} className={classes.tabPanel}>
          <FlowBuilderJSONReturnVariableSetter
            variables={variables}
            setVariables={setVariables}
            setters={setters}
            setSetters={setSetters}
            clipboard={clipboard}
            setClipboard={setClipboard}
          />
        </TabPanel>

        {testResult && (
          <Paper className={classes.testResult}>
            <Typography variant="subtitle2" gutterBottom>
              Resultado do Teste:
            </Typography>
            {testResult.error ? (
              <Box>
                <Typography variant="body2" color="error" gutterBottom>
                  Erro: {testResult.message}
                </Typography>
                {testResult.status && (
                  <Typography variant="body2" color="error">
                    Status: {testResult.status}
                  </Typography>
                )}
              </Box>
            ) : (
               <Box>
                 <Typography variant="body2" gutterBottom>
                   Clique em qualquer valor do JSON para copiar seu caminho:
                 </Typography>
                 <InteractiveJsonViewer 
                   data={testResult} 
                   onPathClick={(path) => {
                     // Opcional: fazer algo quando um caminho é clicado
                     console.log('Caminho clicado:', path);
                   }}
                 />
               </Box>
             )}
          </Paper>
        )}
      </DialogContent>
      
      <DialogActions className={classes.dialogActions}>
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
          disabled={!url.trim() || bodyError}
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
          {open === 'edit' ? 'Atualizar' : 'Adicionar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}