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
  FiX,
  FiClock,
  FiWatch,
  FiCalendar,
  FiInfo
} from 'react-icons/fi';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../../pages/FlowBuilderConfig/types';
import FlowBuilderVariablesButton from '../FlowBuilderVariablesButton';

const useStyles = makeStyles((theme) => ({
  dialogContent: {
    padding: '28px',
    backgroundColor: theme.palette.type === 'dark' ? 'rgba(30, 30, 30, 0.5)' : 'rgba(255, 255, 255, 0.5)',
    backdropFilter: 'blur(20px)',
  },
  section: {
    marginBottom: theme.spacing(3)
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: 600,
    marginBottom: theme.spacing(2),
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.9)' : '#1e293b'
  },
  infoBox: {
    padding: theme.spacing(2),
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(25, 118, 210, 0.15)' 
      : '#e3f2fd',
    borderRadius: 8,
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(25, 118, 210, 0.3)' : '#bbdefb'}`,
    marginBottom: theme.spacing(2)
  },
  previewBox: {
    padding: theme.spacing(2),
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.04)' 
      : '#f8f9fa',
    borderRadius: 8,
    border: `1px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.08)' : '#e0e0e0'}`
  },
  timeTypeCard: {
    padding: theme.spacing(2),
    border: `2px solid ${theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.1)' : '#e0e0e0'}`,
    borderRadius: 8,
    cursor: 'pointer',
    transition: 'all 0.2s',
    backgroundColor: theme.palette.type === 'dark' 
      ? 'rgba(255, 255, 255, 0.03)' 
      : 'transparent',
    '&:hover': {
      borderColor: theme.palette.primary.main,
      backgroundColor: theme.palette.type === 'dark' 
        ? 'rgba(255, 255, 255, 0.06)' 
        : '#f5f5f5'
    },
    '&.selected': {
      borderColor: theme.palette.primary.main,
      backgroundColor: theme.palette.type === 'dark' 
        ? `${theme.palette.primary.main}20` 
        : `${theme.palette.primary.light}20`
    }
  },
  timeInput: {
    display: 'flex',
    alignItems: 'center',
    gap: theme.spacing(1)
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
  const theme = useTheme();
  
  // Obter cor da categoria do node (interval está na categoria Lógica - laranja)
  const nodeCategoryColor = getNodeColorByCategory('interval');
  const darkMode = theme.palette.type === 'dark';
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
      maxWidth="sm"
      fullWidth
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
            {data?.id ? 'Editar Intervalo' : 'Configurar Intervalo'}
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

        <Divider style={{ backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />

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
                  <FiWatch style={{ fontSize: '20px', color: nodeCategoryColor }} />
                  <Typography variant="subtitle2" fontWeight="bold" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                    Tempo Fixo
                  </Typography>
                </Box>
                <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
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
                  <FiClock style={{ fontSize: '20px', color: nodeCategoryColor }} />
                  <Typography variant="subtitle2" fontWeight="bold" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                    Tempo Aleatório
                  </Typography>
                </Box>
                <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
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
                  <FiCalendar style={{ fontSize: '20px', color: nodeCategoryColor }} />
                  <Typography variant="subtitle2" fontWeight="bold" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                    Horário Comercial
                  </Typography>
                </Box>
                <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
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
                  <FiInfo style={{ fontSize: '20px', color: nodeCategoryColor }} />
                  <Typography variant="subtitle2" fontWeight="bold" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                    Baseado em Variável
                  </Typography>
                </Box>
                <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                  Tempo definido por uma variável do fluxo
                </Typography>
              </Paper>
            </Grid>
          </Grid>
        </Box>

        <Divider style={{ backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />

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

        <Divider style={{ backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />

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

        <Divider style={{ backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />

        {/* Limite de Execuções */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Limite de Execuções (Contador)
          </Typography>

          <Box className={classes.infoBox}>
            <Box display="flex" alignItems="center" gap={1} mb={1}>
              <FiInfo style={{ fontSize: '18px', color: nodeCategoryColor }} />
              <Typography variant="body2" style={{ fontWeight: 500, color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                Evite loops infinitos limitando o número de execuções
              </Typography>
            </Box>
            <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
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

        <Divider style={{ backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />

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
          disabled={!nodeData.name}
          className={classes.modernButton}
          style={{
            background: `linear-gradient(135deg, ${theme.palette.primary.main} 0%, ${theme.palette.primary.dark} 100%)`,
            color: '#fff',
            boxShadow: `0 4px 12px ${theme.palette.primary.main}30`,
            opacity: !nodeData.name ? 0.5 : 1,
          }}
          onMouseEnter={(e) => {
            if (nodeData.name) {
              e.currentTarget.style.transform = 'translateY(-1px)';
              e.currentTarget.style.boxShadow = `0 6px 20px ${theme.palette.primary.main}40`;
            }
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.transform = 'translateY(0)';
            e.currentTarget.style.boxShadow = `0 4px 12px ${theme.palette.primary.main}30`;
          }}
        >
          {data?.id ? 'Atualizar' : 'Salvar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}