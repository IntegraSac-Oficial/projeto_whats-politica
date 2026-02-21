import { useState } from 'react';

// material-ui
import { useTheme } from '@mui/material/styles';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';
import TextField from '@mui/material/TextField';
import MenuItem from '@mui/material/MenuItem';
import Chip from '@mui/material/Chip';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import InputLabel from '@mui/material/InputLabel';
import FormHelperText from '@mui/material/FormHelperText';

// icons
import { IconCalendar, IconClock, IconRepeat } from '@tabler/icons-react';

// ==============================|| SCHEDULE TYPES ||============================== //

const SCHEDULE_TYPES = [
  { value: 'interval', label: 'Intervalo de Dias', description: 'Executar a cada X dias' },
  { value: 'weekly', label: 'Dias da Semana', description: 'Executar em dias específicos' },
  { value: 'monthly', label: 'Dia do Mês', description: 'Executar em um dia específico do mês' }
];

const DAYS_OF_WEEK = [
  { value: 0, label: 'Dom', fullLabel: 'Domingo' },
  { value: 1, label: 'Seg', fullLabel: 'Segunda' },
  { value: 2, label: 'Ter', fullLabel: 'Terça' },
  { value: 3, label: 'Qua', fullLabel: 'Quarta' },
  { value: 4, label: 'Qui', fullLabel: 'Quinta' },
  { value: 5, label: 'Sex', fullLabel: 'Sexta' },
  { value: 6, label: 'Sáb', fullLabel: 'Sábado' }
];

// ==============================|| SCHEDULE NODE FORM ||============================== //

const ScheduleNodeForm = ({ formData, setFormData }) => {
  const theme = useTheme();

  // Get schedule type
  const scheduleType = formData.scheduleType || 'interval';
  const daysOfWeek = formData.daysOfWeek || [];

  // Handle days of week toggle
  const handleDaysOfWeekChange = (event, newDays) => {
    setFormData({ ...formData, daysOfWeek: newDays || [] });
  };

  // Get schedule summary
  const getScheduleSummary = () => {
    const time = formData.scheduleAt || '12:00';
    
    if (scheduleType === 'interval') {
      const days = formData.days || 1;
      return `A cada ${days} dia${days > 1 ? 's' : ''} às ${time}`;
    }
    
    if (scheduleType === 'weekly') {
      if (daysOfWeek.length === 0) return 'Nenhum dia selecionado';
      const dayNames = daysOfWeek
        .sort((a, b) => a - b)
        .map(d => DAYS_OF_WEEK.find(day => day.value === d)?.label)
        .join(', ');
      return `${dayNames} às ${time}`;
    }
    
    if (scheduleType === 'monthly') {
      const dayOfMonth = formData.dayOfMonth || 1;
      return `Dia ${dayOfMonth} de cada mês às ${time}`;
    }
    
    return 'Não configurado';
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
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(245, 158, 11, 0.05)',
          border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(245, 158, 11, 0.3)' : 'rgba(245, 158, 11, 0.2)'}`
        }}
      >
        <Stack direction="row" alignItems="flex-start" spacing={1}>
          <IconCalendar size={18} style={{ color: '#F59E0B', marginTop: 2 }} />
          <Box>
            <Typography variant="body2" fontWeight={600} sx={{ color: '#F59E0B', mb: 0.5 }}>
              Agendamento
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Agenda a execução do fluxo para dias e horários específicos.
            </Typography>
          </Box>
        </Stack>
      </Box>

      {/* Schedule Type */}
      <TextField
        fullWidth
        select
        label="Tipo de Agendamento"
        value={scheduleType}
        onChange={(e) => setFormData({ ...formData, scheduleType: e.target.value, daysOfWeek: [] })}
      >
        {SCHEDULE_TYPES.map((type) => (
          <MenuItem key={type.value} value={type.value}>
            <Stack>
              <Typography variant="body2">{type.label}</Typography>
              <Typography variant="caption" color="text.secondary">{type.description}</Typography>
            </Stack>
          </MenuItem>
        ))}
      </TextField>

      {/* Interval Days */}
      {scheduleType === 'interval' && (
        <TextField
          fullWidth
          type="number"
          label="Intervalo (dias)"
          value={formData.days || 1}
          onChange={(e) => setFormData({ ...formData, days: Math.max(1, parseInt(e.target.value) || 1) })}
          slotProps={{ input: { inputProps: { min: 1, max: 365 } } }}
          helperText="Executar a cada X dias"
        />
      )}

      {/* Days of Week */}
      {scheduleType === 'weekly' && (
        <Box>
          <InputLabel sx={{ mb: 1 }}>Dias da Semana</InputLabel>
          <ToggleButtonGroup
            value={daysOfWeek}
            onChange={handleDaysOfWeekChange}
            aria-label="dias da semana"
            sx={{ 
              display: 'flex', 
              flexWrap: 'wrap',
              gap: 0.5,
              '& .MuiToggleButton-root': {
                flex: '1 0 auto',
                minWidth: 44,
                py: 1,
                border: `1px solid ${theme.palette.divider}`,
                '&.Mui-selected': {
                  bgcolor: '#F59E0B',
                  color: '#fff',
                  '&:hover': {
                    bgcolor: '#D97706'
                  }
                }
              }
            }}
          >
            {DAYS_OF_WEEK.map((day) => (
              <ToggleButton key={day.value} value={day.value} aria-label={day.fullLabel}>
                {day.label}
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <FormHelperText>Selecione os dias em que o fluxo será executado</FormHelperText>
        </Box>
      )}

      {/* Day of Month */}
      {scheduleType === 'monthly' && (
        <TextField
          fullWidth
          type="number"
          label="Dia do Mês"
          value={formData.dayOfMonth || 1}
          onChange={(e) => setFormData({ ...formData, dayOfMonth: Math.max(1, Math.min(31, parseInt(e.target.value) || 1)) })}
          slotProps={{ input: { inputProps: { min: 1, max: 31 } } }}
          helperText="Dia do mês para executar (1-31)"
        />
      )}

      {/* Time */}
      <TextField
        fullWidth
        type="time"
        label="Horário de Execução"
        value={formData.scheduleAt || '12:00'}
        onChange={(e) => setFormData({ ...formData, scheduleAt: e.target.value })}
        slotProps={{
          inputLabel: { shrink: true }
        }}
        helperText="Horário em que o fluxo será executado"
      />

      {/* Schedule Summary */}
      <Box
        sx={{
          p: 1.5,
          borderRadius: 2,
          bgcolor: theme.palette.mode === 'dark' ? 'rgba(0, 0, 0, 0.2)' : 'rgba(0, 0, 0, 0.03)',
          border: `1px solid ${theme.palette.divider}`
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1}>
          <IconRepeat size={16} style={{ color: '#F59E0B' }} />
          <Typography variant="caption" color="text.secondary">
            Resumo:
          </Typography>
          <Chip
            label={getScheduleSummary()}
            size="small"
            icon={<IconClock size={12} />}
            sx={{
              bgcolor: 'rgba(245, 158, 11, 0.1)',
              color: '#F59E0B',
              fontWeight: 500,
              '& .MuiChip-icon': { color: '#F59E0B' }
            }}
          />
        </Stack>
      </Box>
    </Stack>
  );
};

export default ScheduleNodeForm;
