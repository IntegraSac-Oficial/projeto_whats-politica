import { useState } from 'react';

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
import CircularProgress from '@mui/material/CircularProgress';
import Alert from '@mui/material/Alert';

// icons
import {
  IconDatabase,
  IconTrash,
  IconPlus,
  IconPlayerPlay
} from '@tabler/icons-react';

// project imports
import SubCard from 'ui-component/cards/SubCard';
import api from 'services/api';

// ==============================|| DATABASE TYPES ||============================== //

const DB_TYPES = [
  { value: 'PostgreSQL', label: 'PostgreSQL' },
  { value: 'MySQL', label: 'MySQL' },
  { value: 'MariaDB', label: 'MariaDB' }
];

// ==============================|| SQL NODE FORM ||============================== //

const SqlNodeForm = ({ formData, setFormData, variables, setVariables }) => {
  const theme = useTheme();
  const [testLoading, setTestLoading] = useState(false);
  const [testResult, setTestResult] = useState(null);

  // Initialize defaults
  const database = formData.database || formData.type || 'PostgreSQL';
  const dbConfig = formData.dbConfig || {};
  const query = formData.query || '';
  const setters = formData.setters || {};

  // Convert setters object to array for UI rendering
  const settersArray = Object.entries(setters).map(([key, path]) => ({ key, path }));

  // Update dbConfig field
  const handleDbConfigChange = (field, value) => {
    setFormData({
      ...formData,
      dbConfig: { ...dbConfig, [field]: value }
    });
  };

  // Add setter
  const handleAddSetter = () => {
    const newSetters = { ...setters, '': '' };
    // Use array to handle duplicate empty keys
    const arr = [...settersArray, { key: '', path: '' }];
    const obj = {};
    arr.forEach(({ key, path }) => {
      if (key) obj[key] = path;
    });
    setFormData({ ...formData, setters: obj });
  };

  // Remove setter
  const handleRemoveSetter = (keyToRemove) => {
    const newSetters = { ...setters };
    delete newSetters[keyToRemove];
    setFormData({ ...formData, setters: newSetters });
  };

  // Update setter
  const handleUpdateSetter = (oldKey, field, value) => {
    if (field === 'key') {
      // Renaming the key: remove old, add new
      const newSetters = {};
      Object.entries(setters).forEach(([k, v]) => {
        if (k === oldKey) {
          newSetters[value] = v;
        } else {
          newSetters[k] = v;
        }
      });
      setFormData({ ...formData, setters: newSetters });
    } else {
      // Updating the path value
      setFormData({
        ...formData,
        setters: { ...setters, [oldKey]: value }
      });
    }
  };

  // Test SQL query
  const handleTest = async () => {
    if (!query.trim()) {
      setTestResult({ error: true, message: 'Query SQL é obrigatória para teste' });
      return;
    }
    if (!dbConfig.host) {
      setTestResult({ error: true, message: 'Host é obrigatório para teste' });
      return;
    }

    setTestLoading(true);
    setTestResult(null);

    try {
      const response = await api.post('/flowbuilder/test/sql', {
        query,
        database,
        dbConfig: {
          host: dbConfig.host || '',
          port: dbConfig.port || '',
          username: dbConfig.username || '',
          password: dbConfig.password || '',
          databaseName: dbConfig.databaseName || ''
        },
        variables: variables || {}
      });

      setTestResult({ success: true, data: response.data });
    } catch (error) {
      setTestResult({
        error: true,
        message: error.response?.data?.error || error.message || 'Erro ao executar teste'
      });
    } finally {
      setTestLoading(false);
    }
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
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(33, 150, 243, 0.1)' : 'rgba(33, 150, 243, 0.05)',
          border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(33, 150, 243, 0.3)' : 'rgba(33, 150, 243, 0.2)'}`
        }}
      >
        <Stack direction="row" alignItems="flex-start" spacing={1}>
          <IconDatabase size={18} style={{ color: '#2196F3', marginTop: 2 }} />
          <Box>
            <Typography variant="body2" fontWeight={600} sx={{ color: '#2196F3', mb: 0.5 }}>
              Consulta SQL
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Execute consultas SQL em bancos PostgreSQL, MySQL ou MariaDB e salve os resultados em variáveis.
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* Database Connection */}
      <SubCard title="Conexão com o Banco">
        <Stack spacing={2}>
          <FormControl fullWidth>
            <InputLabel>Tipo de Banco</InputLabel>
            <Select
              value={database}
              label="Tipo de Banco"
              onChange={(e) => setFormData({ ...formData, database: e.target.value })}
            >
              {DB_TYPES.map(db => (
                <MenuItem key={db.value} value={db.value}>{db.label}</MenuItem>
              ))}
            </Select>
          </FormControl>

          <Stack direction="row" spacing={2}>
            <TextField
              fullWidth
              label="Host"
              value={dbConfig.host || ''}
              onChange={(e) => handleDbConfigChange('host', e.target.value)}
              placeholder="localhost"
            />
            <TextField
              label="Porta"
              value={dbConfig.port || ''}
              onChange={(e) => handleDbConfigChange('port', e.target.value)}
              placeholder={database === 'MySQL' || database === 'MariaDB' ? '3306' : '5432'}
              sx={{ width: 120 }}
            />
          </Stack>

          <TextField
            fullWidth
            label="Nome do Banco"
            value={dbConfig.databaseName || ''}
            onChange={(e) => handleDbConfigChange('databaseName', e.target.value)}
            placeholder="meu_banco"
          />

          <Stack direction="row" spacing={2}>
            <TextField
              fullWidth
              label="Usuário"
              value={dbConfig.username || ''}
              onChange={(e) => handleDbConfigChange('username', e.target.value)}
              placeholder="postgres"
            />
            <TextField
              fullWidth
              label="Senha"
              type="password"
              value={dbConfig.password || ''}
              onChange={(e) => handleDbConfigChange('password', e.target.value)}
            />
          </Stack>
        </Stack>
      </SubCard>

      {/* SQL Query */}
      <SubCard title="Query SQL">
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Digite a consulta SQL. Use {'{{variavel}}'} para inserir variáveis do fluxo.
          </Typography>
          <TextField
            fullWidth
            multiline
            rows={6}
            value={query}
            onChange={(e) => setFormData({ ...formData, query: e.target.value })}
            placeholder={'SELECT * FROM usuarios WHERE id = {{userId}}'}
            slotProps={{
              input: {
                sx: {
                  fontFamily: '"Fira Code", "Monaco", "Consolas", monospace',
                  fontSize: '0.875rem'
                }
              }
            }}
          />
          <Button
            variant="contained"
            startIcon={testLoading ? <CircularProgress size={16} color="inherit" /> : <IconPlayerPlay size={16} />}
            onClick={handleTest}
            disabled={testLoading || !query.trim()}
            sx={{
              alignSelf: 'flex-start',
              bgcolor: '#2196F3',
              '&:hover': { bgcolor: '#1976D2' }
            }}
          >
            {testLoading ? 'Testando...' : 'Testar Query'}
          </Button>
        </Stack>
      </SubCard>

      {/* Setters (Output Variables) */}
      <SubCard title={`Variáveis de Retorno (${settersArray.length})`}>
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Mapeie dados do resultado da query para variáveis do fluxo.
          </Typography>

          {settersArray.map((setter, index) => (
            <Stack key={index} direction="row" spacing={1} alignItems="center">
              <TextField
                size="small"
                label="Nome da Variável"
                value={setter.key}
                onChange={(e) => handleUpdateSetter(setter.key, 'key', e.target.value)}
                placeholder="resultado"
                sx={{ flex: 1 }}
              />
              <TextField
                size="small"
                label="Caminho"
                value={setter.path}
                onChange={(e) => handleUpdateSetter(setter.key, 'path', e.target.value)}
                placeholder="rows[0].name"
                sx={{ flex: 1 }}
                helperText="Ex: rows[0].name ou data[0].email"
              />
              <IconButton size="small" color="error" onClick={() => handleRemoveSetter(setter.key)}>
                <IconTrash size={16} />
              </IconButton>
            </Stack>
          ))}

          {settersArray.length === 0 && (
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

      {/* Test Result */}
      {testResult && (
        <Alert
          severity={testResult.error ? 'error' : 'success'}
          onClose={() => setTestResult(null)}
        >
          {testResult.error ? (
            <Typography variant="body2" fontWeight={600}>
              Erro: {testResult.message}
            </Typography>
          ) : (
            <Box>
              <Typography variant="body2" fontWeight={600} gutterBottom>
                ✅ Query executada com sucesso!
                {testResult.data?.rowCount !== undefined && ` (${testResult.data.rowCount} linha${testResult.data.rowCount !== 1 ? 's' : ''})`}
              </Typography>
              {testResult.data?.data && (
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
                  <pre style={{ margin: 0 }}>{JSON.stringify(testResult.data.data, null, 2)}</pre>
                </Box>
              )}
            </Box>
          )}
        </Alert>
      )}
    </Stack>
  );
};

export default SqlNodeForm;
