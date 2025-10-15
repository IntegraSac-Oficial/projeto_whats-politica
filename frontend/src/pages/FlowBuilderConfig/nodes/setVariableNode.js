import React from 'react';
import { Handle, Position } from 'reactflow';
import { Box, Typography, Chip } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { AiOutlineFunction, AiOutlineCheckCircle, AiOutlineCloseCircle } from 'react-icons/ai';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    background: 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)',
    border: '2px solid #a8edea',
    borderRadius: '12px',
    padding: '12px',
    minWidth: '200px',
    maxWidth: '250px',
    boxShadow: '0 4px 12px rgba(168, 237, 234, 0.3)',
    position: 'relative',
    color: '#2c3e50',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(168, 237, 234, 0.4)',
      transform: 'translateY(-2px)',
    },
    transition: 'all 0.3s ease',
  },
  nodeHeader: {
    display: 'flex',
    alignItems: 'center',
    marginBottom: '8px',
    gap: '8px',
  },
  nodeIcon: {
    fontSize: '20px',
    color: '#2c3e50',
  },
  nodeTitle: {
    fontSize: '14px',
    fontWeight: 600,
    color: '#2c3e50',
    margin: 0,
  },
  nodeContent: {
    fontSize: '12px',
    color: '#34495e',
    marginBottom: '8px',
    lineHeight: 1.4,
  },
  variableInfo: {
    fontSize: '11px',
    color: '#2c3e50',
    backgroundColor: 'rgba(44, 62, 80, 0.1)',
    padding: '4px 8px',
    borderRadius: '4px',
    marginBottom: '8px',
    fontFamily: 'monospace',
    wordBreak: 'break-all',
  },
  typeChip: {
    height: '20px',
    fontSize: '10px',
    fontWeight: 600,
    backgroundColor: '#3498db',
    color: 'white',
    marginBottom: '4px',
    marginRight: '4px',
  },
  operationChip: {
    height: '20px',
    fontSize: '10px',
    fontWeight: 600,
    backgroundColor: '#e74c3c',
    color: 'white',
    marginBottom: '4px',
  },
  statusIndicator: {
    position: 'absolute',
    top: '8px',
    right: '8px',
    fontSize: '16px',
  },
  handle: {
    width: '12px',
    height: '12px',
    border: '2px solid #2c3e50',
    background: '#a8edea',
  },
  handleTop: {
    top: '-6px',
  },
  handleBottom: {
    bottom: '-6px',
  },
  handleRight: {
    right: '-6px',
  },
}));

const SetVariableNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    label = 'Definir Variável',
    variableName = '',
    variableValue = '',
    operation = 'set',
    dataType = 'string',
    scope = 'flow',
    enabled = true,
    expression = '',
    defaultValue = '',
    persistent = false
  } = data;

  const getOperationDisplay = (op) => {
    const operations = {
      set: 'Definir',
      add: 'Somar',
      subtract: 'Subtrair',
      multiply: 'Multiplicar',
      divide: 'Dividir',
      append: 'Concatenar',
      increment: 'Incrementar',
      decrement: 'Decrementar',
      clear: 'Limpar'
    };
    return operations[op] || op;
  };

  const getOperationColor = (op) => {
    const colors = {
      set: '#3498db',
      add: '#2ecc71',
      subtract: '#e74c3c',
      multiply: '#f39c12',
      divide: '#9b59b6',
      append: '#1abc9c',
      increment: '#27ae60',
      decrement: '#e67e22',
      clear: '#95a5a6'
    };
    return colors[op] || '#757575';
  };

  const getDataTypeDisplay = (type) => {
    const types = {
      string: 'Texto',
      number: 'Número',
      boolean: 'Booleano',
      array: 'Lista',
      object: 'Objeto',
      date: 'Data'
    };
    return types[type] || type;
  };

  const getScopeDisplay = (scope) => {
    const scopes = {
      flow: 'Fluxo',
      global: 'Global',
      session: 'Sessão',
      contact: 'Contato'
    };
    return scopes[scope] || scope;
  };

  const getStatusIcon = () => {
    if (!enabled) {
      return <AiOutlineCloseCircle color="#F44336" />;
    }
    return <AiOutlineCheckCircle color="#4CAF50" />;
  };

  const getDisplayValue = () => {
    if (expression) {
      return expression.length > 20 ? `${expression.substring(0, 20)}...` : expression;
    }
    if (variableValue) {
      return variableValue.length > 20 ? `${variableValue.substring(0, 20)}...` : variableValue;
    }
    return defaultValue || 'Valor não definido';
  };

  const getVariableDisplay = () => {
    if (variableName) {
      return `${variableName} = ${getDisplayValue()}`;
    }
    return 'Variável não configurada';
  };

  return (
    <div className={classes.nodeContainer}>
      {/* Status Indicator */}
      <div className={classes.statusIndicator}>
        {getStatusIcon()}
      </div>

      {/* Input Handle */}
      <Handle
        type="target"
        position={Position.Top}
        className={`${classes.handle} ${classes.handleTop}`}
        id="input"
      />

      {/* Node Header */}
      <div className={classes.nodeHeader}>
        <AiOutlineFunction className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </div>

      {/* Operation and Type Chips */}
      <Box display="flex" gap="4px" marginBottom="4px">
        <Chip
          label={getOperationDisplay(operation)}
          className={classes.operationChip}
          style={{ backgroundColor: getOperationColor(operation) }}
          size="small"
        />
        <Chip
          label={getDataTypeDisplay(dataType)}
          className={classes.typeChip}
          size="small"
        />
      </Box>

      {/* Variable Display */}
      <div className={classes.variableInfo}>
        {getVariableDisplay()}
      </div>

      {/* Content */}
      <Typography className={classes.nodeContent}>
        Escopo: {getScopeDisplay(scope)}
        {persistent && (
          <div>💾 Persistente</div>
        )}
      </Typography>

      {/* Output Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        className={`${classes.handle} ${classes.handleBottom}`}
        id="output"
      />
    </div>
  );
};

export default SetVariableNode;