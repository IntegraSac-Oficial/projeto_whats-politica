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
  AccordionDetails
} from '@material-ui/core';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { 
  Close, 
  Help, 
  Add, 
  Delete, 
  Settings, 
  Code, 
  PlayArrow,
  ExpandMore,
  Memory
} from '@material-ui/icons';
import { toast } from 'react-toastify';
import api from '../../services/api';
import VariableInput from '../VariableInput';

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
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: theme.spacing(2),
  },
  testResponseContainer: {
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: theme.spacing(1),
    backgroundColor: theme.palette.type === 'dark' ? theme.palette.grey[800] : theme.palette.grey[100],
    maxHeight: 300,
    overflow: 'auto',
    whiteSpace: 'pre-wrap',
    padding: theme.spacing(2),
    fontFamily: 'monospace',
    fontSize: '0.875rem',
  },
  dialogTitle: {
    backgroundColor: theme.palette.type === 'dark' ? '#2c2c2c' : '#f5f5f5',
    borderBottom: `1px solid ${theme.palette.divider}`,
  },
  dialogContent: {
    backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#ffffff',
    padding: 0,
  },
  tabsContainer: {
    borderBottom: `1px solid ${theme.palette.divider}`,
  },
  sectionPaper: {
    padding: theme.spacing(2),
    marginBottom: theme.spacing(2),
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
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
  openai: ['gpt-3.5-turbo', 'gpt-4', 'gpt-4-turbo', 'gpt-4o', 'gpt-4o-mini'],
  anthropic: ['claude-3-opus', 'claude-3-sonnet', 'claude-3-haiku'],
  gemini: ['gemini-1.5-pro', 'gemini-1.5-flash-latest', 'gemini-2.0-flash', 'gemini-pro'],
  groq: ['llama3-8b-8192', 'llama3-70b-8192', 'mixtral-8x7b-32768', 'gemma-7b-it'],
  ollama: ['llama2', 'mistral', 'codellama'],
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
  const [tabValue, setTabValue] = useState(0);
  const [testLoading, setTestLoading] = useState(false);
  const [testResponse, setTestResponse] = useState(null);
  const [testPrompt, setTestPrompt] = useState('Olá! Como você pode me ajudar?');
  
  // Estados do agente
  const [nodeName, setNodeName] = useState('');
  const [model, setModel] = useState('openai');
  const [modelName, setModelName] = useState('gpt-3.5-turbo');
  const [enableMemory, setEnableMemory] = useState(false);
  const [memoryTurnLimit, setMemoryTurnLimit] = useState(10);
  const [memoryContextWindow, setMemoryContextWindow] = useState(4000);
  const [systemPrompt, setSystemPrompt] = useState('Você é um assistente útil e prestativo.');
  const [userPromptTemplate, setUserPromptTemplate] = useState('{{message}}');
  const [temperature, setTemperature] = useState(0.7);
  const [maxTokens, setMaxTokens] = useState(1000);
  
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

  useEffect(() => {
    if (open === 'edit' && data) {
      setNodeName(data.name || '');
      setModel(data.data?.model || 'openai');
      setModelName(data.data?.modelName || 'gpt-3.5-turbo');
      setEnableMemory(data.data?.enableMemory || false);
      setMemoryTurnLimit(data.data?.memoryTurnLimit || 10);
      setMemoryContextWindow(data.data?.memoryContextWindow || 4000);
      setSystemPrompt(data.data?.systemPrompt || 'Você é um assistente útil e prestativo.');
      setUserPromptTemplate(data.data?.userPromptTemplate || '{{message}}');
      setTemperature(data.data?.temperature || 0.7);
      setMaxTokens(data.data?.maxTokens || 1000);
      setOpenaiApiKey(data.data?.openaiApiKey || '');
      setAnthropicApiKey(data.data?.anthropicApiKey || '');
      setGeminiApiKey(data.data?.geminiApiKey || '');
      setGroqApiKey(data.data?.groqApiKey || '');
      setCustomEndpoint(data.data?.customEndpoint || '');
      setTools(data.data?.tools || DEFAULT_TOOLS);
      setSetters(data.data?.setters || []);
    } else if (open === 'create') {
      // Reset para valores padrão
      setNodeName('');
      setModel('openai');
      setModelName('gpt-3.5-turbo');
      setEnableMemory(false);
      setMemoryTurnLimit(10);
      setMemoryContextWindow(4000);
      setSystemPrompt('Você é um assistente útil e prestativo.');
      setUserPromptTemplate('{{message}}');
      setTemperature(0.7);
      setMaxTokens(1000);
      setOpenaiApiKey('');
      setAnthropicApiKey('');
      setGeminiApiKey('');
      setGroqApiKey('');
      setCustomEndpoint('');
      setTools(DEFAULT_TOOLS);
      setSetters([]);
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

  const handleSave = () => {
    if (!nodeName.trim()) {
      toast.error('Nome do nó é obrigatório');
      return;
    }

    const agentData = {
      model,
      modelName,
      enableMemory,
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
    };

    if (open === 'edit') {
      onUpdate({
        ...data,
        name: nodeName,
        data: agentData,
      });
    } else {
      onSave({
        name: nodeName,
        ...agentData,
      });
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
        userPrompt: testPrompt,
        temperature,
        maxTokens,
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
      open={!!open}
      onClose={handleClose}
      maxWidth="lg"
      fullWidth
      aria-labelledby="ia-agent-modal-title"
    >
      <DialogTitle className={classes.dialogTitle}>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box display="flex" alignItems="center">
            <Settings style={{ marginRight: 8 }} />
            {open === 'edit' ? 'Editar Agente IA' : 'Adicionar Agente IA'}
          </Box>
          <IconButton onClick={handleClose} size="small">
            <Close />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent className={classes.dialogContent}>
        <Paper className={classes.sectionPaper}>
          <TextField
            label="Nome do Nó"
            value={nodeName}
            onChange={(e) => setNodeName(e.target.value)}
            fullWidth
            variant="outlined"
            required
            placeholder="Ex: Assistente de Vendas"
          />
        </Paper>

        <div className={classes.tabsContainer}>
          <Tabs
            value={tabValue}
            onChange={handleTabChange}
            indicatorColor="primary"
            textColor="primary"
            variant="scrollable"
            scrollButtons="auto"
          >
            <Tab label="Configuração" icon={<Settings />} />
            <Tab label="Prompts" icon={<Code />} />
            <Tab label="Ferramentas" icon={<Settings />} />
            <Tab label="Variáveis" icon={<Memory />} />
            <Tab label="Teste" icon={<PlayArrow />} />
          </Tabs>
        </div>

        <TabPanel value={tabValue} index={0}>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth variant="outlined" className={classes.formControl}>
                <InputLabel>Provedor</InputLabel>
                <Select
                  value={model}
                  onChange={handleModelChange}
                  label="Provedor"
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
                <InputLabel>Modelo</InputLabel>
                <Select
                  value={modelName}
                  onChange={(e) => setModelName(e.target.value)}
                  label="Modelo"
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
                inputProps={{ min: 1, max: 8000 }}
                className={classes.formControl}
              />
            </Grid>

            <Grid item xs={12}>
              <Accordion>
                <AccordionSummary expandIcon={<ExpandMore />}>
                  <Typography>Configurações de Memória</Typography>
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
                        label="Habilitar Memória de Conversação"
                      />
                    </Grid>
                    {enableMemory && (
                      <>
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
              <TextField
                label="Template do Prompt do Usuário"
                value={userPromptTemplate}
                onChange={(e) => setUserPromptTemplate(e.target.value)}
                fullWidth
                multiline
                rows={3}
                variant="outlined"
                placeholder="{{message}} - Use {{variavel}} para inserir variáveis"
                helperText="Use {{message}} para a mensagem do usuário e {{variavel}} para outras variáveis"
                className={classes.formControl}
              />
            </Grid>
          </Grid>
        </TabPanel>

        <TabPanel value={tabValue} index={2}>
          <Typography variant="h6" gutterBottom>
            Ferramentas Disponíveis
          </Typography>
          {tools.map((tool, index) => (
            <Paper key={tool.name} className={classes.toolItem}>
              <Box display="flex" alignItems="center" justifyContent="space-between">
                <Box>
                  <Typography variant="subtitle1">{tool.name}</Typography>
                  <Typography variant="body2" color="textSecondary">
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
          <Typography variant="h6" gutterBottom>
            Variáveis de Retorno
          </Typography>
          
          <Grid container spacing={2} className={classes.mb2}>
            <Grid item xs={5}>
              <TextField
                label="Nome da Variável"
                value={newVariableName}
                onChange={(e) => setNewVariableName(e.target.value)}
                fullWidth
                variant="outlined"
                placeholder="resposta_ia"
              />
            </Grid>
            <Grid item xs={5}>
              <TextField
                label="Caminho JSON"
                value={newVariablePath}
                onChange={(e) => setNewVariablePath(e.target.value)}
                fullWidth
                variant="outlined"
                placeholder="response.content"
              />
            </Grid>
            <Grid item xs={2}>
              <Button
                onClick={handleAddVariable}
                variant="contained"
                color="primary"
                startIcon={<Add />}
                fullWidth
                style={{ height: '56px' }}
              >
                Adicionar
              </Button>
            </Grid>
          </Grid>

          {setters.length > 0 && (
            <div className={classes.chipContainer}>
              {setters.map((setter, index) => (
                <Chip
                  key={index}
                  label={`${setter.key}: ${setter.path}`}
                  onDelete={() => handleRemoveVariable(index)}
                  color="primary"
                  className={classes.chip}
                />
              ))}
            </div>
          )}
        </TabPanel>

        <TabPanel value={tabValue} index={4}>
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
                startIcon={<PlayArrow />}
                disabled={testLoading || !testPrompt.trim()}
                fullWidth
              >
                {testLoading ? 'Testando...' : 'Testar Agente'}
              </Button>
            </Grid>
            {testResponse && (
              <Grid item xs={12}>
                <Typography variant="h6" gutterBottom>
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

      <DialogActions style={{ padding: 16 }}>
        <Button onClick={handleClose} color="default">
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          color="primary"
          variant="contained"
          startIcon={<Settings />}
        >
          {open === 'edit' ? 'Atualizar' : 'Salvar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}