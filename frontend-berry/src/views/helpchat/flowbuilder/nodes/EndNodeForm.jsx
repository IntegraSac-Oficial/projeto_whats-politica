import { useEffect, useMemo } from 'react';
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
  Alert
} from '@mui/material';
import { IconCircleX } from '@tabler/icons-react';

const EndNodeForm = ({ formData, setFormData }) => {
  const theme = useTheme();

  // Synchronous backward compatibility: derive action from old boolean fields if needed
  const resolvedAction = useMemo(() => {
    // If action already exists as a string, use it directly
    if (typeof formData.action === 'string' && formData.action) {
      return formData.action;
    }
    // Convert old boolean fields to action string
    if (formData.closeTicket !== undefined || formData.preventRestart !== undefined) {
      if (formData.closeTicket && formData.preventRestart) {
        return 'stop_flow_and_close';
      }
      if (formData.closeTicket) {
        return 'close_ticket';
      }
      return 'stop_flow';
    }
    // Default
    return 'close_ticket';
  }, [formData.action, formData.closeTicket, formData.preventRestart]);

  // Sync resolved action back to formData once (replaces the old useEffect)
  useEffect(() => {
    if (formData.action !== resolvedAction) {
      const { closeTicket, preventRestart, ...rest } = formData;
      setFormData({ ...rest, action: resolvedAction });
    }
  }, [resolvedAction]);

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

      <FormControl fullWidth>
        <InputLabel>Ação de Encerramento</InputLabel>
        <Select
          value={resolvedAction}
          label="Ação de Encerramento"
          onChange={(e) => setFormData({ ...formData, action: e.target.value })}
        >
          <MenuItem value="close_ticket">
            <Box>
              <Typography variant="body2" fontWeight={500}>Finalizar conversa</Typography>
              <Typography variant="caption" color="text.secondary">Fecha o ticket automaticamente</Typography>
            </Box>
          </MenuItem>
          <MenuItem value="stop_flow">
            <Box>
              <Typography variant="body2" fontWeight={500}>Parar fluxo</Typography>
              <Typography variant="caption" color="text.secondary">Para o fluxo mas mantém o ticket aberto</Typography>
            </Box>
          </MenuItem>
          <MenuItem value="stop_flow_and_close">
            <Box>
              <Typography variant="body2" fontWeight={500}>Parar fluxo e finalizar conversa</Typography>
              <Typography variant="caption" color="text.secondary">Para o fluxo e fecha o ticket</Typography>
            </Box>
          </MenuItem>
        </Select>
      </FormControl>

      <Alert severity="info" icon={<IconCircleX size={20} />}>
        <Typography variant="body2">
          Este é um nó terminal. Nenhuma conexão de saída é permitida.
        </Typography>
      </Alert>
    </Stack>
  );
};

export default EndNodeForm;
