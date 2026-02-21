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
  Chip,
  Box,
  Typography,
  Tabs,
  Tab,
  Paper
} from '@mui/material';
import { IconPlus, IconTrash } from '@tabler/icons-react';
import SubCard from 'ui-component/cards/SubCard';

const MenuNodeForm = ({ formData, setFormData, variables }) => {
  const theme = useTheme();
  const [activeTab, setActiveTab] = useState(0);

  const options = formData.options || [];
  const identifierType = formData.identifierType || 'numbers';

  const addOption = () => {
    const newOption = {
      id: Date.now(),
      text: '',
      value: ''
    };
    setFormData({ ...formData, options: [...options, newOption] });
  };

  const updateOption = (id, field, value) => {
    const updatedOptions = options.map(opt => opt.id === id ? { ...opt, [field]: value } : opt);
    setFormData({ ...formData, options: updatedOptions });
  };

  const removeOption = (id) => {
    setFormData({ ...formData, options: options.filter(opt => opt.id !== id) });
  };

  const moveOption = (index, direction) => {
    const newOptions = [...options];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newOptions.length) return;
    [newOptions[index], newOptions[targetIndex]] = [newOptions[targetIndex], newOptions[index]];
    setFormData({ ...formData, options: newOptions });
  };

  const getIdentifier = (index) => {
    if (identifierType === 'emojis') {
      const emojiNumbers = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
      return emojiNumbers[index] || `${index + 1}️⃣`;
    }
    return `${index + 1}`;
  };

  const renderPreview = () => {
    const message = formData.message || 'Escolha uma opção:';
    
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
        {options.length > 0 && (
          <Stack spacing={0.5}>
            {options.map((option, index) => (
              <Typography key={option.id} variant="body2" sx={{ fontFamily: 'monospace' }}>
                {getIdentifier(index)} - {option.text || '(vazio)'}
              </Typography>
            ))}
          </Stack>
        )}
        {options.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ fontStyle: 'italic' }}>
            Nenhuma opção adicionada
          </Typography>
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
              value={identifierType}
              label="Tipo de Identificador"
              onChange={(e) => setFormData({ ...formData, identifierType: e.target.value })}
            >
              <MenuItem value="numbers">Números (1, 2, 3...)</MenuItem>
              <MenuItem value="emojis">Emojis (1️⃣, 2️⃣, 3️⃣...)</MenuItem>
            </Select>
          </FormControl>

          <SubCard title="Opções do Menu">
            <Stack spacing={1}>
              {options.map((option, index) => (
                <Stack key={option.id} direction="row" spacing={1} alignItems="center">
                  <Chip label={getIdentifier(index)} size="small" sx={{ minWidth: 40 }} />
                  <TextField
                    size="small"
                    placeholder="Texto da opção"
                    value={option.text}
                    onChange={(e) => updateOption(option.id, 'text', e.target.value)}
                    sx={{ flex: 1 }}
                  />
                  <IconButton
                    size="small"
                    onClick={() => moveOption(index, 'up')}
                    disabled={index === 0}
                  >
                    <Typography sx={{ fontSize: 16 }}>↑</Typography>
                  </IconButton>
                  <IconButton
                    size="small"
                    onClick={() => moveOption(index, 'down')}
                    disabled={index === options.length - 1}
                  >
                    <Typography sx={{ fontSize: 16 }}>↓</Typography>
                  </IconButton>
                  <IconButton size="small" color="error" onClick={() => removeOption(option.id)}>
                    <IconTrash size={16} />
                  </IconButton>
                </Stack>
              ))}
              <Button
                size="small"
                startIcon={<IconPlus size={16} />}
                onClick={addOption}
                sx={{ alignSelf: 'flex-start' }}
              >
                Adicionar Opção
              </Button>
            </Stack>
          </SubCard>
        </Stack>
      )}

      {activeTab === 1 && (
        <Box>
          <Typography variant="subtitle2" sx={{ mb: 1 }}>
            Preview do Menu
          </Typography>
          {renderPreview()}
        </Box>
      )}
    </Stack>
  );
};

export default MenuNodeForm;
