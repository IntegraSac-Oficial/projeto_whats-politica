import { useState, useMemo } from 'react';
import { useTheme } from '@mui/material/styles';
import {
  Stack,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Box,
  Typography,
  Tabs,
  Tab,
  Alert,
  Chip,
  Autocomplete,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  CircularProgress
} from '@mui/material';
import { IconUsers, IconKey, IconTestPipe, IconVariable, IconGlobe, IconPlayerPlay } from '@tabler/icons-react';
import SubCard from 'ui-component/cards/SubCard';
import { SYSTEM_VARIABLES } from './constants';
import api from 'services/api';

const GRUPO_OPERATIONS = [
  { value: 'criar_grupo', label: 'Criar Grupo', method: 'POST', endpoint: '/api/groups', parameters: ['subject', 'participants', 'description'] },
  { value: 'listar_grupos', label: 'Listar Grupos', method: 'GET', endpoint: '/api/groups', parameters: ['limit', 'offset'] },
  { value: 'obter_grupo', label: 'Obter Grupo', method: 'GET', endpoint: '/api/groups/{groupId}', parameters: ['groupId'] },
  { value: 'obter_membros', label: 'Obter Membros', method: 'GET', endpoint: '/api/groups/{groupId}/members', parameters: ['groupId'] },
  { value: 'adicionar_membros', label: 'Adicionar Membros', method: 'PUT', endpoint: '/api/groups/{groupId}/members', parameters: ['groupId', 'participants'] },
  { value: 'remover_membros', label: 'Remover Membros', method: 'PUT', endpoint: '/api/groups/{groupId}/members', parameters: ['groupId', 'participants'] },
  { value: 'promover_admin', label: 'Promover Admin', method: 'PUT', endpoint: '/api/groups/{groupId}/members', parameters: ['groupId', 'participants'] },
  { value: 'rebaixar_admin', label: 'Rebaixar Admin', method: 'PUT', endpoint: '/api/groups/{groupId}/members', parameters: ['groupId', 'participants'] },
  { value: 'atualizar_nome', label: 'Atualizar Nome', method: 'PUT', endpoint: '/api/groups/{groupId}/subject', parameters: ['groupId', 'subject'] },
  { value: 'atualizar_descricao', label: 'Atualizar Descrição', method: 'PUT', endpoint: '/api/groups/{groupId}/description', parameters: ['groupId', 'description'] },
  { value: 'obter_codigo_convite', label: 'Obter Código de Convite', method: 'GET', endpoint: '/api/groups/{groupId}/invite-code', parameters: ['groupId'] },
  { value: 'revogar_codigo_convite', label: 'Revogar Código de Convite', method: 'POST', endpoint: '/api/groups/{groupId}/revoke-invite', parameters: ['groupId'] },
  { value: 'sair_grupo', label: 'Sair do Grupo', method: 'DELETE', endpoint: '/api/groups/{groupId}/leave', parameters: ['groupId'] },
  { value: 'buscar_por_convite', label: 'Buscar por Convite', method: 'GET', endpoint: '/api/groups/find-by-invite/{inviteCode}', parameters: ['inviteCode'] }
];

const GrupoNodeForm = ({ formData, setFormData, variables = {}, setVariables }) => {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState(0);
  const [createVarModalOpen, setCreateVarModalOpen] = useState(false);
  const [newVarName, setNewVarName] = useState('');
  const [testLoading, setTestLoading] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const selectedOperation = GRUPO_OPERATIONS.find(op => op.value === formData.operation);
  const parameters = selectedOperation?.parameters || [];

  // Get custom variables
  const customVariables = useMemo(() => {
    const systemNames = SYSTEM_VARIABLES.map(v => v.name);
    return Object.keys(variables).filter(v => !systemNames.includes(v));
  }, [variables]);

  // All variables for selection
  const allVariableOptions = useMemo(() => {
    const systemOpts = SYSTEM_VARIABLES.map(v => ({
      name: v.name,
      label: `${v.label} (${v.name})`,
      type: 'system'
    }));
    const customOpts = customVariables.map(v => ({
      name: v,
      label: v,
      type: 'custom'
    }));
    return [...systemOpts, ...customOpts, { name: '__create__', label: '+ Criar variável', type: 'action' }];
  }, [customVariables]);

  const handleParameterChange = (paramName, value) => {
    const newParams = { ...(formData.parameters || {}), [paramName]: value };
    setFormData({ ...formData, parameters: newParams });
  };

  const handleVariableSelect = (event, newValue) => {
    if (newValue?.name === '__create__') {
      setCreateVarModalOpen(true);
      return;
    }
    setFormData({ ...formData, outputVariable: newValue?.name || '' });
  };

  const handleCreateVariable = () => {
    if (!newVarName.trim()) return;
    const varName = newVarName.trim().replace(/\s+/g, '_');
    const systemNames = SYSTEM_VARIABLES.map(v => v.name);
    if (systemNames.includes(varName) || customVariables.includes(varName)) return;
    if (setVariables) setVariables(prev => ({ ...prev, [varName]: '' }));
    setFormData({ ...formData, outputVariable: varName });
    setNewVarName('');
    setCreateVarModalOpen(false);
  };

  const handleTest = async () => {
    if (!formData.operation || !formData.apiToken) {
      setTestResult({ error: true, message: 'Selecione uma operação e configure o token do WhatsApp' });
      return;
    }

    setTestLoading(true);
    setTestResult(null);

    try {
      const response = await api.post('/flowbuilder/test/grupo', {
        apiUrl: formData.apiUrl || '',
        apiToken: formData.apiToken,
        operation: formData.operation,
        endpoint: selectedOperation.endpoint,
        method: selectedOperation.method,
        parameters: formData.parameters || {}
      });
      
      setTestResult({ success: true, data: response.data });
    } catch (error) {
      setTestResult({
        error: true,
        message: error.response?.data?.message || error.response?.data?.error || error.message || 'Erro ao executar teste',
        status: error.response?.status || 500,
        details: error.response?.data
      });
    } finally {
      setTestLoading(false);
    }
  };

  const getMethodColor = (method) => {
    const colors = { 'GET': '#10B981', 'POST': '#3B82F6', 'PUT': '#F59E0B', 'DELETE': '#EF4444' };
    return colors[method] || '#6B7280';
  };

  return (
    <Stack spacing={2}>
      <TextField
        fullWidth
        label="Nome do Nó"
        value={formData.label || ''}
        onChange={(e) => setFormData({ ...formData, label: e.target.value })}
      />

      <Tabs value={activeTab} onChange={(e, v) => setActiveTab(v)}>
        <Tab label="Configuração" />
        <Tab label="Parâmetros" />
        <Tab label="Variáveis" />
      </Tabs>

      {activeTab === 0 && (
        <Stack spacing={2}>
          <SubCard title="Configuração da API">
            <Stack spacing={2}>
              <TextField
                fullWidth
                label="URL da API (Opcional)"
                value={formData.apiUrl || ''}
                onChange={(e) => setFormData({ ...formData, apiUrl: e.target.value })}
                placeholder="Deixe vazio para usar URL base"
                helperText="Deixe vazio para usar a URL base da API atual"
                InputProps={{
                  startAdornment: <IconGlobe size={18} style={{ marginRight: 8, color: theme.palette.text.secondary }} />
                }}
              />

              <TextField
                fullWidth
                type="password"
                label="Token do WhatsApp"
                value={formData.apiToken || ''}
                onChange={(e) => setFormData({ ...formData, apiToken: e.target.value })}
                placeholder="Token da instância WhatsApp"
                InputProps={{
                  startAdornment: <IconKey size={18} style={{ marginRight: 8, color: theme.palette.text.secondary }} />
                }}
              />
            </Stack>
          </SubCard>

          <FormControl fullWidth>
            <InputLabel>Operação</InputLabel>
            <Select
              value={formData.operation || ''}
              label="Operação"
              onChange={(e) => setFormData({ ...formData, operation: e.target.value, parameters: {} })}
            >
              {GRUPO_OPERATIONS.map((op) => (
                <MenuItem key={op.value} value={op.value}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <Chip 
                      label={op.method} 
                      size="small" 
                      sx={{ 
                        bgcolor: getMethodColor(op.method),
                        color: '#fff',
                        fontWeight: 600,
                        fontSize: '0.65rem',
                        height: 20
                      }} 
                    />
                    <Typography>{op.label}</Typography>
                  </Stack>
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {selectedOperation && (
            <Alert severity="info" icon={<IconUsers size={18} />}>
              <Typography variant="body2">
                <strong>{selectedOperation.method}</strong> {selectedOperation.endpoint}
              </Typography>
            </Alert>
          )}

          <Button
            fullWidth
            variant="contained"
            startIcon={testLoading ? <CircularProgress size={16} color="inherit" /> : <IconPlayerPlay size={16} />}
            onClick={handleTest}
            disabled={testLoading || !formData.operation || !formData.apiToken}
            sx={{
              bgcolor: '#10B981',
              '&:hover': { bgcolor: '#059669' },
              '&:disabled': { bgcolor: 'rgba(16, 185, 129, 0.3)' }
            }}
          >
            {testLoading ? 'Testando...' : 'Testar Operação'}
          </Button>

          {/* Resultado do Teste */}
          {testResult && (
            <SubCard title="Resposta do Teste">
              <Stack spacing={2}>
                {testResult.error ? (
                  <Alert severity="error">
                    <Typography variant="body2" fontWeight={600}>
                      Erro {testResult.status ? `(${testResult.status})` : ''}
                    </Typography>
                    <Typography variant="body2">{testResult.message}</Typography>
                  </Alert>
                ) : (
                  <Alert severity="success">
                    <Typography variant="body2" fontWeight={600}>
                      Teste executado com sucesso!
                    </Typography>
                  </Alert>
                )}

                <Box
                  sx={{
                    p: 2,
                    bgcolor: theme.palette.mode === 'dark' ? 'rgba(0, 0, 0, 0.2)' : 'rgba(0, 0, 0, 0.02)',
                    borderRadius: 1,
                    border: `1px solid ${theme.palette.divider}`,
                    maxHeight: 400,
                    overflow: 'auto',
                    fontFamily: 'monospace',
                    fontSize: '0.75rem'
                  }}
                >
                  <pre style={{ margin: 0, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
                    {JSON.stringify(testResult.data || testResult.details || testResult, null, 2)}
                  </pre>
                </Box>
              </Stack>
            </SubCard>
          )}
        </Stack>
      )}

      {activeTab === 1 && (
        <Stack spacing={2}>
          {parameters.length > 0 ? (
            <SubCard title="Parâmetros da Operação">
              <Stack spacing={2}>
                {parameters.map((param) => (
                  <TextField
                    key={param}
                    fullWidth
                    label={param.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    value={formData.parameters?.[param] || ''}
                    onChange={(e) => handleParameterChange(param, e.target.value)}
                    placeholder={
                      param === 'participants' 
                        ? 'Números separados por vírgula ou JSON array'
                        : `{{${param}}}`
                    }
                    helperText={
                      param === 'participants'
                        ? 'Ex: ["5511999999999", "5511888888888"] ou use variável'
                        : `Valor ou variável para ${param}`
                    }
                    multiline={param === 'participants' || param === 'description'}
                    rows={param === 'participants' || param === 'description' ? 2 : 1}
                  />
                ))}
              </Stack>
            </SubCard>
          ) : (
            <Alert severity="info">
              Esta operação não requer parâmetros adicionais.
            </Alert>
          )}
        </Stack>
      )}

      {activeTab === 2 && (
        <Stack spacing={2}>
          <SubCard title="Variáveis de Retorno">
            <Stack spacing={2}>
              <Autocomplete
                fullWidth
                options={allVariableOptions}
                getOptionLabel={(option) => option.label || option.name}
                groupBy={(option) => {
                  if (option.type === 'action') return '';
                  return option.type === 'system' ? 'Variáveis do Sistema' : 'Variáveis Personalizadas';
                }}
                value={allVariableOptions.find(v => v.name === formData.outputVariable && v.type !== 'action') || null}
                onChange={handleVariableSelect}
                renderInput={(params) => (
                  <TextField
                    {...params}
                    label="Salvar Resposta Completa em"
                    placeholder="Selecione ou digite uma variável"
                    InputProps={{
                      ...params.InputProps,
                      startAdornment: (
                        <>
                          <IconVariable size={18} style={{ marginLeft: 8, marginRight: 4, color: theme.palette.text.secondary }} />
                          {params.InputProps.startAdornment}
                        </>
                      )
                    }}
                  />
                )}
                renderOption={(props, option) => {
                  if (option.type === 'action') {
                    return (
                      <Box component="li" {...props} sx={{ color: theme.palette.primary.main, fontWeight: 600 }}>
                        <Stack direction="row" spacing={1} alignItems="center">
                          <IconVariable size={16} />
                          <Typography variant="body2">{option.label}</Typography>
                        </Stack>
                      </Box>
                    );
                  }
                  return (
                    <Box component="li" {...props}>
                      <Stack direction="row" spacing={1} alignItems="center" sx={{ width: '100%' }}>
                        <IconVariable size={16} />
                        <Typography variant="body2">{option.label}</Typography>
                        {option.type === 'system' && (
                          <Chip label="Sistema" size="small" sx={{ ml: 'auto', height: 18, fontSize: '0.65rem' }} />
                        )}
                      </Stack>
                    </Box>
                  );
                }}
                freeSolo
                onInputChange={(event, newInputValue, reason) => {
                  if (reason === 'input') {
                    setFormData({ ...formData, outputVariable: newInputValue });
                  }
                }}
              />

              <Alert severity="info" icon={<IconTestPipe size={18} />}>
                <Typography variant="body2">
                  A resposta da API será salva na variável especificada e poderá ser acessada em nodes seguintes usando <code>{`{{${formData.outputVariable || 'variavel'}}}`}</code>
                </Typography>
              </Alert>
            </Stack>
          </SubCard>
        </Stack>
      )}

      <Dialog open={createVarModalOpen} onClose={() => setCreateVarModalOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Criar Nova Variável</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            fullWidth
            label="Nome da Variável"
            value={newVarName}
            onChange={(e) => setNewVarName(e.target.value)}
            placeholder="nome_da_variavel"
            helperText="Use apenas letras, números e underscores"
            sx={{ mt: 1 }}
            onKeyPress={(e) => {
              if (e.key === 'Enter') handleCreateVariable();
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateVarModalOpen(false)}>Cancelar</Button>
          <Button onClick={handleCreateVariable} variant="contained" disabled={!newVarName.trim()}>Criar</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
};

export default GrupoNodeForm;
