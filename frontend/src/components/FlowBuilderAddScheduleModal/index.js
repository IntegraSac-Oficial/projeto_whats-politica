import React, { useState, useEffect, useRef } from 'react';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormLabel,
  IconButton,
  Radio,
  RadioGroup,
  TextField,
  Checkbox,
  Chip,
  FormGroup,
  InputAdornment,
  Stack,
  Typography,
  Box,
  Grid
} from '@material-ui/core';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import {
  FiX,
  FiClock,
  FiCalendar,
  FiWatch
} from 'react-icons/fi';
import { toast } from 'react-toastify';
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';

// Array com os dias da semana
const daysOfWeeksArray = [
  { value: 0, label: 'Domingo' },
  { value: 1, label: 'Segunda-feira' },
  { value: 2, label: 'Terça-feira' },
  { value: 3, label: 'Quarta-feira' },
  { value: 4, label: 'Quinta-feira' },
  { value: 5, label: 'Sexta-feira' },
  { value: 6, label: 'Sábado' }
];

const useStyles = makeStyles(theme => ({
  root: {
    flexWrap: 'wrap',
  },
  formControl: {
    marginBottom: theme.spacing(2),
    width: '100%',
  },
  sectionContainer: {
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : 'rgba(248, 250, 252, 0.8)',
    padding: '20px',
    borderRadius: '16px',
    marginBottom: '20px',
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
    backdropFilter: 'blur(10px)',
    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
    '&:hover': {
      borderColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.12)' : 'rgba(0, 0, 0, 0.1)',
      boxShadow: theme.palette.type === 'dark' 
        ? '0 4px 12px rgba(0, 0, 0, 0.2)' 
        : '0 4px 12px rgba(0, 0, 0, 0.04)',
    },
  },
  timeContainer: {
    display: 'flex',
    gap: theme.spacing(1),
    alignItems: 'center',
  },
  chipContainer: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: theme.spacing(0.5),
    marginTop: theme.spacing(1),
  },
  dialogContent: {
    padding: '28px',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
    backdropFilter: 'blur(20px)',
  },
  modernButton: {
    borderRadius: '12px',
    textTransform: 'none',
    fontWeight: 600,
    padding: '10px 20px',
    fontSize: '14px',
    letterSpacing: '-0.01em',
    transition: 'all 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
    boxShadow: 'none',
    '&:hover': {
      transform: 'translateY(-1px)',
      boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    },
  },
}));

export default function FlowBuilderAddScheduleModal({
  open,
  onSave,
  onUpdate,
  data,
  close,
  variables,
  setVariables,
}) {
  const classes = useStyles();
  const theme = useTheme();
  const isMounted = useRef(true);
  
  // Obter cor da categoria do node (schedule está na categoria Avançados - índigo)
  const nodeCategoryColor = getNodeColorByCategory('schedule');
  const darkMode = theme.palette.type === 'dark';

  const [activeModal, setActiveModal] = useState(false);
  const [scheduleType, setScheduleType] = useState('days');
  const [days, setDays] = useState(1);
  const [daysOfWeek, setDaysOfWeek] = useState([]);
  const [hours, setHours] = useState('12');
  const [minutes, setMinutes] = useState('00');
  const [nodeName, setNodeName] = useState('');
  
  const [labels, setLabels] = useState({
    title: 'Adicionar Agendamento',
    btn: 'Salvar',
  });

  useEffect(() => {
    if (open === 'edit') {
      if (!data) {
        toast.error('Não é possível editar agendamento sem dados');
        return;
      }

      setLabels({
        title: 'Editar Agendamento',
        btn: 'Atualizar',
      });

      setNodeName(data.name || '');

      if (data.data?.days !== undefined) {
        setScheduleType('days');
        setDays(data.data.days);
      } else {
        setScheduleType('weekdays');
        setDaysOfWeek(data.data?.daysOfWeek || []);
      }

      if (data.data?.scheduleAt) {
        const [h, m] = data.data.scheduleAt.split(':');
        setHours(h);
        setMinutes(m);
      } else {
        setHours('12');
        setMinutes('00');
      }

      setActiveModal(true);
    } else if (open === 'create') {
      setLabels({
        title: 'Adicionar Agendamento',
        btn: 'Salvar',
      });

      setNodeName('');
      setScheduleType('days');
      setDays(1);
      setDaysOfWeek([]);
      setHours('12');
      setMinutes('00');
      setActiveModal(true);
    } else {
      setActiveModal(false);
    }
  }, [open, data]);

  useEffect(() => {
    return () => {
      isMounted.current = false;
    };
  }, []);

  const handleClose = () => {
    close(null);
    setActiveModal(false);
  };

  const handleSave = async () => {
    if (!nodeName.trim()) {
      toast.error('Nome do nó é obrigatório');
      return;
    }

    if (scheduleType === 'weekdays' && daysOfWeek.length === 0) {
      toast.error('Selecione pelo menos um dia da semana');
      return;
    }

    if (scheduleType === 'days' && (days < 1 || days > 365)) {
      toast.error('Número de dias deve estar entre 1 e 365');
      return;
    }

    const formattedHours = hours.padStart(2, '0');
    const formattedMinutes = minutes.padStart(2, '0');
    const formattedTime = `${formattedHours}:${formattedMinutes}`;

    const scheduleData = {
      scheduleAt: formattedTime,
      ...(scheduleType === 'weekdays' ? { daysOfWeek } : { days }),
    };

    if (open === 'edit') {
      if (!data) {
        toast.error('Não é possível atualizar agendamento sem dados');
        return;
      }

      handleClose();

      onUpdate({
        ...data,
        name: nodeName,
        data: scheduleData,
      });
    } else if (open === 'create') {
      handleClose();
      onSave({
        name: nodeName,
        ...scheduleData,
      });
    }
  };

  const handleDayToggle = (dayValue) => {
    if (daysOfWeek.includes(dayValue)) {
      setDaysOfWeek(daysOfWeek.filter(day => day !== dayValue));
    } else {
      setDaysOfWeek([...daysOfWeek, dayValue]);
    }
  };

  const handleScheduleTypeChange = (event) => {
    setScheduleType(event.target.value);
    if (event.target.value === 'days') {
      setDaysOfWeek([]);
    } else {
      setDays(1);
    }
  };

  const handleHoursChange = (event) => {
    const value = parseInt(event.target.value);
    if (!isNaN(value) && value >= 0 && value <= 23) {
      setHours(value.toString());
    }
  };

  const handleMinutesChange = (event) => {
    const value = parseInt(event.target.value);
    if (!isNaN(value) && value >= 0 && value <= 59) {
      setMinutes(value.toString());
    }
  };

  const handleDaysChange = (event) => {
    const value = parseInt(event.target.value);
    if (!isNaN(value) && value >= 1 && value <= 365) {
      setDays(value);
    }
  };

  return (
    <Dialog
      open={activeModal}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      aria-labelledby="schedule-modal-title"
      PaperProps={{
        style: {
          borderRadius: '24px',
          overflow: 'hidden',
          boxShadow: darkMode 
            ? '0 20px 60px rgba(0, 0, 0, 0.5)' 
            : '0 20px 60px rgba(0, 0, 0, 0.15)',
          background: darkMode 
            ? 'linear-gradient(180deg, #1e1e1e 0%, #2c2c2c 100%)' 
            : 'linear-gradient(180deg, #ffffff 0%, #f8fafc 100%)',
          border: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.08)'}`,
        }
      }}
    >
      <DialogTitle
        style={{
          background: darkMode 
            ? `linear-gradient(135deg, ${nodeCategoryColor}20 0%, ${nodeCategoryColor}10 100%)` 
            : `linear-gradient(135deg, ${nodeCategoryColor}15 0%, ${nodeCategoryColor}08 100%)`,
          borderBottom: `2px solid ${nodeCategoryColor}40`,
          padding: '20px 28px',
          margin: 0,
          position: 'relative',
          overflow: 'hidden',
          backdropFilter: 'blur(20px)',
        }}
      >
        {/* Efeito de brilho sutil */}
        <Box
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '3px',
            background: `linear-gradient(90deg, transparent 0%, ${nodeCategoryColor} 50%, transparent 100%)`,
            opacity: 0.6,
          }}
        />
        
        <Box style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', zIndex: 1 }}>
          <Typography 
            variant="h6" 
            style={{ 
              fontWeight: 700,
              fontSize: '20px',
              letterSpacing: '-0.02em',
              color: darkMode ? 'rgba(255, 255, 255, 0.95)' : '#1e293b',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
            }}
          >
            <FiClock style={{ fontSize: '24px', color: nodeCategoryColor }} />
            {labels.title}
          </Typography>
          <IconButton
            onClick={handleClose}
            size="small"
            style={{ 
              color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b',
              padding: '8px',
              borderRadius: '10px',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = darkMode ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.06)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'transparent';
            }}
          >
            <FiX style={{ fontSize: '20px' }} />
          </IconButton>
        </Box>
      </DialogTitle>

      <DialogContent className={classes.dialogContent}>
        <Box className={classes.sectionContainer}>
          <TextField
            label="Nome do Nó"
            value={nodeName}
            onChange={(e) => setNodeName(e.target.value)}
            fullWidth
            variant="outlined"
            margin="normal"
            required
            placeholder="Ex: Agendamento de Follow-up"
          />
        </Box>

        <Box className={classes.sectionContainer}>
          <FormControl component="fieldset" className={classes.formControl}>
            <FormLabel component="legend" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b', marginBottom: '12px' }}>
              <Box display="flex" alignItems="center">
                <FiCalendar style={{ marginRight: 8, fontSize: 20, color: nodeCategoryColor }} />
                Tipo de agendamento
              </Box>
            </FormLabel>
            <RadioGroup
              value={scheduleType}
              onChange={handleScheduleTypeChange}
              row
            >
              <FormControlLabel
                value="days"
                control={<Radio color="primary" />}
                label="Após X dias"
              />
              <FormControlLabel
                value="weekdays"
                control={<Radio color="primary" />}
                label="Em dias específicos da semana"
              />
            </RadioGroup>
          </FormControl>

          {scheduleType === 'days' && (
            <TextField
              label="Número de dias"
              type="number"
              value={days}
              onChange={handleDaysChange}
              InputProps={{
                inputProps: { min: 1, max: 365 },
                endAdornment: <InputAdornment position="end">dia(s)</InputAdornment>
              }}
              fullWidth
              variant="outlined"
              margin="normal"
              helperText="Entre 1 e 365 dias"
            />
          )}

          {scheduleType === 'weekdays' && (
            <Box>
              <Typography variant="subtitle2" gutterBottom style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                Selecione os dias da semana:
              </Typography>
              <FormGroup row>
                {daysOfWeeksArray.map((day) => (
                  <FormControlLabel
                    key={day.value}
                    control={
                      <Checkbox
                        checked={daysOfWeek.includes(day.value)}
                        onChange={() => handleDayToggle(day.value)}
                        color="primary"
                      />
                    }
                    label={day.label}
                  />
                ))}
              </FormGroup>
              
              {daysOfWeek.length > 0 && (
                <Box className={classes.chipContainer}>
                  <Typography variant="caption" style={{ marginRight: 8, color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                    Dias selecionados:
                  </Typography>
                  {daysOfWeek.map((dayValue) => (
                    <Chip
                      key={dayValue}
                      label={daysOfWeeksArray.find(day => day.value === dayValue)?.label}
                      onDelete={() => handleDayToggle(dayValue)}
                      color="primary"
                      size="small"
                    />
                  ))}
                </Box>
              )}
            </Box>
          )}
        </Box>

        <Box className={classes.sectionContainer}>
          <FormLabel component="legend" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b', marginBottom: '12px' }}>
            <Box display="flex" alignItems="center" marginBottom={2}>
              <FiWatch style={{ marginRight: 8, fontSize: 20, color: nodeCategoryColor }} />
              Horário de execução
            </Box>
          </FormLabel>
          
          <Grid container spacing={2} alignItems="center">
            <Grid item xs={5}>
              <TextField
                label="Horas"
                type="number"
                value={hours}
                onChange={handleHoursChange}
                InputProps={{
                  inputProps: { min: 0, max: 23 }
                }}
                fullWidth
                variant="outlined"
                helperText="0-23"
              />
            </Grid>
            <Grid item xs={1}>
              <Typography variant="h6" align="center">:</Typography>
            </Grid>
            <Grid item xs={5}>
              <TextField
                label="Minutos"
                type="number"
                value={minutes}
                onChange={handleMinutesChange}
                InputProps={{
                  inputProps: { min: 0, max: 59 }
                }}
                fullWidth
                variant="outlined"
                helperText="0-59"
              />
            </Grid>
          </Grid>
          
          <Typography variant="body2" style={{ marginTop: 8, color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
            Horário configurado: {hours.padStart(2, '0')}:{minutes.padStart(2, '0')}
          </Typography>
        </Box>
      </DialogContent>

      <DialogActions
        style={{
          padding: '20px 28px',
          borderTop: `1px solid ${darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)'}`,
          flexShrink: 0,
          background: darkMode 
            ? 'linear-gradient(135deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.02) 100%)' 
            : 'linear-gradient(135deg, rgba(248, 250, 252, 0.8) 0%, rgba(241, 245, 249, 0.6) 100%)',
          justifyContent: 'flex-end',
          gap: '12px',
          backdropFilter: 'blur(20px)',
        }}
      >
        <Button 
          onClick={handleClose} 
          variant="outlined"
          className={classes.modernButton}
          style={{
            color: '#ef4444',
            borderColor: 'rgba(239, 68, 68, 0.3)',
            backgroundColor: 'rgba(239, 68, 68, 0.05)',
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-1px)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.5)';
            e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.1)';
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = 'none';
            e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.3)';
            e.currentTarget.style.backgroundColor = 'rgba(239, 68, 68, 0.05)';
          }}
        >
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          variant="contained"
          className={classes.modernButton}
          style={{
            background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
            color: '#fff',
            boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.transform = 'translateY(-1px)';
            e.currentTarget.style.boxShadow = `0 6px 20px ${theme.palette.primary.main}40`;
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = `0 4px 12px ${theme.palette.primary.main}30`;
          }}
          startIcon={<FiClock style={{ fontSize: '18px' }} />}
        >
          {labels.btn}
        </Button>
      </DialogActions>
    </Dialog>
  );
}