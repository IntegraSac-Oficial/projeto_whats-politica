import { useTheme } from '@mui/material/styles';
import {
  Stack,
  TextField,
  FormControlLabel,
  Switch,
  Box,
  Typography,
  Alert
} from '@mui/material';
import { IconCircleX } from '@tabler/icons-react';

const EndNodeForm = ({ formData, setFormData }) => {
  const theme = useTheme();

  return (
    <Stack spacing={2}>
      <TextField
        fullWidth
        label="Nome do Nó"
        value={formData.label || ''}
        onChange={(e) => setFormData({ ...formData, label: e.target.value })}
      />

      <TextField
        fullWidth
        multiline
        rows={3}
        label="Mensagem de Encerramento (Opcional)"
        value={formData.message || ''}
        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
        placeholder="Obrigado pelo contato! Até logo."
        helperText="Mensagem opcional enviada antes de encerrar"
      />

      <FormControlLabel
        control={
          <Switch
            checked={formData.closeTicket || false}
            onChange={(e) => setFormData({ ...formData, closeTicket: e.target.checked })}
          />
        }
        label={
          <Box>
            <Typography variant="body2" fontWeight={500}>
              Finalizar conversa
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Fecha o ticket automaticamente ao chegar neste nó
            </Typography>
          </Box>
        }
      />

      <FormControlLabel
        control={
          <Switch
            checked={formData.preventRestart || false}
            onChange={(e) => setFormData({ ...formData, preventRestart: e.target.checked })}
          />
        }
        label={
          <Box>
            <Typography variant="body2" fontWeight={500}>
              Não permitir reiniciar
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Impede que o fluxo reinicie após encerramento
            </Typography>
          </Box>
        }
      />

      <Alert severity="info" icon={<IconCircleX size={20} />}>
        <Typography variant="body2">
          Este é um nó terminal. Nenhuma conexão de saída é permitida.
        </Typography>
      </Alert>
    </Stack>
  );
};

export default EndNodeForm;
