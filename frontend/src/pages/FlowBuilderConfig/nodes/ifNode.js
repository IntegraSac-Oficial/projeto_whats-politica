import React from 'react';
import { Handle, Position } from 'reactflow';
import { Typography, Box, Chip } from '@material-ui/core';
import { DeviceHub } from '@mui/icons-material';
import { makeStyles, useTheme } from '@material-ui/core/styles';
import { getNodeColorByCategory } from '../types';

const nodeColor = getNodeColorByCategory('if');

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    minWidth: 200,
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
    marginBottom: theme.spacing(1),
    fontWeight: 500
  },
  conditionsContainer: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    marginTop: 12,
    paddingRight: 20 // espaço para os handles
  },
  conditionChip: {
    backgroundColor: `${nodeColor}15`,
    color: nodeColor,
    width: '100%',
    justifyContent: 'flex-start',
    height: 28,
    '& .MuiChip-label': {
      padding: '0 8px',
      fontSize: '0.75rem'
    }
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
    right: -6
  },
  handleTarget: {
    top: -6
  }
}));

const IfNode = ({ data, selected }) => {
  const classes = useStyles();
  const theme = useTheme();

  const { label, conditions = [] } = data || {};

  // Preparar lista de condições para exibição
  const conditionsList = conditions.length > 0 ? conditions : [
    { subconditions: [{ variable: 'variavel', operator: 'eq', value: 'valor' }] }
  ];

  // Adicionar sempre uma opção "Senão" no final
  const allOptions = [
    ...conditionsList.map((condition, index) => ({
      type: 'condition',
      index: index,
      label: `Condição ${index + 1}`,
      condition: condition
    })),
    {
      type: 'else',
      label: 'Senão',
      index: conditionsList.length
    }
  ];

  const getOperatorLabel = (operator) => {
    const operatorMap = {
      'eq': '=',
      'equals_to': '=',
      'ne': '≠',
      'not_equals_to': '≠',
      'gt': '>',
      'greater_than': '>',
      'gte': '≥',
      'greater_than_or_equal': '≥',
      'greater_than_or_equals': '≥',
      'lt': '<',
      'less_than': '<',
      'lte': '≤',
      'less_than_or_equal': '≤',
      'less_than_or_equals': '≤',
      'contains': 'contém',
      'not_contains': 'não contém',
      'starts_with': 'inicia com',
      'ends_with': 'termina com',
      'is_empty': 'está vazio',
      'is_not_empty': 'não está vazio'
    };
    return operatorMap[operator] || operator;
  };

  const formatConditionText = (condition) => {
    // Verificar se a condição tem a estrutura direta (variable, operator, value)
    if (condition.variable && condition.operator) {
      return `${condition.variable} ${getOperatorLabel(condition.operator)} ${condition.value || ''}`;
    }

    // Verificar se a condição tem subcondições (estrutura antiga)
    if (condition.subconditions && condition.subconditions.length > 0) {
      const parts = condition.subconditions.map(sub => 
        `${sub.variable} ${getOperatorLabel(sub.operator)} ${sub.value || ''}`
      );

      if (parts.length === 1) {
        return parts[0];
      }

      const operator = condition.logicalOperator === 'or' ? ' OU ' : ' E ';
      return parts.join(operator);
    }

    return 'Condição não configurada';
  };

  // Calcular altura dinâmica baseada no número de opções
  const headerHeight = 60; // altura do header + label
  const optionHeight = 36; // altura de cada opção (28px + gap)
  const padding = 20; // padding inferior
  const dynamicHeight = headerHeight + (allOptions.length * optionHeight) + padding;

  // Calcular posicionamento dos handles alinhados com as opções
  const calculateHandlePosition = (index) => {
    const optionStartY = headerHeight + 12; // início das opções
    const optionCenterY = optionStartY + (index * optionHeight) + 14; // centro da opção
    return optionCenterY;
  };

  return (
    <div 
      className={`${classes.nodeContainer} ${selected ? 'selected' : ''}`}
      style={{ minHeight: dynamicHeight }}
    >
      {/* Cabeçalho do nó */}
      <Box className={classes.nodeHeader}>
        <DeviceHub className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label || 'Condição'}
        </Typography>
      </Box>

      {/* Corpo do nó com condições */}
      <Box className={classes.nodeBody}>
        <Typography className={classes.nodeLabel}>
          Condições configuradas
        </Typography>
        
        <Box className={classes.conditionsContainer}>
          {allOptions.map((option, index) => (
            <Chip
              key={index}
              label={option.type === 'else' ? option.label : `${option.label}: ${formatConditionText(option.condition)}`}
              size="small"
              className={classes.conditionChip}
            />
          ))}
        </Box>
      </Box>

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

      {/* Handles de saída (right) - um para cada condição */}
      {allOptions.map((option, index) => {
        const handleTop = calculateHandlePosition(index);
        return (
          <Handle
            key={`source-${index}`}
            type="source"
            position={Position.Right}
            id={`output-${index}`}
            className={classes.handleSource}
            style={{ 
              width: 10,
              height: 10,
              backgroundColor: theme.palette.type === 'dark' ? '#fff' : '#000',
              border: `3px solid ${nodeColor}`,
              top: `${handleTop}px`,
              right: -12
            }}
          />
        );
      })}
    </div>
  );
};

export default IfNode;
