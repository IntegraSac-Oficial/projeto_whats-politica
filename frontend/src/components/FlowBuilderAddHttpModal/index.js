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
import DeleteIcon from '@material-ui/icons/Delete';
import AddIcon from '@material-ui/icons/Add';
import PlayArrowIcon from '@material-ui/icons/PlayArrow';
import { toast } from 'react-toastify';
import api from '../../services/api';
// import CodeEditor from '../CodeEditor'; // Componente não existe
import FlowBuilderJSONReturnVariableSetter from '../FlowBuilderJSONReturnVariableSetter';
import VariableInput from '../VariableInput';
import InteractiveJsonViewer from '../InteractiveJsonViewer';

const useStyles = makeStyles((theme) => ({
  dialog: {
    '& .MuiDialog-paper': {
      maxWidth: '95vw',
      width: '900px',
      maxHeight: '95vh',
      borderRadius: '16px',
      boxShadow: '0 24px 48px rgba(0, 0, 0, 0.15)',
    },
  },
  dialogTitle: {
    backgroundColor: theme.palette.type === 'dark' ? '#1a1a1a' : '#f8fafc',
    borderBottom: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'}`,
    padding: theme.spacing(3),
    '& .MuiTypography-h6': {
      fontWeight: 600,
      fontSize: '1.25rem',
      color: theme.palette.type === 'dark' ? '#ffffff' : '#1e293b',
    }
  },
  dialogContent: {
    padding: theme.spacing(3),
    backgroundColor: theme.palette.type === 'dark' ? '#0f0f0f' : '#ffffff',
  },
  methodUrlContainer: {
    display: 'flex',
    gap: theme.spacing(2),
    marginBottom: theme.spacing(3),
    padding: theme.spacing(2),
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.02)' : '#f8fafc',
    borderRadius: '12px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0'}`,
  },
  methodSelect: {
    minWidth: 120,
    '& .MuiOutlinedInput-root': {
      borderRadius: '8px',
      backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#ffffff',
    }
  },
  urlField: {
    flex: 1,
    '& .MuiOutlinedInput-root': {
      borderRadius: '8px',
      backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#ffffff',
    }
  },
  testButton: {
    borderRadius: '8px',
    textTransform: 'none',
    fontWeight: 600,
    padding: theme.spacing(1, 2),
    backgroundColor: '#10b981',
    color: 'white',
    '&:hover': {
      backgroundColor: '#059669',
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
    },
    '&:disabled': {
      backgroundColor: '#9ca3af',
      color: 'white',
    }
  },
  tabs: {
    marginBottom: theme.spacing(3),
    '& .MuiTabs-root': {
      borderBottom: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0'}`,
    },
    '& .MuiTab-root': {
      textTransform: 'none',
      fontWeight: 500,
      fontSize: '0.95rem',
      minHeight: 48,
      color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
      '&.Mui-selected': {
        color: theme.palette.type === 'dark' ? '#3b82f6' : '#2563eb',
        fontWeight: 600,
      }
    },
    '& .MuiTabs-indicator': {
      backgroundColor: theme.palette.type === 'dark' ? '#3b82f6' : '#2563eb',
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
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(59, 130, 246, 0.08)' : 'rgba(37, 99, 235, 0.05)',
    borderRadius: '10px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(59, 130, 246, 0.2)' : 'rgba(37, 99, 235, 0.1)'}`,
    '& .MuiTypography-root': {
      fontWeight: 600,
      color: theme.palette.type === 'dark' ? '#60a5fa' : '#2563eb',
    }
  },
  addButton: {
    textTransform: 'none',
    borderRadius: '8px',
    fontWeight: 500,
    padding: theme.spacing(0.5, 1.5),
    backgroundColor: theme.palette.type === 'dark' ? '#3b82f6' : '#2563eb',
    color: 'white',
    '&:hover': {
      backgroundColor: theme.palette.type === 'dark' ? '#2563eb' : '#1d4ed8',
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)',
    }
  },
  parameterContainer: {
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.02)' : '#f8fafc',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0'}`,
    borderRadius: '12px',
    padding: theme.spacing(2),
    marginBottom: theme.spacing(2),
  },
  parameterRow: {
    display: 'flex',
    gap: theme.spacing(1.5),
    alignItems: 'center',
    marginBottom: theme.spacing(1.5),
    padding: theme.spacing(1),
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.02)' : '#ffffff',
    borderRadius: '8px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#f1f5f9'}`,
    '&:last-child': {
      marginBottom: 0,
    }
  },
  parameterField: {
    flex: 1,
    '& .MuiOutlinedInput-root': {
      borderRadius: '6px',
      '& fieldset': {
        borderColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : '#e2e8f0',
      },
      '&:hover fieldset': {
        borderColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.2)' : '#cbd5e1',
      }
    }
  },
  deleteButton: {
    color: '#ef4444',
    padding: theme.spacing(0.5),
    '&:hover': {
      backgroundColor: 'rgba(239, 68, 68, 0.1)',
      transform: 'scale(1.1)',
    }
  },
  bodyContainer: {
    '& .MuiTextField-root': {
      '& .MuiOutlinedInput-root': {
        borderRadius: '12px',
        fontFamily: '"Fira Code", "Monaco", "Consolas", monospace',
        fontSize: '0.875rem',
        backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.02)' : '#f8fafc',
        '& fieldset': {
          borderColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : '#e2e8f0',
        }
      }
    }
  },
  testResult: {
    marginTop: theme.spacing(3),
    padding: theme.spacing(2),
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(16, 185, 129, 0.08)' : 'rgba(16, 185, 129, 0.05)',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(16, 185, 129, 0.2)' : 'rgba(16, 185, 129, 0.15)'}`,
    borderRadius: '12px',
    maxHeight: '300px',
    overflow: 'auto',
    '& pre': {
      fontFamily: '"Fira Code", "Monaco", "Consolas", monospace',
      fontSize: '0.875rem',
      lineHeight: 1.5,
    }
  },
  dialogActions: {
    padding: theme.spacing(2, 3),
    backgroundColor: theme.palette.type === 'dark' ? '#1a1a1a' : '#f8fafc',
    borderTop: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.08)'}`,
    gap: theme.spacing(1),
  },
  cancelButton: {
    textTransform: 'none',
    borderRadius: '8px',
    fontWeight: 500,
    padding: theme.spacing(1, 2),
    color: theme.palette.type === 'dark' ? '#9ca3af' : '#64748b',
    borderColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.2)' : '#cbd5e1',
    '&:hover': {
      borderColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.3)' : '#94a3b8',
      backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.02)',
    }
  },
  saveButton: {
    textTransform: 'none',
    borderRadius: '8px',
    fontWeight: 600,
    padding: theme.spacing(1, 2),
    backgroundColor: '#2563eb',
    '&:hover': {
      backgroundColor: '#1d4ed8',
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)',
    },
    '&:disabled': {
      backgroundColor: '#9ca3af',
    }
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
      className={classes.dialog}
      maxWidth={false}
    >
      <DialogTitle className={classes.dialogTitle}>
        {open === 'edit' ? 'Editar Requisição HTTP' : 'Adicionar Requisição HTTP'}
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
              startIcon={<PlayArrowIcon />}
              onClick={testRequest}
              disabled={testing || !url.trim()}
              className={classes.testButton}
            >
              {testing ? 'Testando...' : 'Testar'}
            </Button>
          </Box>

        <Box className={classes.tabs}>
          <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)}>
            <Tab label="Parâmetros" />
            <Tab label="Cabeçalhos" />
            <Tab label="Corpo" />
            <Tab label="Variáveis" />
          </Tabs>
        </Box>

        <TabPanel value={tabValue} index={0} className={classes.tabPanel}>
          <div className={classes.sectionHeader}>
            <Typography variant="subtitle1">Parâmetros de Query</Typography>
            <Button
              size="small"
              startIcon={<AddIcon />}
              onClick={() => addParameter('query')}
              className={classes.addButton}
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
                  <DeleteIcon />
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
            <Typography variant="subtitle1">Cabeçalhos HTTP</Typography>
            <Button
              size="small"
              startIcon={<AddIcon />}
              onClick={() => addParameter('header')}
              className={classes.addButton}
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
                  <DeleteIcon />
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
          <div className={classes.sectionHeader}>
            <Typography variant="subtitle1">Corpo da Requisição (JSON)</Typography>
          </div>
          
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
          className={classes.cancelButton}
        >
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          color="primary"
          variant="contained"
          disabled={!url.trim() || bodyError}
          className={classes.saveButton}
        >
          {open === 'edit' ? 'Atualizar' : 'Adicionar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}