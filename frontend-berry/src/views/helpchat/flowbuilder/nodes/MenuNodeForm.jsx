import { useState, useEffect } from 'react';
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

  const identifierType = formData.identifierType || 'numbers';

  const getIdentifier = (index) => {
    if (identifierType === 'emojis') {
      const emojiNumbers = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
      return emojiNumbers[index] || `${index + 1}️⃣`;
    }
    if (identifierType === 'letters') {
      return String.fromCharCode(65 + index); // A, B, C, ...
    }
    return `${index + 1}`;
  };

  // Backward compatibility: convert old berry format (options) to arrayOption
  useEffect(() => {
    if (formData.options && !formData.arrayOption) {
      const converted = formData.options.map((opt, idx) => ({
        number: idx + 1,
        value: opt.text || opt.value || '',
        identifier: getIdentifier(idx)
      }));
      const { options, ...rest } = formData;
      setFormData({ ...rest, arrayOption: converted });
    }
  }, []);

  const arrayOption = formData.arrayOption || [];

  const recalcOptions = (opts) => {
    return opts.map((opt, idx) => ({
      ...opt,
      number: idx + 1,
      identifier: getIdentifier(idx)
    }));
  };

  const addOption = () => {
    const newOption = {
      number: arrayOption.length + 1,
      value: '',
      identifier: getIdentifier(arrayOption.length)
    };
    setFormData({ ...formData, arrayOption: [...arrayOption, newOption] });
  };

  const updateOption = (number, newValue) => {
    const updated = arrayOption.map(opt => opt.number === number ? { ...opt, value: newValue } : opt);
    setFormData({ ...formData, arrayOption: updated });
  };

  const removeOption = (number) => {
    const filtered = arrayOption.filter(opt => opt.number !== number);
    setFormData({ ...formData, arrayOption: recalcOptions(filtered) });
  };

  const moveOption = (index, direction) => {
    const newOptions = [...arrayOption];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newOptions.length) return;
    [newOptions[index], newOptions[targetIndex]] = [newOptions[targetIndex], newOptions[index]];
    setFormData({ ...formData, arrayOption: recalcOptions(newOptions) });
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
        {arrayOption.length > 0 ? (
          <Stack spacing={0.5}>
            {arrayOption.map((option) => (
              <Typography key={option.number} variant="body2" sx={{ fontFamily: 'monospace' }}>
                {option.identifier} - {option.value || '(vazio)'}
              </Typography>
            ))}
          </Stack>
        ) : (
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
              onChange={(e) => {
                const newType = e.target.value;
                const getNewIdentifier = (index) => {
                  if (newType === 'emojis') {
                    const emojiNumbers = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];
                    return emojiNumbers[index] || `${index + 1}️⃣`;
                  }
                  if (newType === 'letters') {
                    return String.fromCharCode(65 + index); // A, B, C, ...
                  }
                  return `${index + 1}`;
                };
                const updatedOptions = arrayOption.map((opt, idx) => ({
                  ...opt,
                  identifier: getNewIdentifier(idx)
                }));
                setFormData({ ...formData, identifierType: newType, arrayOption: updatedOptions });
              }}
            >
              <MenuItem value="numbers">Números (1, 2, 3...)</MenuItem>
              <MenuItem value="emojis">Emojis (1️⃣, 2️⃣, 3️⃣...)</MenuItem>
              <MenuItem value="letters">Letras (A, B, C...)</MenuItem>
            </Select>
          </FormControl>

          <SubCard title="Opções do Menu">
            <Stack spacing={1}>
              {arrayOption.map((option, index) => (
                <Stack key={option.number} direction="row" spacing={1} alignItems="center">
                  <Chip label={option.identifier} size="small" sx={{ minWidth: 40 }} />
                  <TextField
                    size="small"
                    placeholder="Texto da opção"
                    value={option.value}
                    onChange={(e) => updateOption(option.number, e.target.value)}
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
                    disabled={index === arrayOption.length - 1}
                  >
                    <Typography sx={{ fontSize: 16 }}>↓</Typography>
                  </IconButton>
                  <IconButton size="small" color="error" onClick={() => removeOption(option.number)}>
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
