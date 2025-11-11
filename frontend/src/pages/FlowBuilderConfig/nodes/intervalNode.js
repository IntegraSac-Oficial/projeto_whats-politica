import React from 'react';
import { Handle, Position } from 'reactflow';
import { Paper, Typography, Box, Chip } from '@material-ui/core';
import { Schedule } from '@mui/icons-material';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../types';

const nodeColor = getNodeColorByCategory('interval');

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
    minHeight: 40
  },
  nodeLabel: {
    fontSize: 12,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.7)' : '#666',
    marginBottom: theme.spacing(0.5),
    fontWeight: 500
  },
  durationBox: {
    fontSize: 16,
    fontWeight: 'bold',
    color: nodeColor,
    backgroundColor: `${nodeColor}15`,
    padding: theme.spacing(1),
    borderRadius: 6,
    textAlign: 'center',
    marginTop: theme.spacing(0.5)
  },
  unitChip: {
    fontSize: 10,
    height: 20,
    backgroundColor: `${nodeColor}15`,
    color: nodeColor,
    marginBottom: theme.spacing(0.5),
    '& .MuiChip-label': {
      padding: '0 6px'
    }
  },
  infoText: {
    fontSize: 11,
    color: theme.palette.type === 'dark' ? 'rgba(255, 255, 255, 0.6)' : '#888',
    lineHeight: 1.4,
    marginTop: theme.spacing(0.5)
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

const IntervalNode = ({ data, selected }) => {
  const classes = useStyles();
  const theme = useTheme();
  const darkMode = theme.palette.type === 'dark';
  
  // Extrair dados do nó, considerando a estrutura correta
  const nodeData = data.data || data;
  
  const {
    label = nodeData.name || 'Intervalo',
    intervalType = 'fixed',
    fixedTime = 5,
    timeUnit = 'minutes',
    randomMin = 1,
    randomMax = 10,
    businessHoursStart = '09:00',
    businessHoursEnd = '18:00',
    variableName = '',
    enableMaxExecutions = false,
    maxExecutions = 10,
    counterVariableName = 'interval_count',
    // Fallback para compatibilidade com dados antigos
    duration = fixedTime,
    unit = timeUnit
  } = nodeData;

  const getUnitLabel = (unit) => {
    const labels = {
      seconds: 'segundos',
      minutes: 'minutos', 
      hours: 'horas',
      days: 'dias'
    };
    return labels[unit] || unit;
  };

  const formatDuration = () => {
    switch (intervalType) {
      case 'fixed':
        return `${fixedTime} ${getUnitLabel(timeUnit)}`;
      case 'random':
        return `${randomMin}-${randomMax} ${getUnitLabel(timeUnit)}`;
      case 'business_hours':
        return `${businessHoursStart}-${businessHoursEnd}`;
      case 'variable':
        return `Var: ${variableName}`;
      default:
        // Fallback para dados antigos
        return `${duration} ${getUnitLabel(unit)}`;
    }
  };

  const getIntervalTypeLabel = () => {
    const labels = {
      fixed: 'Fixo',
      random: 'Aleatório',
      business_hours: 'Comercial',
      variable: 'Variável'
    };
    return labels[intervalType] || 'Fixo';
  };

  return (
    <Paper 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      elevation={0}
    >
      {/* Header */}
      <Box className={classes.nodeHeader}>
        <Schedule className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </Box>

      {/* Body */}
      <Box className={classes.nodeBody}>
        <Chip
          label={getIntervalTypeLabel()}
          className={classes.unitChip}
          size="small"
        />
        
        <Box className={classes.durationBox}>
          ⏱️ {formatDuration()}
        </Box>

        {enableMaxExecutions && (
          <Box mt={1} pt={1} style={{ 
            borderTop: darkMode 
              ? '1px solid rgba(255, 255, 255, 0.1)' 
              : '1px solid #e0e0e0' 
          }}>
            <Typography variant="caption" style={{ 
              color: darkMode ? 'rgba(255, 255, 255, 0.7)' : '#666', 
              fontSize: 10 
            }}>
              🔢 Limite: {maxExecutions} execuções
            </Typography>
            <Typography variant="caption" style={{ 
              color: darkMode ? 'rgba(255, 255, 255, 0.6)' : '#888', 
              fontSize: 9, 
              display: 'block', 
              marginTop: 2 
            }}>
              Var: {counterVariableName}
            </Typography>
          </Box>
        )}
      </Box>

      {/* Handles */}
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

      {/* Handle padrão - continua normalmente */}
      <Handle
        type="source"
        position={Position.Bottom}
        id="default"
        className={classes.handleSource}
        style={{
          width: 10,
          height: 10,
          backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
          border: `3px solid ${nodeColor}`,
          bottom: enableMaxExecutions ? -20 : -12
        }}
      />

      {/* Handle max_reached - quando limite é atingido */}
      {enableMaxExecutions && (
        <Handle
          type="source"
          position={Position.Right}
          id="max_reached"
          className={classes.handleSource}
          style={{
            width: 10,
            height: 10,
            backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
            border: `3px solid ${nodeColor}`,
            right: -12,
            top: '50%'
          }}
        />
      )}
    </Paper>
  );
};

export default IntervalNode;
