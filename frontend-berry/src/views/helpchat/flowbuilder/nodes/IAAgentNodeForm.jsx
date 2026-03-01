import { useState, useEffect, useRef } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Chip from '@mui/material/Chip';
import Divider from '@mui/material/Divider';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import CircularProgress from '@mui/material/CircularProgress';
import Slider from '@mui/material/Slider';
import Menu from '@mui/material/Menu';
import InputAdornment from '@mui/material/InputAdornment';
import Tooltip from '@mui/material/Tooltip';

// icons
import { 
  IconRobot, 
  IconTrash, 
  IconPlus, 
  IconPlayerPlay,
  IconCode,
  IconList
} from '@tabler/icons-react';

// project imports
import SubCard from 'ui-component/cards/SubCard';
import api from 'services/api';

// constants
import { AI_PROVIDERS, AI_MODELS, AUDIO_PROVIDERS, AUDIO_MODELS, SYSTEM_VARIABLES, DEFAULT_AGENT_SYSTEM_PROMPT, DEFAULT_AGENT_AUTONOMOUS_SYSTEM_PROMPT, DEFAULT_SELF_EVALUATION_PROMPT } from './constants';

// ==============================|| IA AGENT NODE FORM ||============================== //

const IAAgentNodeForm = ({ formData, setFormData, variables }) => {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState(0);
  const [testPrompt, setTestPrompt] = useState('Olá! Como você pode me ajudar?');
  const [testLoading, setTestLoading] = useState(false);
  const [testResult, setTestResult] = useState(null);

  // Menu anchors
  const [variableMenuAnchor, setVariableMenuAnchor] = useState(null);
  const [setterVariableMenuAnchor, setSetterVariableMenuAnchor] = useState(null);
  const userPromptRef = useRef(null);

  // Get available models for selected provider
  const availableModels = AI_MODELS[formData.provider || 'openai'] || AI_MODELS.openai;
  const availableAudioModels = AUDIO_MODELS[formData.audioConfig?.provider || 'groq'] || AUDIO_MODELS.groq;

  // Initialize defaults
  useEffect(() => {
    if (!formData.audioConfig) {
      setFormData(prev => ({
        ...prev,
        audioConfig: { enabled: false, provider: 'groq', model: 'whisper-large-v3-turbo', fallbackBehavior: 'placeholder' }
      }));
    }
    if (!formData.ttsConfig) {
      setFormData(prev => ({
        ...prev,
        ttsConfig: { enabled: false, provider: 'company_default', voice: '', sendMode: 'audio_and_text' }
      }));
    }
    if (!formData.inputConfig) {
      setFormData(prev => ({
        ...prev,
        inputConfig: { source: 'user_message', variableName: '' }
      }));
    }
  }, []);

  // Update audio config helper
  const updateAudioConfig = (field, value) => {
    setFormData({
      ...formData,
      audioConfig: { ...formData.audioConfig, [field]: value }
    });
  };

  // Update TTS config helper
  const updateTtsConfig = (field, value) => {
    setFormData({
      ...formData,
      ttsConfig: { ...formData.ttsConfig, [field]: value }
    });
  };

  // Update input config helper
  const updateInputConfig = (field, value) => {
    setFormData({
      ...formData,
      inputConfig: { ...formData.inputConfig, [field]: value }
    });
  };

  // Update autonomous config helper
  const updateAutonomousConfig = (field, value) => {
    setFormData({
      ...formData,
      autonomousConfig: { ...formData.autonomousConfig, [field]: value }
    });
  };

  // Add setter (output variable)
  const handleAddSetter = () => {
    const setters = formData.setters || [];
    setFormData({
      ...formData,
      setters: [...setters, { key: '', path: '' }]
    });
  };

  // Remove setter
  const handleRemoveSetter = (index) => {
    const setters = [...(formData.setters || [])];
    setters.splice(index, 1);
    setFormData({ ...formData, setters });
  };

  // Update setter
  const handleUpdateSetter = (index, field, value) => {
    const setters = [...(formData.setters || [])];
    setters[index] = { ...setters[index], [field]: value };
    setFormData({ ...formData, setters });
  };

  // Insert variable into user prompt template
  const handleInsertVariable = (varName) => {
    const input = userPromptRef.current;
    const currentValue = formData.userPromptTemplate || '';
    const insertText = `{{${varName}}}`;
    
    if (input) {
      const cursorPos = input.selectionStart || currentValue.length;
      const newValue = currentValue.substring(0, cursorPos) + insertText + currentValue.substring(cursorPos);
      setFormData({ ...formData, userPromptTemplate: newValue });
    } else {
      setFormData({ ...formData, userPromptTemplate: currentValue + insertText });
    }
    setVariableMenuAnchor(null);
  };

  // Get all available variables
  const getAllVariables = () => {
    const systemVars = SYSTEM_VARIABLES.map(v => v.name);
    const customVars = variables && typeof variables === 'object' 
      ? Object.keys(variables).filter(v => !systemVars.includes(v))
      : [];
    return { systemVars, customVars };
  };

  // Test agent
  const handleTest = async () => {
    if (!testPrompt.trim()) return;
    setTestLoading(true);
    setTestResult(null);
    try {
      const response = await api.post('/flowbuilder/test-ia-agent', {
        model: formData.provider,
        modelName: formData.modelName,
        systemPrompt: formData.systemPrompt || (formData.autonomousConfig?.enabled ? DEFAULT_AGENT_AUTONOMOUS_SYSTEM_PROMPT : DEFAULT_AGENT_SYSTEM_PROMPT),
        userPromptTemplate: formData.userPromptTemplate || '{{message}}',
        testMessage: testPrompt,
        temperature: formData.temperature || 0.7,
        maxTokens: formData.maxTokens || 2000,
        apiKey: formData.apiKey
      });
      setTestResult({ response: response.data.response });
    } catch (error) {
      setTestResult({ error: error.response?.data?.message || 'Erro ao testar agente' });
    } finally {
      setTestLoading(false);
    }
  };

  const { systemVars, customVars } = getAllVariables();

  return (
    <Stack spacing={2.5}>
      <TextField
        fullWidth
        label="Nome do Nó"
        value={formData.label || ''}
        onChange={(e) => setFormData({ ...formData, label: e.target.value })}
      />

      {/* Info Box */}
      <Box
        sx={{
          p: 2,
          borderRadius: 2,
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(236, 72, 153, 0.1)' : 'rgba(236, 72, 153, 0.05)',
          border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(236, 72, 153, 0.3)' : 'rgba(236, 72, 153, 0.2)'}`
        }}
      >
        <Stack direction="row" alignItems="flex-start" spacing={1}>
          <IconRobot size={18} style={{ color: '#EC4899', marginTop: 2 }} />
          <Box>
            <Typography variant="body2" fontWeight={600} sx={{ color: '#EC4899', mb: 0.5 }}>
              Agente de IA
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Processa mensagens usando inteligência artificial para gerar respostas contextuais e inteligentes.
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* Tabs */}
      <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tab label="Configuração" />
        <Tab label="Prompts" />
        <Tab label="Mídia" />
        <Tab label="Teste" />
      </Tabs>

      {/* Tab: Configuração */}
      {activeTab === 0 && (
        <Stack spacing={2}>
          {/* Fonte de Entrada */}
          <SubCard title="Fonte de Entrada">
            <Stack spacing={2}>
              <FormControl fullWidth>
                <InputLabel>Origem da Mensagem</InputLabel>
                <Select
                  value={formData.inputConfig?.source || 'user_message'}
                  label="Origem da Mensagem"
                  onChange={(e) => updateInputConfig('source', e.target.value)}
                >
                  <MenuItem value="user_message">Mensagem do usuário (padrão)</MenuItem>
                  <MenuItem value="variable">Variável específica</MenuItem>
                  <MenuItem value="previous_node">Output do node anterior</MenuItem>
                </Select>
              </FormControl>
              {formData.inputConfig?.source === 'variable' && (
                <FormControl fullWidth>
                  <InputLabel>Selecione a Variável</InputLabel>
                  <Select
                    value={formData.inputConfig?.variableName || ''}
                    label="Selecione a Variável"
                    onChange={(e) => updateInputConfig('variableName', e.target.value)}
                  >
                    <MenuItem value=""><em>Selecione uma variável</em></MenuItem>
                    {Object.keys(variables || {}).map((varName) => (
                      <MenuItem key={varName} value={varName}>{`{{${varName}}}`}</MenuItem>
                    ))}
                  </Select>
                </FormControl>
              )}
            </Stack>
          </SubCard>

          {/* Provedor e Modelo */}
          <Stack direction="row" spacing={2}>
            <FormControl fullWidth>
              <InputLabel>Provedor</InputLabel>
              <Select
                value={formData.provider || 'openai'}
                label="Provedor"
                onChange={(e) => {
                  const newProvider = e.target.value;
                  const newModels = AI_MODELS[newProvider] || [];
                  setFormData({
                    ...formData,
                    provider: newProvider,
                    modelName: newModels[0]?.value || ''
                  });
                }}
              >
                {AI_PROVIDERS.map(p => (
                  <MenuItem key={p.value} value={p.value}>{p.label}</MenuItem>
                ))}
                <MenuItem value="ollama">Ollama (Local)</MenuItem>
                <MenuItem value="custom">Personalizado</MenuItem>
              </Select>
            </FormControl>

            <FormControl fullWidth>
              <InputLabel>Modelo</InputLabel>
              <Select
                value={formData.modelName || availableModels[0]?.value || ''}
                label="Modelo"
                onChange={(e) => setFormData({ ...formData, modelName: e.target.value })}
              >
                {availableModels.map(m => (
                  <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>
                ))}
              </Select>
            </FormControl>
          </Stack>

          <TextField
            fullWidth
            type="password"
            label="API Key"
            value={formData.apiKey || ''}
            onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
            helperText="Chave de API do provedor selecionado"
          />

          {formData.provider === 'custom' && (
            <TextField
              fullWidth
              label="Endpoint Personalizado"
              value={formData.customEndpoint || ''}
              onChange={(e) => setFormData({ ...formData, customEndpoint: e.target.value })}
              placeholder="https://api.exemplo.com/v1/chat/completions"
            />
          )}

          <Divider />

          {/* Temperatura e Max Tokens */}
          <Stack direction="row" spacing={2}>
            <TextField
              fullWidth
              type="number"
              label="Temperatura"
              value={formData.temperature ?? 0.7}
              onChange={(e) => setFormData({ ...formData, temperature: parseFloat(e.target.value) || 0 })}
              slotProps={{ input: { inputProps: { min: 0, max: 2, step: 0.1 } } }}
              helperText="0 = determinístico, 2 = criativo"
            />
            <TextField
              fullWidth
              type="number"
              label="Max Tokens"
              value={formData.maxTokens || 2000}
              onChange={(e) => setFormData({ ...formData, maxTokens: parseInt(e.target.value) || 2000 })}
              slotProps={{ input: { inputProps: { min: 100, max: 32000 } } }}
              helperText="Limite de tokens na resposta"
            />
          </Stack>

          <FormControlLabel
            control={
              <Switch
                checked={formData.displayResponse !== false}
                onChange={(e) => setFormData({ ...formData, displayResponse: e.target.checked })}
              />
            }
            label="Exibir resposta ao usuário"
          />

          <Divider />

          {/* Memória de Contexto */}
          <SubCard title="Memória de Contexto">
            <Stack spacing={2}>
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.enableMemory || false}
                    onChange={(e) => setFormData({ ...formData, enableMemory: e.target.checked })}
                  />
                }
                label="Habilitar Memória de Conversação"
              />

              {formData.enableMemory && (
                <>
                  <FormControl fullWidth>
                    <InputLabel>Tipo de Memória</InputLabel>
                    <Select
                      value={formData.memoryType || 'ticket'}
                      label="Tipo de Memória"
                      onChange={(e) => setFormData({ ...formData, memoryType: e.target.value })}
                    >
                      <MenuItem value="ticket">Por Conversa (Ticket)</MenuItem>
                      <MenuItem value="contact">Por Cliente (Contato)</MenuItem>
                    </Select>
                  </FormControl>
                  <Typography variant="caption" color="text.secondary">
                    {formData.memoryType === 'ticket' 
                      ? 'A memória persiste apenas durante o ticket aberto.'
                      : 'A memória persiste entre diferentes tickets do mesmo cliente.'}
                  </Typography>

                  <Stack direction="row" spacing={2}>
                    <TextField
                      fullWidth
                      type="number"
                      label="Limite de Turnos"
                      value={formData.memoryTurnLimit || 10}
                      onChange={(e) => setFormData({ ...formData, memoryTurnLimit: parseInt(e.target.value) || 10 })}
                      slotProps={{ input: { inputProps: { min: 1, max: 50 } } }}
                    />
                    <TextField
                      fullWidth
                      type="number"
                      label="Janela de Contexto"
                      value={formData.memoryContextWindow || 4000}
                      onChange={(e) => setFormData({ ...formData, memoryContextWindow: parseInt(e.target.value) || 4000 })}
                      slotProps={{ input: { inputProps: { min: 1000, max: 32000 } } }}
                    />
                  </Stack>
                </>
              )}
            </Stack>
          </SubCard>

          {/* Variáveis de Retorno */}
          <SubCard title={`Variáveis de Retorno (${(formData.setters || []).length})`}>
            <Stack spacing={2}>
              <Typography variant="body2" color="text.secondary">
                Configure quais dados da resposta da IA serão salvos em variáveis para uso posterior no fluxo.
              </Typography>

              {(formData.setters || []).map((setter, index) => (
                <Stack key={index} direction="row" spacing={1} alignItems="center">
                  <TextField
                    size="small"
                    label="Nome"
                    value={setter.key || ''}
                    onChange={(e) => handleUpdateSetter(index, 'key', e.target.value)}
                    placeholder="resposta_ia"
                    sx={{ flex: 1 }}
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            <Tooltip title="Escolher variável existente">
                              <IconButton
                                size="small"
                                onClick={(e) => setSetterVariableMenuAnchor({ anchor: e.currentTarget, index })}
                              >
                                <IconList size={16} />
                              </IconButton>
                            </Tooltip>
                          </InputAdornment>
                        )
                      }
                    }}
                  />
                  <TextField
                    size="small"
                    label="Caminho JSON"
                    value={setter.path || ''}
                    onChange={(e) => handleUpdateSetter(index, 'path', e.target.value)}
                    placeholder="response"
                    sx={{ flex: 1 }}
                  />
                  <IconButton size="small" color="error" onClick={() => handleRemoveSetter(index)}>
                    <IconTrash size={16} />
                  </IconButton>
                </Stack>
              ))}

              <Stack direction="row" spacing={1}>
                <Button
                  size="small"
                  startIcon={<IconPlus size={16} />}
                  onClick={handleAddSetter}
                >
                  Adicionar Variável
                </Button>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => {
                    const setters = formData.setters || [];
                    setFormData({
                      ...formData,
                      setters: [...setters, { key: 'resposta_ia', path: 'response' }]
                    });
                  }}
                >
                  Usar Resposta da IA
                </Button>
              </Stack>

              {/* Menu para selecionar variável existente */}
              <Menu
                anchorEl={setterVariableMenuAnchor?.anchor}
                open={Boolean(setterVariableMenuAnchor)}
                onClose={() => setSetterVariableMenuAnchor(null)}
              >
                <MenuItem disabled sx={{ fontWeight: 600, color: '#EC4899' }}>Variáveis do Sistema</MenuItem>
                {systemVars.map((varName) => (
                  <MenuItem
                    key={varName}
                    onClick={() => {
                      handleUpdateSetter(setterVariableMenuAnchor.index, 'key', varName);
                      setSetterVariableMenuAnchor(null);
                    }}
                  >
                    {varName}
                  </MenuItem>
                ))}
                {customVars.length > 0 && [
                  <Divider key="divider" />,
                  <MenuItem key="custom-header" disabled sx={{ fontWeight: 600, color: '#EC4899' }}>Variáveis Personalizadas</MenuItem>,
                  ...customVars.map((varName) => (
                    <MenuItem
                      key={varName}
                      onClick={() => {
                        handleUpdateSetter(setterVariableMenuAnchor.index, 'key', varName);
                        setSetterVariableMenuAnchor(null);
                      }}
                    >
                      {varName}
                    </MenuItem>
                  ))
                ]}
              </Menu>
            </Stack>
          </SubCard>

          {/* Modo Autônomo */}
          <SubCard title="Modo Autônomo">
            <Stack spacing={2}>
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.autonomousConfig?.enabled || false}
                    onChange={(e) => {
                      const enabling = e.target.checked;
                      updateAutonomousConfig('enabled', enabling);
                      // Se está ativando o modo autônomo e o system prompt está vazio, preencher com o default autônomo
                      if (enabling && !formData.systemPrompt) {
                        setFormData(prev => ({ ...prev, autonomousConfig: { ...prev.autonomousConfig, enabled: true }, systemPrompt: DEFAULT_AGENT_AUTONOMOUS_SYSTEM_PROMPT }));
                      }
                    }}
                  />
                }
                label="Ativar Modo Autônomo"
              />
              <Typography variant="body2" color="text.secondary">
                Configure o agente para responder automaticamente e decidir quando precisa de ajuda humana.
              </Typography>

              {formData.autonomousConfig?.enabled && (
                <>
                  <TextField
                    fullWidth
                    multiline
                    minRows={2}
                    maxRows={4}
                    label="Prompt de Auto-avaliação (opcional)"
                    value={formData.autonomousConfig?.selfEvaluationPrompt || ''}
                    onChange={(e) => updateAutonomousConfig('selfEvaluationPrompt', e.target.value)}
                    placeholder={DEFAULT_SELF_EVALUATION_PROMPT}
                    helperText="Instruções para o agente avaliar se pode responder ou se deve acionar o fallback"
                  />

                  <Stack direction="row" spacing={2}>
                    <TextField
                      fullWidth
                      type="number"
                      label="Máximo de Interações"
                      value={formData.autonomousConfig?.maxInteractions || 10}
                      onChange={(e) => updateAutonomousConfig('maxInteractions', parseInt(e.target.value) || 10)}
                      slotProps={{ input: { inputProps: { min: 1, max: 50 } } }}
                      helperText="Loops antes de forçar fallback"
                    />
                    <FormControl fullWidth>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={formData.autonomousConfig?.enableFallback !== false}
                            onChange={(e) => updateAutonomousConfig('enableFallback', e.target.checked)}
                          />
                        }
                        label="Habilitar Saída de Fallback"
                      />
                    </FormControl>
                  </Stack>

                  {formData.autonomousConfig?.enableFallback !== false && (
                    <Stack direction="row" spacing={2}>
                      <FormControlLabel
                        control={
                          <Switch
                            checked={formData.autonomousConfig?.generateSummary !== false}
                            onChange={(e) => updateAutonomousConfig('generateSummary', e.target.checked)}
                          />
                        }
                        label="Gerar Resumo da Conversa"
                      />
                      {formData.autonomousConfig?.generateSummary !== false && (
                        <FormControl sx={{ minWidth: 200 }}>
                          <InputLabel>Salvar Resumo em</InputLabel>
                          <Select
                            value={formData.autonomousConfig?.saveSummaryToVariable || ''}
                            label="Salvar Resumo em"
                            onChange={(e) => updateAutonomousConfig('saveSummaryToVariable', e.target.value)}
                            size="small"
                          >
                            <MenuItem value=""><em>Não salvar</em></MenuItem>
                            {Object.keys(variables || {}).map((varName) => (
                              <MenuItem key={varName} value={varName}>{varName}</MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      )}
                    </Stack>
                  )}

                  <Divider />

                  <FormControlLabel
                    control={
                      <Switch
                        checked={formData.autonomousConfig?.timeout?.enabled || false}
                        onChange={(e) => updateAutonomousConfig('timeout', { 
                          ...formData.autonomousConfig?.timeout, 
                          enabled: e.target.checked 
                        })}
                      />
                    }
                    label="Habilitar Timeout de Inatividade"
                  />

                  {formData.autonomousConfig?.timeout?.enabled && (
                    <Stack direction="row" spacing={2}>
                      <TextField
                        fullWidth
                        type="number"
                        label="Duração (segundos)"
                        value={formData.autonomousConfig?.timeout?.duration || 300}
                        onChange={(e) => updateAutonomousConfig('timeout', { 
                          ...formData.autonomousConfig?.timeout, 
                          duration: parseInt(e.target.value) || 300 
                        })}
                        slotProps={{ input: { inputProps: { min: 30, max: 3600 } } }}
                      />
                      <FormControl fullWidth>
                        <InputLabel>Ação ao Timeout</InputLabel>
                        <Select
                          value={formData.autonomousConfig?.timeout?.action || 'fallback'}
                          label="Ação ao Timeout"
                          onChange={(e) => updateAutonomousConfig('timeout', { 
                            ...formData.autonomousConfig?.timeout, 
                            action: e.target.value 
                          })}
                        >
                          <MenuItem value="fallback">Acionar Fallback</MenuItem>
                          <MenuItem value="end_flow">Encerrar Fluxo</MenuItem>
                          <MenuItem value="transfer_agent">Transferir para Atendente</MenuItem>
                        </Select>
                      </FormControl>
                    </Stack>
                  )}
                </>
              )}
            </Stack>
          </SubCard>
        </Stack>
      )}

      {/* Tab: Prompts */}
      {activeTab === 1 && (
        <Stack spacing={2}>
          <TextField
            fullWidth
            multiline
            minRows={4}
            maxRows={12}
            label="System Prompt"
            value={formData.systemPrompt || ''}
            onChange={(e) => setFormData({ ...formData, systemPrompt: e.target.value })}
            placeholder={formData.autonomousConfig?.enabled ? DEFAULT_AGENT_AUTONOMOUS_SYSTEM_PROMPT : DEFAULT_AGENT_SYSTEM_PROMPT}
            helperText={formData.autonomousConfig?.enabled 
              ? "Instruções para o agente autônomo. Inclua diretrizes de quando acionar o fallback." 
              : "Instruções gerais para o comportamento da IA"
            }
          />

          <TextField
            fullWidth
            multiline
            minRows={2}
            maxRows={6}
            label="Template do Usuário"
            value={formData.userPromptTemplate || '{{message}}'}
            onChange={(e) => setFormData({ ...formData, userPromptTemplate: e.target.value })}
            inputRef={userPromptRef}
            helperText="Use {{message}} para a mensagem do usuário e {{variavel}} para outras variáveis"
            slotProps={{
              input: {
                endAdornment: (
                  <InputAdornment position="end">
                    <Tooltip title="Inserir variável">
                      <IconButton
                        onClick={(e) => setVariableMenuAnchor(e.currentTarget)}
                        edge="end"
                        size="small"
                        sx={{ color: '#EC4899' }}
                      >
                        <IconCode size={18} />
                      </IconButton>
                    </Tooltip>
                  </InputAdornment>
                )
              }
            }}
          />

          {/* Menu de variáveis */}
          <Menu
            anchorEl={variableMenuAnchor}
            open={Boolean(variableMenuAnchor)}
            onClose={() => setVariableMenuAnchor(null)}
            slotProps={{
              paper: { sx: { maxHeight: 300, minWidth: 200 } }
            }}
          >
            <MenuItem disabled sx={{ fontWeight: 600, color: '#EC4899' }}>Variáveis do Sistema</MenuItem>
            {systemVars.map((varName) => (
              <MenuItem key={varName} onClick={() => handleInsertVariable(varName)}>
                {varName}
              </MenuItem>
            ))}
            {customVars.length > 0 && [
              <Divider key="divider" />,
              <MenuItem key="custom-header" disabled sx={{ fontWeight: 600, color: '#EC4899' }}>Variáveis Personalizadas</MenuItem>,
              ...customVars.map((varName) => (
                <MenuItem key={varName} onClick={() => handleInsertVariable(varName)}>
                  {varName}
                </MenuItem>
              ))
            ]}
          </Menu>

          {/* Variáveis disponíveis como chips */}
          <Box>
            <Typography variant="caption" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
              Clique para inserir:
            </Typography>
            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
              <Chip 
                label="{{message}}" 
                size="small" 
                onClick={() => handleInsertVariable('message')}
                sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'rgba(236, 72, 153, 0.1)' } }}
              />
              {SYSTEM_VARIABLES.slice(0, 8).map((v) => (
                <Chip
                  key={v.name}
                  label={`{{${v.name}}}`}
                  size="small"
                  onClick={() => handleInsertVariable(v.name)}
                  sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'rgba(236, 72, 153, 0.1)' } }}
                />
              ))}
            </Box>
          </Box>
        </Stack>
      )}

      {/* Tab: Mídia */}
      {activeTab === 2 && (
        <Stack spacing={2}>
          {/* STT - Transcrição de Áudio */}
          <SubCard title="Transcrição de Áudio (STT)">
            <Stack spacing={2}>
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.audioConfig?.enabled || false}
                    onChange={(e) => updateAudioConfig('enabled', e.target.checked)}
                  />
                }
                label="Aceitar mensagens de áudio"
              />

              {formData.audioConfig?.enabled && (
                <>
                  <Box
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: theme.palette.mode === 'dark' ? 'rgba(59, 130, 246, 0.1)' : 'rgba(59, 130, 246, 0.05)',
                      border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(59, 130, 246, 0.3)' : 'rgba(59, 130, 246, 0.2)'}`
                    }}
                  >
                    <Typography variant="caption" color="text.secondary">
                      💡 Se a transcrição automática estiver ativa na empresa, ela será reutilizada sem custo adicional.
                    </Typography>
                  </Box>

                  <Stack direction="row" spacing={2}>
                    <FormControl fullWidth>
                      <InputLabel>Provedor de Transcrição</InputLabel>
                      <Select
                        value={formData.audioConfig?.provider || 'groq'}
                        label="Provedor de Transcrição"
                        onChange={(e) => {
                          const newProvider = e.target.value;
                          const newModels = AUDIO_MODELS[newProvider] || [];
                          setFormData({
                            ...formData,
                            audioConfig: {
                              ...formData.audioConfig,
                              provider: newProvider,
                              model: newModels[0]?.value || ''
                            }
                          });
                        }}
                      >
                        {AUDIO_PROVIDERS.map(p => (
                          <MenuItem key={p.value} value={p.value}>{p.label}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>

                    <FormControl fullWidth>
                      <InputLabel>Modelo</InputLabel>
                      <Select
                        value={formData.audioConfig?.model || availableAudioModels[0]?.value || ''}
                        label="Modelo"
                        onChange={(e) => updateAudioConfig('model', e.target.value)}
                      >
                        {availableAudioModels.map(m => (
                          <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>
                        ))}
                      </Select>
                    </FormControl>
                  </Stack>

                  <TextField
                    fullWidth
                    type="password"
                    label="API Key (opcional)"
                    value={formData.audioConfig?.apiKey || ''}
                    onChange={(e) => updateAudioConfig('apiKey', e.target.value)}
                    helperText="Deixe vazio para usar a chave da empresa"
                  />

                  <FormControl fullWidth>
                    <InputLabel>Comportamento de Fallback</InputLabel>
                    <Select
                      value={formData.audioConfig?.fallbackBehavior || 'placeholder'}
                      label="Comportamento de Fallback"
                      onChange={(e) => updateAudioConfig('fallbackBehavior', e.target.value)}
                    >
                      <MenuItem value="placeholder">Usar placeholder (recomendado)</MenuItem>
                      <MenuItem value="ignore">Ignorar áudio</MenuItem>
                      <MenuItem value="error">Gerar erro</MenuItem>
                    </Select>
                  </FormControl>
                </>
              )}
            </Stack>
          </SubCard>

          {/* TTS - Síntese de Voz */}
          <SubCard title="Síntese de Voz (TTS)">
            <Stack spacing={2}>
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.ttsConfig?.enabled || false}
                    onChange={(e) => updateTtsConfig('enabled', e.target.checked)}
                  />
                }
                label="Habilitar TTS (Conversão de Texto em Áudio)"
              />
              <Typography variant="body2" color="text.secondary">
                Quando habilitado, as respostas do agente serão convertidas em áudio.
              </Typography>

              {formData.ttsConfig?.enabled && (
                <>
                  <Stack direction="row" spacing={2}>
                    <FormControl fullWidth>
                      <InputLabel>Provedor TTS</InputLabel>
                      <Select
                        value={formData.ttsConfig?.provider || 'company_default'}
                        label="Provedor TTS"
                        onChange={(e) => updateTtsConfig('provider', e.target.value)}
                      >
                        <MenuItem value="company_default">Padrão da Empresa</MenuItem>
                        <MenuItem value="piper">Piper (Local - Grátis)</MenuItem>
                        <MenuItem value="openai">OpenAI TTS</MenuItem>
                        <MenuItem value="azure">Azure Speech</MenuItem>
                      </Select>
                    </FormControl>

                    <FormControl fullWidth>
                      <InputLabel>Voz</InputLabel>
                      <Select
                        value={formData.ttsConfig?.voice || ''}
                        label="Voz"
                        onChange={(e) => updateTtsConfig('voice', e.target.value)}
                      >
                        <MenuItem value=""><em>Padrão do provedor</em></MenuItem>
                        {(formData.ttsConfig?.provider === 'piper' || formData.ttsConfig?.provider === 'company_default') && [
                          <MenuItem key="faber" value="pt_BR-faber-medium">Faber (Masculino PT-BR)</MenuItem>,
                          <MenuItem key="dii" value="pt_BR-dii-medium">Dii (Feminino PT-BR)</MenuItem>
                        ]}
                        {formData.ttsConfig?.provider === 'openai' && [
                          <MenuItem key="alloy" value="alloy">Alloy</MenuItem>,
                          <MenuItem key="echo" value="echo">Echo</MenuItem>,
                          <MenuItem key="fable" value="fable">Fable</MenuItem>,
                          <MenuItem key="onyx" value="onyx">Onyx</MenuItem>,
                          <MenuItem key="nova" value="nova">Nova</MenuItem>,
                          <MenuItem key="shimmer" value="shimmer">Shimmer</MenuItem>
                        ]}
                        {formData.ttsConfig?.provider === 'azure' && [
                          <MenuItem key="francisca" value="pt-BR-FranciscaNeural">Francisca (Feminino PT-BR)</MenuItem>,
                          <MenuItem key="antonio" value="pt-BR-AntonioNeural">Antonio (Masculino PT-BR)</MenuItem>
                        ]}
                      </Select>
                    </FormControl>
                  </Stack>

                  {(formData.ttsConfig?.provider === 'openai' || formData.ttsConfig?.provider === 'azure') && (
                    <TextField
                      fullWidth
                      type="password"
                      label="API Key (opcional)"
                      value={formData.ttsConfig?.apiKey || ''}
                      onChange={(e) => updateTtsConfig('apiKey', e.target.value)}
                      helperText="Deixe vazio para usar a chave da empresa"
                    />
                  )}

                  {formData.ttsConfig?.provider === 'azure' && (
                    <TextField
                      fullWidth
                      label="Azure Region (opcional)"
                      value={formData.ttsConfig?.azureRegion || ''}
                      onChange={(e) => updateTtsConfig('azureRegion', e.target.value)}
                      placeholder="brazilsouth"
                      helperText="Ex: brazilsouth, eastus"
                    />
                  )}

                  <Stack direction="row" spacing={2}>
                    <FormControl fullWidth>
                      <InputLabel>Formato de Áudio</InputLabel>
                      <Select
                        value={formData.ttsConfig?.format || 'mp3'}
                        label="Formato de Áudio"
                        onChange={(e) => updateTtsConfig('format', e.target.value)}
                      >
                        <MenuItem value="mp3">MP3 (Recomendado)</MenuItem>
                        <MenuItem value="wav">WAV</MenuItem>
                        <MenuItem value="ogg">OGG</MenuItem>
                      </Select>
                    </FormControl>

                    <FormControl fullWidth>
                      <InputLabel>Modo de Envio</InputLabel>
                      <Select
                        value={formData.ttsConfig?.sendMode || 'audio_and_text'}
                        label="Modo de Envio"
                        onChange={(e) => updateTtsConfig('sendMode', e.target.value)}
                      >
                        <MenuItem value="audio_and_text">Áudio + Texto</MenuItem>
                        <MenuItem value="audio_only">Somente Áudio</MenuItem>
                        <MenuItem value="text_only">Somente Texto</MenuItem>
                      </Select>
                    </FormControl>
                  </Stack>

                  {/* Controles Avançados Piper */}
                  {(formData.ttsConfig?.provider === 'piper' || formData.ttsConfig?.provider === 'company_default') && (
                    <>
                      <Divider />
                      <Typography variant="subtitle2" fontWeight={600}>
                        Controles Avançados (Piper)
                      </Typography>

                      <Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                          Velocidade da Fala: {(formData.ttsConfig?.speed || 1.0).toFixed(2)}x
                        </Typography>
                        <Slider
                          value={formData.ttsConfig?.speed || 1.0}
                          onChange={(_, v) => updateTtsConfig('speed', v)}
                          min={0.5}
                          max={2.0}
                          step={0.05}
                          marks={[
                            { value: 0.5, label: '0.5x' },
                            { value: 1.0, label: '1x' },
                            { value: 2.0, label: '2x' }
                          ]}
                          sx={{ color: '#EC4899' }}
                        />
                      </Box>

                      <Box>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                          Expressividade: {((formData.ttsConfig?.expressiveness || 0.667) * 100).toFixed(0)}%
                        </Typography>
                        <Slider
                          value={formData.ttsConfig?.expressiveness || 0.667}
                          onChange={(_, v) => updateTtsConfig('expressiveness', v)}
                          min={0}
                          max={1}
                          step={0.01}
                          marks={[
                            { value: 0, label: '0%' },
                            { value: 0.5, label: '50%' },
                            { value: 1, label: '100%' }
                          ]}
                          sx={{ color: '#EC4899' }}
                        />
                      </Box>

                      <TextField
                        fullWidth
                        type="number"
                        label="Silêncio entre Frases (ms)"
                        value={formData.ttsConfig?.sentenceSilence || 0}
                        onChange={(e) => updateTtsConfig('sentenceSilence', parseInt(e.target.value) || 0)}
                        slotProps={{ input: { inputProps: { min: 0, max: 2000 } } }}
                        helperText="Pausa adicional entre frases (0-2000ms)"
                      />
                    </>
                  )}
                </>
              )}
            </Stack>
          </SubCard>
        </Stack>
      )}

      {/* Tab: Teste */}
      {activeTab === 3 && (
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Envie uma mensagem de teste para verificar o comportamento do agente.
          </Typography>

          <TextField
            fullWidth
            multiline
            rows={3}
            label="Mensagem de Teste"
            value={testPrompt}
            onChange={(e) => setTestPrompt(e.target.value)}
            placeholder="Digite uma mensagem para testar o agente..."
          />

          <Button
            variant="contained"
            onClick={handleTest}
            disabled={testLoading || !testPrompt.trim()}
            startIcon={testLoading ? <CircularProgress size={16} color="inherit" /> : <IconPlayerPlay size={16} />}
            sx={{ alignSelf: 'flex-start', bgcolor: '#EC4899', '&:hover': { bgcolor: '#DB2777' } }}
          >
            {testLoading ? 'Testando...' : 'Testar Agente'}
          </Button>

          {/* Test Result */}
          {testResult && (
            <Box
              sx={{
                p: 2,
                borderRadius: 2,
                bgcolor: testResult.error
                  ? (theme.palette.mode === 'dark' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(239, 68, 68, 0.05)')
                  : (theme.palette.mode === 'dark' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(34, 197, 94, 0.05)'),
                border: `1px solid ${testResult.error ? 'rgba(239, 68, 68, 0.3)' : 'rgba(34, 197, 94, 0.3)'}`
              }}
            >
              {testResult.error ? (
                <Typography variant="body2" color="error">❌ {testResult.error}</Typography>
              ) : (
                <Stack spacing={1}>
                  <Typography variant="body2" fontWeight={600} sx={{ color: '#22C55E' }}>
                    ✅ Resposta do Agente:
                  </Typography>
                  <Box
                    sx={{
                      p: 1.5,
                      borderRadius: 1,
                      bgcolor: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.04)' : '#f8f9fa',
                      fontFamily: 'monospace',
                      fontSize: '0.875rem',
                      whiteSpace: 'pre-wrap',
                      maxHeight: 200,
                      overflow: 'auto'
                    }}
                  >
                    {testResult.response}
                  </Box>
                </Stack>
              )}
            </Box>
          )}
        </Stack>
      )}
    </Stack>
  );
};

export default IAAgentNodeForm;
