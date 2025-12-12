import React, { useState, useEffect, useRef } from 'react';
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
  Divider,
  Paper,
  Chip
} from '@material-ui/core';
import {
  FiX,
  FiClock,
  FiLayers,
  FiInfo
} from 'react-icons/fi';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import VariableSelector from './VariableSelector';

// Cor da categoria IA (rosa) - sempre usada para o node
const iaCategoryColor = '#EC4899';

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

const SEPARATOR_OPTIONS = [
  { value: ' ', label: 'Espaço' },
  { value: '\n', label: 'Quebra de linha' },
  { value: ', ', label: 'Vírgula' },
  { value: '; ', label: 'Ponto e vírgula' },
  { value: ' | ', label: 'Pipe (|)' },
  { value: ' - ', label: 'Hífen' }
];

export default function FlowBuilderAddMessageBufferModal({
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
  
  // Cor da categoria IA (rosa) - sempre usada para o node
  const nodeCategoryColor = iaCategoryColor;
  const darkMode = theme.palette.type === 'dark';
  
  const sanitizeVariableName = (value = '') => value.replace(/[{}]/g, '').trim();
  
  const [nodeData, setNodeData] = useState({
    timeout: 3,
    separator: ' ',
    outputVariable: sanitizeVariableName('mensagem_acumulada'),
    maxMessages: '',
    ...data
  });

  useEffect(() => {
    if (data) {
      const nodeData = data.data || data;
      setNodeData({
        timeout: nodeData.timeout || 3,
        separator: nodeData.separator || ' ',
        outputVariable: sanitizeVariableName(nodeData.outputVariable || 'mensagem_acumulada'),
        maxMessages: nodeData.maxMessages || '',
        ...nodeData
      });
    }
  }, [data]);

  const handleSave = () => {
    const saveData = {
      ...nodeData,
      outputVariable: sanitizeVariableName(nodeData.outputVariable || 'mensagem_acumulada'),
      type: 'messageBuffer',
      id: data?.id || `messageBuffer_${Date.now()}`,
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

  const outputVariableRef = useRef(null);

  const insertVariable = (variable) => {
    const cleanVariable = sanitizeVariableName(variable);
    
    setNodeData(prev => ({
      ...prev,
      outputVariable: cleanVariable
    }));
    
    setTimeout(() => {
      if (outputVariableRef.current) {
        outputVariableRef.current.focus();
        outputVariableRef.current.select();
      }
    }, 0);
  };

  const formatTimeoutPreview = () => {
    const timeout = nodeData.timeout || 3;
    if (timeout < 60) {
      return `${timeout} segundos`;
    } else if (timeout < 3600) {
      return `${Math.floor(timeout / 60)} minutos`;
    } else {
      return `${Math.floor(timeout / 3600)} horas`;
    }
  };

  const formatSeparatorPreview = () => {
    const option = SEPARATOR_OPTIONS.find(opt => opt.value === nodeData.separator);
    return option ? option.label : `"${nodeData.separator}"`;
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
            <FiLayers style={{ fontSize: '24px', color: nodeCategoryColor }} />
            {data?.id ? 'Editar Mensagem Buffer' : 'Configurar Mensagem Buffer'}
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
        {/* Informações */}
        <Box className={classes.section}>
          <Box className={classes.infoBox}>
            <Box display="flex" alignItems="center" gap={1} mb={1}>
              <FiInfo style={{ fontSize: '18px', color: nodeCategoryColor }} />
              <Typography variant="body2" style={{ fontWeight: 500, color: darkMode ? 'rgba(255, 255, 255, 0.9)' : '#1e293b' }}>
                Como funciona o Mensagem Buffer
              </Typography>
            </Box>
            <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b', lineHeight: 1.6 }}>
              Este node acumula múltiplas mensagens recebidas em um período de tempo. Quando o timeout expira sem novas mensagens, todas as mensagens são concatenadas e enviadas para o próximo node. Ideal para evitar múltiplas respostas quando o usuário envia várias mensagens rapidamente.
            </Typography>
          </Box>
        </Box>

        <Divider style={{ backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />

        {/* Timeout */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Tempo de Espera (Timeout)
          </Typography>

          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                label="Tempo em segundos"
                type="number"
                value={nodeData.timeout}
                onChange={(e) => setNodeData(prev => ({ ...prev, timeout: parseInt(e.target.value) || 3 }))}
                fullWidth
                variant="outlined"
                size="small"
                inputProps={{ min: 1, max: 3600 }}
                helperText="Tempo que o node aguarda sem novas mensagens antes de enviar as mensagens acumuladas"
              />
            </Grid>
            <Grid item xs={12}>
              <Box className={classes.previewBox}>
                <Typography variant="body2" style={{ color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#64748b' }}>
                  ⏱️ Aguardará <strong>{formatTimeoutPreview()}</strong> sem novas mensagens antes de enviar
                </Typography>
              </Box>
            </Grid>
          </Grid>
        </Box>

        <Divider style={{ backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />

        {/* Separador */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Separador entre Mensagens
          </Typography>

          <Grid container spacing={2}>
            <Grid item xs={12}>
              <FormControl fullWidth variant="outlined" size="small">
                <InputLabel>Separador</InputLabel>
                <Select
                  value={nodeData.separator}
                  onChange={(e) => setNodeData(prev => ({ ...prev, separator: e.target.value }))}
                  label="Separador"
                >
                  {SEPARATOR_OPTIONS.map(option => (
                    <MenuItem key={option.value} value={option.value}>
                      {option.label}
                    </MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12}>
              <TextField
                label="Separador personalizado (opcional)"
                value={SEPARATOR_OPTIONS.find(opt => opt.value === nodeData.separator) ? '' : nodeData.separator}
                onChange={(e) => setNodeData(prev => ({ ...prev, separator: e.target.value }))}
                fullWidth
                variant="outlined"
                size="small"
                placeholder="Digite um separador personalizado"
                helperText="Deixe vazio para usar um dos separadores pré-definidos acima"
                disabled={!!SEPARATOR_OPTIONS.find(opt => opt.value === nodeData.separator)}
              />
            </Grid>
          </Grid>
        </Box>

        <Divider style={{ backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />

        {/* Variável de Saída */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Variável de Saída
          </Typography>

          <Grid container spacing={2}>
            <Grid item xs={12}>
              <Box display="flex" alignItems="center" gap={1}>
                <TextField
                  inputRef={outputVariableRef}
                  label="Nome da Variável"
                  value={nodeData.outputVariable}
                  onChange={(e) => {
                    const sanitized = sanitizeVariableName(e.target.value);
                    setNodeData(prev => ({ ...prev, outputVariable: sanitized }));
                  }}
                  fullWidth
                  variant="outlined"
                  size="small"
                  placeholder="Ex: mensagem_acumulada"
                  helperText="Nome da variável que armazenará a mensagem concatenada"
                />
                <VariableSelector
                  variables={variables}
                  setVariables={setVariables}
                  onSelectVariable={insertVariable}
                />
              </Box>
            </Grid>
          </Grid>
        </Box>

        <Divider style={{ backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)' }} />

        {/* Limite Máximo (Opcional) */}
        <Box className={classes.section}>
          <Typography className={classes.sectionTitle}>
            Limite Máximo de Mensagens (Opcional)
          </Typography>

          <Grid container spacing={2}>
            <Grid item xs={12}>
              <TextField
                label="Número máximo de mensagens"
                type="number"
                value={nodeData.maxMessages || ''}
                onChange={(e) => setNodeData(prev => ({ ...prev, maxMessages: e.target.value ? parseInt(e.target.value) : undefined }))}
                fullWidth
                variant="outlined"
                size="small"
                inputProps={{ min: 1 }}
                helperText="Deixe vazio para não ter limite. Quando atingir este limite, as mensagens serão enviadas imediatamente."
              />
            </Grid>
          </Grid>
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
                label="BUFFER" 
                color="primary" 
                size="small" 
              />
              <Typography variant="body2" fontWeight="bold">
                Timeout: {formatTimeoutPreview()}
              </Typography>
            </Box>
            
            <Typography variant="body2" color="textSecondary" style={{ marginTop: 8 }}>
              Separador: {formatSeparatorPreview()}
            </Typography>

            <Typography variant="body2" color="textSecondary" style={{ marginTop: 4 }}>
              Variável: <strong>{nodeData.outputVariable}</strong>
            </Typography>

            {nodeData.maxMessages && (
              <Typography variant="body2" color="textSecondary" style={{ marginTop: 4 }}>
                Limite: <strong>{nodeData.maxMessages}</strong> mensagens
              </Typography>
            )}

            <Box mt={2} pt={2} style={{ borderTop: darkMode ? '1px solid rgba(255, 255, 255, 0.1)' : '1px solid #e0e0e0' }}>
              <Typography variant="body2" color="textSecondary" style={{ marginBottom: 4 }}>
                <strong>Exemplo:</strong>
              </Typography>
              <Typography variant="body2" color="textSecondary" style={{ fontFamily: 'monospace', fontSize: '11px' }}>
                Mensagem 1{nodeData.separator}Mensagem 2{nodeData.separator}Mensagem 3
              </Typography>
            </Box>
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
        >
          {data?.id ? 'Atualizar' : 'Salvar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

