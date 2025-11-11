import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  TextField,
  Typography,
  Box,
  IconButton,
  Grid,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  FormControlLabel,
  Switch,
  Divider,
  Paper,
  Chip
} from '@material-ui/core';
import {
  Close,
  Schedule,
  Timer,
  AccessTime,
  Info
} from '@mui/icons-material';
import { makeStyles } from '@material-ui/core/styles';
import FlowBuilderVariablesButton from '../FlowBuilderVariablesButton';

const useStyles = makeStyles((theme) => ({
  dialogTitle: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: theme.spacing(2, 3),
    backgroundColor: '#f5f5f5',
    borderBottom: '1px solid #e0e0e0'
  },
  titleContent: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1)
  },
  dialogContent: {
    padding: theme.spacing(3),
    minHeight: 400,
    minWidth: 600
  },
  section: {
    marginBottom: theme.spacing(3)
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 600,
    marginBottom: theme.spacing(2),
    color: '#333'
  },
  infoBox: {
    padding: theme.spacing(2),
    backgroundColor: '#e3f2fd',
    borderRadius: 8,
    border: '1px solid #bbdefb',
    marginBottom: theme.spacing(2)
  },
  previewBox: {
    padding: theme.spacing(2),
    backgroundColor: '#f8f9fa',
    borderRadius: 8,
    border: '1px solid #e0e0e0'
  },
  timeTypeCard: {
    padding: theme.spacing(2),
    border: '2px solid #e0e0e0',
    borderRadius: 8,
    cursor: 'pointer',
    transition: 'all 0.2s',
    '&:hover': {
      borderColor: theme.palette.primary.main,
      backgroundColor: '#f5f5f5'
    },
    '&.selected': {
      borderColor: theme.palette.primary.main,
      backgroundColor: theme.palette.primary.light + '20'
    }
  },
  timeInput: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1)
  }
}));

const TIME_TYPES = {
  FIXED: 'fixed',
  RANDOM: 'random',
  BUSINESS_HOURS: 'business_hours',
  VARIABLE: 'variable'
};

const TIME_UNITS = {
  SECONDS: 'seconds',
  MINUTES: 'minutes',
  HOURS: 'hours',
  DAYS: 'days'
};

export default function FlowBuilderIntervalModal({
  open,
  close,
  onSave,
  onUpdate,
  data,
  variables,
  setVariables
}) {
  const classes = useStyles();
  const [nodeData, setNodeData] = useState({
    name: '',
    intervalType: TIME_TYPES.FIXED,
    fixedTime: 5,
    timeUnit: TIME_UNITS.MINUTES,
    randomMin: 1,
    randomMax: 10,
    businessHoursStart: '09:00',
    businessHoursEnd: '18:00',
    variableName: '',
    skipWeekends: false,
    skipHolidays: false,
    message: '',
    showMessage: false,
    enableMaxExecutions: false,
    maxExecutions: 10,
    counterVariableName: 'interval_count',
    counterInitialValue: 0,
    ...data
  });

  useEffect(() => {
    if (data) {
      // Se estamos editando um nó existente, os dados estão em data.data
      // Se estamos criando um novo nó, os dados estão diretamente em data
      const nodeData = data.data || data;
      
      setNodeData({
        name: nodeData.name || '',
        intervalType: nodeData.intervalType || TIME_TYPES.FIXED,
        fixedTime: nodeData.fixedTime || 5,
        timeUnit: nodeData.timeUnit || TIME_UNITS.MINUTES,
        randomMin: nodeData.randomMin || 1,
        randomMax: nodeData.randomMax || 10,
        businessHoursStart: nodeData.businessHoursStart || '09:00',
        businessHoursEnd: nodeData.businessHoursEnd || '18:00',
        variableName: nodeData.variableName || '',
        skipWeekends: nodeData.skipWeekends || false,
        skipHolidays: nodeData.skipHolidays || false,
        message: nodeData.message || '',
        showMessage: nodeData.showMessage || false,
        enableMaxExecutions: nodeData.enableMaxExecutions || false,
        maxExecutions: nodeData.maxExecutions || 10,
        counterVariableName: nodeData.counterVariableName || 'interval_count',
        counterInitialValue: nodeData.counterInitialValue || 0,
        ...nodeData
      });
    }
  }, [data]);

  const handleSave = () => {
    // Calcular segundos para compatibilidade com backend antigo
    const calculateSeconds = () => {
      const { intervalType, fixedTime, timeUnit, randomMin, randomMax } = nodeData;
      
      const convertToSeconds = (time, unit) => {
        switch (unit) {
          case 'seconds': return time;
          case 'minutes': return time * 60;
          case 'hours': return time * 3600;
          case 'days': return time * 86400;
          default: return time * 60;
        }
      };

      switch (intervalType) {
        case TIME_TYPES.FIXED:
          return convertToSeconds(fixedTime, timeUnit);
        case TIME_TYPES.RANDOM:
          // Para random, usar o valor médio
          const avgTime = (randomMin + randomMax) / 2;
          return convertToSeconds(avgTime, timeUnit);
        case TIME_TYPES.BUSINESS_HOURS:
          return 60; // 1 minuto padrão
        case TIME_TYPES.VARIABLE:
          return 60; // 1 minuto padrão
        default:
          return 60;
      }
    };

    const saveData = {
      ...nodeData,
      type: 'interval',
      id: data?.id || `interval_${Date.now()}`,
      // Adicionar campo sec para compatibilidade
      sec: calculateSeconds().toString(),
      label: nodeData.name || 'Intervalo'
    };

    if (data?.id) {
      onUpdate(saveData);
    } else {
      onSave(saveData);
    }
    
    close('create');
  };

  const handleClose = () => {
    close('create');
  };

  const insertVariable = (variable) => {
    console.log('Inserir variável:', variable);
  };

  const getTimePreview = () => {
    switch (nodeData.intervalType) {
      case TIME_TYPES.FIXED:
        return `${nodeData.fixedTime} ${nodeData.timeUnit}`;
      case TIME_TYPES.RANDOM:
        return `Entre ${nodeData.randomMin} e ${nodeData.randomMax} ${nodeData.timeUnit}`;
      case TIME_TYPES.BUSINESS_HOURS:
        return `Apenas em horário comercial (${nodeData.businessHoursStart} - ${nodeData.businessHoursEnd})`;
      case TIME_TYPES.VARIABLE:
        return `Baseado na variável: ${nodeData.variableName}`;
      default:
        return '';
    }
  };

  return (
    <Dialog 
      open={open === 'create' || open === 'edit'} 
      onClose={handleClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        style: {
          borderRadius: '12px',
          overflow: 'hidden'
        }
      }}
    >
      <DialogTitle className={classes.dialogTitle}>
        <div className={classes.titleContent}>
          <Schedule color="primary" />
          <Typography variant="h6" style={{ fontWeight: 600 }}>
            {data?.id ? 'Editar Intervalo' : 'Configurar Intervalo'}
          </Typography>
        </div>
        <IconButton onClick={handleClose} size="small">
          <Close />
        </IconButton>
      </DialogTitle>

      <DialogContent className={classes.dialogContent}>
        {/* Configurações Básicas */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Configurações Básicas
          </Typography>
          
          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                label="Nome do Node"
                value={nodeData.name}
                onChange={(e) => setNodeData(prev => ({ ...prev, name: e.target.value }))}
                fullWidth
                variant="outlined"
                size="small"
              />
            </Grid>
          </Grid>
        </Box>

        <Divider />

        {/* Tipo de Intervalo */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Tipo de Intervalo
          </Typography>

          <Grid container spacing={2}>
            <Grid item xs={6}>
              <Paper 
                className={`${classes.timeTypeCard} ${nodeData.intervalType === TIME_TYPES.FIXED ? 'selected' : ''}`}
                onClick={() => setNodeData(prev => ({ ...prev, intervalType: TIME_TYPES.FIXED }))}
              >
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <Timer color="primary" />
                  <Typography variant="subtitle2" fontWeight="bold">
                    Tempo Fixo
                  </Typography>
                </Box>
                <Typography variant="body2" color="textSecondary">
                  Aguarda um tempo específico antes de continuar
                </Typography>
              </Paper>
            </Grid>

            <Grid item xs={6}>
              <Paper 
                className={`${classes.timeTypeCard} ${nodeData.intervalType === TIME_TYPES.RANDOM ? 'selected' : ''}`}
                onClick={() => setNodeData(prev => ({ ...prev, intervalType: TIME_TYPES.RANDOM }))}
              >
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <AccessTime color="primary" />
                  <Typography variant="subtitle2" fontWeight="bold">
                    Tempo Aleatório
                  </Typography>
                </Box>
                <Typography variant="body2" color="textSecondary">
                  Aguarda um tempo aleatório dentro de um intervalo
                </Typography>
              </Paper>
            </Grid>

            <Grid item xs={6}>
              <Paper 
                className={`${classes.timeTypeCard} ${nodeData.intervalType === TIME_TYPES.BUSINESS_HOURS ? 'selected' : ''}`}
                onClick={() => setNodeData(prev => ({ ...prev, intervalType: TIME_TYPES.BUSINESS_HOURS }))}
              >
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <Schedule color="primary" />
                  <Typography variant="subtitle2" fontWeight="bold">
                    Horário Comercial
                  </Typography>
                </Box>
                <Typography variant="body2" color="textSecondary">
                  Aguarda até estar dentro do horário comercial
                </Typography>
              </Paper>
            </Grid>

            <Grid item xs={6}>
              <Paper 
                className={`${classes.timeTypeCard} ${nodeData.intervalType === TIME_TYPES.VARIABLE ? 'selected' : ''}`}
                onClick={() => setNodeData(prev => ({ ...prev, intervalType: TIME_TYPES.VARIABLE }))}
              >
                <Box display="flex" alignItems="center" gap={1} mb={1}>
                  <Info color="primary" />
                  <Typography variant="subtitle2" fontWeight="bold">
                    Baseado em Variável
                  </Typography>
                </Box>
                <Typography variant="body2" color="textSecondary">
                  Tempo definido por uma variável do fluxo
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Box>

        <Divider />

        {/* Configurações Específicas */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Configurações do Tempo
          </Typography>

          {nodeData.intervalType === TIME_TYPES.FIXED && (
            <Grid container spacing={2}>
              <Grid item xs={8}>
                <TextField
                  label="Tempo"
                  type="number"
                  value={nodeData.fixedTime}
                  onChange={(e) => setNodeData(prev => ({ ...prev, fixedTime: parseInt(e.target.value) || 0 }))}
                  fullWidth
                  variant="outlined"
                  size="small"
                  inputProps={{ min: 1 }}
                />
              </Grid>
              <Grid item xs={4}>
                <FormControl fullWidth variant="outlined" size="small">
                  <InputLabel>Unidade</InputLabel>
                  <Select
                    value={nodeData.timeUnit}
                    onChange={(e) => setNodeData(prev => ({ ...prev, timeUnit: e.target.value }))}
                    label="Unidade"
                  >
                    <MenuItem value={TIME_UNITS.SECONDS}>Segundos</MenuItem>
                    <MenuItem value={TIME_UNITS.MINUTES}>Minutos</MenuItem>
                    <MenuItem value={TIME_UNITS.HOURS}>Horas</MenuItem>
                    <MenuItem value={TIME_UNITS.DAYS}>Dias</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          )}

          {nodeData.intervalType === TIME_TYPES.RANDOM && (
            <Grid container spacing={2}>
              <Grid item xs={4}>
                <TextField
                  label="Tempo Mínimo"
                  type="number"
                  value={nodeData.randomMin}
                  onChange={(e) => setNodeData(prev => ({ ...prev, randomMin: parseInt(e.target.value) || 0 }))}
                  fullWidth
                  variant="outlined"
                  size="small"
                  inputProps={{ min: 1 }}
                />
              </Grid>
              <Grid item xs={4}>
                <TextField
                  label="Tempo Máximo"
                  type="number"
                  value={nodeData.randomMax}
                  onChange={(e) => setNodeData(prev => ({ ...prev, randomMax: parseInt(e.target.value) || 0 }))}
                  fullWidth
                  variant="outlined"
                  size="small"
                  inputProps={{ min: 1 }}
                />
              </Grid>
              <Grid item xs={4}>
                <FormControl fullWidth variant="outlined" size="small">
                  <InputLabel>Unidade</InputLabel>
                  <Select
                    value={nodeData.timeUnit}
                    onChange={(e) => setNodeData(prev => ({ ...prev, timeUnit: e.target.value }))}
                    label="Unidade"
                  >
                    <MenuItem value={TIME_UNITS.SECONDS}>Segundos</MenuItem>
                    <MenuItem value={TIME_UNITS.MINUTES}>Minutos</MenuItem>
                    <MenuItem value={TIME_UNITS.HOURS}>Horas</MenuItem>
                    <MenuItem value={TIME_UNITS.DAYS}>Dias</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
            </Grid>
          )}

          {nodeData.intervalType === TIME_TYPES.BUSINESS_HOURS && (
            <Grid container spacing={2}>
              <Grid item xs={6}>
                <TextField
                  label="Horário de Início"
                  type="time"
                  value={nodeData.businessHoursStart}
                  onChange={(e) => setNodeData(prev => ({ ...prev, businessHoursStart: e.target.value }))}
                  fullWidth
                  variant="outlined"
                  size="small"
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Horário de Fim"
                  type="time"
                  value={nodeData.businessHoursEnd}
                  onChange={(e) => setNodeData(prev => ({ ...prev, businessHoursEnd: e.target.value }))}
                  fullWidth
                  variant="outlined"
                  size="small"
                  InputLabelProps={{ shrink: true }}
                />
              </Grid>
              <Grid item xs={6}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={nodeData.skipWeekends}
                      onChange={(e) => setNodeData(prev => ({ ...prev, skipWeekends: e.target.checked }))}
                      color="primary"
                    />
                  }
                  label="Pular fins de semana"
                />
              </Grid>
              <Grid item xs={6}>
                <FormControlLabel
                  control={
                    <Switch
                      checked={nodeData.skipHolidays}
                      onChange={(e) => setNodeData(prev => ({ ...prev, skipHolidays: e.target.checked }))}
                      color="primary"
                    />
                  }
                  label="Pular feriados"
                />
              </Grid>
            </Grid>
          )}

          {nodeData.intervalType === TIME_TYPES.VARIABLE && (
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <Box display="flex" alignItems="center" gap={1}>
                  <TextField
                    label="Nome da Variável"
                    value={nodeData.variableName}
                    onChange={(e) => setNodeData(prev => ({ ...prev, variableName: e.target.value }))}
                    fullWidth
                    variant="outlined"
                    size="small"
                    placeholder="Ex: tempo_espera"
                  />
                  <FlowBuilderVariablesButton
                    variables={variables}
                    setVariables={setVariables}
                    onInsertVariable={insertVariable}
                  />
                </Box>
              </Grid>
            </Grid>
          )}
        </Box>

        <Divider />

        {/* Mensagem Opcional */}
        <Box className={classes.section}>
          <FormControlLabel
            control={
              <Switch
                checked={nodeData.showMessage}
                onChange={(e) => setNodeData(prev => ({ ...prev, showMessage: e.target.checked }))}
                color="primary"
              />
            }
            label="Exibir mensagem durante o intervalo"
          />

          {nodeData.showMessage && (
            <Box mt={2}>
              <TextField
                label="Mensagem"
                value={nodeData.message}
                onChange={(e) => setNodeData(prev => ({ ...prev, message: e.target.value }))}
                fullWidth
                multiline
                rows={2}
                variant="outlined"
                size="small"
                placeholder="Mensagem que será exibida durante o intervalo..."
              />
            </Box>
          )}
        </Box>

        <Divider />

        {/* Limite de Execuções */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Limite de Execuções (Contador)
          </Typography>

          <Box className={classes.infoBox}>
            <Box display="flex" alignItems="center" gap={1} mb={1}>
              <Info color="primary" fontSize="small" />
              <Typography variant="body2" style={{ fontWeight: 500 }}>
                Evite loops infinitos limitando o número de execuções
              </Typography>
            </Box>
            <Typography variant="body2" color="textSecondary">
              Útil para casos como polling de status de pagamento. Quando o limite for atingido, o fluxo seguirá pelo handle "max_reached".
            </Typography>
          </Box>

          <FormControlLabel
            control={
              <Switch
                checked={nodeData.enableMaxExecutions}
                onChange={(e) => setNodeData(prev => ({ ...prev, enableMaxExecutions: e.target.checked }))}
                color="primary"
              />
            }
            label="Ativar limite de execuções"
          />

          {nodeData.enableMaxExecutions && (
            <Grid container spacing={2} style={{ marginTop: 8 }}>
              <Grid item xs={6}>
                <TextField
                  label="Máximo de Execuções"
                  type="number"
                  value={nodeData.maxExecutions}
                  onChange={(e) => setNodeData(prev => ({ ...prev, maxExecutions: parseInt(e.target.value) || 1 }))}
                  fullWidth
                  variant="outlined"
                  size="small"
                  inputProps={{ min: 1 }}
                  helperText="Número máximo de vezes que este intervalo pode ser executado"
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Nome da Variável do Contador"
                  value={nodeData.counterVariableName}
                  onChange={(e) => setNodeData(prev => ({ ...prev, counterVariableName: e.target.value }))}
                  fullWidth
                  variant="outlined"
                  size="small"
                  placeholder="Ex: polling_count"
                  helperText="Variável que armazenará o contador"
                />
              </Grid>
              <Grid item xs={6}>
                <TextField
                  label="Valor Inicial do Contador"
                  type="number"
                  value={nodeData.counterInitialValue}
                  onChange={(e) => setNodeData(prev => ({ ...prev, counterInitialValue: parseInt(e.target.value) || 0 }))}
                  fullWidth
                  variant="outlined"
                  size="small"
                  inputProps={{ min: 0 }}
                  helperText="Valor inicial quando o contador for criado"
                />
              </Grid>
            </Grid>
          )}
        </Box>

        <Divider />

        {/* Preview */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Preview da Configuração
          </Typography>
          
          <Box className={classes.previewBox}>
            <Box display="flex" alignItems="center" gap={1} mb={1}>
              <Chip 
                label={nodeData.intervalType.replace('_', ' ').toUpperCase()} 
                color="primary" 
                size="small" 
              />
              <Typography variant="body2" fontWeight="bold">
                {getTimePreview()}
              </Typography>
            </Box>
            
            {nodeData.showMessage && nodeData.message && (
              <Typography variant="body2" color="textSecondary" style={{ marginTop: 8 }}>
                Mensagem: "{nodeData.message}"
              </Typography>
            )}

            {nodeData.enableMaxExecutions && (
              <Box mt={2} pt={2} style={{ borderTop: '1px solid #e0e0e0' }}>
                <Typography variant="body2" color="textSecondary" style={{ marginBottom: 4 }}>
                  <strong>Limite ativado:</strong>
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  • Máximo: {nodeData.maxExecutions} execuções
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  • Variável: {nodeData.counterVariableName || 'não definida'}
                </Typography>
                <Typography variant="body2" color="textSecondary">
                  • Valor inicial: {nodeData.counterInitialValue || 0}
                </Typography>
              </Box>
            )}
          </Box>
        </Box>
      </DialogContent>

      <DialogActions style={{ padding: '16px 24px' }}>
        <Button onClick={handleClose} color="primary">
          Cancelar
        </Button>
        <Button 
          onClick={handleSave} 
          color="primary" 
          variant="contained"
          disabled={!nodeData.name}
        >
          {data?.id ? 'Atualizar' : 'Salvar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}