import React, { useState, useEffect, memo } from 'react';
import {
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Select,
  Tab,
  Tabs,
  TextField,
  Typography,
  Box,
  CircularProgress,
} from '@mui/material';
import { Close, Add, Delete } from '@mui/icons-material';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import api from '../../services/api';
import { toast } from 'react-toastify';
import VariableInput from '../VariableInput';

const useStyles = makeStyles((theme) => ({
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
  sectionTitle: {
    fontWeight: 'bold',
    marginBottom: theme.spacing(2),
    color: theme.palette.primary.main,
  },
  outputItem: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1),
    marginBottom: theme.spacing(1),
    padding: theme.spacing(1),
    border: `1px solid ${theme.palette.divider}`,
    borderRadius: theme.shape.borderRadius,
    backgroundColor: theme.palette.background.paper,
  },
  testSection: {
    marginTop: theme.spacing(2),
    padding: theme.spacing(2),
    backgroundColor: theme.palette.grey[50],
    borderRadius: theme.shape.borderRadius,
  },
  chipContainer: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: theme.spacing(1),
    marginTop: theme.spacing(1),
  },
  chip: {
    cursor: 'pointer',
  },
  mb2: {
    marginBottom: theme.spacing(2),
  },
}));

const MODEL_OPTIONS = {
  openai: ['gpt-4o', 'gpt-4o-mini', 'gpt-4-turbo', 'gpt-3.5-turbo'],
  anthropic: ['claude-3-5-sonnet-20241022', 'claude-3-5-haiku-20241022', 'claude-3-opus-20240229'],
  gemini: ['gemini-2.5-pro', 'gemini-2.0-flash', 'gemini-2.0-pro', 'gemini-1.5-pro', 'gemini-1.5-flash', 'gemini-1.0-pro'],
  groq: ['llama-3.1-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768'],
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
const OutputItem = memo(({ output, onOutputChange, onRemoveOutput, canRemove, classes }) => (
  <div className={classes.outputItem}>
    <TextField
      label="Valor"
      value={output.value}
      onChange={(e) => onOutputChange(output.id, 'value', e.target.value)}
      variant="outlined"
      size="small"
      style={{ flex: 1 }}
    />
    <TextField
      label="Label"
      value={output.label}
      onChange={(e) => onOutputChange(output.id, 'label', e.target.value)}
      variant="outlined"
      size="small"
      style={{ flex: 1 }}
    />
    {canRemove && (
      <IconButton
        onClick={() => onRemoveOutput(output.id)}
        size="small"
        color="secondary"
      >
        <Delete />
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
  const [tabValue, setTabValue] = useState(0);
  const [testLoading, setTestLoading] = useState(false);
  const [testResponse, setTestResponse] = useState(null);
  const [testPrompt, setTestPrompt] = useState('Preciso falar com o departamento financeiro sobre uma cobrança');
  
  const [model, setModel] = useState(data?.data?.model || 'openai');
  const [modelName, setModelName] = useState(data?.data?.modelName || 'gpt-4o-mini');
  const [systemPrompt, setSystemPrompt] = useState(
    data?.data?.systemPrompt || `Você é um classificador de mensagens. Classifique a mensagem do usuário em uma das categorias: vendas, suporte ou financeiro.

REGRAS DE CLASSIFICAÇÃO:
- vendas: produtos, preços, compras, orçamentos, demonstrações, catálogos, novos produtos
- suporte: problemas, bugs, dúvidas de uso, configurações, ajuda, login, sistema
- financeiro: cobranças, faturas, reembolsos, valores, departamento financeiro

EXEMPLOS:
- "Gostaria de conhecer os novos produtos" → vendas
- "Estou com problemas para acessar minha conta" → suporte
- "Preciso falar sobre uma cobrança" → financeiro

Responda apenas com: vendas, suporte ou financeiro. Não adicione explicações ou texto extra.`
  );
  const [userPromptTemplate, setUserPromptTemplate] = useState(
    data?.data?.userPromptTemplate || 'Mensagem do usuário: {{mensagem_usuario}}'
  );
  const [temperature, setTemperature] = useState(data?.data?.temperature || 0.1);
  const [maxTokens, setMaxTokens] = useState(data?.data?.maxTokens || 50);
  
  // API Keys
  const [openaiApiKey, setOpenaiApiKey] = useState(data?.data?.openaiApiKey || '');
  const [anthropicApiKey, setAnthropicApiKey] = useState(data?.data?.anthropicApiKey || '');
  const [geminiApiKey, setGeminiApiKey] = useState(data?.data?.geminiApiKey || '');
  const [groqApiKey, setGroqApiKey] = useState(data?.data?.groqApiKey || '');
  const [customEndpoint, setCustomEndpoint] = useState(data?.data?.customEndpoint || '');
  const [customHeaders, setCustomHeaders] = useState(data?.data?.customHeaders || '');
  const [apiKey, setApiKey] = useState(data?.data?.apiKey || '');
  
  // Outputs
  const [outputs, setOutputs] = useState(() => {
    if (data?.data?.outputs) {
      return data.data.outputs;
    }
    return [
      { id: '1', label: 'Vendas', value: 'vendas' },
      { id: '2', label: 'Suporte', value: 'suporte' },
      { id: '3', label: 'Financeiro', value: 'financeiro' },
    ];
  });
  
  const [newOutputLabel, setNewOutputLabel] = useState('');
  const [newOutputValue, setNewOutputValue] = useState('');
  
  const [variablesTestValues, setVariablesTestValues] = useState(
    data?.data?.variablesTestValues || {}
  );

  // Garantir que a variável mensagem_usuario sempre exista
  useEffect(() => {
    if (open !== null) {
      setVariables(prev => ({
        ...prev,
        mensagem_usuario: prev.mensagem_usuario || 'Mensagem do usuário'
      }));
    }
    
    // Garantir que a variável tenha um valor de teste padrão
    if (open !== null) {
      setVariablesTestValues(prev => ({
        ...prev,
        mensagem_usuario: prev.mensagem_usuario || testPrompt
      }));
    }
  }, [open, setVariables, testPrompt]);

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
    };

    if (open === 'edit') {
      onUpdate({
        ...data,
        data: nodeData,
      });
      setTimeout(() => {
        close(null);
      }, 100);
    } else {
      onSave(nodeData);
      close(null);
    }
  };

  const handleClose = () => {
    close(null);
  };

  const handleTabChange = (event, newValue) => {
    setTabValue(newValue);
  };

  return (
    <Dialog
      open={open !== null}
      onClose={handleClose}
      maxWidth="md"
      fullWidth
    >
      <DialogTitle>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {open === 'edit' ? 'Editar Classificador IA' : 'Adicionar Classificador IA'}
          <IconButton onClick={handleClose}>
            <Close />
          </IconButton>
        </div>
      </DialogTitle>
      
      <DialogContent>
        <Tabs value={tabValue} onChange={handleTabChange}>
          <Tab label="Configuração" />
          <Tab label="Teste" />
        </Tabs>

        <TabPanel value={tabValue} index={0} className={classes.tabPanel}>
          <Grid container spacing={2}>
            <Grid item xs={12} md={6}>
              <FormControl fullWidth variant="outlined" margin="normal">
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
              <FormControl fullWidth variant="outlined" margin="normal">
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

            <Grid item xs={12} md={6}>
              <TextField
                label="Temperatura"
                type="number"
                value={temperature}
                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                fullWidth
                variant="outlined"
                margin="normal"
                inputProps={{ min: 0, max: 2, step: 0.1 }}
                helperText="0 = mais determinístico, 2 = mais criativo"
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
                margin="normal"
                inputProps={{ min: 1, max: 4000 }}
              />
            </Grid>

            <Grid item xs={12}>
              <TextField
                label="Prompt do Sistema"
                value={systemPrompt}
                onChange={(e) => setSystemPrompt(e.target.value)}
                fullWidth
                multiline
                rows={8}
                variant="outlined"
                margin="normal"
                helperText="Instruções para o classificador sobre como categorizar as mensagens"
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
                rows={2}
                variant="outlined"
                margin="normal"
                helperText="Template para formatar a mensagem do usuário. Use {{mensagem_usuario}} para inserir a mensagem"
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
                  margin="normal"
                  type="password"
                  helperText="Deixe em branco para usar a chave padrão"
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
                  margin="normal"
                  type="password"
                  helperText="Deixe em branco para usar a chave padrão"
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
                  margin="normal"
                  type="password"
                  helperText="Deixe em branco para usar a chave padrão"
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
                  margin="normal"
                  type="password"
                  helperText="Deixe em branco para usar a chave padrão"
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
                    margin="normal"
                    helperText="URL do endpoint da API personalizada"
                  />
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    label="API Key"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    fullWidth
                    variant="outlined"
                    margin="normal"
                    type="password"
                  />
                </Grid>
              </>
            )}

            <Grid item xs={12}>
              <Typography variant="h6" className={classes.sectionTitle}>
                Saídas do Classificador
              </Typography>
              <Typography variant="body2" color="textSecondary" className={classes.mb2}>
                Configure as possíveis classificações que o modelo pode retornar
              </Typography>

              <Box display="flex" gap={1} marginBottom={2}>
                <TextField
                  label="Valor"
                  value={newOutputValue}
                  onChange={(e) => setNewOutputValue(e.target.value)}
                  fullWidth
                  variant="outlined"
                  size="small"
                  helperText="Valor que a IA deve retornar"
                />

                <TextField
                  label="Label"
                  value={newOutputLabel}
                  onChange={(e) => setNewOutputLabel(e.target.value)}
                  fullWidth
                  variant="outlined"
                  size="small"
                  helperText="Nome exibido no nó"
                />

                <Button
                  onClick={handleAddOutput}
                  variant="contained"
                  startIcon={<Add />}
                  disabled={!newOutputValue.trim() || !newOutputLabel.trim()}
                  fullWidth
                >
                  Adicionar
                </Button>
              </Box>

              <Typography variant="subtitle2" className={classes.mb2}>
                Saídas Configuradas
              </Typography>
              
              {outputs.length === 0 && (
                <Typography variant="body2" color="textSecondary">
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
                />
              ))}
            </Grid>
          </Grid>
        </TabPanel>

        <TabPanel value={tabValue} index={1} className={classes.tabPanel}>
          <div className={classes.testSection}>
            <Typography variant="h6" className={classes.sectionTitle}>
              Testar Classificador
            </Typography>

            <Typography variant="subtitle2" className={classes.mb2}>
              Exemplos de teste
            </Typography>
            <div className={classes.chipContainer}>
              <Chip
                label="Vendas"
                className={classes.chip}
                size="small"
                variant="outlined"
                onClick={() => setTestPrompt('Gostaria de conhecer os novos produtos da empresa')}
              />
              <Chip
                label="Suporte"
                className={classes.chip}
                size="small"
                variant="outlined"
                onClick={() => setTestPrompt('Estou com problemas para acessar minha conta')}
              />
              <Chip
                label="Financeiro"
                className={classes.chip}
                size="small"
                variant="outlined"
                onClick={() => setTestPrompt('Preciso falar sobre uma cobrança indevida na minha fatura')}
              />
            </div>

            <TextField
              label="Mensagem de Teste"
              value={testPrompt}
              onChange={(e) => setTestPrompt(e.target.value)}
              fullWidth
              multiline
              rows={3}
              variant="outlined"
              margin="normal"
              helperText="Digite uma mensagem para testar o classificador ou use os exemplos acima"
            />

            <Box display="flex" justifyContent="center" marginTop={2}>
              <div className={classes.btnWrapper}>
                <Button
                  onClick={testClassifier}
                  variant="contained"
                  color="primary"
                  disabled={testLoading || !testPrompt.trim()}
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
                <Typography variant="subtitle2" className={classes.mb2}>
                  Resultado
                </Typography>
                <TextField
                  label="Classificação"
                  value={testResponse.classification}
                  fullWidth
                  multiline
                  rows={2}
                  variant="outlined"
                  margin="normal"
                  InputProps={{
                    readOnly: true,
                  }}
                />
                {testResponse.selectedOutput && (
                  <Typography variant="body2" color="textSecondary">
                    Saída selecionada: {testResponse.selectedOutput.label} ({testResponse.selectedOutput.value})
                  </Typography>
                )}
              </Box>
            )}
          </div>
        </TabPanel>
      </DialogContent>

      <DialogActions>
        <Button onClick={handleClose}>
          Cancelar
        </Button>
        <Button onClick={handleSave} variant="contained" color="primary">
          {open === 'edit' ? 'Atualizar' : 'Salvar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}