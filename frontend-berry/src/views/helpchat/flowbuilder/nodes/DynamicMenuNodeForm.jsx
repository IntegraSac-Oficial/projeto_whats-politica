import { useState } from 'react';
import { useTheme } from '@mui/material/styles';
import {
  Stack,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Button,
  IconButton,
  Box,
  Typography,
  Tabs,
  Tab,
  Paper,
  Alert,
  FormControlLabel,
  Switch,
  Chip
} from '@mui/material';
import { IconVariable, IconInfoCircle, IconPlus, IconTrash, IconFilter, IconSortAscending } from '@tabler/icons-react';
import SubCard from 'ui-component/cards/SubCard';

const DynamicMenuNodeForm = ({ formData, setFormData, variables }) => {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState(0);

  const valueTemplates = formData.valueTemplates || [{ template: '{{id}}', variable: '' }];

  const addValueTemplate = () => {
    const newTemplates = [...valueTemplates, { template: '', variable: '' }];
    setFormData({ ...formData, valueTemplates: newTemplates });
  };

  const updateValueTemplate = (index, field, value) => {
    const newTemplates = [...valueTemplates];
    newTemplates[index][field] = value;
    setFormData({ ...formData, valueTemplates: newTemplates });
  };

  const removeValueTemplate = (index) => {
    if (valueTemplates.length > 1) {
      const newTemplates = valueTemplates.filter((_, i) => i !== index);
      setFormData({ ...formData, valueTemplates: newTemplates });
    }
  };

  const renderPreview = () => {
    const message = formData.message || 'Escolha uma opção:';
    const sourceVariable = formData.sourceVariable || 'items';
    const displayTemplate = formData.displayTemplate || '{{name}}';
    
    return (
      <Paper
        sx={{
          p: 2,
          bgcolor: theme.palette.mode === 'dark' ? 'grey.800' : 'grey.50',
          border: `1px solid ${theme.palette.divider}`
        }}
      >
        <Typography variant="body1" sx={{ mb: 2, whiteSpace: 'pre-wrap' }}>
          {message}
        </Typography>
        
        <Alert severity="info" icon={<IconInfoCircle size={18} />} sx={{ mb: 2 }}>
          <Typography variant="caption">
            Opções geradas de: <strong>{`{{${sourceVariable}}}`}</strong>
          </Typography>
        </Alert>

        <Typography variant="body2" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
          {formData.identifierType === 'emojis' ? '1️⃣' : '1'} - {displayTemplate}
        </Typography>
        <Typography variant="body2" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
          {formData.identifierType === 'emojis' ? '2️⃣' : '2'} - {displayTemplate}
        </Typography>
        <Typography variant="body2" sx={{ fontFamily: 'monospace', color: 'text.secondary' }}>
          {formData.identifierType === 'emojis' ? '3️⃣' : '3'} - {displayTemplate}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, fontStyle: 'italic' }}>
          ... (quantidade depende do array)
        </Typography>

        {formData.maxOptions && (
          <Alert severity="warning" sx={{ mt: 2 }}>
            <Typography variant="caption">
              Limitado a {formData.maxOptions} opções
            </Typography>
          </Alert>
        )}
      </Paper>
    );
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
        <Tab label="Avançado" />
        <Tab label="Preview" />
      </Tabs>

      {activeTab === 0 && (
        <Stack spacing={2}>
          <TextField
            fullWidth
            multiline
            rows={3}
            label="Mensagem do Menu"
            value={formData.message || ''}
            onChange={(e) => setFormData({ ...formData, message: e.target.value })}
            placeholder="Escolha uma opção:"
          />

          <FormControl fullWidth>
            <InputLabel>Tipo de Identificador</InputLabel>
            <Select
              value={formData.identifierType || 'numbers'}
              label="Tipo de Identificador"
              onChange={(e) => setFormData({ ...formData, identifierType: e.target.value })}
            >
              <MenuItem value="numbers">Números (1, 2, 3...)</MenuItem>
              <MenuItem value="emojis">Emojis (1️⃣, 2️⃣, 3️⃣...)</MenuItem>
            </Select>
          </FormControl>

          <SubCard title="Fonte de Dados">
            <Stack spacing={2}>
              <TextField
                fullWidth
                label="Variável de Origem"
                value={formData.sourceVariable || ''}
                onChange={(e) => setFormData({ ...formData, sourceVariable: e.target.value })}
                placeholder="items"
                helperText="Nome da variável que contém o array de opções"
                InputProps={{
                  startAdornment: <Typography sx={{ mr: 0.5, color: 'text.secondary' }}>{'{'+'{'}</Typography>,
                  endAdornment: <Typography sx={{ ml: 0.5, color: 'text.secondary' }}>{'}'+'}'}</Typography>
                }}
              />

              <TextField
                fullWidth
                label="Template de Exibição"
                value={formData.displayTemplate || ''}
                onChange={(e) => setFormData({ ...formData, displayTemplate: e.target.value })}
                placeholder="{{name}}"
                helperText="Template para exibir cada opção (ex: {{name}} - {{price}})"
              />

              <TextField
                fullWidth
                label="Mensagem se Vazio"
                value={formData.emptyMessage || ''}
                onChange={(e) => setFormData({ ...formData, emptyMessage: e.target.value })}
                placeholder="Nenhuma opção disponível no momento."
                helperText="Mensagem exibida quando o array está vazio"
              />
            </Stack>
          </SubCard>

          <SubCard title="Variáveis de Saída">
            <Stack spacing={2}>
              {valueTemplates.map((template, index) => (
                <Stack key={index} direction="row" spacing={1} alignItems="flex-start">
                  <TextField
                    size="small"
                    label="Template"
                    value={template.template}
                    onChange={(e) => updateValueTemplate(index, 'template', e.target.value)}
                    placeholder="{{id}}"
                    sx={{ flex: 1 }}
                  />
                  <TextField
                    size="small"
                    label="Salvar em"
                    value={template.variable}
                    onChange={(e) => updateValueTemplate(index, 'variable', e.target.value)}
                    placeholder="selectedId"
                    sx={{ flex: 1 }}
                  />
                  {valueTemplates.length > 1 && (
                    <IconButton size="small" color="error" onClick={() => removeValueTemplate(index)}>
                      <IconTrash size={16} />
                    </IconButton>
                  )}
                </Stack>
              ))}
              <Button
                size="small"
                startIcon={<IconPlus size={16} />}
                onClick={addValueTemplate}
                sx={{ alignSelf: 'flex-start' }}
              >
                Adicionar Variável
              </Button>
            </Stack>
          </SubCard>
        </Stack>
      )}

      {activeTab === 1 && (
        <Stack spacing={2}>
          <SubCard title="Filtros e Ordenação">
            <Stack spacing={2}>
              <TextField
                fullWidth
                label="Condição de Filtro"
                value={formData.filterCondition || ''}
                onChange={(e) => setFormData({ ...formData, filterCondition: e.target.value })}
                placeholder="{{item.active}} === true"
                helperText="Expressão JavaScript para filtrar itens"
                InputProps={{
                  startAdornment: <IconFilter size={18} style={{ marginRight: 8, color: theme.palette.text.secondary }} />
                }}
              />

              <TextField
                fullWidth
                label="Ordenar Por"
                value={formData.sortBy || ''}
                onChange={(e) => setFormData({ ...formData, sortBy: e.target.value })}
                placeholder="name"
                helperText="Campo para ordenação"
                InputProps={{
                  startAdornment: <IconSortAscending size={18} style={{ marginRight: 8, color: theme.palette.text.secondary }} />
                }}
              />

              <FormControl fullWidth>
                <InputLabel>Ordem</InputLabel>
                <Select
                  value={formData.sortOrder || 'asc'}
                  label="Ordem"
                  onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })}
                >
                  <MenuItem value="asc">Crescente (A-Z, 0-9)</MenuItem>
                  <MenuItem value="desc">Decrescente (Z-A, 9-0)</MenuItem>
                </Select>
              </FormControl>

              <TextField
                fullWidth
                type="number"
                label="Máximo de Opções"
                value={formData.maxOptions || ''}
                onChange={(e) => setFormData({ ...formData, maxOptions: e.target.value })}
                placeholder="10"
                helperText="Limitar quantidade de opções exibidas"
              />
            </Stack>
          </SubCard>

          <SubCard title="Tratamento de Erros">
            <Stack spacing={2}>
              <FormControlLabel
                control={
                  <Switch
                    checked={formData.customErrorMessageEnabled || false}
                    onChange={(e) => setFormData({ ...formData, customErrorMessageEnabled: e.target.checked })}
                  />
                }
                label="Mensagem de erro personalizada"
              />

              {formData.customErrorMessageEnabled && (
                <TextField
                  fullWidth
                  multiline
                  rows={2}
                  label="Mensagem de Erro"
                  value={formData.customErrorMessage || ''}
                  onChange={(e) => setFormData({ ...formData, customErrorMessage: e.target.value })}
                  placeholder="Opção inválida. Por favor, escolha uma das opções listadas."
                />
              )}

              <FormControlLabel
                control={
                  <Switch
                    checked={formData.showOptionsOnError || false}
                    onChange={(e) => setFormData({ ...formData, showOptionsOnError: e.target.checked })}
                  />
                }
                label="Reexibir opções após erro"
              />
            </Stack>
          </SubCard>
        </Stack>
      )}

      {activeTab === 2 && (
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Preview do Menu Dinâmico
          </Typography>
          {renderPreview()}
          
          <Alert severity="info" icon={<IconInfoCircle size={18} />} sx={{ mt: 2 }}>
            <Typography variant="body2">
              <strong>Exemplo de uso:</strong><br />
              Se <code>{`{{${formData.sourceVariable || 'items'}}}`}</code> contém:<br />
              <code>[{`{id: 1, name: "Produto A", price: 100}, {id: 2, name: "Produto B", price: 200}`}]</code><br />
              O menu será gerado automaticamente com essas opções.
            </Typography>
          </Alert>
        </Box>
      )}
    </Stack>
  );
};

export default DynamicMenuNodeForm;
