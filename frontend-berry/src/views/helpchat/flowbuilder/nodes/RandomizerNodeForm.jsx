import { useState, useEffect, useMemo } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Button from '@mui/material/Button';
import IconButton from '@mui/material/IconButton';
import Chip from '@mui/material/Chip';
import Slider from '@mui/material/Slider';
import Alert from '@mui/material/Alert';

// icons
import { IconArrowsShuffle, IconTrash, IconPlus, IconDice, IconAlertTriangle } from '@tabler/icons-react';

// ==============================|| RANDOMIZER NODE FORM ||============================== //

const RandomizerNodeForm = ({ formData, setFormData }) => {
  const theme = useTheme();

  // Initialize outputs if empty, with backward compat from percentages
  useEffect(() => {
    if (!formData.outputs || formData.outputs.length === 0) {
      // Backward compat: reconstruct outputs from percentages if available
      if (formData.percentages && formData.percentages.length > 0) {
        const reconstructed = formData.percentages.map((weight, idx) => ({
          id: (idx + 1).toString(),
          label: `Saída ${String.fromCharCode(65 + idx)}`,
          weight
        }));
        setFormData({
          ...formData,
          outputs: reconstructed,
          percentages: formData.percentages
        });
      } else {
        const defaultOutputs = [
          { id: '1', label: 'Saída A', weight: 50 },
          { id: '2', label: 'Saída B', weight: 50 }
        ];
        setFormData({
          ...formData,
          outputs: defaultOutputs,
          percentages: [50, 50]
        });
      }
    } else if (!formData.percentages) {
      // Outputs exist but percentages missing — sync percentages
      setFormData({
        ...formData,
        percentages: formData.outputs.map(o => o.weight)
      });
    }
  }, []);

  // Calculate total weight
  const totalWeight = useMemo(() => {
    return (formData.outputs || []).reduce((sum, o) => sum + (o.weight || 0), 0);
  }, [formData.outputs]);

  // Check if total is valid
  const isValidTotal = totalWeight === 100;
  const isOverLimit = totalWeight > 100;

  // Calculate percentage for each output
  const getPercentage = (weight) => {
    if (totalWeight === 0) return 0;
    return ((weight / totalWeight) * 100).toFixed(1);
  };

  // Add new output
  const handleAddOutput = () => {
    const newId = Date.now().toString();
    const currentOutputs = formData.outputs || [];
    const newLabel = `Saída ${String.fromCharCode(65 + currentOutputs.length)}`; // A, B, C, D...
    const newOutputs = [...currentOutputs, { id: newId, label: newLabel, weight: 0 }];
    
    setFormData({
      ...formData,
      outputs: newOutputs,
      percentages: newOutputs.map(o => o.weight)
    });
  };

  // Remove output
  const handleRemoveOutput = (id) => {
    const newOutputs = (formData.outputs || []).filter(o => o.id !== id);
    setFormData({ ...formData, outputs: newOutputs, percentages: newOutputs.map(o => o.weight) });
  };

  // Update output
  const handleOutputChange = (id, field, value) => {
    const newOutputs = (formData.outputs || []).map(o =>
      o.id === id ? { ...o, [field]: value } : o
    );
    setFormData({ ...formData, outputs: newOutputs, percentages: newOutputs.map(o => o.weight) });
  };

  // Update weight directly (no auto-adjustment)
  const handleWeightChange = (id, newWeight) => {
    const weight = Math.max(0, Math.min(100, newWeight)); // Clamp between 0-100
    handleOutputChange(id, 'weight', weight);
  };

  // Distribute weights equally
  const handleDistributeEqually = () => {
    const outputs = formData.outputs || [];
    const equalWeight = Math.floor(100 / outputs.length);
    const remainder = 100 - (equalWeight * outputs.length);
    
    const adjustedOutputs = outputs.map((o, idx) => ({
      ...o,
      weight: idx === 0 ? equalWeight + remainder : equalWeight // First one gets remainder
    }));
    setFormData({ ...formData, outputs: adjustedOutputs, percentages: adjustedOutputs.map(o => o.weight) });
  };

  // Get color for output based on index
  const getOutputColor = (index) => {
    const colors = ['#3B82F6', '#22C55E', '#F59E0B', '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];
    return colors[index % colors.length];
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
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(96, 125, 139, 0.1)' : 'rgba(96, 125, 139, 0.05)',
          border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(96, 125, 139, 0.3)' : 'rgba(96, 125, 139, 0.2)'}`
        }}
      >
        <Stack direction="row" alignItems="flex-start" spacing={1}>
          <IconDice size={18} style={{ color: '#607D8B', marginTop: 2 }} />
          <Box>
            <Typography variant="body2" fontWeight={600} sx={{ color: '#607D8B', mb: 0.5 }}>
              Randomizador
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Distribui o fluxo aleatoriamente entre as saídas com base nos pesos definidos. Útil para testes A/B e distribuição de carga.
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* Total Weight Status */}
      <Box
        sx={{
          p: 1.5,
          borderRadius: 2,
          bgcolor: isValidTotal 
            ? (theme.palette.mode === 'dark' ? 'rgba(34, 197, 94, 0.1)' : 'rgba(34, 197, 94, 0.05)')
            : isOverLimit
            ? (theme.palette.mode === 'dark' ? 'rgba(239, 68, 68, 0.1)' : 'rgba(239, 68, 68, 0.05)')
            : (theme.palette.mode === 'dark' ? 'rgba(249, 115, 22, 0.1)' : 'rgba(249, 115, 22, 0.05)'),
          border: `1px solid ${isValidTotal ? 'rgba(34, 197, 94, 0.3)' : isOverLimit ? 'rgba(239, 68, 68, 0.3)' : 'rgba(249, 115, 22, 0.3)'}`
        }}
      >
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Stack direction="row" alignItems="center" spacing={1}>
            {!isValidTotal && <IconAlertTriangle size={16} color={isOverLimit ? '#EF4444' : '#F97316'} />}
            <Typography 
              variant="body2" 
              fontWeight={600}
              sx={{ color: isValidTotal ? '#22C55E' : isOverLimit ? '#EF4444' : '#F97316' }}
            >
              Total: {totalWeight}%
            </Typography>
          </Stack>
          <Typography variant="caption" color="text.secondary">
            {isValidTotal 
              ? '✓ Soma correta' 
              : isOverLimit 
              ? `Excede em ${totalWeight - 100}%` 
              : `Faltam ${100 - totalWeight}%`
            }
          </Typography>
        </Stack>
      </Box>

      {/* Distribution Preview */}
      <Box sx={{ mb: 1 }}>
        <Stack direction="row" spacing={0.5} sx={{ height: 8, borderRadius: 1, overflow: 'hidden' }}>
          {(formData.outputs || []).map((output, index) => (
            <Box
              key={output.id}
              sx={{
                flex: output.weight || 1,
                bgcolor: getOutputColor(index),
                transition: 'flex 0.3s ease'
              }}
            />
          ))}
        </Stack>
      </Box>

      {/* Outputs */}
      <Stack spacing={2}>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <Typography variant="subtitle2" color="text.secondary">
            Saídas ({(formData.outputs || []).length})
          </Typography>
          <Button
            size="small"
            variant="text"
            onClick={handleDistributeEqually}
            sx={{ fontSize: '0.75rem' }}
          >
            Distribuir Igualmente
          </Button>
        </Stack>

        {(formData.outputs || []).map((output, index) => (
          <Box
            key={output.id}
            sx={{
              p: 2,
              borderRadius: 2,
              bgcolor: theme.palette.mode === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
              border: `1px solid ${theme.palette.divider}`,
              borderLeft: `4px solid ${getOutputColor(index)}`
            }}
          >
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1} alignItems="center">
                <Chip
                  label={String.fromCharCode(65 + index)}
                  size="small"
                  sx={{
                    bgcolor: getOutputColor(index),
                    color: '#fff',
                    fontWeight: 600,
                    minWidth: 28
                  }}
                />
                <TextField
                  size="small"
                  label="Nome da Saída"
                  value={output.label}
                  onChange={(e) => handleOutputChange(output.id, 'label', e.target.value)}
                  placeholder={`Saída ${String.fromCharCode(65 + index)}`}
                  sx={{ flex: 1 }}
                />
                <Chip
                  label={`${output.weight || 0}%`}
                  size="small"
                  variant="outlined"
                  sx={{
                    borderColor: getOutputColor(index),
                    color: getOutputColor(index),
                    fontWeight: 600,
                    minWidth: 60
                  }}
                />
                <IconButton
                  size="small"
                  color="error"
                  onClick={() => handleRemoveOutput(output.id)}
                  disabled={(formData.outputs || []).length <= 2}
                >
                  <IconTrash size={16} />
                </IconButton>
              </Stack>

              <Stack direction="row" spacing={2} alignItems="center">
                <Typography variant="caption" color="text.secondary" sx={{ minWidth: 40 }}>
                  Peso:
                </Typography>
                <Slider
                  value={output.weight || 0}
                  onChange={(e, value) => handleWeightChange(output.id, value)}
                  min={0}
                  max={100}
                  sx={{
                    flex: 1,
                    color: getOutputColor(index),
                    '& .MuiSlider-thumb': {
                      width: 16,
                      height: 16
                    }
                  }}
                />
                <TextField
                  size="small"
                  type="number"
                  value={output.weight || 0}
                  onChange={(e) => handleWeightChange(output.id, parseInt(e.target.value) || 0)}
                  slotProps={{ input: { inputProps: { min: 0, max: 100 } } }}
                  sx={{ width: 70 }}
                />
              </Stack>
            </Stack>
          </Box>
        ))}

        {/* Add new output button */}
        <Button
          variant="outlined"
          startIcon={<IconPlus size={16} />}
          onClick={handleAddOutput}
          disabled={(formData.outputs || []).length >= 8}
          fullWidth
          sx={{
            borderStyle: 'dashed',
            borderColor: theme.palette.divider,
            color: 'text.secondary',
            '&:hover': { borderColor: '#607D8B', color: '#607D8B', bgcolor: 'rgba(96, 125, 139, 0.05)' }
          }}
        >
          Adicionar Saída
        </Button>

        <Typography variant="caption" color="text.secondary" textAlign="center">
          Mínimo de 2 saídas, máximo de 8. A soma dos pesos deve ser 100%.
        </Typography>
      </Stack>
    </Stack>
  );
};

export default RandomizerNodeForm;
