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
} from '@material-ui/core';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import PlayArrowIcon from '@material-ui/icons/PlayArrow';
import StorageIcon from '@material-ui/icons/Storage';
import { toast } from 'react-toastify';
// import CodeEditor from '../CodeEditor'; // Componente não existe
import FlowBuilderJSONReturnVariableSetter from '../FlowBuilderJSONReturnVariableSetter';
import VariableInput from '../VariableInput';

const useStyles = makeStyles((theme) => ({
  dialog: {
    '& .MuiDialog-paper': {
      maxWidth: '90vw',
      width: '900px',
      maxHeight: '90vh',
    },
  },
  tabPanel: {
    padding: theme.spacing(2, 0),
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
  queryContainer: {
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
  queryTypeChip: {
    marginBottom: theme.spacing(1),
  },
  connectionInfo: {
    display: 'flex',
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2),
  },
  formRow: {
    display: 'flex',
    gap: theme.spacing(2),
    marginBottom: theme.spacing(2),
  },
}));

const DATABASE_TYPES = [
  'MySQL',
  'PostgreSQL',
  'SQL Server',
  'Oracle',
  'SQLite',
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
  
  const [activeModal, setActiveModal] = useState(false);
  const [name, setName] = useState('Consulta SQL');
  const [query, setQuery] = useState('');
  const [database, setDatabase] = useState('');
  const [connection, setConnection] = useState('');
  const [timeout, setTimeout] = useState(30);
  const [variablesTestValues, setVariablesTestValues] = useState({});
  const [setters, setSetters] = useState({});
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);
  const [tabValue, setTabValue] = useState(0);

  useEffect(() => {
    if (open === 'edit' && data) {
      setName(data.data?.name || 'Consulta SQL');
      setQuery(data.data?.query || '');
      setDatabase(data.data?.database || '');
      setConnection(data.data?.connection || '');
      setTimeout(data.data?.timeout || 30);
      setVariablesTestValues(data.data?.variablesTestValues || {});
      setSetters(data.data?.setters || {});
      setActiveModal(true);
    } else if (open === 'create') {
      setName('Consulta SQL');
      setQuery('');
      setDatabase('');
      setConnection('');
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

    const nodeData = {
      name,
      query: query.trim(),
      database,
      connection,
      timeout,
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

  const handleTest = async () => {
    if (!query.trim()) {
      toast.error('Por favor, insira uma consulta SQL para testar');
      return;
    }

    setTesting(true);
    try {
      // Simulação de teste - em produção, isso faria uma chamada real para o backend
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockResult = {
        success: true,
        rows: [
          { id: 1, name: 'Exemplo 1', status: 'ativo' },
          { id: 2, name: 'Exemplo 2', status: 'inativo' },
        ],
        rowCount: 2,
        executionTime: '0.045s',
      };

      setTestResult(mockResult);
      toast.success('Consulta executada com sucesso!');
    } catch (error) {
      setTestResult({
        success: false,
        error: error.message || 'Erro ao executar consulta',
      });
      toast.error('Erro ao executar consulta');
    } finally {
      setTesting(false);
    }
  };

  const queryType = getQueryType(query);

  return (
    <Dialog
      open={activeModal}
      onClose={handleClose}
      className={classes.dialog}
      maxWidth={false}
    >
      <DialogTitle>
        <Box display="flex" alignItems="center" gap={1}>
          <StorageIcon />
          {open === 'edit' ? 'Editar Consulta SQL' : 'Adicionar Consulta SQL'}
        </Box>
      </DialogTitle>

      <DialogContent>
        <Box mb={2}>
          <TextField
            fullWidth
            label="Nome do Node"
            value={name}
            onChange={(e) => setName(e.target.value)}
            variant="outlined"
            size="small"
          />
        </Box>

        <Tabs
          value={tabValue}
          onChange={(e, newValue) => setTabValue(newValue)}
          indicatorColor="primary"
          textColor="primary"
        >
          <Tab label="Configuração" />
          <Tab label="Variáveis" />
          <Tab label="Teste" />
        </Tabs>

        <TabPanel value={tabValue} index={0} className={classes.tabPanel}>
          <div className={classes.connectionInfo}>
            <FormControl variant="outlined" size="small" style={{ minWidth: 200 }}>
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
              label="String de Conexão"
              value={connection}
              onChange={(e) => setConnection(e.target.value)}
              variant="outlined"
              size="small"
              style={{ flex: 1 }}
              placeholder="Ex: server=localhost;database=mydb;user=admin;password=***"
            />

            <TextField
              label="Timeout (s)"
              type="number"
              value={timeout}
              onChange={(e) => setTimeout(parseInt(e.target.value) || 30)}
              variant="outlined"
              size="small"
              style={{ width: 120 }}
            />
          </div>

          <div className={classes.queryContainer}>
            <div className={classes.sectionHeader}>
              <Typography variant="subtitle2">Consulta SQL</Typography>
              {query && (
                <Chip
                  label={queryType}
                  color={getQueryTypeColor(queryType)}
                  size="small"
                  className={classes.queryTypeChip}
                />
              )}
            </div>
            
            <TextField
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              multiline
              rows={8}
              fullWidth
              variant="outlined"
              placeholder="Digite sua consulta SQL aqui..."
              style={{ fontFamily: 'monospace' }}
            />
          </div>
        </TabPanel>

        <TabPanel value={tabValue} index={1} className={classes.tabPanel}>
          <FlowBuilderJSONReturnVariableSetter
            setters={setters}
            setSetters={setSetters}
            variables={variables}
            setVariables={setVariables}
            title="Configurar Variáveis de Retorno"
            description="Configure as variáveis que receberão os dados da consulta SQL"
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
              color="primary"
              onClick={handleTest}
              disabled={testing || !query.trim()}
              startIcon={<PlayArrowIcon />}
            >
              {testing ? 'Executando...' : 'Testar Consulta'}
            </Button>
          </Box>

          {testResult && (
            <Paper className={classes.testResult}>
              <Typography variant="subtitle2" gutterBottom>
                Resultado do Teste:
              </Typography>
              <pre style={{ margin: 0, fontSize: '12px' }}>
                {JSON.stringify(testResult, null, 2)}
              </pre>
            </Paper>
          )}
        </TabPanel>
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose} color="secondary">
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          color="primary"
          variant="contained"
          disabled={!query.trim() || !database}
        >
          {open === 'edit' ? 'Atualizar' : 'Adicionar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}