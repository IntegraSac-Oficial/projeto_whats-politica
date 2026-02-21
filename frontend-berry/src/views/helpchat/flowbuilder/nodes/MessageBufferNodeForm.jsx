import { useState } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';

// icons
import { IconDatabase } from '@tabler/icons-react';

// ==============================|| SEPARATOR OPTIONS ||============================== //

const SEPARATOR_OPTIONS = [
  { value: ' ', label: 'Espaço' },
  { value: '\n', label: 'Quebra de linha' },
  { value: ', ', label: 'Vírgula' },
  { value: '; ', label: 'Ponto e vírgula' },
  { value: ' | ', label: 'Pipe (|)' },
  { value: ' - ', label: 'Hífen' }
];

// ==============================|| MESSAGE BUFFER NODE FORM ||============================== //

const MessageBufferNodeForm = ({ formData, setFormData }) => {
  const theme = useTheme();

  // Format timeout preview
  const formatTimeoutPreview = () => {
    const timeout = formData.timeout || 3;
    if (timeout < 60) {
      return `${timeout} segundos`;
    } else if (timeout < 3600) {
      return `${Math.floor(timeout / 60)} minutos`;
    } else {
      return `${Math.floor(timeout / 3600)} horas`;
    }
  };

  // Format separator preview
  const formatSeparatorPreview = () => {
    const option = SEPARATOR_OPTIONS.find(opt => opt.value === formData.separator);
    return option ? option.label : `"${formData.separator || ' '}"`;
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
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(236, 72, 153, 0.1)' : 'rgba(236, 72, 153, 0.05)',
          border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(236, 72, 153, 0.3)' : 'rgba(236, 72, 153, 0.2)'}`
        }}
      >
        <Stack direction="row" alignItems="flex-start" spacing={1}>
          <IconDatabase size={18} style={{ color: '#EC4899', marginTop: 2 }} />
          <Box>
            <Typography variant="body2" fontWeight={600} sx={{ color: '#EC4899', mb: 0.5 }}>
              Como funciona
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Acumula múltiplas mensagens recebidas em um período de tempo. Quando o timeout expira, todas as mensagens são concatenadas e enviadas para o próximo nó.
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* Timeout */}
      <TextField
        fullWidth
        type="number"
        label="Tempo de Espera (segundos)"
        value={formData.timeout || 3}
        onChange={(e) => setFormData({ ...formData, timeout: parseInt(e.target.value) || 3 })}
        slotProps={{ input: { inputProps: { min: 1, max: 3600 } } }}
        helperText="Tempo que aguarda sem novas mensagens antes de enviar"
      />

      {/* Separator */}
      <FormControl fullWidth>
        <InputLabel>Separador entre Mensagens</InputLabel>
        <Select
          value={formData.separator || ' '}
          label="Separador entre Mensagens"
          onChange={(e) => setFormData({ ...formData, separator: e.target.value })}
        >
          {SEPARATOR_OPTIONS.map(option => (
            <MenuItem key={option.value} value={option.value}>{option.label}</MenuItem>
          ))}
        </Select>
      </FormControl>

      {/* Output Variable */}
      <TextField
        fullWidth
        label="Variável de Saída"
        value={formData.outputVariable || 'mensagem_acumulada'}
        onChange={(e) => {
          const sanitized = e.target.value.replace(/[{}]/g, '').trim();
          setFormData({ ...formData, outputVariable: sanitized });
        }}
        placeholder="Ex: mensagem_acumulada"
        helperText="Nome da variável que armazenará a mensagem concatenada"
      />

      {/* Max Messages (Optional) */}
      <TextField
        fullWidth
        type="number"
        label="Limite Máximo de Mensagens (opcional)"
        value={formData.maxMessages || ''}
        onChange={(e) => setFormData({ ...formData, maxMessages: e.target.value ? parseInt(e.target.value) : '' })}
        slotProps={{ input: { inputProps: { min: 1 } } }}
        helperText="Deixe vazio para não ter limite"
      />
    </Stack>
  );
};

export default MessageBufferNodeForm;
