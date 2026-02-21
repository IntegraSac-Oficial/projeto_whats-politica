import { useState, useRef } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Tabs from '@mui/material/Tabs';
import Tab from '@mui/material/Tab';
import Divider from '@mui/material/Divider';
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';
import Chip from '@mui/material/Chip';
import Menu from '@mui/material/Menu';
import InputAdornment from '@mui/material/InputAdornment';
import Tooltip from '@mui/material/Tooltip';

// icons
import { 
  IconApi, 
  IconTrash, 
  IconPlus, 
  IconPlayerPlay,
  IconCode,
  IconList,
  IconSettings,
  IconVariable
} from '@tabler/icons-react';

// project imports
import SubCard from 'ui-component/cards/SubCard';
import api from 'services/api';

// constants
import { SYSTEM_VARIABLES } from './constants';

// ==============================|| HTTP METHODS ||============================== //

const HTTP_METHODS = [
  { value: 'GET', label: 'GET', color: '#10B981' },
  { value: 'POST', label: 'POST', color: '#3B82F6' },
  { value: 'PUT', label: 'PUT', color: '#F59E0B' },
  { value: 'DELETE', label: 'DELETE', color: '#EF4444' },
  { value: 'PATCH', label: 'PATCH', color: '#8B5CF6' }
];

// ==============================|| HTTP NODE FORM ||============================== //

const HTTPNodeForm = ({ formData, setFormData, variables }) => {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState(0);
  const [testLoading, setTestLoading] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [bodyError, setBodyError] = useState('');
  
  // Menu anchors for variable insertion
  const [urlVariableMenuAnchor, setUrlVariableMenuAnchor] = useState(null);
  const [paramVariableMenuAnchor, setParamVariableMenuAnchor] = useState(null);
  const [headerVariableMenuAnchor, setHeaderVariableMenuAnchor] = useState(null);
  const [setterVariableMenuAnchor, setSetterVariableMenuAnchor] = useState(null);
  
  const urlInputRef = useRef(null);

  // Initialize defaults
  const method = formData.method || 'GET';
  const url = formData.url || '';
  const queryParams = formData.queryParams || [];
  const headers = formData.headers || [];
  const body = formData.body || '';
  const setters = formData.setters || [];

  // Add parameter (query or header)
  const handleAddParameter = (type) => {
    if (type === 'query') {
      setFormData({
        ...formData,
        queryParams: [...queryParams, { key: '', value: '' }]
      });
    } else if (type === 'header') {
      setFormData({
        ...formData,
        headers: [...headers, { key: '', value: '' }]
      });
    }
  };

  // Remove parameter
  const handleRemoveParameter = (type, index) => {
    if (type === 'query') {
      const newParams = queryParams.filter((_, i) => i !== index);
      setFormData({ ...formData, queryParams: newParams });
    } else if (type === 'header') {
      const newHeaders = headers.filter((_, i) => i !== index);
      setFormData({ ...formData, headers: newHeaders });
    }
  };

  // Update parameter
  const handleUpdateParameter = (type, index, field, value) => {
    if (type === 'query') {
      const newParams = [...queryParams];
      newParams[index] = { ...newParams[index], [field]: value };
      setFormData({ ...formData, queryParams: newParams });
    } else if (type === 'header') {
      const newHeaders = [...headers];
      newHeaders[index] = { ...newHeaders[index], [field]: value };
      setFormData({ ...formData, headers: newHeaders });
    }
  };

  // Validate JSON
  const validateJSON = (jsonString) => {
    if (!jsonString.trim()) return true;
    try {
      JSON.parse(jsonString);
      return true;
    } catch {
      return false;
    }
  };

  // Handle body change
  const handleBodyChange = (value) => {
    setFormData({ ...formData, body: value });
    if (value && !validateJSON(value)) {
      setBodyError('JSON inválido');
    } else {
      setBodyError('');
    }
  };

  // Add setter (output variable)
  const handleAddSetter = () => {
    setFormData({
      ...formData,
      setters: [...setters, { key: '', path: '' }]
    });
  };

  // Remove setter
  const handleRemoveSetter = (index) => {
    const newSetters = setters.filter((_, i) => i !== index);
    setFormData({ ...formData, setters: newSetters });
  };

  // Update setter
  const handleUpdateSetter = (index, field, value) => {
    const newSetters = [...setters];
    newSetters[index] = { ...newSetters[index], [field]: value };
    setFormData({ ...formData, setters: newSetters });
  };

  // Insert variable into URL
  const handleInsertVariableIntoUrl = (varName) => {
    const input = urlInputRef.current;
    const currentValue = url;
    const insertText = `{{${varName}}}`;
    
    if (input) {
      const cursorPos = input.selectionStart || currentValue.length;
      const newValue = currentValue.substring(0, cursorPos) + insertText + currentValue.substring(cursorPos);
      setFormData({ ...formData, url: newValue });
    } else {
      setFormData({ ...formData, url: currentValue + insertText });
    }
    setUrlVariableMenuAnchor(null);
  };

  // Get all available variables
  const getAllVariables = () => {
    const systemVars = SYSTEM_VARIABLES.map(v => v.name);
    const customVars = variables && typeof variables === 'object' 
      ? Object.keys(variables).filter(v => !systemVars.includes(v))
      : [];
    return { systemVars, customVars };
  };

  // Test HTTP request
  const handleTest = async () => {
    if (!url.trim()) {
      setTestResult({ error: true, message: 'URL é obrigatória para teste' });
      return;
    }

    if (bodyError) {
      setTestResult({ error: true, message: 'Corrija o erro no corpo da requisição' });
      return;
    }

    setTestLoading(true);
    setTestResult(null);

    try {
      const response = await api.post('/flowbuilder/test/http', {
        url,
        method,
        queryParams: queryParams || [],
        headers: headers || [],
        body: body || ''
      });
      
      setTestResult({ success: true, data: response.data });
    } catch (error) {
      setTestResult({
        error: true,
        message: error.response?.data?.message || error.message || 'Erro ao executar teste',
        status: error.response?.status || 500
      });
    } finally {
      setTestLoading(false);
    }
  };

  const { systemVars, customVars } = getAllVariables();
  const selectedMethod = HTTP_METHODS.find(m => m.value === method) || HTTP_METHODS[0];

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
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(156, 39, 176, 0.1)' : 'rgba(156, 39, 176, 0.05)',
          border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(156, 39, 176, 0.3)' : 'rgba(156, 39, 176, 0.2)'}`
        }}
      >
        <Stack direction="row" alignItems="flex-start" spacing={1}>
          <IconApi size={18} style={{ color: '#9C27B0', marginTop: 2 }} />
          <Box>
            <Typography variant="body2" fontWeight={600} sx={{ color: '#9C27B0', mb: 0.5 }}>
              Requisição HTTP
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Faça requisições HTTP para APIs externas e processe as respostas.
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* Method + URL + Test Button */}
      <SubCard>
        <Stack spacing={2}>
          <Stack direction="row" spacing={2} alignItems="flex-start">
            <FormControl sx={{ minWidth: 120 }}>
              <InputLabel>Método</InputLabel>
              <Select
                value={method}
                label="Método"
                onChange={(e) => setFormData({ ...formData, method: e.target.value })}
              >
                {HTTP_METHODS.map(m => (
                  <MenuItem key={m.value} value={m.value}>
                    <Chip
                      label={m.label}
                      size="small"
                      sx={{
                        bgcolor: `${m.color}20`,
                        color: m.color,
                        fontWeight: 600,
                        fontSize: '0.75rem'
                      }}
                    />
                  </MenuItem>
                ))}
              </Select>
            </FormControl>

            <TextField
              fullWidth
              label="URL"
              value={url}
              onChange={(e) => setFormData({ ...formData, url: e.target.value })}
              inputRef={urlInputRef}
              placeholder="https://api.exemplo.com/endpoint"
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <Tooltip title="Inserir variável">
                        <IconButton
                          size="small"
                          onClick={(e) => setUrlVariableMenuAnchor(e.currentTarget)}
                          sx={{ color: '#9C27B0' }}
                        >
                          <IconVariable size={18} />
                        </IconButton>
                      </Tooltip>
                    </InputAdornment>
                  )
                }
              }}
            />
          </Stack>

          <Button
            variant="contained"
            startIcon={testLoading ? <CircularProgress size={16} color="inherit" /> : <IconPlayerPlay size={16} />}
            onClick={handleTest}
            disabled={testLoading || !url.trim()}
            sx={{ 
              alignSelf: 'flex-start',
              bgcolor: '#10B981',
              '&:hover': { bgcolor: '#059669' }
            }}
          >
            {testLoading ? 'Testando...' : 'Testar Requisição'}
          </Button>
        </Stack>
      </SubCard>

      {/* Menu de variáveis para URL */}
      <Menu
        anchorEl={urlVariableMenuAnchor}
        open={Boolean(urlVariableMenuAnchor)}
        onClose={() => setUrlVariableMenuAnchor(null)}
        slotProps={{
          paper: { sx: { maxHeight: 300, minWidth: 200 } }
        }}
      >
        <MenuItem disabled sx={{ fontWeight: 600, color: '#9C27B0' }}>Variáveis do Sistema</MenuItem>
        {systemVars.map((varName) => (
          <MenuItem key={varName} onClick={() => handleInsertVariableIntoUrl(varName)}>
            {varName}
          </MenuItem>
        ))}
        {customVars.length > 0 && [
          <Divider key="divider" />,
          <MenuItem key="custom-header" disabled sx={{ fontWeight: 600, color: '#9C27B0' }}>Variáveis Personalizadas</MenuItem>,
          ...customVars.map((varName) => (
            <MenuItem key={varName} onClick={() => handleInsertVariableIntoUrl(varName)}>
              {varName}
            </MenuItem>
          ))
        ]}
      </Menu>

      {/* Tabs */}
      <Tabs value={activeTab} onChange={(_, v) => setActiveTab(v)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
        <Tab label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><IconList size={16} />Parâmetros</Box>} />
        <Tab label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><IconSettings size={16} />Cabeçalhos</Box>} />
        <Tab label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><IconCode size={16} />Corpo</Box>} />
        <Tab label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><IconVariable size={16} />Variáveis</Box>} />
      </Tabs>

      {/* Tab: Parâmetros de Query */}
      {activeTab === 0 && (
        <SubCard title={`Parâmetros de Query (${queryParams.length})`}>
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Adicione parâmetros que serão anexados à URL (ex: ?key=value).
            </Typography>

            {queryParams.map((param, index) => (
              <Stack key={index} direction="row" spacing={1} alignItems="center">
                <TextField
                  size="small"
                  label="Chave"
                  value={param.key}
                  onChange={(e) => handleUpdateParameter('query', index, 'key', e.target.value)}
                  placeholder="nome"
                  sx={{ flex: 1 }}
                />
                <TextField
                  size="small"
                  label="Valor"
                  value={param.value}
                  onChange={(e) => handleUpdateParameter('query', index, 'value', e.target.value)}
                  placeholder="valor ou {{variavel}}"
                  sx={{ flex: 1 }}
                />
                <IconButton size="small" color="error" onClick={() => handleRemoveParameter('query', index)}>
                  <IconTrash size={16} />
                </IconButton>
              </Stack>
            ))}

            {queryParams.length === 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', fontStyle: 'italic', py: 2 }}>
                Nenhum parâmetro de query definido
              </Typography>
            )}

            <Button
              size="small"
              startIcon={<IconPlus size={16} />}
              onClick={() => handleAddParameter('query')}
            >
              Adicionar Parâmetro
            </Button>
          </Stack>
        </SubCard>
      )}

      {/* Tab: Cabeçalhos HTTP */}
      {activeTab === 1 && (
        <SubCard title={`Cabeçalhos HTTP (${headers.length})`}>
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Configure cabeçalhos HTTP personalizados (ex: Authorization, Content-Type).
            </Typography>

            {headers.map((header, index) => (
              <Stack key={index} direction="row" spacing={1} alignItems="center">
                <TextField
                  size="small"
                  label="Cabeçalho"
                  value={header.key}
                  onChange={(e) => handleUpdateParameter('header', index, 'key', e.target.value)}
                  placeholder="Authorization"
                  sx={{ flex: 1 }}
                />
                <TextField
                  size="small"
                  label="Valor"
                  value={header.value}
                  onChange={(e) => handleUpdateParameter('header', index, 'value', e.target.value)}
                  placeholder="Bearer {{token}}"
                  sx={{ flex: 1 }}
                />
                <IconButton size="small" color="error" onClick={() => handleRemoveParameter('header', index)}>
                  <IconTrash size={16} />
                </IconButton>
              </Stack>
            ))}

            {headers.length === 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', fontStyle: 'italic', py: 2 }}>
                Nenhum cabeçalho definido
              </Typography>
            )}

            <Button
              size="small"
              startIcon={<IconPlus size={16} />}
              onClick={() => handleAddParameter('header')}
            >
              Adicionar Cabeçalho
            </Button>
          </Stack>
        </SubCard>
      )}

      {/* Tab: Corpo da Requisição */}
      {activeTab === 2 && (
        <SubCard title="Corpo da Requisição (JSON)">
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Digite o corpo da requisição em formato JSON. Disponível para métodos POST, PUT e PATCH.
            </Typography>

            <TextField
              fullWidth
              multiline
              rows={8}
              value={body}
              onChange={(e) => handleBodyChange(e.target.value)}
              placeholder='{\n  "chave": "valor",\n  "usuario": "{{nome}}"\n}'
              error={!!bodyError}
              helperText={bodyError || 'Use {{variavel}} para inserir variáveis'}
              slotProps={{
                input: {
                  sx: {
                    fontFamily: '"Fira Code", "Monaco", "Consolas", monospace',
                    fontSize: '0.875rem'
                  }
                }
              }}
            />
          </Stack>
        </SubCard>
      )}

      {/* Tab: Variáveis de Retorno */}
      {activeTab === 3 && (
        <SubCard title={`Variáveis de Retorno (${setters.length})`}>
          <Stack spacing={2}>
            <Typography variant="body2" color="text.secondary">
              Configure quais dados da resposta HTTP serão salvos em variáveis para uso posterior no fluxo.
            </Typography>

            {setters.map((setter, index) => (
              <Stack key={index} direction="row" spacing={1} alignItems="center">
                <TextField
                  size="small"
                  label="Nome da Variável"
                  value={setter.key}
                  onChange={(e) => handleUpdateSetter(index, 'key', e.target.value)}
                  placeholder="resposta_api"
                  sx={{ flex: 1 }}
                />
                <TextField
                  size="small"
                  label="Caminho JSON"
                  value={setter.path}
                  onChange={(e) => handleUpdateSetter(index, 'path', e.target.value)}
                  placeholder="data.user.name"
                  sx={{ flex: 1 }}
                  helperText="Ex: data.user.name ou response[0].id"
                />
                <IconButton size="small" color="error" onClick={() => handleRemoveSetter(index)}>
                  <IconTrash size={16} />
                </IconButton>
              </Stack>
            ))}

            {setters.length === 0 && (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', fontStyle: 'italic', py: 2 }}>
                Nenhuma variável de retorno configurada
              </Typography>
            )}

            <Button
              size="small"
              startIcon={<IconPlus size={16} />}
              onClick={handleAddSetter}
            >
              Adicionar Variável
            </Button>
          </Stack>
        </SubCard>
      )}

      {/* Test Result */}
      {testResult && (
        <Alert 
          severity={testResult.error ? 'error' : 'success'}
          onClose={() => setTestResult(null)}
        >
          {testResult.error ? (
            <Box>
              <Typography variant="body2" fontWeight={600}>
                Erro: {testResult.message}
              </Typography>
              {testResult.status && (
                <Typography variant="caption">
                  Status: {testResult.status}
                </Typography>
              )}
            </Box>
          ) : (
            <Box>
              <Typography variant="body2" fontWeight={600} gutterBottom>
                ✅ Requisição executada com sucesso!
              </Typography>
              <Box
                sx={{
                  mt: 1,
                  p: 1.5,
                  borderRadius: 1,
                  bgcolor: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.04)' : '#f8f9fa',
                  fontFamily: '"Fira Code", "Monaco", "Consolas", monospace',
                  fontSize: '0.75rem',
                  maxHeight: 200,
                  overflow: 'auto'
                }}
              >
                <pre style={{ margin: 0 }}>{JSON.stringify(testResult.data, null, 2)}</pre>
              </Box>
            </Box>
          )}
        </Alert>
      )}
    </Stack>
  );
};

export default HTTPNodeForm;
