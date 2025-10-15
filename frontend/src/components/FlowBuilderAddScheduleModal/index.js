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
import { Close, Schedule, CalendarToday, AccessTime } from '@material-ui/icons';
import { toast } from 'react-toastify';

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
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.03)' : 'rgba(0, 0, 0, 0.02)',
    padding: theme.spacing(2),
    borderRadius: theme.spacing(1),
    marginBottom: theme.spacing(2),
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
  dialogTitle: {
    backgroundColor: theme.palette.type === 'dark' ? '#2c2c2c' : '#f5f5f5',
    borderBottom: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : 'rgba(0, 0, 0, 0.1)'}`,
  },
  dialogContent: {
    backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#ffffff',
    padding: theme.spacing(3),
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
      maxWidth="md"
      fullWidth
      aria-labelledby="schedule-modal-title"
    >
      <DialogTitle className={classes.dialogTitle}>
        <Box display="flex" alignItems="center" justifyContent="space-between">
          <Box display="flex" alignItems="center">
            <Schedule style={{ marginRight: 8 }} />
            {labels.title}
          </Box>
          <IconButton onClick={handleClose} size="small">
            <Close />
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
            <FormLabel component="legend">
              <Box display="flex" alignItems="center">
                <CalendarToday style={{ marginRight: 8, fontSize: 20 }} />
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
              <Typography variant="subtitle2" gutterBottom>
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
                  <Typography variant="caption" style={{ marginRight: 8 }}>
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
          <FormLabel component="legend">
            <Box display="flex" alignItems="center" marginBottom={2}>
              <AccessTime style={{ marginRight: 8, fontSize: 20 }} />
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
          
          <Typography variant="body2" color="textSecondary" style={{ marginTop: 8 }}>
            Horário configurado: {hours.padStart(2, '0')}:{minutes.padStart(2, '0')}
          </Typography>
        </Box>
      </DialogContent>

      <DialogActions style={{ padding: 16 }}>
        <Button onClick={handleClose} color="default">
          Cancelar
        </Button>
        <Button
          onClick={handleSave}
          color="primary"
          variant="contained"
          startIcon={<Schedule />}
        >
          {labels.btn}
        </Button>
      </DialogActions>
    </Dialog>
  );
}