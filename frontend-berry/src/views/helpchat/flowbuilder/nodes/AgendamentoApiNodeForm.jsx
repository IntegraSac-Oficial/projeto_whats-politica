import { useState, useMemo } from 'react';
import { useTheme } from '@mui/material/styles';
import {
  Stack,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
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
  DialogActions
} from '@mui/material';
import { IconCalendar, IconApi, IconKey, IconTestPipe, IconVariable } from '@tabler/icons-react';
import SubCard from 'ui-component/cards/SubCard';
import { SYSTEM_VARIABLES } from './constants';

const AGENDAMENTO_OPERATIONS = [
  { value: 'listar_agendamentos', label: 'Listar Agendamentos', method: 'GET', endpoint: '/appointments' },
  { value: 'criar_agendamento', label: 'Criar Agendamento', method: 'POST', endpoint: '/appointments' },
  { value: 'verificar_disponibilidade', label: 'Verificar Disponibilidade', method: 'GET', endpoint: '/appointments/availability' },
  { value: 'listar_dias_disponiveis', label: 'Listar Dias Disponíveis', method: 'GET', endpoint: '/professionals/{professional_id}/available-days' },
  { value: 'listar_servicos', label: 'Listar Serviços', method: 'GET', endpoint: '/services' },
  { value: 'listar_profissionais', label: 'Listar Profissionais', method: 'GET', endpoint: '/professionals' },
  { value: 'cancelar_agendamento', label: 'Cancelar Agendamento', method: 'DELETE', endpoint: '/appointments/{id}' },
  { value: 'listar_clientes', label: 'Listar Clientes', method: 'GET', endpoint: '/customers' },
  { value: 'obter_cliente', label: 'Obter Cliente', method: 'GET', endpoint: '/customers/{id}' },
  { value: 'criar_cliente', label: 'Criar Cliente', method: 'POST', endpoint: '/customers' },
  { value: 'atualizar_cliente', label: 'Atualizar Cliente', method: 'PUT', endpoint: '/customers/{id}' },
  { value: 'excluir_cliente', label: 'Excluir Cliente', method: 'DELETE', endpoint: '/customers/{id}' },
  { value: 'gerar_link_pagamento', label: 'Gerar Link de Pagamento', method: 'POST', endpoint: '/appointments/{id}/payment-link' },
  { value: 'verificar_status_pagamento', label: 'Verificar Status de Pagamento', method: 'GET', endpoint: '/appointments/{id}/payment-status' }
];

const OPERATION_PARAMETERS = {
  'listar_agendamentos': ['customer_name', 'service_id', 'professional_id', 'date_from', 'date_to'],
  'criar_agendamento': ['customer_id', 'service_id', 'professional_id', 'date', 'time'],
  'verificar_disponibilidade': ['professional_id', 'service_id', 'date'],
  'listar_dias_disponiveis': ['professional_id', 'service_id', 'days'],
  'listar_servicos': [],
  'listar_profissionais': ['service_id'],
  'cancelar_agendamento': ['appointment_id'],
  'listar_clientes': ['page', 'limit', 'search', 'status', 'disabled', 'order_by', 'order_dir'],
  'obter_cliente': ['customer_id'],
  'criar_cliente': ['name', 'email', 'phone', 'gender', 'time_zone', 'details', 'password', 'status', 'disabled'],
  'atualizar_cliente': ['customer_id', 'name', 'email', 'phone', 'gender', 'time_zone', 'details', 'status', 'disabled', 'password'],
  'excluir_cliente': ['customer_id'],
  'gerar_link_pagamento': ['appointment_id'],
  'verificar_status_pagamento': ['appointment_id']
};

const AgendamentoApiNodeForm = ({ formData, setFormData, variables = {}, setVariables }) => {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState(0);
  const [createVarModalOpen, setCreateVarModalOpen] = useState(false);
  const [newVarName, setNewVarName] = useState('');

  const selectedOperation = AGENDAMENTO_OPERATIONS.find(op => op.value === formData.operation);
  const parameters = OPERATION_PARAMETERS[formData.operation] || [];

  // Get custom variables (excluding system ones)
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
    // Add "create new" option at the end
    return [...systemOpts, ...customOpts, { name: '__create__', label: '+ Criar variável', type: 'action' }];
  }, [customVariables]);

  const handleParameterChange = (paramName, value) => {
    const newParams = { ...(formData.parameters || {}), [paramName]: value };
    setFormData({ ...formData, parameters: newParams });
  };

  const handleVariableSelect = (event, newValue) => {
    // Check if "create new" was selected
    if (newValue?.name === '__create__') {
      setCreateVarModalOpen(true);
      return;
    }
    
    setFormData({ 
      ...formData, 
      outputVariable: newValue?.name || ''
    });
  };

  // Create new variable
  const handleCreateVariable = () => {
    if (!newVarName.trim()) return;
    
    const varName = newVarName.trim().replace(/\s+/g, '_');
    
    // Check if already exists
    const systemNames = SYSTEM_VARIABLES.map(v => v.name);
    if (systemNames.includes(varName) || customVariables.includes(varName)) {
      return;
    }
    
    // Add to variables
    if (setVariables) {
      setVariables(prev => ({ ...prev, [varName]: '' }));
    }
    
    // Select the new variable
    setFormData({ 
      ...formData, 
      outputVariable: varName
    });
    
    setNewVarName('');
    setCreateVarModalOpen(false);
  };

  const getMethodColor = (method) => {
    const colors = {
      'GET': '#10B981',
      'POST': '#3B82F6',
      'PUT': '#F59E0B',
      'DELETE': '#EF4444'
    };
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
                label="URL da API"
                value={formData.apiUrl || 'https://agenda4.nowai.com.br/api/v1'}
                onChange={(e) => setFormData({ ...formData, apiUrl: e.target.value })}
                placeholder="https://agenda4.nowai.com.br/api/v1"
                InputProps={{
                  startAdornment: <IconApi size={18} style={{ marginRight: 8, color: theme.palette.text.secondary }} />
                }}
              />

              <TextField
                fullWidth
                type="password"
                label="Token da API"
                value={formData.apiToken || ''}
                onChange={(e) => setFormData({ ...formData, apiToken: e.target.value })}
                placeholder="Seu token de autenticação"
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
              {AGENDAMENTO_OPERATIONS.map((op) => (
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
            <Alert severity="info" icon={<IconCalendar size={18} />}>
              <Typography variant="body2">
                <strong>{selectedOperation.method}</strong> {selectedOperation.endpoint}
              </Typography>
            </Alert>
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
                    placeholder={`{{${param}}}`}
                    helperText={`Valor ou variável para ${param}`}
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

      {/* Create Variable Modal */}
      <Dialog 
        open={createVarModalOpen} 
        onClose={() => setCreateVarModalOpen(false)}
        maxWidth="xs"
        fullWidth
      >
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
              if (e.key === 'Enter') {
                handleCreateVariable();
              }
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateVarModalOpen(false)}>
            Cancelar
          </Button>
          <Button 
            onClick={handleCreateVariable} 
            variant="contained"
            disabled={!newVarName.trim()}
          >
            Criar
          </Button>
        </DialogActions>
      </Dialog>
    </Stack>
  );
};

export default AgendamentoApiNodeForm;
