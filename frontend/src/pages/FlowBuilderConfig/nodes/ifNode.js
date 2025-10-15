import React from 'react';
import { Handle, Position } from 'reactflow';
import { Box, Typography, Chip } from '@material-ui/core';
import { makeStyles } from '@material-ui/core/styles';
import { AiOutlineQuestionCircle, AiOutlineCheckCircle, AiOutlineCloseCircle } from 'react-icons/ai';

const useStyles = makeStyles((theme) => ({
  nodeContainer: {
    background: 'linear-gradient(135deg, #f093fb 0%, #f5576c 100%)',
    border: '2px solid #f093fb',
    borderRadius: '12px',
    padding: '12px',
    minWidth: '200px',
    maxWidth: '250px',
    boxShadow: '0 4px 12px rgba(240, 147, 251, 0.3)',
    position: 'relative',
    color: 'white',
    '&:hover': {
      boxShadow: '0 6px 20px rgba(240, 147, 251, 0.4)',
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
    color: 'white',
  },
  nodeTitle: {
    fontSize: '14px',
    fontWeight: 600,
    color: 'white',
    margin: 0,
  },
  nodeContent: {
    fontSize: '12px',
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: '8px',
    lineHeight: 1.4,
  },
  conditionText: {
    fontSize: '11px',
    color: 'rgba(255, 255, 255, 0.8)',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    padding: '4px 8px',
    borderRadius: '4px',
    marginBottom: '8px',
    fontFamily: 'monospace',
    wordBreak: 'break-all',
  },
  operatorChip: {
    height: '20px',
    fontSize: '10px',
    fontWeight: 600,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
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
    border: '2px solid white',
    background: '#f093fb',
  },
  handleTop: {
    top: '-6px',
  },
  handleLeft: {
    left: '-6px',
  },
  handleRight: {
    right: '-6px',
  },
  trueHandle: {
    right: '-6px',
    top: '40%',
    backgroundColor: '#4CAF50',
  },
  falseHandle: {
    right: '-6px',
    top: '70%',
    backgroundColor: '#F44336',
  },
}));

const IfNode = ({ data, selected }) => {
  const classes = useStyles();
  
  const {
    label = 'Condição',
    variable = '',
    operator = '==',
    value = '',
    condition = '',
    enabled = true,
    caseSensitive = false,
    dataType = 'string'
  } = data;

  const getOperatorDisplay = (op) => {
    const operators = {
      '==': 'Igual',
      '!=': 'Diferente',
      '>': 'Maior',
      '<': 'Menor',
      '>=': 'Maior/Igual',
      '<=': 'Menor/Igual',
      'contains': 'Contém',
      'startsWith': 'Inicia com',
      'endsWith': 'Termina com',
      'regex': 'Regex',
      'isEmpty': 'Vazio',
      'isNotEmpty': 'Não vazio'
    };
    return operators[op] || op;
  };

  const getConditionDisplay = () => {
    if (condition) {
      return condition.length > 25 ? `${condition.substring(0, 25)}...` : condition;
    }
    if (variable && operator && value) {
      return `${variable} ${operator} ${value}`;
    }
    return 'Configuração pendente';
  };

  const getStatusIcon = () => {
    if (!enabled) {
      return <AiOutlineCloseCircle color="#F44336" />;
    }
    return <AiOutlineCheckCircle color="#4CAF50" />;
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
        <AiOutlineQuestionCircle className={classes.nodeIcon} />
        <Typography className={classes.nodeTitle}>
          {label}
        </Typography>
      </div>

      {/* Operator Chip */}
      <Chip
        label={getOperatorDisplay(operator)}
        className={classes.operatorChip}
        size="small"
      />

      {/* Condition Display */}
      <div className={classes.conditionText}>
        {getConditionDisplay()}
      </div>

      {/* Content */}
      <Typography className={classes.nodeContent}>
        Tipo: {dataType} {caseSensitive ? '(Case Sensitive)' : ''}
      </Typography>

      {/* True Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className={`${classes.handle} ${classes.trueHandle}`}
        id="true"
      />

      {/* False Handle */}
      <Handle
        type="source"
        position={Position.Right}
        className={`${classes.handle} ${classes.falseHandle}`}
        id="false"
      />

      {/* Labels for handles */}
      <Typography 
        style={{ 
          position: 'absolute', 
          right: '20px', 
          top: '35%', 
          fontSize: '10px',
          color: 'rgba(255, 255, 255, 0.8)'
        }}
      >
        Verdadeiro
      </Typography>
      <Typography 
        style={{ 
          position: 'absolute', 
          right: '20px', 
          top: '65%', 
          fontSize: '10px',
          color: 'rgba(255, 255, 255, 0.8)'
        }}
      >
        Falso
      </Typography>
    </div>
  );
};

export default IfNode;