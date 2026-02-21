import { useMemo } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import Divider from '@mui/material/Divider';
import Chip from '@mui/material/Chip';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import Switch from '@mui/material/Switch';
import FormControlLabel from '@mui/material/FormControlLabel';
import Autocomplete from '@mui/material/Autocomplete';

// tabler icons
import { IconClock, IconDice, IconCalendar, IconVariable, IconArrowsShuffle } from '@tabler/icons-react';

// constants
import { SYSTEM_VARIABLES } from './constants';

// ==============================|| INTERVAL NODE FORM CONSTANTS ||============================== //

const TIME_TYPES = {
  FIXED: 'fixed',
  RANDOM: 'random',
  BUSINESS_HOURS: 'business_hours',
  VARIABLE: 'variable'
};

const TIME_UNITS = [
  { value: 'seconds', label: 'Segundos' },
  { value: 'minutes', label: 'Minutos' },
  { value: 'hours', label: 'Horas' },
  { value: 'days', label: 'Dias' }
];

// ==============================|| INTERVAL NODE FORM ||============================== //

const IntervalNodeForm = ({ formData, setFormData, variables = {} }) => {
  const theme = useTheme();

  // Get custom variables for selection
  const customVariables = useMemo(() => {
    const systemNames = SYSTEM_VARIABLES.map(v => v.name);
    return Object.keys(variables).filter(v => !systemNames.includes(v));
  }, [variables]);

  // All variables for selection
  const allVariableOptions = useMemo(() => {
    const systemOpts = SYSTEM_VARIABLES.map(v => ({
      name: v.name,
      label: v.label,
      type: 'system'
    }));
    const customOpts = customVariables.map(v => ({
      name: v,
      label: v,
      type: 'custom'
    }));
    return [...systemOpts, ...customOpts];
  }, [customVariables]);

  // Get time preview text
  const getTimePreview = () => {
    const unit = TIME_UNITS.find(u => u.value === (formData.timeUnit || 'minutes'))?.label?.toLowerCase() || 'minutos';
    const intervalType = formData.intervalType || TIME_TYPES.FIXED;
    
    switch (intervalType) {
      case TIME_TYPES.FIXED:
        return `${formData.fixedTime || 5} ${unit}`;
      case TIME_TYPES.RANDOM:
        return `Entre ${formData.randomMin || 1} e ${formData.randomMax || 10} ${unit}`;
      case TIME_TYPES.BUSINESS_HOURS:
        return `Horário comercial (${formData.businessHoursStart || '09:00'} - ${formData.businessHoursEnd || '18:00'})`;
      case TIME_TYPES.VARIABLE:
        return `Variável: ${formData.variableName || 'não definida'}`;
      default:
        return '';
    }
  };

  const intervalType = formData.intervalType || TIME_TYPES.FIXED;

  return (
    <Stack spacing={2.5}>
      <TextField
        fullWidth
        label="Nome do Nó"
        value={formData.label || ''}
        onChange={(e) => setFormData({ ...formData, label: e.target.value })}
      />

      {/* Tipo de Intervalo */}
      <FormControl fullWidth>
        <InputLabel>Tipo de Intervalo</InputLabel>
        <Select
          value={intervalType}
          label="Tipo de Intervalo"
          onChange={(e) => setFormData({ ...formData, intervalType: e.target.value })}
        >
          <MenuItem value={TIME_TYPES.FIXED}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <IconClock size={18} />
              <span>Tempo Fixo</span>
            </Stack>
          </MenuItem>
          <MenuItem value={TIME_TYPES.RANDOM}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <IconDice size={18} />
              <span>Tempo Aleatório</span>
            </Stack>
          </MenuItem>
          <MenuItem value={TIME_TYPES.BUSINESS_HOURS}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <IconCalendar size={18} />
              <span>Horário Comercial</span>
            </Stack>
          </MenuItem>
          <MenuItem value={TIME_TYPES.VARIABLE}>
            <Stack direction="row" alignItems="center" spacing={1}>
              <IconVariable size={18} />
              <span>Baseado em Variável</span>
            </Stack>
          </MenuItem>
        </Select>
      </FormControl>

      {/* Configuração de Tempo Fixo */}
      {intervalType === TIME_TYPES.FIXED && (
        <Stack direction="row" spacing={2}>
          <TextField
            fullWidth
            type="number"
            label="Tempo"
            value={formData.fixedTime || 5}
            onChange={(e) => setFormData({ ...formData, fixedTime: parseInt(e.target.value) || 1 })}
            slotProps={{ input: { inputProps: { min: 1 } } }}
            sx={{ flex: 2 }}
          />
          <FormControl sx={{ flex: 1, minWidth: 120 }}>
            <InputLabel>Unidade</InputLabel>
            <Select
              value={formData.timeUnit || 'minutes'}
              label="Unidade"
              onChange={(e) => setFormData({ ...formData, timeUnit: e.target.value })}
            >
              {TIME_UNITS.map(unit => (
                <MenuItem key={unit.value} value={unit.value}>{unit.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </Stack>
      )}

      {/* Configuração de Tempo Aleatório */}
      {intervalType === TIME_TYPES.RANDOM && (
        <>
          <Stack direction="row" spacing={2}>
            <TextField
              fullWidth
              type="number"
              label="Tempo Mínimo"
              value={formData.randomMin || 1}
              onChange={(e) => setFormData({ ...formData, randomMin: parseInt(e.target.value) || 1 })}
              slotProps={{ input: { inputProps: { min: 1 } } }}
            />
            <TextField
              fullWidth
              type="number"
              label="Tempo Máximo"
              value={formData.randomMax || 10}
              onChange={(e) => setFormData({ ...formData, randomMax: parseInt(e.target.value) || 1 })}
              slotProps={{ input: { inputProps: { min: 1 } } }}
            />
          </Stack>
          <FormControl fullWidth>
            <InputLabel>Unidade</InputLabel>
            <Select
              value={formData.timeUnit || 'minutes'}
              label="Unidade"
              onChange={(e) => setFormData({ ...formData, timeUnit: e.target.value })}
            >
              {TIME_UNITS.map(unit => (
                <MenuItem key={unit.value} value={unit.value}>{unit.label}</MenuItem>
              ))}
            </Select>
          </FormControl>
        </>
      )}

      {/* Configuração de Horário Comercial */}
      {intervalType === TIME_TYPES.BUSINESS_HOURS && (
        <>
          <Stack direction="row" spacing={2}>
            <TextField
              fullWidth
              type="time"
              label="Horário de Início"
              value={formData.businessHoursStart || '09:00'}
              onChange={(e) => setFormData({ ...formData, businessHoursStart: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              fullWidth
              type="time"
              label="Horário de Fim"
              value={formData.businessHoursEnd || '18:00'}
              onChange={(e) => setFormData({ ...formData, businessHoursEnd: e.target.value })}
              slotProps={{ inputLabel: { shrink: true } }}
            />
          </Stack>
          <Stack direction="row" spacing={2}>
            <FormControlLabel
              control={
                <Switch
                  checked={formData.skipWeekends || false}
                  onChange={(e) => setFormData({ ...formData, skipWeekends: e.target.checked })}
                />
              }
              label="Pular fins de semana"
            />
            <FormControlLabel
              control={
                <Switch
                  checked={formData.skipHolidays || false}
                  onChange={(e) => setFormData({ ...formData, skipHolidays: e.target.checked })}
                />
              }
              label="Pular feriados"
            />
          </Stack>
        </>
      )}

      {/* Configuração de Variável */}
      {intervalType === TIME_TYPES.VARIABLE && (
        <Autocomplete
          options={allVariableOptions}
          value={allVariableOptions.find(v => v.name === formData.variableName) || null}
          onChange={(e, newValue) => setFormData({ ...formData, variableName: newValue?.name || '' })}
          getOptionLabel={(option) => option.label || option.name}
          isOptionEqualToValue={(option, value) => option.name === value?.name}
          groupBy={(option) => option.type === 'system' ? 'Variáveis do Sistema' : 'Variáveis Personalizadas'}
          renderInput={(params) => (
            <TextField
              {...params}
              label="Variável de Tempo"
              placeholder="Selecione uma variável..."
              helperText="A variável deve conter o tempo em segundos"
            />
          )}
          renderOption={(props, option) => {
            const { key, ...otherProps } = props;
            return (
              <Box
                component="li"
                key={key}
                {...otherProps}
                sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}
              >
                <Typography variant="body2">{option.label}</Typography>
                <Chip
                  label={`{{${option.name}}}`}
                  size="small"
                  sx={{
                    height: 20,
                    fontSize: '0.65rem',
                    bgcolor: option.type === 'system' 
                      ? theme.palette.info.light 
                      : theme.palette.secondary.light,
                    color: option.type === 'system'
                      ? theme.palette.info.dark
                      : theme.palette.secondary.dark
                  }}
                />
              </Box>
            );
          }}
          noOptionsText="Nenhuma variável encontrada"
        />
      )}

      <Divider />

      {/* Mensagem durante o intervalo */}
      <FormControlLabel
        control={
          <Switch
            checked={formData.showMessage || false}
            onChange={(e) => setFormData({ ...formData, showMessage: e.target.checked })}
          />
        }
        label="Exibir mensagem durante o intervalo"
      />

      {formData.showMessage && (
        <TextField
          fullWidth
          multiline
          rows={2}
          label="Mensagem"
          value={formData.message || ''}
          onChange={(e) => setFormData({ ...formData, message: e.target.value })}
          placeholder="Mensagem que será exibida durante o intervalo..."
        />
      )}

      <Divider />

      {/* Limite de Execuções (Loop) */}
      <Box
        sx={{
          p: 2,
          borderRadius: 2,
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(25, 118, 210, 0.1)' : 'rgba(25, 118, 210, 0.05)',
          border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(25, 118, 210, 0.3)' : 'rgba(25, 118, 210, 0.2)'}`
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 1 }}>
          <IconArrowsShuffle size={18} color={theme.palette.info.main} />
          <Typography variant="body2" fontWeight={600} color="info.main">
            Limite de Execuções (Loop)
          </Typography>
        </Stack>
        <Typography variant="caption" color="text.secondary">
          Evite loops infinitos limitando o número de execuções. Útil para polling de status.
        </Typography>
      </Box>

      <FormControlLabel
        control={
          <Switch
            checked={formData.enableMaxExecutions || false}
            onChange={(e) => setFormData({ ...formData, enableMaxExecutions: e.target.checked })}
          />
        }
        label="Ativar limite de execuções"
      />

      {formData.enableMaxExecutions && (
        <>
          <Stack direction="row" spacing={2}>
            <TextField
              fullWidth
              type="number"
              label="Máximo de Execuções"
              value={formData.maxExecutions || 10}
              onChange={(e) => setFormData({ ...formData, maxExecutions: parseInt(e.target.value) || 1 })}
              slotProps={{ input: { inputProps: { min: 1 } } }}
              helperText="Número máximo de vezes"
            />
            <TextField
              fullWidth
              label="Variável do Contador"
              value={formData.counterVariableName || 'interval_count'}
              onChange={(e) => setFormData({ ...formData, counterVariableName: e.target.value })}
              helperText="Armazena o contador"
            />
          </Stack>
          <Typography variant="caption" color="text.secondary">
            Quando o limite for atingido, o fluxo seguirá pela saída "max_reached".
          </Typography>
        </>
      )}
    </Stack>
  );
};

export default IntervalNodeForm;
