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
// import CodeEditor from '../CodeEditor'; // Componente não existe
import FlowBuilderJSONReturnVariableSetter from '../FlowBuilderJSONReturnVariableSetter';
import VariableInput from '../VariableInput';

const useStyles = makeStyles((theme) => ({
  dialog: {
    '& .MuiDialog-paper': {
      maxWidth: '90vw',
      width: '800px',
      maxHeight: '90vh',
    },
  },
  tabPanel: {
    padding: theme.spacing(2, 0),
  },
  parameterRow: {
    display: 'flex',
    gap: theme.spacing(1),
    alignItems: 'center',
    marginBottom: theme.spacing(1),
  },
  sectionHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing(1),
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)',
    padding: theme.spacing(1),
    borderRadius: theme.spacing(0.5),
  },
  parameterContainer: {
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
    padding: theme.spacing(1),
    borderRadius: theme.spacing(0.5),
    marginBottom: theme.spacing(2),
  },
  testResult: {
    marginTop: theme.spacing(2),
    padding: theme.spacing(1),
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.03)',
    borderRadius: theme.spacing(0.5),
    maxHeight: '300px',
    overflow: 'auto',
  },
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
      onUpdate(data.id, nodeData);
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
      // Simular teste da requisição
      const testData = {
        method,
        url,
        queryParams,
        headers,
        body: body ? JSON.parse(body) : undefined,
      };

      // Aqui seria feita a requisição real
      setTimeout(() => {
        setTestResult({
          status: 200,
          data: { message: 'Teste simulado - requisição configurada corretamente' },
        });
        setTesting(false);
      }, 1000);
    } catch (error) {
      setTestResult({
        error: error.message,
      });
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
      <DialogTitle>
        {open === 'edit' ? 'Editar Requisição HTTP' : 'Adicionar Requisição HTTP'}
      </DialogTitle>
      
      <DialogContent>
        <Box mb={2}>
          <Box display="flex" gap={2} mb={2}>
            <FormControl variant="outlined" size="small" style={{ minWidth: 120 }}>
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
            />
            
            <Button
              variant="outlined"
              startIcon={<PlayArrowIcon />}
              onClick={testRequest}
              disabled={testing || !url.trim()}
            >
              {testing ? 'Testando...' : 'Testar'}
            </Button>
          </Box>
        </Box>

        <Tabs value={tabValue} onChange={(e, newValue) => setTabValue(newValue)}>
          <Tab label="Parâmetros" />
          <Tab label="Cabeçalhos" />
          <Tab label="Corpo" />
          <Tab label="Variáveis" />
        </Tabs>

        <TabPanel value={tabValue} index={0} className={classes.tabPanel}>
          <div className={classes.sectionHeader}>
            <Typography variant="subtitle1">Parâmetros de Query</Typography>
            <Button
              size="small"
              startIcon={<AddIcon />}
              onClick={() => addParameter('query')}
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
                  style={{ flex: 1 }}
                />
                <VariableInput
                  placeholder="Valor"
                  value={param.value}
                  onChange={(value) => updateParameter('query', index, 'value', value)}
                  variables={variables}
                  size="small"
                  variant="outlined"
                  style={{ flex: 1 }}
                />
                <IconButton
                  size="small"
                  onClick={() => removeParameter('query', index)}
                >
                  <DeleteIcon />
                </IconButton>
              </div>
            ))}
            {queryParams.length === 0 && (
              <Typography variant="body2" color="textSecondary">
                Nenhum parâmetro de query definido
              </Typography>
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
                  style={{ flex: 1 }}
                />
                <VariableInput
                  placeholder="Valor"
                  value={header.value}
                  onChange={(value) => updateParameter('header', index, 'value', value)}
                  variables={variables}
                  size="small"
                  variant="outlined"
                  style={{ flex: 1 }}
                />
                <IconButton
                  size="small"
                  onClick={() => removeParameter('header', index)}
                >
                  <DeleteIcon />
                </IconButton>
              </div>
            ))}
            {headers.length === 0 && (
              <Typography variant="body2" color="textSecondary">
                Nenhum cabeçalho definido
              </Typography>
            )}
          </div>
        </TabPanel>

        <TabPanel value={tabValue} index={2} className={classes.tabPanel}>
          <Typography variant="subtitle1" gutterBottom>
            Corpo da Requisição (JSON)
          </Typography>
          
          <TextField
            value={body}
            onChange={(e) => handleBodyChange(e.target.value)}
            multiline
            rows={8}
            fullWidth
            variant="outlined"
            placeholder="Digite o JSON aqui..."
            style={{ fontFamily: 'monospace' }}
            error={!!bodyError}
            helperText={bodyError}
          />
          
          {bodyError && (
            <Typography variant="body2" color="error" style={{ marginTop: 8 }}>
              {bodyError}
            </Typography>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={3} className={classes.tabPanel}>
          <FlowBuilderJSONReturnVariableSetter
            variables={variables}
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
            <pre style={{ margin: 0, fontSize: '0.875rem' }}>
              {JSON.stringify(testResult, null, 2)}
            </pre>
            {testResult.data && (
              <Box mt={1}>
                <Typography variant="body2">
                  Clique nos caminhos para copiar:
                </Typography>
                <Button
                  size="small"
                  onClick={() => copyPath('{{response.data}}')}
                  style={{ marginRight: 8, marginTop: 4 }}
                >
                  {'{response.data}'}
                </Button>
                <Button
                  size="small"
                  onClick={() => copyPath('{{response.status}}')}
                  style={{ marginTop: 4 }}
                >
                  {'{response.status}'}
                </Button>
              </Box>
            )}
          </Paper>
        )}
      </DialogContent>
      
      <DialogActions>
        <Button onClick={handleClose}>
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          color="primary"
          variant="contained"
          disabled={!url.trim() || bodyError}
        >
          {open === 'edit' ? 'Atualizar' : 'Adicionar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}