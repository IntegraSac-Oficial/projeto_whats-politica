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
  Paper,
  Grid,
  Chip,
  Divider,
} from '@material-ui/core';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import PlayArrowIcon from '@material-ui/icons/PlayArrow';
import CalendarTodayIcon from '@material-ui/icons/CalendarToday';
import { toast } from 'react-toastify';
import api from '../../services/api';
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
      display: 'flex',
      alignItems: 'center',
      gap: theme.spacing(1),
    }
  },
  dialogContent: {
    padding: theme.spacing(3),
    backgroundColor: theme.palette.type === 'dark' ? '#0f0f0f' : '#ffffff',
  },
  configContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.spacing(3),
    marginBottom: theme.spacing(3),
    padding: theme.spacing(2),
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.02)' : '#f8fafc',
    borderRadius: '12px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0'}`,
  },
  operationSelect: {
    '& .MuiOutlinedInput-root': {
      borderRadius: '8px',
      backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.05)' : '#ffffff',
    }
  },
  apiUrlField: {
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
    backgroundColor: '#4CAF50',
    color: 'white',
    '&:hover': {
      backgroundColor: '#388E3C',
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 12px rgba(76, 175, 80, 0.3)',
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
      minHeight: 48,
    }
  },
  parameterContainer: {
    padding: theme.spacing(2),
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.02)' : '#f8fafc',
    borderRadius: '8px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#e2e8f0'}`,
  },
  endpointInfo: {
    padding: theme.spacing(2),
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(76, 175, 80, 0.1)' : '#e8f5e8',
    borderRadius: '8px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(76, 175, 80, 0.3)' : '#4CAF50'}`,
    marginBottom: theme.spacing(2),
  },
  operationChip: {
    marginRight: theme.spacing(1),
    marginBottom: theme.spacing(1),
  },
  responseContainer: {
    maxHeight: '400px',
    overflow: 'auto',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.02)' : '#f8fafc',
    borderRadius: '8px',
    padding: theme.spacing(2),
  }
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
    <Dialog open={open} onClose={close} className={classes.dialog} maxWidth={false}>
      <DialogTitle className={classes.dialogTitle}>
        <CalendarTodayIcon />
        Configurar Node de Agendamento
      </DialogTitle>

      <DialogContent className={classes.dialogContent}>
        {/* Configuração Principal */}
        <Box className={classes.configContainer}>
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="URL da API"
                value={apiUrl}
                onChange={(e) => setApiUrl(e.target.value)}
                variant="outlined"
                className={classes.apiUrlField}
                placeholder="https://agenda4.nowai.com.br/api"
              />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField
                fullWidth
                label="Token da API"
                value={apiToken}
                onChange={(e) => setApiToken(e.target.value)}
                variant="outlined"
                type="password"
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
            startIcon={<PlayArrowIcon />}
          >
            {isLoading ? 'Testando...' : 'Testar Operação'}
          </Button>
        </Box>

        {/* Tabs */}
        <Paper className={classes.tabs}>
          <Tabs
            value={tabValue}
            onChange={(e, newValue) => setTabValue(newValue)}
            indicatorColor="primary"
            textColor="primary"
          >
            <Tab label="Parâmetros" />
            <Tab label="Variáveis de Retorno" />
          </Tabs>
        </Paper>

        {/* Tab Panels */}
        <TabPanel value={tabValue} index={0}>
          <Box className={classes.parameterContainer}>
            <Typography variant="h6" gutterBottom>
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

      <DialogActions style={{ padding: '16px 24px' }}>
        <Button onClick={close} color="default">
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          color="primary"
          variant="contained"
          disabled={!operation || !apiToken}
        >
          Salvar
        </Button>
      </DialogActions>
    </Dialog>
  );
}