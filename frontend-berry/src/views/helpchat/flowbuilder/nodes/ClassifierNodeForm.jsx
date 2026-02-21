import { useState, useEffect } from 'react';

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

// icons
import { IconCategory, IconTrash, IconPlus, IconPlayerPlay } from '@tabler/icons-react';

// project imports
import SubCard from 'ui-component/cards/SubCard';
import api from 'services/api';

// constants
import { AI_PROVIDERS, AI_MODELS, AUDIO_PROVIDERS, AUDIO_MODELS, DEFAULT_CLASSIFIER_PROMPT } from './constants';

// ==============================|| CLASSIFIER NODE FORM ||============================== //

const ClassifierNodeForm = ({ formData, setFormData }) => {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState(0);
  const [testPrompt, setTestPrompt] = useState('');
  const [testLoading, setTestLoading] = useState(false);
  const [testResult, setTestResult] = useState(null);

  // Initialize outputs if empty
  useEffect(() => {
    if (!formData.outputs || formData.outputs.length === 0) {
      setFormData({
        ...formData,
        outputs: [
          { id: '1', label: 'Vendas', value: 'vendas' },
          { id: '2', label: 'Suporte', value: 'suporte' },
          { id: '3', label: 'Outros', value: 'outros' }
        ]
      });
    }
    if (!formData.audioConfig) {
      setFormData(prev => ({
        ...prev,
        audioConfig: { enabled: false, provider: 'groq', model: 'whisper-large-v3-turbo', fallbackBehavior: 'placeholder' }
      }));
    }
  }, []);

  // Get available models for selected provider
  const availableModels = AI_MODELS[formData.provider || 'openai'] || AI_MODELS.openai;
  const availableAudioModels = AUDIO_MODELS[formData.audioConfig?.provider || 'groq'] || AUDIO_MODELS.groq;

  // Add new output
  const handleAddOutput = () => {
    const newId = Date.now().toString();
    const newOutputs = [...(formData.outputs || []), { id: newId, label: '', value: '' }];
    setFormData({ ...formData, outputs: newOutputs });
  };

  // Remove output
  const handleRemoveOutput = (id) => {
    const newOutputs = (formData.outputs || []).filter(o => o.id !== id);
    setFormData({ ...formData, outputs: newOutputs });
  };

  // Update output
  const handleOutputChange = (id, field, value) => {
    const newOutputs = (formData.outputs || []).map(o =>
      o.id === id ? { ...o, [field]: value } : o
    );
    setFormData({ ...formData, outputs: newOutputs });
  };

  // Update audio config
  const updateAudioConfig = (field, value) => {
    setFormData({
      ...formData,
      audioConfig: { ...formData.audioConfig, [field]: value }
    });
  };

  // Test classifier
  const handleTest = async () => {
    if (!testPrompt.trim()) return;
    setTestLoading(true);
    setTestResult(null);
    try {
      const response = await api.post('/flowbuilder/test/classifier', {
        model: formData.provider,
        modelName: formData.modelName,
        systemPrompt: formData.systemPrompt || DEFAULT_CLASSIFIER_PROMPT,
        userPromptTemplate: formData.userPromptTemplate || 'Mensagem: {{message}}',
        temperature: formData.temperature || 0.1,
        maxTokens: formData.maxTokens || 50,
        outputs: formData.outputs,
        testPrompt,
        apiKey: formData.apiKey
      });
      setTestResult(response.data);
    } catch (error) {
      setTestResult({ error: error.response?.data?.message || 'Erro ao testar' });
    } finally {
      setTestLoading(false);
    }
  };

  // Generate example messages
  const getExampleMessages = () => {
    const examples = { vendas: 'Gostaria de conhecer os novos produtos', suporte: 'Estou com problemas para acessar', financeiro: 'Preciso falar sobre uma cobrança' };
    return (formData.outputs || []).map(o => ({ label: o.label, message: examples[o.value?.toLowerCase()] || `Mensagem sobre ${o.label}` }));
  };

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
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(139, 92, 246, 0.1)' : 'rgba(139, 92, 246, 0.05)',
          border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(139, 92, 246, 0.3)' : 'rgba(139, 92, 246, 0.2)'}`
        }}
      >
        <Stack direction="row" alignItems="flex-start" spacing={1}>
          <IconCategory size={18} style={{ color: '#8B5CF6', marginTop: 2 }} />
          <Box>
            <Typography variant="body2" fontWeight={600} sx={{ color: '#8B5CF6', mb: 0.5 }}>
              Classificador IA
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Usa inteligência artificial para classificar mensagens em categorias. Cada categoria gera uma saída diferente no fluxo.
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* Tabs */}
      <Tabs value={activeTab} onChange={(e, v) => setActiveTab(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tab label="Configuração" />
        <Tab label="Categorias" />
        <Tab label="Áudio" />
        <Tab label="Teste" />
      </Tabs>

      {/* Tab: Configuração */}
      {activeTab === 0 && (
        <Stack spacing={2}>
          {/* Fonte de Entrada - First element */}
          <SubCard title="Fonte de Entrada">
            <Stack spacing={2}>
              <FormControl fullWidth>
                <InputLabel>Origem da Mensagem</InputLabel>
                <Select
                  value={formData.inputSource || 'user_message'}
                  label="Origem da Mensagem"
                  onChange={(e) => setFormData({ ...formData, inputSource: e.target.value })}
                >
                  <MenuItem value="user_message">Mensagem do usuário (padrão)</MenuItem>
                  <MenuItem value="variable">Variável específica</MenuItem>
                  <MenuItem value="previous_node">Output do node anterior</MenuItem>
                </Select>
              </FormControl>
              {formData.inputSource === 'variable' && (
                <TextField
                  fullWidth
                  label="Nome da Variável"
                  value={formData.inputVariableName || ''}
                  onChange={(e) => setFormData({ ...formData, inputVariableName: e.target.value })}
                  placeholder="nome_da_variavel"
                  helperText="Use o nome da variável sem as chaves {{}}"
                />
              )}
            </Stack>
          </SubCard>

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

          <TextField
            fullWidth
            type="password"
            label="API Key"
            value={formData.apiKey || ''}
            onChange={(e) => setFormData({ ...formData, apiKey: e.target.value })}
            helperText="Chave de API do provedor selecionado"
          />

          <Divider />

          <Stack direction="row" spacing={2}>
            <TextField
              fullWidth
              type="number"
              label="Temperatura"
              value={formData.temperature ?? 0.1}
              onChange={(e) => setFormData({ ...formData, temperature: parseFloat(e.target.value) || 0 })}
              slotProps={{ input: { inputProps: { min: 0, max: 2, step: 0.1 } } }}
              helperText="0 = determinístico, 2 = criativo"
            />
            <TextField
              fullWidth
              type="number"
              label="Max Tokens"
              value={formData.maxTokens || 50}
              onChange={(e) => setFormData({ ...formData, maxTokens: parseInt(e.target.value) || 50 })}
              slotProps={{ input: { inputProps: { min: 1, max: 500 } } }}
              helperText="Limite de tokens na resposta"
            />
          </Stack>

          <Divider />

          <TextField
            fullWidth
            multiline
            minRows={3}
            maxRows={12}
            label="System Prompt"
            value={formData.systemPrompt || DEFAULT_CLASSIFIER_PROMPT}
            onChange={(e) => setFormData({ ...formData, systemPrompt: e.target.value })}
            helperText="Instruções para o modelo de IA"
          />

          <TextField
            fullWidth
            multiline
            minRows={2}
            maxRows={8}
            label="Template do Usuário"
            value={formData.userPromptTemplate || 'Mensagem: {{message}}'}
            onChange={(e) => setFormData({ ...formData, userPromptTemplate: e.target.value })}
            helperText="Use {{message}} para a mensagem do usuário"
          />
        </Stack>
      )}

      {/* Tab: Categorias */}
      {activeTab === 1 && (
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Defina as categorias de classificação. Cada categoria gera uma saída (handle) diferente no nó.
          </Typography>

          {(formData.outputs || []).map((output, index) => (
            <Stack
              key={output.id}
              direction="row"
              spacing={1}
              alignItems="center"
              sx={{
                p: 1.5,
                borderRadius: 2,
                bgcolor: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
                border: `1px solid ${theme.palette.divider}`
              }}
            >
              <Chip
                label={index + 1}
                size="small"
                sx={{
                  bgcolor: '#8B5CF6',
                  color: '#fff',
                  fontWeight: 600,
                  minWidth: 28
                }}
              />
              <TextField
                size="small"
                label="Label"
                value={output.label}
                onChange={(e) => handleOutputChange(output.id, 'label', e.target.value)}
                placeholder="Ex: Vendas"
                sx={{ flex: 1 }}
              />
              <TextField
                size="small"
                label="Valor"
                value={output.value}
                onChange={(e) => handleOutputChange(output.id, 'value', e.target.value)}
                placeholder="Ex: vendas"
                sx={{ flex: 1 }}
              />
              <IconButton
                size="small"
                color="error"
                onClick={() => handleRemoveOutput(output.id)}
                disabled={(formData.outputs || []).length <= 2}
              >
                <IconTrash size={16} />
              </IconButton>
            </Stack>
          ))}

          <Button
            size="small"
            startIcon={<IconPlus size={16} />}
            onClick={handleAddOutput}
            sx={{ alignSelf: 'flex-start' }}
          >
            Adicionar Categoria
          </Button>

          <Typography variant="caption" color="text.secondary">
            Mínimo de 2 categorias. Cada categoria cria um handle de saída no nó.
          </Typography>
        </Stack>
      )}

      {/* Tab: Áudio */}
      {activeTab === 2 && (
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Configure como o classificador deve processar mensagens de áudio.
          </Typography>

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
                  p: 2,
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
      )}

      {/* Tab: Teste */}
      {activeTab === 3 && (
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Teste o classificador com mensagens de exemplo.
          </Typography>

          {/* Example chips */}
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {getExampleMessages().map((ex, idx) => (
              <Chip
                key={idx}
                label={ex.label}
                size="small"
                variant={testPrompt === ex.message ? 'filled' : 'outlined'}
                onClick={() => setTestPrompt(ex.message)}
                sx={{
                  cursor: 'pointer',
                  bgcolor: testPrompt === ex.message ? '#8B5CF6' : 'transparent',
                  color: testPrompt === ex.message ? '#fff' : 'inherit',
                  borderColor: '#8B5CF6',
                  '&:hover': { bgcolor: testPrompt === ex.message ? '#7C3AED' : 'rgba(139, 92, 246, 0.1)' }
                }}
              />
            ))}
          </Box>

          <TextField
            fullWidth
            multiline
            rows={3}
            label="Mensagem de Teste"
            value={testPrompt}
            onChange={(e) => setTestPrompt(e.target.value)}
            placeholder="Digite uma mensagem para testar..."
          />

          <Button
            variant="contained"
            onClick={handleTest}
            disabled={testLoading || !testPrompt.trim()}
            startIcon={testLoading ? <CircularProgress size={16} color="inherit" /> : <IconPlayerPlay size={16} />}
            sx={{ alignSelf: 'flex-start', bgcolor: '#8B5CF6', '&:hover': { bgcolor: '#7C3AED' } }}
          >
            {testLoading ? 'Testando...' : 'Testar'}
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
                    ✅ Classificação: {testResult.classification || testResult.result}
                  </Typography>
                  {testResult.confidence && (
                    <Typography variant="caption" color="text.secondary">
                      Confiança: {(testResult.confidence * 100).toFixed(1)}%
                    </Typography>
                  )}
                </Stack>
              )}
            </Box>
          )}
        </Stack>
      )}
    </Stack>
  );
};

export default ClassifierNodeForm;
