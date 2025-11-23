import React from 'react';
import { Paper, Box, Typography, Chip } from '@material-ui/core';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { Event, Schedule } from '@material-ui/icons';
import { Handle, Position } from 'reactflow';
import { getNodeColorByCategory } from '../types';

const nodeColor = getNodeColorByCategory('schedule');

// Função para escapar caracteres especiais de regex
const escapeRegex = (str) => {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

// Função para corrigir encoding corrompido
const fixEncoding = (text) => {
  if (!text || typeof text !== 'string') return text;
  
  // Mapeamento de caracteres corrompidos comuns para caracteres corretos
  const encodingMap = {
    'CÃ³pia': 'Cópia',
    'InformaÃ§Ãµes': 'Informações',
    'ConexÃµes': 'Conexões',
    'NÃ³s': 'Nós',
    'OpÃ§Ã£o': 'Opção',
    'OpÃ§Ãµes': 'Opções',
    'NavegaÃ§Ã£o': 'Navegação',
    'SeleÃ§Ã£o': 'Seleção',
    'EdiÃ§Ã£o': 'Edição',
    'VisualizaÃ§Ã£o': 'Visualização',
    'InÃ­cio': 'Início',
    'NÃ£o': 'Não',
    'possÃ­vel': 'possível',
    'nÃ³': 'nó',
    'nÃ³s': 'nós',
    'conexÃµes': 'conexões',
    'saÃ­da': 'saída',
    'disponÃ­vel': 'disponível',
    'disponÃ­veis': 'disponíveis',
    'invÃ¡lido': 'inválido',
    'invÃ¡lida': 'inválida',
    'opÃ§Ã£o': 'opção',
    'opÃ§Ãµes': 'opções',
    'nÃ£o': 'não',
    'JÃ¡': 'Já',
    'â€¢': '•',
  };
  
  let fixed = text;
  
  // Substituir caracteres corrompidos (escapando caracteres especiais de regex)
  Object.keys(encodingMap).forEach(corrupted => {
    const correct = encodingMap[corrupted];
    const escaped = escapeRegex(corrupted);
    fixed = fixed.replace(new RegExp(escaped, 'g'), correct);
  });
  
  return fixed;
};

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
    minHeight: 80,
    border: `2px solid ${nodeColor}`,
    borderRadius: 12,
    backgroundColor: theme.palette.type === 'dark' ? '#1e1e1e' : '#ffffff',
    boxShadow: `0 4px 12px ${nodeColor}26`,
    transition: 'all 0.2s ease',
    '&:hover': {
      boxShadow: `0 6px 20px ${nodeColor}40`,
      transform: 'translateY(-2px)'
    },
    '&.selected': {
      borderColor: nodeColor,
      boxShadow: `0 0 0 3px ${nodeColor}50`
    }
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    padding: theme.spacing(1, 1.5),
    backgroundColor: nodeColor,
    borderRadius: '10px 10px 0 0',
    color: 'white'
  },
  nodeIcon: {
    marginRight: theme.spacing(1),
    fontSize: 18
  },
  nodeTitle: {
    fontSize: 14,
    fontWeight: 600,
    flex: 1
  },
  nodeBody: {
    padding: theme.spacing(1, 1.5),
    minHeight: 40,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center'
  },
  nodeLabel: {
    fontSize: 12,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#666',
    marginBottom: theme.spacing(0.5),
    fontWeight: 500,
    textAlign: 'center'
  },
  scheduleInfo: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: theme.spacing(0.5),
    width: '100%'
  },
  scheduleChip: {
    backgroundColor: `${nodeColor}15`,
    color: nodeColor,
    fontSize: '10px',
    height: 20,
    '& .MuiChip-label': {
      padding: '0 6px',
    },
  },
  infoText: {
    fontSize: 11,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#888',
    lineHeight: 1.4,
    fontStyle: 'italic',
    textAlign: 'center'
  },
  handle: {
    width: 12,
    height: 12,
    backgroundColor: nodeColor,
    border: `2px solid ${theme.palette.type === 'dark' ? '#1e1e1e' : 'white'}`,
    '&:hover': {
      backgroundColor: nodeColor,
      opacity: 0.8
    }
  },
  handleSource: {
    bottom: -6
  },
  handleTarget: {
    top: -6
  }
}));

const ScheduleNode = ({ data, selected }) => {
  const classes = useStyles();
  const theme = useTheme();

  const getScheduleDisplay = () => {
    if (!data?.data) return 'Não configurado';

    const { scheduleAt, days, daysOfWeek } = data.data;
    
    if (days !== undefined) {
      return `A cada ${days} dia${days > 1 ? 's' : ''} às ${scheduleAt || '12:00'}`;
    }
    
    if (daysOfWeek && daysOfWeek.length > 0) {
      const dayNames = {
        0: 'Dom', 1: 'Seg', 2: 'Ter', 3: 'Qua', 
        4: 'Qui', 5: 'Sex', 6: 'Sáb'
      };
      const selectedDays = daysOfWeek.map(day => dayNames[day]).join(', ');
      return `${selectedDays} às ${scheduleAt || '12:00'}`;
    }

    return 'Configuração inválida';
  };

  // Use data.label if available (from header editing), otherwise use data.name or default title
  const displayTitle = data?.label ? fixEncoding(data.label) : (data?.name || 'Agendamento');

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Handle de entrada (top) */}
      <Handle
        type="target"
        position={Position.Top}
        className={classes.handleTarget}
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${nodeColor}`,
          top: -12
        }}
      />

      {/* Header do node */}
      <Box className={classes.nodeHeader}>
        <Event className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {displayTitle}
        </Typography>
      </Box>

      {/* Corpo do node */}
      <Box className={classes.nodeBody}>
        <Typography className={classes.nodeLabel}>
          Agendamento de ações
        </Typography>

        <Box className={classes.scheduleInfo}>
          {data?.data ? (
            <Chip
              label={getScheduleDisplay()}
              className={classes.scheduleChip}
              size="small"
              icon={<Schedule style={{ color: nodeColor, fontSize: 14 }} />}
            />
          ) : (
            <Typography className={classes.infoText}>
              Clique para configurar
            </Typography>
          )}
        </Box>
      </Box>

      {/* Handle de saída (bottom) */}
      <Handle
        type="source"
        position={Position.Bottom}
        className={classes.handleSource}
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${nodeColor}`,
          bottom: -12
        }}
      />
    </Paper>
  );
};

export default ScheduleNode;